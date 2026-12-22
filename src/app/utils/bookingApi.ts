import {
  convertHeicBlobToJpegBlob,
  isHeicFile,
  normalizePhotoFile,
} from '@/app/utils/normalizePhotoFile';
import {
  DEFAULT_AVAILABILITY,
  type AdminPaymentTransaction,
  type AdminPaymentsResponse,
  type AvailabilityConfig,
  type BookingRecord,
  type GiftCertificateRecord,
  type GiftDeliveryMethod,
  type NaturalHairStatus,
  type PublicAvailabilityResponse,
  type ReservedSlot,
  type StoredHeadshotMeta,
  type ValidatedGiftInfo,
  type VerifiedGiftPurchase,
} from '@/data/booking';
import type {
  ClientPhotoSlot,
  ManualClientPhotoMeta,
  ManualClientRecord,
  PersonalizedSheetData,
} from '@/data/sheetDefaults';

const LOCAL_AVAILABILITY_KEY = 'wakerobin:availability:v1';
const LOCAL_BOOKINGS_KEY = 'wakerobin:bookings:v1';
const LOCAL_MANUAL_CLIENTS_KEY = 'wakerobin:manual-clients:v1';
const LOCAL_PUBLISHED_PROFILES_KEY = 'wakerobin:published-profiles:v1';
const LOCAL_GIFTS_KEY = 'wakerobin:gifts:v1';
const LOCAL_IDB_NAME = 'wakerobin-studio-local';
const LOCAL_IDB_STORE = 'manualClients';

export const BOOKING_API_BASE = (
  (import.meta.env.VITE_BOOKING_API_URL as string | undefined)?.trim() || ''
).replace(/\/+$/, '');

export function isLiveBookingApiEnabled(): boolean {
  return Boolean(BOOKING_API_BASE);
}

/**
 * Build the shareable Personal Color Profile URL for a published client token.
 * In live mode, routes through the Cloudflare Worker `/p/:token` card endpoint so
 * iMessage, SMS, WhatsApp, and social unfurlers render the client's name (with zero pricing)
 * before redirecting instantaneously to `wakerobinbeauty.com/profile?id=<token>`.
 */
export function buildClientProfileShareUrl(token: string): string {
  const encoded = encodeURIComponent(token);
  if (BOOKING_API_BASE) {
    return `${BOOKING_API_BASE}/p/${encoded}`;
  }
  return `${window.location.origin}/profile?id=${encoded}`;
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

export interface CancelBookingOptions {
  refund?: boolean;
  notifyClient?: boolean;
  reason?: string;
}

export interface CancelBookingResult {
  mode: 'live' | 'preview';
  refunded: boolean;
  alreadyRefunded?: boolean;
  alreadyZero?: boolean;
  refundId?: string;
  refundAmountCents?: number;
  emailSent?: boolean;
  videoRoomDeleted?: boolean;
}

export async function deleteAdminBooking(
  bookingId: string,
  studioPasscode: string,
  options: CancelBookingOptions = {},
): Promise<CancelBookingResult> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/bookings/${encodeURIComponent(bookingId)}`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'X-Studio-Passcode': studioPasscode,
        },
        body: JSON.stringify({
          refund: Boolean(options.refund),
          notifyClient: Boolean(options.notifyClient),
          reason: options.reason?.trim() || undefined,
        }),
      },
    );
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not cancel booking');
    }
    const data = (await res.json().catch(() => ({}))) as Partial<CancelBookingResult>;
    return {
      mode: 'live',
      refunded: Boolean(data.refunded),
      alreadyRefunded: data.alreadyRefunded,
      alreadyZero: data.alreadyZero,
      refundId: data.refundId,
      refundAmountCents: data.refundAmountCents,
      emailSent: data.emailSent,
      videoRoomDeleted: data.videoRoomDeleted,
    };
  }

  const next = readLocalBookings().filter((b) => b.id !== bookingId);
  writeLocalBookings(next);
  return {
    mode: 'preview',
    refunded: Boolean(options.refund),
    refundAmountCents: options.refund ? 10000 : 0,
    emailSent: false,
  };
}

export async function rescheduleAdminBooking(
  bookingId: string,
  studioPasscode: string,
  input: { date: string; time: string; notifyClient: boolean },
): Promise<{ mode: 'live' | 'preview'; booking: BookingRecord; emailSent: boolean }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/bookings/${encodeURIComponent(bookingId)}/reschedule`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Studio-Passcode': studioPasscode,
        },
        body: JSON.stringify(input),
      },
    );
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not reschedule booking');
    }
    const data = (await res.json()) as { booking: BookingRecord; emailSent?: boolean };
    return { mode: 'live', booking: data.booking, emailSent: Boolean(data.emailSent) };
  }

  const existing = readLocalBookings();
  let updatedBooking: BookingRecord | null = null;
  const next = existing.map((b) => {
    if (b.id !== bookingId) return b;
    updatedBooking = {
      ...b,
      date: input.date,
      time: input.time,
      icsSequence: (b.icsSequence ?? 0) + 1,
      rescheduledAt: new Date().toISOString(),
    };
    return updatedBooking;
  });
  if (!updatedBooking) throw new Error('Booking not found');
  writeLocalBookings(next);
  return { mode: 'preview', booking: updatedBooking, emailSent: false };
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
  let blob = await res.blob();
  if (isHeicFile(blob, photo.filename)) {
    const converted = await convertHeicBlobToJpegBlob(blob);
    if (converted) blob = converted;
  }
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

export async function verifyStudioPasscode(passcode: string): Promise<{ ok: true }> {
  const trimmed = passcode.trim();
  if (!trimmed) {
    throw new Error('Please enter your studio passcode.');
  }

  if (BOOKING_API_BASE) {
    const res = await fetch(`${BOOKING_API_BASE}/api/admin/auth/verify`, {
      method: 'POST',
      headers: { 'X-Studio-Passcode': trimmed },
    });
    if (res.status === 429) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(
        errData.error || 'Too many failed passcode attempts. Please wait 15 minutes and try again.',
      );
    }
    if (!res.ok) {
      throw new Error('Incorrect passcode. Please try again.');
    }
    return { ok: true };
  }

  // Local offline preview mode (only when VITE_BOOKING_API_URL is unset)
  return { ok: true };
}

