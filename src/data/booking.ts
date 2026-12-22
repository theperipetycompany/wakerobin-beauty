export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface AvailabilityConfig {
  /** Chiara's studio IANA timezone (e.g. 'America/New_York') */
  timezone: string;
  /** Default weekly available 1-hour slot start times in 24h 'HH:MM' format */
  weeklySlots: Record<WeekdayIndex, string[]>;
  /** Specific dates blocked off ('YYYY-MM-DD') */
  blockedDates: string[];
  /** Minimum hours ahead a client must book */
  minNoticeHours: number;
  /** How many days into the future clients can book */
  bookingWindowDays: number;
}

export interface ReservedSlot {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24h in studio timezone)
}

export interface PublicAvailabilityResponse {
  config: AvailabilityConfig;
  reservedSlots: ReservedSlot[];
  mode: 'live' | 'preview';
}

export interface StoredHeadshotMeta {
  key: string;
  filename: string;
  contentType: string;
  /** Inline preview data URL in local preview mode, or signed/authenticated API path in live mode */
  previewUrl?: string;
}

export type NaturalHairStatus = 'natural' | 'colored' | 'grey';

export interface BookingPhotoRequestSummary {
  token: string;
  requestedAt: string;
  requestedSlots: number[];
  reasons: string[];
  note?: string;
  fulfilledAt?: string;
}

export const PHOTO_REQUEST_REASONS = [
  'Face a window in indirect natural daylight (avoid warm indoor bulbs)',
  'Bare skin — no makeup, tinted moisturizer, or camera filters',
  'Higher resolution / sharper focus (original camera photo, not a screenshot)',
  'Pull hair back away from your face, jawline, and neck',
  'Avoid heavy shadows or bright light directly behind you',
  'Include full face, neck, and shoulders clearly in frame',
] as const;

export const HEADSHOT_SLOT_META: Array<{
  slot: 1 | 2 | 3;
  title: string;
  shortTitle: string;
  hint: string;
}> = [
  {
    slot: 1,
    title: 'Photo 1 · Natural Daylight',
    shortTitle: '1 · Natural Daylight',
    hint: 'Facing a bright window, bare skin, hair down, neutral background',
  },
  {
    slot: 2,
    title: 'Photo 2 · Hair Pulled Back',
    shortTitle: '2 · Hair Pulled Back',
    hint: 'Hair pulled away from face so jawline, neck, and hairline are clear',
  },
  {
    slot: 3,
    title: 'Photo 3 · Close-Up Features',
    shortTitle: '3 · Close-Up Features',
    hint: 'Closer shot showing your natural eye color, brows, and skin tone',
  },
];

export interface BookingRecord {
  id: string;
  createdAt: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24h in studio timezone)
  timezone: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  naturalHairStatus?: NaturalHairStatus;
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
  videoHostUrl?: string;
  giftCode?: string;
  giftedByName?: string;
  headshots: StoredHeadshotMeta[];
}

export type GiftDeliveryMethod = 'email_recipient' | 'buyer_only';
export type GiftStatus = 'pending_payment' | 'active' | 'redeemed' | 'refunded' | 'cancelled';

export interface GiftCertificateRecord {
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

export interface ValidatedGiftInfo {
  valid: true;
  code: string;
  buyerName: string;
  recipientName: string;
  recipientEmail?: string;
  personalMessage?: string;
}

export interface VerifiedGiftPurchase {
  status: GiftStatus | 'unknown';
  code?: string;
  buyerName?: string;
  recipientName?: string;
  recipientEmail?: string;
  deliveryMethod?: GiftDeliveryMethod;
  personalMessage?: string;
  recipientEmailSent?: boolean;
  redeemUrl?: string;
}

export const CANCELLATION_WINDOW_HOURS = 24;

export const STUDIO_TIMEZONE_OPTIONS = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Europe/London', label: 'London (GMT/BST)' },
] as const;

export const ALL_HOUR_SLOTS = [
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
] as const;

export const WEEKDAY_NAMES: Array<{ index: WeekdayIndex; short: string; full: string }> = [
  { index: 0, short: 'Sun', full: 'Sunday' },
  { index: 1, short: 'Mon', full: 'Monday' },
  { index: 2, short: 'Tue', full: 'Tuesday' },
  { index: 3, short: 'Wed', full: 'Wednesday' },
  { index: 4, short: 'Thu', full: 'Thursday' },
  { index: 5, short: 'Fri', full: 'Friday' },
  { index: 6, short: 'Sat', full: 'Saturday' },
];

export const DEFAULT_AVAILABILITY: AvailabilityConfig = {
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

export function formatTime24To12(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = parseInt(hStr ?? '0', 10);
  const m = parseInt(mStr ?? '0', 10);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getTimezoneShortLabel(ianaTz: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: ianaTz,
      timeZoneName: 'short',
    }).formatToParts(new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? ianaTz;
  } catch {
    return ianaTz;
  }
}

function getDateKeyInTimezone(date: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const map: Record<string, string> = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = p.value;
    }
    if (map.year && map.month && map.day) {
      return `${map.year}-${map.month}-${map.day}`;
    }
  } catch {
    // Fallback to local date formatting
  }
  return formatDateKey(date);
}

/**
 * Returns the open bookable 'HH:MM' time slots for a given 'YYYY-MM-DD' date key,
 * respecting Chiara's weekly schedule, blocked dates, booking window, minimum notice
 * (evaluated in Chiara's exact studio timezone, not the visitor's browser timezone),
 * and already reserved/paid slots.
 */
