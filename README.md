# Digital Khairpur — Initial PWA Prototype

A responsive community-information prototype with:
- Mobile-friendly website and installable PWA manifest.
- Basic offline caching for the app shell.
- Local issue-report form that prepares text for sharing or copying.
- External links for scholarships, skills and youth programmes.

## Important limitation
This is a front-end prototype. Reports are **not** uploaded, stored centrally, moderated, or automatically delivered to government departments. The share action opens the device share sheet; the user chooses where to send the report. This is not an official complaint system.

## Publish with GitHub Pages
1. Open repository **Settings → Pages**.
2. Under Build and deployment, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then Save.
4. Wait for GitHub Pages to publish the site.

## Next version
A secure backend/database, spam protection, moderation, privacy notice, and verified official contacts are needed before receiving reports centrally. Obtain permission before presenting any organization as an official partner.

## Google sign-in admin email notifications

The app calls the Supabase Edge Function at `supabase/functions/notify-admin-login/index.ts`
after a successful Google sign-in. The function verifies the user's Supabase access token,
accepts Google-provider sessions only, and emails the admin name, Google email, new/existing
account classification, UTC login time, login method, and Supabase user ID. It does not collect
passwords, OTPs, IP addresses, or device identifiers.

To activate email delivery:
1. Deploy the `notify-admin-login` Edge Function in Supabase.
2. Add the Edge Function secret `RESEND_API_KEY` from your Resend account.
3. Optionally set `ADMIN_NOTIFICATION_EMAIL` (defaults to the project admin address) and
   `RESEND_FROM_EMAIL` (defaults to Resend's test sender). For production delivery, verify
   your sending domain with Resend and set `RESEND_FROM_EMAIL` to that verified sender.
4. Test by signing in with Google. Email/password sign-ins do not trigger this notification.

The browser contains no email-provider secret; the Resend key stays server-side.

## Google sign-in from the Android app

The Android app opens Google's consent page in the system browser and returns to the app
through `pk.digitalkhairpur.app://login-callback/`. Add that exact URL to the Supabase
project's **Authentication → URL Configuration → Redirect URLs** allowlist. Keep the
GitHub Pages site URL in that list for browser sign-in. In the Google OAuth client, the
authorized redirect URI remains Supabase's callback URL:
`https://uaxhkngxkykymvofjdoh.supabase.co/auth/v1/callback`.
