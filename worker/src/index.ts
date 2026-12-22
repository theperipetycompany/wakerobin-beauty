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

interface ManualClientPhotoMeta {
  id: string;
  key: string;
  label: string;
  shortLabel: string;
  filename: string;
  contentType: string;
  staticUrl?: string;
}

interface ManualClientCallMeta {
  date: string;
  time: string;
  timezone: string;
  clientEmail?: string;
  videoRoomName?: string;
  videoRoomUrl?: string;
  /** Host-only Daily.co join link with owner token — returned only on /api/admin/* */
  videoHostUrl?: string;
  icsSequence?: number;
  emailSent?: boolean;
  scheduledAt: string;
  updatedAt: string;
}

interface ManualClientRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  sheet: Record<string, unknown>;
  coverPhotoIndex: number | null;
  photos: ManualClientPhotoMeta[];
  scheduledCall?: ManualClientCallMeta;
}

interface PublishedProfileRecord {
  token: string;
  publishedAt: string;
  updatedAt: string;
  sheet: Record<string, unknown>;
  coverPhotoKey?: string;
  coverPhotoContentType?: string;
  coverPhotoStaticUrl?: string;
}

interface BookingPhotoRequestSummary {
  token: string;
  requestedAt: string;
  requestedSlots: number[];
  reasons: string[];
  note?: string;
  fulfilledAt?: string;
}

interface PhotoRequestTokenRecord {
  token: string;
  bookingId: string;
  requestedSlots: number[];
  reasons: string[];
  note?: string;
  createdAt: string;
  fulfilledAt?: string;
}

const PHOTO_SLOT_LABELS: Record<number, string> = {
  1: 'Photo 1 · Natural Daylight',
  2: 'Photo 2 · Hair Pulled Back',
  3: 'Photo 3 · Close-Up Features',
};

const PHOTO_REQUEST_TTL_SECONDS = 14 * 86400; // 14-day private upload link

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
  stripePaymentIntentId?: string;
  stripeAmountPaidCents?: number;
  icsSequence?: number;
  rescheduledAt?: string;
  photoRequest?: BookingPhotoRequestSummary;
  smsSent?: boolean;
  emailSent?: boolean;
  videoRoomName?: string;
  videoRoomUrl?: string;
  /** Host-only Daily.co join link with owner token — returned only to /api/admin/* and Chiara's SMS/email */
  videoHostUrl?: string;
  /** Set when this session was booked by redeeming a Gift Certificate */
  giftCode?: string;
  giftedByName?: string;
  headshots: StoredHeadshotMeta[];
}

type GiftDeliveryMethod = 'email_recipient' | 'buyer_only';
type GiftStatus = 'pending_payment' | 'active' | 'redeemed' | 'refunded' | 'cancelled';

interface GiftCertificateRecord {
  id: string;
  code: string;
  createdAt: string;
  updatedAt: string;
  status: GiftStatus;
  amountCents: number;
  stripeAmountPaidCents?: number;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  isComplimentary?: boolean;
  buyerName: string;
  buyerEmail: string;
  recipientName: string;
  recipientEmail?: string;
  deliveryMethod: GiftDeliveryMethod;
  personalMessage?: string;
  buyerEmailSent?: boolean;
  recipientEmailSent?: boolean;
  redeemedAt?: string;
  redeemedBookingId?: string;
  redeemedByName?: string;
  redeemedByEmail?: string;
  refundedAt?: string;
  refundId?: string;
}

interface WorkerSecrets {
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STUDIO_PASSCODE?: string;
  TWILIO_ACCOUNT_SID?: string;
  TWILIO_AUTH_TOKEN?: string;
  TWILIO_FROM_NUMBER?: string;
  CHIARA_PHONE_NUMBER?: string;
  DAILY_API_KEY?: string;
  RESEND_API_KEY?: string;
  RESEND_RECEIVING_API_KEY?: string;
  RESEND_WEBHOOK_SECRET?: string;
  EMAIL_FROM?: string;
  CHIARA_EMAIL?: string;
}

type RuntimeEnv = Env & WorkerSecrets;

const AVAILABILITY_KEY = 'studio:availability:v1';
const BOOKINGS_INDEX_KEY = 'studio:bookings:index:v1';
const MANUAL_CLIENTS_INDEX_KEY = 'studio:manual-clients:index:v1';
const PUBLISHED_PROFILES_INDEX_KEY = 'studio:published-profiles:index:v1';
const GIFTS_INDEX_KEY = 'studio:gifts:index:v1';
const MAX_MANUAL_CLIENTS = 200;
const MAX_PUBLISHED_PROFILES = 1000;
const MAX_GIFTS = 1000;
const MAX_MANUAL_PHOTOS = 3;
const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const SLOT_HOLD_SECONDS = 35 * 60; // 35-minute KV hold (strictly longer than 30-min Stripe Checkout expiry)
const STRIPE_CHECKOUT_EXPIRY_SECONDS = 30 * 60;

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
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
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

/** Exact-origin allowlist for Stripe success_url / cancel_url redirects (prevents open redirect). */
function resolveSafeReturnOrigin(raw: string, env: RuntimeEnv): string {
  const trimmed = raw.trim();
  if (!trimmed) return env.ALLOWED_ORIGIN;
  try {
    const parsed = new URL(trimmed);
    const allowed = new Set(
      [env.ALLOWED_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173'].filter(Boolean),
    );
    if (parsed.origin === trimmed && !parsed.username && !parsed.password && allowed.has(parsed.origin)) {
      return parsed.origin;
    }
  } catch {
    // Fall back to configured origin
  }
  return env.ALLOWED_ORIGIN;
}

/** Lightweight per-IP KV rate limiter for public & auth endpoints. */
async function checkIpRateLimit(
  request: Request,
  env: RuntimeEnv,
  bucket: string,
  maxRequests: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; count: number }> {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const key = `rl:${bucket}:${ip}`;
  const current = parseInt((await env.BOOKING_KV.get(key)) || '0', 10);
  if (current >= maxRequests) {
    return { allowed: false, count: current };
  }
  await env.BOOKING_KV.put(key, String(current + 1), {
    expirationTtl: Math.max(60, windowSeconds),
  });
  return { allowed: true, count: current + 1 };
}

function isSupportedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return /\.(heic|heif|jpe?g|png|webp|avif)$/i.test(file.name);
}

/** Validate a YYYY-MM-DD + HH:MM booking request against Chiara's real AvailabilityConfig. */
async function validateBookableSlot(
  env: RuntimeEnv,
  dateStr: string,
  timeStr: string,
): Promise<{ ok: true; timezone: string } | { ok: false; error: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(timeStr)) {
    return { ok: false, error: 'Please select a valid date and time slot.' };
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return { ok: false, error: 'Please select a valid time slot.' };
  }
  const utcDateCheck = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  if (
    utcDateCheck.getUTCFullYear() !== y ||
    utcDateCheck.getUTCMonth() !== m - 1 ||
    utcDateCheck.getUTCDate() !== d
  ) {
    return { ok: false, error: 'Please select a valid calendar date.' };
  }

  const config = await getAvailability(env);
  if (config.blockedDates.includes(dateStr)) {
    return {
      ok: false,
      error: 'That date is no longer available on Chiara’s calendar. Please choose another day.',
    };
  }

  const weekday = utcDateCheck.getUTCDay() as WeekdayIndex;
  const openSlots = config.weeklySlots[weekday] ?? [];
  if (!openSlots.includes(timeStr)) {
    return {
      ok: false,
      error: 'That time slot is not open on Chiara’s schedule. Please pick an available time.',
    };
  }

  const startUtc = zonedWallTimeToUtc(dateStr, timeStr, config.timezone);
  const nowMs = Date.now();
  const minAllowedMs = nowMs + config.minNoticeHours * 60 * 60 * 1000;
  const maxAllowedMs = nowMs + (config.bookingWindowDays + 1) * 24 * 60 * 60 * 1000;

  if (startUtc.getTime() < minAllowedMs) {
    return {
      ok: false,
      error: `Sessions require at least ${config.minNoticeHours} hours advance notice. Please choose a later slot.`,
    };
  }
  if (startUtc.getTime() > maxAllowedMs) {
    return {
      ok: false,
      error: `Bookings are open up to ${config.bookingWindowDays} days ahead. Please choose an earlier date.`,
    };
  }

  return { ok: true, timezone: config.timezone };
}

/** Delete an unpaid/expired pending booking from KV, R2, and index, releasing its slot only if still owned. */
async function purgePendingBooking(env: RuntimeEnv, booking: BookingRecord): Promise<void> {
  const lockKey = slotLockKey(booking.date, booking.time);
  const lockOwner = await env.BOOKING_KV.get(lockKey);

  await Promise.all([
    lockOwner === booking.id ? env.BOOKING_KV.delete(lockKey) : Promise.resolve(),
    ...(booking.headshots ?? []).map((h) =>
      env.HEADSHOTS_BUCKET.delete(h.key).catch(() => undefined),
    ),
    env.BOOKING_KV.delete(`booking:${booking.id}`),
    booking.stripeSessionId
      ? env.BOOKING_KV.delete(`stripe-session:${booking.stripeSessionId}`)
      : Promise.resolve(),
  ]);

  const existingIds = (await env.BOOKING_KV.get<string[]>(BOOKINGS_INDEX_KEY, 'json')) ?? [];
  if (existingIds.includes(booking.id)) {
    await env.BOOKING_KV.put(
      BOOKINGS_INDEX_KEY,
      JSON.stringify(existingIds.filter((id) => id !== booking.id)),
    );
  }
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

async function listBookings(
  env: RuntimeEnv,
  opts: { includePending?: boolean } = {},
): Promise<BookingRecord[]> {
  const ids = (await env.BOOKING_KV.get<string[]>(BOOKINGS_INDEX_KEY, 'json')) ?? [];
  const records = await Promise.all(
    ids.map((id) => env.BOOKING_KV.get<BookingRecord>(`booking:${id}`, 'json')),
  );
  return records
    .filter((b): b is BookingRecord => {
      if (!b || b.status === 'cancelled') return false;
      if (!opts.includePending && b.status !== 'paid') return false;
      return true;
    })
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

async function listManualClients(env: RuntimeEnv): Promise<ManualClientRecord[]> {
  const ids = (await env.BOOKING_KV.get<string[]>(MANUAL_CLIENTS_INDEX_KEY, 'json')) ?? [];
  const records = await Promise.all(
    ids.map((id) => env.BOOKING_KV.get<ManualClientRecord>(`manual-client:${id}`, 'json')),
  );
  return records
    .filter((c): c is ManualClientRecord => c !== null)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

async function saveManualClientRecord(env: RuntimeEnv, record: ManualClientRecord): Promise<void> {
  await env.BOOKING_KV.put(`manual-client:${record.id}`, JSON.stringify(record));
  const existingIds =
    (await env.BOOKING_KV.get<string[]>(MANUAL_CLIENTS_INDEX_KEY, 'json')) ?? [];
  const nextIds = [record.id, ...existingIds.filter((id) => id !== record.id)].slice(
    0,
    MAX_MANUAL_CLIENTS,
  );
  await env.BOOKING_KV.put(MANUAL_CLIENTS_INDEX_KEY, JSON.stringify(nextIds));
}

const GIFT_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function generateGiftCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let raw = '';
  for (let i = 0; i < 8; i++) {
    raw += GIFT_CODE_ALPHABET[bytes[i] % GIFT_CODE_ALPHABET.length];
  }
  return `WRG-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

function normalizeGiftCode(input: string): string {
  const cleaned = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length === 11 && cleaned.startsWith('WRG')) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 7)}-${cleaned.slice(7, 11)}`;
  }
  return input.trim().toUpperCase();
}

async function listGiftCertificates(env: RuntimeEnv): Promise<GiftCertificateRecord[]> {
  const ids = (await env.BOOKING_KV.get<string[]>(GIFTS_INDEX_KEY, 'json')) ?? [];
  const records = await Promise.all(
    ids.map((id) => env.BOOKING_KV.get<GiftCertificateRecord>(`gift:${id}`, 'json')),
  );
  return records
    .filter((g): g is GiftCertificateRecord => g !== null && g.status !== 'pending_payment')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function saveGiftCertificateRecord(
  env: RuntimeEnv,
  gift: GiftCertificateRecord,
): Promise<void> {
  await env.BOOKING_KV.put(`gift:${gift.id}`, JSON.stringify(gift));
  await env.BOOKING_KV.put(`gift-code:${normalizeGiftCode(gift.code)}`, gift.id);
  const existingIds = (await env.BOOKING_KV.get<string[]>(GIFTS_INDEX_KEY, 'json')) ?? [];
  const nextIds = [gift.id, ...existingIds.filter((id) => id !== gift.id)].slice(0, MAX_GIFTS);
  await env.BOOKING_KV.put(GIFTS_INDEX_KEY, JSON.stringify(nextIds));
}

async function findGiftByCode(
  env: RuntimeEnv,
  rawCode: string,
): Promise<GiftCertificateRecord | null> {
  const code = normalizeGiftCode(rawCode);
  if (!/^WRG-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return null;
  const giftId = await env.BOOKING_KV.get(`gift-code:${code}`);
  if (!giftId) return null;
  return await env.BOOKING_KV.get<GiftCertificateRecord>(`gift:${giftId}`, 'json');
}

interface IncomingManualPhotoSlot {
  id: string;
  label: string;
  shortLabel: string;
  existingKey?: string;
  uploadField?: string;
  filename?: string;
  contentType?: string;
  staticUrl?: string;
}

function isValidManualClientId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{4,80}$/.test(id);
}

async function handleSaveManualClient(
  request: Request,
  env: RuntimeEnv,
  clientId: string,
): Promise<Response> {
  if (!isValidManualClientId(clientId)) {
    return jsonResponse({ error: 'Invalid manual client ID.' }, request, env, 400);
  }

  const existing = await env.BOOKING_KV.get<ManualClientRecord>(`manual-client:${clientId}`, 'json');
  const existingKeySet = new Set(
    (existing?.photos ?? []).map((p) => p.key).filter((k) => k.startsWith(`manual/${clientId}/`)),
  );

  let sheetData: Record<string, unknown> | null = null;
  let coverPhotoIndex: number | null = 0;
  let incomingSlots: IncomingManualPhotoSlot[] = [];
  let syncPublishedTimestamp = false;
  let formData: FormData | null = null;

  const contentTypeHeader = request.headers.get('Content-Type') ?? '';
  if (contentTypeHeader.includes('multipart/form-data')) {
    try {
      formData = await request.formData();
      const rawPayload = String(formData.get('payload') ?? '');
      const parsed = JSON.parse(rawPayload) as {
        sheet?: Record<string, unknown>;
        coverPhotoIndex?: number | null;
        photoSlots?: IncomingManualPhotoSlot[];
        syncPublishedTimestamp?: boolean;
      };
      sheetData = parsed.sheet && typeof parsed.sheet === 'object' ? parsed.sheet : null;
      coverPhotoIndex =
        parsed.coverPhotoIndex === null
          ? null
          : typeof parsed.coverPhotoIndex === 'number'
            ? parsed.coverPhotoIndex
            : 0;
      incomingSlots = Array.isArray(parsed.photoSlots) ? parsed.photoSlots : [];
      syncPublishedTimestamp = parsed.syncPublishedTimestamp === true;
    } catch {
      return jsonResponse({ error: 'Invalid multipart manual client payload.' }, request, env, 400);
    }
  } else {
    try {
      const parsed = (await request.json()) as {
        sheet?: Record<string, unknown>;
        coverPhotoIndex?: number | null;
        photoSlots?: IncomingManualPhotoSlot[];
        syncPublishedTimestamp?: boolean;
      };
      sheetData = parsed.sheet && typeof parsed.sheet === 'object' ? parsed.sheet : null;
      coverPhotoIndex =
        parsed.coverPhotoIndex === null
          ? null
          : typeof parsed.coverPhotoIndex === 'number'
            ? parsed.coverPhotoIndex
            : 0;
      incomingSlots = Array.isArray(parsed.photoSlots) ? parsed.photoSlots : [];
      syncPublishedTimestamp = parsed.syncPublishedTimestamp === true;
    } catch {
      return jsonResponse({ error: 'Invalid JSON manual client payload.' }, request, env, 400);
    }
  }

  if (!sheetData) {
    return jsonResponse({ error: 'Missing client profile sheet data.' }, request, env, 400);
  }

  if (incomingSlots.length > MAX_MANUAL_PHOTOS) {
    return jsonResponse(
      { error: `Manual clients support up to ${MAX_MANUAL_PHOTOS} photos.` },
      request,
      env,
      400,
    );
  }

  const finalPhotos: ManualClientPhotoMeta[] = [];
  const newlyUploadedKeys: string[] = [];

  try {
    for (let i = 0; i < incomingSlots.length; i++) {
      const slot = incomingSlots[i];
      const slotId =
        typeof slot.id === 'string' && slot.id.trim()
          ? slot.id.trim().slice(0, 80)
          : `photo-${i + 1}`;
      const label =
        typeof slot.label === 'string' && slot.label.trim()
          ? slot.label.trim().slice(0, 60)
          : `${i + 1} · Photo ${i + 1}`;
      const shortLabel =
        typeof slot.shortLabel === 'string' && slot.shortLabel.trim()
          ? slot.shortLabel.trim().slice(0, 30)
          : `Photo ${i + 1}`;

      if (slot.uploadField && formData) {
        const entry = formData.get(slot.uploadField);
        if (!(entry instanceof File) || entry.size === 0) {
          return jsonResponse(
            { error: `Uploaded photo for slot ${i + 1} is empty or missing.` },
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
        const mime = entry.type || 'image/jpeg';
        if (!mime.startsWith('image/')) {
          return jsonResponse(
            { error: `"${entry.name}" must be an image file.` },
            request,
            env,
            400,
          );
        }

        const safeExt = (entry.name.split('.').pop() || 'jpg')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');
        const key = `manual/${clientId}/photo-${i + 1}-${crypto.randomUUID()}.${safeExt || 'jpg'}`;

        await env.HEADSHOTS_BUCKET.put(key, entry.stream(), {
          httpMetadata: { contentType: mime },
          customMetadata: {
            manualClientId: clientId,
            slotIndex: String(i + 1),
            originalFilename: entry.name.slice(0, 120),
          },
        });
        newlyUploadedKeys.push(key);

        finalPhotos.push({
          id: slotId,
          key,
          label,
          shortLabel,
          filename: entry.name.slice(0, 120),
          contentType: mime,
        });
      } else if (slot.existingKey && existingKeySet.has(slot.existingKey)) {
        const prevMeta = existing?.photos.find((p) => p.key === slot.existingKey);
        finalPhotos.push({
          id: slotId,
          key: slot.existingKey,
          label,
          shortLabel,
          filename: slot.filename || prevMeta?.filename || `photo-${i + 1}.jpg`,
          contentType: slot.contentType || prevMeta?.contentType || 'image/jpeg',
        });
      } else if (
        typeof slot.staticUrl === 'string' &&
        slot.staticUrl.startsWith('/') &&
        !slot.staticUrl.includes('..')
      ) {
        finalPhotos.push({
          id: slotId,
          key: '',
          label,
          shortLabel,
          filename: slot.filename || `photo-${i + 1}.webp`,
          contentType: slot.contentType || 'image/webp',
          staticUrl: slot.staticUrl.slice(0, 200),
        });
      }
    }
  } catch (uploadErr) {
    // Roll back any newly uploaded R2 photos if an error occurred partway through
    await Promise.all(
      newlyUploadedKeys.map((k) => env.HEADSHOTS_BUCKET.delete(k).catch(() => undefined)),
    );
    throw uploadErr;
  }

  const normalizedCoverIndex =
    coverPhotoIndex === null
      ? null
      : finalPhotos.length === 0
        ? 0
        : Math.max(0, Math.min(Math.floor(coverPhotoIndex), finalPhotos.length - 1));

  const nowIso = new Date().toISOString();
  const record: ManualClientRecord = {
    id: clientId,
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
    sheet: {
      ...sheetData,
      id: clientId,
      bookingId: undefined,
      updatedAt: nowIso,
      ...(syncPublishedTimestamp ? { publishedUpdatedAt: nowIso } : {}),
      coverPhotoIndex: normalizedCoverIndex,
    },
    coverPhotoIndex: normalizedCoverIndex,
    photos: finalPhotos,
    scheduledCall: existing?.scheduledCall,
  };

  await saveManualClientRecord(env, record);

  // Clean up any removed R2 photos from previous revision
  const retainedKeySet = new Set(finalPhotos.map((p) => p.key).filter(Boolean));
  const removedKeys = Array.from(existingKeySet).filter((k) => !retainedKeySet.has(k));
  if (removedKeys.length > 0) {
    await Promise.all(
      removedKeys.map((k) => env.HEADSHOTS_BUCKET.delete(k).catch(() => undefined)),
    );
  }

  console.log(
    JSON.stringify({
      message: 'manual_client_saved',
      clientId,
      photoCount: finalPhotos.length,
      uploadedCount: newlyUploadedKeys.length,
      removedCount: removedKeys.length,
    }),
  );

  return jsonResponse({ ok: true, client: record }, request, env);
}

async function handleDeleteManualClient(
  request: Request,
  env: RuntimeEnv,
  clientId: string,
): Promise<Response> {
  if (!isValidManualClientId(clientId)) {
    return jsonResponse({ error: 'Invalid manual client ID.' }, request, env, 400);
  }

  const existing = await env.BOOKING_KV.get<ManualClientRecord>(`manual-client:${clientId}`, 'json');
  if (!existing) {
    return jsonResponse({ error: 'Manual client not found.' }, request, env, 404);
  }

  if (existing.scheduledCall?.videoRoomName) {
    await deleteDailyConsultationRoom(env, existing.scheduledCall.videoRoomName);
  }
  if (existing.scheduledCall?.date && existing.scheduledCall?.time) {
    const lockKey = slotLockKey(existing.scheduledCall.date, existing.scheduledCall.time);
    const lockOwner = await env.BOOKING_KV.get(lockKey);
    if (lockOwner === `manual:${clientId}`) {
      await env.BOOKING_KV.delete(lockKey);
    }
  }

  const keysToDelete = (existing.photos ?? [])
    .map((p) => p.key)
    .filter((k) => k.startsWith(`manual/${clientId}/`));

  await Promise.all(keysToDelete.map((k) => env.HEADSHOTS_BUCKET.delete(k).catch(() => undefined)));
  await env.BOOKING_KV.delete(`manual-client:${clientId}`);

  const existingIds =
    (await env.BOOKING_KV.get<string[]>(MANUAL_CLIENTS_INDEX_KEY, 'json')) ?? [];
  const nextIds = existingIds.filter((id) => id !== clientId);
  await env.BOOKING_KV.put(MANUAL_CLIENTS_INDEX_KEY, JSON.stringify(nextIds));

  console.log(
    JSON.stringify({
      message: 'manual_client_deleted',
      clientId,
      deletedPhotos: keysToDelete.length,
    }),
  );

  return jsonResponse({ ok: true, id: clientId }, request, env);
}

/** Build an RFC 5545 .ics calendar invite or cancellation for a scheduled manual client call. */
function buildManualCallIcs(
  opts: {
    clientId: string;
    clientName: string;
    clientEmail?: string;
    date: string;
    time: string;
    timezone: string;
    videoRoomUrl?: string;
    videoHostUrl?: string;
    icsSequence?: number;
  },
  role: 'client' | 'host' = 'client',
  method: 'REQUEST' | 'CANCEL' = 'REQUEST',
): string {
  const isCancel = method === 'CANCEL';
  const startUtc = zonedWallTimeToUtc(opts.date, opts.time, opts.timezone);
  const endUtc = new Date(startUtc.getTime() + 60 * 60 * 1000);
  const nowUtc = new Date();
  const sequence = (opts.icsSequence ?? 0) + (isCancel ? 1 : 0);
  const joinUrl =
    role === 'host' ? opts.videoHostUrl || opts.videoRoomUrl : opts.videoRoomUrl;

  const summary =
    role === 'host'
      ? `${isCancel ? 'CANCELLED: ' : ''}Personal Color Analysis — ${opts.clientName}`
      : `${isCancel ? 'CANCELLED: ' : ''}Personal Color Analysis — Wakerobin Beauty`;

  const descLines = isCancel
    ? [
        'This virtual Personal Color Analysis appointment with Wakerobin Beauty has been cancelled.',
        'Questions? Reply to hello@wakerobinbeauty.com.',
      ]
    : role === 'host'
      ? [
          `Manual Studio Client: ${opts.clientName}${opts.clientEmail ? ` (${opts.clientEmail})` : ''}`,
          joinUrl ? `Host Video Link (opens in browser): ${joinUrl}` : '',
          `Open Color Demos Studio: https://wakerobinbeauty.com/studio`,
        ]
      : [
          'Your 1-hour virtual Personal Color Analysis with Chiara Hamilton (Wakerobin Beauty).',
          joinUrl
            ? `Join your private video room (no app download required, opens 15 min early): ${joinUrl}`
            : 'Chiara will share your private video link ahead of your session.',
          'Before we meet: sit near soft natural daylight if possible, and keep any favorite jewelry or lip shades nearby if you want to ask about them.',
        ];

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wakerobin Beauty//Personal Color Analysis//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${method}`,
    'BEGIN:VEVENT',
    `UID:manual-${opts.clientId}@wakerobinbeauty.com`,
    `SEQUENCE:${sequence}`,
    `DTSTAMP:${toIcsUtcStamp(nowUtc)}`,
    `DTSTART:${toIcsUtcStamp(startUtc)}`,
    `DTEND:${toIcsUtcStamp(endUtc)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(isCancel ? 'Cancelled' : joinUrl || 'Virtual Video Consultation (Wakerobin Beauty)')}`,
    `DESCRIPTION:${escapeIcsText(descLines.filter(Boolean).join('\n\n'))}`,
    ...(!isCancel && joinUrl ? [`URL:${joinUrl}`] : []),
    `STATUS:${isCancel ? 'CANCELLED' : 'CONFIRMED'}`,
    ...(!isCancel
      ? [
          'BEGIN:VALARM',
          'TRIGGER:-PT30M',
          'ACTION:DISPLAY',
          'DESCRIPTION:Your Wakerobin Beauty Personal Color Analysis starts in 30 minutes.',
          'END:VALARM',
        ]
      : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

/** Send branded virtual call invite (or rescheduled / cancelled update) + .ics for a manual client. */
async function sendManualCallEmails(
  env: RuntimeEnv,
  opts: {
    clientId: string;
    clientName: string;
    clientEmail: string;
    call: ManualClientCallMeta;
    kind: 'scheduled' | 'rescheduled' | 'cancelled';
    previousDate?: string;
    previousTime?: string;
  },
): Promise<boolean> {
  if (!env.RESEND_API_KEY || !opts.clientEmail.trim()) return false;

  const fromAddress = env.EMAIL_FROM?.trim() || env.DEFAULT_EMAIL_FROM;
  const replyTo = env.REPLY_TO_EMAIL || 'hello@wakerobinbeauty.com';
  const startUtc = zonedWallTimeToUtc(opts.call.date, opts.call.time, opts.call.timezone);
  const readableDate = formatReadableDate(opts.call.date);
  const readableTime = `${formatTime12(opts.call.time)} ${getTimezoneShort(opts.call.timezone, startUtc)}`;
  const firstName = opts.clientName.split(/\s+/)[0] || opts.clientName;
  const isCancel = opts.kind === 'cancelled';
  const isReschedule = opts.kind === 'rescheduled';

  const prevLabel =
    isReschedule && opts.previousDate && opts.previousTime
      ? `${formatReadableDate(opts.previousDate)} at ${formatTime12(opts.previousTime)} ${getTimezoneShort(
          opts.call.timezone,
          zonedWallTimeToUtc(opts.previousDate, opts.previousTime, opts.call.timezone),
        )}`
      : '';

  const clientIcs = buildManualCallIcs(
    {
      clientId: opts.clientId,
      clientName: opts.clientName,
      clientEmail: opts.clientEmail,
      date: opts.call.date,
      time: opts.call.time,
      timezone: opts.call.timezone,
      videoRoomUrl: opts.call.videoRoomUrl,
      videoHostUrl: opts.call.videoHostUrl,
      icsSequence: opts.call.icsSequence,
    },
    'client',
    isCancel ? 'CANCEL' : 'REQUEST',
  );

  const heading = isCancel
    ? 'Your Virtual Session Has Been Cancelled'
    : isReschedule
      ? 'Your Virtual Session Has Been Rescheduled'
      : 'Your Virtual Color Analysis Is Scheduled';

  const intro = isCancel
    ? `Hi ${escapeHtml(firstName)}, this confirms that your virtual Personal Color Analysis scheduled for <strong>${escapeHtml(readableDate)}</strong> at <strong>${escapeHtml(readableTime)}</strong> has been cancelled.`
    : isReschedule
      ? `Hi ${escapeHtml(firstName)}, your 1-hour virtual Personal Color Analysis with Chiara has been moved to a new time. Your private browser video room link has been updated below.`
      : `Hi ${escapeHtml(firstName)}, I’m so looking forward to our 1-hour virtual Personal Color Analysis together! Below is your appointment time and private browser video link — no app download required.`;

  const joinBlockHtml =
    !isCancel && opts.call.videoRoomUrl
      ? `<div style="text-align:center;margin:26px 0;">
        <a href="${escapeHtml(opts.call.videoRoomUrl)}" style="display:inline-block;background:#8B1538;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;padding:15px 28px;border-radius:12px;">
          ${isReschedule ? 'Join Your Updated Video Room' : 'Join Your Private Video Room'}
        </a>
        <p style="margin:12px 0 0;font-size:12px;color:#755A62;">
          Opens 15 minutes before our session in Safari, Chrome, or Edge — no account needed.
        </p>
        <p style="margin:6px 0 0;font-size:12px;word-break:break-all;color:#8B1538;">
          ${escapeHtml(opts.call.videoRoomUrl)}
        </p>
      </div>`
      : '';

  const clientHtml = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background-color:#FFFBF5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2E1A1F;">
  <div style="max-width:580px;margin:0 auto;padding:36px 20px;">
    <div style="background:#FFFFFF;border:1px solid #EDE2D8;border-radius:20px;padding:36px 32px;">
      <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C83E4D;font-weight:600;margin-bottom:8px;">
        Wakerobin Beauty
      </div>
      <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:600;color:#2E1A1F;">
        ${heading}
      </h1>
      <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#543B42;">
        ${intro}
      </p>

      ${
        !isCancel
          ? `<div style="background:#FFFBF5;border:1px solid #EDE2D8;border-radius:14px;padding:20px 22px;margin-bottom:24px;">
        <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#8B1538;font-weight:600;margin-bottom:6px;">
          ${isReschedule ? 'Updated Appointment Time' : 'Your Appointment'}
        </div>
        <div style="font-size:18px;font-weight:600;color:#2E1A1F;margin-bottom:4px;">
          ${escapeHtml(readableDate)}
        </div>
        <div style="font-size:15px;color:#543B42;">
          ${escapeHtml(readableTime)} · 60 Minutes (Virtual)
        </div>
        ${
          prevLabel
            ? `<div style="font-size:12px;color:#8A7279;text-decoration:line-through;margin-top:8px;">Previously: ${escapeHtml(prevLabel)}</div>`
            : ''
        }
      </div>`
          : ''
      }

      ${joinBlockHtml}

      <div style="border-top:1px solid #EFE5DC;padding-top:18px;margin-top:20px;font-size:13px;line-height:1.6;color:#543B42;">
        ${
          isCancel
            ? 'A calendar cancellation file (<code>wakerobin-cancellation.ics</code>) is attached.'
            : 'A calendar invite (<code>wakerobin-color-analysis.ics</code>) is attached so you can add it to Apple Calendar, Google Calendar, or Outlook in one click.'
        }
      </div>
    </div>
    <p style="text-align:center;font-size:12px;color:#8A7279;margin-top:18px;">
      Questions? Reply directly to this email (${escapeHtml(replyTo)}).
    </p>
  </div>
</body>
</html>`.trim();

  const clientText = [
    `Hi ${firstName},`,
    '',
    isCancel
      ? `Your virtual Personal Color Analysis scheduled for ${readableDate} at ${readableTime} has been cancelled.`
      : isReschedule
        ? `Your 1-hour virtual Personal Color Analysis with Chiara Hamilton has been rescheduled.`
        : `Your 1-hour virtual Personal Color Analysis with Chiara Hamilton (Wakerobin Beauty) is scheduled!`,
    '',
    ...(!isCancel
      ? [
          `Date & Time: ${readableDate} at ${readableTime}`,
          prevLabel ? `Previously: ${prevLabel}` : '',
          opts.call.videoRoomUrl ? `Private Video Room: ${opts.call.videoRoomUrl}` : '',
          '',
          'A calendar invite (.ics) is attached.',
        ]
      : []),
    `Questions? Reply to ${replyTo}.`,
  ]
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n');

  const subject = isCancel
    ? `Cancelled: Virtual Personal Color Analysis on ${readableDate}`
    : isReschedule
      ? `Rescheduled: Your Virtual Color Analysis on ${readableDate}`
      : `Scheduled: Your Personal Color Analysis on ${readableDate}`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromAddress,
      to: [opts.clientEmail.trim()],
      reply_to: replyTo,
      subject,
      html: clientHtml,
      text: clientText,
      attachments: [
        {
          filename: isCancel ? 'wakerobin-cancellation.ics' : 'wakerobin-color-analysis.ics',
          content: utf8ToBase64(clientIcs),
          content_type: `text/calendar; charset=utf-8; method=${isCancel ? 'CANCEL' : 'REQUEST'}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'resend_manual_call_email_failed',
        clientId: opts.clientId,
        kind: opts.kind,
        status: res.status,
        error: errText.slice(0, 240),
      }),
    );
    return false;
  }

  // Send Chiara a host calendar copy as well
  if (env.CHIARA_EMAIL?.trim()) {
    const hostIcs = buildManualCallIcs(
      {
        clientId: opts.clientId,
        clientName: opts.clientName,
        clientEmail: opts.clientEmail,
        date: opts.call.date,
        time: opts.call.time,
        timezone: opts.call.timezone,
        videoRoomUrl: opts.call.videoRoomUrl,
        videoHostUrl: opts.call.videoHostUrl,
        icsSequence: opts.call.icsSequence,
      },
      'host',
      isCancel ? 'CANCEL' : 'REQUEST',
    );
    const hostLink = opts.call.videoHostUrl || opts.call.videoRoomUrl || '';
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [env.CHIARA_EMAIL.trim()],
        reply_to: opts.clientEmail.trim(),
        subject: `${isCancel ? 'Cancelled' : isReschedule ? 'Rescheduled' : 'Scheduled'} (Manual): ${opts.clientName} — ${readableDate} at ${readableTime}`,
        text: [
          `Manual Studio Client Virtual Call (${opts.kind})`,
          `Client: ${opts.clientName} (${opts.clientEmail.trim()})`,
          `When: ${readableDate} at ${readableTime}`,
          prevLabel ? `Previously: ${prevLabel}` : '',
          !isCancel && hostLink ? `Host Video Room: ${hostLink}` : '',
          `Open Studio: ${env.ALLOWED_ORIGIN}/studio`,
        ]
          .filter(Boolean)
          .join('\n'),
        attachments: [
          {
            filename: isCancel ? 'wakerobin-host-cancellation.ics' : 'wakerobin-host-session.ics',
            content: utf8ToBase64(hostIcs),
            content_type: `text/calendar; charset=utf-8; method=${isCancel ? 'CANCEL' : 'REQUEST'}`,
          },
        ],
      }),
    }).catch(() => undefined);
  }

  return true;
}

