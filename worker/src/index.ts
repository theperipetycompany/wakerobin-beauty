type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

interface AvailabilityConfig {
  timezone: string;
  weeklySlots: Record<WeekdayIndex, string[]>;
  blockedDates: string[];
  minNoticeHours: number;
  bookingWindowDays: number;
}

interface StoredHeadshotMeta {
  key: string;
  filename: string;
  contentType: string;
}

interface BookingRecord {
  id: string;
  createdAt: string;
  date: string;
  time: string;
  timezone: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  naturalHairStatus?: string;
  naturalHairDetail?: string;
  notes: string;
  amountCents: number;
  status: 'pending_payment' | 'paid' | 'cancelled';
  stripeSessionId?: string;
  smsSent?: boolean;
  headshots: StoredHeadshotMeta[];
}

interface WorkerSecrets {
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STUDIO_PASSCODE?: string;
  TWILIO_ACCOUNT_SID?: string;
  TWILIO_AUTH_TOKEN?: string;
  TWILIO_FROM_NUMBER?: string;
  CHIARA_PHONE_NUMBER?: string;
}

type RuntimeEnv = Env & WorkerSecrets;

const AVAILABILITY_KEY = 'studio:availability:v1';
const BOOKINGS_INDEX_KEY = 'studio:bookings:index:v1';
const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const SLOT_HOLD_SECONDS = 20 * 60; // 20-minute Stripe checkout reservation hold

const DEFAULT_AVAILABILITY: AvailabilityConfig = {
  timezone: 'America/New_York',
  weeklySlots: {
    0: [],
    1: ['10:00', '13:00', '15:00'],
    2: ['10:00', '11:00', '14:00', '16:00'],
    3: ['10:00', '13:00', '15:00'],
    4: ['10:00', '11:00', '14:00', '16:00'],
    5: ['10:00', '13:00'],
    6: ['10:00', '12:00', '14:00'],
  },
  blockedDates: [],
  minNoticeHours: 24,
  bookingWindowDays: 60,
};

function getCorsHeaders(request: Request, env: RuntimeEnv): Record<string, string> {
  const origin = request.headers.get('Origin') ?? '';
  const allowed = [env.ALLOWED_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173'].filter(
    Boolean,
  );
  const allowOrigin = allowed.includes(origin) ? origin : env.ALLOWED_ORIGIN;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Studio-Passcode',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(
  body: unknown,
  request: Request,
  env: RuntimeEnv,
  status = 200,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...getCorsHeaders(request, env),
    },
  });
}

