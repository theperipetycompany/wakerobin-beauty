import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  Calendar,
  CalendarPlus,
  Camera,
  Check,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  DEFAULT_AVAILABILITY,
  downloadBookingIcsFile,
  formatDisplayDate,
  formatTime24To12,
  getTimezoneShortLabel,
  type AvailabilityConfig,
  type NaturalHairStatus,
  type ReservedSlot,
} from '@/data/booking';
import {
  createBookingCheckout,
  fetchPublicAvailability,
  isLiveBookingApiEnabled,
  sendContactInquiry,
} from '@/app/utils/bookingApi';
import { BookingCalendar } from '@/app/components/BookingCalendar';

const HEADSHOT_SLOTS = [
  {
    id: 0,
    title: '1 · Natural Daylight',
    hint: 'Facing a window, bare skin, hair down',
  },
  {
    id: 1,
    title: '2 · Hair Pulled Back',
    hint: 'Hair off face so jawline & ears show',
  },
  {
    id: 2,
    title: '3 · Close-Up Features',
    hint: 'Closer view of your eyes & features',
  },
] as const;

const MIN_HEADSHOT_PX = 600;
const MAX_HEADSHOT_BYTES = 15 * 1024 * 1024; // 15 MB per photo

interface HeadshotUpload {
  file: File;
  previewUrl: string;
  width: number | null;
  height: number | null;
  lowRes: boolean;
}

interface ConfirmedBookingSummary {
  id?: string;
  date: string;
  time: string;
  timezone: string;
  clientName?: string;
  videoRoomUrl?: string;
  calendarUrl?: string;
  mode: 'live' | 'preview';
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readImageDimensions(url: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

const inputBaseClass =
  'w-full px-5 py-3.5 bg-white/90 backdrop-blur-sm rounded-2xl border-2 border-[#2E1A1F]/12 text-foreground placeholder:text-foreground/50 focus:border-[#8B1538] focus-visible:ring-2 focus-visible:ring-[#8B1538]/30 transition-all duration-300 outline-none';

const fieldLabelClass =
  'block text-[11px] font-medium uppercase tracking-[0.16em] text-foreground/70 mb-1.5 pl-1';

export function Connect() {
  const [activeTab, setActiveTab] = useState<'booking' | 'message'>('booking');
  const [submittedType, setSubmittedType] = useState<'booking' | 'message' | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<ConfirmedBookingSummary | null>(null);
  const [copiedVideoLink, setCopiedVideoLink] = useState(false);
  const [checkoutBanner, setCheckoutBanner] = useState<string | null>(null);

  // Live or local-preview studio availability
  const [availabilityConfig, setAvailabilityConfig] =
    useState<AvailabilityConfig>(DEFAULT_AVAILABILITY);
  const [reservedSlots, setReservedSlots] = useState<ReservedSlot[]>([]);
  const [loadingAvailability, setLoadingAvailability] = useState(true);

  const [contactData, setContactData] = useState({
    name: '',
    email: '',
    message: '',
  });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  const [bookingData, setBookingData] = useState({
    name: '',
    email: '',
    phone: '',
    date: '',
    time: '',
    naturalHairStatus: '' as '' | NaturalHairStatus,
    naturalHairDetail: '',
    notes: '',
  });

  const [headshots, setHeadshots] = useState<
    [HeadshotUpload | null, HeadshotUpload | null, HeadshotUpload | null]
  >([null, null, null]);
  const [formError, setFormError] = useState<string | null>(null);
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [draggingSlot, setDraggingSlot] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const headshotsRef = useRef(headshots);
  headshotsRef.current = headshots;

  const refreshAvailability = useCallback(async () => {
    try {
      const res = await fetchPublicAvailability();
      setAvailabilityConfig(res.config);
      setReservedSlots(res.reservedSlots);
    } catch {
      // Fallback safely to default schedule if API is momentarily unreachable
    } finally {
      setLoadingAvailability(false);
    }
  }, []);

  useEffect(() => {
    void refreshAvailability();

    // Sync availability immediately if Chiara edits hours in another /studio tab
    const onFocus = () => void refreshAvailability();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshAvailability]);

  // Handle return from cancelled Stripe Checkout (?booking=cancelled#book)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('booking') !== 'cancelled') return;

    setCheckoutBanner(
      'Your Stripe payment was cancelled — your selected time slot has been released. You can pick another time whenever you are ready.',
    );

    // Clean query params while preserving hash
    const cleanUrl = `${window.location.pathname}${window.location.hash}`;
    window.history.replaceState(null, '', cleanUrl);
  }, []);

  useEffect(() => {
    return () => {
      headshotsRef.current.forEach((h) => {
        if (h) URL.revokeObjectURL(h.previewUrl);
      });
    };
  }, []);

  const clearHeadshots = () => {
    setHeadshots((prev) => {
      prev.forEach((h) => {
        if (h) URL.revokeObjectURL(h.previewUrl);
      });
      return [null, null, null];
    });
    setFormError(null);
  };

