import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  CalendarOff,
  CalendarPlus,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Gift,
  Link2,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { getColorTypeBySlug } from '@/data/colorTypes';
import {
  ALL_HOUR_SLOTS,
  CANCELLATION_WINDOW_HOURS,
  DEFAULT_AVAILABILITY,
  HEADSHOT_SLOT_META,
  PHOTO_REQUEST_REASONS,
  STUDIO_TIMEZONE_OPTIONS,
  WEEKDAY_NAMES,
  downloadBookingIcsFile,
  formatDateKey,
  formatDisplayDate,
  formatTime24To12,
  getHoursUntilBooking,
  getTimezoneShortLabel,
  type AvailabilityConfig,
  type BookingRecord,
  type GiftCertificateRecord,
  type GiftDeliveryMethod,
  type NaturalHairStatus,
  type WeekdayIndex,
} from '@/data/booking';
import {
  isHeicFile,
  isSupportedImageUpload,
  normalizePhotoFiles,
} from '@/app/utils/normalizePhotoFile';
import {
  buildClientProfileShareUrl,
  cancelAdminManualClientCall,
  createAdminComplimentaryGift,
  deleteAdminBooking,
  deleteAdminGift,
  fetchAdminBookings,
  fetchAdminGifts,
  fetchAdminPhotoBlobUrl,
  fetchPublicAvailability,
  isLiveBookingApiEnabled,
  refundAdminGift,
  requestClientBetterPhotos,
  rescheduleAdminBooking,
  resendAdminGiftEmail,
  saveAdminAvailability,
  scheduleAdminManualClientCall,
} from '@/app/utils/bookingApi';

import {
  hasUnpublishedProfileChanges,
  type ClientPhotoSlot,
  type ManualClientRecord,
} from '@/data/sheetDefaults';

const BOOKING_PHOTO_LABELS: Array<{ label: string; shortLabel: string }> = [
  { label: '1 · Natural Daylight', shortLabel: 'Daylight' },
  { label: '2 · Hair Pulled Back', shortLabel: 'Hair Back' },
  { label: '3 · Close-Up Features', shortLabel: 'Close-Up' },
];

/** 30-minute increments from 7:00 AM through 9:30 PM for flexible manual client virtual calls */
const MANUAL_CALL_TIME_OPTIONS: string[] = Array.from({ length: 30 }, (_, i) => {
  const totalMinutes = 7 * 60 + i * 30;
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
});

function getDefaultManualCallDate(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return formatDateKey(tomorrow);
}

function formatHoursRemaining(hoursLeft: number): string {
  if (hoursLeft <= 0) return 'Session time passed';
  if (hoursLeft >= 48) {
    const days = Math.floor(hoursLeft / 24);
    const remH = Math.round(hoursLeft % 24);
    return remH > 0 ? `${days}d ${remH}h left` : `${days}d left`;
  }
  return `${Math.max(1, Math.round(hoursLeft))}h left`;
}