export async function releaseCancelledCheckoutHold(token: string): Promise<boolean> {
  const cleaned = token.trim();
  if (!cleaned || !BOOKING_API_BASE) return false;
  try {
    const res = await fetch(`${BOOKING_API_BASE}/api/bookings/cancel-hold`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: cleaned }),
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => ({}))) as { released?: boolean };
    return Boolean(data.released);
  } catch {
    return false;
  }
}

export interface CreateCheckoutResult {
  mode: 'live' | 'preview';
  checkoutUrl?: string;
  bookingId?: string;
  booking?: BookingRecord;
}

export async function createBookingCheckout(
  input: CreateCheckoutInput,
): Promise<CreateCheckoutResult> {
  if (BOOKING_API_BASE) {
    const payload = new FormData();
    const normalizedHeadshots = await Promise.all(
      input.headshots.map((file) => normalizePhotoFile(file)),
    );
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
    normalizedHeadshots.forEach((file, idx) => {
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

    const data = (await res.json()) as {
      checkoutUrl: string;
      bookingId?: string;
      booking?: BookingRecord;
    };
    return {
      mode: 'live',
      checkoutUrl: data.checkoutUrl,
      bookingId: data.bookingId,
      booking: data.booking,
    };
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

export interface PhotoRequestDetails {
  valid: true;
  clientFirstName: string;
  appointmentDate: string;
  appointmentTime: string;
  timezone: string;
  requestedSlots: number[];
  reasons: string[];
  note?: string;
  fulfilled: boolean;
  fulfilledAt?: string;
}

export async function requestClientBetterPhotos(
  bookingId: string,
  studioPasscode: string,
  input: { slots: number[]; reasons: string[]; note?: string },
): Promise<{
  mode: 'live' | 'preview';
  booking: BookingRecord;
  uploadUrl: string;
  emailSent: boolean;
}> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/bookings/${encodeURIComponent(bookingId)}/request-photos`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Studio-Passcode': studioPasscode,
        },
        body: JSON.stringify(input),
      },
    );
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not send photo request');
    }
    const data = (await res.json()) as {
      booking: BookingRecord;
      uploadUrl: string;
      emailSent?: boolean;
    };
    return {
      mode: 'live',
      booking: data.booking,
      uploadUrl: data.uploadUrl,
      emailSent: Boolean(data.emailSent),
    };
  }

  const token = `preview-${Date.now()}`;
  const existing = readLocalBookings();
  let updatedBooking: BookingRecord | null = null;
  const next = existing.map((b) => {
    if (b.id !== bookingId) return b;
    updatedBooking = {
      ...b,
      photoRequest: {
        token,
        requestedAt: new Date().toISOString(),
        requestedSlots: input.slots,
        reasons: input.reasons,
        note: input.note?.trim() || undefined,
      },
    };
    return updatedBooking;
  });
  if (!updatedBooking) throw new Error('Booking not found');
  writeLocalBookings(next);
  return {
    mode: 'preview',
    booking: updatedBooking,
    uploadUrl: `${window.location.origin}/?photo_upload=${token}`,
    emailSent: false,
  };
}

export async function fetchPhotoRequestDetails(token: string): Promise<PhotoRequestDetails> {
  if (!BOOKING_API_BASE) {
    throw new Error('Photo upload links require the live booking server.');
  }
  const res = await fetch(
    `${BOOKING_API_BASE}/api/photo-request?token=${encodeURIComponent(token)}`,
  );
  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error || 'This photo upload link has expired or is invalid.');
  }
  return (await res.json()) as PhotoRequestDetails;
}

export async function submitRequestedPhotos(
  token: string,
  filesBySlot: Partial<Record<1 | 2 | 3, File>>,
): Promise<{ ok: true; updatedSlots: number[]; fulfilledAt: string }> {
  if (!BOOKING_API_BASE) {
    throw new Error('Photo upload links require the live booking server.');
  }
  const payload = new FormData();
  payload.append('token', token);
  for (const slot of [1, 2, 3] as const) {
    const rawFile = filesBySlot[slot];
    if (rawFile) {
      const normalized = await normalizePhotoFile(rawFile);
      payload.append(`headshot_${slot}`, normalized, normalized.name);
    }
  }

  const res = await fetch(`${BOOKING_API_BASE}/api/photo-request/upload`, {
    method: 'POST',
    body: payload,
  });

  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error || 'Could not upload your photos. Please try again.');
  }
  return (await res.json()) as { ok: true; updatedSlots: number[]; fulfilledAt: string };
}

// ============================================================================
// MANUAL CLIENTS (Profiles & Photos Chiara uploads manually and types actively)
// Cloud-persisted in Cloudflare KV + R2 in live mode; IndexedDB in local preview
// ============================================================================

async function openLocalManualDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return null;
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(LOCAL_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(LOCAL_IDB_STORE)) {
          db.createObjectStore(LOCAL_IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readLocalManualClients(): Promise<ManualClientRecord[]> {
  const db = await openLocalManualDb();
  if (db) {
    try {
      const list = await new Promise<ManualClientRecord[]>((resolve, reject) => {
        const tx = db.transaction(LOCAL_IDB_STORE, 'readonly');
        const req = tx.objectStore(LOCAL_IDB_STORE).getAll();
        req.onsuccess = () => resolve((req.result as ManualClientRecord[]) ?? []);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch {
      db.close();
    }
  }
  try {
    const raw = localStorage.getItem(LOCAL_MANUAL_CLIENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? (parsed as ManualClientRecord[]).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      : [];
  } catch {
    return [];
  }
}

async function writeLocalManualClient(record: ManualClientRecord): Promise<void> {
  const db = await openLocalManualDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(LOCAL_IDB_STORE, 'readwrite');
        tx.objectStore(LOCAL_IDB_STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return;
    } catch {
      db.close();
    }
  }
  const existing = await readLocalManualClients();
  const next = [record, ...existing.filter((c) => c.id !== record.id)];
  try {
    localStorage.setItem(LOCAL_MANUAL_CLIENTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota limits
  }
}

async function removeLocalManualClient(clientId: string): Promise<void> {
  const db = await openLocalManualDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(LOCAL_IDB_STORE, 'readwrite');
        tx.objectStore(LOCAL_IDB_STORE).delete(clientId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return;
    } catch {
      db.close();
    }
  }
  const existing = await readLocalManualClients();
  const next = existing.filter((c) => c.id !== clientId);
  try {
    localStorage.setItem(LOCAL_MANUAL_CLIENTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
}

/** Convert HEIC/HEIF to sRGB JPEG and gently resize very large (>3MB) headshots to max 2048px JPEG so uploads stay fast, universal, and razor-sharp for 8× DNA zoom. */
async function prepareManualPhotoForUpload(rawFile: File): Promise<File> {
  const file = await normalizePhotoFile(rawFile, { maxSide: 2048, quality: 0.92 });
  if (file.size <= 3 * 1024 * 1024) return file;
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 2048;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'headshot';
            resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.9,
        );
      } catch {
        resolve(file);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

async function createMediumPreviewDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
        } else {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.86));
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

export async function fetchAdminManualClients(
  studioPasscode: string,
): Promise<{ clients: ManualClientRecord[]; mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(`${BOOKING_API_BASE}/api/admin/manual-clients`, {
      headers: { 'X-Studio-Passcode': studioPasscode },
    });
    if (!res.ok) throw new Error('Could not load saved manual clients');
    const data = (await res.json()) as { clients: ManualClientRecord[] };
    return { clients: Array.isArray(data.clients) ? data.clients : [], mode: 'live' };
  }

  return { clients: await readLocalManualClients(), mode: 'preview' };
}

export async function fetchAdminManualPhotoBlobUrl(
  photo: ManualClientPhotoMeta,
  studioPasscode: string,
): Promise<string | null> {
  if (photo.staticUrl) return photo.staticUrl;
  if (photo.previewUrl) return photo.previewUrl;
  if (!photo.key || !BOOKING_API_BASE) return null;

  const res = await fetch(
    `${BOOKING_API_BASE}/api/admin/photos/${encodeURIComponent(photo.key)}`,
    {
      headers: { 'X-Studio-Passcode': studioPasscode },
    },
  );
  if (!res.ok) return null;
  let blob = await res.blob();
  if (isHeicFile(blob, photo.filename)) {
    const converted = await convertHeicBlobToJpegBlob(blob);
    if (converted) blob = converted;
  }
  return URL.createObjectURL(blob);
}

export interface SaveManualClientInput {
  id: string;
  sheet: PersonalizedSheetData;
  coverPhotoIndex: number | null;
  photos: ClientPhotoSlot[];
  /** True only when persisting immediately after Publish / Update Link so updatedAt matches publishedUpdatedAt */
  syncPublishedTimestamp?: boolean;
}

export async function saveAdminManualClient(
  input: SaveManualClientInput,
  studioPasscode: string,
): Promise<{ client: ManualClientRecord; mode: 'live' | 'preview' }> {
  const safePhotos = input.photos.slice(0, 3);

  if (BOOKING_API_BASE) {
    const hasNewFiles = safePhotos.some((p) => Boolean(p.file && !p.r2Key));

    if (hasNewFiles) {
      const formData = new FormData();
      const photoSlots: Array<{
        id: string;
        label: string;
        shortLabel: string;
        existingKey?: string;
        uploadField?: string;
        filename?: string;
        contentType?: string;
        staticUrl?: string;
      }> = [];

      let uploadIdx = 0;
      for (const slot of safePhotos) {
        if (slot.file && !slot.r2Key) {
          const uploadField = `photo_${uploadIdx++}`;
          const preparedFile = await prepareManualPhotoForUpload(slot.file);
          formData.append(uploadField, preparedFile, preparedFile.name);
          photoSlots.push({
            id: slot.id,
            label: slot.label,
            shortLabel: slot.shortLabel,
            uploadField,
            filename: preparedFile.name,
            contentType: preparedFile.type || 'image/jpeg',
          });
        } else if (slot.r2Key) {
          photoSlots.push({
            id: slot.id,
            label: slot.label,
            shortLabel: slot.shortLabel,
            existingKey: slot.r2Key,
            filename: slot.filename,
            contentType: slot.contentType,
          });
        } else if (slot.staticUrl || slot.url.startsWith('/')) {
          photoSlots.push({
            id: slot.id,
            label: slot.label,
            shortLabel: slot.shortLabel,
            staticUrl: slot.staticUrl || slot.url,
            filename: slot.filename,
            contentType: slot.contentType,
          });
        }
      }

      formData.append(
        'payload',
        JSON.stringify({
          sheet: { ...input.sheet, id: input.id, bookingId: undefined },
          coverPhotoIndex: input.coverPhotoIndex,
          photoSlots,
          syncPublishedTimestamp: Boolean(input.syncPublishedTimestamp),
        }),
      );

      const res = await fetch(
        `${BOOKING_API_BASE}/api/admin/manual-clients/${encodeURIComponent(input.id)}`,
        {
          method: 'PUT',
          headers: { 'X-Studio-Passcode': studioPasscode },
          body: formData,
        },
      );
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'Could not save manual client');
      }
      const data = (await res.json()) as { client: ManualClientRecord };
      return { client: data.client, mode: 'live' };
    }

    // Metadata / profile-only save (no new binary uploads needed)
    const photoSlots = safePhotos.map((slot) => ({
      id: slot.id,
      label: slot.label,
      shortLabel: slot.shortLabel,
      existingKey: slot.r2Key,
      filename: slot.filename,
      contentType: slot.contentType,
      staticUrl: slot.staticUrl || (slot.url.startsWith('/') ? slot.url : undefined),
    }));

    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/manual-clients/${encodeURIComponent(input.id)}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Studio-Passcode': studioPasscode,
        },
        body: JSON.stringify({
          sheet: { ...input.sheet, id: input.id, bookingId: undefined },
          coverPhotoIndex: input.coverPhotoIndex,
          photoSlots,
          syncPublishedTimestamp: Boolean(input.syncPublishedTimestamp),
        }),
      },
    );
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not save manual client');
    }
    const data = (await res.json()) as { client: ManualClientRecord };
    return { client: data.client, mode: 'live' };
  }

  // Local preview mode (IndexedDB)
  const existingList = await readLocalManualClients();
  const prevRecord = existingList.find((c) => c.id === input.id);
  const storedPhotos: ManualClientPhotoMeta[] = await Promise.all(
    safePhotos.map(async (slot, idx) => {
      if (slot.file) {
        const previewUrl = await createMediumPreviewDataUrl(slot.file);
        return {
          id: slot.id,
          key: `local-manual-${input.id}-${idx + 1}-${Date.now()}`,
          label: slot.label,
          shortLabel: slot.shortLabel,
          filename: slot.file.name,
          contentType: slot.file.type || 'image/jpeg',
          previewUrl,
        };
      }
      if (slot.staticUrl || slot.url.startsWith('/')) {
        return {
          id: slot.id,
          key: '',
          label: slot.label,
          shortLabel: slot.shortLabel,
          filename: slot.filename || `photo-${idx + 1}.webp`,
          contentType: slot.contentType || 'image/webp',
          staticUrl: slot.staticUrl || slot.url,
        };
      }
      const prevMeta = prevRecord?.photos.find((p) => p.key === slot.r2Key || p.id === slot.id);
      return {
        id: slot.id,
        key: slot.r2Key || prevMeta?.key || `local-manual-${input.id}-${idx + 1}`,
        label: slot.label,
        shortLabel: slot.shortLabel,
        filename: slot.filename || prevMeta?.filename || `photo-${idx + 1}.jpg`,
        contentType: slot.contentType || prevMeta?.contentType || 'image/jpeg',
        previewUrl: prevMeta?.previewUrl || (slot.url.startsWith('data:') ? slot.url : undefined),
      };
    }),
  );

  const nowIso = new Date().toISOString();
  const record: ManualClientRecord = {
    id: input.id,
    createdAt: prevRecord?.createdAt ?? nowIso,
    updatedAt: nowIso,
    sheet: {
      ...input.sheet,
      id: input.id,
      bookingId: undefined,
      updatedAt: nowIso,
      ...(input.syncPublishedTimestamp ? { publishedUpdatedAt: nowIso } : {}),
      coverPhotoIndex: input.coverPhotoIndex,
    },
    coverPhotoIndex: input.coverPhotoIndex,
    photos: storedPhotos,
    scheduledCall: prevRecord?.scheduledCall,
  };
  await writeLocalManualClient(record);
  return { client: record, mode: 'preview' };
}

export interface ScheduleManualClientCallInput {
  date: string;
  time: string;
  timezone: string;
  clientEmail?: string;
  sendInvite?: boolean;
}

export interface ScheduleManualClientCallResult {
  client: ManualClientRecord;
  emailSent: boolean;
  hasVideoRoom: boolean;
  rescheduled: boolean;
  mode: 'live' | 'preview';
}

export async function scheduleAdminManualClientCall(
  clientId: string,
  input: ScheduleManualClientCallInput,
  studioPasscode: string,
): Promise<ScheduleManualClientCallResult> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/manual-clients/${encodeURIComponent(clientId)}/schedule-call`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Studio-Passcode': studioPasscode,
        },
        body: JSON.stringify(input),
      },
    );
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not schedule virtual call');
    }
    const data = (await res.json()) as {
      client: ManualClientRecord;
      emailSent?: boolean;
      hasVideoRoom?: boolean;
      rescheduled?: boolean;
    };
    return {
      client: data.client,
      emailSent: Boolean(data.emailSent),
      hasVideoRoom: Boolean(data.hasVideoRoom),
      rescheduled: Boolean(data.rescheduled),
      mode: 'live',
    };
  }

  // Local preview mode fallback
  const existingList = await readLocalManualClients();
  const prev = existingList.find((c) => c.id === clientId);
  if (!prev) {
    throw new Error('Manual client not found');
  }
  const nowIso = new Date().toISOString();
  const wasScheduled = Boolean(prev.scheduledCall);
  const slug = `wakerobin-${input.date}-${clientId.replace(/[^a-z0-9]/gi, '').slice(0, 8)}`;
  const previewUrl = `https://wakerobin.daily.co/${slug}`;
  const updated: ManualClientRecord = {
    ...prev,
    updatedAt: nowIso,
    scheduledCall: {
      date: input.date,
      time: input.time,
      timezone: input.timezone,
      clientEmail: input.clientEmail?.trim() || undefined,
      videoRoomName: slug,
      videoRoomUrl: previewUrl,
      videoHostUrl: `${previewUrl}?host=preview`,
      icsSequence: (prev.scheduledCall?.icsSequence ?? -1) + 1,
      emailSent: false,
      scheduledAt: prev.scheduledCall?.scheduledAt ?? nowIso,
      updatedAt: nowIso,
    },
  };
  await writeLocalManualClient(updated);
  return {
    client: updated,
    emailSent: false,
    hasVideoRoom: true,
    rescheduled: wasScheduled,
    mode: 'preview',
  };
}