async function handleScheduleManualClientCall(
  request: Request,
  env: RuntimeEnv,
  clientId: string,
): Promise<Response> {
  if (!isValidManualClientId(clientId)) {
    return jsonResponse({ error: 'Invalid manual client ID.' }, request, env, 400);
  }

  const existing = await env.BOOKING_KV.get<ManualClientRecord>(`manual-client:${clientId}`, 'json');
  if (!existing) {
    return jsonResponse({ error: 'Manual client not found.' }, request, env, 404);
  }

  let body: {
    date?: string;
    time?: string;
    timezone?: string;
    clientEmail?: string;
    sendInvite?: boolean;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, request, env, 400);
  }

  const date = String(body.date ?? '').trim();
  const time = String(body.time ?? '').trim();
  const availConfig = await getAvailability(env);
  const timezone = String(body.timezone ?? availConfig.timezone ?? env.STUDIO_TIMEZONE).trim();
  const clientEmail = String(body.clientEmail ?? '').trim().slice(0, 160);
  const sendInvite = body.sendInvite !== false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    return jsonResponse(
      { error: 'Please select a valid date and time for the virtual call.' },
      request,
      env,
      400,
    );
  }

  if (clientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
    return jsonResponse({ error: 'Please enter a valid client email address.' }, request, env, 400);
  }

  const ownerTag = `manual:${clientId}`;
  const newLockKey = slotLockKey(date, time);
  const existingLockOwner = await env.BOOKING_KV.get(newLockKey);
  if (existingLockOwner && existingLockOwner !== ownerTag) {
    return jsonResponse(
      { error: 'That date and time is already reserved by another client.' },
      request,
      env,
      409,
    );
  }

  const prevCall = existing.scheduledCall;
  const isReschedule = Boolean(prevCall);

  // Release old slot lock & close previous Daily room if rescheduling
  if (prevCall?.date && prevCall?.time && (prevCall.date !== date || prevCall.time !== time)) {
    const oldLockKey = slotLockKey(prevCall.date, prevCall.time);
    const oldOwner = await env.BOOKING_KV.get(oldLockKey);
    if (oldOwner === ownerTag) {
      await env.BOOKING_KV.delete(oldLockKey);
    }
  }
  if (prevCall?.videoRoomName) {
    await deleteDailyConsultationRoom(env, prevCall.videoRoomName);
  }

  await env.BOOKING_KV.put(newLockKey, ownerTag);

  const uniqueSuffix = `${time.replace(':', '')}${Date.now().toString(36).slice(-3)}`;
  const room = await createDailyConsultationRoom(
    env,
    { id: clientId, date, time, timezone },
    { uniqueSuffix },
  );

  const nowIso = new Date().toISOString();
  const nextCall: ManualClientCallMeta = {
    date,
    time,
    timezone,
    clientEmail: clientEmail || undefined,
    videoRoomName: room?.roomName,
    videoRoomUrl: room?.roomUrl,
    videoHostUrl: room?.hostUrl,
    icsSequence: (prevCall?.icsSequence ?? -1) + 1,
    emailSent: false,
    scheduledAt: prevCall?.scheduledAt ?? nowIso,
    updatedAt: nowIso,
  };

  const clientName =
    typeof existing.sheet.clientName === 'string' && existing.sheet.clientName.trim()
      ? existing.sheet.clientName.trim()
      : 'Client';

  let emailSent = false;
  if (sendInvite && clientEmail) {
    emailSent = await sendManualCallEmails(env, {
      clientId,
      clientName,
      clientEmail,
      call: nextCall,
      kind: isReschedule ? 'rescheduled' : 'scheduled',
      previousDate: prevCall?.date,
      previousTime: prevCall?.time,
    });
    nextCall.emailSent = emailSent;
  }

  const updatedRecord: ManualClientRecord = {
    ...existing,
    updatedAt: nowIso,
    scheduledCall: nextCall,
  };
  await saveManualClientRecord(env, updatedRecord);

  console.log(
    JSON.stringify({
      message: isReschedule ? 'manual_client_call_rescheduled' : 'manual_client_call_scheduled',
      clientId,
      date,
      time,
      timezone,
      hasVideoRoom: Boolean(room),
      emailSent,
    }),
  );

  return jsonResponse(
    {
      ok: true,
      client: updatedRecord,
      emailSent,
      hasVideoRoom: Boolean(room),
      rescheduled: isReschedule,
    },
    request,
    env,
  );
}

async function handleCancelManualClientCall(
  request: Request,
  env: RuntimeEnv,
  clientId: string,
): Promise<Response> {
  if (!isValidManualClientId(clientId)) {
    return jsonResponse({ error: 'Invalid manual client ID.' }, request, env, 400);
  }

  const existing = await env.BOOKING_KV.get<ManualClientRecord>(`manual-client:${clientId}`, 'json');
  if (!existing) {
    return jsonResponse({ error: 'Manual client not found.' }, request, env, 404);
  }

  if (!existing.scheduledCall) {
    return jsonResponse({ ok: true, client: existing, emailSent: false, videoRoomDeleted: false }, request, env);
  }

  let notifyClient = false;
  if (request.headers.get('Content-Type')?.includes('application/json')) {
    try {
      const body = (await request.json()) as { notifyClient?: boolean };
      notifyClient = body.notifyClient === true;
    } catch {
      // Empty body is fine
    }
  }

  const prevCall = existing.scheduledCall;
  const videoRoomDeleted = await deleteDailyConsultationRoom(env, prevCall.videoRoomName);

  const lockKey = slotLockKey(prevCall.date, prevCall.time);
  const lockOwner = await env.BOOKING_KV.get(lockKey);
  if (lockOwner === `manual:${clientId}`) {
    await env.BOOKING_KV.delete(lockKey);
  }

  let emailSent = false;
  if (notifyClient && prevCall.clientEmail) {
    const clientName =
      typeof existing.sheet.clientName === 'string' && existing.sheet.clientName.trim()
        ? existing.sheet.clientName.trim()
        : 'Client';
    emailSent = await sendManualCallEmails(env, {
      clientId,
      clientName,
      clientEmail: prevCall.clientEmail,
      call: prevCall,
      kind: 'cancelled',
    });
  }

  const nowIso = new Date().toISOString();
  const updatedRecord: ManualClientRecord = {
    ...existing,
    updatedAt: nowIso,
    scheduledCall: undefined,
  };
  await saveManualClientRecord(env, updatedRecord);

  console.log(
    JSON.stringify({
      message: 'manual_client_call_cancelled',
      clientId,
      date: prevCall.date,
      time: prevCall.time,
      videoRoomDeleted,
      emailSent,
    }),
  );

  return jsonResponse(
    { ok: true, client: updatedRecord, emailSent, videoRoomDeleted },
    request,
    env,
  );
}

// ============================================================================
// PERSISTENT CLIENT COLOR PROFILES (/profile?id=<token>)
// Token-gated unlisted links with independent R2 cover snapshots & noindex headers
// ============================================================================

function isValidProfileToken(token: string): boolean {
  return /^[a-z0-9-]{12,80}$/.test(token);
}

function generateProfileToken(clientName: string): string {
  const firstWord = clientName
    .trim()
    .toLowerCase()
    .split(/\s+/)[0]
    ?.replace(/[^a-z0-9]/g, '')
    .slice(0, 18);
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return firstWord ? `${firstWord}-${hex}` : `profile-${hex}`;
}

function sanitizePublishedSheet(raw: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = { ...raw };
  // Never leak private analyst intake notes or internal booking references to client-facing profile
  delete cleaned.clientNotes;
  delete cleaned.bookingId;
  delete cleaned.naturalHairStatus;
  delete cleaned.naturalHairDetail;
  return cleaned;
}

type CoverSourcePayload =
  | { kind: 'none' }
  | { kind: 'keep' }
  | { kind: 'static'; url: string }
  | { kind: 'r2'; key: string }
  | { kind: 'upload' };

async function handlePublishProfile(request: Request, env: RuntimeEnv): Promise<Response> {
  let existingToken = '';
  let sheetData: Record<string, unknown> | null = null;
  let coverSource: CoverSourcePayload = { kind: 'none' };
  let uploadedCoverFile: File | null = null;

  const contentTypeHeader = request.headers.get('Content-Type') ?? '';
  if (contentTypeHeader.includes('multipart/form-data')) {
    try {
      const formData = await request.formData();
      const parsed = JSON.parse(String(formData.get('payload') ?? '')) as {
        existingToken?: string;
        sheet?: Record<string, unknown>;
        coverSource?: CoverSourcePayload;
      };
      existingToken = typeof parsed.existingToken === 'string' ? parsed.existingToken.trim() : '';
      sheetData = parsed.sheet && typeof parsed.sheet === 'object' ? parsed.sheet : null;
      coverSource = parsed.coverSource ?? { kind: 'none' };
      const fileEntry = formData.get('cover_photo');
      if (fileEntry instanceof File && fileEntry.size > 0) {
        uploadedCoverFile = fileEntry;
      }
    } catch {
      return jsonResponse({ error: 'Invalid publish payload.' }, request, env, 400);
    }
  } else {
    try {
      const parsed = (await request.json()) as {
        existingToken?: string;
        sheet?: Record<string, unknown>;
        coverSource?: CoverSourcePayload;
      };
      existingToken = typeof parsed.existingToken === 'string' ? parsed.existingToken.trim() : '';
      sheetData = parsed.sheet && typeof parsed.sheet === 'object' ? parsed.sheet : null;
      coverSource = parsed.coverSource ?? { kind: 'none' };
    } catch {
      return jsonResponse({ error: 'Invalid JSON publish payload.' }, request, env, 400);
    }
  }

  if (!sheetData) {
    return jsonResponse({ error: 'Missing Color Profile data.' }, request, env, 400);
  }

  const seasonSlug = typeof sheetData.seasonSlug === 'string' ? sheetData.seasonSlug.trim() : '';
  if (!seasonSlug) {
    return jsonResponse(
      { error: 'Assign a Color Type before publishing a shareable client link.' },
      request,
      env,
      400,
    );
  }

  const existingRecord =
    existingToken && isValidProfileToken(existingToken)
      ? await env.BOOKING_KV.get<PublishedProfileRecord>(`published-profile:${existingToken}`, 'json')
      : null;

  const clientName = typeof sheetData.clientName === 'string' ? sheetData.clientName : '';
  const token = existingRecord ? existingRecord.token : generateProfileToken(clientName);
  const oldCoverKey = existingRecord?.coverPhotoKey;

  let nextCoverKey: string | undefined;
  let nextCoverContentType: string | undefined;
  let nextCoverStaticUrl: string | undefined;

  if (coverSource.kind === 'keep' && existingRecord) {
    nextCoverKey = existingRecord.coverPhotoKey;
    nextCoverContentType = existingRecord.coverPhotoContentType;
    nextCoverStaticUrl = existingRecord.coverPhotoStaticUrl;
  } else if (
    coverSource.kind === 'static' &&
    typeof coverSource.url === 'string' &&
    coverSource.url.startsWith('/') &&
    !coverSource.url.includes('..')
  ) {
    nextCoverStaticUrl = coverSource.url.slice(0, 200);
  } else if (coverSource.kind === 'r2' && typeof coverSource.key === 'string') {
    const srcKey = coverSource.key.trim();
    const allowedSrc =
      (srcKey.startsWith('bookings/') || srcKey.startsWith('manual/')) &&
      !srcKey.includes('..') &&
      !srcKey.includes('\\');
    if (allowedSrc) {
      const srcObj = await env.HEADSHOTS_BUCKET.get(srcKey);
      if (srcObj) {
        const mime = srcObj.httpMetadata?.contentType ?? 'image/jpeg';
        const ext = (srcKey.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
        const destKey = `published/${token}/cover-${crypto.randomUUID()}.${ext || 'jpg'}`;
        await env.HEADSHOTS_BUCKET.put(destKey, srcObj.body, {
          httpMetadata: { contentType: mime },
          customMetadata: { profileToken: token },
        });
        nextCoverKey = destKey;
        nextCoverContentType = mime;
      }
    }
  } else if (coverSource.kind === 'upload' && uploadedCoverFile) {
    if (uploadedCoverFile.size > MAX_PHOTO_BYTES) {
      return jsonResponse({ error: 'Cover photo exceeds 15 MB limit.' }, request, env, 400);
    }
    const mime = uploadedCoverFile.type || 'image/jpeg';
    if (!mime.startsWith('image/')) {
      return jsonResponse({ error: 'Cover photo must be an image file.' }, request, env, 400);
    }
    const safeExt = (uploadedCoverFile.name.split('.').pop() || 'jpg')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const destKey = `published/${token}/cover-${crypto.randomUUID()}.${safeExt || 'jpg'}`;
    await env.HEADSHOTS_BUCKET.put(destKey, uploadedCoverFile.stream(), {
      httpMetadata: { contentType: mime },
      customMetadata: { profileToken: token },
    });
    nextCoverKey = destKey;
    nextCoverContentType = mime;
  }

  const nowIso = new Date().toISOString();
  const sanitized = sanitizePublishedSheet(sheetData);
  const record: PublishedProfileRecord = {
    token,
    publishedAt: existingRecord?.publishedAt ?? nowIso,
    updatedAt: nowIso,
    sheet: {
      ...sanitized,
      publishedToken: token,
      publishedAt: existingRecord?.publishedAt ?? nowIso,
      publishedUpdatedAt: nowIso,
      updatedAt: nowIso,
    },
    coverPhotoKey: nextCoverKey,
    coverPhotoContentType: nextCoverContentType,
    coverPhotoStaticUrl: nextCoverStaticUrl,
  };

  await env.BOOKING_KV.put(`published-profile:${token}`, JSON.stringify(record));

  const existingIds =
    (await env.BOOKING_KV.get<string[]>(PUBLISHED_PROFILES_INDEX_KEY, 'json')) ?? [];
  const nextIds = [token, ...existingIds.filter((t) => t !== token)].slice(
    0,
    MAX_PUBLISHED_PROFILES,
  );
  await env.BOOKING_KV.put(PUBLISHED_PROFILES_INDEX_KEY, JSON.stringify(nextIds));

  // Clean up superseded cover photo in R2 if replaced or removed
  if (oldCoverKey && oldCoverKey !== nextCoverKey && oldCoverKey.startsWith(`published/${token}/`)) {
    await env.HEADSHOTS_BUCKET.delete(oldCoverKey).catch(() => undefined);
  }

  const apiOrigin = new URL(request.url).origin;
  const shareUrl = `${apiOrigin}/p/${encodeURIComponent(token)}`;
  const directUrl = `${env.ALLOWED_ORIGIN}/profile?id=${encodeURIComponent(token)}`;
  console.log(
    JSON.stringify({
      message: existingRecord ? 'published_profile_updated' : 'published_profile_created',
      token,
      seasonSlug,
      hasCover: Boolean(nextCoverKey || nextCoverStaticUrl),
    }),
  );

  return jsonResponse(
    {
      ok: true,
      token,
      url: shareUrl,
      directUrl,
      publishedAt: record.publishedAt,
      updatedAt: record.updatedAt,
      updated: Boolean(existingRecord),
    },
    request,
    env,
  );
}

async function handleDeletePublishedProfile(
  request: Request,
  env: RuntimeEnv,
  token: string,
): Promise<Response> {
  if (!isValidProfileToken(token)) {
    return jsonResponse({ error: 'Invalid profile token.' }, request, env, 400);
  }

  const existing = await env.BOOKING_KV.get<PublishedProfileRecord>(
    `published-profile:${token}`,
    'json',
  );
  if (!existing) {
    return jsonResponse({ error: 'Published profile not found.' }, request, env, 404);
  }

  if (existing.coverPhotoKey && existing.coverPhotoKey.startsWith(`published/${token}/`)) {
    await env.HEADSHOTS_BUCKET.delete(existing.coverPhotoKey).catch(() => undefined);
  }
  await env.BOOKING_KV.delete(`published-profile:${token}`);

  const existingIds =
    (await env.BOOKING_KV.get<string[]>(PUBLISHED_PROFILES_INDEX_KEY, 'json')) ?? [];
  await env.BOOKING_KV.put(
    PUBLISHED_PROFILES_INDEX_KEY,
    JSON.stringify(existingIds.filter((t) => t !== token)),
  );

  console.log(JSON.stringify({ message: 'published_profile_revoked', token }));
  return jsonResponse({ ok: true, token }, request, env);
}

async function handleGetPublishedProfile(
  request: Request,
  env: RuntimeEnv,
  token: string,
): Promise<Response> {
  if (!isValidProfileToken(token)) {
    return jsonResponse({ error: 'Invalid Color Profile link.' }, request, env, 404);
  }

  const record = await env.BOOKING_KV.get<PublishedProfileRecord>(
    `published-profile:${token}`,
    'json',
  );
  if (!record) {
    return jsonResponse(
      { error: 'This Personal Color Profile link is unavailable or was removed.' },
      request,
      env,
      404,
    );
  }

  const apiOrigin = new URL(request.url).origin;
  const coverPhotoUrl = record.coverPhotoKey
    ? `${apiOrigin}/api/profiles/${encodeURIComponent(token)}/cover?v=${encodeURIComponent(record.updatedAt)}`
    : record.coverPhotoStaticUrl ?? null;

  return new Response(
    JSON.stringify({
      token: record.token,
      publishedAt: record.publishedAt,
      updatedAt: record.updatedAt,
      sheet: record.sheet,
      coverPhotoUrl,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'private, max-age=60',
        ...getCorsHeaders(request, env),
      },
    },
  );
}

async function handleGetPublishedProfileCover(
  request: Request,
  env: RuntimeEnv,
  token: string,
): Promise<Response> {
  if (!isValidProfileToken(token)) {
    return new Response('Not found', { status: 404 });
  }

  const record = await env.BOOKING_KV.get<PublishedProfileRecord>(
    `published-profile:${token}`,
    'json',
  );
  if (!record?.coverPhotoKey || !record.coverPhotoKey.startsWith(`published/${token}/`)) {
    return new Response('Not found', { status: 404 });
  }

  const obj = await env.HEADSHOTS_BUCKET.get(record.coverPhotoKey);
  if (!obj) {
    return new Response('Not found', { status: 404 });
  }

  return new Response(obj.body, {
    status: 200,
    headers: {
      'Content-Type': obj.httpMetadata?.contentType ?? record.coverPhotoContentType ?? 'image/jpeg',
      'X-Robots-Tag': 'noindex, nofollow',
      'Cache-Control': 'private, max-age=3600',
      ...getCorsHeaders(request, env),
    },
  });
}

const PROFILE_SEASON_LABELS: Record<string, string> = {
  'light-spring': 'Light Spring',
  'true-spring': 'True Spring',
  'bright-spring': 'Bright Spring',
  'light-summer': 'Light Summer',
  'true-summer': 'True Summer',
  'soft-summer': 'Soft Summer',
  'soft-autumn': 'Soft Autumn',
  'true-autumn': 'True Autumn',
  'dark-autumn': 'Dark Autumn',
  'bright-winter': 'Bright Winter',
  'true-winter': 'True Winter',
  'dark-winter': 'Dark Winter',
};

/**
 * Serve dynamic Open Graph / Twitter share-card HTML containing the client's
 * name (and zero pricing) for iMessage, SMS, WhatsApp, and social unfurlers,
 * then immediately redirect human browsers to the full Color Profile page.
 */
async function handleRenderProfileShareCard(
  request: Request,
  env: RuntimeEnv,
  token: string,
): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'text/html; charset=utf-8',
    'X-Robots-Tag': 'noindex, nofollow',
    'Cache-Control': 'public, max-age=300',
  };

  if (!isValidProfileToken(token)) {
    const notFoundHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Profile Unavailable — Wakerobin Beauty</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F7F1E8;font-family:Georgia,serif;color:#2E1A1F;padding:24px;text-align:center;">
  <div style="max-width:420px;background:#FFFBF5;border:1px solid rgba(46,26,31,0.12);border-radius:20px;padding:36px 28px;">
    <h1 style="margin:0 0 10px;font-size:26px;font-weight:500;">Profile Unavailable</h1>
    <p style="margin:0 0 22px;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:14px;line-height:1.6;color:#6E535B;">
      This Personal Color Profile link is unavailable or has been removed.
    </p>
    <a href="${escapeHtml(env.ALLOWED_ORIGIN)}/" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#2E1A1F;color:#FFFBF5;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:12px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;">
      Visit Wakerobin Beauty
    </a>
  </div>
</body>
</html>`;
    return new Response(request.method === 'HEAD' ? null : notFoundHtml, {
      status: 404,
      headers,
    });
  }

  const record = await env.BOOKING_KV.get<PublishedProfileRecord>(
    `published-profile:${token}`,
    'json',
  );
  if (!record) {
    const notFoundHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Profile Unavailable — Wakerobin Beauty</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F7F1E8;font-family:Georgia,serif;color:#2E1A1F;padding:24px;text-align:center;">
  <div style="max-width:420px;background:#FFFBF5;border:1px solid rgba(46,26,31,0.12);border-radius:20px;padding:36px 28px;">
    <h1 style="margin:0 0 10px;font-size:26px;font-weight:500;">Profile Unavailable</h1>
    <p style="margin:0 0 22px;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:14px;line-height:1.6;color:#6E535B;">
      This Personal Color Profile link is unavailable or was removed.
    </p>
    <a href="${escapeHtml(env.ALLOWED_ORIGIN)}/" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#2E1A1F;color:#FFFBF5;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:12px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;">
      Visit Wakerobin Beauty
    </a>
  </div>
</body>
</html>`;
    return new Response(request.method === 'HEAD' ? null : notFoundHtml, {
      status: 404,
      headers,
    });
  }

  const rawName =
    typeof record.sheet.clientName === 'string' ? record.sheet.clientName.trim() : '';
  const rawSeasonSlug =
    typeof record.sheet.seasonSlug === 'string' ? record.sheet.seasonSlug.trim() : '';
  const seasonLabel = PROFILE_SEASON_LABELS[rawSeasonSlug] ?? '';

  const headline = rawName
    ? `${rawName}\u2019s Personal Color Profile`
    : 'Personal Color Profile';
  const fullTitle = `${headline} — Wakerobin Beauty`;
  const description =
    rawName && seasonLabel
      ? `${seasonLabel} · Prepared exclusively for ${rawName} by Chiara Hamilton at Wakerobin Beauty.`
      : rawName
        ? `Prepared exclusively for ${rawName} by Chiara Hamilton — custom palette, Color DNA, makeup guide & pocket swatch card.`
        : seasonLabel
          ? `${seasonLabel} · Prepared exclusively by Chiara Hamilton at Wakerobin Beauty.`
          : 'Your bespoke 12-season Personal Color Profile, custom palette, makeup guide & pocket swatch card by Chiara Hamilton.';

  const apiOrigin = new URL(request.url).origin;
  const shareUrl = `${apiOrigin}/p/${encodeURIComponent(token)}`;
  const targetUrl = `${env.ALLOWED_ORIGIN}/profile?id=${encodeURIComponent(token)}`;
  const ogImageUrl = `${env.ALLOWED_ORIGIN}/og-profile.jpg`;
  const safeTargetJson = JSON.stringify(targetUrl).replace(/</g, '\\u003c');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <meta name="theme-color" content="#2E1A1F" />
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta property="og:site_name" content="Wakerobin Beauty" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:url" content="${escapeHtml(shareUrl)}" />
  <meta property="og:title" content="${escapeHtml(fullTitle)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(ogImageUrl)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${escapeHtml(fullTitle)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImageUrl)}" />
  <link rel="icon" type="image/svg+xml" href="${escapeHtml(env.ALLOWED_ORIGIN)}/favicon.svg" />
  <script>window.location.replace(${safeTargetJson});</script>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F7F1E8;font-family:Georgia,serif;color:#2E1A1F;padding:24px;text-align:center;">
  <div style="max-width:440px;background:#FFFBF5;border:1px solid rgba(46,26,31,0.12);border-radius:20px;padding:36px 28px;box-shadow:0 12px 32px rgba(46,26,31,0.08);">
    <div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:11px;font-weight:600;letter-spacing:0.2em;text-transform:uppercase;color:#8B1538;margin-bottom:10px;">
      Wakerobin Beauty
    </div>
    <h1 style="margin:0 0 10px;font-size:28px;font-weight:500;">${escapeHtml(headline)}</h1>
    <p style="margin:0 0 24px;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:14px;line-height:1.6;color:#6E535B;">
      ${escapeHtml(description)}
    </p>
    <a href="${escapeHtml(targetUrl)}" style="display:inline-block;padding:13px 24px;border-radius:12px;background:#2E1A1F;color:#FFFBF5;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:12px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;">
      Open Color Profile
    </a>
  </div>
