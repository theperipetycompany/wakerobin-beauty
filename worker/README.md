# Wakerobin Booking API (Cloudflare Worker)

Powers live calendar availability, private **Cloudflare R2** storage for the 3 high-resolution headshot photos, **Stripe $100 Checkout** (Credit/Debit, Apple Pay, Google Pay), automatic private **Daily.co** browser video rooms (with host owner token for Chiara), **Resend** confirmation emails with attached `.ics` calendar invites, and instant **Twilio SMS** alerts to Chiara's phone.

## Live Deployment Status
- **Worker URL:** `https://wakerobin-booking-api.theperipetycompany.workers.dev`
- **R2 Bucket:** `wakerobin-headshots`
- **KV Namespace:** `BOOKING_KV` (`1e4c0380a4d54c45bff4ef87ab622218`)
- **Stripe Webhook URL:** `https://wakerobin-booking-api.theperipetycompany.workers.dev/api/webhooks/stripe`

## Remaining Secret & Account Setup

### 1. Add Your Secrets (Run in `worker/` — Never Committed to Git)
```bash
cd worker

# Private Studio passcode (matches /studio)
npx wrangler secret put STUDIO_PASSCODE

# Stripe ($100 checkout + webhook)
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put STRIPE_WEBHOOK_SECRET

# Daily.co (auto-generated private video room per booking)
npx wrangler secret put DAILY_API_KEY

# Resend (client confirmation email + .ics calendar invite)
npx wrangler secret put RESEND_API_KEY
# Optional: set CHIARA_EMAIL if Chiara also wants a host calendar invite emailed to her
npx wrangler secret put CHIARA_EMAIL
# Optional while testing before GoDaddy DNS verification:
# npx wrangler secret put EMAIL_FROM   # e.g. Wakerobin Beauty <onboarding@resend.dev>

# Twilio (instant SMS to Chiara's phone with client details + Host video link)
npx wrangler secret put TWILIO_ACCOUNT_SID
npx wrangler secret put TWILIO_AUTH_TOKEN
npx wrangler secret put TWILIO_FROM_NUMBER
npx wrangler secret put CHIARA_PHONE_NUMBER
```
*(Phone numbers use E.164 format, e.g. `+15551234567`. Keep `STUDIO_PASSCODE` matched to `/studio` — if you set a custom one instead of `wakerobin2026`, also add `VITE_STUDIO_PASSCODE` in GitHub Repo Settings → Secrets → Actions.)*

### 2. Connect Stripe Webhook
In **Stripe Dashboard → Developers → Webhooks → Add endpoint**:
- **Endpoint URL:** `https://wakerobin-booking-api.theperipetycompany.workers.dev/api/webhooks/stripe`
- **Events to listen to:** `checkout.session.completed`, `checkout.session.expired`
- Copy the signing secret (`whsec_...`) and run `npx wrangler secret put STRIPE_WEBHOOK_SECRET`.

### 3. Verify `wakerobinbeauty.com` in Resend (for `hello@wakerobinbeauty.com`)
In **Resend Dashboard → Domains → Add Domain (`wakerobinbeauty.com`)**:
- Add the DKIM + SPF DNS records Resend shows into **GoDaddy DNS** (takes ~2 minutes).
- Once verified, client confirmation emails send straight from `Wakerobin Beauty <hello@wakerobinbeauty.com>` with `wakerobin-color-analysis.ics` attached.

### 4. Re-Deploy Worker After Any Code Edits
```bash
cd worker
npm run types && npm run typecheck && npm run deploy
```
