import { Suspense, lazy, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { useRouter } from '@/app/router';
import { getColorTypeBySlug } from '@/data/colorTypes';
import { Navigation } from '@/app/components/Navigation';
import { Hero } from '@/app/components/Hero';
import { AboutMe } from '@/app/components/AboutMe';
import { Consultation } from '@/app/components/Consultation';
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

const SITE_ORIGIN = 'https://wakerobinbeauty.com';
const DEFAULT_DESCRIPTION =
  'One-hour virtual Personal Color Analysis ($100) with Chiara Hamilton. Discover your 12-season palette through personalized color demos and receive a custom Color Profile.';

function updateMetaTag(selector: string, attr: 'content' | 'href', value: string) {
  const el = document.querySelector(selector);
  if (el) el.setAttribute(attr, value);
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
  const [photoUploadToken, setPhotoUploadToken] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const direct = params.get('photo_upload')?.trim();
    if (direct) return direct;
    if (window.location.pathname.replace(/\/+$/, '') === '/upload-photos') {
      return params.get('token')?.trim() || null;
    }
    return null;
  });

  // Scroll to initial #hash target (e.g. /#book or ?booking=cancelled#book) after React mounts
  useEffect(() => {
    if (confirmedSessionId || photoUploadToken || route.page !== 'home') return;
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    const timer = window.setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [confirmedSessionId, photoUploadToken, route.page]);

  const handleDismissConfirmation = (targetPath = '/') => {
    setConfirmedSessionId(null);
    setPhotoUploadToken(null);
    window.history.replaceState(null, '', targetPath);
    navigate(targetPath);
  };

  const handleNavigate = (to: string) => {
    if (confirmedSessionId) {
      setConfirmedSessionId(null);
    }
    if (photoUploadToken) {
      setPhotoUploadToken(null);
    }
    navigate(to);
  };

  useEffect(() => {
    let title = 'Wakerobin Beauty — Chiara Hamilton';
    let description = DEFAULT_DESCRIPTION;
    let canonicalPath = '/';

    if (confirmedSessionId) {
      title = 'Booking Confirmed — Wakerobin Beauty';
    } else if (photoUploadToken || route.page === 'upload-photos') {
      title = 'Upload Updated Photos — Wakerobin Beauty';
    } else if (route.page === 'types') {
      title = 'The 12 Color Types — Wakerobin Beauty';
      description =
        'Explore all 12 seasonal color types across Spring, Summer, Autumn, and Winter — palettes, color dimensions, and natural harmony previews by Chiara Hamilton.';
      canonicalPath = '/types';
    } else if (route.page === 'sample-sheet') {
      title = 'Sample Personal Color Profile — Wakerobin Beauty';
      description =
        'Preview the bespoke Personal Color Profile and Pocket Phone Swatch Card included with every 1-hour Personal Color Analysis ($100).';
      canonicalPath = '/sample-sheet';
    } else if (route.page === 'studio') {
      title = 'Wakerobin Studio — Chiara Hamilton';
      canonicalPath = '/studio';
    } else if (route.page === 'type-detail') {
      const type = getColorTypeBySlug(route.slug);
      if (type) {
        title = `${type.name} — Wakerobin Beauty`;
        description = `${type.name} (${type.primaryTrait} & ${type.secondaryTrait}): ${type.summary}`;
        canonicalPath = `/types/${type.slug}`;
      } else {
        title = 'Color Types — Wakerobin Beauty';
        canonicalPath = '/types';
      }
    }

    document.title = title;
    updateMetaTag('meta[name="description"]', 'content', description);
    updateMetaTag('meta[property="og:title"]', 'content', title);
    updateMetaTag('meta[property="og:description"]', 'content', description);
    updateMetaTag('meta[name="twitter:title"]', 'content', title);
    updateMetaTag('meta[name="twitter:description"]', 'content', description);

    if (route.page !== 'studio' && route.page !== 'upload-photos' && !photoUploadToken) {
      const url = `${SITE_ORIGIN}${canonicalPath}`;
      updateMetaTag('link[rel="canonical"]', 'href', url);
      updateMetaTag('meta[property="og:url"]', 'content', url);
    }
  }, [confirmedSessionId, photoUploadToken, route]);

  const isStudio = route.page === 'studio';

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-studio={isStudio ? 'true' : undefined}
        className="relative min-h-screen overflow-x-clip"
      >
        {!isStudio && <CustomCursor />}
        {!isStudio && <Navigation route={route} navigate={handleNavigate} />}

        <main className="relative">
          {confirmedSessionId ? (
            <BookingConfirmationPage
              sessionId={confirmedSessionId}
              onDismiss={handleDismissConfirmation}
            />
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
              </Suspense>
            </>
          )}
        </main>

        {!isStudio && <Footer navigate={handleNavigate} />}
      </div>
    </MotionConfig>
  );
}
