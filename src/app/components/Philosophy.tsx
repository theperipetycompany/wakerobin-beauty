import { motion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';

export function Philosophy() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const y1 = useTransform(scrollYProgress, [0, 1], [80, -80]);
  const y2 = useTransform(scrollYProgress, [0, 1], [-80, 80]);
  const opacity = useTransform(scrollYProgress, [0, 0.12, 0.88, 1], [0.25, 1, 1, 0.25]);

  return (
    <section
      id="philosophy"
      ref={containerRef}
      className="relative min-h-screen flex items-center justify-center py-32 px-4 overflow-hidden"
      style={{ backgroundColor: '#FFFBF5' }}
    >
      {/* Floating text elements */}
      <motion.div
        aria-hidden="true"
        className="absolute top-12 left-6 text-6xl opacity-[0.07] pointer-events-none select-none"
        style={{ y: y1, fontWeight: 800, color: '#FF6B6B' }}
      >
        COLOR
      </motion.div>
      <motion.div
        aria-hidden="true"
        className="absolute bottom-16 right-8 text-6xl opacity-[0.08] pointer-events-none select-none"
        style={{ y: y2, fontWeight: 800, color: '#B45309' }}
      >
        SOUL
      </motion.div>

      <motion.div style={{ opacity }} className="relative z-10 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, x: -100 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 1.2 }}
          className="mb-24"
        >
          <div className="text-sm font-medium tracking-widest uppercase text-[#C83E4D] mb-6">
            Philosophy
          </div>
          <h2
            className="text-5xl md:text-7xl mb-8 leading-tight text-foreground"
            style={{ fontWeight: 500 }}
          >
            Beauty is not a formula.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C83E4D] via-[#B8286B] to-[#B45309]">
              It's a discovery.
            </span>
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-16">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.2, duration: 0.8 }}
          >
            <div
              aria-hidden="true"
              className="text-9xl mb-6 leading-none"
              style={{ fontWeight: 200, color: '#C83E4D' }}
            >
              "
            </div>
            <p className="text-2xl leading-relaxed text-foreground/85 mb-6" style={{ fontWeight: 300 }}>
              I don't believe in making you look like someone else. I believe in revealing
              the version of yourself that makes you feel most{' '}
              <span className="italic" style={{ fontWeight: 500 }}>alive</span>.
            </p>
            <div className="text-sm font-medium tracking-widest uppercase text-foreground/75">
              — Chiara
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="space-y-8"
          >
            <div className="border-l-4 border-[#FFB84D] pl-6">
              <h3 className="text-xl mb-3 text-foreground" style={{ fontWeight: 600 }}>
                Color as Language
              </h3>
              <p className="text-foreground/80 leading-relaxed">
                Every shade tells a story. Understanding your color harmony is like
                learning to speak your skin's native tongue.
              </p>
            </div>

            <div className="border-l-4 border-[#FF69B4] pl-6">
              <h3 className="text-xl mb-3 text-foreground" style={{ fontWeight: 600 }}>
                Intuition Over Rules
              </h3>
              <p className="text-foreground/80 leading-relaxed">
                Forget the "shoulds." My work is about helping you trust your instincts
                while giving you the knowledge to execute your vision.
              </p>
            </div>

            <div className="border-l-4 border-[#006D77] pl-6">
              <h3 className="text-xl mb-3 text-foreground" style={{ fontWeight: 600 }}>
                Virtual, Yet Intimate
              </h3>
              <p className="text-foreground/80 leading-relaxed">
                Distance doesn't diminish connection. Our sessions are personal,
                focused, and tailored entirely to you.
              </p>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
