import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://tahirbux57-ship-it.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]!);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const origin = req.headers.get("origin");
  if (origin && origin !== "https://tahirbux57-ship-it.github.io") {
    return json({ error: "Origin not allowed" }, 403);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return json({ error: "Authentication required" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!supabaseUrl || !anonKey || !resendKey) {
    console.error("Missing required function secrets.");
    return json({ error: "Notification service is not configured" }, 503);
  }

  const supabase = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return json({ error: "Invalid session" }, 401);

  const user = data.user;
  if (user.app_metadata?.provider !== "google") {
    return json({ error: "Google sign-in only" }, 403);
  }
  if (!user.email) return json({ error: "Google account email unavailable" }, 400);

  const adminEmail = Deno.env.get("ADMIN_NOTIFICATION_EMAIL") ?? "tahirbux57@gmail.com";
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") ?? "Digital Khairpur <onboarding@resend.dev>";
  const createdAt = new Date(user.created_at);
  const isNew = Number.isFinite(createdAt.getTime()) &&
    (Date.now() - createdAt.getTime()) < 10 * 60 * 1000;
  const name = user.user_metadata?.full_name ?? user.user_metadata?.name ?? "Not provided";
  const loginAt = new Date().toISOString();
  const subject = isNew
    ? "New Google account joined Digital Khairpur"
    : "Google sign-in to Digital Khairpur";
  const rows = [
    ["Name", name],
    ["Google email", user.email],
    ["Account status", isNew ? "New account" : "Existing account"],
    ["Login time (UTC)", loginAt],
    ["Login method", "Google"],
    ["Supabase user ID", user.id],
  ];
  const html = `<h2>Digital Khairpur — Google sign-in</h2><table cellpadding="8" cellspacing="0" border="1" style="border-collapse:collapse">${rows.map(([k,v]) => `<tr><th align="left">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`).join("")}</table><p>This is an automated security notification.</p>`;
  const textBody = [
    "Digital Khairpur — Google sign-in",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    "This is an automated security notification.",
  ].join("\n");

  const mailResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [adminEmail],
      subject,
      html,
      text: textBody,
    }),
  });

  if (!mailResponse.ok) {
    const detail = await mailResponse.text();
    console.error("Email provider rejected notification:", mailResponse.status, detail);
    return json({ error: "Email notification could not be sent" }, 502);
  }

  return json({ sent: true });
});