export function getAvailableSlotsForDate(
  dateKey: string,
  config: AvailabilityConfig,
  reservedSlots: ReservedSlot[],
  now: Date = new Date(),
): string[] {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return [];

  if (config.blockedDates.includes(dateKey)) return [];

  const targetUtcNoon = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  if (
    targetUtcNoon.getUTCFullYear() !== y ||
    targetUtcNoon.getUTCMonth() !== m - 1 ||
    targetUtcNoon.getUTCDate() !== d
  ) {
    return [];
  }

  const studioTodayKey = getDateKeyInTimezone(now, config.timezone);
  const [ty, tm, td] = studioTodayKey.split('-').map(Number);
  const studioTodayNoon = new Date(Date.UTC(ty, tm - 1, td, 12, 0, 0));
  const maxUtcNoon = new Date(studioTodayNoon);
  maxUtcNoon.setUTCDate(maxUtcNoon.getUTCDate() + config.bookingWindowDays);

  if (targetUtcNoon < studioTodayNoon || targetUtcNoon > maxUtcNoon) return [];

  const weekday = targetUtcNoon.getUTCDay() as WeekdayIndex;
  const configured = config.weeklySlots[weekday] ?? [];
  if (configured.length === 0) return [];

  const takenSet = new Set(
    reservedSlots.filter((s) => s.date === dateKey).map((s) => s.time),
  );

  const minAllowedMs = now.getTime() + config.minNoticeHours * 60 * 60 * 1000;

  return configured.filter((time24) => {
    if (takenSet.has(time24)) return false;
    const slotUtc = zonedWallTimeToUtc(dateKey, time24, config.timezone);
    return slotUtc.getTime() >= minAllowedMs;
  });
}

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

/** Exact hours remaining until a booked appointment (negative if already started/passed). */
export function getHoursUntilBooking(
  dateStr: string,
  timeStr: string,
  timeZone: string,
  now: Date = new Date(),
): number {
  const startUtc = zonedWallTimeToUtc(dateStr, timeStr, timeZone);
  return (startUtc.getTime() - now.getTime()) / (60 * 60 * 1000);
}

/** Generate and download a standard .ics calendar invite directly in the browser. */
export function downloadBookingIcsFile(opts: {
  id?: string;
  date: string;
  time: string;
  timezone: string;
  clientName?: string;
  videoUrl?: string;
  role?: 'client' | 'host';
}): void {
  const startUtc = zonedWallTimeToUtc(opts.date, opts.time, opts.timezone);
  const endUtc = new Date(startUtc.getTime() + 60 * 60 * 1000);
  const isHost = opts.role === 'host';

  const summary = isHost
    ? `Personal Color Analysis — ${opts.clientName || 'Client'}`
    : 'Personal Color Analysis — Wakerobin Beauty';

  const desc = isHost
    ? [
        opts.clientName ? `Client: ${opts.clientName}` : '',
        opts.videoUrl ? `Host Video Room: ${opts.videoUrl}` : '',
        'Wakerobin Studio: https://wakerobinbeauty.com/studio',
      ]
        .filter(Boolean)
        .join('\n\n')
    : [
        'Your 1-hour virtual Personal Color Analysis with Chiara Hamilton (Wakerobin Beauty).',
        opts.videoUrl
          ? `Join your private browser video room (no app download required, opens 15 min early): ${opts.videoUrl}`
          : 'Chiara will send your private video room link prior to your session.',
        'Questions? Email hello@wakerobinbeauty.com',
      ].join('\n\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wakerobin Beauty//Personal Color Analysis//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${opts.id || `wakerobin-${opts.date}-${opts.time}`}@wakerobinbeauty.com`,
    `DTSTAMP:${toIcsUtcStamp(new Date())}`,
    `DTSTART:${toIcsUtcStamp(startUtc)}`,
    `DTEND:${toIcsUtcStamp(endUtc)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(opts.videoUrl || 'Virtual Video Consultation (Wakerobin Beauty)')}`,
    `DESCRIPTION:${escapeIcsText(desc)}`,
    ...(opts.videoUrl ? [`URL:${opts.videoUrl}`] : []),
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Your Wakerobin Beauty Personal Color Analysis starts in 30 minutes.',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([`${lines.join('\r\n')}\r\n`], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = isHost
    ? `wakerobin-${opts.date}-host.ics`
    : 'wakerobin-color-analysis.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export type PaymentCategory = 'consultation' | 'gift' | 'other';
export type PaymentStatus =
  | 'succeeded'
  | 'refunded'
  | 'partially_refunded'
  | 'pending'
  | 'failed'
  | 'disputed';

export interface AdminPaymentTransaction {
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

export interface AdminStripePayout {
  id: string;
  amountCents: number;
  currency: string;
  arrivalDate: string;
  createdAt: string;
  status: 'paid' | 'pending' | 'in_transit' | 'canceled' | 'failed';
  method: string;
  description?: string;
  failureMessage?: string;
}

export interface AdminPaymentsResponse {
  mode: 'live' | 'preview';
  stripeConfigured: boolean;
  stripeError?: string;
  livemode: boolean;
  stripeDashboardBaseUrl: string;
  syncedAt: string;
  balance: {
    availableCents: number;
    pendingCents: number;
    currency: string;
  };
  payouts: AdminStripePayout[];
  transactions: AdminPaymentTransaction[];
  studioCounts: {
    activeBookingsCount: number;
    unredeemedGiftsCount: number;
    unredeemedGiftsValueCents: number;
    redeemedGiftsCount: number;
    complimentaryGiftsCount: number;
    promoFreeBookingsCount: number;
  };
}
