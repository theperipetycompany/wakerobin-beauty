import { motion } from 'motion/react';
import { ArrowDown } from 'lucide-react';
import heroImage from '@/assets/hero-floral.webp';
import { WakerobinLogo } from '@/app/components/WakerobinLogo';

export function Hero() {
  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Full background image */}
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1.2, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 2, ease: 'easeOut' }}
      >
        <img
          src={heroImage}
          alt="Vibrant floral beauty"
          fetchPriority="high"
          decoding="async"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/60" />
      </motion.div>

      {/* Floating color orbs (radial-gradient for smooth GPU performance) */}
      <motion.div
        aria-hidden="true"
        className="absolute top-10 left-10 w-64 h-64 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(255, 107, 107, 0.55) 0%, rgba(255, 107, 107, 0) 70%)',
        }}
        animate={{
          y: [0, -40, 0],
          x: [0, 30, 0],
          scale: [1, 1.2, 1],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
      <motion.div
        aria-hidden="true"
        className="absolute bottom-28 right-16 w-72 h-72 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(255, 184, 77, 0.55) 0%, rgba(255, 184, 77, 0) 70%)',
        }}
        animate={{
          y: [0, 40, 0],
          x: [0, -30, 0],
          scale: [1, 1.3, 1],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Content */}
      <div className="relative z-10 w-full h-screen flex items-center justify-center">
        {/* Logo - centered in viewport */}
        <motion.h1
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1, duration: 1.2, ease: 'easeOut' }}
          className="px-4"
          style={{
            width: 'clamp(250px, 65vw, 1000px)',
            filter: 'drop-shadow(0 4px 20px rgba(0, 0, 0, 0.3))',
            marginBottom: 'calc(10vh + 60px)',
          }}
        >
          <span className="sr-only">Wakerobin Beauty</span>
          <WakerobinLogo aria-hidden="true" className="w-full h-auto text-white" />
        </motion.h1>

        {/* Text - fixed at bottom */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5, duration: 1 }}
          className="absolute bottom-32 left-0 right-0 text-center px-4 space-y-4"
        >
          <p
            className="text-white/80 text-xs sm:text-sm tracking-widest uppercase"
            style={{ fontFamily: 'DM Sans, sans-serif' }}
          >
            Chiara Hamilton — Color Theory Specialist
          </p>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.a
        href="#philosophy"
        aria-label="Scroll to Philosophy"
        className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10 flex items-center justify-center w-12 h-12 rounded-full focus-visible:outline-2 focus-visible:outline-white"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <ArrowDown aria-hidden="true" className="w-8 h-8 text-white/80" />
      </motion.a>
    </section>
  );
}