</body>
</html>`;

  return new Response(request.method === 'HEAD' ? null : html, {
    status: 200,
    headers,
  });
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

function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function getTimezoneShort(ianaTz: string, refDate: Date): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: ianaTz,
      timeZoneName: 'short',
    }).formatToParts(refDate);
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? ianaTz;
  } catch {
    return ianaTz;
  }
}

/** Convert a wall-clock YYYY-MM-DD + HH:MM in an IANA timezone into an exact UTC Date (DST-safe). */
function zonedWallTimeToUtc(dateStr: string, timeStr: string, timeZone: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const guessUtcMs = Date.UTC(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0);

  const getOffsetMs = (utcMs: number): number => {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(new Date(utcMs));
      const map: Record<string, string> = {};
      for (const p of parts) {
        if (p.type !== 'literal') map[p.type] = p.value;
      }
      const hourNum = map.hour === '24' ? 0 : Number(map.hour);
      const asUtc = Date.UTC(
        Number(map.year),
        Number(map.month) - 1,
        Number(map.day),
        hourNum,
        Number(map.minute),
        Number(map.second),
      );
      return asUtc - utcMs;
    } catch {
      return 0;
    }
  };

  const firstPass = guessUtcMs - getOffsetMs(guessUtcMs);
  return new Date(guessUtcMs - getOffsetMs(firstPass));
}

function toIcsUtcStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/** Build an RFC 5545 .ics calendar invite or cancellation for either the client or Chiara (host). */
function buildBookingIcs(
  booking: BookingRecord,
  role: 'client' | 'host' = 'client',
  opts: { method?: 'REQUEST' | 'CANCEL' } = {},
): string {
  const method = opts.method ?? 'REQUEST';
  const isCancel = method === 'CANCEL';
  const startUtc = zonedWallTimeToUtc(booking.date, booking.time, booking.timezone);
  const endUtc = new Date(startUtc.getTime() + 60 * 60 * 1000);
  const nowUtc = new Date();
  const sequence = (booking.icsSequence ?? 0) + (isCancel ? 1 : 0);

  const joinUrl =
    role === 'host' ? booking.videoHostUrl || booking.videoRoomUrl : booking.videoRoomUrl;

  const summary =
    role === 'host'
      ? `${isCancel ? 'CANCELLED: ' : ''}Personal Color Analysis — ${booking.clientName}`
      : `${isCancel ? 'CANCELLED: ' : ''}Personal Color Analysis — Wakerobin Beauty`;

  const descLines = isCancel
    ? [
        `This Personal Color Analysis appointment with Wakerobin Beauty has been cancelled.`,
        'Questions or want to rebook? Visit https://wakerobinbeauty.com/#book or email hello@wakerobinbeauty.com',
      ]
    : role === 'host'
      ? [
          `Client: ${booking.clientName} (${booking.clientEmail} · ${booking.clientPhone})`,
          joinUrl ? `Host Video Link (opens in browser): ${joinUrl}` : '',
          `Headshots & Color Demos Studio: https://wakerobinbeauty.com/studio`,
          booking.notes ? `Client notes: ${booking.notes}` : '',
        ]
      : [
          `Your 1-hour virtual Personal Color Analysis with Chiara Hamilton (Wakerobin Beauty).`,
          joinUrl
            ? `Join your private video room (no download required, opens 15 min early): ${joinUrl}`
            : 'Chiara will send your private video consultation link before your appointment.',
          'Before we meet: sit near soft natural daylight if possible, and have any favorite jewelry or lip colors nearby if you would like to ask about them.',
          'Reschedule or cancel 24+ hours ahead by replying to hello@wakerobinbeauty.com.',
        ];

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wakerobin Beauty//Personal Color Analysis//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${method}`,
    'BEGIN:VEVENT',
    `UID:${booking.id}@wakerobinbeauty.com`,
    `SEQUENCE:${sequence}`,
    `DTSTAMP:${toIcsUtcStamp(nowUtc)}`,
    `DTSTART:${toIcsUtcStamp(startUtc)}`,
    `DTEND:${toIcsUtcStamp(endUtc)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(isCancel ? 'Cancelled' : joinUrl || 'Virtual Video Consultation (Wakerobin Beauty)')}`,
    `DESCRIPTION:${escapeIcsText(descLines.filter(Boolean).join('\n\n'))}`,
    ...(!isCancel && joinUrl ? [`URL:${joinUrl}`] : []),
    `STATUS:${isCancel ? 'CANCELLED' : 'CONFIRMED'}`,
    ...(!isCancel
      ? [
          'BEGIN:VALARM',
          'TRIGGER:-PT30M',
          'ACTION:DISPLAY',
          'DESCRIPTION:Your Wakerobin Beauty Personal Color Analysis starts in 30 minutes.',
          'END:VALARM',
        ]
      : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

/** Create a unique private Daily.co video room + owner host token for Chiara. */
async function createDailyConsultationRoom(
  env: RuntimeEnv,
  booking: { id: string; date: string; time: string; timezone: string },
  opts: { uniqueSuffix?: string } = {},
): Promise<{ roomName: string; roomUrl: string; hostUrl: string } | null> {
  if (!env.DAILY_API_KEY) {
    console.log(
      JSON.stringify({ message: 'daily_not_configured_skipping_room', bookingId: booking.id }),
    );
    return null;
  }

  const startUtc = zonedWallTimeToUtc(booking.date, booking.time, booking.timezone);
  const startEpoch = Math.floor(startUtc.getTime() / 1000);
  // Open 15 minutes early; keep valid 2.5 hours past start so sessions never cut off unexpectedly
  const nbf = startEpoch - 15 * 60;
  const exp = startEpoch + 150 * 60;
  const suffix = opts.uniqueSuffix ? `-${opts.uniqueSuffix}` : '';
  const idPart = booking.id.replace(/[^a-z0-9]/gi, '').slice(0, 10) || 'session';
  const roomName = `wakerobin-${booking.date}-${idPart}${suffix}`
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');

  const roomRes = await fetch('https://api.daily.co/v1/rooms', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.DAILY_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: roomName,
      privacy: 'private',
      properties: {
        nbf,
        exp,
        enable_screenshare: true,
        enable_knocking: true,
        enable_chat: true,
        max_participants: 4,
      },
    }),
  });

  if (!roomRes.ok) {
    const errText = await roomRes.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'daily_room_creation_failed',
        bookingId: booking.id,
        status: roomRes.status,
        error: errText.slice(0, 300),
      }),
    );
    return null;
  }

  const roomData = (await roomRes.json()) as { name: string; url: string };
  let hostUrl = roomData.url;

  // Issue an owner meeting token so Chiara joins straight in and admits the client from the lobby
  const tokenRes = await fetch('https://api.daily.co/v1/meeting-tokens', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.DAILY_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        room_name: roomData.name,
        is_owner: true,
        user_name: 'Chiara Hamilton',
        exp,
      },
    }),
  });

  if (tokenRes.ok) {
    const tokenData = (await tokenRes.json()) as { token?: string };
    if (tokenData.token) {
      hostUrl = `${roomData.url}?t=${encodeURIComponent(tokenData.token)}`;
    }
  } else {
    const errText = await tokenRes.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'daily_owner_token_failed',
        bookingId: booking.id,
        status: tokenRes.status,
        error: errText.slice(0, 200),
      }),
    );
  }

  console.log(
    JSON.stringify({
      message: 'daily_room_created',
      bookingId: booking.id,
      roomName: roomData.name,
    }),
  );

  return {
    roomName: roomData.name,
    roomUrl: roomData.url,
    hostUrl,
  };
}

/** Delete an existing Daily.co room when a booking is cancelled or rescheduled. */
async function deleteDailyConsultationRoom(
  env: RuntimeEnv,
  roomName?: string,
): Promise<boolean> {
  if (!env.DAILY_API_KEY || !roomName) return false;
  try {
    const res = await fetch(`https://api.daily.co/v1/rooms/${encodeURIComponent(roomName)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${env.DAILY_API_KEY}`,
      },
    });
    if (res.ok || res.status === 404) {
      console.log(JSON.stringify({ message: 'daily_room_deleted', roomName, status: res.status }));
      return true;
    }
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'daily_room_delete_failed',
        roomName,
        status: res.status,
        error: errText.slice(0, 200),
      }),
    );
    return false;
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'daily_room_delete_error',
        roomName,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
    return false;
  }
}

interface StripeRefundResult {
  refunded: boolean;
  alreadyRefunded?: boolean;
  alreadyZero?: boolean;
  refundId?: string;
  amountCents: number;
}

