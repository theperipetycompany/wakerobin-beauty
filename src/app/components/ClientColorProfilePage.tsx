import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Download,
  FileText,
  Printer,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import {
  fetchPublishedClientProfile,
  type PublishedClientProfileResponse,
} from '@/app/utils/bookingApi';
import {
  PersonalizedDossier,
  PhoneSwatchCardPreview,
} from '@/app/components/PersonalizedDossierView';
import { downloadPhoneSwatchCardPng } from '@/app/utils/exportPhoneCard';
import { WakerobinLogo } from '@/app/components/WakerobinLogo';

interface ClientColorProfilePageProps {
  token: string;
  navigate: (to: string) => void;
}

export function ClientColorProfilePage({ token, navigate }: ClientColorProfilePageProps) {
  const [profile, setProfile] = useState<PublishedClientProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'dossier' | 'mobile-card'>('dossier');
  const [exportingPng, setExportingPng] = useState(false);

  // Keep client color profiles strictly unlisted / non-indexed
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
    let active = true;
    setLoading(true);
    setError(null);

    if (!token.trim()) {
      setError('This Color Profile link is missing its private access code.');
      setLoading(false);
      return;
    }

    void fetchPublishedClientProfile(token)
      .then((res) => {
        if (!active) return;
        setProfile(res);
        const name = res.sheet.clientName?.trim();
        document.title = name
          ? `${name} — Personal Color Profile · Wakerobin Beauty`
          : 'Personal Color Profile — Wakerobin Beauty';
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'This Personal Color Profile link is unavailable or was removed.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleDownloadPhoneCard = async () => {
    if (!profile) return;
    setExportingPng(true);
    try {
      await downloadPhoneSwatchCardPng(profile.sheet);
    } finally {
      setExportingPng(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F1E8] flex items-center justify-center px-4 py-20">
        <div className="text-center space-y-4">
          <div className="w-36 mx-auto text-[#2E1A1F]">
            <WakerobinLogo aria-hidden="true" className="w-full h-auto" />
          </div>
          <div className="text-xs font-medium tracking-[0.22em] uppercase text-foreground/60">
            Loading Your Personal Color Profile…
          </div>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-[#F7F1E8] flex items-center justify-center px-4 py-20">
        <div className="w-full max-w-md rounded-3xl bg-[#FFFBF5] border border-foreground/12 shadow-xl p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#8B1538]/10 text-[#8B1538] flex items-center justify-center mx-auto">
            <AlertCircle aria-hidden="true" className="w-6 h-6" />
          </div>
          <h1 className="text-3xl text-foreground" style={{ fontWeight: 500 }}>
            Profile Unavailable
          </h1>
          <p className="text-sm text-foreground/75 leading-relaxed">
            {error || 'This Personal Color Profile link could not be found or has been unpublished.'}
          </p>
          <p className="text-xs text-foreground/60">
            If Chiara sent you this link, please reach out to{' '}
            <a
              href="mailto:hello@wakerobinbeauty.com"
              className="text-[#8B1538] font-medium hover:underline"
            >
              hello@wakerobinbeauty.com
            </a>{' '}
            and she&apos;ll send a fresh copy right away.
          </p>
          <div className="pt-2">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-semibold tracking-wider uppercase hover:bg-[#42252C] transition-colors"
            >
              Visit Wakerobin Beauty
              <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F1E8] pt-4 sm:pt-10 pb-16 sm:pb-20 px-2.5 sm:px-4 print:bg-white print:p-0">
      <div className="max-w-5xl mx-auto">
        {/* Minimalist Mobile-First Client Portal Utility Bar (Hidden in Print/PDF) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-5 sm:mb-8 print:hidden">
          <div className="flex items-center justify-between gap-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              aria-label="Wakerobin Beauty Home"
              className="inline-flex items-center gap-2 text-[#2E1A1F] hover:opacity-80 transition-opacity shrink-0"
            >
              <WakerobinLogo aria-hidden="true" className="w-24 sm:w-32 h-auto" />
            </a>

            {/* Compact Download & PDF actions sit right beside logo on mobile */}
            <div className="flex sm:hidden items-center gap-1.5">
              <button
                type="button"
                disabled={exportingPng}
                onClick={() => void handleDownloadPhoneCard()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#8B1538]/40 text-[11px] font-semibold tracking-wider uppercase text-[#8B1538] active:bg-[#8B1538] active:text-white transition-colors disabled:opacity-55"
              >
                <Download aria-hidden="true" className="w-3.5 h-3.5" />
                {exportingPng ? 'Saving…' : 'Card PNG'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                aria-label="Print or Save PDF"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-foreground/15 text-[11px] font-medium tracking-wider uppercase text-foreground/80"
              >
                <Printer aria-hidden="true" className="w-3.5 h-3.5" />
                PDF
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <div
              role="tablist"
              aria-label="Color Profile view"
              className="grid grid-cols-2 sm:inline-flex gap-1 p-1 rounded-xl bg-white/95 border border-foreground/12 shadow-xs w-full sm:w-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'dossier'}
                onClick={() => setViewMode('dossier')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-medium tracking-wider uppercase transition-colors ${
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
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-medium tracking-wider uppercase transition-colors ${
                  viewMode === 'mobile-card'
                    ? 'bg-[#2E1A1F] text-[#FFFBF5]'
                    : 'text-foreground/75 hover:text-foreground'
                }`}
              >
                <Smartphone aria-hidden="true" className="w-3.5 h-3.5" />
                Phone Card
              </button>
            </div>

            <button
              type="button"
              disabled={exportingPng}
              onClick={() => void handleDownloadPhoneCard()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#8B1538]/40 text-xs font-semibold tracking-wider uppercase text-[#8B1538] hover:bg-[#8B1538] hover:text-white transition-colors disabled:opacity-55"
            >
              <Download aria-hidden="true" className="w-3.5 h-3.5" />
              {exportingPng ? 'Saving…' : 'Phone PNG'}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-foreground/15 text-xs font-medium tracking-wider uppercase text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] transition-colors"
            >
              <Printer aria-hidden="true" className="w-3.5 h-3.5" />
              Print / PDF
            </button>
          </div>
        </div>

        {/* Screen View: Color Profile OR Phone Swatch Card */}
        <div className="print:hidden">
          {viewMode === 'dossier' ? (
            <motion.div
              key="client-dossier"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <PersonalizedDossier
                data={profile.sheet}
                coverPhotoUrl={profile.coverPhotoUrl}
              />
            </motion.div>
          ) : (
            <motion.div
              key="client-mobile-card"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center py-2 sm:py-4"
            >
              <div className="order-2 lg:order-1 lg:col-span-5 space-y-5 px-2 sm:px-0">
                <div className="text-xs font-medium tracking-[0.2em] uppercase text-[#C83E4D]">
                  Companion Deliverable
                </div>
                <h1
                  className="text-3xl sm:text-5xl text-foreground leading-tight"
                  style={{ fontWeight: 500 }}
                >
                  Your Pocket Shopping Swatch Card
                </h1>
                <p className="text-sm sm:text-base text-foreground/80 leading-relaxed">
                  Download your phone-sized 1080×1920 swatch card and favorite it in your camera
                  roll. Hold your screen right next to clothing or makeup counters to check
                  undertone harmony in seconds — even offline.
                </p>
                <ul className="space-y-2.5 text-sm text-foreground/85">
                  <li className="flex items-start gap-2.5">
                    <Check aria-hidden="true" className="w-4 h-4 text-[#006D77] shrink-0 mt-0.5" />
                    <span>
                      Your <strong>Power 5</strong> hero shades +{' '}
                      <strong>3 Anchor Neutrals</strong> front and center
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check aria-hidden="true" className="w-4 h-4 text-[#006D77] shrink-0 mt-0.5" />
                    <span>Quick-glance seasonal palette strip + best metals &amp; lip tones</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check aria-hidden="true" className="w-4 h-4 text-[#006D77] shrink-0 mt-0.5" />
                    <span>Bookmark this private page anytime for your full Color Profile</span>
                  </li>
                </ul>

                <div className="pt-2">
                  <button
                    type="button"
                    disabled={exportingPng}
                    onClick={() => void handleDownloadPhoneCard()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-sm font-semibold tracking-wider uppercase shadow-xl transition-all disabled:opacity-55"
                  >
                    <Download aria-hidden="true" className="w-4 h-4" />
                    {exportingPng
                      ? 'Rendering 1080×1920 PNG…'
                      : 'Download Phone Swatch Card PNG'}
                  </button>
                </div>
              </div>

              <div className="order-1 lg:order-2 lg:col-span-7 flex flex-col items-center gap-4">
                <PhoneSwatchCardPreview data={profile.sheet} />
                <button
                  type="button"
                  disabled={exportingPng}
                  onClick={() => void handleDownloadPhoneCard()}
                  className="lg:hidden w-full max-w-[360px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] text-white text-xs font-semibold tracking-wider uppercase shadow-lg disabled:opacity-55"
                >
                  <Download aria-hidden="true" className="w-4 h-4" />
                  {exportingPng ? 'Rendering PNG…' : 'Save Card to Camera Roll'}
                </button>
              </div>
            </motion.div>
          )}
        </div>

        {/* Print-Only View: Always prints the full Personal Color Profile cleanly */}
        <div className="hidden print:block">
          <PersonalizedDossier data={profile.sheet} coverPhotoUrl={profile.coverPhotoUrl} />
        </div>

        {/* Discreet Bookmark Tip & Subtle Referral Footer */}
        <footer className="mt-12 pt-8 border-t border-foreground/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-foreground/65 print:hidden">
          <div>
            <strong className="text-foreground/85">Tip:</strong> Bookmark this private page on your
            phone for quick access while shopping, or tap <strong>Phone PNG</strong> to save your
            offline swatch card.
          </div>
          <a
            href="/#book"
            onClick={(e) => {
              e.preventDefault();
              navigate('/#book');
            }}
            className="inline-flex items-center gap-1.5 font-semibold tracking-wider uppercase text-[#8B1538] hover:underline underline-offset-4 shrink-0"
          >
            <Sparkles aria-hidden="true" className="w-3.5 h-3.5" />
            Share Wakerobin Beauty
            <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
          </a>
        </footer>
      </div>
    </div>
  );
}
