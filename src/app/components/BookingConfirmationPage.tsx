import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  Palette,
  Sparkles,
  Video,
} from 'lucide-react';
import {
  downloadBookingIcsFile,
  formatDisplayDate,
  formatTime24To12,
  getTimezoneShortLabel,
} from '@/data/booking';
import { verifyStripeCheckoutSession } from '@/app/utils/bookingApi';

interface VerifiedBooking {
  status: string;
  id?: string;
  date?: string;
  time?: string;
  timezone?: string;
  clientName?: string;
  videoRoomUrl?: string;
  calendarUrl?: string;
}

interface BookingConfirmationPageProps {
  sessionId: string;
  onDismiss: (targetPath?: string) => void;
}

export function BookingConfirmationPage({ sessionId, onDismiss }: BookingConfirmationPageProps) {
  const [booking, setBooking] = useState<VerifiedBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

    let cancelled = false;
    let timer: number | null = null;

    const poll = async (attempt: number) => {
      try {
        const res = await verifyStripeCheckoutSession(sessionId);
        if (cancelled) return;

        if (res && res.status === 'paid') {
          setBooking(res);
          // If video room link is still finishing provisioning on first check, poll briefly once more
          if (!res.videoRoomUrl && attempt < 4) {
            timer = window.setTimeout(() => void poll(attempt + 1), 1200);
            return;
          }
          setLoading(false);
          return;
        }

        // Retry up to 8 times (~9.6s total) to allow Stripe webhook + KV edge sync to settle
        if (attempt < 8) {
          timer = window.setTimeout(() => void poll(attempt + 1), 1200);
          return;
        }

        setBooking(res);
        setLoading(false);
      } catch {
        if (cancelled) return;
        if (attempt < 6) {
          timer = window.setTimeout(() => void poll(attempt + 1), 1200);
          return;
        }
        setLoading(false);
      }
    };

    void poll(0);

    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [sessionId]);

  const firstName = booking?.clientName?.trim().split(/\s+/)[0];
  const timezone = booking?.timezone || 'America/New_York';
  const tzShort = getTimezoneShortLabel(timezone);

  return (
    <section
      className="min-h-screen pt-28 sm:pt-36 pb-24 px-4"
      style={{
        background: 'linear-gradient(135deg, #FFFBF5 0%, #FFF5F0 50%, #FFFBF5 100%)',
      }}
    >
      <div className="max-w-2xl mx-auto">
        {loading ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl bg-white border border-foreground/12 shadow-xl text-center p-10 sm:p-14 space-y-5"
          >
            <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[#8B1538] to-[#C83E4D] flex items-center justify-center animate-pulse">
              <Sparkles aria-hidden="true" className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl text-foreground" style={{ fontWeight: 500 }}>
              Confirming Your Reservation…
            </h1>
            <p className="text-sm sm:text-base text-foreground/75 max-w-md mx-auto">
              Finalizing your Stripe checkout and preparing your private browser video room and
              calendar invite. This only takes a second.
            </p>
          </motion.div>
        ) : booking?.status !== 'paid' ? (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="rounded-3xl bg-white border border-foreground/12 shadow-xl text-center p-10 sm:p-14 space-y-5"
          >
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#C83E4D]/12 text-[#C83E4D] flex items-center justify-center">
              <AlertCircle aria-hidden="true" className="w-7 h-7" />
            </div>
            <h1 className="text-3xl sm:text-4xl text-foreground" style={{ fontWeight: 500 }}>
              {booking?.status === 'pending_payment'
                ? 'Payment Still Processing'
                : 'Unable to Confirm Reservation'}
            </h1>
            <p className="text-sm sm:text-base text-foreground/75 max-w-md mx-auto leading-relaxed">
              {booking?.status === 'pending_payment'
                ? 'Your Stripe payment is still finalizing. Once complete, your confirmation email, private video room link, and calendar invite will arrive automatically.'
                : 'We could not find a confirmed payment for this link. If your card was charged, check your email inbox or write to '}
              {booking?.status !== 'pending_payment' && (
                <a
                  href="mailto:hello@wakerobinbeauty.com"
                  className="text-[#8B1538] font-medium underline underline-offset-2"
                >
                  hello@wakerobinbeauty.com
                </a>
              )}
              {booking?.status !== 'pending_payment' && ' and Chiara will help right away.'}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onDismiss('/#book')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-semibold uppercase tracking-wider hover:bg-[#42252C] transition-colors"
              >
                <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                Return to Booking
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="rounded-3xl bg-white border border-foreground/12 shadow-xl p-8 sm:p-12 space-y-7"
          >
            {/* Header */}
            <div className="text-center space-y-3">
              <div className="w-18 h-18 mx-auto rounded-full bg-gradient-to-br from-[#8B1538] to-[#C83E4D] flex items-center justify-center shadow-md">
                <Check aria-hidden="true" className="w-9 h-9 text-white" strokeWidth={2.5} />
              </div>

              <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C83E4D] pt-1">
                Booking Confirmed
              </div>

              <h1
                className="text-4xl sm:text-5xl text-foreground leading-tight"
                style={{ fontWeight: 500 }}
              >
                {firstName ? `You're All Set, ${firstName}!` : 'Your Color Analysis Is Booked!'}
              </h1>

              <p className="text-base sm:text-lg text-foreground/80 max-w-lg mx-auto">
                Your 1-hour virtual <strong>Personal Color Analysis</strong> with Chiara Hamilton is
                confirmed and your 3 daylight headshots have been securely delivered.
              </p>
            </div>

            {/* Appointment Date & Time Card */}
            {booking?.date && booking?.time && (
              <div className="rounded-2xl bg-[#FFFBF5] border border-foreground/12 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8B1538]">
                    Your Appointment
                  </div>
                  <div className="text-lg sm:text-xl font-semibold text-foreground flex items-center gap-2">
                    <Calendar aria-hidden="true" className="w-4 h-4 text-[#8B1538] shrink-0" />
                    <span>{formatDisplayDate(booking.date)}</span>
                  </div>
                  <div className="text-sm text-foreground/75 flex items-center gap-2">
                    <Clock aria-hidden="true" className="w-4 h-4 text-[#B45309] shrink-0" />
                    <span>
                      {formatTime24To12(booking.time)} {tzShort} · 60 Minutes (Virtual)
                    </span>
                  </div>
                </div>

                {booking.calendarUrl ? (
                  <a
                    href={booking.calendarUrl}
                    download="wakerobin-color-analysis.ics"
                    className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-foreground/15 bg-white hover:border-[#8B1538] text-xs font-semibold uppercase tracking-wider text-foreground transition-colors"
                  >
                    <CalendarPlus aria-hidden="true" className="w-4 h-4 text-[#8B1538]" />
                    Add to Calendar (.ics)
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      downloadBookingIcsFile({
                        id: booking.id,
                        date: booking.date!,
                        time: booking.time!,
                        timezone,
                        clientName: booking.clientName,
                        videoUrl: booking.videoRoomUrl,
                        role: 'client',
                      })
                    }
                    className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-foreground/15 bg-white hover:border-[#8B1538] text-xs font-semibold uppercase tracking-wider text-foreground transition-colors"
                  >
                    <CalendarPlus aria-hidden="true" className="w-4 h-4 text-[#8B1538]" />
                    Add to Calendar (.ics)
                  </button>
                )}
              </div>
            )}

            {/* Private Video Consultation Room */}
            {booking?.videoRoomUrl ? (
              <div className="rounded-2xl bg-[#FFFBF5] border border-[#006D77]/25 p-5 sm:p-6 space-y-3">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#006D77]">
                  <Video aria-hidden="true" className="w-4 h-4" />
                  Your Private Video Consultation Room
                </div>
                <p className="text-sm text-foreground/80 leading-relaxed">
                  Join straight from Safari or Chrome — no app download needed. Your private room
                  opens <strong>15 minutes before</strong> your appointment, and we&apos;ve also
                  emailed this link to you.
                </p>
                <div className="text-xs text-[#006D77] font-mono break-all bg-white/90 border border-foreground/10 rounded-xl px-3.5 py-2.5">
                  {booking.videoRoomUrl}
                </div>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <a
                    href={booking.videoRoomUrl}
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
                      if (!booking.videoRoomUrl) return;
                      void navigator.clipboard?.writeText(booking.videoRoomUrl).then(() => {
                        setCopiedLink(true);
                        window.setTimeout(() => setCopiedLink(false), 2200);
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/80 hover:border-[#8B1538] transition-colors"
                  >
                    {copiedLink ? (
                      <Check aria-hidden="true" className="w-3.5 h-3.5 text-[#006D77]" />
                    ) : (
                      <Copy aria-hidden="true" className="w-3.5 h-3.5" />
                    )}
                    {copiedLink ? 'Link Copied' : 'Copy Link'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#FFFBF5] border border-foreground/12 p-5 text-sm text-foreground/80 flex items-start gap-3">
                <Mail aria-hidden="true" className="w-5 h-5 text-[#8B1538] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-foreground mb-0.5">
                    Confirmation Email Sent
                  </div>
                  <p className="text-xs sm:text-sm text-foreground/75 leading-relaxed">
                    Your booking confirmation, private video consultation link, and calendar invite
                    (<code>.ics</code>) have been sent to your inbox. If you need anything before
                    your session, email{' '}
                    <a
                      href="mailto:hello@wakerobinbeauty.com"
                      className="text-[#8B1538] underline underline-offset-2"
                    >
                      hello@wakerobinbeauty.com
                    </a>
                    .
                  </p>
                </div>
              </div>
            )}

            {/* What Happens Next */}
            <div className="pt-2 border-t border-foreground/10 grid sm:grid-cols-3 gap-4 text-left">
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C83E4D]">
                  1 · Check Email
                </div>
                <p className="text-xs text-foreground/75 leading-relaxed">
                  Save the attached <code>.ics</code> invite so your video link is right on your
                  calendar.
                </p>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C83E4D]">
                  2 · Natural Light
                </div>
                <p className="text-xs text-foreground/75 leading-relaxed">
                  Sit near a window during our call and keep any favorite jewelry or lip shades
                  handy.
                </p>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C83E4D]">
                  3 · Color Profile
                </div>
                <p className="text-xs text-foreground/75 leading-relaxed">
                  After our hour together, Chiara sends your custom Personal Color Profile &amp;
                  pocket card.
                </p>
              </div>
            </div>

            {/* 24-Hour Policy Note */}
            <p className="text-xs text-foreground/65 text-center leading-relaxed">
              Need to reschedule or cancel? Free changes or full refunds are available up to{' '}
              <strong>24 hours</strong> before your session by emailing{' '}
              <a
                href="mailto:hello@wakerobinbeauty.com"
                className="text-[#8B1538] underline underline-offset-2"
              >
                hello@wakerobinbeauty.com
              </a>
              .
            </p>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-foreground/10 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onDismiss('/')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground/75 hover:text-[#8B1538] transition-colors"
              >
                <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                Return to Home
              </button>

              <button
                type="button"
                onClick={() => onDismiss('/types')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-xs font-semibold uppercase tracking-wider shadow-sm transition-all"
              >
                <Palette aria-hidden="true" className="w-3.5 h-3.5" />
                Explore the 12 Color Types
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