/** Constant-time string comparison via SHA-256 digest + Web Crypto timingSafeEqual */
async function timingSafeStringEqual(provided: string, expected: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(provided)),
    crypto.subtle.digest('SHA-256', enc.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

async function isAuthorizedStudio(request: Request, env: RuntimeEnv): Promise<boolean> {
  const provided = request.headers.get('X-Studio-Passcode')?.trim();
  const expected = env.STUDIO_PASSCODE?.trim();
  if (!provided || !expected) return false;
  return timingSafeStringEqual(provided, expected);
}

async function getAvailability(env: RuntimeEnv): Promise<AvailabilityConfig> {
  const raw = await env.BOOKING_KV.get<AvailabilityConfig>(AVAILABILITY_KEY, 'json');
  if (!raw) return DEFAULT_AVAILABILITY;
  return {
    ...DEFAULT_AVAILABILITY,
    ...raw,
    weeklySlots: {
      ...DEFAULT_AVAILABILITY.weeklySlots,
      ...(raw.weeklySlots ?? {}),
    },
    blockedDates: Array.isArray(raw.blockedDates) ? raw.blockedDates : [],
  };
}

async function listBookings(env: RuntimeEnv): Promise<BookingRecord[]> {
  const ids = (await env.BOOKING_KV.get<string[]>(BOOKINGS_INDEX_KEY, 'json')) ?? [];
  const records = await Promise.all(
    ids.map((id) => env.BOOKING_KV.get<BookingRecord>(`booking:${id}`, 'json')),
  );
  return records
    .filter((b): b is BookingRecord => b !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function saveBookingRecord(env: RuntimeEnv, booking: BookingRecord): Promise<void> {
  await env.BOOKING_KV.put(`booking:${booking.id}`, JSON.stringify(booking));
  const existingIds = (await env.BOOKING_KV.get<string[]>(BOOKINGS_INDEX_KEY, 'json')) ?? [];
  if (!existingIds.includes(booking.id)) {
    const nextIds = [booking.id, ...existingIds].slice(0, 500);
    await env.BOOKING_KV.put(BOOKINGS_INDEX_KEY, JSON.stringify(nextIds));
  }
}

function slotLockKey(date: string, time: string): string {
  return `slot:${date}:${time}`;
}

function formatTime12(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = parseInt(hStr ?? '0', 10);
  const m = parseInt(mStr ?? '0', 10);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** Verify Stripe Webhook `Stripe-Signature` header using Web Crypto HMAC-SHA256 */
async function verifyStripeWebhookSignature(
  payload: string,
  sigHeader: string,
  webhookSecret: string,
): Promise<boolean> {
  const parts = sigHeader.split(',').reduce<Record<string, string[]>>((acc, item) => {
    const [k, v] = item.split('=');
    if (k && v) {
      acc[k] = acc[k] ? [...acc[k], v] : [v];
    }
    return acc;
  }, {});

  const timestamp = parts['t']?.[0];
  const signatures = parts['v1'] ?? [];
  if (!timestamp || signatures.length === 0) return false;

  // Reject webhooks older than 5 minutes to prevent replay attacks
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - parseInt(timestamp, 10));
  if (Number.isNaN(ageSec) || ageSec > 300) return false;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const macBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(`${timestamp}.${payload}`));
  const expectedHex = Array.from(new Uint8Array(macBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  for (const sig of signatures) {
    if (await timingSafeStringEqual(sig, expectedHex)) {
      return true;
    }
  }
  return false;
}

/** Send SMS confirmation to Chiara's phone via Twilio REST API */
async function sendChiaraSms(env: RuntimeEnv, booking: BookingRecord): Promise<boolean> {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, CHIARA_PHONE_NUMBER } = env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_NUMBER || !CHIARA_PHONE_NUMBER) {
    console.log(
      JSON.stringify({
        message: 'twilio_not_configured_skipping_sms',
        bookingId: booking.id,
      }),
    );
    return false;
  }

  const hairSummary =
    booking.naturalHairStatus === 'colored'
      ? `Hair: Dyed/Highlighted (Natural: ${booking.naturalHairDetail || 'unspecified'})`
      : booking.naturalHairStatus === 'grey'
        ? `Hair: Grey/Silver${booking.naturalHairDetail ? ` (Before grey: ${booking.naturalHairDetail})` : ''}`
        : booking.naturalHairStatus === 'natural'
          ? 'Hair: Natural color'
          : '';

  const bodyText = [
    `New Wakerobin Color Analysis booked & paid ($${(booking.amountCents / 100).toFixed(0)})!`,
    `Client: ${booking.clientName}`,
    `When: ${booking.date} at ${formatTime12(booking.time)} (${booking.timezone})`,
    `Phone: ${booking.clientPhone}`,
    `Email: ${booking.clientEmail}`,
    hairSummary,
    `3 headshots are ready in ${env.ALLOWED_ORIGIN}/studio`,
  ]
    .filter(Boolean)
    .join('\n');

  const form = new URLSearchParams({
    To: CHIARA_PHONE_NUMBER,
    From: TWILIO_FROM_NUMBER,
    Body: bodyText,
  });

  const auth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);
  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(TWILIO_ACCOUNT_SID)}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    },
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'twilio_sms_failed',
        bookingId: booking.id,
        status: res.status,
        error: errText.slice(0, 300),
      }),
    );
    return false;
  }

  console.log(JSON.stringify({ message: 'twilio_sms_sent', bookingId: booking.id }));
  return true;
}

