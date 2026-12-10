import { motion } from 'motion/react';
import { ArrowDown } from 'lucide-react';
import heroImage from '@/assets/hero-floral.webp';
import { WakerobinLogo } from '@/app/components/WakerobinLogo';

export function Hero() {
  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Full background image — starts opaque for instant LCP */}
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1.07 }}
        animate={{ scale: 1 }}
        transition={{ duration: 1.5, ease: 'easeOut' }}
      >
        <img
          src={heroImage}
          alt="Vibrant floral oil painting backdrop for Wakerobin Beauty"
          fetchPriority="high"
          decoding="async"
          width={1150}
          height={1626}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/65" />
      </motion.div>

      {/* Floating color orbs */}
      <motion.div
        aria-hidden="true"
        className="absolute top-10 left-10 w-64 h-64 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(255, 107, 107, 0.5) 0%, rgba(255, 107, 107, 0) 70%)',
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
          background: 'radial-gradient(circle, rgba(255, 184, 77, 0.5) 0%, rgba(255, 184, 77, 0) 70%)',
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

      {/* Centered Logo */}
      <div className="relative z-10 w-full h-screen flex items-center justify-center">
        <motion.h1
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6, duration: 1.1, ease: 'easeOut' }}
          className="px-4"
          style={{
            width: 'clamp(250px, 65vw, 1000px)',
            filter: 'drop-shadow(0 4px 20px rgba(0, 0, 0, 0.45))',
          }}
        >
          <span className="sr-only">
            Wakerobin Beauty — Virtual Personal Color Analysis by Chiara Hamilton
          </span>
          <WakerobinLogo aria-hidden="true" className="w-full h-auto text-white" />
        </motion.h1>
      </div>

      {/* Scroll indicator -> About Me */}
      <motion.a
        href="#about"
        aria-label="Scroll to About Me"
        className="absolute bottom-8 sm:bottom-10 left-1/2 -translate-x-1/2 z-10 flex items-center justify-center w-12 h-12 text-[#FFFBF5]/90 hover:text-white transition-colors drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded-full"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <ArrowDown aria-hidden="true" className="w-6 h-6" strokeWidth={1.5} />
      </motion.a>
    </section>
  );
}
