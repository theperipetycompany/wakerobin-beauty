import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

type NavTone = 'hero' | 'light' | 'dark';

const navItems = [
  { label: 'Enter', id: 'home', href: '#home', lightAccent: '#C83E4D', darkAccent: '#FF6B6B' },
  { label: 'Philosophy', id: 'philosophy', href: '#philosophy', lightAccent: '#B45309', darkAccent: '#FFB84D' },
  { label: 'About', id: 'about', href: '#about', lightAccent: '#B8286B', darkAccent: '#FF8FB3' },
  { label: 'Offerings', id: 'offerings', href: '#offerings', lightAccent: '#006D77', darkAccent: '#2EC4B6' },
  { label: 'Connect', id: 'connect', href: '#connect', lightAccent: '#8B1538', darkAccent: '#FF6B6B' },
];

export function Navigation() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [activeId, setActiveId] = useState<string>('home');
  const [tone, setTone] = useState<NavTone>('hero');

  useEffect(() => {
    const updateNavState = () => {
      const probeY = 48; // Vertical midpoint of the top nav
      const homeEl = document.getElementById('home');
      const offeringsEl = document.getElementById('offerings');
      const footerEl = document.querySelector('footer');

      const inEl = (el: Element | null) => {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.top <= probeY && rect.bottom > probeY;
      };

      if (inEl(homeEl)) {
        setTone('hero');
      } else if (inEl(offeringsEl) || inEl(footerEl)) {
        setTone('dark');
      } else {
        setTone('light');
      }

      // Track active section for subtle editorial underline
      const sectionMidY = window.innerHeight * 0.35;
      for (let i = navItems.length - 1; i >= 0; i--) {
        const el = document.getElementById(navItems[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= sectionMidY) {
            setActiveId(navItems[i].id);
            break;
          }
        }
      }
    };

    updateNavState();
    window.addEventListener('scroll', updateNavState, { passive: true });
    window.addEventListener('resize', updateNavState, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateNavState);
      window.removeEventListener('resize', updateNavState);
    };
  }, []);

  const fadeBackground =
    tone === 'hero'
      ? 'linear-gradient(to bottom, rgba(20, 10, 14, 0.58) 0%, rgba(20, 10, 14, 0.24) 55%, rgba(20, 10, 14, 0) 100%)'
      : tone === 'dark'
        ? 'linear-gradient(to bottom, rgba(46, 26, 31, 0.94) 0%, rgba(46, 26, 31, 0.72) 55%, rgba(46, 26, 31, 0) 100%)'
        : 'linear-gradient(to bottom, rgba(255, 251, 245, 0.96) 0%, rgba(255, 251, 245, 0.82) 58%, rgba(255, 251, 245, 0) 100%)';

  const isLightSurface = tone === 'light';
  const activeIndex = navItems.findIndex((item) => item.id === activeId);
  const highlightedIndex = hoveredIndex !== null ? hoveredIndex : activeIndex;

  return (
    <motion.header
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.4, duration: 0.8 }}
      className="fixed top-0 left-0 right-0 z-50 pointer-events-none"
    >
      {/* Borderless soft top gradient fade — zero hard edges or pills */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-24 sm:h-28 transition-all duration-500"
        style={{ background: fadeBackground }}
      />

      <nav
        aria-label="Primary navigation"
        className="relative z-10 flex items-center justify-center pt-5 pb-4 sm:pt-7 sm:pb-5 px-3"
      >
        <div className="pointer-events-auto flex items-center justify-center gap-3.5 sm:gap-9 md:gap-11">
          {navItems.map((item, index) => {
            const isHighlighted = highlightedIndex === index;
            const accentColor = isLightSurface ? item.lightAccent : item.darkAccent;

            return (
              <a
                key={item.label}
                href={item.href}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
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
