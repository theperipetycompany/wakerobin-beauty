import { useCallback, useEffect, useState } from 'react';

export type Route =
  | { page: 'home' }
  | { page: 'types' }
  | { page: 'type-detail'; slug: string }
  | { page: 'sample-sheet' }
  | { page: 'studio' }
  | { page: 'upload-photos' }
  | { page: 'profile'; token: string };

export function parseRoute(pathname: string, search = ''): Route {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/types') {
    return { page: 'types' };
  }
  if (clean === '/sample-sheet') {
    return { page: 'sample-sheet' };
  }
  if (clean === '/studio') {
    return { page: 'studio' };
  }
  if (clean === '/upload-photos') {
    return { page: 'upload-photos' };
  }
  if (clean === '/profile') {
    const params = new URLSearchParams(search);
    const token = (params.get('id') || params.get('token') || '').trim();
    return { page: 'profile', token };
  }
  if (clean.startsWith('/profile/')) {
    const token = decodeURIComponent(clean.slice('/profile/'.length)).trim();
    return { page: 'profile', token };
  }
  if (clean.startsWith('/types/')) {
    const slug = clean.slice('/types/'.length).toLowerCase();
    if (slug) {
      return { page: 'type-detail', slug };
    }
  }
  return { page: 'home' };
}

export function useRouter() {
  const [locationState, setLocationState] = useState<{ pathname: string; search: string }>(() => ({
    pathname: window.location.pathname,
    search: window.location.search,
  }));

  useEffect(() => {
    const onPopState = () => {
      setLocationState({ pathname: window.location.pathname, search: window.location.search });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const [rawUrl, hashPart] = to.split('#');
    const [rawPath, rawSearch] = (rawUrl || '/').split('?');
    const targetPath = rawPath || '/';
    const targetSearch = rawSearch ? `?${rawSearch}` : '';
    const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
    const normalizedTarget = targetPath.replace(/\/+$/, '') || '/';
    const currentSearch = window.location.search;

    if (normalizedTarget !== currentPath || targetSearch !== currentSearch) {
      const nextUrl = `${normalizedTarget}${targetSearch}${hashPart ? `#${hashPart}` : ''}`;
      window.history.pushState(null, '', nextUrl);
      setLocationState({ pathname: normalizedTarget, search: targetSearch });

      if (hashPart) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const targetId = hashPart === 'gift' ? 'book' : hashPart;
            document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
            if (hashPart === 'gift') {
              window.dispatchEvent(new CustomEvent('wakerobin:open-gift-tab'));
            }
          });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    } else if (hashPart) {
      window.history.replaceState(null, '', `${normalizedTarget}${targetSearch}#${hashPart}`);
      const targetId = hashPart === 'gift' ? 'book' : hashPart;
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      if (hashPart === 'gift') {
        window.dispatchEvent(new CustomEvent('wakerobin:open-gift-tab'));
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return {
    pathname: locationState.pathname,
    route: parseRoute(locationState.pathname, locationState.search),
    navigate,
  };
}
