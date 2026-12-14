import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Camera,
  Check,
  Clock,
  Mail,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import {
  HEADSHOT_SLOT_META,
  formatDisplayDate,
  formatTime24To12,
  getTimezoneShortLabel,
} from '@/data/booking';
import {
  isSupportedImageUpload,
  normalizePhotoFile,
} from '@/app/utils/normalizePhotoFile';
import {
  fetchPhotoRequestDetails,
  submitRequestedPhotos,
  type PhotoRequestDetails,
} from '@/app/utils/bookingApi';

const MIN_HEADSHOT_PX = 600;
const MAX_HEADSHOT_BYTES = 15 * 1024 * 1024;

interface UploadedPhoto {
  file: File;
  previewUrl: string;
  width: number | null;
  height: number | null;
  lowRes: boolean;
}

function readImageDimensions(
  objectUrl: string,
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = objectUrl;
  });
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface PhotoUploadRequestPageProps {
  token: string;
  onDismiss: (targetPath?: string) => void;
}

export function PhotoUploadRequestPage({ token, onDismiss }: PhotoUploadRequestPageProps) {
  const [details, setDetails] = useState<PhotoRequestDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [uploads, setUploads] = useState<Partial<Record<1 | 2 | 3, UploadedPhoto>>>({});
  const [showOptionalSlots, setShowOptionalSlots] = useState(false);
  const [draggingSlot, setDraggingSlot] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSlots, setSubmittedSlots] = useState<number[] | null>(null);

  const uploadsRef = useRef(uploads);
  uploadsRef.current = uploads;

  // Keep private tokenized photo-upload links out of search engines
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    fetchPhotoRequestDetails(token)
      .then((res) => {
        if (cancelled) return;
        setDetails(res);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'This photo upload link has expired or is no longer valid.',
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    return () => {
      Object.values(uploadsRef.current).forEach((u) => {
        if (u) URL.revokeObjectURL(u.previewUrl);
      });
    };
  }, []);

  const assignFileToSlot = async (slot: 1 | 2 | 3, rawFile: File) => {
    setFormError(null);
    if (!isSupportedImageUpload(rawFile)) {
      setFormError(
        `"${rawFile.name}" is not a supported image file. Please upload a JPG, PNG, WebP, or HEIC photo.`,
      );
      return;
    }
    if (rawFile.size > MAX_HEADSHOT_BYTES) {
      setFormError(`"${rawFile.name}" exceeds 15 MB. Please upload a smaller high-resolution photo.`);
      return;
    }

    let file: File;
    try {
      file = await normalizePhotoFile(rawFile, { maxSide: 2400, quality: 0.92 });
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : `Could not convert "${rawFile.name}". Please upload a JPG or PNG photo.`,
      );
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const dims = await readImageDimensions(previewUrl);
    const lowRes = dims
      ? Math.min(dims.width, dims.height) < MIN_HEADSHOT_PX
      : file.size < 150 * 1024;

    setUploads((prev) => {
      if (prev[slot]) URL.revokeObjectURL(prev[slot]!.previewUrl);
      return {
        ...prev,
        [slot]: {
          file,
          previewUrl,
          width: dims?.width ?? null,
          height: dims?.height ?? null,
          lowRes,
        },
      };
    });
  };

  const removeSlot = (slot: 1 | 2 | 3) => {
    setFormError(null);
    setUploads((prev) => {
      const next = { ...prev };
      if (next[slot]) {
        URL.revokeObjectURL(next[slot]!.previewUrl);
        delete next[slot];
      }
      return next;
    });
  };

  const requestedSet = new Set(details?.requestedSlots ?? [1, 2, 3]);
  const visibleMeta = HEADSHOT_SLOT_META.filter(
    (m) => showOptionalSlots || requestedSet.has(m.slot),
  );
  const optionalHiddenCount = HEADSHOT_SLOT_META.length - requestedSet.size;
  const hasLowRes = Object.values(uploads).some((u) => u?.lowRes);
  const missingRequested = (details?.requestedSlots ?? []).filter(
    (s) => !uploads[s as 1 | 2 | 3],
  );
  const uploadedTotal = Object.keys(uploads).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details) return;

    if (missingRequested.length > 0) {
      const names = missingRequested
        .map((s) => HEADSHOT_SLOT_META.find((m) => m.slot === s)?.title || `Photo ${s}`)
        .join(', ');
      setFormError(`Please attach the requested photo(s) before sending: ${names}.`);
      return;
    }

    if (hasLowRes) {
      setFormError(
        `One or more photos are under ${MIN_HEADSHOT_PX}px. Please swap any flagged photo with an original high-resolution camera photo.`,
      );
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const filesBySlot: Partial<Record<1 | 2 | 3, File>> = {};
      for (const slot of [1, 2, 3] as const) {
        if (uploads[slot]) filesBySlot[slot] = uploads[slot]!.file;
      }
      const res = await submitRequestedPhotos(token, filesBySlot);
      setSubmittedSlots(res.updatedSlots);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not upload your photos. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const tzShort = details ? getTimezoneShortLabel(details.timezone) : 'ET';

  return (
    <section
      className="min-h-screen pt-28 sm:pt-36 pb-24 px-4"
      style={{
        background: 'linear-gradient(135deg, #FFFBF5 0%, #FFF5F0 50%, #FFFBF5 100%)',
      }}
    >
      <div className="max-w-3xl mx-auto">
        {loading ? (
          <div className="rounded-3xl bg-white border border-foreground/12 shadow-xl text-center p-12 space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-[#8B1538] to-[#C83E4D] flex items-center justify-center animate-pulse">
              <Camera aria-hidden="true" className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-3xl text-foreground" style={{ fontWeight: 500 }}>
              Loading Your Photo Request…
            </h1>
          </div>
        ) : loadError || !details ? (
          <div className="rounded-3xl bg-white border border-foreground/12 shadow-xl text-center p-10 sm:p-14 space-y-5">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#C83E4D]/12 text-[#C83E4D] flex items-center justify-center">
              <AlertCircle aria-hidden="true" className="w-7 h-7" />
            </div>
            <h1 className="text-3xl sm:text-4xl text-foreground" style={{ fontWeight: 500 }}>
              Upload Link Unavailable
            </h1>
            <p className="text-sm sm:text-base text-foreground/75 max-w-md mx-auto">
              {loadError || 'This photo upload link has expired or is no longer valid.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href="mailto:hello@wakerobinbeauty.com"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-semibold uppercase tracking-wider hover:bg-[#42252C]"
              >
                <Mail aria-hidden="true" className="w-3.5 h-3.5" />
                Email Chiara
              </a>
              <button
                type="button"
                onClick={() => onDismiss('/')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-foreground/15 text-xs font-semibold uppercase tracking-wider text-foreground/80 hover:border-[#8B1538]"
              >
                <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                Return to Home
              </button>
            </div>
          </div>
        ) : submittedSlots ? (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="rounded-3xl bg-white border border-foreground/12 shadow-xl p-10 sm:p-14 text-center space-y-6"
          >
            <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[#006D77] to-[#2EC4B6] flex items-center justify-center shadow-md">
              <Check aria-hidden="true" className="w-8 h-8 text-white" strokeWidth={2.5} />
            </div>
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#006D77]">
              Photos Received
            </div>
            <h1 className="text-4xl sm:text-5xl text-foreground" style={{ fontWeight: 500 }}>
              Thank You, {details.clientFirstName}!
            </h1>
            <p className="text-base text-foreground/80 max-w-lg mx-auto leading-relaxed">
              Your updated{' '}
              <strong>
                {submittedSlots
                  .map((s) => HEADSHOT_SLOT_META.find((m) => m.slot === s)?.title || `Photo ${s}`)
                  .join(', ')}
              </strong>{' '}
              {submittedSlots.length === 1 ? 'has' : 'have'} been securely delivered to Chiara&apos;s
              private studio, and we&apos;ve notified her by email.
            </p>
            <div className="rounded-2xl bg-[#FFFBF5] border border-foreground/12 p-4 max-w-md mx-auto text-xs text-foreground/75 space-y-1">
              <div className="font-semibold text-[#8B1538] uppercase tracking-wider text-[10px]">
                Appointment Time Unchanged
              </div>
              <div className="text-sm font-medium text-foreground">
                {formatDisplayDate(details.appointmentDate)} ·{' '}
                {formatTime24To12(details.appointmentTime)} {tzShort}
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onDismiss('/')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-semibold uppercase tracking-wider hover:bg-[#42252C]"
              >
                <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                Return to Wakerobin Beauty
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl bg-white border border-foreground/12 shadow-xl p-6 sm:p-10 space-y-6"
          >
            {/* Header */}
            <div className="space-y-3 pb-5 border-b border-foreground/10">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#C83E4D]">
                <Sparkles aria-hidden="true" className="w-3.5 h-3.5" />
                Private Photo Update
              </div>
              <h1
                className="text-3xl sm:text-5xl text-foreground leading-tight"
                style={{ fontWeight: 500 }}
              >
                Hi {details.clientFirstName}, Let&apos;s Refresh Your Photo
                {details.requestedSlots.length > 1 ? 's' : ''}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/75">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#8B1538]">
                  <Calendar aria-hidden="true" className="w-3.5 h-3.5" />
                  {formatDisplayDate(details.appointmentDate)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock aria-hidden="true" className="w-3.5 h-3.5 text-[#B45309]" />
                  {formatTime24To12(details.appointmentTime)} {tzShort}
                </span>
              </div>
            </div>

            {details.fulfilled && (
              <div className="rounded-2xl bg-[#F2FAF9] border border-[#006D77]/25 px-4 py-3 text-xs text-[#006D77] flex items-center gap-2">
                <Check aria-hidden="true" className="w-4 h-4 shrink-0" />
                <span>
                  You already submitted updated photos using this link — you&apos;re all set! If you
                  want to send a newer shot, you can still upload below.
                </span>
              </div>
            )}

            {/* Chiara's Guidance & Note */}
            {(details.reasons.length > 0 || details.note) && (
              <div className="rounded-2xl bg-[#FFFBF5] border border-[#8B1538]/18 p-5 space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8B1538]">
                  What Chiara Is Looking For
                </div>
                {details.note && (
                  <p className="text-sm text-foreground leading-relaxed bg-white border-l-3 border-[#8B1538] rounded-r-xl px-4 py-3">
                    &ldquo;{details.note}&rdquo;
                  </p>
                )}
                {details.reasons.length > 0 && (
                  <ul className="space-y-1.5 text-xs sm:text-sm text-foreground/80">
                    {details.reasons.map((r) => (
                      <li key={r} className="flex items-start gap-2">
                        <Check
                          aria-hidden="true"
                          className="w-3.5 h-3.5 text-[#8B1538] shrink-0 mt-0.5"
                        />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Quick Daylight Reminder */}
            <div className="rounded-xl bg-[#FFFBF5] border border-foreground/10 px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/80">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#B45309]">
                <Sun aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                Quick Checklist:
              </span>
              <span>Face a bright window (indirect daylight)</span>
              <span aria-hidden="true" className="text-foreground/30">·</span>
              <span>Bare skin, no filters</span>
              <span aria-hidden="true" className="text-foreground/30">·</span>
              <span>Original camera file (min. {MIN_HEADSHOT_PX}px)</span>
            </div>

            {/* Upload Slot Cards */}
            <div
              className={`grid gap-4 ${
                visibleMeta.length === 1
                  ? 'grid-cols-1 max-w-xs mx-auto'
                  : visibleMeta.length === 2
                    ? 'grid-cols-1 sm:grid-cols-2 max-w-xl mx-auto'
                    : 'grid-cols-1 sm:grid-cols-3'
              }`}
            >
              {visibleMeta.map((slotMeta) => {
                const upload = uploads[slotMeta.slot];
                const isRequested = requestedSet.has(slotMeta.slot);
                const isDragging = draggingSlot === slotMeta.slot;

                return (
                  <div
                    key={slotMeta.slot}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDraggingSlot(slotMeta.slot);
                    }}
                    onDragLeave={() =>
                      setDraggingSlot((cur) => (cur === slotMeta.slot ? null : cur))
                    }
                    onDrop={(e) => {
                      e.preventDefault();
                      setDraggingSlot(null);
                      const file = e.dataTransfer.files?.[0];
                      if (file) void assignFileToSlot(slotMeta.slot, file);
                    }}
                    className={`relative rounded-xl overflow-hidden border-2 transition-all ${
                      upload?.lowRes
                        ? 'border-[#C83E4D] bg-[#FFF5F5]'
                        : isDragging
                          ? 'border-[#8B1538] bg-[#FFF5F0] scale-[1.01]'
                          : upload
                            ? 'border-[#006D77]/45 bg-[#FFFBF5]'
                            : isRequested
                              ? 'border-dashed border-[#8B1538]/40 bg-[#FFFBF5]/80 hover:border-[#8B1538]'
                              : 'border-dashed border-foreground/20 bg-[#FFFBF5]/50 hover:border-[#8B1538]/55'
                    }`}
                  >
                    {upload ? (
                      <div className="flex flex-col h-full">
                        <div className="relative aspect-[4/5] w-full bg-foreground/5 overflow-hidden">
                          {upload.width ? (
                            <img
                              src={upload.previewUrl}
                              alt={`${slotMeta.title} preview`}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-xs text-foreground/70">
                              <Camera aria-hidden="true" className="w-7 h-7 mb-2 text-[#8B1538]" />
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
                            onClick={() => removeSlot(slotMeta.slot)}
                            aria-label={`Remove ${slotMeta.title}`}
                            className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-[#1F1A1D]/80 hover:bg-[#8B1538] text-white flex items-center justify-center transition-colors"
                          >
                            <X aria-hidden="true" className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="p-3 flex items-center justify-between gap-2 text-left">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-foreground truncate">
                              {slotMeta.title}
                            </div>
                            <div className="text-[11px] text-foreground/65 truncate">
                              {upload.width && upload.height
                                ? `${upload.width}×${upload.height} · `
                                : ''}
                              {formatFileSize(upload.file.size)}
                            </div>
                          </div>

                          <label className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#8B1538] hover:underline cursor-pointer">
                            Swap
                            <input
                              type="file"
                              accept="image/*,.heic,.heif"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void assignFileToSlot(slotMeta.slot, file);
                                e.target.value = '';
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    ) : (
                      <label
                        htmlFor={`retake-slot-${slotMeta.slot}`}
                        className="flex flex-col items-center justify-center text-center aspect-[4/4.6] sm:aspect-[4/5] p-5 cursor-pointer group"
                      >
                        <span
                          className={`mb-3 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                            isRequested
                              ? 'bg-[#8B1538]/12 text-[#8B1538]'
                              : 'bg-foreground/8 text-foreground/60'
                          }`}
                        >
                          {isRequested ? 'Requested' : 'Optional'}
                        </span>
                        <div className="w-11 h-11 rounded-full bg-[#8B1538]/10 text-[#8B1538] group-hover:bg-[#8B1538] group-hover:text-white flex items-center justify-center mb-3 transition-colors">
                          <Upload aria-hidden="true" className="w-5 h-5" />
                        </div>
                        <div className="text-xs font-semibold text-foreground mb-1">
                          {slotMeta.title}
                        </div>
                        <div className="text-[11px] text-foreground/65 leading-snug mb-3">
                          {slotMeta.hint}
                        </div>
                        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B1538]">
                          Choose or Drop Photo
                        </span>
                        <input
                          id={`retake-slot-${slotMeta.slot}`}
                          type="file"
                          accept="image/*,.heic,.heif"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void assignFileToSlot(slotMeta.slot, file);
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

            {optionalHiddenCount > 0 && !showOptionalSlots && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setShowOptionalSlots(true)}
                  className="text-xs font-medium text-foreground/65 hover:text-[#8B1538] underline underline-offset-4"
                >
                  Want to replace {optionalHiddenCount === 1 ? 'another photo' : 'other photos'}{' '}
                  too? Show all 3 slots
                </button>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-[#C83E4D]/12 border border-[#C83E4D]/35 px-4 py-3 text-xs text-[#8B1538]"
              >
                <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || uploadedTotal === 0}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 disabled:opacity-55 text-white text-sm font-semibold uppercase tracking-wider shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <Upload aria-hidden="true" className="w-4 h-4" />
              {submitting
                ? 'Uploading Securely to Studio...'
                : `Send Updated Photo${uploadedTotal === 1 ? '' : 's'} to Chiara`}
            </button>

            <p className="text-center text-xs text-foreground/60">
              Your photos are stored privately for your Personal Color Analysis only — never shared
              or published.
            </p>
          </motion.form>
        )}
      </div>
    </section>
  );
}
