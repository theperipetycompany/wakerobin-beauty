import { Suspense, lazy, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { useRouter } from '@/app/router';
import {
  getColorTypeSeo,
  getHomeSeo,
  getSampleSheetSeo,
  getTypesIndexSeo,
} from '@/data/seo';
import { Navigation } from '@/app/components/Navigation';
import { Hero } from '@/app/components/Hero';
import { AboutMe } from '@/app/components/AboutMe';
import { Consultation } from '@/app/components/Consultation';
import { FaqSection } from '@/app/components/FaqSection';
import { Connect } from '@/app/components/Connect';
import { BookingConfirmationPage } from '@/app/components/BookingConfirmationPage';
import { Footer } from '@/app/components/Footer';
import { CustomCursor } from '@/app/components/CustomCursor';

// Code-split secondary pages and private /studio so public homepage stays lean
const ColorTypesPage = lazy(() =>
  import('@/app/components/ColorTypesPage').then((m) => ({ default: m.ColorTypesPage })),
);
const ColorTypeSheet = lazy(() =>
  import('@/app/components/ColorTypeSheet').then((m) => ({ default: m.ColorTypeSheet })),
);
const SamplePersonalizedSheet = lazy(() =>
  import('@/app/components/SamplePersonalizedSheet').then((m) => ({
    default: m.SamplePersonalizedSheet,
  })),
);
const SheetBuilder = lazy(() =>
  import('@/app/components/SheetBuilder').then((m) => ({ default: m.SheetBuilder })),
);
const PhotoUploadRequestPage = lazy(() =>
  import('@/app/components/PhotoUploadRequestPage').then((m) => ({
    default: m.PhotoUploadRequestPage,
  })),
);
const ClientColorProfilePage = lazy(() =>
  import('@/app/components/ClientColorProfilePage').then((m) => ({
    default: m.ClientColorProfilePage,
  })),
);
const GiftConfirmationPage = lazy(() =>
  import('@/app/components/GiftConfirmationPage').then((m) => ({
    default: m.GiftConfirmationPage,
  })),
);

function updateMetaTag(selector: string, attr: 'content' | 'href', value: string) {
  const el = document.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

function upsertJsonLd(data: Record<string, unknown> | null) {
  const existing = document.getElementById('wakerobin-jsonld');
  if (!data) {
    existing?.remove();
    return;
  }
  const script =
    existing instanceof HTMLScriptElement ? existing : document.createElement('script');
  script.id = 'wakerobin-jsonld';
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data);
  if (!existing) {
    document.head.appendChild(script);
  }
}

function RouteFallback() {
  return (
    <div className="min-h-screen bg-[#FFFBF5] flex items-center justify-center">
      <div className="text-xs font-medium tracking-[0.22em] uppercase text-foreground/55">
        Loading…
      </div>
    </div>
  );
}

export default function App() {
  const { route, navigate } = useRouter();
  const [confirmedSessionId, setConfirmedSessionId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('booking') === 'success') {
      return params.get('session_id')?.trim() || null;
    }
    return null;
  });
  const [confirmedGiftSessionId, setConfirmedGiftSessionId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('gift_purchase') === 'success') {
      return params.get('session_id')?.trim() || null;
    }
    return null;
  });
  const [photoUploadToken, setPhotoUploadToken] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const direct = params.get('photo_upload')?.trim();
    if (direct) return direct;
    if (window.location.pathname.replace(/\/+$/, '') === '/upload-photos') {
      return params.get('token')?.trim() || null;
    }
    return null;
  });

  // Scroll to initial #hash target (e.g. /#book, /#gift, or ?gift=WRG-...#book) after React mounts
  useEffect(() => {
    if (confirmedSessionId || confirmedGiftSessionId || photoUploadToken || route.page !== 'home') {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash.replace(/^#/, '');
    const targetId = hash === 'gift' ? 'book' : hash || (params.get('gift') ? 'book' : '');
    if (!targetId) return;
    const timer = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [confirmedSessionId, confirmedGiftSessionId, photoUploadToken, route.page]);

  const handleDismissConfirmation = (targetPath = '/') => {
    setConfirmedSessionId(null);
    setConfirmedGiftSessionId(null);
    setPhotoUploadToken(null);
    window.history.replaceState(null, '', targetPath);
    navigate(targetPath);
  };

  const handleNavigate = (to: string) => {
    if (confirmedSessionId) {
      setConfirmedSessionId(null);
    }
    if (confirmedGiftSessionId) {
      setConfirmedGiftSessionId(null);
    }
    if (photoUploadToken) {
      setPhotoUploadToken(null);
    }
    navigate(to);
  };

  useEffect(() => {
    if (confirmedSessionId) {
      document.title = 'Booking Confirmed — Wakerobin Beauty';
      upsertJsonLd(null);
      return;
    }
    if (confirmedGiftSessionId) {
      document.title = 'Gift Certificate Confirmed — Wakerobin Beauty';
      upsertJsonLd(null);
      return;
    }
    if (photoUploadToken || route.page === 'upload-photos') {
      document.title = 'Upload Updated Photos — Wakerobin Beauty';
      upsertJsonLd(null);
      return;
    }
    if (route.page === 'studio') {
      document.title = 'Wakerobin Studio — Chiara Hamilton';
      upsertJsonLd(null);
      return;
    }
    if (route.page === 'profile') {
      document.title = 'Personal Color Profile — Wakerobin Beauty';
      upsertJsonLd(null);
      return;
    }

    const seo =
      route.page === 'types'
        ? getTypesIndexSeo()
        : route.page === 'sample-sheet'
          ? getSampleSheetSeo()
          : route.page === 'type-detail'
            ? getColorTypeSeo(route.slug)
            : getHomeSeo();

    document.title = seo.title;
    updateMetaTag('meta[name="description"]', 'content', seo.description);
    updateMetaTag('meta[property="og:title"]', 'content', seo.title);
    updateMetaTag('meta[property="og:description"]', 'content', seo.description);
    updateMetaTag('meta[property="og:url"]', 'content', seo.canonicalUrl);
    updateMetaTag('meta[property="og:image"]', 'content', seo.ogImage);
    updateMetaTag('meta[property="og:image:alt"]', 'content', seo.ogImageAlt);
    updateMetaTag('meta[name="twitter:title"]', 'content', seo.title);
    updateMetaTag('meta[name="twitter:description"]', 'content', seo.description);
    updateMetaTag('meta[name="twitter:image"]', 'content', seo.ogImage);
    updateMetaTag('link[rel="canonical"]', 'href', seo.canonicalUrl);
    upsertJsonLd(seo.jsonLd);
  }, [confirmedSessionId, confirmedGiftSessionId, photoUploadToken, route]);

  const isStudio = route.page === 'studio';
  const isPrivatePortal = isStudio || route.page === 'profile';
  const useNativeCursor =
    isPrivatePortal ||
    route.page === 'sample-sheet' ||
    route.page === 'upload-photos' ||
    Boolean(photoUploadToken) ||
    Boolean(confirmedSessionId) ||
    Boolean(confirmedGiftSessionId);

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-studio={isStudio ? 'true' : undefined}
        className="relative min-h-screen overflow-x-clip print:overflow-visible print:min-h-0"
      >
        {!useNativeCursor && <CustomCursor />}
        {!isPrivatePortal && <Navigation route={route} navigate={handleNavigate} />}

        <main className="relative">
          {confirmedSessionId ? (
            <BookingConfirmationPage
              sessionId={confirmedSessionId}
              onDismiss={handleDismissConfirmation}
            />
          ) : confirmedGiftSessionId ? (
            <Suspense fallback={<RouteFallback />}>
              <GiftConfirmationPage
                sessionId={confirmedGiftSessionId}
                onDismiss={handleDismissConfirmation}
              />
            </Suspense>
          ) : photoUploadToken || route.page === 'upload-photos' ? (
            <Suspense fallback={<RouteFallback />}>
              <PhotoUploadRequestPage
                token={photoUploadToken || ''}
                onDismiss={handleDismissConfirmation}
              />
            </Suspense>
          ) : (
            <>
              {route.page === 'home' && (
                <>
                  <Hero />
                  <AboutMe />
                  <Consultation navigate={handleNavigate} />
                  <FaqSection />
                  <Connect />
                </>
              )}

              <Suspense fallback={<RouteFallback />}>
                {route.page === 'types' && <ColorTypesPage navigate={handleNavigate} />}

                {route.page === 'type-detail' && (
                  <ColorTypeSheet slug={route.slug} navigate={handleNavigate} />
                )}

                {route.page === 'sample-sheet' && (
                  <SamplePersonalizedSheet navigate={handleNavigate} />
                )}

                {route.page === 'studio' && <SheetBuilder navigate={handleNavigate} />}

                {route.page === 'profile' && (
                  <ClientColorProfilePage token={route.token} navigate={handleNavigate} />
                )}
              </Suspense>
            </>
          )}
        </main>

        {!isPrivatePortal && <Footer navigate={handleNavigate} />}
      </div>
    </MotionConfig>
  );
}