export interface CancelManualClientCallResult {
  client: ManualClientRecord;
  emailSent: boolean;
  videoRoomDeleted: boolean;
  mode: 'live' | 'preview';
}

export async function cancelAdminManualClientCall(
  clientId: string,
  opts: { notifyClient?: boolean },
  studioPasscode: string,
): Promise<CancelManualClientCallResult> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/manual-clients/${encodeURIComponent(clientId)}/schedule-call`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'X-Studio-Passcode': studioPasscode,
        },
        body: JSON.stringify({ notifyClient: Boolean(opts.notifyClient) }),
      },
    );
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not cancel virtual call');
    }
    const data = (await res.json()) as {
      client: ManualClientRecord;
      emailSent?: boolean;
      videoRoomDeleted?: boolean;
    };
    return {
      client: data.client,
      emailSent: Boolean(data.emailSent),
      videoRoomDeleted: Boolean(data.videoRoomDeleted),
      mode: 'live',
    };
  }

  const existingList = await readLocalManualClients();
  const prev = existingList.find((c) => c.id === clientId);
  if (!prev) {
    throw new Error('Manual client not found');
  }
  const updated: ManualClientRecord = {
    ...prev,
    updatedAt: new Date().toISOString(),
    scheduledCall: undefined,
  };
  await writeLocalManualClient(updated);
  return { client: updated, emailSent: false, videoRoomDeleted: true, mode: 'preview' };
}

export async function deleteAdminManualClient(
  clientId: string,
  studioPasscode: string,
): Promise<{ mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/manual-clients/${encodeURIComponent(clientId)}`,
      {
        method: 'DELETE',
        headers: { 'X-Studio-Passcode': studioPasscode },
      },
    );
    if (!res.ok && res.status !== 404) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not delete manual client');
    }
    return { mode: 'live' };
  }

  await removeLocalManualClient(clientId);
  return { mode: 'preview' };
}