/** Issue an idempotent full Stripe refund for a paid booking via its PaymentIntent or Checkout Session. */
async function issueStripeFullRefund(
  env: RuntimeEnv,
  booking: BookingRecord,
): Promise<StripeRefundResult> {
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error('Stripe secret key is not configured on the booking server.');
  }

  let paymentIntentId = booking.stripePaymentIntentId;
  let amountPaidCents = booking.stripeAmountPaidCents;

  // Backfill payment_intent & actual paid amount from Stripe Checkout Session if not saved on the record
  if ((!paymentIntentId || amountPaidCents === undefined) && booking.stripeSessionId) {
    const sessionRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(booking.stripeSessionId)}`,
      {
        headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
      },
    );
    if (!sessionRes.ok) {
      const errText = await sessionRes.text().catch(() => '');
      throw new Error(`Could not look up Stripe session (${sessionRes.status}): ${errText.slice(0, 160)}`);
    }
    const session = (await sessionRes.json()) as {
      payment_intent?: string | { id?: string } | null;
      amount_total?: number | null;
      payment_status?: string;
    };
    if (typeof session.payment_intent === 'string') {
      paymentIntentId = session.payment_intent;
    } else if (session.payment_intent && typeof session.payment_intent === 'object') {
      paymentIntentId = session.payment_intent.id;
    }
    if (typeof session.amount_total === 'number') {
      amountPaidCents = session.amount_total;
    }
  }

  // Handle 100%-off promo code / $0 checkout cleanly
  if (!paymentIntentId || amountPaidCents === 0) {
    return { refunded: false, alreadyZero: true, amountCents: 0 };
  }

  const params = new URLSearchParams({
    payment_intent: paymentIntentId,
    reason: 'requested_by_customer',
    'metadata[booking_id]': booking.id,
    'metadata[client_name]': booking.clientName,
  });

  const refundRes = await fetch('https://api.stripe.com/v1/refunds', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Idempotency-Key': `wakerobin-refund-${booking.id}`,
    },
    body: params.toString(),
  });

  const rawText = await refundRes.text().catch(() => '');
  let parsed: {
    id?: string;
    amount?: number;
    status?: string;
    error?: { code?: string; message?: string };
  } = {};
  try {
    parsed = JSON.parse(rawText);
  } catch {
    // Non-JSON response
  }

  if (!refundRes.ok) {
    // If Chiara already issued the refund in the Stripe Dashboard, don't block studio cancellation
    if (parsed.error?.code === 'charge_already_refunded') {
      return {
        refunded: true,
        alreadyRefunded: true,
        amountCents: amountPaidCents ?? booking.amountCents,
      };
    }
    throw new Error(
      parsed.error?.message || `Stripe refund failed (HTTP ${refundRes.status}). Booking was not cancelled.`,
    );
  }

  console.log(
    JSON.stringify({
      message: 'stripe_refund_created',
      bookingId: booking.id,
      refundId: parsed.id,
      amountCents: parsed.amount,
      status: parsed.status,
    }),
  );

  return {
    refunded: true,
    refundId: parsed.id,
    amountCents: typeof parsed.amount === 'number' ? parsed.amount : (amountPaidCents ?? booking.amountCents),
  };
}

/** Send branded client confirmation email + .ics invite via Resend (and optional host invite to Chiara). */
async function sendConfirmationEmails(env: RuntimeEnv, booking: BookingRecord): Promise<boolean> {
  if (!env.RESEND_API_KEY) {
    console.log(
      JSON.stringify({ message: 'resend_not_configured_skipping_email', bookingId: booking.id }),
    );
    return false;
  }

  const fromAddress = env.EMAIL_FROM?.trim() || env.DEFAULT_EMAIL_FROM;
  const replyTo = env.REPLY_TO_EMAIL || 'hello@wakerobinbeauty.com';
  const startUtc = zonedWallTimeToUtc(booking.date, booking.time, booking.timezone);
  const readableDate = formatReadableDate(booking.date);
  const readableTime = `${formatTime12(booking.time)} ${getTimezoneShort(booking.timezone, startUtc)}`;
  const paidCents = booking.stripeAmountPaidCents ?? booking.amountCents;
  const amountText =
    paidCents === 0
      ? '$0 (Promo)'
      : `$${(paidCents / 100).toFixed(2).replace(/\.00$/, '')}`;
  const firstName = booking.clientName.split(/\s+/)[0] || booking.clientName;
  const isGiftBooking = Boolean(booking.giftCode);

  const clientIcs = buildBookingIcs(booking, 'client');
  const clientIntroHtml = isGiftBooking
    ? `Hi ${escapeHtml(firstName)}, your gifted 1-hour Personal Color Analysis${booking.giftedByName ? ` from <strong>${escapeHtml(booking.giftedByName)}</strong>` : ''} with Chiara is confirmed, and your 3 daylight headshots have been received.`
    : paidCents === 0
      ? `Hi ${escapeHtml(firstName)}, thank you for booking your 1-hour Personal Color Analysis with Chiara. Your complimentary promo reservation and 3 daylight headshots have been received.`
      : `Hi ${escapeHtml(firstName)}, thank you for booking your 1-hour Personal Color Analysis with Chiara. Your ${amountText} payment and 3 daylight headshots have been received.`;
  const clientPolicyHtml = isGiftBooking
    ? `<strong>24-Hour Policy:</strong> Free rescheduling anytime up to 24 hours before your session.<br/>Need to reschedule? Reply directly to this email or write to <a href="mailto:${escapeHtml(replyTo)}" style="color:#8B1538;">${escapeHtml(replyTo)}</a>.`
    : `<strong>24-Hour Policy:</strong> Free rescheduling or full refund up to 24 hours before your session. Within 24 hours, appointments are non-refundable once pre-session analysis begins.<br/>Need to reschedule or cancel? Reply directly to this email or write to <a href="mailto:${escapeHtml(replyTo)}" style="color:#8B1538;">${escapeHtml(replyTo)}</a>.`;
  const clientHtml = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background-color:#FFFBF5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2E1A1F;">
  <div style="max-width:580px;margin:0 auto;padding:36px 20px;">
    <div style="background:#FFFFFF;border:1px solid #EDE2D8;border-radius:20px;padding:36px 32px;">
      <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C83E4D;font-weight:600;margin-bottom:8px;">
        Wakerobin Beauty
      </div>
      <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:600;color:#2E1A1F;">
        Your Color Analysis Is Confirmed
      </h1>
      <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#543B42;">
        ${clientIntroHtml}
      </p>

      <div style="background:#FFFBF5;border:1px solid #EDE2D8;border-radius:14px;padding:20px 22px;margin-bottom:24px;">
        <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#8B1538;font-weight:600;margin-bottom:6px;">
          Appointment Details
        </div>
        <div style="font-size:17px;font-weight:600;color:#2E1A1F;margin-bottom:4px;">
          ${escapeHtml(readableDate)}
        </div>
        <div style="font-size:15px;color:#543B42;">
          ${escapeHtml(readableTime)} · 60 Minutes (Virtual)
        </div>
      </div>

      ${
        booking.videoRoomUrl
          ? `<div style="text-align:center;margin:28px 0;">
        <a href="${escapeHtml(booking.videoRoomUrl)}" style="display:inline-block;background:#8B1538;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;padding:15px 28px;border-radius:12px;">
          Join Your Private Video Room
        </a>
        <p style="margin:12px 0 0;font-size:12px;color:#755A62;">
          Opens directly in Safari or Chrome — no app download required. The room opens 15 minutes before your appointment.
        </p>
        <p style="margin:6px 0 0;font-size:12px;word-break:break-all;color:#8B1538;">
          ${escapeHtml(booking.videoRoomUrl)}
        </p>
      </div>`
          : `<p style="font-size:14px;color:#543B42;margin:20px 0;">
        Chiara will send your private video link prior to your session.
      </p>`
      }

      <div style="border-top:1px solid #EFE5DC;padding-top:20px;margin-top:24px;font-size:13px;line-height:1.65;color:#543B42;">
        <strong style="color:#2E1A1F;">Quick prep for our call:</strong><br/>
        • A calendar invite (<code>wakerobin-color-analysis.ics</code>) is attached to this email so you can add it to Apple, Google, or Outlook Calendar.<br/>
        • During our hour together, Chiara will walk through your color theory overview, side-by-side color demos using your photos, and guidance for clothing, jewelry, and makeup — followed by your custom Personal Color Profile.
      </div>
    </div>

    <p style="text-align:center;font-size:12px;color:#8A7279;margin-top:20px;line-height:1.6;">
      ${clientPolicyHtml}
    </p>
  </div>
</body>
</html>`.trim();

  const clientText = [
    `Hi ${firstName},`,
    '',
    isGiftBooking
      ? `Your gifted 1-hour Personal Color Analysis${booking.giftedByName ? ` from ${booking.giftedByName}` : ''} with Chiara Hamilton (Wakerobin Beauty) is confirmed!`
      : `Your 1-hour Personal Color Analysis with Chiara Hamilton (Wakerobin Beauty) is confirmed!`,
    isGiftBooking
      ? 'Gift certificate redeemed · 3 daylight headshots received.'
      : paidCents === 0
        ? 'Complimentary promo booking · 3 daylight headshots received.'
        : `Payment received: ${amountText} · 3 daylight headshots received.`,
    '',
    `Date & Time: ${readableDate} at ${readableTime}`,
    booking.videoRoomUrl
      ? `Private Video Room (opens in browser, no download needed): ${booking.videoRoomUrl}`
      : 'Chiara will follow up with your video room link shortly.',
    '',
    'A calendar invite (wakerobin-color-analysis.ics) is attached to this email.',
    isGiftBooking
      ? '24-Hour Policy: Free rescheduling up to 24 hours before your appointment.'
      : '24-Hour Policy: Free rescheduling or full refund up to 24 hours before your appointment.',
    `Questions or need to reschedule? Reply to ${replyTo}.`,
  ].join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromAddress,
      to: [booking.clientEmail],
      reply_to: replyTo,
      subject: `Confirmed: Your Personal Color Analysis on ${readableDate}`,
      html: clientHtml,
      text: clientText,
      attachments: [
        {
          filename: 'wakerobin-color-analysis.ics',
          content: utf8ToBase64(clientIcs),
          content_type: 'text/calendar; charset=utf-8; method=REQUEST',
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'resend_client_email_failed',
        bookingId: booking.id,
        status: res.status,
        error: errText.slice(0, 300),
      }),
    );
    return false;
  }

  console.log(JSON.stringify({ message: 'resend_client_email_sent', bookingId: booking.id }));

  // Optionally also email Chiara a host copy with her owner join link + .ics calendar invite
  if (env.CHIARA_EMAIL?.trim()) {
    const hostIcs = buildBookingIcs(booking, 'host');
    const hostLink = booking.videoHostUrl || booking.videoRoomUrl || '';
    const hostRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [env.CHIARA_EMAIL.trim()],
        reply_to: booking.clientEmail,
        subject: isGiftBooking
          ? `New Gift Booking (${booking.giftCode}): ${booking.clientName} — ${readableDate}`
          : `New Paid Booking (${amountText}): ${booking.clientName} — ${readableDate}`,
        text: [
          isGiftBooking
            ? `New Gifted Personal Color Analysis redeemed (Code: ${booking.giftCode}${booking.giftedByName ? ` · Gifted by ${booking.giftedByName}` : ''})`
            : `New Personal Color Analysis booked & paid (${amountText})`,
          `Client: ${booking.clientName}`,
          `Email: ${booking.clientEmail}`,
          `Phone: ${booking.clientPhone}`,
          `When: ${readableDate} at ${readableTime}`,
          hostLink ? `Host Video Room (admits client automatically): ${hostLink}` : '',
          `Open Studio & 3 Headshots: ${env.ALLOWED_ORIGIN}/studio`,
          booking.notes ? `Notes: ${booking.notes}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        attachments: [
          {
            filename: 'wakerobin-host-session.ics',
            content: utf8ToBase64(hostIcs),
            content_type: 'text/calendar; charset=utf-8; method=REQUEST',
          },
        ],
      }),
    });
    if (!hostRes.ok) {
      const errText = await hostRes.text().catch(() => '');
      console.error(
        JSON.stringify({
          message: 'resend_host_email_failed',
          bookingId: booking.id,
          status: hostRes.status,
          error: errText.slice(0, 200),
        }),
      );
    }
  }

  return true;
}

/** Send cancellation (+ optional refund confirmation + calendar removal .ics) to client & Chiara. */
async function sendCancellationEmails(
  env: RuntimeEnv,
  booking: BookingRecord,
  opts: {
    refunded: boolean;
    refundAmountCents: number;
    refundId?: string;
    reason?: string;
  },
): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;

  const fromAddress = env.EMAIL_FROM?.trim() || env.DEFAULT_EMAIL_FROM;
  const replyTo = env.REPLY_TO_EMAIL || 'hello@wakerobinbeauty.com';
  const startUtc = zonedWallTimeToUtc(booking.date, booking.time, booking.timezone);
  const readableDate = formatReadableDate(booking.date);
  const readableTime = `${formatTime12(booking.time)} ${getTimezoneShort(booking.timezone, startUtc)}`;
  const firstName = booking.clientName.split(/\s+/)[0] || booking.clientName;
  const refundText = `$${(opts.refundAmountCents / 100).toFixed(2).replace(/\.00$/, '')}`;
  const cancelIcs = buildBookingIcs(booking, 'client', { method: 'CANCEL' });

  const refundBlockHtml = opts.refunded && opts.refundAmountCents > 0
    ? `<div style="background:#F2FAF9;border:1px solid #C3E6E2;border-radius:14px;padding:18px 20px;margin-bottom:22px;">
        <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#006D77;font-weight:600;margin-bottom:5px;">
          Full Refund Issued
        </div>
        <div style="font-size:15px;color:#2E1A1F;line-height:1.55;">
          A refund of <strong>${escapeHtml(refundText)}</strong> has been issued to your original payment method. Depending on your card issuer, it typically appears within 5–10 business days.${
            opts.refundId ? `<br/><span style="font-size:12px;color:#6E535B;">Reference: ${escapeHtml(opts.refundId)}</span>` : ''
          }
        </div>
      </div>`
    : '';

  const noteBlockHtml = opts.reason?.trim()
    ? `<p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#543B42;background:#FFFBF5;border-left:3px solid #8B1538;padding:12px 16px;border-radius:6px;">
        <strong style="color:#2E1A1F;">Note from Chiara:</strong> ${escapeHtml(opts.reason.trim())}
      </p>`
    : '';

  const clientHtml = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background-color:#FFFBF5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2E1A1F;">
  <div style="max-width:580px;margin:0 auto;padding:36px 20px;">
    <div style="background:#FFFFFF;border:1px solid #EDE2D8;border-radius:20px;padding:36px 32px;">
      <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C83E4D;font-weight:600;margin-bottom:8px;">
        Wakerobin Beauty
      </div>
      <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:600;color:#2E1A1F;">
        Your Appointment Has Been Cancelled
      </h1>
      <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#543B42;">
        Hi ${escapeHtml(firstName)}, this confirms that your Personal Color Analysis scheduled for <strong>${escapeHtml(readableDate)}</strong> at <strong>${escapeHtml(readableTime)}</strong> has been cancelled, and your uploaded headshot photos have been deleted from our private studio storage.
      </p>

      ${refundBlockHtml}
      ${noteBlockHtml}

      <div style="text-align:center;margin:24px 0 8px;">
        <a href="${escapeHtml(env.ALLOWED_ORIGIN)}/#book" style="display:inline-block;background:#2E1A1F;color:#FFFBF5;text-decoration:none;font-size:12px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;padding:13px 24px;border-radius:12px;">
          Book a Future Session Anytime
        </a>
      </div>
    </div>
    <p style="text-align:center;font-size:12px;color:#8A7279;margin-top:18px;">
      Questions? Simply reply to this email (${escapeHtml(replyTo)}).
    </p>
  </div>
</body>
</html>`.trim();

  const clientText = [
    `Hi ${firstName},`,
    '',
    `Your Personal Color Analysis scheduled for ${readableDate} at ${readableTime} has been cancelled, and your uploaded photos have been deleted from our private studio storage.`,
    opts.refunded && opts.refundAmountCents > 0
      ? `A full refund of ${refundText} has been issued to your original payment method (typically appears in 5–10 business days)${opts.refundId ? ` [Ref: ${opts.refundId}]` : ''}.`
      : '',
    opts.reason?.trim() ? `Note from Chiara: ${opts.reason.trim()}` : '',
    '',
    `Whenever you're ready to book again: ${env.ALLOWED_ORIGIN}/#book`,
    `Questions? Reply to ${replyTo}.`,
  ]
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromAddress,
      to: [booking.clientEmail],
      reply_to: replyTo,
      subject:
        opts.refunded && opts.refundAmountCents > 0
          ? `Cancelled & Refunded (${refundText}): Personal Color Analysis on ${readableDate}`
          : `Appointment Cancelled: Personal Color Analysis on ${readableDate}`,
      html: clientHtml,
      text: clientText,
      attachments: [
        {
          filename: 'wakerobin-cancellation.ics',
          content: utf8ToBase64(cancelIcs),
          content_type: 'text/calendar; charset=utf-8; method=CANCEL',
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'resend_cancellation_email_failed',
        bookingId: booking.id,
        status: res.status,
        error: errText.slice(0, 240),
      }),
    );
    return false;
  }

  // Send Chiara a concise record copy
  if (env.CHIARA_EMAIL?.trim()) {
    const hostCancelIcs = buildBookingIcs(booking, 'host', { method: 'CANCEL' });
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [env.CHIARA_EMAIL.trim()],
        reply_to: booking.clientEmail,
        subject: `Cancelled${opts.refunded && opts.refundAmountCents > 0 ? ` & Refunded (${refundText})` : ''}: ${booking.clientName} — ${readableDate}`,
        text: [
          `Booking cancelled from Wakerobin Studio.`,
          `Client: ${booking.clientName} (${booking.clientEmail})`,
          `Original Slot (now reopened): ${readableDate} at ${readableTime}`,
          opts.refunded && opts.refundAmountCents > 0
            ? `Stripe Refund Issued: ${refundText}${opts.refundId ? ` (${opts.refundId})` : ''}`
            : 'Stripe Refund: None',
          `Headshots deleted from R2 & Daily video room closed.`,
          opts.reason?.trim() ? `Note sent to client: ${opts.reason.trim()}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        attachments: [
          {
            filename: 'wakerobin-host-cancellation.ics',
            content: utf8ToBase64(hostCancelIcs),
            content_type: 'text/calendar; charset=utf-8; method=CANCEL',
          },
        ],
      }),
    }).catch(() => undefined);
  }

  return true;
}

/** Send updated time, fresh Daily.co video link, and updated .ics invite after rescheduling. */
async function sendRescheduleEmails(
  env: RuntimeEnv,
  booking: BookingRecord,
  previousDate: string,
  previousTime: string,
): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;

  const fromAddress = env.EMAIL_FROM?.trim() || env.DEFAULT_EMAIL_FROM;
  const replyTo = env.REPLY_TO_EMAIL || 'hello@wakerobinbeauty.com';
  const prevUtc = zonedWallTimeToUtc(previousDate, previousTime, booking.timezone);
  const prevLabel = `${formatReadableDate(previousDate)} at ${formatTime12(previousTime)} ${getTimezoneShort(booking.timezone, prevUtc)}`;

  const newUtc = zonedWallTimeToUtc(booking.date, booking.time, booking.timezone);
  const newDateReadable = formatReadableDate(booking.date);
  const newTimeReadable = `${formatTime12(booking.time)} ${getTimezoneShort(booking.timezone, newUtc)}`;
  const firstName = booking.clientName.split(/\s+/)[0] || booking.clientName;
  const clientIcs = buildBookingIcs(booking, 'client', { method: 'REQUEST' });

  const clientHtml = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background-color:#FFFBF5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2E1A1F;">
  <div style="max-width:580px;margin:0 auto;padding:36px 20px;">
    <div style="background:#FFFFFF;border:1px solid #EDE2D8;border-radius:20px;padding:36px 32px;">
      <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C83E4D;font-weight:600;margin-bottom:8px;">
        Wakerobin Beauty
      </div>
      <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:600;color:#2E1A1F;">
        Your Session Has Been Rescheduled
      </h1>
      <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#543B42;">
        Hi ${escapeHtml(firstName)}, your 1-hour Personal Color Analysis with Chiara has been moved to a new time. Your existing payment and 3 daylight headshots are already on file — no further action needed.
      </p>

      <div style="background:#FFFBF5;border:1px solid #EDE2D8;border-radius:14px;padding:20px 22px;margin-bottom:24px;">
        <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#8B1538;font-weight:600;margin-bottom:6px;">
          Updated Appointment Time
        </div>
        <div style="font-size:18px;font-weight:600;color:#2E1A1F;margin-bottom:4px;">
          ${escapeHtml(newDateReadable)}
        </div>
        <div style="font-size:15px;color:#543B42;margin-bottom:10px;">
          ${escapeHtml(newTimeReadable)} · 60 Minutes (Virtual)
        </div>
        <div style="font-size:12px;color:#8A7279;text-decoration:line-through;">
          Previously: ${escapeHtml(prevLabel)}
        </div>
      </div>

      ${
        booking.videoRoomUrl
          ? `<div style="text-align:center;margin:26px 0;">
        <a href="${escapeHtml(booking.videoRoomUrl)}" style="display:inline-block;background:#8B1538;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;padding:15px 28px;border-radius:12px;">
          Join Your Updated Video Room
        </a>
        <p style="margin:12px 0 0;font-size:12px;color:#755A62;">
          Please use this new link for your rescheduled time (opens 15 minutes early in Safari or Chrome).
        </p>
        <p style="margin:6px 0 0;font-size:12px;word-break:break-all;color:#8B1538;">
          ${escapeHtml(booking.videoRoomUrl)}
        </p>
      </div>`
          : ''
      }

      <div style="border-top:1px solid #EFE5DC;padding-top:18px;margin-top:20px;font-size:13px;line-height:1.6;color:#543B42;">
        An updated calendar invite (<code>wakerobin-color-analysis.ics</code>) is attached to replace the previous time on your calendar.
      </div>
    </div>
    <p style="text-align:center;font-size:12px;color:#8A7279;margin-top:18px;">
      Questions? Reply directly to this email (${escapeHtml(replyTo)}).
    </p>
  </div>
</body>
</html>`.trim();

  const clientText = [
    `Hi ${firstName},`,
    '',
    `Your 1-hour Personal Color Analysis with Chiara Hamilton (Wakerobin Beauty) has been rescheduled.`,
    '',
    `New Date & Time: ${newDateReadable} at ${newTimeReadable}`,
    `Previously: ${prevLabel}`,
    booking.videoRoomUrl ? `New Private Video Room: ${booking.videoRoomUrl}` : '',
    '',
    'Your existing payment and 3 daylight headshots remain on file, and an updated .ics calendar invite is attached.',
    `Questions? Reply to ${replyTo}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromAddress,
      to: [booking.clientEmail],
      reply_to: replyTo,
      subject: `Rescheduled: Your Personal Color Analysis on ${newDateReadable}`,
      html: clientHtml,
      text: clientText,
      attachments: [
        {
          filename: 'wakerobin-color-analysis.ics',
          content: utf8ToBase64(clientIcs),
          content_type: 'text/calendar; charset=utf-8; method=REQUEST',
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'resend_reschedule_email_failed',
        bookingId: booking.id,
        status: res.status,
        error: errText.slice(0, 240),
      }),
    );
    return false;
  }

  // Host updated copy + updated .ics to Chiara
  if (env.CHIARA_EMAIL?.trim()) {
    const hostIcs = buildBookingIcs(booking, 'host', { method: 'REQUEST' });
    const hostLink = booking.videoHostUrl || booking.videoRoomUrl || '';
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [env.CHIARA_EMAIL.trim()],
        reply_to: booking.clientEmail,
        subject: `Rescheduled: ${booking.clientName} — ${newDateReadable} at ${newTimeReadable}`,
        text: [
          `Rescheduled Personal Color Analysis`,
          `Client: ${booking.clientName} (${booking.clientEmail} · ${booking.clientPhone})`,
          `New Time: ${newDateReadable} at ${newTimeReadable}`,
          `Previous Time (now reopened): ${prevLabel}`,
          hostLink ? `New Host Video Room: ${hostLink}` : '',
          `Open Studio: ${env.ALLOWED_ORIGIN}/studio`,
        ]
          .filter(Boolean)
          .join('\n'),
        attachments: [
          {
            filename: 'wakerobin-host-session.ics',
            content: utf8ToBase64(hostIcs),
            content_type: 'text/calendar; charset=utf-8; method=REQUEST',
          },
        ],
      }),
    }).catch(() => undefined);
  }

  return true;
}

function generateSecureToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Email client a private link to upload clearer / replacement daylight headshots. */
async function sendPhotoRequestEmail(
  env: RuntimeEnv,
  booking: BookingRecord,
  req: PhotoRequestTokenRecord,
  uploadUrl: string,
): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;

  const fromAddress = env.EMAIL_FROM?.trim() || env.DEFAULT_EMAIL_FROM;
  const replyTo = env.REPLY_TO_EMAIL || 'hello@wakerobinbeauty.com';
  const startUtc = zonedWallTimeToUtc(booking.date, booking.time, booking.timezone);
  const readableDate = formatReadableDate(booking.date);
  const readableTime = `${formatTime12(booking.time)} ${getTimezoneShort(booking.timezone, startUtc)}`;
  const firstName = booking.clientName.split(/\s+/)[0] || booking.clientName;
  const slotLabels = req.requestedSlots.map((s) => PHOTO_SLOT_LABELS[s] || `Photo ${s}`);

  const reasonsHtml =
    req.reasons.length > 0
      ? `<div style="margin:0 0 20px;">
        <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#8B1538;font-weight:600;margin-bottom:8px;">
          Quick Tips for Your Retake
        </div>
        <ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.65;color:#543B42;">
          ${req.reasons.map((r) => `<li style="margin-bottom:4px;">${escapeHtml(r)}</li>`).join('')}
        </ul>
      </div>`
      : '';

  const noteHtml = req.note?.trim()
    ? `<div style="background:#FFFBF5;border-left:3px solid #8B1538;border-radius:6px;padding:12px 16px;margin:0 0 22px;font-size:14px;line-height:1.6;color:#2E1A1F;">
        <strong>Note from Chiara:</strong> ${escapeHtml(req.note.trim())}
      </div>`
    : '';

  const clientHtml = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background-color:#FFFBF5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2E1A1F;">
  <div style="max-width:580px;margin:0 auto;padding:36px 20px;">
    <div style="background:#FFFFFF;border:1px solid #EDE2D8;border-radius:20px;padding:36px 32px;">
      <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C83E4D;font-weight:600;margin-bottom:8px;">
        Wakerobin Beauty
      </div>
      <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:600;color:#2E1A1F;">
        Quick Photo Update Before Your Session
      </h1>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#543B42;">
        Hi ${escapeHtml(firstName)}, I started reviewing your photos ahead of our Personal Color Analysis on <strong>${escapeHtml(readableDate)}</strong> (${escapeHtml(readableTime)})! To make sure your undertone and palette analysis are as accurate as possible, could you upload a quick update for:
      </p>

      <div style="background:#FFFBF5;border:1px solid #EDE2D8;border-radius:14px;padding:16px 20px;margin-bottom:20px;">
        <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#8B1538;font-weight:600;margin-bottom:6px;">
          Photo${slotLabels.length > 1 ? 's' : ''} Requested
        </div>
        <div style="font-size:15px;font-weight:600;color:#2E1A1F;line-height:1.6;">
          ${slotLabels.map((l) => `• ${escapeHtml(l)}`).join('<br/>')}
        </div>
      </div>

      ${reasonsHtml}
      ${noteHtml}

      <div style="text-align:center;margin:26px 0 12px;">
        <a href="${escapeHtml(uploadUrl)}" style="display:inline-block;background:#8B1538;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;padding:15px 28px;border-radius:12px;">
          Upload Updated Photo${slotLabels.length > 1 ? 's' : ''}
        </a>
        <p style="margin:12px 0 0;font-size:12px;color:#755A62;">
          This private upload link goes straight to Chiara&apos;s studio — no login needed, and your appointment time stays the same.
        </p>
      </div>
    </div>
    <p style="text-align:center;font-size:12px;color:#8A7279;margin-top:18px;">
      Questions about lighting or framing? Just hit Reply (${escapeHtml(replyTo)}).
    </p>
  </div>
</body>
</html>`.trim();

  const clientText = [
    `Hi ${firstName},`,
    '',
    `I started reviewing your photos ahead of our Personal Color Analysis on ${readableDate} (${readableTime}). To make sure your analysis is spot-on, could you upload a quick update for:`,
    ...slotLabels.map((l) => `- ${l}`),
    '',
    req.reasons.length > 0 ? 'Quick tips for your retake:' : '',
    ...req.reasons.map((r) => `- ${r}`),
    req.note?.trim() ? `\nNote from Chiara: ${req.note.trim()}` : '',
    '',
    `Upload your updated photo${slotLabels.length > 1 ? 's' : ''} privately here (no login needed):`,
    uploadUrl,
    '',
    `Questions? Reply directly to ${replyTo}.`,
  ]
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromAddress,
      to: [booking.clientEmail],
      reply_to: replyTo,
      subject: `Quick Photo Update Needed for Your Color Analysis (${readableDate})`,
      html: clientHtml,
      text: clientText,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'resend_photo_request_email_failed',
        bookingId: booking.id,
        status: res.status,
        error: errText.slice(0, 240),
      }),
    );
    return false;
  }

  console.log(JSON.stringify({ message: 'resend_photo_request_email_sent', bookingId: booking.id }));
  return true;
}

/** Notify Chiara immediately when a client submits replacement photos via their private link. */
async function sendPhotosUpdatedChiaraEmail(
  env: RuntimeEnv,
  booking: BookingRecord,
  updatedSlots: number[],
): Promise<boolean> {
  if (!env.RESEND_API_KEY || !env.CHIARA_EMAIL?.trim()) return false;

  const fromAddress = env.EMAIL_FROM?.trim() || env.DEFAULT_EMAIL_FROM;
  const readableDate = formatReadableDate(booking.date);
  const slotList = updatedSlots.map((s) => PHOTO_SLOT_LABELS[s] || `Photo ${s}`).join(', ');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromAddress,
      to: [env.CHIARA_EMAIL.trim()],
      reply_to: booking.clientEmail,
      subject: `Updated Photos Received: ${booking.clientName} (${readableDate})`,
      text: [
        `${booking.clientName} just uploaded updated headshot photo(s) for their ${readableDate} session.`,
        `Updated: ${slotList}`,
        '',
        `Open Wakerobin Studio to review & run Color Demos: ${env.ALLOWED_ORIGIN}/studio`,
      ].join('\n'),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'resend_photos_updated_chiara_failed',
        bookingId: booking.id,
        status: res.status,
        error: errText.slice(0, 200),
      }),
    );
    return false;
  }

  return true;
}

async function handleGetPhotoRequest(request: Request, env: RuntimeEnv): Promise<Response> {
  const url = new URL(request.url);
  const token = url.searchParams.get('token')?.trim();
  if (!token || token.length < 16) {
    return jsonResponse({ error: 'Invalid upload link.' }, request, env, 404);
  }

  const reqRecord = await env.BOOKING_KV.get<PhotoRequestTokenRecord>(`photo-req:${token}`, 'json');
  if (!reqRecord) {
    return jsonResponse(
      { error: 'This photo upload link has expired or is no longer valid.' },
      request,
      env,
      404,
    );
  }

  const booking = await env.BOOKING_KV.get<BookingRecord>(`booking:${reqRecord.bookingId}`, 'json');
  if (!booking || booking.status === 'cancelled') {
    return jsonResponse(
      { error: 'This appointment is no longer active.' },
      request,
      env,
      404,
    );
  }

  const firstName = booking.clientName.trim().split(/\s+/)[0] || booking.clientName;

  return jsonResponse(
    {
      valid: true,
      clientFirstName: firstName,
      appointmentDate: booking.date,
      appointmentTime: booking.time,
      timezone: booking.timezone,
      requestedSlots: reqRecord.requestedSlots,
      reasons: reqRecord.reasons,
      note: reqRecord.note,
      fulfilled: Boolean(reqRecord.fulfilledAt),
      fulfilledAt: reqRecord.fulfilledAt,
    },
    request,
    env,
  );
}

