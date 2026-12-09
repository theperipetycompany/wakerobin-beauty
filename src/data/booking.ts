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
  smsSent?: boolean;
  headshots: StoredHeadshotMeta[];
}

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

/**
 * Returns the open bookable 'HH:MM' time slots for a given 'YYYY-MM-DD' date key,
 * respecting Chiara's weekly schedule, blocked dates, booking window, minimum notice,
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

  const targetDate = new Date(y, m - 1, d);
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const maxDate = new Date(todayMidnight);
  maxDate.setDate(maxDate.getDate() + config.bookingWindowDays);

  if (targetDate < todayMidnight || targetDate > maxDate) return [];

  const weekday = targetDate.getDay() as WeekdayIndex;
  const configured = config.weeklySlots[weekday] ?? [];
  if (configured.length === 0) return [];

  const takenSet = new Set(
    reservedSlots.filter((s) => s.date === dateKey).map((s) => s.time),
  );

  const minAllowedMs = now.getTime() + config.minNoticeHours * 60 * 60 * 1000;

  return configured.filter((time24) => {
    if (takenSet.has(time24)) return false;
    const [hh, mm] = time24.split(':').map(Number);
    const slotApproxLocal = new Date(y, m - 1, d, hh, mm);
    return slotApproxLocal.getTime() >= minAllowedMs;
  });
}
