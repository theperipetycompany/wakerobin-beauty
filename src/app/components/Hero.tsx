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
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/75" />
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
          transition={{ delay: 0.7, duration: 1.1, ease: 'easeOut' }}
          className="px-4"
          style={{
            width: 'clamp(250px, 65vw, 1000px)',
            filter: 'drop-shadow(0 4px 20px rgba(0, 0, 0, 0.45))',
            marginBottom: 'calc(10vh + 60px)',
          }}
        >
          <span className="sr-only">Wakerobin Beauty</span>
          <WakerobinLogo aria-hidden="true" className="w-full h-auto text-white" />
        </motion.h1>

        {/* Subtitle - clean editorial typography over bottom painting scrim */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1, duration: 0.9 }}
          className="absolute bottom-28 sm:bottom-32 left-0 right-0 text-center px-4"
        >
          <p
            className="text-[#FFFBF5]/95 text-xs sm:text-sm font-medium tracking-[0.22em] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
            style={{ fontFamily: 'DM Sans, sans-serif' }}
          >
            Chiara Hamilton — Color Theory Specialist
          </p>
        </motion.div>
      </div>

      {/* Scroll indicator — clean minimal arrow with generous accessible hit target */}
      <motion.a
        href="#philosophy"
        aria-label="Scroll to Philosophy"
        className="absolute bottom-8 sm:bottom-10 left-1/2 -translate-x-1/2 z-10 flex items-center justify-center w-12 h-12 text-[#FFFBF5]/90 hover:text-white transition-colors drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded-full"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <ArrowDown aria-hidden="true" className="w-6 h-6" strokeWidth={1.5} />
      </motion.a>
    </section>
  );
}