async function handlePublicAvailability(request: Request, env: RuntimeEnv): Promise<Response> {
  const [config, bookings] = await Promise.all([getAvailability(env), listBookings(env)]);
  const reservedSlots: Array<{ date: string; time: string }> = [];

  for (const b of bookings) {
    if (b.status === 'paid') {
      reservedSlots.push({ date: b.date, time: b.time });
    } else if (b.status === 'pending_payment') {
      const stillHeld = await env.BOOKING_KV.get(slotLockKey(b.date, b.time));
      if (stillHeld) {
        reservedSlots.push({ date: b.date, time: b.time });
      }
    }
  }

  return jsonResponse({ config, reservedSlots }, request, env);
}

async function handleCreateCheckout(request: Request, env: RuntimeEnv): Promise<Response> {
  if (!env.STRIPE_SECRET_KEY) {
    return jsonResponse(
      { error: 'Stripe checkout is not yet configured on this server.' },
      request,
      env,
      503,
    );
  }

  const formData = await request.formData();
  const name = String(formData.get('name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();
  const date = String(formData.get('date') ?? '').trim();
  const time = String(formData.get('time') ?? '').trim();
  const timezone = String(formData.get('timezone') ?? env.STUDIO_TIMEZONE).trim();
  const naturalHairStatus = String(formData.get('naturalHairStatus') ?? '').trim();
  const naturalHairDetail = String(formData.get('naturalHairDetail') ?? '').trim();
  const notes = String(formData.get('notes') ?? '').trim();
  const returnOriginRaw = String(formData.get('returnOrigin') ?? env.ALLOWED_ORIGIN).trim();
  const returnOrigin =
    returnOriginRaw === env.ALLOWED_ORIGIN || returnOriginRaw.startsWith('http://localhost:')
      ? returnOriginRaw
      : env.ALLOWED_ORIGIN;

  if (!name || !email || !phone || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    return jsonResponse(
      { error: 'Please complete your name, email, phone, date, and time slot.' },
      request,
      env,
      400,
    );
  }

  // Ensure slot is not already paid or actively held
  const lockKey = slotLockKey(date, time);
  const existingLock = await env.BOOKING_KV.get(lockKey);
  if (existingLock) {
    return jsonResponse(
      { error: 'That time slot was just reserved. Please pick another open time on the calendar.' },
      request,
      env,
      409,
    );
  }

  // Validate and stream all 3 high-resolution headshots directly into R2
  const files: File[] = [];
  for (const field of ['headshot_1', 'headshot_2', 'headshot_3']) {
    const entry = formData.get(field);
    if (!(entry instanceof File) || entry.size === 0) {
      return jsonResponse(
        { error: 'All 3 headshot photos are required before proceeding to payment.' },
        request,
        env,
        400,
      );
    }
    if (entry.size > MAX_PHOTO_BYTES) {
      return jsonResponse(
        { error: `"${entry.name}" exceeds the 15 MB per-photo limit.` },
        request,
        env,
        400,
      );
    }
    files.push(entry);
  }

  const bookingId = crypto.randomUUID();
  const uploadedHeadshots: StoredHeadshotMeta[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const safeExt = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const key = `bookings/${bookingId}/headshot-${i + 1}-${crypto.randomUUID()}.${safeExt || 'jpg'}`;
    const contentType = file.type || 'image/jpeg';

    await env.HEADSHOTS_BUCKET.put(key, file.stream(), {
      httpMetadata: { contentType },
      customMetadata: {
        bookingId,
        slotIndex: String(i + 1),
        originalFilename: file.name,
      },
    });

    uploadedHeadshots.push({
      key,
      filename: file.name,
      contentType,
    });
  }

  // Reserve slot temporarily while client finishes Stripe checkout
  await env.BOOKING_KV.put(lockKey, bookingId, { expirationTtl: SLOT_HOLD_SECONDS });

  const amountCents = Number(env.CONSULTATION_PRICE_CENTS) || 10000;

  // Create Stripe Checkout Session via REST API (cards + Apple Pay + Google Pay)
  const stripeParams = new URLSearchParams({
    mode: 'payment',
    customer_email: email,
    success_url: `${returnOrigin}/?booking=success&session_id={CHECKOUT_SESSION_ID}#book`,
    cancel_url: `${returnOrigin}/?booking=cancelled#book`,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(amountCents),
    'line_items[0][price_data][product_data][name]': 'Personal Color Analysis — Wakerobin Beauty',
    'line_items[0][price_data][product_data][description]': `1-Hour Virtual Session (${date} at ${formatTime12(time)} ${timezone}) + Personal Color Profile`,
    'metadata[booking_id]': bookingId,
    'metadata[date]': date,
    'metadata[time]': time,
    'metadata[client_name]': name,
    expires_at: String(Math.floor(Date.now() / 1000) + 30 * 60),
  });

  const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: stripeParams.toString(),
  });

  if (!stripeRes.ok) {
    // Release slot hold on Stripe error
    await env.BOOKING_KV.delete(lockKey);
    const errBody = await stripeRes.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'stripe_checkout_creation_failed',
        status: stripeRes.status,
        error: errBody.slice(0, 400),
      }),
    );
    return jsonResponse(
      { error: 'Unable to start Stripe checkout right now. Please try again shortly.' },
      request,
      env,
      502,
    );
  }

  const session = (await stripeRes.json()) as { id: string; url: string };

  const booking: BookingRecord = {
    id: bookingId,
    createdAt: new Date().toISOString(),
    date,
    time,
    timezone,
    clientName: name,
    clientEmail: email,
    clientPhone: phone,
    naturalHairStatus: naturalHairStatus || undefined,
    naturalHairDetail: naturalHairDetail || undefined,
    notes,
    amountCents,
    status: 'pending_payment',
    stripeSessionId: session.id,
    smsSent: false,
    headshots: uploadedHeadshots,
  };

  await saveBookingRecord(env, booking);
  await env.BOOKING_KV.put(`stripe-session:${session.id}`, bookingId, { expirationTtl: 86400 * 7 });

  console.log(
    JSON.stringify({
      message: 'checkout_session_created',
      bookingId,
      date,
      time,
      photoCount: uploadedHeadshots.length,
    }),
  );

  return jsonResponse({ checkoutUrl: session.url, booking }, request, env, 201);
}

