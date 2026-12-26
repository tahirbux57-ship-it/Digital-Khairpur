import { createClient } from "npm:@supabase/supabase-js@2";
import { importPKCS8, SignJWT } from "npm:jose@5";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

async function googleAccessToken(serviceAccount: Record<string, string>) {
  const key = await importPKCS8(serviceAccount.private_key.replace(/\\n/g, "\n"), "RS256");
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({
    scope: "https://www.googleapis.com/auth/firebase.messaging",
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(serviceAccount.client_email)
    .setSubject(serviceAccount.client_email)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error_description || payload.error || "Google OAuth failed");
  return payload.access_token as string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });

  try {
    const authorization = req.headers.get("Authorization") || "";
    const jwt = authorization.replace(/^Bearer\s+/i, "");
    if (!jwt) return Response.json({ error: "Sign-in required." }, { status: 401, headers: cors });

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const serviceAccountText = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_JSON");
    if (!serviceAccountText) throw new Error("Firebase server secret is not configured.");

    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
      auth: { persistSession: false },
    });
    const { data: { user }, error: userError } = await authClient.auth.getUser();
    if (userError || !user) return Response.json({ error: "Invalid sign-in session." }, { status: 401, headers: cors });

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: profile, error: profileError } = await adminClient
      .from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profileError || profile?.role !== "admin") {
      return Response.json({ error: "Admin access required." }, { status: 403, headers: cors });
    }

    const input = await req.json();
    const title = String(input.title || "").trim();
    const body = String(input.body || "").trim();
    if (title.length < 1 || title.length > 100 || body.length < 1 || body.length > 500) {
      return Response.json({ error: "Title (1–100) and message (1–500) are required." }, { status: 400, headers: cors });
    }

    const serviceAccount = JSON.parse(serviceAccountText);
    const accessToken = await googleAccessToken(serviceAccount);
    const { data: recipients, error: recipientsError } = await adminClient
      .from("notification_preferences").select("user_id").eq("enabled", true);
    if (recipientsError) throw recipientsError;

    const userIds = [...new Set((recipients || []).map((r: {user_id:string}) => r.user_id))];
    if (!userIds.length) return Response.json({ sent: 0, message: "No users have enabled push notifications." }, { headers: cors });

    const { data: tokens, error: tokenError } = await adminClient
      .from("user_fcm_tokens").select("user_id,fcm_token").in("user_id", userIds);
    if (tokenError) throw tokenError;

    const rows = userIds.map(user_id => ({ user_id, title, body }));
    const { error: insertError } = await adminClient.from("user_notifications").insert(rows);
    if (insertError) throw insertError;

    let sent = 0;
    let failed = 0;
    await Promise.all((tokens || []).map(async (entry: {user_id:string;fcm_token:string}) => {
      const response = await fetch(
        `https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            message: {
              token: entry.fcm_token,
              notification: { title, body },
              data: { type: "admin_announcement" },
              android: { priority: "HIGH", notification: { channel_id: "default" } },
            },
          }),
        },
      );
      if (response.ok) sent++;
      else {
        failed++;
        const details = await response.text();
        if (details.includes("UNREGISTERED") || details.includes("registration-token-not-registered")) {
          await adminClient.from("user_fcm_tokens").delete().eq("fcm_token", entry.fcm_token);
        }
        console.error("FCM send failed:", response.status, details.slice(0, 500));
      }
    }));

    return Response.json({ sent, failed, recipients: userIds.length }, { headers: cors });
  } catch (error) {
    console.error("send-admin-notification error:", error);
    return Response.json({ error: error instanceof Error ? error.message : "Notification send failed." }, { status: 500, headers: cors });
  }
});
