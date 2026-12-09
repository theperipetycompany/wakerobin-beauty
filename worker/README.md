# Wakerobin Booking API (Cloudflare Worker)

Powers live calendar availability, private **Cloudflare R2** storage for the 3 high-resolution headshot photos, **Stripe \$100 Checkout** (Credit/Debit, Apple Pay, Google Pay), and instant **Twilio SMS** alerts to Chiara's phone when a booking is paid.

## Live Deployment Status
- **Worker URL:** `https://wakerobin-booking-api.theperipetycompany.workers.dev`
- **R2 Bucket:** `wakerobin-headshots`
- **KV Namespace:** `BOOKING_KV` (`1e4c0380a4d54c45bff4ef87ab622218`)
- **Stripe Webhook URL:** `https://wakerobin-booking-api.theperipetycompany.workers.dev/api/webhooks/stripe`

## Remaining Secret & Webhook Setup

### 1. Add Your Secrets (Run in `worker/` — Never Committed to Git)
```bash
cd worker
npx wrangler secret put STUDIO_PASSCODE
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put STRIPE_WEBHOOK_SECRET
npx wrangler secret put TWILIO_ACCOUNT_SID
npx wrangler secret put TWILIO_AUTH_TOKEN
npx wrangler secret put TWILIO_FROM_NUMBER
npx wrangler secret put CHIARA_PHONE_NUMBER
```
*(Phone numbers use E.164 format, e.g. `+15551234567`. Set `STUDIO_PASSCODE` to the same passcode Chiara uses on `/studio` — if you pick a custom one instead of `wakerobin2026`, also add it as `VITE_STUDIO_PASSCODE` in GitHub Repo Settings → Secrets → Actions.)*

### 2. Connect Stripe Webhook
In **Stripe Dashboard → Developers → Webhooks → Add endpoint**:
- **Endpoint URL:** `https://wakerobin-booking-api.theperipetycompany.workers.dev/api/webhooks/stripe`
- **Events to listen to:** `checkout.session.completed`, `checkout.session.expired`
- Copy the signing secret (`whsec_...`) and run `npx wrangler secret put STRIPE_WEBHOOK_SECRET`.

### 3. Re-Deploy Worker After Any Code Edits
```bash
cd worker
npm run types && npm run typecheck && npm run deploy
```