// ============================================================================
// PERSISTENT CLIENT COLOR PROFILE SHARE LINKS (/profile?id=<token>)
// ============================================================================

export interface PublishedClientProfileResponse {
  token: string;
  publishedAt: string;
  updatedAt: string;
  sheet: PersonalizedSheetData;
  coverPhotoUrl: string | null;
}

export interface PublishClientProfileInput {
  existingToken?: string;
  sheet: PersonalizedSheetData;
  /** Selected cover photo slot, or null if Chiara chose "No Photo" */
  coverSlot: ClientPhotoSlot | null;
}

export interface PublishClientProfileResult {
  token: string;
  url: string;
  publishedAt: string;
  updatedAt: string;
  updated: boolean;
  mode: 'live' | 'preview';
}

function readLocalPublishedProfiles(): Record<string, PublishedClientProfileResponse> {
  try {
    const raw = localStorage.getItem(LOCAL_PUBLISHED_PROFILES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalPublishedProfiles(map: Record<string, PublishedClientProfileResponse>) {
  try {
    localStorage.setItem(LOCAL_PUBLISHED_PROFILES_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors in preview mode
  }
}

export async function publishClientProfile(
  input: PublishClientProfileInput,
  studioPasscode: string,
): Promise<PublishClientProfileResult> {
  const { existingToken, sheet, coverSlot } = input;

  if (BOOKING_API_BASE) {
    // Determine cover photo source cleanly
    if (coverSlot?.file && !coverSlot.r2Key) {
      const formData = new FormData();
      const prepared = await prepareManualPhotoForUpload(coverSlot.file);
      formData.append('cover_photo', prepared, prepared.name);
      formData.append(
        'payload',
        JSON.stringify({
          existingToken,
          sheet,
          coverSource: { kind: 'upload' },
        }),
      );

      const res = await fetch(`${BOOKING_API_BASE}/api/admin/profiles/publish`, {
        method: 'POST',
        headers: { 'X-Studio-Passcode': studioPasscode },
        body: formData,
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'Could not publish client profile link');
      }
      const data = (await res.json()) as Omit<PublishClientProfileResult, 'mode'>;
      return { ...data, mode: 'live' };
    }

    let coverSource:
      | { kind: 'none' }
      | { kind: 'keep' }
      | { kind: 'static'; url: string }
      | { kind: 'r2'; key: string };

    if (!coverSlot) {
      coverSource = { kind: 'none' };
    } else if (coverSlot.r2Key) {
      coverSource = { kind: 'r2', key: coverSlot.r2Key };
    } else if (coverSlot.staticUrl || coverSlot.url.startsWith('/')) {
      coverSource = { kind: 'static', url: coverSlot.staticUrl || coverSlot.url };
    } else if (existingToken) {
      coverSource = { kind: 'keep' };
    } else {
      coverSource = { kind: 'none' };
    }

    const res = await fetch(`${BOOKING_API_BASE}/api/admin/profiles/publish`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Studio-Passcode': studioPasscode,
      },
      body: JSON.stringify({
        existingToken,
        sheet,
        coverSource,
      }),
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not publish client profile link');
    }
    const data = (await res.json()) as Omit<PublishClientProfileResult, 'mode'>;
    return { ...data, mode: 'live' };
  }

  // Local preview mode fallback
  const existingMap = readLocalPublishedProfiles();
  const prev = existingToken ? existingMap[existingToken] : undefined;
  const slugName = (sheet.clientName || 'client')
    .trim()
    .toLowerCase()
    .split(/\s+/)[0]
    ?.replace(/[^a-z0-9]/g, '');
  const token =
    prev?.token ||
    `${slugName || 'profile'}-${Math.random().toString(16).slice(2, 14).padEnd(12, '0')}`;
  const nowIso = new Date().toISOString();
  let coverPhotoUrl: string | null = null;
  if (coverSlot?.file) {
    coverPhotoUrl = (await createMediumPreviewDataUrl(coverSlot.file)) ?? null;
  } else if (coverSlot?.staticUrl || coverSlot?.url.startsWith('/')) {
    coverPhotoUrl = coverSlot.staticUrl || coverSlot.url;
  } else if (coverSlot?.url.startsWith('data:')) {
    coverPhotoUrl = coverSlot.url;
  } else if (coverSlot && prev?.coverPhotoUrl) {
    coverPhotoUrl = prev.coverPhotoUrl;
  }

  const record: PublishedClientProfileResponse = {
    token,
    publishedAt: prev?.publishedAt ?? nowIso,
    updatedAt: nowIso,
    sheet: {
      ...sheet,
      clientNotes: undefined,
      bookingId: undefined,
      publishedToken: token,
      publishedAt: prev?.publishedAt ?? nowIso,
      updatedAt: nowIso,
    },
    coverPhotoUrl,
  };
  existingMap[token] = record;
  writeLocalPublishedProfiles(existingMap);

  return {
    token,
    url: `${window.location.origin}/profile?id=${encodeURIComponent(token)}`,
    publishedAt: record.publishedAt,
    updatedAt: record.updatedAt,
    updated: Boolean(prev),
    mode: 'preview',
  };
}

export async function revokePublishedClientProfile(
  token: string,
  studioPasscode: string,
): Promise<{ mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/profiles/${encodeURIComponent(token)}`,
      {
        method: 'DELETE',
        headers: { 'X-Studio-Passcode': studioPasscode },
      },
    );
    if (!res.ok && res.status !== 404) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not unpublish client link');
    }
    return { mode: 'live' };
  }

  const map = readLocalPublishedProfiles();
  delete map[token];
  writeLocalPublishedProfiles(map);
  return { mode: 'preview' };
}

export async function fetchPublishedClientProfile(
  token: string,
): Promise<PublishedClientProfileResponse> {
  if (!token.trim()) {
    throw new Error('Missing Color Profile link token.');
  }
  if (BOOKING_API_BASE) {
    const res = await fetch(`${BOOKING_API_BASE}/api/profiles/${encodeURIComponent(token)}`);
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(
        errData.error || 'This Personal Color Profile link is unavailable or was removed.',
      );
    }
    return (await res.json()) as PublishedClientProfileResponse;
  }

  const map = readLocalPublishedProfiles();
  const found = map[token];
  if (!found) {
    throw new Error('This Personal Color Profile link is unavailable or was removed.');
  }
  return found;
}

// ============================================================================
// GIFT A COLOR ANALYSIS SESSION (Checkout, Verify, Validate, Redeem & Studio)
// ============================================================================

function readLocalGifts(): GiftCertificateRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_GIFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GiftCertificateRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalGifts(gifts: GiftCertificateRecord[]) {
  try {
    localStorage.setItem(LOCAL_GIFTS_KEY, JSON.stringify(gifts));
  } catch {
    // Ignore localStorage quota limits in preview mode
  }
}

function generateLocalGiftCode(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `WRG-${out.slice(0, 4)}-${out.slice(4, 8)}`;
}

export interface CreateGiftCheckoutInput {
  buyerName: string;
  buyerEmail: string;
  recipientName: string;
  recipientEmail?: string;
  deliveryMethod: GiftDeliveryMethod;
  personalMessage?: string;
}

export interface CreateGiftCheckoutResult {
  mode: 'live' | 'preview';
  checkoutUrl?: string;
  gift?: GiftCertificateRecord;
}

export async function createGiftCheckout(
  input: CreateGiftCheckoutInput,
): Promise<CreateGiftCheckoutResult> {
  if (BOOKING_API_BASE) {
    const res = await fetch(`${BOOKING_API_BASE}/api/gifts/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...input,
        returnOrigin: window.location.origin,
      }),
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not start Stripe checkout for your gift.');
    }
    const data = (await res.json()) as { checkoutUrl: string };
    return { mode: 'live', checkoutUrl: data.checkoutUrl };
  }

  // Local preview mode fallback
  const nowIso = new Date().toISOString();
  const gift: GiftCertificateRecord = {
    id: `gift-${Date.now()}`,
    code: generateLocalGiftCode(),
    createdAt: nowIso,
    updatedAt: nowIso,
    status: 'active',
    amountCents: 10000,
    stripeAmountPaidCents: 10000,
    buyerName: input.buyerName.trim(),
    buyerEmail: input.buyerEmail.trim(),
    recipientName: input.recipientName.trim(),
    recipientEmail: input.recipientEmail?.trim() || undefined,
    deliveryMethod: input.deliveryMethod,
    personalMessage: input.personalMessage?.trim() || undefined,
    buyerEmailSent: false,
    recipientEmailSent: false,
  };
  writeLocalGifts([gift, ...readLocalGifts()]);
  return { mode: 'preview', gift };
}