async function handleUploadRequestedPhotos(request: Request, env: RuntimeEnv): Promise<Response> {
  const formData = await request.formData();
  const token = String(formData.get('token') ?? '').trim();
  if (!token || token.length < 16) {
    return jsonResponse({ error: 'Missing or invalid upload link token.' }, request, env, 400);
  }

  const reqRecord = await env.BOOKING_KV.get<PhotoRequestTokenRecord>(`photo-req:${token}`, 'json');
  if (!reqRecord) {
    return jsonResponse(
      { error: 'This photo upload link has expired. Please reply to Chiara for a fresh link.' },
      request,
      env,
      404,
    );
  }

  const booking = await env.BOOKING_KV.get<BookingRecord>(`booking:${reqRecord.bookingId}`, 'json');
  if (!booking || booking.status === 'cancelled') {
    return jsonResponse({ error: 'This appointment is no longer active.' }, request, env, 404);
  }

  // Collect submitted files for slots 1, 2, 3
  const incomingBySlot: Array<{ slot: number; file: File }> = [];
  for (const slot of [1, 2, 3]) {
    const entry = formData.get(`headshot_${slot}`);
    if (entry instanceof File && entry.size > 0) {
      const isHeic = /\.(heic|heif)$/i.test(entry.name);
      if (!entry.type.startsWith('image/') && !isHeic) {
        return jsonResponse(
          { error: `"${entry.name}" is not a supported image file (JPG, PNG, WebP, or HEIC).` },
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
      incomingBySlot.push({ slot, file: entry });
    }
  }

  if (incomingBySlot.length === 0) {
    return jsonResponse({ error: 'Please attach at least one updated photo.' }, request, env, 400);
  }

  const providedSlots = new Set(incomingBySlot.map((x) => x.slot));
  const missingRequested = reqRecord.requestedSlots.filter((s) => !providedSlots.has(s));
  if (missingRequested.length > 0) {
    const missingNames = missingRequested.map((s) => PHOTO_SLOT_LABELS[s] || `Photo ${s}`).join(', ');
    return jsonResponse(
      { error: `Please upload the requested photo(s): ${missingNames}.` },
      request,
      env,
      400,
    );
  }

  // Stream replacement photos into R2 and delete the replaced old objects
  const nextHeadshots: StoredHeadshotMeta[] = [...(booking.headshots ?? [])];
  const oldKeysToDelete: string[] = [];

  for (const { slot, file } of incomingBySlot) {
    const idx = slot - 1;
    const prev = nextHeadshots[idx];
    if (prev?.key) oldKeysToDelete.push(prev.key);

    const safeExt = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const key = `bookings/${booking.id}/headshot-${slot}-${crypto.randomUUID()}.${safeExt || 'jpg'}`;
    const contentType = file.type || 'image/jpeg';

    await env.HEADSHOTS_BUCKET.put(key, file.stream(), {
      httpMetadata: { contentType },
      customMetadata: {
        bookingId: booking.id,
        slotIndex: String(slot),
        originalFilename: file.name,
        replacedAt: new Date().toISOString(),
      },
    });

    nextHeadshots[idx] = {
      key,
      filename: file.name,
      contentType,
    };
  }

  if (oldKeysToDelete.length > 0) {
    await Promise.all(
      oldKeysToDelete.map((k) => env.HEADSHOTS_BUCKET.delete(k).catch(() => undefined)),
    );
  }

  const fulfilledAt = new Date().toISOString();
  const updatedSlots = incomingBySlot.map((x) => x.slot).sort((a, b) => a - b);

  const updatedReqRecord: PhotoRequestTokenRecord = {
    ...reqRecord,
    fulfilledAt,
  };
  await env.BOOKING_KV.put(`photo-req:${token}`, JSON.stringify(updatedReqRecord), {
    expirationTtl: PHOTO_REQUEST_TTL_SECONDS,
  });

  const updatedBooking: BookingRecord = {
    ...booking,
    headshots: nextHeadshots.filter(Boolean),
    photoRequest: booking.photoRequest
      ? { ...booking.photoRequest, fulfilledAt }
      : {
          token,
          requestedAt: reqRecord.createdAt,
          requestedSlots: reqRecord.requestedSlots,
          reasons: reqRecord.reasons,
          note: reqRecord.note,
          fulfilledAt,
        },
  };
  await saveBookingRecord(env, updatedBooking);

  await sendPhotosUpdatedChiaraEmail(env, updatedBooking, updatedSlots);

  console.log(
    JSON.stringify({
      message: 'photo_request_fulfilled',
      bookingId: booking.id,
      updatedSlots,
    }),
  );

  return jsonResponse({ ok: true, updatedSlots, fulfilledAt }, request, env);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/** Verify Resend (Svix) webhook HMAC-SHA256 signature with 5-minute replay protection. */
async function verifyResendWebhookSignature(
  payload: string,
  svixId: string,
  svixTimestamp: string,
  svixSignature: string,
  webhookSecret: string,
): Promise<boolean> {
  const ts = parseInt(svixTimestamp, 10);
  if (Number.isNaN(ts) || Math.abs(Math.floor(Date.now() / 1000) - ts) > 300) {
    return false;
  }

  const rawSecretB64 = webhookSecret.startsWith('whsec_')
    ? webhookSecret.slice('whsec_'.length)
    : webhookSecret;

  let keyBytes: Uint8Array;
  try {
    keyBytes = base64ToBytes(rawSecretB64);
  } catch {
    return false;
  }

  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );

  const enc = new TextEncoder();
  const macBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    enc.encode(`${svixId}.${svixTimestamp}.${payload}`),
  );
  const expectedToken = `v1,${bytesToBase64(new Uint8Array(macBuffer))}`;

  const candidates = svixSignature.trim().split(/\s+/);
  for (const candidate of candidates) {
    if (await timingSafeStringEqual(candidate, expectedToken)) {
      return true;
    }
  }
  return false;
}

function extractEmailAddress(raw: string): string {
  const match = raw.match(/<([^>]+)>/);
  return (match ? match[1] : raw).trim().toLowerCase();
}

/** Forward inbound emails sent to hello@wakerobinbeauty.com (or any @wakerobinbeauty.com) to CHIARA_EMAIL. */
async function handleResendInboundWebhook(request: Request, env: RuntimeEnv): Promise<Response> {
  if (!env.RESEND_WEBHOOK_SECRET) {
    return new Response('Resend webhook secret not configured', { status: 500 });
  }

  const svixId = request.headers.get('svix-id');
  const svixTimestamp = request.headers.get('svix-timestamp');
  const svixSignature = request.headers.get('svix-signature');
  if (!svixId || !svixTimestamp || !svixSignature) {
    return new Response('Missing Svix signature headers', { status: 400 });
  }

  const rawBody = await request.text();
  const valid = await verifyResendWebhookSignature(
    rawBody,
    svixId,
    svixTimestamp,
    svixSignature,
    env.RESEND_WEBHOOK_SECRET,
  );
  if (!valid) {
    console.error(JSON.stringify({ message: 'resend_webhook_invalid_signature' }));
    return new Response('Invalid signature', { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    type?: string;
    data?: {
      email_id?: string;
      from?: string;
      to?: string[];
      subject?: string;
    };
  };

  if (event.type !== 'email.received' || !event.data?.email_id) {
    return new Response('OK', { status: 200 });
  }

  const emailId = event.data.email_id;
  const dedupeKey = `resend-inbound:${emailId}`;
  if (await env.BOOKING_KV.get(dedupeKey)) {
    return new Response('OK', { status: 200 });
  }

  const forwardTo = env.CHIARA_EMAIL?.trim();
  const sendKey = env.RESEND_API_KEY?.trim();
  const receiveKey = env.RESEND_RECEIVING_API_KEY?.trim() || sendKey;
  if (!forwardTo || !sendKey || !receiveKey) {
    console.error(
      JSON.stringify({ message: 'resend_inbound_missing_config', emailId }),
    );
    return new Response('Inbound forwarding not configured', { status: 500 });
  }

  // Loop guard before even fetching the email body
  const metaFrom = extractEmailAddress(event.data.from ?? '');
  if (metaFrom.endsWith('@wakerobinbeauty.com')) {
    console.log(JSON.stringify({ message: 'resend_inbound_loop_skipped', emailId, metaFrom }));
    await env.BOOKING_KV.put(dedupeKey, 'loop-skipped', { expirationTtl: 86400 });
    return new Response('OK', { status: 200 });
  }

  // Retrieve full inbound email body via Resend Receiving API
  const getRes = await fetch(
    `https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`,
    {
      headers: { Authorization: `Bearer ${receiveKey}` },
    },
  );

  if (!getRes.ok) {
    const errText = await getRes.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'resend_receiving_fetch_failed',
        emailId,
        status: getRes.status,
        error: errText.slice(0, 300),
      }),
    );
    return new Response('Failed to retrieve inbound email', { status: 502 });
  }

  const received = (await getRes.json()) as {
    from?: string;
    to?: string[];
    reply_to?: string[];
    subject?: string;
    html?: string | null;
    text?: string | null;
    attachments?: Array<{ filename?: string }>;
  };

  const originalFrom = received.from || event.data.from || 'Unknown sender';
  const originalFromEmail = extractEmailAddress(originalFrom);
  if (originalFromEmail.endsWith('@wakerobinbeauty.com')) {
    await env.BOOKING_KV.put(dedupeKey, 'loop-skipped', { expirationTtl: 86400 });
    return new Response('OK', { status: 200 });
  }

  const replyTarget =
    (received.reply_to && received.reply_to[0]) || originalFromEmail || undefined;
  const originalTo = (received.to || event.data.to || ['hello@wakerobinbeauty.com']).join(', ');
  const subject = received.subject || event.data.subject || '(No subject)';
  const attachmentNames = (received.attachments ?? [])
    .map((a) => a.filename)
    .filter((n): n is string => Boolean(n));

  const headerNoteText = [
    `[Forwarded from ${originalTo}]`,
    `From: ${originalFrom}`,
    attachmentNames.length > 0 ? `Attachments: ${attachmentNames.join(', ')}` : '',
    'Hit Reply to respond directly to the sender.',
    '---',
    '',
  ]
    .filter((line, idx, arr) => line !== '' || idx === arr.length - 1)
    .join('\n');

  const headerBannerHtml = `
<div style="background:#FFFBF5;border:1px solid #EDE2D8;border-radius:10px;padding:12px 16px;margin-bottom:18px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:12px;color:#543B42;line-height:1.5;">
  <strong style="color:#8B1538;">Forwarded from ${escapeHtml(originalTo)}</strong><br/>
  <strong>From:</strong> ${escapeHtml(originalFrom)}
  ${attachmentNames.length > 0 ? `<br/><strong>Attachments:</strong> ${escapeHtml(attachmentNames.join(', '))} (view in Resend Receiving dashboard)` : ''}
  <br/><span style="color:#7D636B;">Click Reply to respond directly to the sender.</span>
</div>`.trim();

  const forwardedText = `${headerNoteText}${received.text || '(HTML-only message)'}`;
  const forwardedHtml = received.html
    ? `${headerBannerHtml}${received.html}`
    : `${headerBannerHtml}<pre style="font-family:inherit;white-space:pre-wrap;">${escapeHtml(received.text || '')}</pre>`;

  const forwardRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Wakerobin Inbox <hello@wakerobinbeauty.com>',
      to: [forwardTo],
      ...(replyTarget ? { reply_to: replyTarget } : {}),
      subject,
      html: forwardedHtml,
      text: forwardedText,
    }),
  });

  if (!forwardRes.ok) {
    const errText = await forwardRes.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'resend_inbound_forward_failed',
        emailId,
        status: forwardRes.status,
        error: errText.slice(0, 300),
      }),
    );
    return new Response('Failed to forward email', { status: 502 });
  }

  await env.BOOKING_KV.put(dedupeKey, 'forwarded', { expirationTtl: 86400 });
  console.log(
    JSON.stringify({ message: 'resend_inbound_forwarded', emailId, from: originalFromEmail }),
  );
  return new Response('OK', { status: 200 });
}

/** Public contact form endpoint ("Ask a Question" tab on /#book) */
async function handleContactInquiry(request: Request, env: RuntimeEnv): Promise<Response> {
  let body: { name?: string; email?: string; message?: string; website?: string };
  try {
    body = (await request.json()) as {
      name?: string;
      email?: string;
      message?: string;
      website?: string;
    };
  } catch {
    return jsonResponse({ error: 'Invalid request body' }, request, env, 400);
  }

  // Silent honeypot trap for bots
  if (body.website && body.website.trim().length > 0) {
    return jsonResponse({ ok: true }, request, env, 200);
  }

  const name = String(body.name ?? '').trim();
  const email = String(body.email ?? '').trim();
  const message = String(body.message ?? '').trim();

  if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse(
      { error: 'Please provide your name, a valid email address, and your question.' },
      request,
      env,
      400,
    );
  }
  if (name.length > 120 || email.length > 200 || message.length > 4000) {
    return jsonResponse({ error: 'Message exceeds maximum length.' }, request, env, 400);
  }

  // Light per-IP rate limit (max 5 inquiries per hour)
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rlKey = `contact-rl:${ip}`;
  const currentCount = parseInt((await env.BOOKING_KV.get(rlKey)) || '0', 10);
  if (currentCount >= 5) {
    return jsonResponse(
      { error: 'Too many messages sent recently. Please email hello@wakerobinbeauty.com directly.' },
      request,
      env,
      429,
    );
  }

  const targetEmail = env.CHIARA_EMAIL?.trim();
  if (!env.RESEND_API_KEY || !targetEmail) {
    return jsonResponse(
      { error: 'Contact email delivery is not configured yet. Please email hello@wakerobinbeauty.com.' },
      request,
      env,
      503,
    );
  }

  const html = `
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:15px;line-height:1.6;color:#2E1A1F;">
  <p style="margin:0 0 14px;font-size:13px;color:#6E535B;">
    <strong>New website inquiry</strong> from ${escapeHtml(name)} (${escapeHtml(email)})
  </p>
  <p style="margin:0 0 18px;white-space:pre-wrap;">${escapeHtml(message)}</p>
  <p style="margin:0;font-size:12px;color:#7D636B;">
    Hit Reply to respond directly to ${escapeHtml(name)}.
  </p>
</div>`.trim();

  const text = [
    `New website inquiry from ${name} (${email}):`,
    '',
    message,
    '',
    `Hit Reply to respond directly to ${name}.`,
  ].join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Wakerobin Inbox <hello@wakerobinbeauty.com>',
      to: [targetEmail],
      reply_to: email,
      subject: `Question from ${name}`,
      html,
      text,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'contact_inquiry_email_failed',
        status: res.status,
        error: errText.slice(0, 300),
      }),
    );
    return jsonResponse(
      { error: 'Could not send your message right now. Please email hello@wakerobinbeauty.com directly.' },
      request,
      env,
      502,
    );
  }

  await env.BOOKING_KV.put(rlKey, String(currentCount + 1), { expirationTtl: 3600 });
  console.log(JSON.stringify({ message: 'contact_inquiry_sent', from: email }));
  return jsonResponse({ ok: true }, request, env, 200);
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

  const hostLink = booking.videoHostUrl || booking.videoRoomUrl;
  const paidCents = booking.stripeAmountPaidCents ?? booking.amountCents;
  const smsHeader = booking.giftCode
    ? `New Wakerobin Gift Color Analysis booked (${booking.giftCode})!`
    : paidCents === 0
      ? `New Wakerobin Color Analysis booked ($0 Promo)!`
      : `New Wakerobin Color Analysis booked & paid ($${(paidCents / 100).toFixed(2).replace(/\.00$/, '')})!`;

  const bodyText = [
    smsHeader,
    `Client: ${booking.clientName}`,
    `When: ${booking.date} at ${formatTime12(booking.time)} (${booking.timezone})`,
    `Phone: ${booking.clientPhone}`,
    `Email: ${booking.clientEmail}`,
    hairSummary,
    hostLink ? `Video (Host): ${hostLink}` : '',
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
  const [config, bookings, manualClients] = await Promise.all([
    getAvailability(env),
    listBookings(env, { includePending: true }),
    listManualClients(env),
  ]);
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

  for (const c of manualClients) {
    if (c.scheduledCall?.date && c.scheduledCall?.time) {
      reservedSlots.push({ date: c.scheduledCall.date, time: c.scheduledCall.time });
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

  const rl = await checkIpRateLimit(request, env, 'booking-checkout', 8, 3600);
  if (!rl.allowed) {
    return jsonResponse(
      { error: 'Too many booking attempts from this connection. Please try again shortly or email hello@wakerobinbeauty.com.' },
      request,
      env,
      429,
    );
  }

  const formData = await request.formData();
  const name = String(formData.get('name') ?? '').trim().slice(0, 120);
  const email = String(formData.get('email') ?? '').trim().slice(0, 180);
  const phone = String(formData.get('phone') ?? '').trim().slice(0, 40);
  const date = String(formData.get('date') ?? '').trim();
  const time = String(formData.get('time') ?? '').trim();
  const naturalHairStatus = String(formData.get('naturalHairStatus') ?? '').trim().slice(0, 40);
  const naturalHairDetail = String(formData.get('naturalHairDetail') ?? '').trim().slice(0, 200);
  const notes = String(formData.get('notes') ?? '').trim().slice(0, 2000);
  const returnOrigin = resolveSafeReturnOrigin(
    String(formData.get('returnOrigin') ?? env.ALLOWED_ORIGIN),
    env,
  );

  if (
    !name ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !phone ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^\d{2}:\d{2}$/.test(time)
  ) {
    return jsonResponse(
      { error: 'Please complete your name, valid email, phone, date, and time slot.' },
      request,
      env,
      400,
    );
  }

  // Validate requested date/time server-side against Chiara's real schedule & timezone
  const slotValidation = await validateBookableSlot(env, date, time);
  if (!slotValidation.ok) {
    return jsonResponse({ error: slotValidation.error }, request, env, 400);
  }
  const timezone = slotValidation.timezone;

  // Validate all 3 high-resolution headshot files BEFORE acquiring slot lock or uploading to R2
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
    if (!isSupportedImageFile(entry)) {
      return jsonResponse(
        { error: `"${entry.name}" is not a supported image file (JPG, PNG, WebP, or HEIC).` },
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

  // Ensure slot is not already paid or actively held, then lock BEFORE uploading to minimize race window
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

  const bookingId = crypto.randomUUID();
  const cancelToken = generateSecureToken();
  await env.BOOKING_KV.put(lockKey, bookingId, { expirationTtl: SLOT_HOLD_SECONDS });

  const uploadedHeadshots: StoredHeadshotMeta[] = [];

  try {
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
          originalFilename: file.name.slice(0, 120),
        },
      });

      uploadedHeadshots.push({
        key,
        filename: file.name.slice(0, 120),
        contentType,
      });
    }

    const amountCents = Number(env.CONSULTATION_PRICE_CENTS) || 10000;

    // Create Stripe Checkout Session via REST API (cards + Apple Pay + Google Pay + promo codes)
    const stripeParams = new URLSearchParams({
      mode: 'payment',
      allow_promotion_codes: 'true',
      customer_email: email,
      success_url: `${returnOrigin}/?booking=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${returnOrigin}/?booking=cancelled&hold=${encodeURIComponent(cancelToken)}#book`,
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'usd',
      'line_items[0][price_data][unit_amount]': String(amountCents),
      'line_items[0][price_data][product_data][name]': 'Personal Color Analysis — Wakerobin Beauty',
      'line_items[0][price_data][product_data][description]': `1-Hour Virtual Session (${date} at ${formatTime12(time)} ${timezone}) + Personal Color Profile`,
      'metadata[booking_id]': bookingId,
      'metadata[date]': date,
      'metadata[time]': time,
      'metadata[client_name]': name,
      expires_at: String(Math.floor(Date.now() / 1000) + STRIPE_CHECKOUT_EXPIRY_SECONDS),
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
      const currentOwner = await env.BOOKING_KV.get(lockKey);
      await Promise.all([
        currentOwner === bookingId ? env.BOOKING_KV.delete(lockKey) : Promise.resolve(),
        ...uploadedHeadshots.map((h) => env.HEADSHOTS_BUCKET.delete(h.key).catch(() => undefined)),
      ]);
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
      emailSent: false,
      headshots: uploadedHeadshots,
    };

    await saveBookingRecord(env, booking);
    await Promise.all([
      env.BOOKING_KV.put(`stripe-session:${session.id}`, bookingId, { expirationTtl: 86400 * 7 }),
      env.BOOKING_KV.put(
        `cancel-hold:${cancelToken}`,
        JSON.stringify({ bookingId, stripeSessionId: session.id }),
        { expirationTtl: SLOT_HOLD_SECONDS },
      ),
    ]);

    console.log(
      JSON.stringify({
        message: 'checkout_session_created',
        bookingId,
        date,
        time,
        photoCount: uploadedHeadshots.length,
      }),
    );

    return jsonResponse({ checkoutUrl: session.url, bookingId }, request, env, 201);
  } catch (err) {
    const currentOwner = await env.BOOKING_KV.get(lockKey).catch(() => null);
    await Promise.all([
      currentOwner === bookingId ? env.BOOKING_KV.delete(lockKey).catch(() => undefined) : Promise.resolve(),
      ...uploadedHeadshots.map((h) => env.HEADSHOTS_BUCKET.delete(h.key).catch(() => undefined)),
    ]);
    throw err;
  }
}

/** Immediately release a pending checkout slot hold & expire the open Stripe session when client clicks Cancel. */
async function handleCancelCheckoutHold(request: Request, env: RuntimeEnv): Promise<Response> {
  let token = '';
  try {
    const body = (await request.json()) as { token?: string };
    token = String(body.token ?? '').trim();
  } catch {
    return jsonResponse({ error: 'Invalid request body.' }, request, env, 400);
  }
  if (!token || token.length < 16) {
    return jsonResponse({ ok: false }, request, env, 400);
  }

  const holdKey = `cancel-hold:${token}`;
  const hold = await env.BOOKING_KV.get<{ bookingId: string; stripeSessionId?: string }>(
    holdKey,
    'json',
  );
  if (!hold) {
    return jsonResponse({ ok: true, released: false }, request, env);
  }

  const booking = await env.BOOKING_KV.get<BookingRecord>(`booking:${hold.bookingId}`, 'json');
  await env.BOOKING_KV.delete(holdKey);

  if (!booking || booking.status !== 'pending_payment') {
    return jsonResponse({ ok: true, released: false }, request, env);
  }

  // Expire the open Stripe Checkout Session first so it cannot be paid later
  if (env.STRIPE_SECRET_KEY && hold.stripeSessionId) {
    await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(hold.stripeSessionId)}/expire`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
      },
    ).catch(() => undefined);
  }

  await purgePendingBooking(env, booking);
  console.log(
    JSON.stringify({
      message: 'checkout_hold_released_by_client',
      bookingId: booking.id,
      date: booking.date,
      time: booking.time,
    }),
  );

  return jsonResponse({ ok: true, released: true }, request, env);
}

/**
 * Idempotently finalize a paid booking:
 * 1) Permanently lock the slot in KV
 * 2) Provision a private Daily.co video room + owner host link (if DAILY_API_KEY is set)
 * 3) Persist paid status & video links
 * 4) Send Twilio SMS to Chiara + Resend confirmation email (.ics invite) asynchronously
 */
async function finalizePaidBooking(
  env: RuntimeEnv,
  booking: BookingRecord,
  ctx: ExecutionContext,
  stripeDetails?: { paymentIntentId?: string; amountPaidCents?: number },
): Promise<BookingRecord> {
  if (booking.status === 'paid') return booking;

  // Lightweight KV guard to prevent duplicate room/SMS/email if webhook & verify redirect race
  const guardKey = `finalizing:${booking.id}`;
  const alreadyFinalizing = await env.BOOKING_KV.get(guardKey);
  if (alreadyFinalizing) {
    // Wait briefly so concurrent webhook can finish writing paid status + videoRoomUrl
    await new Promise((resolve) => setTimeout(resolve, 800));
    const fresh = await env.BOOKING_KV.get<BookingRecord>(`booking:${booking.id}`, 'json');
    return fresh ?? booking;
  }
  await env.BOOKING_KV.put(guardKey, '1', { expirationTtl: 120 });

  let roomInfo: { roomName: string; roomUrl: string; hostUrl: string } | null = null;
  if (!booking.videoRoomUrl) {
    roomInfo = await createDailyConsultationRoom(env, booking);
  }

  const updated: BookingRecord = {
    ...booking,
    status: 'paid',
    stripePaymentIntentId: stripeDetails?.paymentIntentId ?? booking.stripePaymentIntentId,
    stripeAmountPaidCents:
      stripeDetails?.amountPaidCents !== undefined
        ? stripeDetails.amountPaidCents
        : booking.stripeAmountPaidCents,
    videoRoomName: roomInfo?.roomName ?? booking.videoRoomName,
    videoRoomUrl: roomInfo?.roomUrl ?? booking.videoRoomUrl,
    videoHostUrl: roomInfo?.hostUrl ?? booking.videoHostUrl,
  };

  // Permanently lock the booked time slot (without silently overwriting another booking's lock)
  const lockKey = slotLockKey(booking.date, booking.time);
  const currentLockOwner = await env.BOOKING_KV.get(lockKey);
  if (currentLockOwner && currentLockOwner !== booking.id) {
    console.error(
      JSON.stringify({
        message: 'slot_double_booking_conflict',
        bookingId: booking.id,
        conflictingOwner: currentLockOwner,
        date: booking.date,
        time: booking.time,
      }),
    );
  } else {
    await env.BOOKING_KV.put(lockKey, booking.id);
  }
  await saveBookingRecord(env, updated);

  // Dispatch Twilio SMS + Resend email asynchronously so Stripe/client get an instant response
  ctx.waitUntil(
    Promise.all([
      booking.smsSent ? Promise.resolve(true) : sendChiaraSms(env, updated),
      booking.emailSent ? Promise.resolve(true) : sendConfirmationEmails(env, updated),
    ]).then(async ([smsOk, emailOk]) => {
      if (smsOk !== updated.smsSent || emailOk !== updated.emailSent) {
        await saveBookingRecord(env, {
          ...updated,
          smsSent: smsOk || updated.smsSent,
          emailSent: emailOk || updated.emailSent,
        });
      }
    }),
  );

  console.log(
    JSON.stringify({
      message: 'booking_paid_confirmed',
      bookingId: booking.id,
      hasVideoRoom: Boolean(updated.videoRoomUrl),
    }),
  );

  return updated;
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
    data: {
      object: {
        id?: string;
        payment_status?: string;
        payment_intent?: string | null;
        amount_total?: number | null;
        metadata?: { booking_id?: string; gift_id?: string; kind?: string };
      };
    };
  };

  const sessionObj = event.data?.object;
  const isCheckoutPaid =
    (event.type === 'checkout.session.completed' &&
      (sessionObj?.payment_status === 'paid' ||
        sessionObj?.payment_status === 'no_payment_required')) ||
    event.type === 'checkout.session.async_payment_succeeded';

  // Handle Gift Certificate Checkout webhooks
  const giftId = sessionObj?.metadata?.gift_id;
  if (giftId) {
    const gift = await env.BOOKING_KV.get<GiftCertificateRecord>(`gift:${giftId}`, 'json');
    if (!gift) return new Response('OK', { status: 200 });

    if (isCheckoutPaid && gift.status === 'pending_payment') {
      await finalizePaidGift(env, gift, ctx, {
        paymentIntentId:
          typeof sessionObj.payment_intent === 'string' ? sessionObj.payment_intent : undefined,
        amountPaidCents:
          typeof sessionObj.amount_total === 'number' ? sessionObj.amount_total : undefined,
      });
    } else if (event.type === 'checkout.session.expired' && gift.status === 'pending_payment') {
      await env.BOOKING_KV.delete(`gift:${gift.id}`);
      await env.BOOKING_KV.delete(`gift-code:${normalizeGiftCode(gift.code)}`);
      if (gift.stripeSessionId) {
        await env.BOOKING_KV.delete(`gift-stripe-session:${gift.stripeSessionId}`);
      }
      const existingIds = (await env.BOOKING_KV.get<string[]>(GIFTS_INDEX_KEY, 'json')) ?? [];
      await env.BOOKING_KV.put(
        GIFTS_INDEX_KEY,
        JSON.stringify(existingIds.filter((id) => id !== gift.id)),
      );
      console.log(JSON.stringify({ message: 'gift_checkout_expired_and_purged', giftId }));
    }
    return new Response('OK', { status: 200 });
  }

  const bookingId = sessionObj?.metadata?.booking_id;
  if (!bookingId) return new Response('OK', { status: 200 });

  const booking = await env.BOOKING_KV.get<BookingRecord>(`booking:${bookingId}`, 'json');
  if (!booking) return new Response('OK', { status: 200 });

  if (isCheckoutPaid && booking.status === 'pending_payment') {
    await finalizePaidBooking(env, booking, ctx, {
      paymentIntentId:
        typeof sessionObj.payment_intent === 'string' ? sessionObj.payment_intent : undefined,
      amountPaidCents:
        typeof sessionObj.amount_total === 'number' ? sessionObj.amount_total : undefined,
    });
  } else if (event.type === 'checkout.session.expired' && booking.status === 'pending_payment') {
    await purgePendingBooking(env, booking);
    console.log(JSON.stringify({ message: 'booking_hold_expired_and_photos_purged', bookingId }));
  }

  return new Response('OK', { status: 200 });
}

async function handleVerifyCheckout(
  request: Request,
  env: RuntimeEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('session_id')?.trim();
  if (!sessionId) {
    return jsonResponse({ error: 'Missing session_id' }, request, env, 400);
  }

  const bookingId = await env.BOOKING_KV.get(`stripe-session:${sessionId}`);
  if (!bookingId) {
    return jsonResponse({ status: 'unknown' }, request, env, 404);
  }

  let booking = await env.BOOKING_KV.get<BookingRecord>(`booking:${bookingId}`, 'json');
  if (!booking) {
    return jsonResponse({ status: 'unknown' }, request, env, 404);
  }

  // Fallback check with Stripe in case redirect arrived slightly before webhook completed
  if (booking.status === 'pending_payment' && env.STRIPE_SECRET_KEY) {
    const stripeRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
      },
    );
    if (stripeRes.ok) {
      const session = (await stripeRes.json()) as {
        payment_status?: string;
        payment_intent?: string | null;
        amount_total?: number | null;
      };
      if (
        session.payment_status === 'paid' ||
        session.payment_status === 'no_payment_required'
      ) {
        booking = await finalizePaidBooking(env, booking, ctx, {
          paymentIntentId:
            typeof session.payment_intent === 'string' ? session.payment_intent : undefined,
          amountPaidCents:
            typeof session.amount_total === 'number' ? session.amount_total : undefined,
        });
      }
    }
  }

  const apiOrigin = new URL(request.url).origin;
  return jsonResponse(
    {
      status: booking.status,
      id: booking.id,
      date: booking.date,
      time: booking.time,
      timezone: booking.timezone,
      clientName: booking.clientName,
      videoRoomUrl: booking.videoRoomUrl,
      calendarUrl:
        booking.status === 'paid'
          ? `${apiOrigin}/api/bookings/calendar.ics?session_id=${encodeURIComponent(sessionId)}`
          : undefined,
    },
    request,
    env,
  );
}

async function handleDownloadCalendarIcs(request: Request, env: RuntimeEnv): Promise<Response> {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('session_id')?.trim();
  if (!sessionId) {
    return new Response('Missing session_id', { status: 400 });
  }

  const bookingId = await env.BOOKING_KV.get(`stripe-session:${sessionId}`);
  if (!bookingId) return new Response('Not found', { status: 404 });

  const booking = await env.BOOKING_KV.get<BookingRecord>(`booking:${bookingId}`, 'json');
  if (!booking || booking.status !== 'paid') {
    return new Response('Booking not confirmed', { status: 404 });
  }

  const ics = buildBookingIcs(booking, 'client');
  return new Response(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="wakerobin-color-analysis.ics"',
      'Cache-Control': 'private, no-store',
      ...getCorsHeaders(request, env),
    },
  });
}

// ============================================================================
// GIFT A COLOR ANALYSIS SESSION (Stripe Checkout, Resend Emails & Redemption)
// ============================================================================

async function sendGiftEmails(
  env: RuntimeEnv,
  gift: GiftCertificateRecord,
  opts: { sendBuyer?: boolean; sendRecipient?: boolean; sendHost?: boolean } = {},
): Promise<{ buyerSent: boolean; recipientSent: boolean }> {
  if (!env.RESEND_API_KEY) {
    console.log(JSON.stringify({ message: 'resend_not_configured_skipping_gift_email', giftId: gift.id }));
    return { buyerSent: false, recipientSent: false };
  }

  const fromAddress = env.EMAIL_FROM?.trim() || env.DEFAULT_EMAIL_FROM;
  const replyTo = env.REPLY_TO_EMAIL || 'hello@wakerobinbeauty.com';
  const redeemUrl = `${env.ALLOWED_ORIGIN}/?gift=${encodeURIComponent(gift.code)}#book`;
  const printableCardUrl = gift.stripeSessionId
    ? `${env.ALLOWED_ORIGIN}/?gift_purchase=success&session_id=${encodeURIComponent(gift.stripeSessionId)}`
    : redeemUrl;
  const recipientFirst = gift.recipientName.trim().split(/\s+/)[0] || gift.recipientName;
  const buyerFirst = gift.buyerName.trim().split(/\s+/)[0] || gift.buyerName;
  const paidCents = gift.isComplimentary ? 0 : (gift.stripeAmountPaidCents ?? gift.amountCents);
  const amountText = gift.isComplimentary ? 'Complimentary' : `$${(paidCents / 100).toFixed(0)}`;

  let recipientSent = Boolean(gift.recipientEmailSent);
  let buyerSent = Boolean(gift.buyerEmailSent);

  // 1. Recipient Gift Invitation Email (STRICTLY ZERO DOLLAR AMOUNT!)
  const shouldSendRecipient =
    (opts.sendRecipient ?? gift.deliveryMethod === 'email_recipient') &&
    Boolean(gift.recipientEmail?.trim());

  if (shouldSendRecipient && gift.recipientEmail) {
    const personalNoteBlock = gift.personalMessage?.trim()
      ? `<div style="background:#FFFBF5;border-left:3px solid #C83E4D;border-radius:8px;padding:16px 20px;margin:20px 0 24px;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:17px;line-height:1.6;color:#2E1A1F;">
          &ldquo;${escapeHtml(gift.personalMessage.trim())}&rdquo;
          <div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-style:normal;font-size:12px;font-weight:600;color:#8B1538;margin-top:8px;">
            — ${escapeHtml(gift.buyerName)}
          </div>
        </div>`
      : '';

    const recipientHtml = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background-color:#FFFBF5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2E1A1F;">
  <div style="max-width:580px;margin:0 auto;padding:36px 20px;">
    <div style="background:#FFFFFF;border:1px solid #EDE2D8;border-radius:20px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#2E1A1F 0%,#170B10 100%);padding:34px 32px;text-align:center;color:#FFFBF5;">
        <div style="font-size:11px;letter-spacing:0.24em;text-transform:uppercase;color:#FFB84D;font-weight:600;margin-bottom:10px;">
          Wakerobin Beauty · Gift Certificate
        </div>
        <h1 style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:32px;font-weight:500;color:#FFFBF5;">
          A Gift For You, ${escapeHtml(recipientFirst)}
        </h1>
        <p style="margin:0;font-size:14px;color:rgba(255,251,245,0.82);">
          ${escapeHtml(gift.buyerName)} gifted you a 1-Hour Virtual Personal Color Analysis with Chiara Hamilton
        </p>
      </div>

      <div style="padding:32px;">
        ${personalNoteBlock}

        <p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:#543B42;">
          Whenever you&apos;re ready, choose an open time on Chiara&apos;s calendar and upload three natural-light photos. You&apos;ll enjoy a live 1-on-1 color theory &amp; color demo session plus your own custom <strong>Personal Color Profile</strong> and pocket phone swatch card.
        </p>

        <div style="background:#FFFBF5;border:1px dashed #C83E4D;border-radius:14px;padding:18px 20px;text-align:center;margin:22px 0;">
          <div style="font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#8B1538;font-weight:600;margin-bottom:6px;">
            Your Personal Gift Code
          </div>
          <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:24px;font-weight:700;letter-spacing:0.14em;color:#2E1A1F;">
            ${escapeHtml(gift.code)}
          </div>
          <div style="font-size:12px;color:#755A62;margin-top:6px;">
            Pre-paid in full · Never expires
          </div>
        </div>

        <div style="text-align:center;margin:26px 0 12px;">
          <a href="${escapeHtml(redeemUrl)}" style="display:inline-block;background:#8B1538;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;padding:15px 30px;border-radius:12px;">
            Redeem &amp; Book Your Session
          </a>
          <p style="margin:12px 0 0;font-size:12px;color:#755A62;">
            Clicking above applies your gift code automatically — nothing due at checkout.
          </p>
        </div>
      </div>
    </div>
    <p style="text-align:center;font-size:12px;color:#8A7279;margin-top:18px;">
      Questions? Reply directly to this email (${escapeHtml(replyTo)}).
    </p>
  </div>
</body>
</html>`.trim();

    const recipientText = [
      `Hi ${recipientFirst},`,
      '',
      `${gift.buyerName} has gifted you a 1-Hour Virtual Personal Color Analysis with Chiara Hamilton at Wakerobin Beauty!`,
      gift.personalMessage?.trim() ? `\n"${gift.personalMessage.trim()}" — ${gift.buyerName}\n` : '',
      `Your Gift Code: ${gift.code} (pre-paid in full, never expires)`,
      `Redeem & choose your time: ${redeemUrl}`,
      '',
      `Questions? Reply to ${replyTo}.`,
    ]
      .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
      .join('\n');

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [gift.recipientEmail.trim()],
        reply_to: replyTo,
        subject: `${gift.buyerName} gifted you a Personal Color Analysis — Wakerobin Beauty`,
        html: recipientHtml,
        text: recipientText,
      }),
    });

    if (res.ok) {
      recipientSent = true;
      console.log(JSON.stringify({ message: 'resend_gift_recipient_email_sent', giftId: gift.id }));
    } else {
      const errText = await res.text().catch(() => '');
      console.error(
        JSON.stringify({
          message: 'resend_gift_recipient_email_failed',
          giftId: gift.id,
          status: res.status,
          error: errText.slice(0, 240),
        }),
      );
    }
  }

  // 2. Buyer Receipt & Printable Certificate Copy Email
  const shouldSendBuyer = (opts.sendBuyer ?? true) && Boolean(gift.buyerEmail?.trim());
  if (shouldSendBuyer) {
    const deliveryNote =
      gift.deliveryMethod === 'email_recipient' && gift.recipientEmail
        ? `We have also emailed a Wakerobin Beauty gift invitation directly to <strong>${escapeHtml(gift.recipientName)}</strong> (${escapeHtml(gift.recipientEmail)}) with zero pricing displayed.`
        : `You chose to present this gift yourself — we have <strong>not</strong> emailed ${escapeHtml(gift.recipientName)}. Share the link below or open your printable gift certificate card anytime.`;

    const buyerHtml = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background-color:#FFFBF5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2E1A1F;">
  <div style="max-width:580px;margin:0 auto;padding:36px 20px;">
    <div style="background:#FFFFFF;border:1px solid #EDE2D8;border-radius:20px;padding:36px 32px;">
      <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C83E4D;font-weight:600;margin-bottom:8px;">
        Wakerobin Beauty · Gift Receipt
      </div>
      <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:600;color:#2E1A1F;">
        Your Gift Certificate Is Ready
      </h1>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#543B42;">
        Hi ${escapeHtml(buyerFirst)}, thank you for gifting a 1-hour Personal Color Analysis (${escapeHtml(amountText)}) for <strong>${escapeHtml(gift.recipientName)}</strong>!
      </p>
      <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#543B42;">
        ${deliveryNote}
      </p>

      <div style="background:#FFFBF5;border:1px solid #EDE2D8;border-radius:14px;padding:20px 22px;margin-bottom:24px;">
        <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#8B1538;font-weight:600;margin-bottom:6px;">
          Gift Certificate Summary
        </div>
        <div style="font-size:14px;color:#2E1A1F;line-height:1.7;">
          <strong>For:</strong> ${escapeHtml(gift.recipientName)}<br/>
          <strong>Gift Code:</strong> <span style="font-family:ui-monospace,Menlo,monospace;font-weight:700;letter-spacing:0.08em;">${escapeHtml(gift.code)}</span><br/>
          <strong>Redemption Link:</strong> <a href="${escapeHtml(redeemUrl)}" style="color:#8B1538;">${escapeHtml(redeemUrl)}</a><br/>
          <strong>Expiration:</strong> Never expires
        </div>
      </div>

      <div style="text-align:center;margin:24px 0 8px;">
        <a href="${escapeHtml(printableCardUrl)}" style="display:inline-block;background:#2E1A1F;color:#FFFBF5;text-decoration:none;font-size:12px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;padding:14px 26px;border-radius:12px;">
          View Printable Gift Certificate
        </a>
      </div>
    </div>
    <p style="text-align:center;font-size:12px;color:#8A7279;margin-top:18px;">
      Questions? Reply to ${escapeHtml(replyTo)}.
    </p>
  </div>
</body>
</html>`.trim();

    const buyerText = [
      `Hi ${buyerFirst},`,
      '',
      `Thank you for gifting a 1-Hour Personal Color Analysis (${amountText}) for ${gift.recipientName}!`,
      gift.deliveryMethod === 'email_recipient' && gift.recipientEmail
        ? `A gift invitation email (with zero price shown) has also been sent to ${gift.recipientEmail}.`
        : `We have not emailed ${gift.recipientName} — share the code or link below whenever you're ready.`,
      '',
      `Gift Code: ${gift.code}`,
      `Redemption Link: ${redeemUrl}`,
      `Printable Gift Certificate: ${printableCardUrl}`,
      '',
      `Questions? Reply to ${replyTo}.`,
    ].join('\n');

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [gift.buyerEmail.trim()],
        reply_to: replyTo,
        subject: `Your Wakerobin Beauty Gift Certificate for ${gift.recipientName} (${gift.code})`,
        html: buyerHtml,
        text: buyerText,
      }),
    });

    if (res.ok) {
      buyerSent = true;
      console.log(JSON.stringify({ message: 'resend_gift_buyer_email_sent', giftId: gift.id }));
    } else {
      const errText = await res.text().catch(() => '');
      console.error(
        JSON.stringify({
          message: 'resend_gift_buyer_email_failed',
          giftId: gift.id,
          status: res.status,
          error: errText.slice(0, 240),
        }),
      );
    }
  }

  // 3. Chiara Studio Notification
  if ((opts.sendHost ?? true) && env.CHIARA_EMAIL?.trim()) {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [env.CHIARA_EMAIL.trim()],
        reply_to: gift.buyerEmail || replyTo,
        subject: `New Gift Session (${amountText}): ${gift.buyerName} → ${gift.recipientName}`,
        text: [
          `New Wakerobin Beauty Gift Certificate (${amountText})`,
          `Buyer: ${gift.buyerName} (${gift.buyerEmail})`,
          `Recipient: ${gift.recipientName}${gift.recipientEmail ? ` (${gift.recipientEmail})` : ''}`,
          `Delivery: ${gift.deliveryMethod === 'email_recipient' ? 'Emailed directly to recipient' : 'Buyer will print/forward'}`,
          `Gift Code: ${gift.code}`,
          gift.personalMessage ? `Message: "${gift.personalMessage}"` : '',
          '',
          `Manage gifts in Wakerobin Studio: ${env.ALLOWED_ORIGIN}/studio`,
        ]
          .filter(Boolean)
          .join('\n'),
      }),
    }).catch(() => undefined);
  }

  return { buyerSent, recipientSent };
}

