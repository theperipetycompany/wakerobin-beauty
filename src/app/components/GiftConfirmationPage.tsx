import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Gift,
  Mail,
  Printer,
  Sparkles,
} from 'lucide-react';
import { verifyGiftCheckoutSession } from '@/app/utils/bookingApi';
import type { VerifiedGiftPurchase } from '@/data/booking';
import { WakerobinLogo } from '@/app/components/WakerobinLogo';

interface GiftConfirmationPageProps {
  sessionId: string;
  onDismiss: (targetPath?: string) => void;
}

export function GiftConfirmationPage({ sessionId, onDismiss }: GiftConfirmationPageProps) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [gift, setGift] = useState<VerifiedGiftPurchase | null>(null);
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;

    const check = async () => {
      attempts += 1;
      try {
        const res = await verifyGiftCheckoutSession(sessionId);
        if (cancelled) return;
        if ((res.status === 'active' || res.status === 'redeemed') && res.code) {
          setGift(res);
          setStatus('ready');
          return;
        }
        if (res.status === 'pending_payment' && attempts < 6) {
          window.setTimeout(check, 1200);
          return;
        }
        setGift(res);
        setStatus(res.code ? 'ready' : 'error');
      } catch {
        if (!cancelled) {
          if (attempts < 4) {
            window.setTimeout(check, 1200);
          } else {
            setStatus('error');
          }
        }
      }
    };

    void check();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const handleCopy = (value: string, key: 'code' | 'link') => {
    void navigator.clipboard?.writeText(value).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 2200);
    });
  };

  if (status === 'loading') {
    return (
      <section className="min-h-screen bg-[#FFFBF5] pt-32 pb-24 px-4 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#8B1538]/10 flex items-center justify-center">
            <Gift aria-hidden="true" className="w-8 h-8 text-[#8B1538] animate-pulse" />
          </div>
          <h1 className="text-3xl text-foreground display-text" style={{ fontWeight: 500 }}>
            Preparing Your Gift Certificate…
          </h1>
          <p className="text-sm text-foreground/70">
            Confirming payment with Stripe and generating your unique redemption code.
          </p>
        </div>
      </section>
    );
  }

  if (status === 'error' || !gift?.code) {
    return (
      <section className="min-h-screen bg-[#FFFBF5] pt-32 pb-24 px-4 flex items-center justify-center">
        <div className="max-w-lg mx-auto rounded-3xl bg-white border border-foreground/12 shadow-xl p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#C83E4D]/12 text-[#C83E4D] flex items-center justify-center mx-auto">
            <AlertCircle aria-hidden="true" className="w-6 h-6" />
          </div>
          <h1 className="text-3xl text-foreground display-text" style={{ fontWeight: 500 }}>
            Gift Receipt Processing
          </h1>
          <p className="text-sm text-foreground/75 leading-relaxed">
            If your Stripe payment just went through, your gift certificate and redemption code are
            on their way to your email inbox. Need a hand? Write to{' '}
            <a href="mailto:hello@wakerobinbeauty.com" className="text-[#8B1538] font-medium underline">
              hello@wakerobinbeauty.com
            </a>
            .
          </p>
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
        </div>
      </section>
    );
  }

  const redeemUrl =
    gift.redeemUrl || `${window.location.origin}/?gift=${encodeURIComponent(gift.code)}#book`;

  return (
    <section className="min-h-screen bg-[#F7F1E8] pt-24 sm:pt-32 pb-24 px-4 print:bg-white print:p-0">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top confirmation heading (hidden when printing certificate) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-2 print:hidden"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#006D77]/12 text-[#006D77] text-xs font-semibold uppercase tracking-[0.18em]">
            <Check aria-hidden="true" className="w-3.5 h-3.5" />
            Gift Certificate Confirmed
          </div>
          <h1 className="text-4xl sm:text-5xl text-foreground display-text" style={{ fontWeight: 500 }}>
            Your Gift Is Ready to Share
          </h1>
          <p className="text-sm sm:text-base text-foreground/75 max-w-xl mx-auto">
            {gift.deliveryMethod === 'email_recipient' && gift.recipientEmail ? (
              <>
                We&apos;ve emailed a Wakerobin Beauty gift invitation directly to{' '}
                <strong>{gift.recipientName}</strong> ({gift.recipientEmail}) with zero pricing
                shown — and sent your receipt copy to you.
              </>
            ) : (
              <>
                We&apos;ve emailed your receipt &amp; copy to you (and did{' '}
                <strong>not</strong> email {gift.recipientName}). Print the certificate below or
                copy the link whenever you&apos;re ready to present it!
              </>
            )}
          </p>
        </motion.div>

        {/* Action Toolbar (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-xs font-semibold uppercase tracking-wider shadow-lg transition-all"
          >
            <Printer aria-hidden="true" className="w-4 h-4" />
            Print / Save Gift Card PDF
          </button>

          <button
            type="button"
            onClick={() => handleCopy(redeemUrl, 'link')}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#2E1A1F] hover:bg-[#42252C] text-[#FFFBF5] text-xs font-semibold uppercase tracking-wider transition-colors"
          >
            {copiedKey === 'link' ? (
              <Check aria-hidden="true" className="w-3.5 h-3.5 text-[#2EC4B6]" />
            ) : (
              <Copy aria-hidden="true" className="w-3.5 h-3.5" />
            )}
            {copiedKey === 'link' ? 'Redemption Link Copied' : 'Copy Gift Link'}
          </button>

          <button
            type="button"
            onClick={() => handleCopy(gift.code!, 'code')}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-foreground/18 bg-white hover:border-[#8B1538] text-foreground text-xs font-semibold uppercase tracking-wider transition-colors"
          >
            {copiedKey === 'code' ? (
              <Check aria-hidden="true" className="w-3.5 h-3.5 text-[#006D77]" />
            ) : (
              <Copy aria-hidden="true" className="w-3.5 h-3.5" />
            )}
            {copiedKey === 'code' ? 'Code Copied' : `Copy ${gift.code}`}
          </button>
        </div>

        {/* Printable Luxury Keepsake Gift Certificate (STRICTLY ZERO PRICING) */}
        <article className="rounded-3xl overflow-hidden bg-[#FFFBF5] border border-[#2E1A1F]/15 shadow-2xl print:shadow-none print:border print:border-[#2E1A1F]/25 print:rounded-2xl">
          <div className="bg-gradient-to-br from-[#2E1A1F] to-[#170B10] text-[#FFFBF5] px-7 py-9 sm:px-12 sm:py-11 text-center space-y-4">
            <div className="w-40 sm:w-48 mx-auto text-[#FFFBF5]">
              <WakerobinLogo aria-hidden="true" className="w-full h-auto" />
            </div>
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.26em] uppercase text-[#FFB84D]">
              <Sparkles aria-hidden="true" className="w-3.5 h-3.5" />
              Gift Certificate
            </div>
            <h2
              className="text-3xl sm:text-5xl text-[#FFFBF5] leading-tight"
              style={{ fontWeight: 500 }}
            >
              1-Hour Virtual Personal Color Analysis
            </h2>
            <p
              className="text-lg sm:text-xl italic text-[#F2A3B8]"
              style={{ fontFamily: 'Cormorant Garamond, serif' }}
            >
              With Chiara Hamilton · Color Theory Specialist
            </p>
          </div>

          <div className="px-7 py-8 sm:px-12 sm:py-10 space-y-7">
            <div className="grid sm:grid-cols-2 gap-6 pb-6 border-b border-foreground/10">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8B1538] mb-1">
                  Prepared Exclusively For
                </div>
                <div className="text-3xl text-foreground display-text font-medium">
                  {gift.recipientName}
                </div>
              </div>
              <div className="sm:text-right">
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-foreground/55 mb-1">
                  Gifted With Love By
                </div>
                <div className="text-2xl text-foreground display-text font-medium">
                  {gift.buyerName}
                </div>
              </div>
            </div>

            {gift.personalMessage?.trim() && (
              <div className="rounded-2xl bg-[#F5ECE2] px-6 py-5 border-l-4 border-[#8B1538]">
                <p
                  className="text-xl sm:text-2xl italic text-foreground/90 leading-relaxed"
                  style={{ fontFamily: 'Cormorant Garamond, serif' }}
                >
                  &ldquo;{gift.personalMessage.trim()}&rdquo;
                </p>
              </div>
            )}

            <div className="rounded-2xl bg-white border border-dashed border-[#8B1538]/40 px-6 py-6 text-center space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8B1538]">
                Personal Redemption Code
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-bold tracking-[0.16em] text-foreground select-all">
                {gift.code}
              </div>
              <p className="text-xs text-foreground/70 pt-1">
                Redeem anytime at{' '}
                <span className="font-semibold text-[#8B1538] break-all">
                  wakerobinbeauty.com/?gift={gift.code}#book
                </span>
              </p>
              <div className="text-[11px] font-medium text-[#006D77] pt-0.5">
                Pre-Paid in Full · Never Expires · Includes Custom Personal Color Profile &amp;
                Phone Swatch Card
              </div>
            </div>

            <div className="text-xs text-foreground/70 leading-relaxed text-center max-w-xl mx-auto">
              To redeem, visit the link above (or click <strong>Book Now</strong> on{' '}
              <strong>wakerobinbeauty.com</strong> and enter your code), choose an open time on
              Chiara&apos;s calendar, and upload three natural-light photos.
            </div>
          </div>
        </article>

        {/* Bottom helper + Return link (hidden when printing) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 print:hidden">
          <div className="inline-flex items-center gap-2 text-xs text-foreground/65">
            <Mail aria-hidden="true" className="w-3.5 h-3.5 text-[#8B1538]" />
            Questions? Reply anytime to hello@wakerobinbeauty.com
          </div>
          <button
            type="button"
            onClick={() => onDismiss('/')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-foreground/15 bg-white text-xs font-semibold uppercase tracking-wider text-foreground hover:border-[#8B1538] hover:text-[#8B1538] transition-colors"
          >
            <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
            Return to Wakerobin Beauty
          </button>
        </div>
      </div>
    </section>
  );
}
