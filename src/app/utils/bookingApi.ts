import {
  DEFAULT_AVAILABILITY,
  type AvailabilityConfig,
  type BookingRecord,
  type NaturalHairStatus,
  type PublicAvailabilityResponse,
  type ReservedSlot,
  type StoredHeadshotMeta,
} from '@/data/booking';

const LOCAL_AVAILABILITY_KEY = 'wakerobin:availability:v1';
const LOCAL_BOOKINGS_KEY = 'wakerobin:bookings:v1';

export const BOOKING_API_BASE = (
  (import.meta.env.VITE_BOOKING_API_URL as string | undefined)?.trim() || ''
).replace(/\/+$/, '');

export function isLiveBookingApiEnabled(): boolean {
  return Boolean(BOOKING_API_BASE);
}

function readLocalAvailability(): AvailabilityConfig {
  try {
    const raw = localStorage.getItem(LOCAL_AVAILABILITY_KEY);
    if (!raw) return DEFAULT_AVAILABILITY;
    const parsed = JSON.parse(raw) as Partial<AvailabilityConfig>;
    return {
      ...DEFAULT_AVAILABILITY,
      ...parsed,
      weeklySlots: {
        ...DEFAULT_AVAILABILITY.weeklySlots,
        ...(parsed.weeklySlots ?? {}),
      },
      blockedDates: Array.isArray(parsed.blockedDates) ? parsed.blockedDates : [],
    };
  } catch {
    return DEFAULT_AVAILABILITY;
  }
}

function readLocalBookings(): BookingRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BookingRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalBookings(bookings: BookingRecord[]) {
  try {
    localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(bookings));
  } catch {
    // Ignore localStorage quota limits when previewing large inline thumbnails
  }
}

async function createCompactPreviewDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
        } else {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        }
      } catch {
        resolve(undefined);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(undefined);
    };
    img.src = objectUrl;
  });
}

export async function fetchPublicAvailability(): Promise<PublicAvailabilityResponse> {
  if (BOOKING_API_BASE) {
    const res = await fetch(`${BOOKING_API_BASE}/api/availability`);
    if (!res.ok) throw new Error('Could not load studio availability');
    const data = (await res.json()) as {
      config: AvailabilityConfig;
      reservedSlots: ReservedSlot[];
    };
    return { ...data, mode: 'live' };
  }

  const config = readLocalAvailability();
  const bookings = readLocalBookings();
  const reservedSlots: ReservedSlot[] = bookings
    .filter((b) => b.status !== 'cancelled')
    .map((b) => ({ date: b.date, time: b.time }));

  return { config, reservedSlots, mode: 'preview' };
}

export async function saveAdminAvailability(
  config: AvailabilityConfig,
  studioPasscode: string,
): Promise<{ mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(`${BOOKING_API_BASE}/api/admin/availability`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Studio-Passcode': studioPasscode,
      },
      body: JSON.stringify(config),
    });
    if (!res.ok) {
      const msg = await res.text().catch(() => '');
      throw new Error(msg || 'Could not save studio availability');
    }
    return { mode: 'live' };
  }

  localStorage.setItem(LOCAL_AVAILABILITY_KEY, JSON.stringify(config));
  return { mode: 'preview' };
}

export async function fetchAdminBookings(
  studioPasscode: string,
): Promise<{ bookings: BookingRecord[]; mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(`${BOOKING_API_BASE}/api/admin/bookings`, {
      headers: { 'X-Studio-Passcode': studioPasscode },
    });
    if (!res.ok) throw new Error('Could not load bookings');
    const data = (await res.json()) as { bookings: BookingRecord[] };
    return { bookings: data.bookings, mode: 'live' };
  }

  return { bookings: readLocalBookings(), mode: 'preview' };
}