/** Idempotently activate a paid Gift Certificate and dispatch buyer + recipient + Chiara emails. */
async function finalizePaidGift(
  env: RuntimeEnv,
  gift: GiftCertificateRecord,
  ctx: ExecutionContext,
  stripeDetails?: { paymentIntentId?: string; amountPaidCents?: number },
): Promise<GiftCertificateRecord> {
  if (gift.status !== 'pending_payment') return gift;

  const guardKey = `finalizing-gift:${gift.id}`;
  const alreadyFinalizing = await env.BOOKING_KV.get(guardKey);
  if (alreadyFinalizing) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    const fresh = await env.BOOKING_KV.get<GiftCertificateRecord>(`gift:${gift.id}`, 'json');
    return fresh ?? gift;
  }
  await env.BOOKING_KV.put(guardKey, '1', { expirationTtl: 120 });

  const nowIso = new Date().toISOString();
  const updated: GiftCertificateRecord = {
    ...gift,
    status: 'active',
    updatedAt: nowIso,
    stripePaymentIntentId: stripeDetails?.paymentIntentId ?? gift.stripePaymentIntentId,
    stripeAmountPaidCents:
      stripeDetails?.amountPaidCents !== undefined
        ? stripeDetails.amountPaidCents
        : gift.stripeAmountPaidCents,
  };
  await saveGiftCertificateRecord(env, updated);
  // Keep buyer's "View Printable Gift Certificate" email link valid indefinitely once paid
  if (updated.stripeSessionId) {
    await env.BOOKING_KV.put(`gift-stripe-session:${updated.stripeSessionId}`, updated.id);
  }

  ctx.waitUntil(
    sendGiftEmails(env, updated).then(async ({ buyerSent, recipientSent }) => {
      if (buyerSent !== updated.buyerEmailSent || recipientSent !== updated.recipientEmailSent) {
        await saveGiftCertificateRecord(env, {
          ...updated,
          buyerEmailSent: buyerSent || updated.buyerEmailSent,
          recipientEmailSent: recipientSent || updated.recipientEmailSent,
        });
      }
    }),
  );

  console.log(
    JSON.stringify({
      message: 'gift_certificate_activated',
      giftId: gift.id,
      code: gift.code,
      deliveryMethod: gift.deliveryMethod,
    }),
  );

  return updated;
}

async function handleCreateGiftCheckout(request: Request, env: RuntimeEnv): Promise<Response> {
  if (!env.STRIPE_SECRET_KEY) {
    return jsonResponse(
      { error: 'Stripe checkout is not yet configured on this server.' },
      request,
      env,
      503,
    );
  }

  const rl = await checkIpRateLimit(request, env, 'gift-checkout', 10, 3600);
  if (!rl.allowed) {
    return jsonResponse(
      { error: 'Too many gift checkout attempts. Please try again shortly or email hello@wakerobinbeauty.com.' },
      request,
      env,
      429,
    );
  }

  let body: {
    buyerName?: string;
    buyerEmail?: string;
    recipientName?: string;
    recipientEmail?: string;
    deliveryMethod?: GiftDeliveryMethod;
    personalMessage?: string;
    returnOrigin?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid request body.' }, request, env, 400);
  }

  const buyerName = String(body.buyerName ?? '').trim().slice(0, 120);
  const buyerEmail = String(body.buyerEmail ?? '').trim().slice(0, 180);
  const recipientName = String(body.recipientName ?? '').trim().slice(0, 120);
  const recipientEmail = String(body.recipientEmail ?? '').trim().slice(0, 180);
  const deliveryMethod: GiftDeliveryMethod =
    body.deliveryMethod === 'buyer_only' ? 'buyer_only' : 'email_recipient';
  const personalMessage = String(body.personalMessage ?? '').trim().slice(0, 600);

  const returnOrigin = resolveSafeReturnOrigin(
    String(body.returnOrigin ?? env.ALLOWED_ORIGIN),
    env,
  );

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!buyerName || !emailRe.test(buyerEmail)) {
    return jsonResponse(
      { error: 'Please enter your name and a valid email address for your receipt.' },
      request,
      env,
      400,
    );
  }
  if (!recipientName) {
    return jsonResponse({ error: 'Please enter the gift recipient’s name.' }, request, env, 400);
  }
  if (deliveryMethod === 'email_recipient' && !emailRe.test(recipientEmail)) {
    return jsonResponse(
      { error: 'Please enter a valid recipient email address (or switch to print/forward yourself).' },
      request,
      env,
      400,
    );
  }
  if (recipientEmail && !emailRe.test(recipientEmail)) {
    return jsonResponse({ error: 'Please enter a valid recipient email address.' }, request, env, 400);
  }

  const giftId = crypto.randomUUID();
  const code = generateGiftCode();
  const amountCents = Number(env.CONSULTATION_PRICE_CENTS) || 10000;

  const stripeParams = new URLSearchParams({
    mode: 'payment',
    allow_promotion_codes: 'true',
    customer_email: buyerEmail,
    success_url: `${returnOrigin}/?gift_purchase=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${returnOrigin}/?gift_purchase=cancelled#gift`,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(amountCents),
    'line_items[0][price_data][product_data][name]': 'Gift: Personal Color Analysis — Wakerobin Beauty',
    'line_items[0][price_data][product_data][description]': `Gift Certificate for ${recipientName} · 1-Hour Virtual Session + Personal Color Profile (Never Expires)`,
    'metadata[kind]': 'gift',
    'metadata[gift_id]': giftId,
    'metadata[gift_code]': code,
    'metadata[buyer_name]': buyerName,
    'metadata[recipient_name]': recipientName,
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
    const errBody = await stripeRes.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'stripe_gift_checkout_failed',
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
  const nowIso = new Date().toISOString();
  const gift: GiftCertificateRecord = {
    id: giftId,
    code,
    createdAt: nowIso,
    updatedAt: nowIso,
    status: 'pending_payment',
    amountCents,
    stripeSessionId: session.id,
    buyerName,
    buyerEmail,
    recipientName,
    recipientEmail: recipientEmail || undefined,
    deliveryMethod,
    personalMessage: personalMessage || undefined,
    buyerEmailSent: false,
    recipientEmailSent: false,
  };

  await saveGiftCertificateRecord(env, gift);
  await env.BOOKING_KV.put(`gift-stripe-session:${session.id}`, giftId, {
    expirationTtl: 86400 * 7,
  });

  console.log(
    JSON.stringify({
      message: 'gift_checkout_session_created',
      giftId,
      code,
      deliveryMethod,
    }),
  );

  return jsonResponse({ checkoutUrl: session.url, giftId }, request, env, 201);
}

async function handleVerifyGiftCheckout(
  request: Request,
  env: RuntimeEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('session_id')?.trim();
  if (!sessionId) {
    return jsonResponse({ error: 'Missing session_id' }, request, env, 400);
  }

  const giftId = await env.BOOKING_KV.get(`gift-stripe-session:${sessionId}`);
  if (!giftId) {
    return jsonResponse({ status: 'unknown' }, request, env, 404);
  }

  let gift = await env.BOOKING_KV.get<GiftCertificateRecord>(`gift:${giftId}`, 'json');
  if (!gift) {
    return jsonResponse({ status: 'unknown' }, request, env, 404);
  }

  if (gift.status === 'pending_payment' && env.STRIPE_SECRET_KEY) {
    const stripeRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
      },
    );
    if (stripeRes.ok) {
      const session = (await stripeRes.json()) as {
        payment_status?: string;
        payment_intent?: string | null;
        amount_total?: number | null;
      };
      if (
        session.payment_status === 'paid' ||
        session.payment_status === 'no_payment_required'
      ) {
        gift = await finalizePaidGift(env, gift, ctx, {
          paymentIntentId:
            typeof session.payment_intent === 'string' ? session.payment_intent : undefined,
          amountPaidCents:
            typeof session.amount_total === 'number' ? session.amount_total : undefined,
        });
      }
    }
  }

  return jsonResponse(
    {
      status: gift.status,
      code: gift.status === 'active' || gift.status === 'redeemed' ? gift.code : undefined,
      buyerName: gift.buyerName,
      recipientName: gift.recipientName,
      recipientEmail: gift.recipientEmail,
      deliveryMethod: gift.deliveryMethod,
      personalMessage: gift.personalMessage,
      recipientEmailSent: Boolean(gift.recipientEmailSent),
      redeemUrl:
        gift.status === 'active' || gift.status === 'redeemed'
          ? `${env.ALLOWED_ORIGIN}/?gift=${encodeURIComponent(gift.code)}#book`
          : undefined,
    },
    request,
    env,
  );
}

async function handleValidateGiftCode(request: Request, env: RuntimeEnv): Promise<Response> {
  const rl = await checkIpRateLimit(request, env, 'gift-validate', 25, 900);
  if (!rl.allowed) {
    return jsonResponse(
      {
        valid: false,
        error: 'Too many gift code lookups. Please wait a few minutes and try again.',
      },
      request,
      env,
      429,
    );
  }

  const url = new URL(request.url);
  const rawCode = url.searchParams.get('code')?.trim() ?? '';
  if (!rawCode) {
    return jsonResponse({ valid: false, error: 'Please enter a gift code.' }, request, env, 400);
  }

  const gift = await findGiftByCode(env, rawCode);
  if (!gift || gift.status === 'pending_payment' || gift.status === 'cancelled' || gift.status === 'refunded') {
    return jsonResponse(
      {
        valid: false,
        error:
          'We could not find an active gift certificate with that code. Double-check the characters or email hello@wakerobinbeauty.com.',
      },
      request,
      env,
      404,
    );
  }

  if (gift.status === 'redeemed') {
    return jsonResponse(
      {
        valid: false,
        status: 'redeemed',
        error:
          'This gift certificate has already been redeemed. Need to reschedule your session? Email hello@wakerobinbeauty.com.',
      },
      request,
      env,
      409,
    );
  }

  return jsonResponse(
    {
      valid: true,
      code: gift.code,
      buyerName: gift.buyerName,
      recipientName: gift.recipientName,
      recipientEmail: gift.recipientEmail,
      personalMessage: gift.personalMessage,
    },
    request,
    env,
  );
}

async function handleRedeemGiftBooking(
  request: Request,
  env: RuntimeEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  const rl = await checkIpRateLimit(request, env, 'gift-redeem', 6, 3600);
  if (!rl.allowed) {
    return jsonResponse(
      { error: 'Too many gift redemption attempts. Please try again shortly or email hello@wakerobinbeauty.com.' },
      request,
      env,
      429,
    );
  }

  const formData = await request.formData();
  const rawGiftCode = String(formData.get('giftCode') ?? '').trim().slice(0, 40);
  const name = String(formData.get('name') ?? '').trim().slice(0, 120);
  const email = String(formData.get('email') ?? '').trim().slice(0, 180);
  const phone = String(formData.get('phone') ?? '').trim().slice(0, 40);
  const date = String(formData.get('date') ?? '').trim();
  const time = String(formData.get('time') ?? '').trim();
  const naturalHairStatus = String(formData.get('naturalHairStatus') ?? '').trim().slice(0, 40);
  const naturalHairDetail = String(formData.get('naturalHairDetail') ?? '').trim().slice(0, 200);
  const notes = String(formData.get('notes') ?? '').trim().slice(0, 2000);

  if (!rawGiftCode) {
    return jsonResponse({ error: 'Missing gift certificate code.' }, request, env, 400);
  }
  if (
    !name ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !phone ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^\d{2}:\d{2}$/.test(time)
  ) {
    return jsonResponse(
      { error: 'Please complete your name, valid email, phone, date, and time slot.' },
      request,
      env,
      400,
    );
  }

  const slotValidation = await validateBookableSlot(env, date, time);
  if (!slotValidation.ok) {
    return jsonResponse({ error: slotValidation.error }, request, env, 400);
  }
  const timezone = slotValidation.timezone;

  const gift = await findGiftByCode(env, rawGiftCode);
  if (!gift || gift.status !== 'active') {
    const msg =
      gift?.status === 'redeemed'
        ? 'This gift certificate has already been redeemed.'
        : 'This gift certificate code is invalid or no longer active.';
    return jsonResponse({ error: msg }, request, env, gift?.status === 'redeemed' ? 409 : 404);
  }

  // Concurrency guard to prevent double redemption
  const redeemGuardKey = `redeeming-gift:${gift.code}`;
  if (await env.BOOKING_KV.get(redeemGuardKey)) {
    return jsonResponse(
      { error: 'This gift certificate is currently being redeemed. Please wait a moment.' },
      request,
      env,
      409,
    );
  }
  await env.BOOKING_KV.put(redeemGuardKey, '1', { expirationTtl: 120 });

  const uploadedHeadshots: StoredHeadshotMeta[] = [];
  const lockKey = slotLockKey(date, time);
  let slotLocked = false;
  let giftMarkedRedeemed = false;

  try {
    const existingLock = await env.BOOKING_KV.get(lockKey);
    if (existingLock) {
      await env.BOOKING_KV.delete(redeemGuardKey);
      return jsonResponse(
        { error: 'That time slot was just reserved. Please pick another open time on the calendar.' },
        request,
        env,
        409,
      );
    }

    const files: File[] = [];
    for (const field of ['headshot_1', 'headshot_2', 'headshot_3']) {
      const entry = formData.get(field);
      if (!(entry instanceof File) || entry.size === 0) {
        await env.BOOKING_KV.delete(redeemGuardKey);
        return jsonResponse(
          { error: 'All 3 headshot photos are required to complete your booking.' },
          request,
          env,
          400,
        );
      }
      if (!isSupportedImageFile(entry)) {
        await env.BOOKING_KV.delete(redeemGuardKey);
        return jsonResponse(
          { error: `"${entry.name}" is not a supported image file (JPG, PNG, WebP, or HEIC).` },
          request,
          env,
          400,
        );
      }
      if (entry.size > MAX_PHOTO_BYTES) {
        await env.BOOKING_KV.delete(redeemGuardKey);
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
    await env.BOOKING_KV.put(lockKey, bookingId);
    slotLocked = true;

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
          originalFilename: file.name.slice(0, 120),
        },
      });

      uploadedHeadshots.push({
        key,
        filename: file.name.slice(0, 120),
        contentType,
      });
    }

    const nowIso = new Date().toISOString();
    const updatedGift: GiftCertificateRecord = {
      ...gift,
      status: 'redeemed',
      updatedAt: nowIso,
      redeemedAt: nowIso,
      redeemedBookingId: bookingId,
      redeemedByName: name,
      redeemedByEmail: email,
    };
    await saveGiftCertificateRecord(env, updatedGift);
    giftMarkedRedeemed = true;

    const draftBooking: BookingRecord = {
      id: bookingId,
      createdAt: nowIso,
      date,
      time,
      timezone,
      clientName: name,
      clientEmail: email,
      clientPhone: phone,
      naturalHairStatus: naturalHairStatus || undefined,
      naturalHairDetail: naturalHairDetail || undefined,
      notes,
      amountCents: 0,
      status: 'pending_payment',
      giftCode: gift.code,
      giftedByName: gift.buyerName,
      smsSent: false,
      emailSent: false,
      headshots: uploadedHeadshots,
    };

    const finalized = await finalizePaidBooking(env, draftBooking, ctx, { amountPaidCents: 0 });
    await env.BOOKING_KV.delete(redeemGuardKey);

    console.log(
      JSON.stringify({
        message: 'gift_redeemed_for_booking',
        giftId: gift.id,
        code: gift.code,
        bookingId: finalized.id,
      }),
    );

    return jsonResponse(
      {
        ok: true,
        booking: {
          id: finalized.id,
          date: finalized.date,
          time: finalized.time,
          timezone: finalized.timezone,
          clientName: finalized.clientName,
          videoRoomUrl: finalized.videoRoomUrl,
          giftCode: finalized.giftCode,
          giftedByName: finalized.giftedByName,
        },
      },
      request,
      env,
      201,
    );
  } catch (err) {
    await env.BOOKING_KV.delete(redeemGuardKey).catch(() => undefined);
    if (giftMarkedRedeemed) {
      await saveGiftCertificateRecord(env, gift).catch(() => undefined);
    }
    if (slotLocked) {
      await env.BOOKING_KV.delete(lockKey).catch(() => undefined);
    }
    await Promise.all(
      uploadedHeadshots.map((h) => env.HEADSHOTS_BUCKET.delete(h.key).catch(() => undefined)),
    );
    throw err;
  }
}