  const assignFilesToSlots = async (startSlot: number, files: FileList | File[]) => {
    const fileArr = Array.from(files);
    if (fileArr.length === 0) return;
    setFormError(null);

    const validated: Array<{ slot: number; upload: HeadshotUpload }> = [];
    const currentSlots = [...headshotsRef.current];

    for (let i = 0; i < fileArr.length; i++) {
      const file = fileArr[i];
      const isHeic = /\.(heic|heif)$/i.test(file.name);
      if (!file.type.startsWith('image/') && !isHeic) {
        setFormError(
          `"${file.name}" is not a supported image file. Please upload JPG, PNG, WebP, or HEIC photos.`,
        );
        continue;
      }
      if (file.size > MAX_HEADSHOT_BYTES) {
        setFormError(
          `"${file.name}" exceeds 15 MB. Please upload a smaller high-resolution photo.`,
        );
        continue;
      }

      const targetSlot = i === 0 ? startSlot : currentSlots.findIndex((s) => s === null);
      if (targetSlot === -1) break;

      const previewUrl = URL.createObjectURL(file);
      const dims = await readImageDimensions(previewUrl);
      const lowRes = dims
        ? Math.min(dims.width, dims.height) < MIN_HEADSHOT_PX
        : file.size < 150 * 1024;

      const upload: HeadshotUpload = {
        file,
        previewUrl,
        width: dims?.width ?? null,
        height: dims?.height ?? null,
        lowRes,
      };
      currentSlots[targetSlot] = upload;
      validated.push({ slot: targetSlot, upload });
    }

    if (validated.length > 0) {
      setHeadshots((prev) => {
        const next: [HeadshotUpload | null, HeadshotUpload | null, HeadshotUpload | null] = [
          ...prev,
        ];
        for (const { slot, upload } of validated) {
          if (next[slot]) URL.revokeObjectURL(next[slot]!.previewUrl);
          next[slot] = upload;
        }
        return next;
      });
    }
  };

  const removeHeadshot = (slotIndex: number) => {
    setFormError(null);
    setHeadshots((prev) => {
      const next: [HeadshotUpload | null, HeadshotUpload | null, HeadshotUpload | null] = [
        ...prev,
      ];
      if (next[slotIndex]) {
        URL.revokeObjectURL(next[slotIndex]!.previewUrl);
        next[slotIndex] = null;
      }
      return next;
    });
  };

  const uploadedCount = headshots.filter(Boolean).length;
  const hasLowRes = headshots.some((h) => h?.lowRes);
  const tzShort = getTimezoneShortLabel(availabilityConfig.timezone);
  const liveApiEnabled = isLiveBookingApiEnabled();

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSubmitting(true);
    try {
      await sendContactInquiry({
        name: contactData.name.trim(),
        email: contactData.email.trim(),
        message: contactData.message.trim(),
      });
      setSubmittedType('message');
      setContactData({ name: '', email: '', message: '' });
    } catch (err) {
      setContactError(
        err instanceof Error
          ? err.message
          : 'Could not send your message right now. Please email hello@wakerobinbeauty.com.',
      );
    } finally {
      setContactSubmitting(false);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutBanner(null);

    if (!bookingData.date || !bookingData.time) {
      setFormError('Please select an available date and time slot on the calendar above.');
      return;
    }

    if (uploadedCount < 3) {
      setFormError(
        `Please upload all 3 natural-light headshot photos (${uploadedCount} of 3 uploaded).`,
      );
      return;
    }

    if (hasLowRes) {
      setFormError(
        `One or more photos are under ${MIN_HEADSHOT_PX}px. Please swap any flagged photo with an original high-resolution camera photo.`,
      );
      return;
    }

    if (!bookingData.naturalHairStatus) {
      setFormError('Please let Chiara know whether the hair in your photos is your natural color.');
      return;
    }

    if (bookingData.naturalHairStatus === 'colored' && !bookingData.naturalHairDetail.trim()) {
      setFormError('Please briefly describe your natural hair color so Chiara has full context.');
      return;
    }

    if (!acceptedPolicy) {
      setFormError(
        'Please review and confirm the 24-hour cancellation & reschedule policy before continuing to payment.',
      );
      return;
    }

    setFormError(null);
    setSubmitting(true);

    try {
      const result = await createBookingCheckout({
        name: bookingData.name.trim(),
        email: bookingData.email.trim(),
        phone: bookingData.phone.trim(),
        date: bookingData.date,
        time: bookingData.time,
        timezone: availabilityConfig.timezone,
        naturalHairStatus: bookingData.naturalHairStatus,
        naturalHairDetail: bookingData.naturalHairDetail.trim(),
        notes: bookingData.notes.trim(),
        headshots: [headshots[0]!.file, headshots[1]!.file, headshots[2]!.file],
      });

      if (result.mode === 'live' && result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
        return;
      }

      // Preview mode completed locally — show verified confirmation card & lock slot
      setConfirmedBooking({
        id: result.booking.id,
        date: result.booking.date,
        time: result.booking.time,
        timezone: result.booking.timezone,
        clientName: result.booking.clientName,
        videoRoomUrl: result.booking.videoRoomUrl,
        mode: 'preview',
      });
      setSubmittedType('booking');
      setBookingData({
        name: '',
        email: '',
        phone: '',
        date: '',
        time: '',
        naturalHairStatus: '',
        naturalHairDetail: '',
        notes: '',
      });
      clearHeadshots();
      setAcceptedPolicy(false);
      void refreshAvailability();
      document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not start checkout right now. Please try again or email hello@wakerobinbeauty.com.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleContactChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setContactData({ ...contactData, [e.target.name]: e.target.value });
  };

  const handleBookingChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setBookingData({ ...bookingData, [e.target.name]: e.target.value });
  };

