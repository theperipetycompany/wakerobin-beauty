import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

const navItems = [
  { label: 'Enter', href: '#home', color: '#FF6B6B' },
  { label: 'Philosophy', href: '#philosophy', color: '#FFB84D' },
  { label: 'About', href: '#about', color: '#FF69B4' },
  { label: 'Offerings', href: '#offerings', color: '#006D77' },
  { label: 'Connect', href: '#connect', color: '#8B1538' },
];

export function Navigation() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <motion.nav
      aria-label="Primary navigation"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.5, duration: 1 }}
      className="fixed top-4 sm:top-8 left-1/2 -translate-x-1/2 z-50 mix-blend-difference max-w-[calc(100vw-1rem)]"
    >
      <div className="flex items-center justify-center gap-0.5 sm:gap-1">
        {navItems.map((item, index) => (
          <motion.a
            key={item.label}
            href={item.href}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            onFocus={() => setHoveredIndex(index)}
            onBlur={() => setHoveredIndex(null)}
            className="relative px-2.5 py-2.5 sm:px-6 sm:py-3 text-white whitespace-nowrap rounded-full focus-visible:outline-2 focus-visible:outline-white"
            whileHover={{ scale: 1.1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 10 }}
          >
            <AnimatePresence>
              {hoveredIndex === index && (
                <motion.div
                  layoutId="navBg"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
              )}
            </AnimatePresence>
            <span className="relative z-10 text-[11px] sm:text-sm tracking-wide sm:tracking-wider uppercase">
              {item.label}
            </span>
          </motion.a>
        ))}
      </div>
    </motion.nav>
  );
}