export async function verifyGiftCheckoutSession(sessionId: string): Promise<VerifiedGiftPurchase> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/gifts/verify?session_id=${encodeURIComponent(sessionId)}`,
    );
    if (!res.ok) {
      return { status: 'unknown' };
    }
    return (await res.json()) as VerifiedGiftPurchase;
  }

  const found = readLocalGifts().find((g) => g.id === sessionId || g.code === sessionId);
  if (!found) return { status: 'unknown' };
  return {
    status: found.status,
    code: found.code,
    buyerName: found.buyerName,
    recipientName: found.recipientName,
    recipientEmail: found.recipientEmail,
    deliveryMethod: found.deliveryMethod,
    personalMessage: found.personalMessage,
    recipientEmailSent: false,
    redeemUrl: `${window.location.origin}/?gift=${encodeURIComponent(found.code)}#book`,
  };
}

export async function validateGiftCode(code: string): Promise<ValidatedGiftInfo> {
  const cleaned = code.trim();
  if (!cleaned) {
    throw new Error('Please enter your gift code.');
  }

  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/gifts/validate?code=${encodeURIComponent(cleaned)}`,
    );
    const data = (await res.json().catch(() => ({}))) as Partial<ValidatedGiftInfo> & {
      error?: string;
    };
    if (!res.ok || !data.valid || !data.code) {
      throw new Error(data.error || 'That gift code is not valid or has already been redeemed.');
    }
    return data as ValidatedGiftInfo;
  }

  const normalized = cleaned.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const found = readLocalGifts().find(
    (g) => g.code.toUpperCase().replace(/[^A-Z0-9]/g, '') === normalized,
  );
  if (!found || found.status !== 'active') {
    throw new Error(
      found?.status === 'redeemed'
        ? 'This gift certificate has already been redeemed.'
        : 'We could not find an active gift certificate with that code.',
    );
  }
  return {
    valid: true,
    code: found.code,
    buyerName: found.buyerName,
    recipientName: found.recipientName,
    recipientEmail: found.recipientEmail,
    personalMessage: found.personalMessage,
  };
}

export interface RedeemGiftBookingInput {
  giftCode: string;
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  timezone: string;
  naturalHairStatus?: NaturalHairStatus;
  naturalHairDetail?: string;
  notes: string;
  headshots: [File, File, File];
}

export interface RedeemGiftBookingResult {
  mode: 'live' | 'preview';
  booking: {
    id: string;
    date: string;
    time: string;
    timezone: string;
    clientName: string;
    videoRoomUrl?: string;
    giftCode?: string;
    giftedByName?: string;
  };
}

export async function redeemGiftForBooking(
  input: RedeemGiftBookingInput,
): Promise<RedeemGiftBookingResult> {
  if (BOOKING_API_BASE) {
    const formData = new FormData();
    formData.append('giftCode', input.giftCode.trim());
    formData.append('name', input.name.trim());
    formData.append('email', input.email.trim());
    formData.append('phone', input.phone.trim());
    formData.append('date', input.date);
    formData.append('time', input.time);
    formData.append('timezone', input.timezone);
    if (input.naturalHairStatus) formData.append('naturalHairStatus', input.naturalHairStatus);
    if (input.naturalHairDetail?.trim()) {
      formData.append('naturalHairDetail', input.naturalHairDetail.trim());
    }
    const [gh1, gh2, gh3] = await Promise.all([
      normalizePhotoFile(input.headshots[0]),
      normalizePhotoFile(input.headshots[1]),
      normalizePhotoFile(input.headshots[2]),
    ]);
    formData.append('notes', input.notes.trim());
    formData.append('headshot_1', gh1, gh1.name);
    formData.append('headshot_2', gh2, gh2.name);
    formData.append('headshot_3', gh3, gh3.name);

    const res = await fetch(`${BOOKING_API_BASE}/api/gifts/redeem`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not redeem your gift certificate right now.');
    }
    const data = (await res.json()) as { booking: RedeemGiftBookingResult['booking'] };
    return { mode: 'live', booking: data.booking };
  }

  // Local preview mode fallback
  const gifts = readLocalGifts();
  const norm = input.giftCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const idx = gifts.findIndex((g) => g.code.toUpperCase().replace(/[^A-Z0-9]/g, '') === norm);
  if (idx === -1 || gifts[idx].status !== 'active') {
    throw new Error('This gift certificate is invalid or has already been redeemed.');
  }
  const gift = gifts[idx];
  const bookingId = `gift-book-${Date.now()}`;
  const previews = await Promise.all(
    input.headshots.map((f) => createCompactPreviewDataUrl(f)),
  );
  const newBooking: BookingRecord = {
    id: bookingId,
    createdAt: new Date().toISOString(),
    date: input.date,
    time: input.time,
    timezone: input.timezone,
    clientName: input.name.trim(),
    clientEmail: input.email.trim(),
    clientPhone: input.phone.trim(),
    naturalHairStatus: input.naturalHairStatus,
    naturalHairDetail: input.naturalHairDetail?.trim() || undefined,
    notes: input.notes.trim(),
    amountCents: 0,
    status: 'paid',
    stripeAmountPaidCents: 0,
    giftCode: gift.code,
    giftedByName: gift.buyerName,
    headshots: input.headshots.map((f, i) => ({
      key: `local-${bookingId}-${i + 1}`,
      filename: f.name,
      contentType: f.type || 'image/jpeg',
      previewUrl: previews[i],
    })),
  };
  writeLocalBookings([newBooking, ...readLocalBookings()]);
  gifts[idx] = {
    ...gift,
    status: 'redeemed',
    updatedAt: new Date().toISOString(),
    redeemedAt: new Date().toISOString(),
    redeemedBookingId: bookingId,
    redeemedByName: input.name.trim(),
    redeemedByEmail: input.email.trim(),
  };
  writeLocalGifts(gifts);
  return {
    mode: 'preview',
    booking: {
      id: bookingId,
      date: input.date,
      time: input.time,
      timezone: input.timezone,
      clientName: input.name.trim(),
      giftCode: gift.code,
      giftedByName: gift.buyerName,
    },
  };
}

export async function fetchAdminGifts(
  studioPasscode: string,
): Promise<{ gifts: GiftCertificateRecord[]; mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(`${BOOKING_API_BASE}/api/admin/gifts`, {
      headers: { 'X-Studio-Passcode': studioPasscode },
    });
    if (!res.ok) throw new Error('Could not load gift certificates');
    const data = (await res.json()) as { gifts: GiftCertificateRecord[] };
    return { gifts: data.gifts, mode: 'live' };
  }
  return { gifts: readLocalGifts(), mode: 'preview' };
}

export async function createAdminComplimentaryGift(
  input: {
    buyerName: string;
    recipientName: string;
    recipientEmail?: string;
    deliveryMethod: GiftDeliveryMethod;
    personalMessage?: string;
  },
  studioPasscode: string,
): Promise<{ gift: GiftCertificateRecord; mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(`${BOOKING_API_BASE}/api/admin/gifts/complimentary`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Studio-Passcode': studioPasscode,
      },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not issue complimentary gift certificate');
    }
    const data = (await res.json()) as { gift: GiftCertificateRecord };
    return { gift: data.gift, mode: 'live' };
  }

  const nowIso = new Date().toISOString();
  const gift: GiftCertificateRecord = {
    id: `comp-${Date.now()}`,
    code: generateLocalGiftCode(),
    createdAt: nowIso,
    updatedAt: nowIso,
    status: 'active',
    amountCents: 0,
    stripeAmountPaidCents: 0,
    isComplimentary: true,
    buyerName: input.buyerName.trim() || 'Chiara Hamilton (Wakerobin Beauty)',
    buyerEmail: '',
    recipientName: input.recipientName.trim(),
    recipientEmail: input.recipientEmail?.trim() || undefined,
    deliveryMethod: input.deliveryMethod,
    personalMessage: input.personalMessage?.trim() || undefined,
  };
  writeLocalGifts([gift, ...readLocalGifts()]);
  return { gift, mode: 'preview' };
}

export async function resendAdminGiftEmail(
  giftId: string,
  target: 'recipient' | 'buyer',
  studioPasscode: string,
): Promise<{ gift: GiftCertificateRecord; sent: boolean; mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/gifts/${encodeURIComponent(giftId)}/resend`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Studio-Passcode': studioPasscode,
        },
        body: JSON.stringify({ target }),
      },
    );
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not resend gift email');
    }
    const data = (await res.json()) as { gift: GiftCertificateRecord; sent: boolean };
    return { gift: data.gift, sent: data.sent, mode: 'live' };
  }
  const found = readLocalGifts().find((g) => g.id === giftId);
  if (!found) throw new Error('Gift not found');
  return { gift: found, sent: false, mode: 'preview' };
}