export async function deleteAdminBooking(
  bookingId: string,
  studioPasscode: string,
): Promise<{ mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/bookings/${encodeURIComponent(bookingId)}`,
      {
        method: 'DELETE',
        headers: { 'X-Studio-Passcode': studioPasscode },
      },
    );
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not cancel booking');
    }
    return { mode: 'live' };
  }

  const next = readLocalBookings().filter((b) => b.id !== bookingId);
  writeLocalBookings(next);
  return { mode: 'preview' };
}

export async function fetchAdminPhotoBlobUrl(
  photo: StoredHeadshotMeta,
  studioPasscode: string,
): Promise<string | null> {
  if (photo.previewUrl) return photo.previewUrl;
  if (!BOOKING_API_BASE) return null;

  const res = await fetch(
    `${BOOKING_API_BASE}/api/admin/photos/${encodeURIComponent(photo.key)}`,
    {
      headers: { 'X-Studio-Passcode': studioPasscode },
    },
  );
  if (!res.ok) return null;
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export interface CreateCheckoutInput {
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  timezone: string;
  naturalHairStatus: NaturalHairStatus;
  naturalHairDetail: string;
  notes: string;
  headshots: [File, File, File];
}

export interface CreateCheckoutResult {
  mode: 'live' | 'preview';
  checkoutUrl?: string;
  booking: BookingRecord;
}

export async function createBookingCheckout(
  input: CreateCheckoutInput,
): Promise<CreateCheckoutResult> {
  if (BOOKING_API_BASE) {
    const payload = new FormData();
    payload.append('name', input.name);
    payload.append('email', input.email);
    payload.append('phone', input.phone);
    payload.append('date', input.date);
    payload.append('time', input.time);
    payload.append('timezone', input.timezone);
    payload.append('naturalHairStatus', input.naturalHairStatus);
    payload.append('naturalHairDetail', input.naturalHairDetail);
    payload.append('notes', input.notes);
    payload.append('returnOrigin', window.location.origin);
    input.headshots.forEach((file, idx) => {
      payload.append(`headshot_${idx + 1}`, file, file.name);
    });

    const res = await fetch(`${BOOKING_API_BASE}/api/bookings/checkout`, {
      method: 'POST',
      body: payload,
    });

    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not start Stripe checkout. Please try again.');
    }

    const data = (await res.json()) as { checkoutUrl: string; booking: BookingRecord };
    return { mode: 'live', checkoutUrl: data.checkoutUrl, booking: data.booking };
  }

  // Local preview mode: store compact thumbnail previews in localStorage so Chiara can test
  // the complete end-to-end flow (Calendar -> 3 Photos -> $100 Payment -> Studio Inbox -> Color Demos)
  const storedPhotos: StoredHeadshotMeta[] = await Promise.all(
    input.headshots.map(async (file, idx) => ({
      key: `local-${Date.now()}-${idx + 1}`,
      filename: file.name,
      contentType: file.type || 'image/jpeg',
      previewUrl: await createCompactPreviewDataUrl(file),
    })),
  );

  const booking: BookingRecord = {
    id: `bk_${Date.now()}`,
    createdAt: new Date().toISOString(),
    date: input.date,
    time: input.time,
    timezone: input.timezone,
    clientName: input.name,
    clientEmail: input.email,
    clientPhone: input.phone,
    naturalHairStatus: input.naturalHairStatus,
    naturalHairDetail: input.naturalHairDetail,
    notes: input.notes,
    amountCents: 10000,
    status: 'paid',
    smsSent: false,
    headshots: storedPhotos,
  };

  const existing = readLocalBookings();
  writeLocalBookings([booking, ...existing]);

  return { mode: 'preview', booking };
}

export async function verifyStripeCheckoutSession(sessionId: string): Promise<{
  status: string;
  id?: string;
  date?: string;
  time?: string;
  timezone?: string;
  clientName?: string;
  videoRoomUrl?: string;
  calendarUrl?: string;
} | null> {
  if (!BOOKING_API_BASE) return null;
  const res = await fetch(
    `${BOOKING_API_BASE}/api/bookings/verify?session_id=${encodeURIComponent(sessionId)}`,
  );
  if (!res.ok) return null;
  return (await res.json()) as {
    status: string;
    id?: string;
    date?: string;
    time?: string;
    timezone?: string;
    clientName?: string;
    videoRoomUrl?: string;
    calendarUrl?: string;
  };
}

export async function sendContactInquiry(input: {
  name: string;
  email: string;
  message: string;
}): Promise<{ mode: 'live' | 'preview' }> {
  if (!BOOKING_API_BASE) {
    return { mode: 'preview' };
  }

  const res = await fetch(`${BOOKING_API_BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(
      errData.error || 'Could not send your message right now. Please email hello@wakerobinbeauty.com.',
    );
  }

  return { mode: 'live' };
}