async function handleStripeWebhook(
  request: Request,
  env: RuntimeEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    return new Response('Webhook secret not configured', { status: 500 });
  }

  const signature = request.headers.get('Stripe-Signature');
  if (!signature) return new Response('Missing Stripe-Signature', { status: 400 });

  const rawBody = await request.text();
  const valid = await verifyStripeWebhookSignature(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  if (!valid) {
    console.error(JSON.stringify({ message: 'stripe_webhook_invalid_signature' }));
    return new Response('Invalid signature', { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    type: string;
    data: { object: { id?: string; metadata?: { booking_id?: string } } };
  };

  const bookingId = event.data?.object?.metadata?.booking_id;
  if (!bookingId) return new Response('OK', { status: 200 });

  const booking = await env.BOOKING_KV.get<BookingRecord>(`booking:${bookingId}`, 'json');
  if (!booking) return new Response('OK', { status: 200 });

  if (event.type === 'checkout.session.completed' && booking.status !== 'paid') {
    const updated: BookingRecord = { ...booking, status: 'paid' };
    // Permanently lock the booked time slot
    await env.BOOKING_KV.put(slotLockKey(booking.date, booking.time), booking.id);
    await saveBookingRecord(env, updated);

    // Send Twilio SMS to Chiara asynchronously so Stripe gets an instant 200 OK
    ctx.waitUntil(
      sendChiaraSms(env, updated).then(async (sent) => {
        if (sent) {
          await saveBookingRecord(env, { ...updated, smsSent: true });
        }
      }),
    );

    console.log(JSON.stringify({ message: 'booking_paid_confirmed', bookingId }));
  } else if (event.type === 'checkout.session.expired' && booking.status === 'pending_payment') {
    await env.BOOKING_KV.delete(slotLockKey(booking.date, booking.time));
    await saveBookingRecord(env, { ...booking, status: 'cancelled' });
    console.log(JSON.stringify({ message: 'booking_hold_expired', bookingId }));
  }

  return new Response('OK', { status: 200 });
}

async function handleVerifyCheckout(request: Request, env: RuntimeEnv): Promise<Response> {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('session_id')?.trim();
  if (!sessionId) {
    return jsonResponse({ error: 'Missing session_id' }, request, env, 400);
  }

  const bookingId = await env.BOOKING_KV.get(`stripe-session:${sessionId}`);
  if (!bookingId) {
    return jsonResponse({ status: 'unknown' }, request, env, 404);
  }

  const booking = await env.BOOKING_KV.get<BookingRecord>(`booking:${bookingId}`, 'json');
  if (!booking) {
    return jsonResponse({ status: 'unknown' }, request, env, 404);
  }

  return jsonResponse(
    {
      status: booking.status,
      date: booking.date,
      time: booking.time,
      timezone: booking.timezone,
      clientName: booking.clientName,
    },
    request,
    env,
  );
}

export default {
  async fetch(request: Request, env: RuntimeEnv, ctx: ExecutionContext): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: getCorsHeaders(request, env) });
    }

    const url = new URL(request.url);
    const { pathname } = url;

    try {
      // Public endpoints
      if (request.method === 'GET' && pathname === '/api/availability') {
        return await handlePublicAvailability(request, env);
      }

      if (request.method === 'POST' && pathname === '/api/bookings/checkout') {
        return await handleCreateCheckout(request, env);
      }

      if (request.method === 'GET' && pathname === '/api/bookings/verify') {
        return await handleVerifyCheckout(request, env);
      }

      if (request.method === 'POST' && pathname === '/api/webhooks/stripe') {
        return await handleStripeWebhook(request, env, ctx);
      }

      // Authenticated Private Studio endpoints
      if (pathname.startsWith('/api/admin/')) {
        const authed = await isAuthorizedStudio(request, env);
        if (!authed) {
          return jsonResponse({ error: 'Unauthorized' }, request, env, 401);
        }

        if (request.method === 'PUT' && pathname === '/api/admin/availability') {
          const nextConfig = (await request.json()) as AvailabilityConfig;
          await env.BOOKING_KV.put(AVAILABILITY_KEY, JSON.stringify(nextConfig));
          console.log(JSON.stringify({ message: 'availability_updated', timezone: nextConfig.timezone }));
          return jsonResponse({ ok: true }, request, env);
        }

        if (request.method === 'GET' && pathname === '/api/admin/bookings') {
          const bookings = await listBookings(env);
          return jsonResponse({ bookings }, request, env);
        }

        if (request.method === 'GET' && pathname.startsWith('/api/admin/photos/')) {
          const key = decodeURIComponent(pathname.slice('/api/admin/photos/'.length));
          if (!key.startsWith('bookings/')) {
            return jsonResponse({ error: 'Invalid photo key' }, request, env, 400);
          }
          const object = await env.HEADSHOTS_BUCKET.get(key);
          if (!object) {
            return jsonResponse({ error: 'Photo not found' }, request, env, 404);
          }
          return new Response(object.body, {
            headers: {
              'Content-Type': object.httpMetadata?.contentType ?? 'image/jpeg',
              'Cache-Control': 'private, max-age=3600',
              ...getCorsHeaders(request, env),
            },
          });
        }
      }

      return jsonResponse({ error: 'Not found' }, request, env, 404);
    } catch (error) {
      console.error(
        JSON.stringify({
          message: 'unhandled_worker_error',
          path: pathname,
          method: request.method,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
      return jsonResponse({ error: 'Internal server error' }, request, env, 500);
    }
  },
} satisfies ExportedHandler<RuntimeEnv>;