export async function refundAdminGift(
  giftId: string,
  refundStripe: boolean,
  studioPasscode: string,
): Promise<{ gift: GiftCertificateRecord; refunded: boolean; mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/gifts/${encodeURIComponent(giftId)}/refund`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Studio-Passcode': studioPasscode,
        },
        body: JSON.stringify({ refundStripe }),
      },
    );
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not refund or void gift certificate');
    }
    const data = (await res.json()) as { gift: GiftCertificateRecord; refunded: boolean };
    return { gift: data.gift, refunded: data.refunded, mode: 'live' };
  }

  const gifts = readLocalGifts();
  const idx = gifts.findIndex((g) => g.id === giftId);
  if (idx === -1) throw new Error('Gift not found');
  const updated: GiftCertificateRecord = {
    ...gifts[idx],
    status: refundStripe ? 'refunded' : 'cancelled',
    updatedAt: new Date().toISOString(),
  };
  gifts[idx] = updated;
  writeLocalGifts(gifts);
  return { gift: updated, refunded: refundStripe, mode: 'preview' };
}

export async function deleteAdminGift(
  giftId: string,
  studioPasscode: string,
): Promise<{ mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(
      `${BOOKING_API_BASE}/api/admin/gifts/${encodeURIComponent(giftId)}`,
      {
        method: 'DELETE',
        headers: { 'X-Studio-Passcode': studioPasscode },
      },
    );
    if (!res.ok && res.status !== 404) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not delete gift certificate');
    }
    return { mode: 'live' };
  }

  writeLocalGifts(readLocalGifts().filter((g) => g.id !== giftId));
  return { mode: 'preview' };
}

// ============================================================================
// STUDIO PAYMENTS DASHBOARD & REFUNDS (Stripe + KV Reconciliation)
// ============================================================================

export async function fetchAdminPayments(
  studioPasscode: string,
): Promise<AdminPaymentsResponse> {
  if (BOOKING_API_BASE) {
    const res = await fetch(`${BOOKING_API_BASE}/api/admin/payments`, {
      headers: { 'X-Studio-Passcode': studioPasscode },
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not load payments from Stripe');
    }
    const data = (await res.json()) as Omit<AdminPaymentsResponse, 'mode'>;
    return { ...data, mode: 'live' };
  }

  // Local offline preview synthesis from stored bookings & gifts
  const bookings = readLocalBookings();
  const gifts = readLocalGifts();
  const estimateFee = (cents: number) => (cents > 0 ? Math.round(cents * 0.029 + 30) : 0);

  const bookingTxs: AdminPaymentTransaction[] = bookings
    .filter((b) => !b.giftCode && (b.stripeAmountPaidCents ?? b.amountCents) > 0)
    .map((b) => {
      const amount = b.stripeAmountPaidCents ?? b.amountCents;
      const fee = estimateFee(amount);
      return {
        id: `preview_ch_${b.id}`,
        paymentIntentId: `preview_pi_${b.id}`,
        createdAt: b.createdAt,
        status: 'succeeded',
        category: 'consultation',
        livemode: false,
        currency: 'usd',
        amountCents: amount,
        refundedCents: 0,
        refundableCents: amount,
        feeCents: fee,
        netCents: amount - fee,
        discountCents: 0,
        customerName: b.clientName,
        customerEmail: b.clientEmail,
        description: `1-Hour Virtual Color Analysis (${b.date})`,
        paymentMethodLabel: 'Visa •••• 4242',
        stripeDashboardUrl: 'https://dashboard.stripe.com/test/payments',
        balanceStatus: 'available',
        bookingId: b.id,
        bookingActive: true,
        sessionDate: b.date,
        sessionTime: b.time,
      };
    });

  const giftTxs: AdminPaymentTransaction[] = gifts
    .filter((g) => !g.isComplimentary && (g.stripeAmountPaidCents ?? g.amountCents) > 0)
    .map((g) => {
      const amount = g.stripeAmountPaidCents ?? g.amountCents;
      const fee = estimateFee(amount);
      const isRefunded = g.status === 'refunded';
      return {
        id: `preview_ch_${g.id}`,
        paymentIntentId: `preview_pi_${g.id}`,
        createdAt: g.createdAt,
        status: isRefunded ? 'refunded' : 'succeeded',
        category: 'gift',
        livemode: false,
        currency: 'usd',
        amountCents: amount,
        refundedCents: isRefunded ? amount : 0,
        refundableCents: isRefunded ? 0 : amount,
        feeCents: fee,
        netCents: isRefunded ? -fee : amount - fee,
        discountCents: 0,
        customerName: g.buyerName,
        customerEmail: g.buyerEmail,
        description: `Gift Certificate for ${g.recipientName}`,
        paymentMethodLabel: 'Apple Pay · Visa •••• 4242',
        stripeDashboardUrl: 'https://dashboard.stripe.com/test/payments',
        balanceStatus: 'available',
        giftId: g.id,
        giftCode: g.code,
        giftStatus: g.status,
        recipientName: g.recipientName,
      };
    });

  const transactions = [...bookingTxs, ...giftTxs].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const availableCents = transactions.reduce((sum, t) => sum + t.netCents, 0);
  const unredeemedPaidGifts = gifts.filter(
    (g) => g.status === 'active' && !g.isComplimentary && (g.stripeAmountPaidCents ?? g.amountCents) > 0,
  );

  return {
    mode: 'preview',
    stripeConfigured: false,
    livemode: false,
    stripeDashboardBaseUrl: 'https://dashboard.stripe.com/test',
    syncedAt: new Date().toISOString(),
    balance: { availableCents: Math.max(0, availableCents), pendingCents: 0, currency: 'usd' },
    payouts: [],
    transactions,
    studioCounts: {
      activeBookingsCount: bookings.length,
      unredeemedGiftsCount: unredeemedPaidGifts.length,
      unredeemedGiftsValueCents: unredeemedPaidGifts.reduce(
        (sum, g) => sum + (g.stripeAmountPaidCents ?? g.amountCents),
        0,
      ),
      redeemedGiftsCount: gifts.filter((g) => g.status === 'redeemed').length,
      complimentaryGiftsCount: gifts.filter((g) => Boolean(g.isComplimentary) && g.status !== 'cancelled').length,
      promoFreeBookingsCount: bookings.filter((b) => !b.giftCode && b.stripeAmountPaidCents === 0).length,
    },
  };
}

export async function refundAdminPayment(
  input: {
    paymentIntentId?: string;
    chargeId?: string;
    amountCents?: number;
    reason?: 'requested_by_customer' | 'duplicate' | 'fraudulent';
    idempotencyKey?: string;
    giftId?: string;
  },
  studioPasscode: string,
): Promise<{ ok: true; refundId?: string; amountCents?: number; status?: string; mode: 'live' | 'preview' }> {
  if (BOOKING_API_BASE) {
    const res = await fetch(`${BOOKING_API_BASE}/api/admin/payments/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Studio-Passcode': studioPasscode,
      },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Could not process Stripe refund');
    }
    const data = (await res.json()) as {
      refundId?: string;
      amountCents?: number;
      status?: string;
    };
    return { ok: true, ...data, mode: 'live' };
  }

  return {
    ok: true,
    refundId: `preview_re_${Date.now()}`,
    amountCents: input.amountCents,
    status: 'succeeded',
    mode: 'preview',
  };
}
