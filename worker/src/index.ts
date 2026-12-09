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
  emailSent?: boolean;
  videoRoomName?: string;
  videoRoomUrl?: string;
  /** Host-only Daily.co join link with owner token — returned only to /api/admin/* and Chiara's SMS/email */
  videoHostUrl?: string;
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

/** Build an RFC 5545 .ics calendar invite for either the client or Chiara (host). */
function buildBookingIcs(booking: BookingRecord, role: 'client' | 'host' = 'client'): string {
  const startUtc = zonedWallTimeToUtc(booking.date, booking.time, booking.timezone);
  const endUtc = new Date(startUtc.getTime() + 60 * 60 * 1000);
  const nowUtc = new Date();

  const joinUrl =
    role === 'host' ? booking.videoHostUrl || booking.videoRoomUrl : booking.videoRoomUrl;

  const summary =
    role === 'host'
      ? `Personal Color Analysis — ${booking.clientName}`
      : 'Personal Color Analysis — Wakerobin Beauty';

  const descLines =
    role === 'host'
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
          'Questions? Reply to hello@wakerobinbeauty.com',
        ];

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wakerobin Beauty//Personal Color Analysis//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${booking.id}@wakerobinbeauty.com`,
    `DTSTAMP:${toIcsUtcStamp(nowUtc)}`,
    `DTSTART:${toIcsUtcStamp(startUtc)}`,
    `DTEND:${toIcsUtcStamp(endUtc)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(joinUrl || 'Virtual Video Consultation (Wakerobin Beauty)')}`,
    `DESCRIPTION:${escapeIcsText(descLines.filter(Boolean).join('\n\n'))}`,
    ...(joinUrl ? [`URL:${joinUrl}`] : []),
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Your Wakerobin Beauty Personal Color Analysis starts in 30 minutes.',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