async function handleAdminCreateComplimentaryGift(
  request: Request,
  env: RuntimeEnv,
): Promise<Response> {
  let body: {
    buyerName?: string;
    buyerEmail?: string;
    recipientName?: string;
    recipientEmail?: string;
    deliveryMethod?: GiftDeliveryMethod;
    personalMessage?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, request, env, 400);
  }

  const buyerName = String(body.buyerName ?? 'Chiara Hamilton (Wakerobin Beauty)').trim().slice(0, 120);
  const buyerEmail = String(body.buyerEmail ?? '').trim().slice(0, 180);
  const recipientName = String(body.recipientName ?? '').trim().slice(0, 120);
  const recipientEmail = String(body.recipientEmail ?? '').trim().slice(0, 180);
  const deliveryMethod: GiftDeliveryMethod =
    body.deliveryMethod === 'email_recipient' && recipientEmail ? 'email_recipient' : 'buyer_only';
  const personalMessage = String(body.personalMessage ?? '').trim().slice(0, 600);

  if (!recipientName) {
    return jsonResponse({ error: 'Please enter the recipient’s name.' }, request, env, 400);
  }
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (recipientEmail && !emailRe.test(recipientEmail)) {
    return jsonResponse({ error: 'Please enter a valid recipient email address.' }, request, env, 400);
  }

  const nowIso = new Date().toISOString();
  const gift: GiftCertificateRecord = {
    id: crypto.randomUUID(),
    code: generateGiftCode(),
    createdAt: nowIso,
    updatedAt: nowIso,
    status: 'active',
    amountCents: 0,
    stripeAmountPaidCents: 0,
    isComplimentary: true,
    buyerName,
    buyerEmail,
    recipientName,
    recipientEmail: recipientEmail || undefined,
    deliveryMethod,
    personalMessage: personalMessage || undefined,
    buyerEmailSent: false,
    recipientEmailSent: false,
  };

  if (deliveryMethod === 'email_recipient' && recipientEmail) {
    const { recipientSent } = await sendGiftEmails(env, gift, {
      sendBuyer: false,
      sendRecipient: true,
      sendHost: false,
    });
    gift.recipientEmailSent = recipientSent;
  }

  await saveGiftCertificateRecord(env, gift);
  console.log(
    JSON.stringify({
      message: 'complimentary_gift_created',
      giftId: gift.id,
      code: gift.code,
      recipientEmailSent: gift.recipientEmailSent,
    }),
  );

  return jsonResponse({ ok: true, gift }, request, env, 201);
}

async function handleAdminResendGiftEmail(
  request: Request,
  env: RuntimeEnv,
  giftId: string,
): Promise<Response> {
  const gift = await env.BOOKING_KV.get<GiftCertificateRecord>(`gift:${giftId}`, 'json');
  if (!gift) {
    return jsonResponse({ error: 'Gift certificate not found.' }, request, env, 404);
  }
  if (gift.status !== 'active') {
    return jsonResponse({ error: 'Only active gift certificates can be emailed.' }, request, env, 400);
  }

  let target: 'recipient' | 'buyer' = gift.recipientEmail ? 'recipient' : 'buyer';
  if (request.headers.get('Content-Type')?.includes('application/json')) {
    try {
      const body = (await request.json()) as { target?: 'recipient' | 'buyer' };
      if (body.target === 'buyer' || body.target === 'recipient') target = body.target;
    } catch {
      // Optional body
    }
  }

  if (target === 'recipient' && !gift.recipientEmail) {
    return jsonResponse({ error: 'No recipient email address is saved on this gift.' }, request, env, 400);
  }
  if (target === 'buyer' && !gift.buyerEmail) {
    return jsonResponse({ error: 'No buyer email address is saved on this gift.' }, request, env, 400);
  }

  const { buyerSent, recipientSent } = await sendGiftEmails(env, gift, {
    sendBuyer: target === 'buyer',
    sendRecipient: target === 'recipient',
    sendHost: false,
  });

  const updated: GiftCertificateRecord = {
    ...gift,
    updatedAt: new Date().toISOString(),
    buyerEmailSent: buyerSent || gift.buyerEmailSent,
    recipientEmailSent: recipientSent || gift.recipientEmailSent,
  };
  await saveGiftCertificateRecord(env, updated);

  return jsonResponse(
    { ok: true, gift: updated, sent: target === 'recipient' ? recipientSent : buyerSent },
    request,
    env,
  );
}

async function handleAdminRefundGift(
  request: Request,
  env: RuntimeEnv,
  giftId: string,
): Promise<Response> {
  const gift = await env.BOOKING_KV.get<GiftCertificateRecord>(`gift:${giftId}`, 'json');
  if (!gift) {
    return jsonResponse({ error: 'Gift certificate not found.' }, request, env, 404);
  }
  if (gift.status === 'redeemed') {
    return jsonResponse(
      { error: 'This gift has already been redeemed for a booked session.' },
      request,
      env,
      400,
    );
  }
  if (gift.status === 'refunded' || gift.status === 'cancelled') {
    return jsonResponse({ ok: true, gift, refunded: false }, request, env);
  }

  let wantsStripeRefund = !gift.isComplimentary && Boolean(gift.stripePaymentIntentId || gift.stripeSessionId);
  if (request.headers.get('Content-Type')?.includes('application/json')) {
    try {
      const body = (await request.json()) as { refundStripe?: boolean };
      if (typeof body.refundStripe === 'boolean') wantsStripeRefund = body.refundStripe;
    } catch {
      // Optional body
    }
  }

  let refundId: string | undefined;
  let refunded = false;

  if (wantsStripeRefund && env.STRIPE_SECRET_KEY) {
    let paymentIntentId = gift.stripePaymentIntentId;
    let amountPaidCents = gift.stripeAmountPaidCents;

    if ((!paymentIntentId || amountPaidCents === undefined) && gift.stripeSessionId) {
      const sessionRes = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(gift.stripeSessionId)}`,
        { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } },
      );
      if (!sessionRes.ok) {
        const errText = await sessionRes.text().catch(() => '');
        return jsonResponse(
          {
            error: `Could not verify Stripe session before refund (HTTP ${sessionRes.status}). Gift was kept active: ${errText.slice(0, 140)}`,
          },
          request,
          env,
          502,
        );
      }
      const session = (await sessionRes.json()) as {
        payment_intent?: string | { id?: string } | null;
        amount_total?: number | null;
      };
      paymentIntentId =
        typeof session.payment_intent === 'string'
          ? session.payment_intent
          : session.payment_intent?.id;
      if (typeof session.amount_total === 'number') amountPaidCents = session.amount_total;
    }

    if (paymentIntentId && amountPaidCents !== 0) {
      const params = new URLSearchParams({
        payment_intent: paymentIntentId,
        reason: 'requested_by_customer',
        'metadata[gift_id]': gift.id,
        'metadata[gift_code]': gift.code,
      });
      const refundRes = await fetch('https://api.stripe.com/v1/refunds', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Idempotency-Key': `wakerobin-gift-refund-${gift.id}`,
        },
        body: params.toString(),
      });
      const rawText = await refundRes.text().catch(() => '');
      let parsed: { id?: string; error?: { code?: string; message?: string } } = {};
      try {
        parsed = JSON.parse(rawText);
      } catch {
        // Non-JSON
      }
      if (!refundRes.ok && parsed.error?.code !== 'charge_already_refunded') {
        return jsonResponse(
          { error: parsed.error?.message || `Stripe refund failed (HTTP ${refundRes.status}).` },
          request,
          env,
          502,
        );
      }
      refundId = parsed.id;
      refunded = true;
    }
  }

  const nowIso = new Date().toISOString();
  const updated: GiftCertificateRecord = {
    ...gift,
    status: refunded ? 'refunded' : 'cancelled',
    updatedAt: nowIso,
    refundedAt: refunded ? nowIso : undefined,
    refundId,
  };
  await saveGiftCertificateRecord(env, updated);

  // Send buyer a refund receipt email when a paid gift certificate is refunded via Stripe
  if (refunded && env.RESEND_API_KEY && gift.buyerEmail?.trim()) {
    const fromAddress = env.EMAIL_FROM?.trim() || env.DEFAULT_EMAIL_FROM;
    const replyTo = env.REPLY_TO_EMAIL || 'hello@wakerobinbeauty.com';
    const refundCents = gift.stripeAmountPaidCents ?? gift.amountCents;
    const refundText = `$${(refundCents / 100).toFixed(2).replace(/\.00$/, '')}`;
    const buyerFirst = gift.buyerName.trim().split(/\s+/)[0] || gift.buyerName;
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [gift.buyerEmail.trim()],
        reply_to: replyTo,
        subject: `Gift Certificate Refunded (${refundText}) — ${gift.code}`,
        text: [
          `Hi ${buyerFirst},`,
          '',
          `Your Wakerobin Beauty gift certificate (${gift.code} for ${gift.recipientName}) has been cancelled and a full refund of ${refundText} has been issued to your original payment method${refundId ? ` (Ref: ${refundId})` : ''}.`,
          '',
          'Depending on your card issuer, refunds typically appear within 5–10 business days.',
          `Questions? Reply to ${replyTo}.`,
        ].join('\n'),
      }),
    }).catch(() => undefined);
  }

  console.log(
    JSON.stringify({
      message: refunded ? 'gift_refunded_and_voided' : 'gift_voided',
      giftId: gift.id,
      code: gift.code,
      refundId,
    }),
  );

  return jsonResponse({ ok: true, gift: updated, refunded, refundId }, request, env);
}

async function handleAdminDeleteGift(
  request: Request,
  env: RuntimeEnv,
  giftId: string,
): Promise<Response> {
  const gift = await env.BOOKING_KV.get<GiftCertificateRecord>(`gift:${giftId}`, 'json');
  if (!gift) {
    return jsonResponse({ error: 'Gift certificate not found.' }, request, env, 404);
  }
  await env.BOOKING_KV.delete(`gift:${giftId}`);
  await env.BOOKING_KV.delete(`gift-code:${normalizeGiftCode(gift.code)}`);
  if (gift.stripeSessionId) {
    await env.BOOKING_KV.delete(`gift-stripe-session:${gift.stripeSessionId}`);
  }
  const existingIds = (await env.BOOKING_KV.get<string[]>(GIFTS_INDEX_KEY, 'json')) ?? [];
  await env.BOOKING_KV.put(
    GIFTS_INDEX_KEY,
    JSON.stringify(existingIds.filter((id) => id !== giftId)),
  );
  console.log(JSON.stringify({ message: 'gift_deleted', giftId, code: gift.code }));
  return jsonResponse({ ok: true, id: giftId }, request, env);
}

// ============================================================================
// PAYMENTS DASHBOARD & REFUND MANAGEMENT (Stripe + KV Reconciliation)
// ============================================================================

interface StripeBalanceAmount {
  amount: number;
  currency: string;
}

interface StripeBalanceResponse {
  livemode?: boolean;
  available?: StripeBalanceAmount[];
  pending?: StripeBalanceAmount[];
}

interface StripeBalanceTransactionObj {
  id: string;
  amount: number;
  fee: number;
  net: number;
  status?: 'available' | 'pending';
  available_on?: number;
}

interface StripePaymentMethodDetails {
  type?: string;
  card?: {
    brand?: string;
    last4?: string;
    wallet?: { type?: string } | null;
  } | null;
}

interface StripeChargeObj {
  id: string;
  created: number;
  amount: number;
  amount_refunded: number;
  currency: string;
  paid: boolean;
  refunded: boolean;
  status: 'succeeded' | 'pending' | 'failed';
  disputed?: boolean;
  livemode: boolean;
  payment_intent?: string | { id?: string } | null;
  description?: string | null;
  receipt_url?: string | null;
  receipt_email?: string | null;
  failure_message?: string | null;
  billing_details?: {
    name?: string | null;
    email?: string | null;
  } | null;
  payment_method_details?: StripePaymentMethodDetails | null;
  balance_transaction?: string | StripeBalanceTransactionObj | null;
  metadata?: Record<string, string>;
}

interface StripeCheckoutSessionListObj {
  id: string;
  created: number;
  payment_intent?: string | { id?: string } | null;
  payment_status?: string;
  amount_subtotal?: number | null;
  amount_total?: number | null;
  total_details?: {
    amount_discount?: number;
  } | null;
  customer_details?: {
    name?: string | null;
    email?: string | null;
  } | null;
  metadata?: Record<string, string> | null;
}

interface StripePayoutObj {
  id: string;
  amount: number;
  currency: string;
  arrival_date: number;
  created: number;
  status: 'paid' | 'pending' | 'in_transit' | 'canceled' | 'failed';
  method?: string;
  description?: string | null;
  failure_message?: string | null;
  livemode: boolean;
}

type PaymentCategory = 'consultation' | 'gift' | 'other';
type PaymentStatus =
  | 'succeeded'
  | 'refunded'
  | 'partially_refunded'
  | 'pending'
  | 'failed'
  | 'disputed';

interface AdminPaymentTransaction {
  id: string;
  paymentIntentId?: string;
  createdAt: string;
  status: PaymentStatus;
  category: PaymentCategory;
  livemode: boolean;
  currency: string;
  amountCents: number;
  refundedCents: number;
  refundableCents: number;
  feeCents: number;
  netCents: number;
  discountCents: number;
  customerName: string;
  customerEmail: string;
  description: string;
  paymentMethodLabel: string;
  receiptUrl?: string;
  stripeDashboardUrl: string;
  failureMessage?: string;
  balanceStatus?: 'available' | 'pending';
  availableOn?: string;
  bookingId?: string;
  bookingActive?: boolean;
  sessionDate?: string;
  sessionTime?: string;
  giftId?: string;
  giftCode?: string;
  giftStatus?: GiftStatus;
  recipientName?: string;
}

interface AdminStripePayout {
  id: string;
  amountCents: number;
  currency: string;
  arrivalDate: string;
  createdAt: string;
  status: StripePayoutObj['status'];
  method: string;
  description?: string;
  failureMessage?: string;
}

function extractStripeId(val?: string | { id?: string } | null): string | undefined {
  if (!val) return undefined;
  if (typeof val === 'string') return val;
  return val.id;
}

function formatStripePaymentMethod(pmd?: StripePaymentMethodDetails | null): string {
  if (!pmd) return 'Card';
  if (pmd.type === 'card' && pmd.card) {
    const brandMap: Record<string, string> = {
      visa: 'Visa',
      mastercard: 'Mastercard',
      amex: 'Amex',
      discover: 'Discover',
      diners: 'Diners',
      jcb: 'JCB',
      unionpay: 'UnionPay',
    };
    const rawBrand = (pmd.card.brand || 'card').toLowerCase();
    const brand = brandMap[rawBrand] || rawBrand.charAt(0).toUpperCase() + rawBrand.slice(1);
    const cardLabel = pmd.card.last4 ? `${brand} •••• ${pmd.card.last4}` : brand;
    const wallet = pmd.card.wallet?.type;
    if (wallet === 'apple_pay') return `Apple Pay · ${cardLabel}`;
    if (wallet === 'google_pay') return `Google Pay · ${cardLabel}`;
    if (wallet === 'link') return `Link · ${cardLabel}`;
    return cardLabel;
  }
  if (pmd.type === 'link') return 'Stripe Link';
  if (pmd.type === 'cashapp') return 'Cash App Pay';
  if (pmd.type === 'klarna') return 'Klarna';
  if (pmd.type === 'afterpay_clearpay') return 'Afterpay';
  if (pmd.type === 'us_bank_account') return 'US Bank (ACH)';
  return pmd.type ? pmd.type.replace(/_/g, ' ') : 'Card';
}

async function fetchStripeJson<T>(
  stripeKey: string,
  pathWithQuery: string,
): Promise<T> {
  const res = await fetch(`https://api.stripe.com/v1/${pathWithQuery}`, {
    headers: { Authorization: `Bearer ${stripeKey}` },
  });
  const text = await res.text().catch(() => '');
  if (!res.ok) {
    let message = `Stripe API error (HTTP ${res.status})`;
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string } };
      if (parsed.error?.message) message = parsed.error.message;
    } catch {
      // Ignore parse error
    }
    throw new Error(message);
  }
  return JSON.parse(text) as T;
}

async function fetchStripePaginatedList<T extends { id: string }>(
  stripeKey: string,
  basePathWithQuery: string,
  maxPages = 3,
): Promise<T[]> {
  const all: T[] = [];
  let startingAfter: string | undefined;
  const separator = basePathWithQuery.includes('?') ? '&' : '?';

  for (let page = 0; page < maxPages; page++) {
    const query = startingAfter
      ? `${basePathWithQuery}${separator}starting_after=${encodeURIComponent(startingAfter)}`
      : basePathWithQuery;
    const resp = await fetchStripeJson<{ data?: T[]; has_more?: boolean }>(stripeKey, query);
    const items = Array.isArray(resp.data) ? resp.data : [];
    all.push(...items);
    if (!resp.has_more || items.length === 0) break;
    startingAfter = items[items.length - 1].id;
  }

  return all;
}

function sumUsdBalance(entries?: StripeBalanceAmount[]): number {
  if (!Array.isArray(entries)) return 0;
  return entries
    .filter((entry) => entry.currency?.toLowerCase() === 'usd')
    .reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0);
}

async function handleAdminGetPayments(
  request: Request,
  env: RuntimeEnv,
): Promise<Response> {
  const [bookings, gifts] = await Promise.all([
    listBookings(env),
    listGiftCertificates(env),
  ]);

  const unredeemedPaidGifts = gifts.filter(
    (g) => g.status === 'active' && !g.isComplimentary && (g.stripeAmountPaidCents ?? g.amountCents) > 0,
  );
  const studioCounts = {
    activeBookingsCount: bookings.length,
    unredeemedGiftsCount: unredeemedPaidGifts.length,
    unredeemedGiftsValueCents: unredeemedPaidGifts.reduce(
      (sum, g) => sum + (g.stripeAmountPaidCents ?? g.amountCents),
      0,
    ),
    redeemedGiftsCount: gifts.filter((g) => g.status === 'redeemed').length,
    complimentaryGiftsCount: gifts.filter((g) => Boolean(g.isComplimentary) && g.status !== 'cancelled').length,
    promoFreeBookingsCount: bookings.filter(
      (b) => !b.giftCode && b.stripeAmountPaidCents === 0,
    ).length,
  };

  if (!env.STRIPE_SECRET_KEY) {
    return jsonResponse(
      {
        stripeConfigured: false,
        livemode: false,
        stripeDashboardBaseUrl: 'https://dashboard.stripe.com/test',
        syncedAt: new Date().toISOString(),
        balance: { availableCents: 0, pendingCents: 0, currency: 'usd' },
        payouts: [],
        transactions: [],
        studioCounts,
      },
      request,
      env,
    );
  }

  const stripeKey = env.STRIPE_SECRET_KEY;
  let balanceResp: StripeBalanceResponse | null = null;
  let charges: StripeChargeObj[] = [];
  let sessions: StripeCheckoutSessionListObj[] = [];
  let payoutsRaw: StripePayoutObj[] = [];
  let stripeError: string | undefined;

  try {
    const [bal, chList, sessList, payList] = await Promise.all([
      fetchStripeJson<StripeBalanceResponse>(stripeKey, 'balance'),
      fetchStripePaginatedList<StripeChargeObj>(
        stripeKey,
        'charges?limit=100&expand[]=data.balance_transaction',
        3,
      ),
      fetchStripePaginatedList<StripeCheckoutSessionListObj>(
        stripeKey,
        'checkout/sessions?limit=100',
        3,
      ).catch(() => [] as StripeCheckoutSessionListObj[]),
      fetchStripePaginatedList<StripePayoutObj>(stripeKey, 'payouts?limit=25', 1).catch(
        () => [] as StripePayoutObj[],
      ),
    ]);
    balanceResp = bal;
    charges = chList;
    sessions = sessList;
    payoutsRaw = payList;
  } catch (err) {
    stripeError = err instanceof Error ? err.message : 'Unable to reach Stripe right now.';
    console.error(
      JSON.stringify({
        message: 'admin_payments_stripe_fetch_error',
        error: stripeError,
      }),
    );
  }

  const livemode =
    balanceResp?.livemode ??
    charges[0]?.livemode ??
    !stripeKey.startsWith('sk_test_');
  const stripeDashboardBaseUrl = livemode
    ? 'https://dashboard.stripe.com'
    : 'https://dashboard.stripe.com/test';

  // Build fast cross-reference maps between Stripe records and KV studio records
  const bookingByPi = new Map<string, BookingRecord>();
  const bookingBySession = new Map<string, BookingRecord>();
  const bookingById = new Map<string, BookingRecord>();
  for (const b of bookings) {
    bookingById.set(b.id, b);
    if (b.stripePaymentIntentId) bookingByPi.set(b.stripePaymentIntentId, b);
    if (b.stripeSessionId) bookingBySession.set(b.stripeSessionId, b);
  }

  const giftByPi = new Map<string, GiftCertificateRecord>();
  const giftBySession = new Map<string, GiftCertificateRecord>();
  const giftById = new Map<string, GiftCertificateRecord>();
  for (const g of gifts) {
    giftById.set(g.id, g);
    if (g.stripePaymentIntentId) giftByPi.set(g.stripePaymentIntentId, g);
    if (g.stripeSessionId) giftBySession.set(g.stripeSessionId, g);
  }

  const sessionByPi = new Map<string, StripeCheckoutSessionListObj>();
  for (const s of sessions) {
    const pi = extractStripeId(s.payment_intent);
    if (pi && !sessionByPi.has(pi)) {
      sessionByPi.set(pi, s);
    }
  }

  const transactions: AdminPaymentTransaction[] = charges.map((ch) => {
    const pi = extractStripeId(ch.payment_intent);
    const session = pi ? sessionByPi.get(pi) : undefined;
    const meta = {
      ...(session?.metadata ?? {}),
      ...(ch.metadata ?? {}),
    };

    const matchedGift =
      (pi ? giftByPi.get(pi) : undefined) ??
      (session ? giftBySession.get(session.id) : undefined) ??
      (meta.gift_id ? giftById.get(meta.gift_id) : undefined);

    const matchedBooking =
      (pi ? bookingByPi.get(pi) : undefined) ??
      (session ? bookingBySession.get(session.id) : undefined) ??
      (meta.booking_id ? bookingById.get(meta.booking_id) : undefined);

    const descLower = (ch.description || '').toLowerCase();
    let category: PaymentCategory = 'other';
    if (
      matchedGift ||
      meta.kind === 'gift' ||
      Boolean(meta.gift_id) ||
      Boolean(meta.gift_code) ||
      descLower.includes('gift')
    ) {
      category = 'gift';
    } else if (
      matchedBooking ||
      Boolean(meta.booking_id) ||
      descLower.includes('color analysis') ||
      descLower.includes('wakerobin')
    ) {
      category = 'consultation';
    }

    const bt =
      ch.balance_transaction && typeof ch.balance_transaction === 'object'
        ? ch.balance_transaction
        : null;

    const amountCents = Number(ch.amount) || 0;
    const refundedCents = Number(ch.amount_refunded) || 0;
    const isSucceeded = ch.status === 'succeeded' && ch.paid;
    const feeCents = isSucceeded && bt ? Number(bt.fee) || 0 : 0;
    const netCents = isSucceeded ? amountCents - refundedCents - feeCents : 0;
    const discountCents = Number(session?.total_details?.amount_discount) || 0;

    let status: PaymentStatus;
    if (ch.disputed) {
      status = 'disputed';
    } else if (ch.status === 'failed') {
      status = 'failed';
    } else if (ch.status === 'pending') {
      status = 'pending';
    } else if (ch.refunded || (refundedCents >= amountCents && amountCents > 0)) {
      status = 'refunded';
    } else if (refundedCents > 0) {
      status = 'partially_refunded';
    } else {
      status = 'succeeded';
    }

    const refundableCents =
      status === 'succeeded' || status === 'partially_refunded'
        ? Math.max(0, amountCents - refundedCents)
        : 0;

    const customerName =
      category === 'gift'
        ? matchedGift?.buyerName ||
          meta.buyer_name ||
          ch.billing_details?.name ||
          session?.customer_details?.name ||
          'Gift Buyer'
        : matchedBooking?.clientName ||
          meta.client_name ||
          ch.billing_details?.name ||
          session?.customer_details?.name ||
          'Client';

    const customerEmail =
      category === 'gift'
        ? matchedGift?.buyerEmail ||
          ch.billing_details?.email ||
          ch.receipt_email ||
          session?.customer_details?.email ||
          ''
        : matchedBooking?.clientEmail ||
          ch.billing_details?.email ||
          ch.receipt_email ||
          session?.customer_details?.email ||
          '';

    const recipientName = matchedGift?.recipientName || meta.recipient_name || undefined;
    const giftCode = matchedGift?.code || meta.gift_code || undefined;
    const sessionDate = matchedBooking?.date || meta.date || undefined;
    const sessionTime = matchedBooking?.time || meta.time || undefined;

    const fallbackDescription =
      category === 'gift'
        ? recipientName
          ? `Gift Certificate for ${recipientName}`
          : 'Gift Certificate'
        : category === 'consultation'
          ? '1-Hour Virtual Color Analysis'
          : 'Stripe Payment';

    const stripeDashboardUrl = pi
      ? `${stripeDashboardBaseUrl}/payments/${encodeURIComponent(pi)}`
      : `${stripeDashboardBaseUrl}/payments/${encodeURIComponent(ch.id)}`;

    return {
      id: ch.id,
      paymentIntentId: pi,
      createdAt: new Date(ch.created * 1000).toISOString(),
      status,
      category,
      livemode: ch.livemode,
      currency: (ch.currency || 'usd').toLowerCase(),
      amountCents,
      refundedCents,
      refundableCents,
      feeCents,
      netCents,
      discountCents,
      customerName,
      customerEmail,
      description: ch.description?.trim() || fallbackDescription,
      paymentMethodLabel: formatStripePaymentMethod(ch.payment_method_details),
      receiptUrl: ch.receipt_url || undefined,
      stripeDashboardUrl,
      failureMessage: ch.failure_message || undefined,
      balanceStatus: bt?.status,
      availableOn:
        bt?.available_on && bt.status === 'pending'
          ? new Date(bt.available_on * 1000).toISOString()
          : undefined,
      bookingId: matchedBooking?.id || meta.booking_id || undefined,
      bookingActive: Boolean(matchedBooking),
      sessionDate,
      sessionTime,
      giftId: matchedGift?.id || meta.gift_id || undefined,
      giftCode,
      giftStatus: matchedGift?.status,
      recipientName,
    };
  });

  const payouts: AdminStripePayout[] = payoutsRaw.map((p) => ({
    id: p.id,
    amountCents: Number(p.amount) || 0,
    currency: (p.currency || 'usd').toLowerCase(),
    arrivalDate: new Date(p.arrival_date * 1000).toISOString(),
    createdAt: new Date(p.created * 1000).toISOString(),
    status: p.status,
    method: p.method || 'standard',
    description: p.description || undefined,
    failureMessage: p.failure_message || undefined,
  }));

  console.log(
    JSON.stringify({
      message: 'admin_payments_fetched',
      livemode,
      transactionCount: transactions.length,
      payoutCount: payouts.length,
      hasStripeError: Boolean(stripeError),
    }),
  );

  return jsonResponse(
    {
      stripeConfigured: true,
      stripeError,
      livemode,
      stripeDashboardBaseUrl,
      syncedAt: new Date().toISOString(),
      balance: {
        availableCents: sumUsdBalance(balanceResp?.available),
        pendingCents: sumUsdBalance(balanceResp?.pending),
        currency: 'usd',
      },
      payouts,
      transactions,
      studioCounts,
    },
    request,
    env,
  );
}

