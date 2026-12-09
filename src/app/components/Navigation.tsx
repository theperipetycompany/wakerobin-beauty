import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import type { Route } from '@/app/router';

type NavTone = 'hero' | 'light' | 'dark';

interface NavItem {
  label: string;
  key: 'home' | 'about' | 'types' | 'book';
  href: string;
  lightAccent: string;
  darkAccent: string;
}

const navItems: NavItem[] = [
  { label: 'Home', key: 'home', href: '/#home', lightAccent: '#C83E4D', darkAccent: '#FF6B6B' },
  { label: 'About Me', key: 'about', href: '/#about', lightAccent: '#B45309', darkAccent: '#FFB84D' },
  { label: 'The Types', key: 'types', href: '/types', lightAccent: '#006D77', darkAccent: '#2EC4B6' },
  { label: 'Book Now', key: 'book', href: '/#book', lightAccent: '#8B1538', darkAccent: '#FF8FB3' },
];

interface NavigationProps {
  route: Route;
  navigate: (to: string) => void;
}

export function Navigation({ route, navigate }: NavigationProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [activeKey, setActiveKey] = useState<NavItem['key']>(
    route.page === 'home' ? 'home' : 'types',
  );
  const [tone, setTone] = useState<NavTone>(route.page === 'home' ? 'hero' : 'light');

  useEffect(() => {
    const updateNavState = () => {
      const probeY = 48;
      const inEl = (el: Element | null) => {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.top <= probeY && rect.bottom > probeY;
      };

      const footerEl = document.querySelector('footer');

      if (route.page !== 'home') {
        setActiveKey('types');
        const darkHeaderEl = document.querySelector('[data-nav-tone="dark"]');
        if (inEl(darkHeaderEl) || inEl(footerEl)) {
          setTone('dark');
        } else {
          setTone('light');
        }
        return;
      }

      const homeEl = document.getElementById('home');
      const consultationEl = document.getElementById('consultation');

      if (inEl(homeEl)) {
        setTone('hero');
      } else if (inEl(consultationEl) || inEl(footerEl)) {
        setTone('dark');
      } else {
        setTone('light');
      }

      const sectionMidY = window.innerHeight * 0.38;
      const bookEl = document.getElementById('book');
      const aboutEl = document.getElementById('about');

      if (
        (bookEl && bookEl.getBoundingClientRect().top <= sectionMidY) ||
        (consultationEl && consultationEl.getBoundingClientRect().top <= sectionMidY)
      ) {
        setActiveKey('book');
      } else if (aboutEl && aboutEl.getBoundingClientRect().top <= sectionMidY) {
        setActiveKey('about');
      } else {
        setActiveKey('home');
      }
    };

    updateNavState();
    window.addEventListener('scroll', updateNavState, { passive: true });
    window.addEventListener('resize', updateNavState, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateNavState);
      window.removeEventListener('resize', updateNavState);
    };
  }, [route]);

  const fadeBackground =
    tone === 'hero'
      ? 'linear-gradient(to bottom, rgba(20, 10, 14, 0.62) 0%, rgba(20, 10, 14, 0.32) 58%, rgba(20, 10, 14, 0) 100%)'
      : tone === 'dark'
        ? 'linear-gradient(to bottom, rgba(34, 18, 22, 0.98) 0%, rgba(34, 18, 22, 0.96) 58%, rgba(34, 18, 22, 0.72) 78%, rgba(34, 18, 22, 0) 100%)'
        : 'linear-gradient(to bottom, rgba(255, 251, 245, 0.98) 0%, rgba(255, 251, 245, 0.96) 58%, rgba(255, 251, 245, 0.78) 78%, rgba(255, 251, 245, 0) 100%)';

  const isLightSurface = tone === 'light';
  const activeIndex = navItems.findIndex((item) => item.key === activeKey);
  const highlightedIndex = hoveredIndex !== null ? hoveredIndex : activeIndex;

  return (
    <motion.header
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.3, duration: 0.8 }}
      className="fixed top-0 left-0 right-0 z-50 pointer-events-none print:hidden"
    >
      {/* Borderless soft top gradient fade — keeps nav legible without hard bar lines */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-24 sm:h-28 transition-all duration-500 ${
          tone !== 'hero' ? 'backdrop-blur-[6px] [mask-image:linear-gradient(to_bottom,black_62%,transparent_100%)]' : ''
        }`}
        style={{ background: fadeBackground }}
      />

      <nav
        aria-label="Primary navigation"
        className="relative z-10 flex items-center justify-center pt-5 pb-4 sm:pt-7 sm:pb-5 px-3"
      >
        <div className="pointer-events-auto flex items-center justify-center gap-4 sm:gap-10 md:gap-12">
          {navItems.map((item, index) => {
            const isHighlighted = highlightedIndex === index;
            const accentColor = isLightSurface ? item.lightAccent : item.darkAccent;

            return (
              <a
                key={item.key}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.href);
                }}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
                aria-current={activeKey === item.key ? 'page' : undefined}
                className={`relative py-2 whitespace-nowrap transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  isLightSurface
                    ? 'text-[#2E1A1F] focus-visible:outline-[#8B1538]'
                    : 'text-[#FFFBF5] drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)] focus-visible:outline-[#FFB84D]'
                }`}
              >
                <span
                  className={`text-[11px] sm:text-xs font-medium tracking-[0.14em] sm:tracking-[0.22em] uppercase transition-opacity duration-200 ${
                    isHighlighted ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  {item.label}
                </span>

                {isHighlighted && (
                  <motion.span
                    layoutId="navUnderline"
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0.5 h-[1.5px] rounded-full"
                    style={{ backgroundColor: accentColor }}
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
              </a>
            );
          })}
        </div>
      </nav>
    </motion.header>
  );
}
