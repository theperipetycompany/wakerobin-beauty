import { useCallback, useEffect, useState } from 'react';

export type Route =
  | { page: 'home' }
  | { page: 'types' }
  | { page: 'type-detail'; slug: string }
  | { page: 'sample-sheet' }
  | { page: 'studio' }
  | { page: 'upload-photos' };

export function parseRoute(pathname: string): Route {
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
  if (clean.startsWith('/types/')) {
    const slug = clean.slice('/types/'.length).toLowerCase();
    if (slug) {
      return { page: 'type-detail', slug };
    }
  }
  return { page: 'home' };
}

export function useRouter() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const [rawPath, hashPart] = to.split('#');
    const targetPath = rawPath || '/';
    const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
    const normalizedTarget = targetPath.replace(/\/+$/, '') || '/';

    if (normalizedTarget !== currentPath) {
      window.history.pushState(null, '', hashPart ? `${normalizedTarget}#${hashPart}` : normalizedTarget);
      setPathname(normalizedTarget);

      if (hashPart) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth' });
          });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    } else if (hashPart) {
      window.history.replaceState(null, '', `${normalizedTarget}#${hashPart}`);
      document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return {
    pathname,
    route: parseRoute(pathname),
    navigate,
  };
}