async function handleAdminRefundPayment(
  request: Request,
  env: RuntimeEnv,
): Promise<Response> {
  if (!env.STRIPE_SECRET_KEY) {
    return jsonResponse(
      { error: 'Stripe secret key is not configured on the booking server.' },
      request,
      env,
      500,
    );
  }

  let body: {
    paymentIntentId?: string;
    chargeId?: string;
    amountCents?: number;
    reason?: 'requested_by_customer' | 'duplicate' | 'fraudulent';
    idempotencyKey?: string;
    giftId?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, request, env, 400);
  }

  const paymentIntentId = body.paymentIntentId?.trim();
  const chargeId = body.chargeId?.trim();
  if (!paymentIntentId && !chargeId) {
    return jsonResponse(
      { error: 'Missing paymentIntentId or chargeId.' },
      request,
      env,
      400,
    );
  }

  const params = new URLSearchParams();
  if (paymentIntentId) {
    params.set('payment_intent', paymentIntentId);
  } else if (chargeId) {
    params.set('charge', chargeId);
  }

  let isPartial = false;
  if (body.amountCents !== undefined && body.amountCents !== null) {
    const cents = Math.round(Number(body.amountCents));
    if (!Number.isFinite(cents) || cents < 50) {
      return jsonResponse(
        { error: 'Refund amount must be at least $0.50.' },
        request,
        env,
        400,
      );
    }
    params.set('amount', String(cents));
    isPartial = true;
  }

  const allowedReasons = new Set(['requested_by_customer', 'duplicate', 'fraudulent']);
  const reason =
    body.reason && allowedReasons.has(body.reason) ? body.reason : 'requested_by_customer';
  params.set('reason', reason);

  const safeIdemKey =
    body.idempotencyKey?.trim().slice(0, 120) ||
    `wakerobin-pay-refund-${paymentIntentId || chargeId}-${body.amountCents ?? 'full'}`;

  const refundRes = await fetch('https://api.stripe.com/v1/refunds', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Idempotency-Key': safeIdemKey,
    },
    body: params.toString(),
  });

  const rawText = await refundRes.text().catch(() => '');
  let parsed: {
    id?: string;
    amount?: number;
    status?: string;
    error?: { code?: string; message?: string };
  } = {};
  try {
    parsed = JSON.parse(rawText);
  } catch {
    // Non-JSON response
  }

  if (!refundRes.ok) {
    return jsonResponse(
      {
        error:
          parsed.error?.message ||
          `Stripe refund failed (HTTP ${refundRes.status}).`,
      },
      request,
      env,
      502,
    );
  }

  // Safety sync: if this was a full refund on an active unredeemed gift, void it in KV too
  if (!isPartial && body.giftId) {
    const gift = await env.BOOKING_KV.get<GiftCertificateRecord>(`gift:${body.giftId}`, 'json');
    if (gift && gift.status === 'active') {
      const nowIso = new Date().toISOString();
      await saveGiftCertificateRecord(env, {
        ...gift,
        status: 'refunded',
        updatedAt: nowIso,
        refundedAt: nowIso,
        refundId: parsed.id,
      });
    }
  }

  console.log(
    JSON.stringify({
      message: 'admin_payment_refund_created',
      paymentIntentId,
      chargeId,
      refundId: parsed.id,
      amountCents: parsed.amount,
      isPartial,
      status: parsed.status,
    }),
  );

  return jsonResponse(
    {
      ok: true,
      refundId: parsed.id,
      amountCents: parsed.amount,
      status: parsed.status,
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

      if (request.method === 'POST' && pathname === '/api/bookings/cancel-hold') {
        return await handleCancelCheckoutHold(request, env);
      }

      if (request.method === 'GET' && pathname === '/api/bookings/verify') {
        return await handleVerifyCheckout(request, env, ctx);
      }

      if (request.method === 'GET' && pathname === '/api/bookings/calendar.ics') {
        return await handleDownloadCalendarIcs(request, env);
      }

      // Public Gift a Session endpoints (Stripe checkout, verify, code lookup, and $0 redemption)
      if (request.method === 'POST' && pathname === '/api/gifts/checkout') {
        return await handleCreateGiftCheckout(request, env);
      }

      if (request.method === 'GET' && pathname === '/api/gifts/verify') {
        return await handleVerifyGiftCheckout(request, env, ctx);
      }

      if (request.method === 'GET' && pathname === '/api/gifts/validate') {
        return await handleValidateGiftCode(request, env);
      }

      if (request.method === 'POST' && pathname === '/api/gifts/redeem') {
        return await handleRedeemGiftBooking(request, env, ctx);
      }

      if (request.method === 'POST' && pathname === '/api/webhooks/stripe') {
        return await handleStripeWebhook(request, env, ctx);
      }

      if (request.method === 'POST' && pathname === '/api/webhooks/resend-inbound') {
        return await handleResendInboundWebhook(request, env);
      }

      if (request.method === 'POST' && pathname === '/api/contact') {
        return await handleContactInquiry(request, env);
      }

      if (request.method === 'GET' && pathname === '/api/photo-request') {
        return await handleGetPhotoRequest(request, env);
      }

      if (request.method === 'POST' && pathname === '/api/photo-request/upload') {
        return await handleUploadRequestedPhotos(request, env);
      }

      // Dynamic client-named OG share card + instant redirect for Personal Color Profile links
      if ((request.method === 'GET' || request.method === 'HEAD') && pathname.startsWith('/p/')) {
        const token = decodeURIComponent(pathname.slice('/p/'.length)).replace(/\/+$/, '').trim();
        return await handleRenderProfileShareCard(request, env, token);
      }

      // Public token-gated Persistent Client Color Profile endpoints (noindex, unguessable token)
      if (request.method === 'GET' && pathname.startsWith('/api/profiles/')) {
        const rest = pathname.slice('/api/profiles/'.length);
        if (rest.endsWith('/cover')) {
          const token = decodeURIComponent(rest.slice(0, -'/cover'.length)).trim();
          return await handleGetPublishedProfileCover(request, env, token);
        }
        const token = decodeURIComponent(rest).trim();
        return await handleGetPublishedProfile(request, env, token);
      }

      // Authenticated Private Studio endpoints (with per-IP brute-force protection on failed attempts)
      if (pathname.startsWith('/api/admin/')) {
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        const failKey = `rl:admin-auth-fail:${ip}`;
        const failCount = parseInt((await env.BOOKING_KV.get(failKey)) || '0', 10);
        if (failCount >= 10) {
          return jsonResponse(
            { error: 'Too many failed passcode attempts. Please wait 15 minutes and try again.' },
            request,
            env,
            429,
          );
        }

        const authed = await isAuthorizedStudio(request, env);
        if (!authed) {
          await env.BOOKING_KV.put(failKey, String(failCount + 1), { expirationTtl: 900 });
          return jsonResponse({ error: 'Unauthorized' }, request, env, 401);
        }

        if (failCount > 0) {
          await env.BOOKING_KV.delete(failKey).catch(() => undefined);
        }

        if (request.method === 'POST' && pathname === '/api/admin/auth/verify') {
          return jsonResponse({ ok: true }, request, env);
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

        // Gift Certificates management in Wakerobin Studio
        if (request.method === 'GET' && pathname === '/api/admin/gifts') {
          const gifts = await listGiftCertificates(env);
          return jsonResponse({ gifts }, request, env);
        }

        // Payments visualization, Stripe reconciliation & refunds in Wakerobin Studio
        if (request.method === 'GET' && pathname === '/api/admin/payments') {
          return await handleAdminGetPayments(request, env);
        }

        if (request.method === 'POST' && pathname === '/api/admin/payments/refund') {
          return await handleAdminRefundPayment(request, env);
        }

        if (request.method === 'POST' && pathname === '/api/admin/gifts/complimentary') {
          return await handleAdminCreateComplimentaryGift(request, env);
        }

        if (
          request.method === 'POST' &&
          pathname.startsWith('/api/admin/gifts/') &&
          pathname.endsWith('/resend')
        ) {
          const giftId = decodeURIComponent(
            pathname.slice('/api/admin/gifts/'.length, -'/resend'.length),
          ).trim();
          return await handleAdminResendGiftEmail(request, env, giftId);
        }

        if (
          request.method === 'POST' &&
          pathname.startsWith('/api/admin/gifts/') &&
          pathname.endsWith('/refund')
        ) {
          const giftId = decodeURIComponent(
            pathname.slice('/api/admin/gifts/'.length, -'/refund'.length),
          ).trim();
          return await handleAdminRefundGift(request, env, giftId);
        }

        if (request.method === 'DELETE' && pathname.startsWith('/api/admin/gifts/')) {
          const giftId = decodeURIComponent(pathname.slice('/api/admin/gifts/'.length)).trim();
          return await handleAdminDeleteGift(request, env, giftId);
        }

        // Manual Clients (profiles + manually uploaded photos Chiara is actively typing)
        if (request.method === 'GET' && pathname === '/api/admin/manual-clients') {
          const clients = await listManualClients(env);
          return jsonResponse({ clients }, request, env);
        }

        // Schedule / Reschedule / Cancel Virtual Call (Daily.co + optional Resend .ics) for a Manual Client
        if (
          request.method === 'POST' &&
          pathname.startsWith('/api/admin/manual-clients/') &&
          pathname.endsWith('/schedule-call')
        ) {
          const clientId = decodeURIComponent(
            pathname.slice('/api/admin/manual-clients/'.length, -'/schedule-call'.length),
          ).trim();
          return await handleScheduleManualClientCall(request, env, clientId);
        }

        if (
          request.method === 'DELETE' &&
          pathname.startsWith('/api/admin/manual-clients/') &&
          pathname.endsWith('/schedule-call')
        ) {
          const clientId = decodeURIComponent(
            pathname.slice('/api/admin/manual-clients/'.length, -'/schedule-call'.length),
          ).trim();
          return await handleCancelManualClientCall(request, env, clientId);
        }

        if (request.method === 'PUT' && pathname.startsWith('/api/admin/manual-clients/')) {
          const clientId = decodeURIComponent(
            pathname.slice('/api/admin/manual-clients/'.length),
          ).trim();
          return await handleSaveManualClient(request, env, clientId);
        }

        if (request.method === 'DELETE' && pathname.startsWith('/api/admin/manual-clients/')) {
          const clientId = decodeURIComponent(
            pathname.slice('/api/admin/manual-clients/'.length),
          ).trim();
          return await handleDeleteManualClient(request, env, clientId);
        }

        // Publish / Update / Revoke Persistent Client Color Profile Links
        if (request.method === 'POST' && pathname === '/api/admin/profiles/publish') {
          return await handlePublishProfile(request, env);
        }

        if (request.method === 'DELETE' && pathname.startsWith('/api/admin/profiles/')) {
          const token = decodeURIComponent(
            pathname.slice('/api/admin/profiles/'.length),
          ).trim();
          return await handleDeletePublishedProfile(request, env, token);
        }

        // Request better/replacement daylight headshots from a client via a private upload link
        if (
          request.method === 'POST' &&
          pathname.startsWith('/api/admin/bookings/') &&
          pathname.endsWith('/request-photos')
        ) {
          const bookingId = decodeURIComponent(
            pathname.slice('/api/admin/bookings/'.length, -'/request-photos'.length),
          ).trim();
          if (!bookingId) {
            return jsonResponse({ error: 'Missing booking ID' }, request, env, 400);
          }

          let body: { slots?: number[]; reasons?: string[]; note?: string };
          try {
            body = (await request.json()) as {
              slots?: number[];
              reasons?: string[];
              note?: string;
            };
          } catch {
            body = {};
          }

          const existing = await env.BOOKING_KV.get<BookingRecord>(`booking:${bookingId}`, 'json');
          if (!existing) {
            return jsonResponse({ error: 'Booking not found' }, request, env, 404);
          }

          const rawSlots = Array.isArray(body.slots) ? body.slots : [1, 2, 3];
          const requestedSlots = Array.from(
            new Set(rawSlots.map(Number).filter((n) => n === 1 || n === 2 || n === 3)),
          ).sort((a, b) => a - b);
          if (requestedSlots.length === 0) {
            return jsonResponse(
              { error: 'Please select at least one photo slot to request.' },
              request,
              env,
              400,
            );
          }

          const reasons = Array.isArray(body.reasons)
            ? body.reasons.map((r) => String(r).trim()).filter(Boolean).slice(0, 10)
            : [];
          const note = typeof body.note === 'string' ? body.note.trim().slice(0, 1000) : '';

          // Invalidate any previous photo-request token for this booking
          if (existing.photoRequest?.token) {
            await env.BOOKING_KV.delete(`photo-req:${existing.photoRequest.token}`);
          }

          const token = generateSecureToken();
          const nowIso = new Date().toISOString();
          const reqRecord: PhotoRequestTokenRecord = {
            token,
            bookingId,
            requestedSlots,
            reasons,
            note: note || undefined,
            createdAt: nowIso,
          };

          await env.BOOKING_KV.put(`photo-req:${token}`, JSON.stringify(reqRecord), {
            expirationTtl: PHOTO_REQUEST_TTL_SECONDS,
          });

          const updated: BookingRecord = {
            ...existing,
            photoRequest: {
              token,
              requestedAt: nowIso,
              requestedSlots,
              reasons,
              note: note || undefined,
            },
          };
          await saveBookingRecord(env, updated);

          const uploadUrl = `${env.ALLOWED_ORIGIN}/?photo_upload=${encodeURIComponent(token)}`;
          const emailSent = await sendPhotoRequestEmail(env, updated, reqRecord, uploadUrl);

          console.log(
            JSON.stringify({
              message: 'photo_request_created',
              bookingId,
              requestedSlots,
              reasonCount: reasons.length,
              emailSent,
            }),
          );

          return jsonResponse(
            { ok: true, booking: updated, uploadUrl, emailSent },
            request,
            env,
          );
        }

        // Reschedule an existing booking to a new open slot + rotate Daily.co room + email updated .ics
        if (
          request.method === 'POST' &&
          pathname.startsWith('/api/admin/bookings/') &&
          pathname.endsWith('/reschedule')
        ) {
          const bookingId = decodeURIComponent(
            pathname.slice('/api/admin/bookings/'.length, -'/reschedule'.length),
          ).trim();
          if (!bookingId) {
            return jsonResponse({ error: 'Missing booking ID' }, request, env, 400);
          }

          let body: { date?: string; time?: string; notifyClient?: boolean };
          try {
            body = (await request.json()) as {
              date?: string;
              time?: string;
              notifyClient?: boolean;
            };
          } catch {
            return jsonResponse({ error: 'Invalid JSON request body' }, request, env, 400);
          }

          const newDate = String(body.date ?? '').trim();
          const newTime = String(body.time ?? '').trim();
          const notifyClient = body.notifyClient !== false;

          if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || !/^\d{2}:\d{2}$/.test(newTime)) {
            return jsonResponse(
              { error: 'Please choose a valid new date and time.' },
              request,
              env,
              400,
            );
          }

          const existing = await env.BOOKING_KV.get<BookingRecord>(`booking:${bookingId}`, 'json');
          if (!existing) {
            return jsonResponse({ error: 'Booking not found' }, request, env, 404);
          }

          if (existing.date === newDate && existing.time === newTime) {
            return jsonResponse(
              { error: 'The new date and time is the same as the current appointment.' },
              request,
              env,
              400,
            );
          }

          // Ensure target slot is not already booked by someone else
          const newLockKey = slotLockKey(newDate, newTime);
          const existingNewOwner = await env.BOOKING_KV.get(newLockKey);
          if (existingNewOwner && existingNewOwner !== bookingId) {
            return jsonResponse(
              { error: 'That time slot is already booked by another client.' },
              request,
              env,
              409,
            );
          }

          const previousDate = existing.date;
          const previousTime = existing.time;
          const oldLockKey = slotLockKey(previousDate, previousTime);

          // Acquire new slot lock first, then release old slot lock
          await env.BOOKING_KV.put(newLockKey, bookingId);
          const oldLockOwner = await env.BOOKING_KV.get(oldLockKey);
          if (!oldLockOwner || oldLockOwner === bookingId) {
            await env.BOOKING_KV.delete(oldLockKey);
          }

          // Close previous Daily room (pinned to old timestamp) and create a fresh room for new time
          if (existing.videoRoomName) {
            await deleteDailyConsultationRoom(env, existing.videoRoomName);
          }

          const draftUpdated: BookingRecord = {
            ...existing,
            date: newDate,
            time: newTime,
            icsSequence: (existing.icsSequence ?? 0) + 1,
            rescheduledAt: new Date().toISOString(),
          };

          const uniqueSuffix = `${newTime.replace(':', '')}${Date.now().toString(36).slice(-3)}`;
          const newRoom = await createDailyConsultationRoom(env, draftUpdated, { uniqueSuffix });

          const updated: BookingRecord = {
            ...draftUpdated,
            videoRoomName: newRoom?.roomName ?? existing.videoRoomName,
            videoRoomUrl: newRoom?.roomUrl ?? existing.videoRoomUrl,
            videoHostUrl: newRoom?.hostUrl ?? existing.videoHostUrl,
          };

          await saveBookingRecord(env, updated);

          let emailSent = false;
          if (notifyClient) {
            emailSent = await sendRescheduleEmails(env, updated, previousDate, previousTime);
          }

          console.log(
            JSON.stringify({
              message: 'booking_rescheduled',
              bookingId,
              from: `${previousDate} ${previousTime}`,
              to: `${newDate} ${newTime}`,
              emailSent,
              hasNewVideoRoom: Boolean(newRoom),
            }),
          );

          return jsonResponse({ ok: true, booking: updated, emailSent }, request, env);
        }

        if (request.method === 'DELETE' && pathname.startsWith('/api/admin/bookings/')) {
          const bookingId = decodeURIComponent(pathname.slice('/api/admin/bookings/'.length)).trim();
          if (!bookingId) {
            return jsonResponse({ error: 'Missing booking ID' }, request, env, 400);
          }
          const existing = await env.BOOKING_KV.get<BookingRecord>(`booking:${bookingId}`, 'json');
          if (!existing) {
            return jsonResponse({ error: 'Booking not found' }, request, env, 404);
          }

          // Parse optional cancel options from JSON body or query params
          let wantsRefund = url.searchParams.get('refund') === 'true';
          let notifyClient = url.searchParams.get('notifyClient') === 'true';
          let reason = url.searchParams.get('reason') ?? '';

          if (request.headers.get('Content-Type')?.includes('application/json')) {
            try {
              const body = (await request.json()) as {
                refund?: boolean;
                notifyClient?: boolean;
                reason?: string;
              };
              if (typeof body.refund === 'boolean') wantsRefund = body.refund;
              if (typeof body.notifyClient === 'boolean') notifyClient = body.notifyClient;
              if (typeof body.reason === 'string') reason = body.reason;
            } catch {
              // Empty body is valid for simple DELETE
            }
          }

          // 1. Issue Stripe refund FIRST so any Stripe error aborts before removing booking/R2 data
          let refundResult: StripeRefundResult = { refunded: false, amountCents: 0 };
          if (wantsRefund) {
            try {
              refundResult = await issueStripeFullRefund(env, existing);
            } catch (err) {
              return jsonResponse(
                {
                  error:
                    err instanceof Error
                      ? err.message
                      : 'Stripe refund failed — booking was kept intact.',
                },
                request,
                env,
                502,
              );
            }
          }

          // 2. Close private Daily.co video room if one was provisioned
          const videoRoomDeleted = await deleteDailyConsultationRoom(env, existing.videoRoomName);

          // 3. Release time slot lock if still held by this booking
          const lockKey = slotLockKey(existing.date, existing.time);
          const lockOwner = await env.BOOKING_KV.get(lockKey);
          if (!lockOwner || lockOwner === bookingId) {
            await env.BOOKING_KV.delete(lockKey);
          }

          // 4. Delete private headshots from R2
          await Promise.all(
            (existing.headshots ?? []).map((h) =>
              env.HEADSHOTS_BUCKET.delete(h.key).catch(() => undefined),
            ),
          );

          // 5. Remove booking record, Stripe session pointer, any photo-request token, and index entry
          await env.BOOKING_KV.delete(`booking:${bookingId}`);
          if (existing.stripeSessionId) {
            await env.BOOKING_KV.delete(`stripe-session:${existing.stripeSessionId}`);
          }
          if (existing.photoRequest?.token) {
            await env.BOOKING_KV.delete(`photo-req:${existing.photoRequest.token}`);
          }
          const existingIds = (await env.BOOKING_KV.get<string[]>(BOOKINGS_INDEX_KEY, 'json')) ?? [];
          const nextIds = existingIds.filter((id) => id !== bookingId);
          await env.BOOKING_KV.put(BOOKINGS_INDEX_KEY, JSON.stringify(nextIds));

          // 6. Send cancellation (+ refund receipt + .ics removal) email if requested
          let emailSent = false;
          if (notifyClient) {
            emailSent = await sendCancellationEmails(env, existing, {
              refunded: refundResult.refunded,
              refundAmountCents: refundResult.amountCents,
              refundId: refundResult.refundId,
              reason,
            });
          }

          console.log(
            JSON.stringify({
              message: 'booking_cancelled_and_released',
              bookingId,
              date: existing.date,
              time: existing.time,
              refunded: refundResult.refunded,
              refundId: refundResult.refundId,
              refundAmountCents: refundResult.amountCents,
              alreadyZero: refundResult.alreadyZero,
              emailSent,
              videoRoomDeleted,
            }),
          );
          return jsonResponse(
            {
              ok: true,
              id: bookingId,
              refunded: refundResult.refunded,
              alreadyRefunded: refundResult.alreadyRefunded,
              alreadyZero: refundResult.alreadyZero,
              refundId: refundResult.refundId,
              refundAmountCents: refundResult.amountCents,
              emailSent,
              videoRoomDeleted,
            },
            request,
            env,
          );
        }

        if (request.method === 'GET' && pathname.startsWith('/api/admin/photos/')) {
          const key = decodeURIComponent(pathname.slice('/api/admin/photos/'.length));
          const isAllowedPrefix = key.startsWith('bookings/') || key.startsWith('manual/');
          if (!isAllowedPrefix || key.includes('..') || key.includes('\\')) {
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
