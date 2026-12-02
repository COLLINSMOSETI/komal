# Komal
A private, installable messenger PWA hosted on **Vercel**, with Supabase for its live database and image storage. Friends can install it from the website on Android, iPhone, or desktop.

**Features:** phone-number accounts · profile photos · 1-to-1 chats · groups · end-to-end encrypted messages and attachments · contact cards · file sharing ·
24-hour text/photo/video/audio and voice statuses with captions, collages, likes, and unread counts · one-to-one voice/video calls and scheduled reminders ·
one-time and live location · M-PESA USSD handoff · PesaPal checkout and payment prompts · dark theme · blocking · ad placement requests ·
sent / delivered / read ticks · typing & online / last seen · background push notifications · installable PWA.

Chat wallpapers include the supplied hiking and safari photos. Choose one from Settings or the palette button in any chat, then confirm; it applies to all chats on that device. A custom gallery photo can also be chosen and is stored locally in that browser. The signed-in app header shows the user's first name and owner verification badge.

## Hosting and install
Vercel hosts the app continuously; Supabase is the live database and private media store. Your laptop does not need to be on.
Give friends the Vercel URL; an invite code is needed only if you configure one.

## Install on a device
- **Android (Chrome):** open the link and tap **Install Komal app** on the sign-in screen or in the app menu. If Chrome does not show its install prompt, use Chrome ⋮ → **Install app** or **Add to Home screen**. Use regular Chrome, not an in-app browser or Incognito, and reload if the install button is missing.
- **iPhone (Safari, iOS 16.4+):** open the link → Share → **Add to Home Screen** → launch Komal from its home-screen icon → sign up → tap *Turn on* to allow notifications. iOS web push is available only for an installed home-screen app.
- **Computer:** open the link; Chrome/Edge show an install icon in the address bar.

Komal is an installable web app, not an App Store or Google Play listing. Web push requires the browser's notification permission; on iPhone, users must first install it to the Home Screen.

## Using it
- Tap the chat icon, type a friend's phone number (they must have joined) and start chatting.
- Numbers: with country code (`+254712345678`) or local style (`0712345678`, assumed Kenya +254; change with `DEFAULT_CC`).
- Profile photo: pick the same picture you use on WhatsApp when signing up (changeable later in Profile).

## Security — what's in place, and honest limits
In place: bcrypt-hashed passwords · httpOnly SameSite=Strict session cookie · HTTPS on Vercel · optional invite code for sign-up ·
login rate limiting · private Supabase tables and image storage · photos downloadable only by chat members ·
strict Content-Security-Policy and security headers · exact-phone lookup only. New chat messages and attachments are encrypted on the sender’s device with ECDH P-256 and AES-256-GCM; the server rejects new plaintext chat messages and edits. Chat push notifications do not include message content.

Limits: messages created before end-to-end encryption was enabled may remain plaintext; encryption cannot retroactively protect them. The service can still see participants, timestamps, delivery/read state, and public keys. Compare the key fingerprints shown in each chat over a separate trusted channel: keys are distributed by the server, so fingerprints help detect key substitution. A compromised device or altered app code is not protected. Private encryption keys stay in browser storage, with a password-encrypted backup in server storage; on a device without the local key, a password reset cannot decrypt a backup made with the previous password, so old encrypted messages may be inaccessible.
Phone numbers are **not verified by SMS**
(that needs a paid SMS provider), so the invite code is what keeps strangers out — don't post it publicly.
WhatsApp's photo/number can't be imported automatically — WhatsApp has no
public API for that — so friends choose their photo once at sign-up.
Friend statuses are visible to signed-in users who share a Komal chat with the status owner, except people blocked by either user. Approved ad posters are shown to signed-in users as "Paid ads" for 30 days; this is a manual approval flow and does not verify payment.
Contacts are selected on demand through the browser's Contact Picker where supported; otherwise enter a phone number manually.
Calls use browser WebRTC and Supabase signaling;
direct calls work over Wi-Fi or mobile data where the network permits peer-to-peer
connections. Incoming calls ring for 30 seconds; active calls can last up to 24 hours.
Some networks require a TURN relay; configure `CALL_TURN_URLS`,
`CALL_TURN_USERNAME`, and `CALL_TURN_CREDENTIAL` to provide one. Those credentials
are sent to signed-in callers, so use short-lived TURN credentials from your
provider. Calls need microphone/camera permission.
Calls request browser echo cancellation, noise suppression, and automatic gain control to reduce acoustic feedback; speaker echoes can still depend on device hardware and room setup.
Call notifications use the phone's default notification sound and vibration, not its native phone-call ringtone. With push enabled, supported browsers can show Answer/Decline actions outside Komal; answering opens Komal to start the microphone, and action-button support varies by browser and device. A PWA cannot display or control the native phone call screen. Voice calls start without requesting the camera and can be upgraded to video during the call. Video calls open a full-screen call view with the remote camera as the main view, a self-preview, front/back camera switching, and a view toggle. Unanswered calls are marked missed in red. Scheduled calls notify the recipient when scheduled and send reminders to both people at the scheduled time; push permission and the Supabase reminder job are required.
Messages support local drafts, name search, copy/edit, delete-for-me, and delete-for-everyone within 30 seconds. Deleting a chat hides it for the current account; a later message can make it appear again. Typing indicators update while a chat is open, and typing push notifications are rate-limited.
Attachments and status media are limited to 10 MB per item and uploaded to Supabase Storage using temporary signed URLs.
Status media is limited to 10 MB per item; videos can be previewed and trimmed to a maximum of 45 seconds before sending. Gallery photos are optimized and cached briefly for faster viewing. Chat video clips remain limited to 30 seconds.
In a one-to-one chat, **Send money** opens the M-PESA `*334#` USSD flow through the phone’s `tel:` handler when supported. Select Send Money, enter the chat contact’s phone number and amount, then review and confirm the transfer on your phone. Komal does not initiate, prefill, or verify the transfer. This opens M-PESA’s USSD flow, not the phone’s SIM Toolkit home screen. **Pay Komal with PesaPal** remains a separate checkout and payment-prompt option; both collect into the Komal PesaPal merchant account, not into the chat recipient’s account. PesaPal determines available payment methods and whether a phone prompt is available. Configure PesaPal using the server-side settings below. Ad requests start at $2/month and are reviewed
manually; the owner can approve or reject requests in Settings. Approved requests with a poster appear in Updates for 30 days, but automated billing is not enabled. Requests appear in the owner's Settings inbox, with push notifications
to subscribed devices; they are not sent as SMS. The owner-only admin inbox and verification tick are assigned to database user ID 2
in `server.js`. The owner-only Settings link opens the live user statistics dashboard in a separate browser tab; it reads account records from the Supabase `users` table. The dashboard API checks the owner ID server-side and accepts only a short-lived dashboard ticket or the owner’s session. The page shell contains no account data. Live location can be stopped in the chat or app menu; if the app
closes, it expires one hour after the last location update.