  return (
    <section
      id="book"
      className="relative py-28 sm:py-36 px-4 overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #FFFBF5 0%, #FFF5F0 50%, #FFFBF5 100%)',
      }}
    >
      {/* Decorative ambient glows */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <motion.div
          className="absolute top-1/4 left-1/4 w-[28rem] h-[28rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255, 107, 107, 0.18) 0%, rgba(255, 107, 107, 0) 70%)',
          }}
          animate={{ scale: [1, 1.2, 1], x: [0, 40, 0], y: [0, -24, 0] }}
          transition={{ duration: 15, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-[28rem] h-[28rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255, 184, 77, 0.2) 0%, rgba(255, 184, 77, 0) 70%)',
          }}
          animate={{ scale: [1, 1.25, 1], x: [0, -40, 0], y: [0, 24, 0] }}
          transition={{ duration: 12, repeat: Infinity }}
        />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9 }}
          className="text-center mb-12"
        >
          <div className="text-sm font-medium tracking-widest uppercase text-[#C83E4D] mb-5">
            Book Now
          </div>
          <h2
            className="text-5xl md:text-7xl mb-6 text-foreground"
            style={{ fontWeight: 500, letterSpacing: '0.01em' }}
          >
            Reserve Your{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C83E4D] via-[#B8286B] to-[#B45309]">
              Color Analysis
            </span>
          </h2>
          <p
            className="text-xl text-foreground/80 max-w-2xl mx-auto italic"
            style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif' }}
          >
            Choose an open time, upload your 3 daylight headshots, and complete checkout to lock in
            your 1-hour session.
          </p>
        </motion.div>

        {/* Single-offering summary card */}
        <div className="max-w-3xl mx-auto mb-10 rounded-2xl border border-[#2E1A1F]/12 bg-white/80 backdrop-blur-sm px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-xs font-medium tracking-[0.18em] uppercase text-[#C83E4D] mb-1">
              Analysis Details
            </div>
            <div className="text-2xl text-foreground display-text font-semibold">
              Personal Color Analysis
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-foreground/75">
              <span className="inline-flex items-center gap-1.5">
                <Clock aria-hidden="true" className="w-4 h-4 text-[#B45309]" />
                60 Minutes (Virtual)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText aria-hidden="true" className="w-4 h-4 text-[#006D77]" />
                Personal Color Profile
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Camera aria-hidden="true" className="w-4 h-4 text-[#8B1538]" />
                3 Daylight Headshots Required
              </span>
            </div>
          </div>
          <div className="sm:text-right shrink-0">
            <div className="text-3xl font-semibold text-[#8B1538] display-text">$100</div>
            <div className="text-xs uppercase tracking-wider text-foreground/65">Paid at Booking</div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex justify-center mb-10">
          <div
            role="tablist"
            aria-label="Booking or general inquiry"
            className="inline-flex gap-1.5 p-1.5 rounded-xl bg-white/85 backdrop-blur-sm border border-[#2E1A1F]/12 shadow-sm"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'booking'}
              onClick={() => setActiveTab('booking')}
              className={`px-6 py-2.5 rounded-lg text-xs sm:text-sm font-medium tracking-wider uppercase transition-all duration-300 focus-visible:outline-2 focus-visible:outline-[#8B1538] ${
                activeTab === 'booking'
                  ? 'bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] text-white shadow-md'
                  : 'text-foreground/80 hover:text-foreground'
              }`}
            >
              <Calendar aria-hidden="true" className="inline-block w-4 h-4 mr-2" />
              Book Now
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'message'}
              onClick={() => setActiveTab('message')}
              className={`px-6 py-2.5 rounded-lg text-xs sm:text-sm font-medium tracking-wider uppercase transition-all duration-300 focus-visible:outline-2 focus-visible:outline-[#8B1538] ${
                activeTab === 'message'
                  ? 'bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] text-white shadow-md'
                  : 'text-foreground/80 hover:text-foreground'
              }`}
            >
              <Send aria-hidden="true" className="inline-block w-4 h-4 mr-2" />
              Ask a Question
            </button>
          </div>
        </div>

        {checkoutBanner && (
          <div
            role="status"
            className="max-w-3xl mx-auto mb-6 rounded-2xl bg-[#FFF5F0] border border-[#C83E4D]/30 px-5 py-4 text-sm text-[#8B1538] flex items-start gap-2.5"
          >
            <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{checkoutBanner}</span>
          </div>
        )}

        {/* Forms */}
        <AnimatePresence mode="wait">
          {submittedType === null ? (
            <motion.div
              key={activeTab}
              role="tabpanel"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              {activeTab === 'booking' ? (
                <form onSubmit={handleBookingSubmit} className="space-y-6 max-w-3xl mx-auto">
                  {/* STEP 1: Interactive Availability Calendar + Time Slot Picker */}
                  <BookingCalendar
                    config={availabilityConfig}
                    reservedSlots={reservedSlots}
                    selectedDate={bookingData.date}
                    selectedTime={bookingData.time}
                    onSelectDate={(date) => {
                      setBookingData((prev) => ({ ...prev, date }));
                      setFormError(null);
                    }}
                    onSelectTime={(time) => {
                      setBookingData((prev) => ({ ...prev, time }));
                      setFormError(null);
                    }}
                    loading={loadingAvailability}
                  />

                  {/* STEP 2: Client Contact Details + 3 Headshot Photos */}
                  <div className="rounded-2xl bg-white/90 backdrop-blur-sm border-2 border-[#2E1A1F]/12 p-5 sm:p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-foreground/10">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8B1538]">
                          <Camera aria-hidden="true" className="w-3.5 h-3.5" />
                          Step 2 · Your Details &amp; 3 Headshot Photos
                        </div>
                        <p className="text-xs text-foreground/70 mt-0.5">
                          Used for your color analysis and personalized demos during our session.
                        </p>
                      </div>

                      <span
                        className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                          uploadedCount === 3 && !hasLowRes
                            ? 'bg-[#006D77]/12 text-[#006D77]'
                            : 'bg-[#2E1A1F]/8 text-foreground/75'
                        }`}
                      >
                        {uploadedCount === 3 && !hasLowRes && (
                          <Check aria-hidden="true" className="w-3.5 h-3.5" />
                        )}
                        {uploadedCount} / 3 Photos
                      </span>
                    </div>

                    {/* Contact Info */}
                    <div className="grid md:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="booking-name" className={fieldLabelClass}>
                          Your Name
                        </label>
                        <input
                          id="booking-name"
                          type="text"
                          name="name"
                          autoComplete="name"
                          required
                          value={bookingData.name}
                          onChange={handleBookingChange}
                          className={inputBaseClass}
                          placeholder="Claire Bennett"
                        />
                      </div>

                      <div>
                        <label htmlFor="booking-email" className={fieldLabelClass}>
                          Email Address
                        </label>
                        <input
                          id="booking-email"
                          type="email"
                          name="email"
                          autoComplete="email"
                          required
                          value={bookingData.email}
                          onChange={handleBookingChange}
                          className={inputBaseClass}
                          placeholder="you@example.com"
                        />
                      </div>

                      <div>
                        <label htmlFor="booking-phone" className={fieldLabelClass}>
                          Phone Number
                        </label>
                        <input
                          id="booking-phone"
                          type="tel"
                          name="phone"
                          autoComplete="tel"
                          required
                          value={bookingData.phone}
                          onChange={handleBookingChange}
                          className={inputBaseClass}
                          placeholder="(555) 123-4567"
                        />
                      </div>
                    </div>

                    {/* Compact Natural-Light Photo Guidelines */}
                    <div className="rounded-xl bg-[#FFFBF5] border border-[#2E1A1F]/10 px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/80">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#B45309]">
                        <Sun aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                        Tips:
                      </span>
                      <span>Indirect daylight</span>
                      <span aria-hidden="true" className="text-foreground/30">·</span>
                      <span>Bare skin, no filters</span>
                      <span aria-hidden="true" className="text-foreground/30">·</span>
                      <span>High-res original (min. {MIN_HEADSHOT_PX}px, up to 15 MB)</span>
                    </div>

                    {/* 3 Visual Dropzone Slots */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {HEADSHOT_SLOTS.map((slot) => {
                        const upload = headshots[slot.id];
                        const isDragging = draggingSlot === slot.id;

                        return (
                          <div
                            key={slot.id}
                            onDragOver={(e) => {
                              e.preventDefault();
                              setDraggingSlot(slot.id);
                            }}
                            onDragLeave={() =>
                              setDraggingSlot((cur) => (cur === slot.id ? null : cur))
                            }
                            onDrop={(e) => {
                              e.preventDefault();
                              setDraggingSlot(null);
                              if (e.dataTransfer.files?.length) {
                                void assignFilesToSlots(slot.id, e.dataTransfer.files);
                              }
                            }}
                            className={`relative rounded-xl overflow-hidden border-2 transition-all ${
                              upload?.lowRes
                                ? 'border-[#C83E4D] bg-[#FFF5F5]'
                                : isDragging
                                  ? 'border-[#8B1538] bg-[#FFF5F0] scale-[1.01]'
                                  : upload
                                    ? 'border-[#006D77]/40 bg-[#FFFBF5]'
                                    : 'border-dashed border-[#2E1A1F]/20 bg-[#FFFBF5]/70 hover:border-[#8B1538]/55'
                            }`}
                          >
                            {upload ? (
                              <div className="flex flex-col h-full">
                                <div className="relative aspect-[4/5] w-full bg-foreground/5 overflow-hidden">
                                  {upload.width ? (
                                    <img
                                      src={upload.previewUrl}
                                      alt={`${slot.title} preview`}
                                      className="w-full h-full object-cover object-top"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-xs text-foreground/70">
                                      <Camera
                                        aria-hidden="true"
                                        className="w-7 h-7 mb-2 text-[#8B1538]"
                                      />
                                      <span className="font-medium truncate max-w-full">
                                        {upload.file.name}
                                      </span>
                                      <span className="text-[11px] opacity-70 mt-0.5">
                                        HEIC photo attached
                                      </span>
                                    </div>
                                  )}

                                  <span
                                    className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold backdrop-blur-sm ${
                                      upload.lowRes
                                        ? 'bg-[#C83E4D] text-white'
                                        : 'bg-[#1F1A1D]/80 text-[#FFFBF5]'
                                    }`}
                                  >
                                    {upload.lowRes ? (
                                      <>
                                        <AlertCircle aria-hidden="true" className="w-3 h-3" />
                                        Low Res
                                      </>
                                    ) : (
                                      <>
                                        <Check aria-hidden="true" className="w-3 h-3 text-[#2EC4B6]" />
                                        High Res
                                      </>
                                    )}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => removeHeadshot(slot.id)}
                                    aria-label={`Remove ${slot.title}`}
                                    className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-[#1F1A1D]/80 hover:bg-[#8B1538] text-white flex items-center justify-center transition-colors"
                                  >
                                    <X aria-hidden="true" className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div className="p-3 flex items-center justify-between gap-2 text-left">
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-foreground truncate">
                                      {slot.title}
                                    </div>
                                    <div className="text-[11px] text-foreground/65 truncate">
                                      {upload.width && upload.height
                                        ? `${upload.width}×${upload.height} · `
                                        : ''}
                                      {formatFileSize(upload.file.size)}
                                    </div>
                                  </div>

                                  <label className="cursor-hover shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#8B1538] hover:underline cursor-pointer">
                                    Swap
                                    <input
                                      type="file"
                                      accept="image/*,.heic,.heif"
                                      onChange={(e) => {
                                        if (e.target.files?.length) {
                                          void assignFilesToSlots(slot.id, e.target.files);
                                        }
                                        e.target.value = '';
                                      }}
                                      className="hidden"
                                    />
                                  </label>
                                </div>
                              </div>
                            ) : (
                              <label
                                htmlFor={`booking-headshot-${slot.id}`}
                                className="cursor-hover flex flex-col items-center justify-center text-center aspect-[4/4.6] sm:aspect-[4/5] p-5 cursor-pointer group"
                              >
                                <div className="w-11 h-11 rounded-full bg-[#8B1538]/10 text-[#8B1538] group-hover:bg-[#8B1538] group-hover:text-white flex items-center justify-center mb-3 transition-colors">
                                  <Upload aria-hidden="true" className="w-5 h-5" />
                                </div>
                                <div className="text-xs font-semibold text-foreground mb-1">
                                  {slot.title}
                                </div>
                                <div className="text-[11px] text-foreground/65 leading-snug mb-3">
                                  {slot.hint}
                                </div>
                                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B1538]">
                                  Choose or Drop Photo
                                </span>
                                <input
                                  id={`booking-headshot-${slot.id}`}
                                  type="file"
                                  accept="image/*,.heic,.heif"
                                  multiple
                                  onChange={(e) => {
                                    if (e.target.files?.length) {
                                      void assignFilesToSlots(slot.id, e.target.files);
                                    }
                                    e.target.value = '';
                                  }}
                                  className="hidden"
                                />
                              </label>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Natural Hair Color Question */}
                    <div className="rounded-xl bg-[#FFFBF5] border border-[#2E1A1F]/10 p-4 space-y-3">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground/75">
                          Is the hair in your photos your natural hair color?
                        </div>
                        <p className="text-xs text-foreground/65 mt-0.5">
                          Helpful context if your hair is colored, highlighted, or naturally greying.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            { id: 'natural', label: 'Yes — Natural Color' },
                            { id: 'colored', label: 'No — Dyed / Highlighted' },
                            { id: 'grey', label: 'Naturally Grey / Silver' },
                          ] as const
                        ).map((opt) => {
                          const selected = bookingData.naturalHairStatus === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => {
                                setBookingData((prev) => ({
                                  ...prev,
                                  naturalHairStatus: opt.id,
                                  naturalHairDetail: opt.id === 'natural' ? '' : prev.naturalHairDetail,
                                }));
                                setFormError(null);
                              }}
                              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all ${
                                selected
                                  ? 'border-[#8B1538] bg-[#8B1538] text-white shadow-xs'
                                  : 'border-[#2E1A1F]/15 bg-white text-foreground/80 hover:border-[#8B1538]/50'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      {(bookingData.naturalHairStatus === 'colored' ||
                        bookingData.naturalHairStatus === 'grey') && (
                        <div>
                          <label htmlFor="booking-natural-hair" className={fieldLabelClass}>
                            {bookingData.naturalHairStatus === 'colored'
                              ? 'What is your natural hair color?'
                              : 'Natural hair color before greying (Optional)'}
                          </label>
                          <input
                            id="booking-natural-hair"
                            type="text"
                            name="naturalHairDetail"
                            required={bookingData.naturalHairStatus === 'colored'}
                            value={bookingData.naturalHairDetail}
                            onChange={handleBookingChange}
                            className={inputBaseClass}
                            placeholder={
                              bookingData.naturalHairStatus === 'colored'
                                ? 'e.g. Medium ash brown, dark espresso, golden blonde'
                                : 'e.g. Dark brown, warm auburn'
                            }
                          />
                        </div>
                      )}
                    </div>

                    {/* Optional Notes */}
                    <div>
                      <label htmlFor="booking-notes" className={fieldLabelClass}>
                        Color History or Questions (Optional)
                      </label>
                      <textarea
                        id="booking-notes"
                        name="notes"
                        value={bookingData.notes}
                        onChange={handleBookingChange}
                        rows={3}
                        className={`${inputBaseClass} resize-none`}
                        placeholder="Have you explored color theory before, or anything you want Chiara to know?"
                      />
                    </div>
                  </div>

                  {/* STEP 3: PCI-Compliant Stripe $100 Checkout Summary */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#2E1A1F] to-[#1A0D12] text-[#FFFBF5] p-6 sm:p-7 shadow-xl space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/12">
                      <div>
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FFB84D]">
                          <CreditCard aria-hidden="true" className="w-3.5 h-3.5" />
                          Step 3 · Review &amp; Secure Payment
                        </div>
                        <p className="text-xs text-[#FFFBF5]/75 mt-1">
                          Card, Apple Pay, and Google Pay processed securely via Stripe Checkout.
                        </p>
                      </div>

                      <div className="inline-flex items-center gap-1.5 text-[11px] text-[#2EC4B6] font-medium">
                        <ShieldCheck aria-hidden="true" className="w-4 h-4" />
                        256-Bit Encrypted · Stripe
                      </div>
                    </div>

                    {/* Summary Rows */}
                    <div className="space-y-2.5 text-sm">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#FFFBF5]/70">Service</span>
                        <span className="font-medium text-right">
                          Personal Color Analysis (60 min virtual)
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#FFFBF5]/70">Selected Time</span>
                        <span
                          className={`font-medium text-right ${
                            bookingData.date && bookingData.time
                              ? 'text-[#FFFBF5]'
                              : 'text-[#FFB84D]'
                          }`}
                        >
                          {bookingData.date && bookingData.time
                            ? `${formatDisplayDate(bookingData.date)} · ${formatTime24To12(bookingData.time)} ${tzShort}`
                            : 'Select a date & time in Step 1'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#FFFBF5]/70">Video Consultation</span>
                        <span className="font-medium text-right text-[#FFFBF5]/90">
                          Private browser room · No app download
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#FFFBF5]/70">Daylight Headshots</span>
                        <span
                          className={`font-medium ${
                            uploadedCount === 3 && !hasLowRes
                              ? 'text-[#2EC4B6]'
                              : 'text-[#FFB84D]'
                          }`}
                        >
                          {uploadedCount === 3 && !hasLowRes
                            ? '3 / 3 Ready ✓'
                            : `${uploadedCount} / 3 Uploaded`}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-4 pt-3 mt-2 border-t border-white/12">
                        <span className="text-xs uppercase tracking-[0.18em] text-[#FFFBF5]/70">
                          Total Due at Booking
                        </span>
                        <span className="text-3xl font-semibold display-text text-[#FFFBF5]">
                          $100.00
                        </span>
                      </div>
                    </div>

                    {/* Accepted Payment Methods */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#FFFBF5]/65">
                      <div className="flex flex-wrap items-center gap-2">
                        {['Visa', 'Mastercard', 'Amex', 'Apple Pay', 'Google Pay'].map((brand) => (
                          <span
                            key={brand}
                            className="px-2.5 py-1 rounded-md bg-white/[0.08] border border-white/12 text-[#FFFBF5]/85 font-medium"
                          >
                            {brand}
                          </span>
                        ))}
                      </div>
                      {!liveApiEnabled && (
                        <span className="text-[#FFB84D]/85">
                          Local preview mode · Connects to live Stripe on deploy
                        </span>
                      )}
                    </div>

                    {/* 24-Hour Cancellation & Reschedule Policy + Consent */}
                    <div className="rounded-xl bg-white/[0.06] border border-white/12 p-4 space-y-3 text-xs leading-relaxed text-[#FFFBF5]/80">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FFB84D]">
                        24-Hour Reschedule &amp; Cancellation Policy
                      </div>
                      <ul className="space-y-1.5 text-[12px]">
                        <li>
                          <strong className="text-[#FFFBF5]">24+ hours before your session:</strong>{' '}
                          Free rescheduling or a full $100 refund — simply email{' '}
                          <span className="text-[#FFFBF5] underline decoration-white/30">
                            hello@wakerobinbeauty.com
                          </span>
                          .
                        </li>
                        <li>
                          <strong className="text-[#FFFBF5]">Within 24 hours:</strong> Because Chiara
                          reviews your 3 daylight photos and prepares your color demos ahead of our
                          call, cancellations inside 24 hours are non-refundable (one-time
                          reschedules may still be accommodated when possible).
                        </li>
                      </ul>
                      <label className="flex items-start gap-2.5 pt-2 border-t border-white/10 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={acceptedPolicy}
                          onChange={(e) => {
                            setAcceptedPolicy(e.target.checked);
                            if (e.target.checked) setFormError(null);
                          }}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/30 accent-[#C83E4D] cursor-pointer"
                        />
                        <span className="text-[12px] text-[#FFFBF5]/95 font-medium">
                          I understand and agree to the 24-hour cancellation &amp; reschedule policy.
                        </span>
                      </label>
                    </div>

                    {formError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl bg-[#C83E4D]/25 border border-[#FF8FB3]/40 px-4 py-3 text-xs text-[#FFFBF5]"
                      >
                        <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5 text-[#FFB84D]" />
                        <span>{formError}</span>
                      </div>
                    )}

                    <motion.button
                      type="submit"
                      disabled={submitting}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      className="w-full px-8 py-4.5 bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 disabled:opacity-60 text-white rounded-xl shadow-xl transition-all duration-300 text-sm sm:text-base tracking-wider uppercase font-semibold flex items-center justify-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFB84D]"
                    >
                      <Lock aria-hidden="true" className="w-4 h-4" />
                      {submitting
                        ? liveApiEnabled
                          ? 'Uploading Photos & Opening Stripe...'
                          : 'Confirming Preview Booking...'
                        : liveApiEnabled
                          ? 'Continue to Stripe Payment — $100'
                          : 'Pay $100 & Confirm Booking'}
                    </motion.button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-5 max-w-2xl mx-auto">
                  <div>
                    <label htmlFor="contact-name" className={fieldLabelClass}>
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      name="name"
                      autoComplete="name"
                      required
                      value={contactData.name}
                      onChange={handleContactChange}
                      className={inputBaseClass}
                      placeholder="Claire Bennett"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-email" className={fieldLabelClass}>
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      name="email"
                      autoComplete="email"
                      required
                      value={contactData.email}
                      onChange={handleContactChange}
                      className={inputBaseClass}
                      placeholder="you@example.com"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-message" className={fieldLabelClass}>
                      Your Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      required
                      value={contactData.message}
                      onChange={handleContactChange}
                      rows={5}
                      className={`${inputBaseClass} resize-none`}
                      placeholder="Ask me anything about color analysis..."
                    />
                  </div>

                  {contactError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl bg-[#FFF5F0] border border-[#C83E4D]/30 px-4 py-3 text-xs text-[#8B1538]"
                    >
                      <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{contactError}</span>
                    </div>
                  )}

                  <motion.button
                    type="submit"
                    disabled={contactSubmitting}
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    className="w-full px-8 py-5 bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 disabled:opacity-60 text-white rounded-2xl shadow-xl transition-all duration-300 text-base sm:text-lg tracking-wider uppercase font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8B1538]"
                  >
                    <Send aria-hidden="true" className="inline-block w-5 h-5 mr-2.5" />
                    {contactSubmitting ? 'Sending Message...' : 'Send Message'}
                  </motion.button>
                </form>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="success"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-2xl mx-auto rounded-3xl bg-white border border-foreground/12 shadow-xl text-center p-10 sm:p-12"
            >
              <motion.div
                className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-[#8B1538] to-[#C83E4D] flex items-center justify-center"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1.5 }}
              >
                <Sparkles aria-hidden="true" className="w-10 h-10 text-white" />
              </motion.div>
              <h3 className="text-4xl md:text-5xl mb-4 text-foreground" style={{ fontWeight: 600 }}>
                {submittedType === 'booking' ? 'Color Analysis Booked!' : 'Message Received!'}
              </h3>

              {submittedType === 'booking' && confirmedBooking ? (
                <div className="space-y-5">
                  <p className="text-base sm:text-lg text-foreground/80 max-w-lg mx-auto">
                    Your <strong>$100 Personal Color Analysis</strong> is confirmed and your 3
                    daylight headshots have been delivered to Chiara.
                  </p>

                  {confirmedBooking.date && confirmedBooking.time && (
                    <div className="inline-flex flex-wrap items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFFBF5] border border-foreground/12 text-sm font-semibold text-foreground">
                      <Calendar aria-hidden="true" className="w-4 h-4 text-[#8B1538]" />
                      <span>
                        {formatDisplayDate(confirmedBooking.date)} at{' '}
                        {formatTime24To12(confirmedBooking.time)}{' '}
                        {getTimezoneShortLabel(confirmedBooking.timezone)}
                      </span>
                    </div>
                  )}

                  {confirmedBooking.videoRoomUrl && (
                    <div className="max-w-lg mx-auto rounded-2xl bg-[#FFFBF5] border border-[#006D77]/25 p-5 text-left space-y-3">
                      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#006D77]">
                        <Video aria-hidden="true" className="w-3.5 h-3.5" />
                        Your Private Video Consultation Room
                      </div>
                      <p className="text-xs text-foreground/75 leading-relaxed">
                        Join right in Safari or Chrome — no app download needed. Your room opens 15
                        minutes before your appointment, and we&apos;ve also sent this link to your
                        email.
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <a
                          href={confirmedBooking.videoRoomUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#006D77] hover:bg-[#005860] text-white text-xs font-semibold uppercase tracking-wider transition-colors"
                        >
                          <ExternalLink aria-hidden="true" className="w-3.5 h-3.5" />
                          Open Video Room
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            if (!confirmedBooking.videoRoomUrl) return;
                            void navigator.clipboard
                              ?.writeText(confirmedBooking.videoRoomUrl)
                              .then(() => {
                                setCopiedVideoLink(true);
                                window.setTimeout(() => setCopiedVideoLink(false), 2200);
                              });
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/80 hover:border-[#8B1538] transition-colors"
                        >
                          {copiedVideoLink ? (
                            <Check aria-hidden="true" className="w-3.5 h-3.5 text-[#006D77]" />
                          ) : (
                            <Copy aria-hidden="true" className="w-3.5 h-3.5" />
                          )}
                          {copiedVideoLink ? 'Link Copied' : 'Copy Link'}
                        </button>
                      </div>
                    </div>
                  )}

                  {confirmedBooking.date && confirmedBooking.time && (
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      {confirmedBooking.calendarUrl ? (
                        <a
                          href={confirmedBooking.calendarUrl}
                          download="wakerobin-color-analysis.ics"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-foreground/15 bg-white hover:border-[#8B1538] text-xs font-semibold uppercase tracking-wider text-foreground transition-colors"
                        >
                          <CalendarPlus aria-hidden="true" className="w-4 h-4 text-[#8B1538]" />
                          Add to Calendar (.ics)
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            downloadBookingIcsFile({
                              id: confirmedBooking.id,
                              date: confirmedBooking.date,
                              time: confirmedBooking.time,
                              timezone: confirmedBooking.timezone,
                              clientName: confirmedBooking.clientName,
                              videoUrl: confirmedBooking.videoRoomUrl,
                              role: 'client',
                            })
                          }
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-foreground/15 bg-white hover:border-[#8B1538] text-xs font-semibold uppercase tracking-wider text-foreground transition-colors"
                        >
                          <CalendarPlus aria-hidden="true" className="w-4 h-4 text-[#8B1538]" />
                          Add to Calendar (.ics)
                        </button>
                      )}
                    </div>
                  )}

                  {confirmedBooking.mode === 'live' && (
                    <p className="text-xs text-foreground/65 max-w-md mx-auto">
                      A confirmation email with your calendar invite and private video link is on
                      its way to your inbox.
                    </p>
                  )}

                  {confirmedBooking.mode === 'preview' && (
                    <p className="text-xs text-[#006D77] bg-[#006D77]/8 border border-[#006D77]/20 rounded-xl px-4 py-2.5 max-w-md mx-auto">
                      Preview mode: booking &amp; 3 headshots saved locally into{' '}
                      <strong>/studio → Schedule</strong> (live Stripe Checkout, Daily.co video
                      rooms, confirmation email, and SMS alerts activate on the deployed Worker).
                    </p>
                  )}

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedType(null);
                        setConfirmedBooking(null);
                        setCopiedVideoLink(false);
                      }}
                      className="text-xs font-semibold uppercase tracking-wider text-[#8B1538] hover:underline"
                    >
                      Book Another Session
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-lg text-foreground/80 max-w-lg mx-auto">
                    Your note has been delivered to Chiara — she&apos;ll be in touch within 24
                    hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedType(null)}
                    className="text-xs font-semibold uppercase tracking-wider text-[#8B1538] hover:underline"
                  >
                    Send Another Message
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-14 text-center text-foreground/80 text-sm">
          <p>
            <a
              href="mailto:hello@wakerobinbeauty.com"
              className="font-medium underline decoration-[#C83E4D]/60 underline-offset-4 hover:text-[#8B1538] transition-colors"
            >
              hello@wakerobinbeauty.com
            </a>
          </p>
          <p className="mt-2 text-foreground/75">Virtual color analysis worldwide</p>
        </div>
      </div>
    </section>
  );
}
