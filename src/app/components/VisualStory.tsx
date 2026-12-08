import { motion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import heroImage from '@/assets/hero-floral.webp';

export function VisualStory() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const scale1 = useTransform(scrollYProgress, [0, 0.5, 1], [0.85, 1, 0.85]);
  const scale2 = useTransform(scrollYProgress, [0, 0.5, 1], [1.15, 1, 1.15]);
  const opacity1 = useTransform(scrollYProgress, [0, 0.12, 0.88, 1], [0.25, 1, 1, 0.25]);
  const rotate1 = useTransform(scrollYProgress, [0, 1], [5, -5]);
  const rotate2 = useTransform(scrollYProgress, [0, 1], [-5, 5]);

  return (
    <section
      id="visual-story"
      ref={containerRef}
      className="relative min-h-screen py-32 px-4 overflow-hidden bg-gradient-to-b from-[#FFFBF5] via-[#FFF0E6] to-[#FFFBF5]"
    >
      <motion.div style={{ opacity: opacity1 }} className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 1 }}
          className="text-center mb-16 sm:mb-20"
        >
          <h2
            className="text-5xl md:text-7xl mb-6 text-foreground"
            style={{ fontWeight: 500 }}
          >
            A Visual{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C83E4D] to-[#B8286B]">
              Language
            </span>
          </h2>
          <p className="text-xl text-foreground/80 max-w-2xl mx-auto italic" style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif' }}>
            Beauty is an art form—fluid, expressive, deeply personal
          </p>
        </motion.div>

        {/* Artistic image layout (responsive sizing prevents clipping on mobile) */}
        <div className="relative h-[400px] sm:h-[520px] md:h-[600px]">
          {/* Large center image */}
          <motion.div
            style={{ scale: scale1, rotate: rotate1 }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(78vw,450px)] aspect-square rounded-3xl overflow-hidden shadow-2xl z-20"
          >
            <img
              src={heroImage}
              alt="Beauty artistry"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[#FF6B6B]/20 via-transparent to-[#FFB84D]/20 mix-blend-overlay" />
          </motion.div>

          {/* Top left accent */}
          <motion.div
            aria-hidden="true"
            style={{ scale: scale2, rotate: rotate2 }}
            className="absolute top-0 left-[5%] sm:left-[10%] w-[min(45vw,280px)] aspect-square rounded-3xl overflow-hidden shadow-xl opacity-70 pointer-events-none"
          >
            <div
              className="w-full h-full"
              style={{
                background: 'linear-gradient(135deg, #FF6B6B 0%, #FFB84D 100%)',
              }}
            />
          </motion.div>

          {/* Bottom right accent */}
          <motion.div
            aria-hidden="true"
            style={{ scale: scale2, rotate: rotate1 }}
            className="absolute bottom-0 right-[5%] sm:right-[10%] w-[min(45vw,280px)] aspect-square rounded-3xl overflow-hidden shadow-xl opacity-70 pointer-events-none"
          >
            <div
              className="w-full h-full"
              style={{
                background: 'linear-gradient(135deg, #FF69B4 0%, #006D77 100%)',
              }}
            />
          </motion.div>

          {/* Small accent circles */}
          <motion.div
            aria-hidden="true"
            animate={{
              y: [0, -20, 0],
              x: [0, 10, 0],
            }}
            transition={{ duration: 6, repeat: Infinity }}
            className="absolute top-[20%] right-[12%] sm:right-[15%] w-16 h-16 sm:w-24 sm:h-24 rounded-full pointer-events-none"
            style={{ backgroundColor: '#FFB84D', opacity: 0.4 }}
          />
          <motion.div
            aria-hidden="true"
            animate={{
              y: [0, 20, 0],
              x: [0, -10, 0],
            }}
            transition={{ duration: 7, repeat: Infinity }}
            className="absolute bottom-[25%] left-[8%] sm:left-[12%] w-20 h-20 sm:w-32 sm:h-32 rounded-full pointer-events-none"
            style={{ backgroundColor: '#FF69B4', opacity: 0.3 }}
          />
        </div>

        {/* Quote overlay */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ delay: 0.5, duration: 1 }}
          className="mt-16 sm:mt-20 text-center"
        >
          <p
            className="text-2xl sm:text-3xl md:text-4xl max-w-3xl mx-auto leading-relaxed"
            style={{ fontWeight: 400 }}
          >
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C83E4D] via-[#B8286B] to-[#B45309]">
              "Beauty consulting isn't about transformation—
            </span>
            <br />
            <span className="text-foreground/85 italic">
              it's about recognition."
            </span>
          </p>
        </motion.div>
      </motion.div>
    </section>
  );
}