## Supabase, push notifications, and email
Set these variables in Vercel's **Production** environment. Keep the Supabase service-role key, VAPID private key, and Resend API key server-side only.

1. For a new database, run [`supabase-backup.sql`](./supabase-backup.sql) in the Supabase SQL Editor. For an existing Komal database, run [`supabase-enhancements.sql`](./supabase-enhancements.sql) to add verification requests and badges, status-view tracking, call history/reminders, blocks, ad requests, contact messages, and the updated About default.
2. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, and `INVITE`. Use a long random `JWT_SECRET` and a private invite code.
3. Generate one VAPID key pair with `node -e "console.log(JSON.stringify(require('web-push').generateVAPIDKeys()))"`. Store its public and private values as `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`. Keep the private key stable; changing it requires users to re-enable notifications.
4. Configure scheduled call reminders:
   - Generate a long random `CRON_SECRET` and add it as a sensitive Vercel Production environment variable.
   - In Supabase Vault, save the **same** value with the name `komal_cron_secret`.
   - Run [`supabase-cron.sql`](./supabase-cron.sql) to schedule a protected reminder request every minute, then redeploy Vercel.
   - Both people need push notifications enabled to receive reminders while Komal is closed.
5. Configure Resend email delivery:
   - Verify a sending domain in Resend and create an API key with permission to send email.
   - Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` (for example, `Komal <notifications@your-verified-domain.com>`). The sender address must use a verified Resend domain.
   - Verification applications send email to the applicant and to `LOGIN_NOTIFY_EMAIL` (defaults to `moseticollins20@gmail.com`). Login alerts also go to `LOGIN_NOTIFY_EMAIL`.
6. Redeploy after changing Vercel environment variables. New signups and successful logins are written to `login_events` and send an email alert. New messages send Web Push to each recipient's subscribed devices.

## PesaPal checkout and payment prompts
Configure these server-side environment variables in Vercel; never place PesaPal secrets in browser code:

- `PESAPAL_ENV=sandbox` for testing, or `PESAPAL_ENV=live` for production.
- `PESAPAL_CONSUMER_KEY` and `PESAPAL_CONSUMER_SECRET` from your PesaPal merchant account.
- Register `https://your-komal-domain/api/payments/pesapal/ipn` as a PesaPal IPN URL and set its ID as `PESAPAL_IPN_ID`.
- `PESAPAL_CALLBACK_URL` as the HTTPS URL where PesaPal returns the payer after checkout (for example, `https://your-komal-domain/`).
- Optional `PESAPAL_COUNTRY_CODE=KE` (the default).

The app requests a PesaPal hosted checkout for each amount entered in KES. The prompt form sends the payer’s name, phone, and email to PesaPal. Komal acknowledges PesaPal IPN notifications but does not store or verify transaction completion; check the merchant account before treating a payment as settled. Sandbox credentials must be used with `PESAPAL_ENV=sandbox`; switch to `live` only when the merchant account and callback/IPN are configured for production.

## Settings (optional environment variables)
`PORT=3000` · `DEFAULT_CC=254` · `INVITE=mycode` (require this code) · `INVITE=off` or unset (allow sign-up without a code)

## Files
`server.js` API · `api/` Vercel function entry point · `public/` app UI, service worker, and icons · `supabase-backup.sql` Supabase schema setup.
