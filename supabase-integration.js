import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const main = document.querySelector("main");
const panel = document.createElement("section");
panel.className = "card wide";
panel.id = "account";
panel.innerHTML = `
  <h2>🔐 Account & community dashboard</h2>
  <p>Sign in to manage your account. Community reports and volunteer interests are stored securely in this project's database.</p>
  <div id="auth-status" class="small" aria-live="polite">Checking sign-in…</div>
  <form id="auth-form">
    <label for="auth-email">Admin / account email</label><input id="auth-email" type="email" autocomplete="email" value="tahirbux57@gmail.com" required>
    <label for="auth-password">Password</label><input id="auth-password" type="password" minlength="6" autocomplete="current-password" required>
    <div class="actions"><button type="submit" id="login-btn">Sign in</button><button class="secondary" type="button" id="google-btn">Continue with Google</button><button class="secondary" type="button" id="signup-btn">Create account</button><button class="secondary" type="button" id="logout-btn" hidden>Sign out</button></div><p class="small">Admin access is granted by the account role in Supabase. Sign in with the email assigned the admin role.</p>
  </form>
  <div id="admin-area" hidden>
    <hr><h2>Admin: submitted community reports</h2><p class="small">Only accounts manually granted the admin role in Supabase can view or update all submissions.</p>
    <div id="reports-list" aria-live="polite"></div>
  </div>
  <p class="small" id="account-message" role="status"></p>
`;
main.insertBefore(panel, main.firstChild);
const statusEl = panel.querySelector("#auth-status");
const msg = panel.querySelector("#account-message");
const adminArea = panel.querySelector("#admin-area");
const reportList = panel.querySelector("#reports-list");
const safe = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function message(s){msg.textContent=s;}
async function loadReports(){
  reportList.textContent="Loading reports…";
  const {data,error}=await supabase.from("community_reports").select("id,category,area,details,status,created_at").order("created_at",{ascending:false}).limit(100);
  if(error){reportList.textContent=error.message;return;}
  if(!data.length){reportList.textContent="No reports submitted yet.";return;}
  reportList.innerHTML=data.map(r=>`<article class="resource"><strong>${safe(r.category)} — ${safe(r.area || "Area not specified")}</strong><p>${safe(r.details)}</p><p class="small">Status: ${safe(r.status)} · ${safe(new Date(r.created_at).toLocaleString())}</p><label for="st-${r.id}">Update status</label><select id="st-${r.id}"><option ${r.status==="received"?"selected":""}>received</option><option ${r.status==="reviewing"?"selected":""}>reviewing</option><option ${r.status==="in_progress"?"selected":""}>in_progress</option><option ${r.status==="resolved"?"selected":""}>resolved</option><option ${r.status==="referred"?"selected":""}>referred</option></select><button type="button" data-update="${r.id}">Save status</button></article>`).join("");
  reportList.querySelectorAll("[data-update]").forEach(btn=>btn.addEventListener("click",async()=>{
    const id=btn.dataset.update, value=reportList.querySelector("#st-"+CSS.escape(id)).value;
    const {error}=await supabase.from("community_reports").update({status:value}).eq("id",id);
    message(error ? error.message : "Report status updated."); if(!error)loadReports();
  }));
}
async function refreshSession(){
  const {data:{session}}=await supabase.auth.getSession();
  if(session){
    statusEl.textContent="Signed in as "+session.user.email;
    panel.querySelector("#logout-btn").hidden=false;
    panel.querySelector("#login-btn").hidden=true;
    panel.querySelector("#signup-btn").hidden=true;\n    panel.querySelector("#google-btn").hidden=true;
    const {data:profile}=await supabase.from("profiles").select("role").eq("id",session.user.id).maybeSingle();
    adminArea.hidden=profile?.role!=="admin";
    if(!adminArea.hidden)loadReports();
  } else {
    statusEl.textContent="You are not signed in.";
    panel.querySelector("#logout-btn").hidden=true;
    panel.querySelector("#login-btn").hidden=false;
    panel.querySelector("#signup-btn").hidden=false;\n    panel.querySelector("#google-btn").hidden=false;
    adminArea.hidden=true;
  }
}
panel.querySelector("#auth-form").addEventListener("submit",async e=>{
  e.preventDefault(); message("Signing in…");
  const email=panel.querySelector("#auth-email").value.trim(),password=panel.querySelector("#auth-password").value;
  const {error}=await supabase.auth.signInWithPassword({email,password});
  message(error ? error.message : "Signed in successfully."); await refreshSession();
});
panel.querySelector("#google-btn").addEventListener("click",async()=>{\n  message("Connecting to Google…");\n  const {error}=await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.href}});\n  if(error) message("Google sign-in error: "+error.message);\n});\npanel.querySelector("#signup-btn").addEventListener("click",async()=>{
  const email=panel.querySelector("#auth-email").value.trim(),password=panel.querySelector("#auth-password").value;
  if(!email || password.length<6){message("Enter an email and a password of at least 6 characters.");return;}
  const {error}=await supabase.auth.signUp({email,password});
  message(error ? error.message : "Account created. Check your email if confirmation is enabled.");
});
panel.querySelector("#logout-btn").addEventListener("click",async()=>{
  const {error}=await supabase.auth.signOut(); message(error ? error.message : "Signed out."); await refreshSession();
});
supabase.auth.onAuthStateChange(()=>{setTimeout(refreshSession,0);});
await refreshSession();

// Save public issue reports. RLS permits submissions but keeps records private from the public.
document.querySelector("#reportForm").addEventListener("submit",async e=>{
  e.preventDefault(); e.stopImmediatePropagation();
  const category=document.querySelector("#category").value;
  const area=document.querySelector("#area").value.trim();
  const details=document.querySelector("#details").value.trim();
  const {error}=await supabase.from("community_reports").insert({category,area,details});
  if(error){alert("Report could not be saved: "+error.message);return;}
  alert("Your report has been submitted and saved. Thank you.");
  e.target.reset();
},true);
document.querySelector("#copyBtn").addEventListener("click",()=>{},true);

// Save volunteer submissions to the database without collecting phone numbers.
document.querySelector("#volunteerForm").addEventListener("submit",async e=>{
  e.preventDefault(); e.stopImmediatePropagation();
  const name=document.querySelector("#vname").value.trim();
  const area=document.querySelector("#varea").value.trim();
  const interest=document.querySelector("#vskill").value;
  const {error}=await supabase.from("volunteer_interests").insert({display_name:name,area,interest});
  if(error){alert("Volunteer interest could not be saved: "+error.message);return;}
  alert("Your volunteer interest has been submitted."); e.target.reset();
},true);