/** Create a unique private Daily.co video room + owner host token for Chiara. */
async function createDailyConsultationRoom(
  env: RuntimeEnv,
  booking: BookingRecord,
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
  const roomName = `wakerobin-${booking.date}-${booking.id.slice(0, 8)}`.toLowerCase();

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
  const amountText = `$${(booking.amountCents / 100).toFixed(0)}`;
  const firstName = booking.clientName.split(/\s+/)[0] || booking.clientName;

  const clientIcs = buildBookingIcs(booking, 'client');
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
        Hi ${escapeHtml(firstName)}, thank you for booking your 1-hour Personal Color Analysis with Chiara. Your ${amountText} payment and 3 daylight headshots have been received.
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

    <p style="text-align:center;font-size:12px;color:#8A7279;margin-top:20px;">
      Need to reschedule? Reply directly to this email or write to <a href="mailto:${escapeHtml(replyTo)}" style="color:#8B1538;">${escapeHtml(replyTo)}</a>.
    </p>
  </div>
</body>
</html>`.trim();

  const clientText = [
    `Hi ${firstName},`,
    '',
    `Your 1-hour Personal Color Analysis with Chiara Hamilton (Wakerobin Beauty) is confirmed!`,
    `Payment received: ${amountText} · 3 daylight headshots received.`,
    '',
    `Date & Time: ${readableDate} at ${readableTime}`,
    booking.videoRoomUrl
      ? `Private Video Room (opens in browser, no download needed): ${booking.videoRoomUrl}`
      : 'Chiara will follow up with your video room link shortly.',
    '',
    'A calendar invite (wakerobin-color-analysis.ics) is attached to this email.',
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
        subject: `New Paid Booking (${amountText}): ${booking.clientName} — ${readableDate}`,
        text: [
          `New Personal Color Analysis booked & paid (${amountText})`,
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

  const bodyText = [
    `New Wakerobin Color Analysis booked & paid ($${(booking.amountCents / 100).toFixed(0)})!`,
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

  // Create Stripe Checkout Session via REST API (cards + Apple Pay + Google Pay + promo codes)
  const stripeParams = new URLSearchParams({
    mode: 'payment',
    allow_promotion_codes: 'true',
    customer_email: email,
    success_url: `${returnOrigin}/?booking=success&session_id={CHECKOUT_SESSION_ID}`,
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
    emailSent: false,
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
    videoRoomName: roomInfo?.roomName ?? booking.videoRoomName,
    videoRoomUrl: roomInfo?.roomUrl ?? booking.videoRoomUrl,
    videoHostUrl: roomInfo?.hostUrl ?? booking.videoHostUrl,
  };

  // Permanently lock the booked time slot and persist updated booking
  await env.BOOKING_KV.put(slotLockKey(booking.date, booking.time), booking.id);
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
    data: { object: { id?: string; metadata?: { booking_id?: string } } };
  };

  const bookingId = event.data?.object?.metadata?.booking_id;
  if (!bookingId) return new Response('OK', { status: 200 });

  const booking = await env.BOOKING_KV.get<BookingRecord>(`booking:${bookingId}`, 'json');
  if (!booking) return new Response('OK', { status: 200 });

  if (event.type === 'checkout.session.completed' && booking.status !== 'paid') {
    await finalizePaidBooking(env, booking, ctx);
  } else if (event.type === 'checkout.session.expired' && booking.status === 'pending_payment') {
    await env.BOOKING_KV.delete(slotLockKey(booking.date, booking.time));
    await saveBookingRecord(env, { ...booking, status: 'cancelled' });
    console.log(JSON.stringify({ message: 'booking_hold_expired', bookingId }));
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
      const session = (await stripeRes.json()) as { payment_status?: string };
      if (
        session.payment_status === 'paid' ||
        session.payment_status === 'no_payment_required'
      ) {
        booking = await finalizePaidBooking(env, booking, ctx);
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
        return await handleVerifyCheckout(request, env, ctx);
      }

      if (request.method === 'GET' && pathname === '/api/bookings/calendar.ics') {
        return await handleDownloadCalendarIcs(request, env);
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

        if (request.method === 'DELETE' && pathname.startsWith('/api/admin/bookings/')) {
          const bookingId = decodeURIComponent(pathname.slice('/api/admin/bookings/'.length)).trim();
          if (!bookingId) {
            return jsonResponse({ error: 'Missing booking ID' }, request, env, 400);
          }
          const existing = await env.BOOKING_KV.get<BookingRecord>(`booking:${bookingId}`, 'json');
          if (!existing) {
            return jsonResponse({ error: 'Booking not found' }, request, env, 404);
          }

          // Release time slot lock if still held by this booking
          const lockKey = slotLockKey(existing.date, existing.time);
          const lockOwner = await env.BOOKING_KV.get(lockKey);
          if (!lockOwner || lockOwner === bookingId) {
            await env.BOOKING_KV.delete(lockKey);
          }

          // Delete private headshots from R2
          await Promise.all(
            (existing.headshots ?? []).map((h) =>
              env.HEADSHOTS_BUCKET.delete(h.key).catch(() => undefined),
            ),
          );

          // Remove booking record, Stripe session pointer, and index entry
          await env.BOOKING_KV.delete(`booking:${bookingId}`);
          if (existing.stripeSessionId) {
            await env.BOOKING_KV.delete(`stripe-session:${existing.stripeSessionId}`);
          }
          const existingIds = (await env.BOOKING_KV.get<string[]>(BOOKINGS_INDEX_KEY, 'json')) ?? [];
          const nextIds = existingIds.filter((id) => id !== bookingId);
          await env.BOOKING_KV.put(BOOKINGS_INDEX_KEY, JSON.stringify(nextIds));

          console.log(
            JSON.stringify({
              message: 'booking_cancelled_and_released',
              bookingId,
              date: existing.date,
              time: existing.time,
            }),
          );
          return jsonResponse({ ok: true, id: bookingId }, request, env);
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