function formatShortUpdated(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export interface CreateManualClientFormInput {
  clientName: string;
  naturalHairStatus?: NaturalHairStatus;
  naturalHairDetail?: string;
  clientNotes?: string;
  files: File[];
}

interface StudioScheduleProps {
  studioPasscode: string;
  onToast: (msg: string) => void;
  onLoadBookingIntoStudio: (booking: BookingRecord, photos: ClientPhotoSlot[]) => void;
  initialPhotoRequestBookingId?: string | null;
  onClearInitialPhotoRequest?: () => void;
  manualClients: ManualClientRecord[];
  loadingManualClients: boolean;
  activeClientId: string;
  manualPhotoUrls: Record<string, string>;
  onOpenManualClient: (client: ManualClientRecord, targetTab: 'drape' | 'build') => Promise<void> | void;
  onCreateManualClient: (input: CreateManualClientFormInput) => Promise<void>;
  onDeleteManualClient: (clientId: string) => Promise<void>;
  onManualClientUpdated: (client: ManualClientRecord) => void;
  onRefreshManualClients: () => Promise<void>;
}

export function StudioSchedule({
  studioPasscode,
  onToast,
  onLoadBookingIntoStudio,
  initialPhotoRequestBookingId,
  onClearInitialPhotoRequest,
  manualClients,
  loadingManualClients,
  activeClientId,
  manualPhotoUrls,
  onOpenManualClient,
  onCreateManualClient,
  onDeleteManualClient,
  onManualClientUpdated,
  onRefreshManualClients,
}: StudioScheduleProps) {
  const [config, setConfig] = useState<AvailabilityConfig>(DEFAULT_AVAILABILITY);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [gifts, setGifts] = useState<GiftCertificateRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Gift certificate Studio management state
  const [showIssueGift, setShowIssueGift] = useState(false);
  const [compBuyerName, setCompBuyerName] = useState('Chiara Hamilton');
  const [compRecipientName, setCompRecipientName] = useState('');
  const [compRecipientEmail, setCompRecipientEmail] = useState('');
  const [compEmailRecipient, setCompEmailRecipient] = useState(true);
  const [compPersonalMessage, setCompPersonalMessage] = useState('');
  const [issuingGift, setIssuingGift] = useState(false);
  const [resendingGiftKey, setResendingGiftKey] = useState<string | null>(null);
  const [confirmRefundGiftId, setConfirmRefundGiftId] = useState<string | null>(null);
  const [refundingGiftId, setRefundingGiftId] = useState<string | null>(null);
  const [confirmDeleteGiftId, setConfirmDeleteGiftId] = useState<string | null>(null);
  const [deletingGiftId, setDeletingGiftId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadingPhotoId, setLoadingPhotoId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancelRefundMode, setCancelRefundMode] = useState<'refund' | 'no-refund'>('no-refund');
  const [cancelNotifyClient, setCancelNotifyClient] = useState<boolean>(true);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>('');
  const [rescheduleTime, setRescheduleTime] = useState<string>('');
  const [rescheduleNotifyClient, setRescheduleNotifyClient] = useState<boolean>(true);
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);

  const [photoReqId, setPhotoReqId] = useState<string | null>(null);
  const [photoReqSlots, setPhotoReqSlots] = useState<number[]>([1, 2, 3]);
  const [photoReqReasons, setPhotoReqReasons] = useState<string[]>([
    PHOTO_REQUEST_REASONS[0],
    PHOTO_REQUEST_REASONS[1],
  ]);
  const [photoReqNote, setPhotoReqNote] = useState<string>('');
  const [sendingPhotoReqId, setSendingPhotoReqId] = useState<string | null>(null);
  const [lastPhotoReqUrl, setLastPhotoReqUrl] = useState<Record<string, string>>({});

  const [resolvedThumbnails, setResolvedThumbnails] = useState<Record<string, string>>({});

  // Manual client quick-add & delete state
  const [showAddManual, setShowAddManual] = useState(false);
  const [newManualName, setNewManualName] = useState('');
  const [newManualHairStatus, setNewManualHairStatus] = useState<NaturalHairStatus | ''>('');
  const [newManualHairDetail, setNewManualHairDetail] = useState('');
  const [newManualNotes, setNewManualNotes] = useState('');
  const [newManualFiles, setNewManualFiles] = useState<Array<{ file: File; previewUrl: string }>>(
    [],
  );
  const [creatingManual, setCreatingManual] = useState(false);
  const [openingManualId, setOpeningManualId] = useState<string | null>(null);
  const [confirmDeleteManualId, setConfirmDeleteManualId] = useState<string | null>(null);
  const [deletingManualId, setDeletingManualId] = useState<string | null>(null);

  // Manual client virtual call scheduling state
  const [scheduleCallManualId, setScheduleCallManualId] = useState<string | null>(null);
  const [manualCallDate, setManualCallDate] = useState<string>(getDefaultManualCallDate);
  const [manualCallTime, setManualCallTime] = useState<string>('10:00');
  const [manualCallEmail, setManualCallEmail] = useState<string>('');
  const [manualCallSendInvite, setManualCallSendInvite] = useState<boolean>(true);
  const [schedulingManualCallId, setSchedulingManualCallId] = useState<string | null>(null);
  const [confirmCancelCallId, setConfirmCancelCallId] = useState<string | null>(null);
  const [cancelCallNotify, setCancelCallNotify] = useState<boolean>(true);
  const [cancellingManualCallId, setCancellingManualCallId] = useState<string | null>(null);

  const manualFormPreviewsRef = useRef<Set<string>>(new Set());

  const openManualCallScheduler = (client: ManualClientRecord) => {
    setConfirmDeleteManualId(null);
    setConfirmCancelCallId(null);
    setScheduleCallManualId(client.id);
    setManualCallDate(client.scheduledCall?.date ?? getDefaultManualCallDate());
    setManualCallTime(client.scheduledCall?.time ?? '10:00');
    const savedEmail = client.scheduledCall?.clientEmail ?? '';
    setManualCallEmail(savedEmail);
    setManualCallSendInvite(true);
  };

  const handleSubmitManualCallSchedule = async (
    e: React.FormEvent,
    client: ManualClientRecord,
  ) => {
    e.preventDefault();
    if (!manualCallDate || !manualCallTime) {
      onToast('Select both a date and time for the virtual call');
      return;
    }
    const trimmedEmail = manualCallEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      onToast('Enter a valid email address or leave email blank');
      return;
    }

    setSchedulingManualCallId(client.id);
    try {
      const res = await scheduleAdminManualClientCall(
        client.id,
        {
          date: manualCallDate,
          time: manualCallTime,
          timezone: config.timezone,
          clientEmail: trimmedEmail || undefined,
          sendInvite: Boolean(trimmedEmail) && manualCallSendInvite,
        },
        studioPasscode,
      );
      onManualClientUpdated(res.client);
      setScheduleCallManualId(null);
      const labelName = client.sheet.clientName?.trim() || 'client';
      if (res.emailSent) {
        onToast(
          res.rescheduled
            ? `Rescheduled call for ${labelName} & emailed updated video link + .ics`
            : `Scheduled call for ${labelName} & emailed video link + .ics`,
        );
      } else if (res.hasVideoRoom) {
        onToast(
          res.rescheduled
            ? `Updated call & video room for ${labelName} — ready to copy link`
            : `Video room ready for ${labelName} — copy client link or download .ics`,
        );
      } else {
        onToast(`Saved call time for ${labelName}`);
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not schedule virtual call');
    } finally {
      setSchedulingManualCallId(null);
    }
  };

  const handleConfirmCancelManualCall = async (client: ManualClientRecord) => {
    setCancellingManualCallId(client.id);
    try {
      const res = await cancelAdminManualClientCall(
        client.id,
        { notifyClient: Boolean(client.scheduledCall?.clientEmail) && cancelCallNotify },
        studioPasscode,
      );
      onManualClientUpdated(res.client);
      setConfirmCancelCallId(null);
      const labelName = client.sheet.clientName?.trim() || 'client';
      onToast(
        res.emailSent
          ? `Cancelled call for ${labelName}, closed video room & emailed cancellation`
          : `Cancelled virtual call for ${labelName} & closed video room`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not cancel virtual call');
    } finally {
      setCancellingManualCallId(null);
    }
  };

  useEffect(() => {
    const owned = manualFormPreviewsRef.current;
    return () => {
      owned.forEach((u) => URL.revokeObjectURL(u));
      owned.clear();
    };
  }, []);

  const clearNewManualForm = () => {
    manualFormPreviewsRef.current.forEach((u) => URL.revokeObjectURL(u));
    manualFormPreviewsRef.current.clear();
    setNewManualName('');
    setNewManualHairStatus('');
    setNewManualHairDetail('');
    setNewManualNotes('');
    setNewManualFiles([]);
    setShowAddManual(false);
  };

  const handleAddManualFormFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawIncoming = Array.from(e.target.files ?? []).filter(isSupportedImageUpload);
    e.target.value = '';
    if (rawIncoming.length === 0) return;

    if (rawIncoming.some((f) => isHeicFile(f, f.name))) {
      onToast('Converting iPhone HEIC photo to JPEG…');
    }

    const incoming = await normalizePhotoFiles(rawIncoming, {
      maxSide: 2048,
      quality: 0.92,
      onError: (err) => onToast(err.message),
    });
    if (incoming.length === 0) return;

    setNewManualFiles((prev) => {
      const remaining = Math.max(0, 3 - prev.length);
      const picked = incoming.slice(0, remaining).map((file) => {
        const previewUrl = URL.createObjectURL(file);
        manualFormPreviewsRef.current.add(previewUrl);
        return { file, previewUrl };
      });
      return [...prev, ...picked];
    });
  };

  const handleRemoveManualFormFile = (idx: number) => {
    setNewManualFiles((prev) => {
      const target = prev[idx];
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        manualFormPreviewsRef.current.delete(target.previewUrl);
      }
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmitNewManualClient = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newManualName.trim();
    if (!trimmedName) {
      onToast('Enter a client name first');
      return;
    }
    setCreatingManual(true);
    try {
      await onCreateManualClient({
        clientName: trimmedName,
        naturalHairStatus: newManualHairStatus || undefined,
        naturalHairDetail: newManualHairDetail.trim() || undefined,
        clientNotes: newManualNotes.trim() || undefined,
        files: newManualFiles.map((item) => item.file),
      });
      clearNewManualForm();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not create manual client');
    } finally {
      setCreatingManual(false);
    }
  };

  const handleOpenManualCard = async (
    client: ManualClientRecord,
    targetTab: 'drape' | 'build',
  ) => {
    setOpeningManualId(client.id);
    try {
      await onOpenManualClient(client, targetTab);
    } finally {
      setOpeningManualId(null);
    }
  };

  const handleConfirmDeleteManual = async (clientId: string) => {
    setDeletingManualId(clientId);
    try {
      await onDeleteManualClient(clientId);
      setConfirmDeleteManualId(null);
    } finally {
      setDeletingManualId(null);
    }
  };

  const today = useMemo(() => new Date(), []);
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());

  const liveMode = isLiveBookingApiEnabled();

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [availRes, bookingsRes, giftsRes] = await Promise.all([
        fetchPublicAvailability(),
        fetchAdminBookings(studioPasscode),
        fetchAdminGifts(studioPasscode).catch(() => ({ gifts: [] as GiftCertificateRecord[] })),
      ]);
      setConfig(availRes.config);
      setBookings(bookingsRes.bookings);
      setGifts(giftsRes.gifts);

      // Resolve inline previews immediately
      const map: Record<string, string> = {};
      for (const b of bookingsRes.bookings) {
        for (const h of b.headshots) {
          if (h.previewUrl) map[h.key] = h.previewUrl;
        }
      }
      setResolvedThumbnails((prev) => ({ ...prev, ...map }));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not load schedule');
    } finally {
      setLoading(false);
    }
  }, [studioPasscode, onToast]);

  const activeGiftCount = useMemo(
    () => gifts.filter((g) => g.status === 'active').length,
    [gifts],
  );

  const resetComplimentaryGiftForm = () => {
    setCompBuyerName('Chiara Hamilton');
    setCompRecipientName('');
    setCompRecipientEmail('');
    setCompEmailRecipient(true);
    setCompPersonalMessage('');
    setShowIssueGift(false);
  };

  const handleIssueComplimentaryGift = async (e: React.FormEvent) => {
    e.preventDefault();
    const recipientName = compRecipientName.trim();
    if (!recipientName) {
      onToast('Enter the recipient’s name first');
      return;
    }
    const recipientEmail = compRecipientEmail.trim();
    if (recipientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      onToast('Enter a valid recipient email or leave email blank');
      return;
    }
    const deliveryMethod: GiftDeliveryMethod =
      recipientEmail && compEmailRecipient ? 'email_recipient' : 'buyer_only';

    setIssuingGift(true);
    try {
      const res = await createAdminComplimentaryGift(
        {
          buyerName: compBuyerName.trim() || 'Chiara Hamilton',
          recipientName,
          recipientEmail: recipientEmail || undefined,
          deliveryMethod,
          personalMessage: compPersonalMessage.trim() || undefined,
        },
        studioPasscode,
      );
      setGifts((prev) => [res.gift, ...prev.filter((g) => g.id !== res.gift.id)]);
      resetComplimentaryGiftForm();
      onToast(
        res.gift.recipientEmailSent
          ? `Issued gift ${res.gift.code} for ${res.gift.recipientName} & emailed invitation`
          : `Issued complimentary gift ${res.gift.code} for ${res.gift.recipientName} — copy link anytime`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not issue complimentary gift');
    } finally {
      setIssuingGift(false);
    }
  };

  const handleResendGift = async (gift: GiftCertificateRecord, target: 'recipient' | 'buyer') => {
    const busyKey = `${gift.id}:${target}`;
    setResendingGiftKey(busyKey);
    try {
      const res = await resendAdminGiftEmail(gift.id, target, studioPasscode);
      setGifts((prev) => prev.map((item) => (item.id === gift.id ? res.gift : item)));
      onToast(
        res.sent
          ? target === 'recipient'
            ? `Resent gift invitation (${gift.code}) to ${gift.recipientEmail}`
            : `Resent buyer receipt & certificate copy to ${gift.buyerEmail}`
          : 'Preview mode — email delivery activates on live Worker',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not resend gift email');
    } finally {
      setResendingGiftKey(null);
    }
  };

  const handleRefundOrVoidGift = async (gift: GiftCertificateRecord, refundStripe: boolean) => {
    setRefundingGiftId(gift.id);
    try {
      const res = await refundAdminGift(gift.id, refundStripe, studioPasscode);
      setGifts((prev) => prev.map((item) => (item.id === gift.id ? res.gift : item)));
      setConfirmRefundGiftId(null);
      onToast(
        res.refunded
          ? `Refunded ${gift.code} via Stripe & voided gift certificate`
          : `Voided gift certificate ${gift.code}`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not refund or void gift certificate');
    } finally {
      setRefundingGiftId(null);
    }
  };

  const handleDeleteGift = async (gift: GiftCertificateRecord) => {
    setDeletingGiftId(gift.id);
    try {
      await deleteAdminGift(gift.id, studioPasscode);
      setGifts((prev) => prev.filter((item) => item.id !== gift.id));
      setConfirmDeleteGiftId(null);
      onToast(`Removed gift certificate ${gift.code}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not delete gift certificate');
    } finally {
      setDeletingGiftId(null);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // If Chiara jumped here from Color Demos ("Request Better Photos"), open that booking's panel
  useEffect(() => {
    if (!initialPhotoRequestBookingId || bookings.length === 0) return;
    const target = bookings.find((b) => b.id === initialPhotoRequestBookingId);
    if (target) {
      setConfirmCancelId(null);
      setRescheduleId(null);
      setPhotoReqId(target.id);
      setPhotoReqSlots([1, 2, 3]);
      setPhotoReqReasons([PHOTO_REQUEST_REASONS[0], PHOTO_REQUEST_REASONS[1]]);
      setPhotoReqNote('');
      onClearInitialPhotoRequest?.();
      window.setTimeout(() => {
        document
          .getElementById(`booking-card-${target.id}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    }
  }, [initialPhotoRequestBookingId, bookings, onClearInitialPhotoRequest]);

  const toggleWeeklySlot = (weekday: WeekdayIndex, time24: string) => {
    setConfig((prev) => {
      const current = prev.weeklySlots[weekday] ?? [];
      const nextDay = current.includes(time24)
        ? current.filter((t) => t !== time24)
        : [...current, time24].sort();
      return {
        ...prev,
        weeklySlots: {
          ...prev.weeklySlots,
          [weekday]: nextDay,
        },
      };
    });
  };

  const clearWeekday = (weekday: WeekdayIndex) => {
    setConfig((prev) => ({
      ...prev,
      weeklySlots: {
        ...prev.weeklySlots,
        [weekday]: [],
      },
    }));
  };

  const toggleBlockedDate = (dateKey: string) => {
    setConfig((prev) => {
      const exists = prev.blockedDates.includes(dateKey);
      const next = exists
        ? prev.blockedDates.filter((d) => d !== dateKey)
        : [...prev.blockedDates, dateKey].sort();
      return { ...prev, blockedDates: next };
    });
  };

  const handleSaveAvailability = async () => {
    setSaving(true);
    try {
      const res = await saveAdminAvailability(config, studioPasscode);
      onToast(
        res.mode === 'live'
          ? 'Saved availability to live booking calendar'
          : 'Saved availability (updates local /#book calendar immediately)',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save availability');
    } finally {
      setSaving(false);
    }
  };

  const openCancelPanel = (booking: BookingRecord) => {
    const hoursLeft = getHoursUntilBooking(booking.date, booking.time, booking.timezone);
    const eligibleForRefund =
      booking.status === 'paid' &&
      hoursLeft >= CANCELLATION_WINDOW_HOURS &&
      booking.stripeAmountPaidCents !== 0;

    setRescheduleId(null);
    setPhotoReqId(null);
    setConfirmCancelId(booking.id);
    setCancelRefundMode(eligibleForRefund ? 'refund' : 'no-refund');
    setCancelNotifyClient(true);
    setCancelReason('');
  };

  const openReschedulePanel = (booking: BookingRecord) => {
    setConfirmCancelId(null);
    setPhotoReqId(null);
    setRescheduleId(booking.id);
    setRescheduleDate(booking.date);
    setRescheduleTime('');
    setRescheduleNotifyClient(true);
  };

  const openPhotoReqPanel = (booking: BookingRecord) => {
    setConfirmCancelId(null);
    setRescheduleId(null);
    setPhotoReqId(booking.id);
    setPhotoReqSlots(
      booking.photoRequest?.requestedSlots?.length
        ? booking.photoRequest.requestedSlots
        : [1, 2, 3],
    );
    setPhotoReqReasons(
      booking.photoRequest?.reasons?.length
        ? booking.photoRequest.reasons
        : [PHOTO_REQUEST_REASONS[0], PHOTO_REQUEST_REASONS[1]],
    );
    setPhotoReqNote(booking.photoRequest?.note ?? '');
  };

  const togglePhotoReqSlot = (slot: number) => {
    setPhotoReqSlots((prev) => {
      if (prev.includes(slot)) {
        return prev.length > 1 ? prev.filter((s) => s !== slot) : prev;
      }
      return [...prev, slot].sort((a, b) => a - b);
    });
  };

  const togglePhotoReqReason = (reason: string) => {
    setPhotoReqReasons((prev) =>
      prev.includes(reason) ? prev.filter((r) => r !== reason) : [...prev, reason],
    );
  };

  const handleSendPhotoRequest = async (booking: BookingRecord) => {
    if (photoReqSlots.length === 0) {
      onToast('Select at least one photo slot to request');
      return;
    }
    setSendingPhotoReqId(booking.id);
    try {
      const res = await requestClientBetterPhotos(booking.id, studioPasscode, {
        slots: photoReqSlots,
        reasons: photoReqReasons,
        note: photoReqNote,
      });
      setBookings((prev) => prev.map((item) => (item.id === booking.id ? res.booking : item)));
      setLastPhotoReqUrl((prev) => ({ ...prev, [booking.id]: res.uploadUrl }));
      setPhotoReqId(null);
      onToast(
        res.emailSent
          ? `Sent photo update request & upload form link to ${booking.clientName}`
          : `Created private photo upload link for ${booking.clientName} (use Copy Upload Link to share)`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not send photo request');
    } finally {
      setSendingPhotoReqId(null);
    }
  };

  const handleCancelBooking = async (booking: BookingRecord) => {
    setCancellingId(booking.id);
    try {
      const wantsRefund = cancelRefundMode === 'refund';
      const res = await deleteAdminBooking(booking.id, studioPasscode, {
        refund: wantsRefund,
        notifyClient: cancelNotifyClient,
        reason: cancelReason,
      });
      setBookings((prev) => prev.filter((item) => item.id !== booking.id));
      setConfirmCancelId(null);
      setCancelReason('');

      const parts: string[] = [`Cancelled ${booking.clientName}`];
      if (wantsRefund) {
        if (res.alreadyZero) {
          parts.push('$0 promo checkout (no Stripe charge to refund)');
        } else if (res.alreadyRefunded) {
          parts.push('already refunded in Stripe');
        } else if (res.refunded) {
          const amt = `$${((res.refundAmountCents ?? booking.amountCents) / 100).toFixed(0)}`;
          parts.push(`issued ${amt} Stripe refund`);
        }
      }
      if (res.emailSent) parts.push('emailed client');
      parts.push(`reopened ${formatDisplayDate(booking.date)} · ${formatTime24To12(booking.time)}`);
      onToast(parts.join(' · '));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  const handleRescheduleBooking = async (booking: BookingRecord) => {
    if (!rescheduleDate || !rescheduleTime) {
      onToast('Pick a new date and time slot first');
      return;
    }
    setReschedulingId(booking.id);
    try {
      const res = await rescheduleAdminBooking(booking.id, studioPasscode, {
        date: rescheduleDate,
        time: rescheduleTime,
        notifyClient: rescheduleNotifyClient,
      });
      setBookings((prev) => prev.map((item) => (item.id === booking.id ? res.booking : item)));
      setRescheduleId(null);
      setRescheduleTime('');
      onToast(
        `Rescheduled ${booking.clientName} to ${formatDisplayDate(res.booking.date)} · ${formatTime24To12(res.booking.time)}${
          res.emailSent ? ' & emailed new video link + .ics' : ''
        }`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not reschedule booking');
    } finally {
      setReschedulingId(null);
    }
  };

  const handleOpenClientInStudio = async (booking: BookingRecord) => {
    setLoadingPhotoId(booking.id);
    try {
      const updates: Record<string, string> = {};
      const loaded = await Promise.all(
        booking.headshots.map(async (photo, idx): Promise<ClientPhotoSlot | null> => {
          const existingUrl = resolvedThumbnails[photo.key];
          const url = existingUrl || (await fetchAdminPhotoBlobUrl(photo, studioPasscode));
          if (url && !existingUrl) {
            updates[photo.key] = url;
          }
          if (!url) return null;
          const meta = BOOKING_PHOTO_LABELS[idx] ?? {
            label: `${idx + 1} · Photo ${idx + 1}`,
            shortLabel: `Photo ${idx + 1}`,
          };
          return {
            id: photo.key,
            label: meta.label,
            shortLabel: meta.shortLabel,
            url,
            r2Key: photo.key,
            filename: photo.filename,
            contentType: photo.contentType,
          };
        }),
      );
      if (Object.keys(updates).length > 0) {
        setResolvedThumbnails((prev) => ({ ...prev, ...updates }));
      }
      const validPhotos = loaded.filter((p): p is ClientPhotoSlot => p !== null);
      onLoadBookingIntoStudio(booking, validPhotos);
    } finally {
      setLoadingPhotoId(null);
    }
  };

  const handleRevealBookingPhotos = async (booking: BookingRecord) => {
    setLoadingPhotoId(booking.id);
    try {
      const updates: Record<string, string> = {};
      for (const h of booking.headshots) {
        if (!resolvedThumbnails[h.key]) {
          const url = await fetchAdminPhotoBlobUrl(h, studioPasscode);
          if (url) updates[h.key] = url;
        }
      }
      if (Object.keys(updates).length > 0) {
        setResolvedThumbnails((prev) => ({ ...prev, ...updates }));
      }
    } finally {
      setLoadingPhotoId(null);
    }
  };

  const blockCalCells = useMemo(() => {
    const first = new Date(calYear, calMonth, 1);
    const startDay = first.getDay();
    const totalDays = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: Array<{ key: string | null; day: number | null; isPast: boolean }> = [];
    const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    for (let i = 0; i < startDay; i++) {
      cells.push({ key: null, day: null, isPast: true });
    }
    for (let d = 1; d <= totalDays; d++) {
      const dt = new Date(calYear, calMonth, d);
      cells.push({ key: formatDateKey(dt), day: d, isPast: dt < todayMid });
    }
    return cells;
  }, [calYear, calMonth, today]);

  const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Status Banner + Quick-Jump Mobile Nav */}
      <div className="rounded-2xl bg-white border border-foreground/10 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D]">
              Clients, Bookings &amp; Availability
            </div>
            <p className="text-xs text-foreground/70 mt-1">
              {liveMode
                ? `${manualClients.length} manual ${manualClients.length === 1 ? 'client' : 'clients'} · ${bookings.length} booked ${bookings.length === 1 ? 'session' : 'sessions'} · ${activeGiftCount} active ${activeGiftCount === 1 ? 'gift' : 'gifts'} · Synced with Cloudflare KV & private R2.`
                : 'Preview Mode: edits immediately update this browser (IndexedDB & local calendar).'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setShowAddManual(true);
                window.setTimeout(() => {
                  document
                    .getElementById('manual-clients-section')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 40);
              }}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-xs font-semibold uppercase tracking-wider shadow-sm"
            >
              <UserPlus aria-hidden="true" className="w-3.5 h-3.5" />
              Add Manual Client
            </button>

            <button
              type="button"
              onClick={() => {
                void loadAll();
                void onRefreshManualClients();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-xl border border-foreground/15 text-xs font-medium text-foreground/80 hover:border-[#8B1538]"
            >
              <RefreshCw
                aria-hidden="true"
                className={`w-3.5 h-3.5 ${loading || loadingManualClients ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Thumb-friendly section jump strip for mobile/PWA */}
        <div className="flex items-center gap-1.5 pt-3 border-t border-foreground/8 overflow-x-auto no-scrollbar">
          {[
            { id: 'manual-clients-section', label: `Manual (${manualClients.length})` },
            { id: 'booked-sessions-section', label: `Bookings (${bookings.length})` },
            { id: 'gift-certificates-section', label: `Gifts (${gifts.length})` },
            { id: 'availability-section', label: 'Availability' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                document
                  .getElementById(item.id)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="px-3 py-1.5 rounded-full bg-[#FFFBF5] border border-foreground/12 text-[11px] font-medium text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] whitespace-nowrap shrink-0 transition-colors"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Manual Clients Roster (Active Typing) */}
      <section
        id="manual-clients-section"
        className="scroll-mt-4 rounded-2xl bg-white border border-foreground/10 p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-foreground/10">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8B1538]">
              <Users aria-hidden="true" className="w-3.5 h-3.5" />
              Manual Clients — Active Typing ({manualClients.length})
            </div>
            <p className="text-xs text-foreground/65 mt-0.5">
              Upload photos manually and save multiple in-progress client profiles privately so you
              can type and switch between them anytime.
            </p>
          </div>

          <button
            type="button"
            onClick={() => (showAddManual ? clearNewManualForm() : setShowAddManual(true))}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors ${
              showAddManual
                ? 'border border-foreground/15 bg-[#FFFBF5] text-foreground/75 hover:text-foreground'
                : 'bg-[#2E1A1F] text-[#FFFBF5] hover:bg-[#42252C]'
            }`}
          >
            {showAddManual ? (
              <>
                <X aria-hidden="true" className="w-3.5 h-3.5" />
                Close Form
              </>
            ) : (
              <>
                <Plus aria-hidden="true" className="w-3.5 h-3.5" />
                New Manual Client
              </>
            )}
          </button>
        </div>

        {/* Inline Quick-Add Manual Client Form */}
        {showAddManual && (
          <form
            onSubmit={handleSubmitNewManualClient}
            className="rounded-2xl border border-[#8B1538]/25 bg-[#FFFBF5] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-foreground/10">
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8B1538]">
                New Manual Client Workspace
              </span>
              <span className="text-[11px] text-foreground/60">
                Starts untyped — photos &amp; profile save privately
              </span>
            </div>

            <div className="grid sm:grid-cols-12 gap-4">
              <div className="sm:col-span-6">
                <label
                  htmlFor="new-manual-client-name"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/75 mb-1.5"
                >
                  Client Name *
                </label>
                <input
                  id="new-manual-client-name"
                  type="text"
                  required
                  value={newManualName}
                  onChange={(e) => setNewManualName(e.target.value)}
                  placeholder="e.g. Rachel Gomez"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-foreground/15 text-sm text-foreground placeholder:text-foreground/45 focus:border-[#8B1538] outline-none"
                />
              </div>

              <div className="sm:col-span-6">
                <label
                  htmlFor="new-manual-client-notes"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/75 mb-1.5"
                >
                  Notes (Optional)
                </label>
                <input
                  id="new-manual-client-notes"
                  type="text"
                  value={newManualNotes}
                  onChange={(e) => setNewManualNotes(e.target.value)}
                  placeholder="e.g. Prefers clean makeup, lots of black in closet"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-foreground/15 text-sm text-foreground placeholder:text-foreground/45 focus:border-[#8B1538] outline-none"
                />
              </div>
            </div>

            {/* Natural Hair Context */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-foreground/75">
                Natural Hair in Photos (Optional)
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'natural', label: 'Natural Color' },
                    { id: 'colored', label: 'Dyed / Highlighted' },
                    { id: 'grey', label: 'Naturally Grey / Silver' },
                  ] as const
                ).map((opt) => {
                  const active = newManualHairStatus === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setNewManualHairStatus(active ? '' : opt.id)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#2E1A1F] bg-[#2E1A1F] text-[#FFFBF5]'
                          : 'border-foreground/15 bg-white text-foreground/75 hover:border-[#8B1538]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {(newManualHairStatus === 'colored' || newManualHairStatus === 'grey') && (
                <input
                  type="text"
                  value={newManualHairDetail}
                  onChange={(e) => setNewManualHairDetail(e.target.value)}
                  placeholder={
                    newManualHairStatus === 'colored'
                      ? 'Natural root / childhood hair color (e.g. medium ash brown)'
                      : 'Previous natural hair color (optional)'
                  }
                  className="w-full sm:max-w-md px-3.5 py-2 rounded-xl bg-white border border-foreground/15 text-xs text-foreground placeholder:text-foreground/45 focus:border-[#8B1538] outline-none"
                />
              )}
            </div>

            {/* Headshot Uploads (up to 3) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-foreground/75">
                  Client Headshots ({newManualFiles.length}/3)
                </div>
                {newManualFiles.length < 3 && (
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#8B1538]/40 bg-white text-[11px] font-semibold text-[#8B1538] hover:bg-[#8B1538] hover:text-white cursor-pointer transition-colors">
                    <Upload aria-hidden="true" className="w-3 h-3" />
                    {newManualFiles.length === 0 ? 'Upload 1–3 Photos' : 'Add Another Photo'}
                    <input
                      type="file"
                      accept="image/*,.heic,.heif"
                      multiple
                      onChange={(e) => void handleAddManualFormFiles(e)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {newManualFiles.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {newManualFiles.map((item, idx) => (
                    <div
                      key={`${item.file.name}-${idx}`}
                      className="relative rounded-xl overflow-hidden border border-foreground/12 bg-white"
                    >
                      <img
                        src={item.previewUrl}
                        alt={`Upload preview ${idx + 1}`}
                        className="aspect-[4/5] w-full object-cover object-top"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveManualFormFile(idx)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white inline-flex items-center justify-center hover:bg-[#C83E4D] transition-colors"
                      >
                        <X aria-hidden="true" className="w-3.5 h-3.5" />
                      </button>
                      <div className="px-2 py-1 text-[10px] font-medium text-foreground/70 truncate">
                        {BOOKING_PHOTO_LABELS[idx]?.shortLabel ?? `Photo ${idx + 1}`}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-foreground/15 bg-white/80 hover:border-[#8B1538]/50 px-4 py-6 text-center cursor-pointer transition-colors">
                  <Upload aria-hidden="true" className="w-5 h-5 text-[#8B1538]/70" />
                  <span className="text-xs font-medium text-foreground">
                    Click to upload 1–3 daylight headshots
                  </span>
                  <span className="text-[11px] text-foreground/55">
                    Daylight · Hair Back · Close-Up (you can also add or swap photos later)
                  </span>
                  <input
                    type="file"
                    accept="image/*,.heic,.heif"
                    multiple
                    onChange={(e) => void handleAddManualFormFiles(e)}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-foreground/10">
              <button
                type="button"
                disabled={creatingManual}
                onClick={clearNewManualForm}
                className="px-4 py-2 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/75 hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingManual || !newManualName.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-xs font-semibold uppercase tracking-wider shadow-sm transition-all disabled:opacity-55"
              >
                <Sparkles aria-hidden="true" className="w-3.5 h-3.5" />
                {creatingManual
                  ? newManualFiles.length > 0
                    ? 'Saving & Uploading Photos…'
                    : 'Saving Client…'
                  : 'Save & Open in Color Demos'}
              </button>
            </div>
          </form>
        )}

        {/* Saved Manual Clients Grid */}
        {loadingManualClients && manualClients.length === 0 ? (
          <div className="rounded-xl bg-[#FFFBF5] border border-foreground/10 p-8 text-center text-xs text-foreground/60">
            Loading saved manual clients…
          </div>
        ) : manualClients.length === 0 ? (
          <div className="rounded-xl bg-[#FFFBF5] border border-dashed border-foreground/15 p-8 text-center">
            <Users aria-hidden="true" className="w-7 h-7 text-foreground/35 mx-auto mb-2" />
            <div className="text-sm font-medium text-foreground">No manual clients saved yet</div>
            <p className="text-xs text-foreground/65 mt-1 max-w-md mx-auto">
              Click <strong>New Manual Client</strong> above to upload photos for an off-calendar
              client, or hit <strong>Save</strong> anytime while typing in Color Demos or Build
              Profile.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {manualClients.map((client) => {
              const clientSeason = client.sheet.seasonSlug
                ? getColorTypeBySlug(client.sheet.seasonSlug) ?? null
                : null;
              const isActive = activeClientId === client.id;
              const isConfirmingDelete = confirmDeleteManualId === client.id;
              const isSchedulingOpen = scheduleCallManualId === client.id;
              const isConfirmingCancelCall = confirmCancelCallId === client.id;
              const isBusy =
                openingManualId === client.id ||
                deletingManualId === client.id ||
                schedulingManualCallId === client.id ||
                cancellingManualCallId === client.id;
              const updatedShort = formatShortUpdated(client.updatedAt);
              const call = client.scheduledCall;
              const callTzShort = call ? getTimezoneShortLabel(call.timezone) : getTimezoneShortLabel(config.timezone);
              const clientDisplayName = client.sheet.clientName?.trim() || 'Untitled Client';

              return (
                <div
                  key={client.id}
                  className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all ${
                    isActive
                      ? 'border-[#8B1538] bg-[#FFF8F5] ring-2 ring-[#8B1538]/15'
                      : 'border-foreground/12 bg-[#FFFBF5] hover:border-foreground/25'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Name + Season / Status Pill */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold text-foreground display-text truncate">
                            {client.sheet.clientName?.trim() || 'Untitled Client'}
                          </h3>
                          {isActive && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#8B1538] text-white text-[10px] font-semibold uppercase tracking-wider">
                              Open
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-foreground/60">
                          <span>
                            {client.photos.length}{' '}
                            {client.photos.length === 1 ? 'photo' : 'photos'}
                          </span>
                          {updatedShort && <span>Updated {updatedShort}</span>}
                          {client.sheet.sessionDate && <span>{client.sheet.sessionDate}</span>}
                          {client.sheet.publishedToken && (
                            <span className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const shareUrl = buildClientProfileShareUrl(
                                    client.sheet.publishedToken!,
                                  );
                                  void navigator.clipboard?.writeText(shareUrl).then(() => {
                                    onToast(
                                      `Copied client profile link for ${client.sheet.clientName?.trim() || 'client'}`,
                                    );
                                  });
                                }}
                                title="Copy client's live Color Profile link"
                                className="inline-flex items-center gap-1 text-[#006D77] font-semibold hover:underline underline-offset-2"
                              >
                                <Link2 aria-hidden="true" className="w-3 h-3" />
                                Link Live · Copy
                              </button>
                              {hasUnpublishedProfileChanges(client.sheet) && (
                                <span
                                  title="Saved in Studio after last Update Link — open client and click Client Link → Update Link to push changes live"
                                  className="px-1.5 py-0.5 rounded-full bg-[#B45309]/12 text-[#B45309] text-[9.5px] font-semibold"
                                >
                                  Unsynced edits
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                      </div>

                      {clientSeason ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#006D77]/12 text-[#006D77] text-[11px] font-semibold shrink-0">
                          <span className="flex -space-x-1" aria-hidden="true">
                            {clientSeason.previewHexes.slice(0, 3).map((hex) => (
                              <span
                                key={hex}
                                className="w-2.5 h-2.5 rounded-full ring-1 ring-white"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                          {clientSeason.name}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#B45309]/12 text-[#B45309] text-[11px] font-semibold shrink-0">
                          Typing In Progress
                        </span>
                      )}
                    </div>

                    {/* Hair & Notes summary */}
                    {(client.sheet.naturalHairStatus || client.sheet.clientNotes) && (
                      <div className="text-xs text-foreground/75 space-y-1">
                        {client.sheet.naturalHairStatus && (
                          <div>
                            <span className="font-semibold text-foreground/85">Hair:</span>{' '}
                            {client.sheet.naturalHairStatus === 'natural'
                              ? 'Natural color'
                              : client.sheet.naturalHairStatus === 'colored'
                                ? `Dyed / Highlighted${client.sheet.naturalHairDetail ? ` (${client.sheet.naturalHairDetail})` : ''}`
                                : `Naturally Grey / Silver${client.sheet.naturalHairDetail ? ` (${client.sheet.naturalHairDetail})` : ''}`}
                          </div>
                        )}
                        {client.sheet.clientNotes && (
                          <p className="italic text-foreground/65 line-clamp-2">
                            &ldquo;{client.sheet.clientNotes}&rdquo;
                          </p>
                        )}
                      </div>
                    )}

                    {/* Scheduled Virtual Call Card (when a call is booked for this manual client) */}
                    {call && (
                      <div className="rounded-xl bg-[#F2F9F9] border border-[#006D77]/25 p-3 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#006D77]">
                                <Video aria-hidden="true" className="w-3 h-3" />
                                Virtual Call Scheduled
                              </span>
                              {call.emailSent && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white text-[#006D77] border border-[#006D77]/20 text-[9.5px] font-medium">
                                  <Mail aria-hidden="true" className="w-2.5 h-2.5" />
                                  Invite Sent
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-semibold text-foreground mt-0.5">
                              {formatDisplayDate(call.date)} · {formatTime24To12(call.time)}{' '}
                              {callTzShort}
                            </div>
                            {call.clientEmail && (
                              <div className="text-[11px] text-foreground/65 truncate">
                                {call.clientEmail}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {(call.videoHostUrl || call.videoRoomUrl) && (
                            <a
                              href={call.videoHostUrl || call.videoRoomUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#006D77] hover:bg-[#005860] text-white text-[11px] font-semibold uppercase tracking-wider transition-colors"
                            >
                              <Video aria-hidden="true" className="w-3 h-3" />
                              Join (Host)
                              <ExternalLink aria-hidden="true" className="w-2.5 h-2.5 opacity-80" />
                            </a>
                          )}

                          {call.videoRoomUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!call.videoRoomUrl) return;
                                void navigator.clipboard?.writeText(call.videoRoomUrl).then(() => {
                                  onToast(`Copied guest video link for ${clientDisplayName}`);
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] transition-colors"
                            >
                              <Copy aria-hidden="true" className="w-3 h-3" />
                              Client Link
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              downloadBookingIcsFile({
                                id: `manual-${client.id}`,
                                date: call.date,
                                time: call.time,
                                timezone: call.timezone,
                                clientName: clientDisplayName,
                                videoUrl: call.videoHostUrl || call.videoRoomUrl,
                                role: 'host',
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] transition-colors"
                          >
                            <CalendarPlus aria-hidden="true" className="w-3 h-3" />
                            .ics
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              isSchedulingOpen
                                ? setScheduleCallManualId(null)
                                : openManualCallScheduler(client)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/75 hover:border-[#8B1538] hover:text-[#8B1538] transition-colors"
                          >
                            <CalendarClock aria-hidden="true" className="w-3 h-3" />
                            Reschedule
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setScheduleCallManualId(null);
                              setCancelCallNotify(Boolean(call.clientEmail));
                              setConfirmCancelCallId(isConfirmingCancelCall ? null : client.id);
                            }}
                            className="px-2 py-1.5 rounded-lg text-[11px] font-medium text-foreground/55 hover:text-[#C83E4D] transition-colors"
                          >
                            Cancel Call
                          </button>
                        </div>

                        {isConfirmingCancelCall && (
                          <div className="pt-2.5 border-t border-[#006D77]/15 space-y-2">
                            <p className="text-[11px] text-foreground/75">
                              Close the Daily video room and remove this scheduled time? (Client
                              profile &amp; photos stay saved.)
                            </p>
                            {call.clientEmail && (
                              <label className="inline-flex items-center gap-2 text-[11px] text-foreground/80 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={cancelCallNotify}
                                  onChange={(e) => setCancelCallNotify(e.target.checked)}
                                  className="rounded border-foreground/25 accent-[#C83E4D]"
                                />
                                Email cancellation + calendar removal to {call.clientEmail}
                              </label>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={cancellingManualCallId === client.id}
                                onClick={() => setConfirmCancelCallId(null)}
                                className="px-2.5 py-1 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/70"
                              >
                                Keep Call
                              </button>
                              <button
                                type="button"
                                disabled={cancellingManualCallId === client.id}
                                onClick={() => void handleConfirmCancelManualCall(client)}
                                className="px-3 py-1 rounded-lg bg-[#C83E4D] hover:bg-[#A82E3C] text-white text-[11px] font-semibold"
                              >
                                {cancellingManualCallId === client.id
                                  ? 'Cancelling…'
                                  : 'Confirm Cancel Call'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Inline Schedule / Reschedule Virtual Call Form */}
                    {isSchedulingOpen && (
                      <form
                        onSubmit={(e) => void handleSubmitManualCallSchedule(e, client)}
                        className="rounded-xl bg-white border border-[#006D77]/30 p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-foreground/10">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#006D77]">
                            <Video aria-hidden="true" className="w-3.5 h-3.5" />
                            {call ? 'Reschedule Virtual Call' : 'Schedule Virtual Call'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setScheduleCallManualId(null)}
                            aria-label="Close virtual call scheduler"
                            className="p-1 rounded-lg text-foreground/50 hover:text-foreground"
                          >
                            <X aria-hidden="true" className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-2.5">
                          <div>
                            <label
                              htmlFor={`manual-call-date-${client.id}`}
                              className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/65 mb-1"
                            >
                              Date *
                            </label>
                            <input
                              id={`manual-call-date-${client.id}`}
                              type="date"
                              required
                              value={manualCallDate}
                              onChange={(e) => setManualCallDate(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg bg-[#FFFBF5] border border-foreground/15 text-xs text-foreground focus:border-[#006D77] outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`manual-call-time-${client.id}`}
                              className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/65 mb-1"
                            >
                              Time ({getTimezoneShortLabel(config.timezone)}) *
                            </label>
                            <select
                              id={`manual-call-time-${client.id}`}
                              value={manualCallTime}
                              onChange={(e) => setManualCallTime(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg bg-[#FFFBF5] border border-foreground/15 text-xs text-foreground focus:border-[#006D77] outline-none"
                            >
                              {!MANUAL_CALL_TIME_OPTIONS.includes(manualCallTime) && (
                                <option value={manualCallTime}>
                                  {formatTime24To12(manualCallTime)}
                                </option>
                              )}
                              {MANUAL_CALL_TIME_OPTIONS.map((slot) => (
                                <option key={slot} value={slot}>
                                  {formatTime24To12(slot)}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor={`manual-call-email-${client.id}`}
                            className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/65 mb-1"
                          >
                            Client Email (Optional)
                          </label>
                          <input
                            id={`manual-call-email-${client.id}`}
                            type="email"
                            value={manualCallEmail}
                            onChange={(e) => setManualCallEmail(e.target.value)}
                            placeholder="Optional — enter to email video link & .ics invite"
                            className="w-full px-3 py-2 rounded-lg bg-[#FFFBF5] border border-foreground/15 text-xs text-foreground placeholder:text-foreground/45 focus:border-[#006D77] outline-none"
                          />
                        </div>

                        {manualCallEmail.trim() ? (
                          <label className="inline-flex items-center gap-2 text-[11px] text-foreground/80 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={manualCallSendInvite}
                              onChange={(e) => setManualCallSendInvite(e.target.checked)}
                              className="rounded border-foreground/25 accent-[#006D77]"
                            />
                            Email private video link &amp; calendar invite (.ics) to client &amp;
                            Chiara
                          </label>
                        ) : (
                          <p className="text-[11px] text-foreground/55">
                            Leave email blank to create the private Daily video room and copy/text
                            the guest link yourself.
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-foreground/10">
                          <button
                            type="button"
                            disabled={schedulingManualCallId === client.id}
                            onClick={() => setScheduleCallManualId(null)}
                            className="px-3 py-1.5 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/70"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={schedulingManualCallId === client.id}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#006D77] hover:bg-[#005860] text-white text-[11px] font-semibold uppercase tracking-wider transition-colors disabled:opacity-55"
                          >
                            <Video aria-hidden="true" className="w-3 h-3" />
                            {schedulingManualCallId === client.id
                              ? 'Creating Room…'
                              : call
                                ? 'Update Call & Room'
                                : 'Create Video Room'}
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Up to 3 Saved Headshot Thumbnails */}
                    {client.photos.length > 0 && (
                      <div className="grid grid-cols-3 gap-2">
                        {client.photos.map((photo, idx) => {
                          const thumbUrl =
                            photo.staticUrl ||
                            photo.previewUrl ||
                            (photo.key ? manualPhotoUrls[photo.key] : undefined);
                          const isCover = client.coverPhotoIndex === idx;
                          return (
                            <div
                              key={`${client.id}-${photo.id}-${idx}`}
                              className={`relative rounded-xl overflow-hidden border bg-white ${
                                isCover ? 'border-[#8B1538]/55' : 'border-foreground/10'
                              }`}
                            >
                              {thumbUrl ? (
                                <img
                                  src={thumbUrl}
                                  alt={`${client.sheet.clientName || 'Client'} ${photo.shortLabel}`}
                                  className="aspect-[4/5] w-full object-cover object-top"
                                />
                              ) : (
                                <div className="aspect-[4/5] flex items-center justify-center bg-[#F5EFE6] text-[10px] text-foreground/45 p-1 text-center">
                                  Loading…
                                </div>
                              )}
                              {isCover && (
                                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#2E1A1F]/80 text-[#FFB84D] text-[9px] font-semibold uppercase tracking-wider">
                                  Cover
                                </span>
                              )}
                              <div className="px-2 py-1 text-[10px] text-foreground/65 truncate">
                                {photo.shortLabel}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="pt-3 border-t border-foreground/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleOpenManualCard(client, 'drape')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-semibold uppercase tracking-wider hover:bg-[#42252C] transition-colors disabled:opacity-60"
                      >
                        <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-[#FFB84D]" />
                        {openingManualId === client.id ? 'Opening…' : 'Analyze'}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleOpenManualCard(client, 'build')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] transition-colors disabled:opacity-60"
                      >
                        <SlidersHorizontal aria-hidden="true" className="w-3.5 h-3.5" />
                        Profile
                      </button>

                      {!call && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            isSchedulingOpen
                              ? setScheduleCallManualId(null)
                              : openManualCallScheduler(client)
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors disabled:opacity-60 ${
                            isSchedulingOpen
                              ? 'border-[#006D77] bg-[#006D77]/10 text-[#006D77]'
                              : 'border-foreground/15 bg-white text-foreground/80 hover:border-[#006D77] hover:text-[#006D77]'
                          }`}
                        >
                          <Video aria-hidden="true" className="w-3.5 h-3.5" />
                          Schedule Call
                        </button>
                      )}
                    </div>

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingManualId === client.id}
                          onClick={() => setConfirmDeleteManualId(null)}
                          className="px-2.5 py-1.5 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/70 hover:text-foreground"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={deletingManualId === client.id}
                          onClick={() => void handleConfirmDeleteManual(client.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#C83E4D] hover:bg-[#A82E3C] text-white text-[11px] font-semibold"
                        >
                          {deletingManualId === client.id ? 'Deleting…' : 'Confirm Delete'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteManualId(client.id)}
                        title="Delete manual client and their saved photos"
                        className="p-2 rounded-xl border border-foreground/12 bg-white text-foreground/55 hover:border-[#C83E4D] hover:text-[#C83E4D] transition-colors"
                      >
                        <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Paid Client Bookings Inbox */}
      <section
        id="booked-sessions-section"
        className="scroll-mt-4 rounded-2xl bg-white border border-foreground/10 p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-foreground/10">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D]">
              <UserCheck aria-hidden="true" className="w-3.5 h-3.5" />
              Upcoming Client Bookings ({bookings.length})
            </div>
            <p className="text-xs text-foreground/65 mt-0.5">
              Click <strong>Analyze Client</strong> to load all 3 daylight headshots and hair notes
              straight into an unbiased Color Demos workspace.
            </p>
          </div>
        </div>

        {bookings.length === 0 ? (
          <div className="rounded-xl bg-[#FFFBF5] border border-foreground/10 p-8 text-center">
            <Calendar aria-hidden="true" className="w-7 h-7 text-foreground/35 mx-auto mb-2" />
            <div className="text-sm font-medium text-foreground">No bookings yet</div>
            <p className="text-xs text-foreground/65 mt-1 max-w-md mx-auto">
              Test booking a slot with 3 headshots on the public <strong>Book Now</strong> section
              to see it arrive here instantly.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => {
              const tzShort = getTimezoneShortLabel(b.timezone);
              const hasLoadedPhotos = b.headshots.some((h) => Boolean(resolvedThumbnails[h.key]));
              const hoursLeft = getHoursUntilBooking(b.date, b.time, b.timezone);
              const isOutside24h = hoursLeft >= CANCELLATION_WINDOW_HOURS;
              const isRescheduleOpen = rescheduleId === b.id;
              const isCancelOpen = confirmCancelId === b.id;
              const isPhotoReqOpen = photoReqId === b.id;
              const activeUploadUrl =
                lastPhotoReqUrl[b.id] ||
                (b.photoRequest?.token
                  ? `${window.location.origin}/?photo_upload=${encodeURIComponent(b.photoRequest.token)}`
                  : null);

              return (
                <div
                  id={`booking-card-${b.id}`}
                  key={b.id}
                  className="rounded-2xl border border-foreground/12 bg-[#FFFBF5] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xl font-semibold text-foreground display-text">
                          {b.clientName}
                        </h3>
                        {b.giftCode ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#B45309]/12 text-[#B45309]">
                            <Gift aria-hidden="true" className="w-3 h-3" />
                            Gift ({b.giftCode}
                            {b.giftedByName ? ` · from ${b.giftedByName}` : ''})
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                              b.status === 'paid'
                                ? 'bg-[#006D77]/12 text-[#006D77]'
                                : 'bg-[#B45309]/12 text-[#B45309]'
                            }`}
                          >
                            <Check aria-hidden="true" className="w-3 h-3" />
                            {b.status === 'paid'
                              ? b.stripeAmountPaidCents === 0
                                ? 'Paid ($0 Promo)'
                                : `Paid $${((b.stripeAmountPaidCents ?? b.amountCents) / 100).toFixed(0)}`
                              : 'Pending'}
                          </span>
                        )}
                        {b.rescheduledAt && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#8B1538]/10 text-[#8B1538] text-[10px] font-semibold">
                            <CalendarClock aria-hidden="true" className="w-3 h-3" />
                            Rescheduled
                          </span>
                        )}
                        {b.photoRequest &&
                          (b.photoRequest.fulfilledAt ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#006D77]/12 text-[#006D77] text-[10px] font-semibold">
                              <Camera aria-hidden="true" className="w-3 h-3" />
                              New Photos Received
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#B45309]/12 text-[#B45309] text-[10px] font-semibold">
                              <Camera aria-hidden="true" className="w-3 h-3" />
                              Better Photos Requested
                            </span>
                          ))}
                        {b.smsSent && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2E1A1F]/8 text-foreground/70 text-[10px] font-medium">
                            <MessageSquare aria-hidden="true" className="w-3 h-3" />
                            SMS Sent
                          </span>
                        )}
                        {b.emailSent && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2E1A1F]/8 text-foreground/70 text-[10px] font-medium">
                            <Mail aria-hidden="true" className="w-3 h-3" />
                            Email + .ics Sent
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/75">
                        <span className="font-semibold text-[#8B1538]">
                          {formatDisplayDate(b.date)} · {formatTime24To12(b.time)} {tzShort}
                        </span>
                        <a
                          href={`mailto:${b.clientEmail}`}
                          className="inline-flex items-center gap-1 hover:text-[#8B1538]"
                        >
                          <Mail aria-hidden="true" className="w-3 h-3" />
                          {b.clientEmail}
                        </a>
                        <a
                          href={`tel:${b.clientPhone}`}
                          className="inline-flex items-center gap-1 hover:text-[#8B1538]"
                        >
                          <Phone aria-hidden="true" className="w-3 h-3" />
                          {b.clientPhone}
                        </a>
                      </div>

                      {b.naturalHairStatus && (
                        <div className="mt-2 text-xs text-foreground/80">
                          <span className="font-semibold text-foreground">Hair in photos:</span>{' '}
                          {b.naturalHairStatus === 'natural'
                            ? 'Natural color'
                            : b.naturalHairStatus === 'colored'
                              ? `Dyed / Highlighted${b.naturalHairDetail ? ` (Natural: ${b.naturalHairDetail})` : ''}`
                              : `Naturally Grey / Silver${b.naturalHairDetail ? ` (Previously: ${b.naturalHairDetail})` : ''}`}
                        </div>
                      )}

                      {b.notes && (
                        <p className="mt-2 text-xs text-foreground/75 italic">
                          &ldquo;{b.notes}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(b.videoHostUrl || b.videoRoomUrl) && (
                        <a
                          href={b.videoHostUrl || b.videoRoomUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#006D77] hover:bg-[#005860] text-white text-xs font-semibold uppercase tracking-wider transition-colors"
                        >
                          <Video aria-hidden="true" className="w-3.5 h-3.5" />
                          Join Video (Host)
                          <ExternalLink aria-hidden="true" className="w-3 h-3 opacity-80" />
                        </a>
                      )}
                      {b.videoRoomUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!b.videoRoomUrl) return;
                            void navigator.clipboard?.writeText(b.videoRoomUrl).then(() => {
                              onToast(`Copied client video link for ${b.clientName}`);
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/80 hover:border-[#8B1538]"
                        >
                          <Copy aria-hidden="true" className="w-3.5 h-3.5" />
                          Client Link
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          downloadBookingIcsFile({
                            id: b.id,
                            date: b.date,
                            time: b.time,
                            timezone: b.timezone,
                            clientName: b.clientName,
                            videoUrl: b.videoHostUrl || b.videoRoomUrl,
                            role: 'host',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/80 hover:border-[#8B1538]"
                      >
                        <CalendarPlus aria-hidden="true" className="w-3.5 h-3.5" />
                        .ics
                      </button>
                      {!hasLoadedPhotos && b.headshots.length > 0 && (
                        <button
                          type="button"
                          disabled={loadingPhotoId === b.id}
                          onClick={() => void handleRevealBookingPhotos(b)}
                          className="px-3 py-2 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/80 hover:border-[#8B1538]"
                        >
                          {loadingPhotoId === b.id ? 'Loading...' : 'View 3 Photos'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={loadingPhotoId === b.id}
                        onClick={() => void handleOpenClientInStudio(b)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-semibold uppercase tracking-wider hover:bg-[#42252C] transition-colors disabled:opacity-60"
                      >
                        <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-[#FFB84D]" />
                        {loadingPhotoId === b.id ? 'Loading 3 Photos…' : 'Analyze Client'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          isPhotoReqOpen ? setPhotoReqId(null) : openPhotoReqPanel(b)
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                          isPhotoReqOpen
                            ? 'border-[#B45309] bg-[#B45309]/10 text-[#B45309]'
                            : 'border-foreground/15 bg-white text-foreground/80 hover:border-[#B45309] hover:text-[#B45309]'
                        }`}
                      >
                        <Camera aria-hidden="true" className="w-3.5 h-3.5" />
                        Request Photos
                      </button>

                      {activeUploadUrl && !b.photoRequest?.fulfilledAt && (
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(activeUploadUrl).then(() => {
                              onToast(`Copied private photo upload link for ${b.clientName}`);
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-[#B45309]/30 bg-[#FFFBF5] text-[11px] font-medium text-[#B45309] hover:bg-[#B45309]/10 transition-colors"
                          title="Copy private upload form link to text or email manually"
                        >
                          <Copy aria-hidden="true" className="w-3 h-3" />
                          Upload Link
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          isRescheduleOpen ? setRescheduleId(null) : openReschedulePanel(b)
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                          isRescheduleOpen
                            ? 'border-[#8B1538] bg-[#8B1538]/10 text-[#8B1538]'
                            : 'border-foreground/15 bg-white text-foreground/80 hover:border-[#8B1538]'
                        }`}
                      >
                        <CalendarClock aria-hidden="true" className="w-3.5 h-3.5" />
                        Reschedule
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          isCancelOpen ? setConfirmCancelId(null) : openCancelPanel(b)
                        }
                        title="Cancel booking, optionally issue a Stripe refund, and reopen time slot"
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                          isCancelOpen
                            ? 'border-[#C83E4D] bg-[#C83E4D]/10 text-[#C83E4D]'
                            : 'border-foreground/15 bg-white text-foreground/70 hover:border-[#C83E4D] hover:text-[#C83E4D]'
                        }`}
                      >
                        <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                        Cancel / Refund
                      </button>
                    </div>
                  </div>

                  {/* Inline Request Better Photos Panel */}
                  {isPhotoReqOpen && (
                    <div className="rounded-xl bg-white border border-[#B45309]/30 p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-foreground/10">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B45309]">
                            <Camera aria-hidden="true" className="w-3.5 h-3.5" />
                            Request Better Photos · {b.clientName}
                          </span>
                          <span className="text-[11px] text-foreground/60">
                            Emails a private upload form directly to {b.clientEmail}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPhotoReqId(null)}
                          aria-label="Close photo request panel"
                          className="p-1 rounded-lg text-foreground/50 hover:text-foreground"
                        >
                          <X aria-hidden="true" className="w-4 h-4" />
                        </button>
                      </div>

                      {/* 1. Which slot(s) to replace */}
                      <div className="space-y-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-foreground/70">
                          1 · Which Photo(s) Need Retaking?
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {HEADSHOT_SLOT_META.map((slotMeta) => {
                            const selected = photoReqSlots.includes(slotMeta.slot);
                            return (
                              <button
                                key={slotMeta.slot}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => togglePhotoReqSlot(slotMeta.slot)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                                  selected
                                    ? 'border-[#2E1A1F] bg-[#2E1A1F] text-[#FFFBF5]'
                                    : 'border-foreground/15 bg-[#FFFBF5] text-foreground/70 hover:border-[#8B1538]'
                                }`}
                              >
                                {selected && <Check aria-hidden="true" className="w-3 h-3 text-[#FFB84D]" />}
                                {slotMeta.shortTitle}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 2. One-click guidance reasons */}
                      <div className="space-y-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-foreground/70">
                          2 · Quick Guidance to Include
                        </div>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {PHOTO_REQUEST_REASONS.map((reason) => {
                            const active = photoReqReasons.includes(reason);
                            return (
                              <button
                                key={reason}
                                type="button"
                                aria-pressed={active}
                                onClick={() => togglePhotoReqReason(reason)}
                                className={`flex items-start gap-2 text-left px-3 py-2 rounded-xl border text-xs transition-colors ${
                                  active
                                    ? 'border-[#8B1538]/40 bg-[#8B1538]/6 text-foreground font-medium'
                                    : 'border-foreground/12 bg-[#FFFBF5] text-foreground/70 hover:border-foreground/30'
                                }`}
                              >
                                <span
                                  className={`mt-0.5 w-3.5 h-3.5 shrink-0 rounded flex items-center justify-center border ${
                                    active
                                      ? 'border-[#8B1538] bg-[#8B1538] text-white'
                                      : 'border-foreground/30 bg-white'
                                  }`}
                                >
                                  {active && <Check aria-hidden="true" className="w-2.5 h-2.5" />}
                                </span>
                                <span>{reason}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 3. Optional personal note */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor={`photo-req-note-${b.id}`}
                          className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/70"
                        >
                          3 · Personal Note (Optional)
                        </label>
                        <input
                          id={`photo-req-note-${b.id}`}
                          type="text"
                          value={photoReqNote}
                          onChange={(e) => setPhotoReqNote(e.target.value)}
                          placeholder="e.g., Photo 2 was a little shadowed — a quick snap facing a bright window will be perfect!"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFBF5] border border-foreground/15 text-xs text-foreground placeholder:text-foreground/45 focus:border-[#8B1538] outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-foreground/10">
                        <span className="text-[11px] text-foreground/60">
                          When {b.clientName.split(/\s+/)[0]} uploads new photos, they replace the
                          selected slot(s) in R2 and email you immediately.
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={sendingPhotoReqId === b.id}
                            onClick={() => setPhotoReqId(null)}
                            className="px-3.5 py-2 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/75 hover:text-foreground"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={sendingPhotoReqId === b.id || photoReqSlots.length === 0}
                            onClick={() => void handleSendPhotoRequest(b)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-xs font-semibold uppercase tracking-wider shadow-xs transition-all disabled:opacity-55"
                          >
                            <Send aria-hidden="true" className="w-3.5 h-3.5" />
                            {sendingPhotoReqId === b.id
                              ? 'Sending Request...'
                              : `Send Request (${photoReqSlots.length} ${photoReqSlots.length === 1 ? 'Photo' : 'Photos'})`}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Inline Reschedule Panel */}
                  {isRescheduleOpen && (() => {
                    const parsedDate = rescheduleDate
                      ? (() => {
                          const [yy, mm, dd] = rescheduleDate.split('-').map(Number);
                          return yy && mm && dd ? new Date(yy, mm - 1, dd) : null;
                        })()
                      : null;
                    const weekday = (parsedDate?.getDay() ?? 0) as WeekdayIndex;
                    const weeklyOpen = config.weeklySlots[weekday] ?? [];
                    const isDateBlocked = config.blockedDates.includes(rescheduleDate);
                    const takenByOthers = new Set(
                      bookings
                        .filter(
                          (other) =>
                            other.id !== b.id &&
                            other.status !== 'cancelled' &&
                            other.date === rescheduleDate,
                        )
                        .map((other) => other.time),
                    );

                    return (
                      <div className="rounded-xl bg-white border border-[#8B1538]/25 p-4 sm:p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-foreground/10">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8B1538]">
                              <CalendarClock aria-hidden="true" className="w-3.5 h-3.5" />
                              Reschedule {b.clientName}
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                isOutside24h
                                  ? 'bg-[#006D77]/12 text-[#006D77]'
                                  : 'bg-[#B45309]/12 text-[#B45309]'
                              }`}
                            >
                              {formatHoursRemaining(hoursLeft)} ·{' '}
                              {isOutside24h ? 'Free reschedule (24h policy)' : 'Inside 24h window'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setRescheduleId(null)}
                            aria-label="Close reschedule panel"
                            className="p-1 rounded-lg text-foreground/50 hover:text-foreground"
                          >
                            <X aria-hidden="true" className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid sm:grid-cols-12 gap-4 items-start">
                          <div className="sm:col-span-4 space-y-1.5">
                            <label
                              htmlFor={`resched-date-${b.id}`}
                              className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/70"
                            >
                              New Date ({tzShort})
                            </label>
                            <input
                              id={`resched-date-${b.id}`}
                              type="date"
                              min={formatDateKey(today)}
                              value={rescheduleDate}
                              onChange={(e) => {
                                setRescheduleDate(e.target.value);
                                setRescheduleTime('');
                              }}
                              className="w-full px-3 py-2 rounded-xl bg-[#FFFBF5] border border-foreground/15 text-xs font-medium text-foreground focus:border-[#8B1538] outline-none"
                            />
                            {isDateBlocked && (
                              <p className="text-[11px] text-[#B45309]">
                                Note: this date is currently marked as a blocked day off (studio
                                override allowed).
                              </p>
                            )}
                          </div>

                          <div className="sm:col-span-8 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground/70">
                                Choose New Time ({tzShort})
                              </span>
                              <span className="text-[10px] text-foreground/55">
                                Solid = open weekly hours · Dashed = custom override
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {ALL_HOUR_SLOTS.map((slotTime) => {
                                const isCurrentSlot =
                                  rescheduleDate === b.date && slotTime === b.time;
                                const isTaken = takenByOthers.has(slotTime);
                                const isWeeklyOpen = weeklyOpen.includes(slotTime);
                                const isSelected = rescheduleTime === slotTime;

                                return (
                                  <button
                                    key={slotTime}
                                    type="button"
                                    disabled={isCurrentSlot || isTaken}
                                    onClick={() => setRescheduleTime(slotTime)}
                                    title={
                                      isCurrentSlot
                                        ? 'Current appointment time'
                                        : isTaken
                                          ? 'Already booked by another client'
                                          : isWeeklyOpen
                                            ? 'Regular open studio slot'
                                            : 'Outside regular weekly hours (studio override)'
                                    }
                                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                                      isCurrentSlot
                                        ? 'border-[#8B1538]/25 bg-[#8B1538]/8 text-[#8B1538]/70 cursor-not-allowed'
                                        : isTaken
                                          ? 'border-foreground/10 bg-foreground/5 text-foreground/35 line-through cursor-not-allowed'
                                          : isSelected
                                            ? 'border-[#2E1A1F] bg-[#2E1A1F] text-[#FFFBF5]'
                                            : isWeeklyOpen
                                              ? 'border-foreground/15 bg-white text-foreground hover:border-[#8B1538]'
                                              : 'border-dashed border-foreground/20 bg-[#FFFBF5] text-foreground/60 hover:border-[#8B1538]'
                                    }`}
                                  >
                                    {formatTime24To12(slotTime).replace(':00 ', '')}
                                    {isCurrentSlot ? ' (Now)' : ''}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-foreground/10">
                          <label className="inline-flex items-center gap-2 text-xs text-foreground/80 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={rescheduleNotifyClient}
                              onChange={(e) => setRescheduleNotifyClient(e.target.checked)}
                              className="h-3.5 w-3.5 accent-[#8B1538] rounded cursor-pointer"
                            />
                            <span>
                              Email updated time, new Daily video link &amp; <code>.ics</code>{' '}
                              invite to <strong>{b.clientEmail}</strong>
                            </span>
                          </label>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={reschedulingId === b.id}
                              onClick={() => setRescheduleId(null)}
                              className="px-3 py-2 rounded-xl border border-foreground/15 bg-white text-xs text-foreground/75 hover:text-foreground"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={
                                reschedulingId === b.id || !rescheduleDate || !rescheduleTime
                              }
                              onClick={() => void handleRescheduleBooking(b)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E1A1F] hover:bg-[#42252C] text-[#FFFBF5] text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
                            >
                              <CalendarClock aria-hidden="true" className="w-3.5 h-3.5 text-[#FFB84D]" />
                              {reschedulingId === b.id
                                ? 'Rescheduling...'
                                : rescheduleTime
                                  ? `Move to ${formatDisplayDate(rescheduleDate)} · ${formatTime24To12(rescheduleTime)}`
                                  : 'Select a New Time'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Inline Cancel & Stripe Refund Panel */}
                  {isCancelOpen && (
                    <div className="rounded-xl bg-white border border-[#C83E4D]/30 p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-foreground/10">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C83E4D]">
                            <ShieldAlert aria-hidden="true" className="w-3.5 h-3.5" />
                            Cancel Booking · {b.clientName}
                          </span>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                              isOutside24h
                                ? 'bg-[#006D77]/12 text-[#006D77]'
                                : 'bg-[#B45309]/12 text-[#B45309]'
                            }`}
                          >
                            {formatHoursRemaining(hoursLeft)} ·{' '}
                            {isOutside24h
                              ? 'Eligible for full refund (24h+ notice)'
                              : 'Inside 24h window (non-refundable per policy)'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          aria-label="Close cancel panel"
                          className="p-1 rounded-lg text-foreground/50 hover:text-foreground"
                        >
                          <X aria-hidden="true" className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          disabled={b.status !== 'paid' || b.stripeAmountPaidCents === 0}
                          onClick={() => setCancelRefundMode('refund')}
                          className={`text-left rounded-xl border-2 p-3.5 transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                            cancelRefundMode === 'refund'
                              ? 'border-[#C83E4D] bg-[#FFF5F5]'
                              : 'border-foreground/12 bg-[#FFFBF5] hover:border-[#C83E4D]/45'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                              <RotateCcw aria-hidden="true" className="w-3.5 h-3.5 text-[#C83E4D]" />
                              Cancel &amp; Issue Full Stripe Refund
                            </span>
                            <span
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                cancelRefundMode === 'refund'
                                  ? 'border-[#C83E4D] bg-[#C83E4D]'
                                  : 'border-foreground/30'
                              }`}
                            >
                              {cancelRefundMode === 'refund' && (
                                <Check aria-hidden="true" className="w-2.5 h-2.5 text-white" />
                              )}
                            </span>
                          </div>
                          <p className="text-[11px] text-foreground/70 mt-1.5 leading-relaxed">
                            {b.giftCode
                              ? `Booked with Gift Certificate ${b.giftCode} — cancel without refund here, or manage refunds under Gift Certificates below.`
                              : b.stripeAmountPaidCents === 0
                                ? 'Booked with a 100%-off promo code ($0 charged) — no Stripe refund needed.'
                                : `Refunds $${((b.stripeAmountPaidCents ?? b.amountCents) / 100).toFixed(0)} automatically via Stripe, closes the Daily room, deletes R2 photos, and reopens the slot.`}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setCancelRefundMode('no-refund')}
                          className={`text-left rounded-xl border-2 p-3.5 transition-all ${
                            cancelRefundMode === 'no-refund'
                              ? 'border-[#2E1A1F] bg-[#FFFBF5]'
                              : 'border-foreground/12 bg-[#FFFBF5]/60 hover:border-foreground/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                              <Trash2 aria-hidden="true" className="w-3.5 h-3.5 text-foreground/75" />
                              Cancel Without Refund
                            </span>
                            <span
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                cancelRefundMode === 'no-refund'
                                  ? 'border-[#2E1A1F] bg-[#2E1A1F]'
                                  : 'border-foreground/30'
                              }`}
                            >
                              {cancelRefundMode === 'no-refund' && (
                                <Check aria-hidden="true" className="w-2.5 h-2.5 text-white" />
                              )}
                            </span>
                          </div>
                          <p className="text-[11px] text-foreground/70 mt-1.5 leading-relaxed">
                            Closes Daily room, deletes R2 photos, and reopens the slot without
                            touching Stripe. Use for inside-24h cancels, test bookings, or manual
                            Stripe refunds.
                          </p>
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        <label className="inline-flex items-center gap-2 text-xs text-foreground/80 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={cancelNotifyClient}
                            onChange={(e) => setCancelNotifyClient(e.target.checked)}
                            className="h-3.5 w-3.5 accent-[#C83E4D] rounded cursor-pointer"
                          />
                          <span>
                            Email cancellation
                            {cancelRefundMode === 'refund' ? ' & refund receipt' : ''} + calendar
                            removal (<code>.ics</code>) to <strong>{b.clientEmail}</strong>
                          </span>
                        </label>

                        {cancelNotifyClient && (
                          <input
                            type="text"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Optional short note for the email (e.g., Cancelled per your email request — hope to see you soon!)"
                            className="w-full px-3.5 py-2 rounded-xl bg-[#FFFBF5] border border-foreground/15 text-xs text-foreground placeholder:text-foreground/45 focus:border-[#C83E4D] outline-none"
                          />
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-foreground/10">
                        <button
                          type="button"
                          disabled={cancellingId === b.id}
                          onClick={() => setConfirmCancelId(null)}
                          className="px-3.5 py-2 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/75 hover:text-foreground"
                        >
                          Keep Booking
                        </button>
                        <button
                          type="button"
                          disabled={cancellingId === b.id}
                          onClick={() => void handleCancelBooking(b)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-60 ${
                            cancelRefundMode === 'refund'
                              ? 'bg-[#C83E4D] hover:bg-[#A82E3C]'
                              : 'bg-[#2E1A1F] hover:bg-[#42252C]'
                          }`}
                        >
                          {cancellingId === b.id
                            ? cancelRefundMode === 'refund'
                              ? 'Issuing Refund & Cancelling...'
                              : 'Cancelling...'
                            : cancelRefundMode === 'refund'
                              ? 'Confirm Cancel & Issue Refund'
                              : 'Confirm Cancel Without Refund'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 3 Headshots Strip */}
                  {b.headshots.length > 0 && hasLoadedPhotos && (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 pt-3 border-t border-foreground/8">
                      {b.headshots.map((h, i) => {
                        const url = resolvedThumbnails[h.key];
                        return (
                          <div
                            key={h.key}
                            className="rounded-xl overflow-hidden border border-foreground/10 bg-white"
                          >
                            {url ? (
                              <img
                                src={url}
                                alt={`${b.clientName} headshot ${i + 1}`}
                                className="aspect-[4/5] w-full object-cover object-top"
                              />
                            ) : (
                              <div className="aspect-[4/5] flex items-center justify-center text-[10px] text-foreground/45 p-2 text-center">
                                Photo {i + 1}
                              </div>
                            )}
                            <div className="px-2 py-1 text-[10px] text-foreground/65 truncate">
                              Photo {i + 1}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Gift Certificates Management */}
      <section
        id="gift-certificates-section"
        className="scroll-mt-4 rounded-2xl bg-white border border-foreground/10 p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-foreground/10">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B45309]">
              <Gift aria-hidden="true" className="w-3.5 h-3.5" />
              Gift Certificates ({gifts.length})
              {activeGiftCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#006D77]/12 text-[#006D77] text-[10px] font-semibold">
                  {activeGiftCount} Active
                </span>
              )}
            </div>
            <p className="text-xs text-foreground/65 mt-0.5">
              Track purchased &amp; complimentary gift sessions, copy 1-click redemption links,
              resend invitations, or refund unredeemed gifts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => (showIssueGift ? resetComplimentaryGiftForm() : setShowIssueGift(true))}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors ${
              showIssueGift
                ? 'border border-foreground/15 bg-[#FFFBF5] text-foreground/75 hover:text-foreground'
                : 'bg-[#2E1A1F] text-[#FFFBF5] hover:bg-[#42252C]'
            }`}
          >
            {showIssueGift ? (
              <>
                <X aria-hidden="true" className="w-3.5 h-3.5" />
                Close Form
              </>
            ) : (
              <>
                <Plus aria-hidden="true" className="w-3.5 h-3.5" />
                Issue Complimentary Gift
              </>
            )}
          </button>
        </div>

        {/* Inline Complimentary Gift Form */}
        {showIssueGift && (
          <form
            onSubmit={(e) => void handleIssueComplimentaryGift(e)}
            className="rounded-2xl border border-[#B45309]/25 bg-[#FFFBF5] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-foreground/10">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B45309]">
                <Gift aria-hidden="true" className="w-3.5 h-3.5" />
                Issue Complimentary Gift Certificate
              </span>
              <span className="text-[11px] text-foreground/60">
                $0 · Generates a unique WRG code immediately
              </span>
            </div>

            <div className="grid sm:grid-cols-3 gap-3.5">
              <div>
                <label
                  htmlFor="comp-gift-buyer"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/75 mb-1.5"
                >
                  From / Gifted By *
                </label>
                <input
                  id="comp-gift-buyer"
                  type="text"
                  required
                  value={compBuyerName}
                  onChange={(e) => setCompBuyerName(e.target.value)}
                  placeholder="Chiara Hamilton"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-foreground/15 text-sm text-foreground placeholder:text-foreground/45 focus:border-[#8B1538] outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="comp-gift-recipient"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/75 mb-1.5"
                >
                  Recipient Name *
                </label>
                <input
                  id="comp-gift-recipient"
                  type="text"
                  required
                  value={compRecipientName}
                  onChange={(e) => setCompRecipientName(e.target.value)}
                  placeholder="e.g. Hannah Brooks"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-foreground/15 text-sm text-foreground placeholder:text-foreground/45 focus:border-[#8B1538] outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="comp-gift-email"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/75 mb-1.5"
                >
                  Recipient Email (Optional)
                </label>
                <input
                  id="comp-gift-email"
                  type="email"
                  value={compRecipientEmail}
                  onChange={(e) => setCompRecipientEmail(e.target.value)}
                  placeholder="Leave blank to copy link yourself"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-foreground/15 text-sm text-foreground placeholder:text-foreground/45 focus:border-[#8B1538] outline-none"
                />
              </div>
            </div>

            {compRecipientEmail.trim() && (
              <label className="inline-flex items-center gap-2 text-xs text-foreground/80 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={compEmailRecipient}
                  onChange={(e) => setCompEmailRecipient(e.target.checked)}
                  className="rounded border-foreground/25 accent-[#8B1538]"
                />
                Email luxury Wakerobin Beauty gift invitation to {compRecipientEmail.trim()} (no
                price shown)
              </label>
            )}

            <div>
              <label
                htmlFor="comp-gift-message"
                className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/75 mb-1.5"
              >
                Personal Message (Optional)
              </label>
              <input
                id="comp-gift-message"
                type="text"
                maxLength={600}
                value={compPersonalMessage}
                onChange={(e) => setCompPersonalMessage(e.target.value)}
                placeholder="e.g. So excited to discover your season together!"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-foreground/15 text-sm text-foreground placeholder:text-foreground/45 focus:border-[#8B1538] outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-foreground/10">
              <button
                type="button"
                disabled={issuingGift}
                onClick={resetComplimentaryGiftForm}
                className="px-4 py-2 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/75 hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={issuingGift || !compRecipientName.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-xs font-semibold uppercase tracking-wider shadow-sm transition-all disabled:opacity-55"
              >
                <Gift aria-hidden="true" className="w-3.5 h-3.5" />
                {issuingGift ? 'Issuing Gift...' : 'Issue Gift Certificate'}
              </button>
            </div>
          </form>
        )}

        {/* Gift Certificates List */}
        {gifts.length === 0 ? (
          <div className="rounded-xl bg-[#FFFBF5] border border-dashed border-foreground/15 p-8 text-center">
            <Gift aria-hidden="true" className="w-7 h-7 text-foreground/35 mx-auto mb-2" />
            <div className="text-sm font-medium text-foreground">No gift certificates yet</div>
            <p className="text-xs text-foreground/65 mt-1 max-w-md mx-auto">
              Gifts purchased from <strong>Book Now → Gift a Session</strong> and complimentary
              gifts issued above will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {gifts.map((g) => {
              const redeemUrl = `${window.location.origin}/?gift=${encodeURIComponent(g.code)}#book`;
              const isPaidStripe =
                !g.isComplimentary &&
                (g.stripeAmountPaidCents ?? g.amountCents) > 0 &&
                Boolean(g.stripePaymentIntentId || g.stripeSessionId);
              const isConfirmingRefund = confirmRefundGiftId === g.id;
              const isConfirmingDelete = confirmDeleteGiftId === g.id;
              const canDelete =
                g.isComplimentary ||
                g.status === 'cancelled' ||
                g.status === 'refunded' ||
                g.status === 'pending_payment';

              return (
                <div
                  key={g.id}
                  className="rounded-2xl border border-foreground/12 bg-[#FFFBF5] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold tracking-wider text-[#8B1538]">
                          {g.code}
                        </span>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                            g.status === 'active'
                              ? 'bg-[#006D77]/12 text-[#006D77]'
                              : g.status === 'redeemed'
                                ? 'bg-[#8B1538]/12 text-[#8B1538]'
                                : g.status === 'pending_payment'
                                  ? 'bg-[#B45309]/12 text-[#B45309]'
                                  : 'bg-foreground/10 text-foreground/60'
                          }`}
                        >
                          {g.status === 'active'
                            ? 'Active'
                            : g.status === 'redeemed'
                              ? 'Redeemed'
                              : g.status === 'refunded'
                                ? 'Refunded'
                                : g.status === 'cancelled'
                                  ? 'Voided'
                                  : 'Pending Checkout'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-foreground/10 text-[10px] font-medium text-foreground/70">
                          {g.isComplimentary
                            ? 'Complimentary'
                            : g.stripeAmountPaidCents === 0
                              ? 'Paid ($0 Promo)'
                              : `Paid $${((g.stripeAmountPaidCents ?? g.amountCents) / 100).toFixed(0)}`}
                        </span>
                        {g.createdAt && (
                          <span className="text-[11px] text-foreground/55">
                            Issued {formatShortUpdated(g.createdAt)}
                          </span>
                        )}
                      </div>

                      <div className="text-sm text-foreground">
                        <strong>To:</strong> {g.recipientName}
                        {g.recipientEmail && (
                          <span className="text-xs text-foreground/65"> ({g.recipientEmail})</span>
                        )}{' '}
                        <span className="text-foreground/35 mx-1">·</span>{' '}
                        <strong>From:</strong> {g.buyerName}
                        {g.buyerEmail && (
                          <span className="text-xs text-foreground/65"> ({g.buyerEmail})</span>
                        )}
                      </div>

                      {g.personalMessage && (
                        <p className="text-xs italic text-foreground/70 line-clamp-2">
                          &ldquo;{g.personalMessage}&rdquo;
                        </p>
                      )}

                      {g.status === 'redeemed' && (
                        <div className="text-xs text-[#8B1538] font-medium">
                          Redeemed by {g.redeemedByName || g.recipientName}
                          {g.redeemedAt ? ` on ${formatShortUpdated(g.redeemedAt)}` : ''}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {g.status === 'active' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(redeemUrl).then(() => {
                                onToast(`Copied 1-click gift link for ${g.recipientName}`);
                              });
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#006D77] hover:bg-[#005860] text-white text-[11px] font-semibold uppercase tracking-wider transition-colors"
                          >
                            <Link2 aria-hidden="true" className="w-3 h-3" />
                            Copy Gift Link
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(g.code).then(() => {
                                onToast(`Copied gift code ${g.code}`);
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-foreground/15 bg-white text-[11px] font-medium text-foreground/80 hover:border-[#8B1538]"
                          >
                            <Copy aria-hidden="true" className="w-3 h-3" />
                            Code
                          </button>

                          {g.recipientEmail && (
                            <button
                              type="button"
                              disabled={resendingGiftKey === `${g.id}:recipient`}
                              onClick={() => void handleResendGift(g, 'recipient')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-foreground/15 bg-white text-[11px] font-medium text-foreground/80 hover:border-[#8B1538] disabled:opacity-50"
                            >
                              <Mail aria-hidden="true" className="w-3 h-3" />
                              {resendingGiftKey === `${g.id}:recipient`
                                ? 'Sending...'
                                : 'Resend to Recipient'}
                            </button>
                          )}

                          {g.buyerEmail && (
                            <button
                              type="button"
                              disabled={resendingGiftKey === `${g.id}:buyer`}
                              onClick={() => void handleResendGift(g, 'buyer')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-foreground/15 bg-white text-[11px] font-medium text-foreground/80 hover:border-[#8B1538] disabled:opacity-50"
                            >
                              <Send aria-hidden="true" className="w-3 h-3" />
                              {resendingGiftKey === `${g.id}:buyer`
                                ? 'Sending...'
                                : 'Resend to Buyer'}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteGiftId(null);
                              setConfirmRefundGiftId(isConfirmingRefund ? null : g.id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-foreground/15 bg-white text-[11px] font-medium text-foreground/70 hover:border-[#C83E4D] hover:text-[#C83E4D]"
                          >
                            <RotateCcw aria-hidden="true" className="w-3 h-3" />
                            {isPaidStripe ? 'Refund / Void' : 'Void'}
                          </button>
                        </>
                      )}

                      {canDelete && !isConfirmingDelete && (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmRefundGiftId(null);
                            setConfirmDeleteGiftId(g.id);
                          }}
                          title="Delete gift certificate record"
                          className="p-2 rounded-xl border border-foreground/12 bg-white text-foreground/55 hover:border-[#C83E4D] hover:text-[#C83E4D] transition-colors"
                        >
                          <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inline 2-step Refund / Void confirmation */}
                  {isConfirmingRefund && (
                    <div className="rounded-xl bg-white border border-[#C83E4D]/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-foreground/80">
                        {isPaidStripe
                          ? `Refund $${((g.stripeAmountPaidCents ?? g.amountCents) / 100).toFixed(0)} via Stripe and void code ${g.code}, or void without touching Stripe?`
                          : `Void gift code ${g.code} so it can no longer be redeemed?`}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={refundingGiftId === g.id}
                          onClick={() => setConfirmRefundGiftId(null)}
                          className="px-3 py-1.5 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/75"
                        >
                          Cancel
                        </button>
                        {isPaidStripe && (
                          <button
                            type="button"
                            disabled={refundingGiftId === g.id}
                            onClick={() => void handleRefundOrVoidGift(g, true)}
                            className="px-3 py-1.5 rounded-lg bg-[#C83E4D] hover:bg-[#A82E3C] text-white text-[11px] font-semibold"
                          >
                            {refundingGiftId === g.id ? 'Refunding...' : 'Refund via Stripe & Void'}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={refundingGiftId === g.id}
                          onClick={() => void handleRefundOrVoidGift(g, false)}
                          className="px-3 py-1.5 rounded-lg bg-[#2E1A1F] hover:bg-[#42252C] text-white text-[11px] font-semibold"
                        >
                          {refundingGiftId === g.id ? 'Voiding...' : 'Void Code Only'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline 2-step Delete confirmation */}
                  {isConfirmingDelete && (
                    <div className="rounded-xl bg-white border border-[#C83E4D]/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-foreground/80">
                        Permanently delete gift certificate <strong>{g.code}</strong> ({g.recipientName})?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={deletingGiftId === g.id}
                          onClick={() => setConfirmDeleteGiftId(null)}
                          className="px-3 py-1.5 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/75"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={deletingGiftId === g.id}
                          onClick={() => void handleDeleteGift(g)}
                          className="px-3 py-1.5 rounded-lg bg-[#C83E4D] hover:bg-[#A82E3C] text-white text-[11px] font-semibold"
                        >
                          {deletingGiftId === g.id ? 'Deleting...' : 'Confirm Delete'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Availability Editor Grid */}
      <div id="availability-section" className="scroll-mt-4 grid lg:grid-cols-12 gap-5 sm:gap-6">
        {/* Left 7 cols: Weekly Hours + Timezone */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-foreground/10 p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-foreground/10">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8B1538]">
                <Clock aria-hidden="true" className="w-3.5 h-3.5" />
                Weekly Open Hours
              </div>
              <p className="text-xs text-foreground/65 mt-0.5">
                Click any time to open or close a 1-hour slot on the client calendar.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAvailability}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2E1A1F] hover:bg-[#42252C] text-[#FFFBF5] text-[11px] font-semibold uppercase tracking-wider shadow-xs disabled:opacity-60"
              >
                <Save aria-hidden="true" className="w-3.5 h-3.5" />
                {saving ? 'Saving…' : 'Save Availability'}
              </button>
              <div className="relative inline-flex items-center">
                <select
                  aria-label="Studio timezone"
                  value={config.timezone}
                  onChange={(e) => setConfig({ ...config, timezone: e.target.value })}
                  className="appearance-none pl-3 pr-8 py-1.5 rounded-lg bg-[#FFFBF5] border border-foreground/15 text-xs font-medium text-foreground focus:border-[#8B1538] outline-none"
                >
                  {STUDIO_TIMEZONE_OPTIONS.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-foreground/60"
                />
              </div>

              <div className="relative inline-flex items-center">
                <select
                  aria-label="Minimum notice hours"
                  value={config.minNoticeHours}
                  onChange={(e) =>
                    setConfig({ ...config, minNoticeHours: Number(e.target.value) })
                  }
                  className="appearance-none pl-3 pr-8 py-1.5 rounded-lg bg-[#FFFBF5] border border-foreground/15 text-xs font-medium text-foreground focus:border-[#8B1538] outline-none"
                >
                  <option value={12}>12h notice</option>
                  <option value={24}>24h notice</option>
                  <option value={48}>48h notice</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-foreground/60"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {WEEKDAY_NAMES.map(({ index, short, full }) => {
              const slots = config.weeklySlots[index] ?? [];
              return (
                <div
                  key={index}
                  className="flex flex-col sm:flex-row sm:items-center gap-2.5 pb-3 border-b border-foreground/8 last:border-b-0 last:pb-0"
                >
                  <div className="w-24 shrink-0 flex items-center justify-between sm:block">
                    <div className="text-xs font-semibold text-foreground">{full}</div>
                    <button
                      type="button"
                      onClick={() => clearWeekday(index)}
                      className="text-[10px] text-foreground/50 hover:text-[#C83E4D] transition-colors"
                    >
                      {slots.length > 0 ? 'Set Off' : 'Day Off'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 flex-1">
                    {ALL_HOUR_SLOTS.map((time24) => {
                      const active = slots.includes(time24);
                      return (
                        <button
                          key={`${short}-${time24}`}
                          type="button"
                          onClick={() => toggleWeeklySlot(index, time24)}
                          aria-pressed={active}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                            active
                              ? 'border-[#2E1A1F] bg-[#2E1A1F] text-[#FFFBF5]'
                              : 'border-foreground/12 bg-[#FFFBF5] text-foreground/65 hover:border-[#8B1538]/40'
                          }`}
                        >
                          {formatTime24To12(time24).replace(':00 ', '')}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right 5 cols: Block Specific Dates Calendar */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-foreground/10 p-4 sm:p-6 space-y-4">
          <div className="pb-3 border-b border-foreground/10">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#006D77]">
              <CalendarOff aria-hidden="true" className="w-3.5 h-3.5" />
              Block Specific Dates (Days Off)
            </div>
            <p className="text-xs text-foreground/65 mt-0.5">
              Click any date below to block or unblock it on the client calendar.
            </p>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">{monthLabel}</span>
            <div className="flex gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => {
                  const d = new Date(calYear, calMonth - 1, 1);
                  setCalYear(d.getFullYear());
                  setCalMonth(d.getMonth());
                }}
                className="p-1.5 rounded-lg border border-foreground/12 hover:border-[#8B1538]"
              >
                <ChevronLeft aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => {
                  const d = new Date(calYear, calMonth + 1, 1);
                  setCalYear(d.getFullYear());
                  setCalMonth(d.getMonth());
                }}
                className="p-1.5 rounded-lg border border-foreground/12 hover:border-[#8B1538]"
              >
                <ChevronRight aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAY_NAMES.map((w) => (
              <div key={w.index} className="text-[10px] font-semibold text-foreground/50 py-1">
                {w.short}
              </div>
            ))}
            {blockCalCells.map((cell, idx) => {
              if (!cell.key || cell.day === null) {
                return <div key={`b-empty-${idx}`} className="aspect-square" />;
              }
              const blocked = config.blockedDates.includes(cell.key);
              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={cell.isPast}
                  onClick={() => toggleBlockedDate(cell.key!)}
                  className={`aspect-square rounded-lg text-xs font-medium transition-colors ${
                    blocked
                      ? 'bg-[#C83E4D] text-white line-through'
                      : cell.isPast
                        ? 'text-foreground/25 cursor-not-allowed'
                        : 'bg-[#FFFBF5] text-foreground border border-foreground/10 hover:border-[#C83E4D]'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {config.blockedDates.length > 0 && (
            <div className="pt-3 border-t border-foreground/10">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-foreground/60 mb-2">
                Blocked Dates ({config.blockedDates.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {config.blockedDates.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleBlockedDate(d)}
                    className="px-2.5 py-1 rounded-full bg-[#C83E4D]/10 text-[#C83E4D] text-[11px] font-medium hover:bg-[#C83E4D] hover:text-white transition-colors"
                  >
                    {d} ×
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
