import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

// Render the account panel immediately, before the optional Supabase SDK loads.
// This keeps the login UI visible even on slow or blocked CDN connections.
const accountPanel=document.createElement("section");
accountPanel.className="card wide";
accountPanel.id="account";
accountPanel.innerHTML=`<h2>🔐 Sign in to Digital Khairpur</h2>
<p>Continue with Google or sign in with your email. Admin tools appear automatically for authorized accounts.</p>
<div id="auth-status" class="small" aria-live="polite">Loading secure sign-in…</div>
<button class="google-signin" type="button" id="google-btn"><span aria-hidden="true">🌐</span><span>Continue with Google</span><span class="google-arrow">›</span></button>
<form id="auth-form">
<label for="auth-email">Email address</label><input id="auth-email" type="email" autocomplete="email" value="tahirbux57@gmail.com" required>
<label for="auth-password">Password</label><input id="auth-password" type="password" minlength="6" autocomplete="current-password" required>
<div class="actions"><button type="submit" id="login-btn">Sign in</button><button class="secondary" type="button" id="signup-btn">Create account</button><button class="secondary" type="button" id="logout-btn" hidden>Sign out</button></div>
<p class="small">Use the Google account assigned admin access.</p>
</form>
<div id="admin-area" hidden><hr><h2>Admin: submitted community reports</h2><div id="reports-list" aria-live="polite"></div></div>
<p class="small" id="account-message" role="status"></p>`;
document.querySelector("main")?.appendChild(accountPanel);
let createClient=null;
try {
  ({createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"));
} catch (firstError) {
  try { ({createClient}=await import("https://esm.sh/@supabase/supabase-js@2")); }
  catch (secondError) {
    console.error("Digital Khairpur login library could not load.", firstError, secondError);
  }
}
if (!createClient) {
  const fallback=document.querySelector("#account");
  fallback.querySelector("#auth-status").textContent="Secure sign-in service could not load. Check your internet connection and tap Retry.";
  const retry=document.createElement("button"); retry.type="button"; retry.textContent="Retry"; retry.addEventListener("click",()=>location.reload());
  fallback.appendChild(retry);
} else {
const supabase=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{flowType:"pkce",detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
const panel=document.querySelector("#account");
panel.innerHTML=`<h2>🔐 Sign in to Digital Khairpur</h2><p>Continue with Google or sign in with your email. Admin tools appear automatically for authorized accounts.</p><div id="auth-status" class="small" aria-live="polite">Checking sign-in…</div><button class="google-signin" type="button" id="google-btn"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.9 6.1-15z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44z"/><path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8z"/><path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12z"/></svg><span>Continue with Google</span><span class="google-arrow">›</span></button><form id="auth-form"><label for="auth-email">Email address</label><input id="auth-email" type="email" autocomplete="email" value="tahirbux57@gmail.com" required><label for="auth-password">Password</label><input id="auth-password" type="password" minlength="6" autocomplete="current-password" required><div class="actions"><button type="submit" id="login-btn">Sign in</button><button class="secondary" type="button" id="signup-btn">Create account</button><button class="secondary" type="button" id="logout-btn" hidden>Sign out</button></div><p class="small">Use the Google account assigned admin access.</p></form><div id="admin-area" hidden><hr><h2>Admin: submitted community reports</h2><div id="reports-list" aria-live="polite"></div></div><p class="small" id="account-message" role="status"></p>`;
// Account panel was rendered synchronously above.
const googleStyle=document.createElement("style");googleStyle.textContent=`#account .google-signin{width:100%;min-height:58px;margin:18px 0 8px;padding:12px 16px;display:flex;align-items:center;justify-content:center;gap:12px;background:linear-gradient(110deg,#fff,#f4faf7);color:#174c3c;border:1px solid #cfe0d7;border-radius:16px;box-shadow:0 5px 16px #164b3612;font-size:16px;font-weight:750;letter-spacing:.1px;transition:transform .16s ease,box-shadow .16s ease}#account .google-signin:active{transform:scale(.985)}#account .google-signin svg{width:25px;height:25px;flex:none}#account .google-signin .google-arrow{margin-left:auto;font-size:26px;line-height:1;color:#6b8a7b}#account #auth-form{border-top:1px solid #e3eee8;padding-top:14px}#account #auth-form .actions{margin-top:14px}#account #auth-form #login-btn{min-width:120px}`;document.head.appendChild(googleStyle);

const $=s=>panel.querySelector(s),msg=s=>$("#account-message").textContent=s;
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function loadReports(){const el=$("#reports-list");el.textContent="Loading reports…";const {data,error}=await supabase.from("community_reports").select("id,category,area,details,status,created_at").order("created_at",{ascending:false}).limit(100);if(error){el.textContent=error.message;return;}if(!data?.length){el.textContent="No reports submitted yet.";return;}el.innerHTML=data.map(r=>`<article class="resource"><strong>${safe(r.category)} — ${safe(r.area||"Area not specified")}</strong><p>${safe(r.details)}</p><p class="small">Status: ${safe(r.status)} · ${safe(new Date(r.created_at).toLocaleString())}</p><label for="st-${r.id}">Update status</label><select id="st-${r.id}">${["received","reviewing","in_progress","resolved","referred"].map(s=>`<option value="${s}" ${r.status===s?"selected":""}>${s}</option>`).join("")}</select><button type="button" data-update="${r.id}">Save status</button></article>`).join("");el.querySelectorAll("[data-update]").forEach(b=>b.addEventListener("click",async()=>{const id=b.dataset.update,value=el.querySelector("#st-"+CSS.escape(id)).value;const {error}=await supabase.from("community_reports").update({status:value}).eq("id",id);msg(error?error.message:"Report status updated.");if(!error)loadReports();}));}
async function refreshSession(){const {data:{session},error}=await supabase.auth.getSession();if(error)msg(error.message);const signed=!!session;$("#auth-status").textContent=signed?"Signed in as "+session.user.email:"You are not signed in." ;$("#logout-btn").hidden=!signed;$("#login-btn").hidden=signed;$("#signup-btn").hidden=signed;$("#google-btn").hidden=signed;$("#auth-email").disabled=signed;$("#auth-password").hidden=signed;const {data:profile,error:pe}=signed?await supabase.from("profiles").select("role").eq("id",session.user.id).maybeSingle():{data:null,error:null};if(pe)msg("Profile check: "+pe.message);$("#admin-area").hidden=profile?.role!=="admin";if(!$("#admin-area").hidden)loadReports();if(signed&&profile?.role!=="admin")msg("Signed in, but this account does not have admin permissions.");}
$("#auth-form").addEventListener("submit",async e=>{e.preventDefault();msg("Signing in…");const {error}=await supabase.auth.signInWithPassword({email:$("#auth-email").value.trim(),password:$("#auth-password").value});msg(error?error.message:"Signed in successfully.");await refreshSession();});
$("#google-btn").addEventListener("click",async()=>{msg("Redirecting to Google…");const isAndroidApp=navigator.userAgent.includes("DigitalKhairpurApp");const redirectTo=isAndroidApp?"pk.digitalkhairpur.app://login-callback/":"https://tahirbux57-ship-it.github.io/Digital-Khairpur/";const {error}=await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo,queryParams:{prompt:"select_account"}}});if(error)msg("Google sign-in error: "+error.message);});
$("#signup-btn").addEventListener("click",async()=>{const email=$("#auth-email").value.trim(),password=$("#auth-password").value;if(!email||password.length<6){msg("Enter a valid email and password of at least 6 characters.");return;}const {error}=await supabase.auth.signUp({email,password});msg(error?error.message:"Account created. Check your email if confirmation is enabled.");});
$("#logout-btn").addEventListener("click",async()=>{const {error}=await supabase.auth.signOut();msg(error?error.message:"Signed out.");await refreshSession();});
supabase.auth.onAuthStateChange((event,session)=>{if(["SIGNED_IN","SIGNED_OUT","TOKEN_REFRESHED"].includes(event))setTimeout(()=>refreshSession(),0);if(event==="SIGNED_IN"&&session?.user?.app_metadata?.provider==="google"){setTimeout(async()=>{const {error}=await supabase.functions.invoke("notify-admin-login",{body:{}});if(error)console.warn("Admin login notification was not sent:",error.message);},0);}});
const authError=new URLSearchParams(location.search).get("auth_error");if(authError)msg(authError);
await refreshSession();
document.querySelector("#reportForm")?.addEventListener("submit",async e=>{e.preventDefault();e.stopImmediatePropagation();const category=$("#category")?.value??document.querySelector("#category").value,area=document.querySelector("#area").value.trim(),details=document.querySelector("#details").value.trim();const {error}=await supabase.from("community_reports").insert({category,area,details});if(error){alert("Report could not be saved: "+error.message);return;}alert("Your report has been submitted and saved. Thank you.");e.target.reset();},true);
document.querySelector("#volunteerForm")?.addEventListener("submit",async e=>{e.preventDefault();e.stopImmediatePropagation();const display_name=document.querySelector("#vname").value.trim(),area=document.querySelector("#varea").value.trim(),interest=document.querySelector("#vskill").value;const {error}=await supabase.from("volunteer_interests").insert({display_name,area,interest});if(error){alert("Volunteer interest could not be saved: "+error.message);return;}alert("Your volunteer interest has been submitted.");e.target.reset();},true);

}
