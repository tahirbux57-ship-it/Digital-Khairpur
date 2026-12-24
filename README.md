# Digital Khairpur

A mobile-friendly community information app and Android WebView app for Khairpur.

## Features
- Google sign-in and email/password sign-in through Supabase Auth.
- Community issue reports saved to Supabase for admin review.
- Volunteer registrations saved to Supabase.
- Community announcements submitted as pending and published only after admin approval.
- Admin dashboard for report status updates, volunteer review and announcement moderation.
- Useful education, scholarship, jobs and skills links.
- Installable PWA support and Android APK build workflow.

## Important limitations
Digital Khairpur is an independent community project, not a government service. Reports are not automatically sent to government departments and must not be presented as official complaints. Community announcements require human verification and admin approval before publication. Avoid collecting identity numbers, passwords, private addresses or unnecessary contact information.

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
accepts the configured admin Google account only, and emails the admin name, Google email,
new/existing account classification, UTC login time, login method, and Supabase user ID.
It does not collect passwords, OTPs, IP addresses, or device identifiers.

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
