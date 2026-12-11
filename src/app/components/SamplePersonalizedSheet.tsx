import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, FileText, Leaf, Printer, Smartphone, Sparkles } from 'lucide-react';
import { SAMPLE_CLIENT_SHEET } from '@/data/sheetDefaults';
import { getDefaultMakeupProducts } from '@/data/makeupProducts';
import {
  PersonalizedDossier,
  PhoneSwatchCardPreview,
} from '@/app/components/PersonalizedDossierView';

interface SamplePersonalizedSheetProps {
  navigate: (to: string) => void;
}

export function SamplePersonalizedSheet({ navigate }: SamplePersonalizedSheetProps) {
  const [viewMode, setViewMode] = useState<'dossier' | 'mobile-card'>('dossier');
  const [sampleMakeupTier, setSampleMakeupTier] = useState<'clean' | 'standard'>('clean');

  const sampleData = useMemo(
    () => ({
      ...SAMPLE_CLIENT_SHEET,
      makeupBrandTier: sampleMakeupTier,
      makeupProducts: getDefaultMakeupProducts(SAMPLE_CLIENT_SHEET.seasonSlug, sampleMakeupTier),
    }),
    [sampleMakeupTier],
  );

  return (
    <div className="min-h-screen bg-[#F7F1E8] pt-24 sm:pt-32 pb-24 px-4 print:bg-white print:p-0">
      <div className="max-w-5xl mx-auto">
        {/* Top Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8 print:hidden">
          <a
            href="/types/true-summer"
            onClick={(e) => {
              e.preventDefault();
              navigate('/types/true-summer');
            }}
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] uppercase text-foreground/75 hover:text-[#8B1538] transition-colors"
          >
            <ArrowLeft aria-hidden="true" className="w-4 h-4" />
            Back to True Summer Preview
          </a>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Sample deliverable view"
              className="inline-flex gap-1 p-1 rounded-xl bg-white/90 border border-foreground/12 shadow-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'dossier'}
                onClick={() => setViewMode('dossier')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium tracking-wider uppercase transition-colors ${
                  viewMode === 'dossier'
                    ? 'bg-[#2E1A1F] text-[#FFFBF5]'
                    : 'text-foreground/75 hover:text-foreground'
                }`}
              >
                <FileText aria-hidden="true" className="w-3.5 h-3.5" />
                Color Profile
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'mobile-card'}
                onClick={() => setViewMode('mobile-card')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium tracking-wider uppercase transition-colors ${
                  viewMode === 'mobile-card'
                    ? 'bg-[#2E1A1F] text-[#FFFBF5]'
                    : 'text-foreground/75 hover:text-foreground'
                }`}
              >
                <Smartphone aria-hidden="true" className="w-3.5 h-3.5" />
                Phone Swatch Card
              </button>
            </div>

            {viewMode === 'dossier' && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-foreground/15 text-xs font-medium tracking-wider uppercase text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] transition-colors"
              >
                <Printer aria-hidden="true" className="w-3.5 h-3.5" />
                Print / PDF
              </button>
            )}
          </div>
        </div>

        {/* Sample Explainer Banner */}
        <div className="mb-8 rounded-2xl border border-[#8B1538]/20 bg-[#FFFBF5] px-5 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
          <div className="text-sm text-foreground/85">
            <span className="font-semibold text-[#8B1538] uppercase tracking-wider text-xs mr-2">
              Sample Deliverable
            </span>
            This is an example of the custom <strong>Personal Color Profile</strong> &amp;{' '}
            <strong>Phone Shopping Card</strong> included with every 1-hour $100 Color Analysis.
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {viewMode === 'dossier' && (
              <div
                role="group"
                aria-label="Preview makeup brand track"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F5ECE2] border border-foreground/10"
              >
                <button
                  type="button"
                  aria-pressed={sampleMakeupTier === 'clean'}
                  onClick={() => setSampleMakeupTier('clean')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                    sampleMakeupTier === 'clean'
                      ? 'bg-[#006D77] text-white shadow-xs'
                      : 'text-foreground/75 hover:text-foreground'
                  }`}
                >
                  <Leaf aria-hidden="true" className="w-3 h-3" />
                  Clean Makeup
                </button>
                <button
                  type="button"
                  aria-pressed={sampleMakeupTier === 'standard'}
                  onClick={() => setSampleMakeupTier('standard')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                    sampleMakeupTier === 'standard'
                      ? 'bg-[#8B1538] text-white shadow-xs'
                      : 'text-foreground/75 hover:text-foreground'
                  }`}
                >
                  <Sparkles aria-hidden="true" className="w-3 h-3" />
                  Standard Makeup
                </button>
              </div>
            )}
            <a
              href="/#book"
              onClick={(e) => {
                e.preventDefault();
                navigate('/#book');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-[#8B1538] hover:underline underline-offset-4"
            >
              Book Yours ($100)
              <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {viewMode === 'dossier' ? (
          <motion.div
            key="dossier"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <PersonalizedDossier data={sampleData} coverPhotoUrl="/models/true-summer-1.webp" />
          </motion.div>
        ) : (
          <motion.div
            key="mobile-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="grid lg:grid-cols-12 gap-10 items-center py-4"
          >
            <div className="lg:col-span-5 space-y-5">
              <div className="text-xs font-medium tracking-[0.2em] uppercase text-[#C83E4D]">
                Companion Deliverable
              </div>
              <h1
                className="text-4xl sm:text-5xl text-foreground leading-tight"
                style={{ fontWeight: 500 }}
              >
                Your Pocket Shopping Swatch Card
              </h1>
              <p className="text-foreground/80 leading-relaxed">
                Alongside your full printable Color Profile PDF, every client receives a phone-sized
                swatch card designed to favorite in your camera roll. Hold your screen right next to
                clothing or makeup counters to check undertone harmony in seconds.
              </p>
              <ul className="space-y-2.5 text-sm text-foreground/85">
                <li className="flex items-start gap-2.5">
                  <Check aria-hidden="true" className="w-4 h-4 text-[#006D77] shrink-0 mt-0.5" />
                  <span>
                    Your <strong>Power 5</strong> hero shades + <strong>3 Anchor Neutrals</strong>{' '}
                    front and center
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check aria-hidden="true" className="w-4 h-4 text-[#006D77] shrink-0 mt-0.5" />
                  <span>Full quick-glance palette strip + best metals &amp; lip families</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check aria-hidden="true" className="w-4 h-4 text-[#006D77] shrink-0 mt-0.5" />
                  <span>Works offline inside any fitting room or beauty store</span>
                </li>
              </ul>

              <div className="pt-3">
                <a
                  href="/#book"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/#book');
                  }}
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-sm font-semibold tracking-wider uppercase shadow-xl transition-all"
                >
                  Book Your Color Analysis — $100
                  <ArrowRight aria-hidden="true" className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 flex justify-center">
              <PhoneSwatchCardPreview data={SAMPLE_CLIENT_SHEET} />
            </div>
          </motion.div>
        )}

        {/* Bottom CTA */}
        <div className="mt-12 text-center print:hidden">
          <p className="text-sm text-foreground/75 mb-4">
            Ready for Chiara to build your own personalized Color Profile and pocket swatch card?
          </p>
          <a
            href="/#book"
            onClick={(e) => {
              e.preventDefault();
              navigate('/#book');
            }}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-sm font-semibold tracking-wider uppercase shadow-xl transition-all"
          >
            <Sparkles aria-hidden="true" className="w-4 h-4" />
            Book Your 1-Hour Color Analysis — $100
          </a>
        </div>
      </div>
    </div>
  );
}
