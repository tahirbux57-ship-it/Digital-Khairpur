import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://tahirbux57-ship-it.github.io",
  "https://localhost",
  "capacitor://localhost",
]);
const json = (body: unknown, status = 200, origin = "") =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "https://tahirbux57-ship-it.github.io",
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
      "Content-Type": "application/json",
    },
  });
const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]!);

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return new Response("ok", {
    headers: {
      "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "https://tahirbux57-ship-it.github.io",
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
    },
  });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);
  if (origin && !allowedOrigins.has(origin)) return json({ error: "Origin not allowed" }, 403, origin);

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return json({ error: "Authentication required" }, 401, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!supabaseUrl || !anonKey || !resendKey) {
    console.error("Missing required function secrets.");
    return json({ error: "Notification service is not configured" }, 503, origin);
  }

  const supabase = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return json({ error: "Invalid session" }, 401, origin);

  const user = data.user;
  if (user.app_metadata?.provider !== "google") return json({ error: "Google sign-in only" }, 403, origin);
  if (!user.email || user.email.toLowerCase() !== "tahirbux57@gmail.com") return json({ error: "Forbidden" }, 403, origin);

  const adminEmail = Deno.env.get("ADMIN_NOTIFICATION_EMAIL") ?? "tahirbux57@gmail.com";
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") ?? "Digital Khairpur <onboarding@resend.dev>";
  const createdAt = new Date(user.created_at);
  const isNew = Number.isFinite(createdAt.getTime()) && (Date.now() - createdAt.getTime()) < 10 * 60 * 1000;
  const name = user.user_metadata?.full_name ?? user.user_metadata?.name ?? "Not provided";
  const loginAt = new Date().toISOString();
  const subject = isNew ? "New Google account joined Digital Khairpur" : "Google sign-in to Digital Khairpur";
  const rows = [
    ["Name", name], ["Google email", user.email],
    ["Account status", isNew ? "New account" : "Existing account"],
    ["Login time (UTC)", loginAt], ["Login method", "Google"], ["Supabase user ID", user.id],
  ];
  const html = `<h2>Digital Khairpur — Google sign-in</h2><table cellpadding="8" cellspacing="0" border="1" style="border-collapse:collapse">${rows.map(([k,v]) => `<tr><th align="left">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`).join("")}</table><p>This is an automated security notification.</p>`;
  const textBody = ["Digital Khairpur — Google sign-in", ...rows.map(([k,v]) => `${k}: ${v}`), "", "This is an automated security notification."].join("\\n");
  const mailResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: fromEmail, to: [adminEmail], subject, html, text: textBody }),
  });
  if (!mailResponse.ok) {
    const detail = await mailResponse.text();
    console.error("Email provider rejected notification:", mailResponse.status, detail);
    return json({ error: "Email notification could not be sent" }, 502, origin);
  }
  return json({ sent: true }, 200, origin);
});
