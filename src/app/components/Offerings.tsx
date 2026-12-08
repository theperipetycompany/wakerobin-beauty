import { motion, useScroll, useTransform } from 'motion/react';
import { useRef, useState } from 'react';

const offerings = [
  {
    title: 'Color Alchemy',
    subtitle: 'Theory & Analysis',
    bookingService: 'Color Analysis',
    description: 'Uncover your chromatic truth',
    details: 'A deep dive into the hues that harmonize with your natural palette. We explore undertones, seasonal analysis, and create a personalized color bible that becomes your guide for makeup, fashion, and beyond.',
    color: '#FF6B6B',
    accentColor: '#FFB84D',
    hoverTextColor: '#2E1A1F',
  },
  {
    title: 'The Art of Face',
    subtitle: 'Makeup Mastery',
    bookingService: 'Makeup Consultation',
    description: 'Technique meets intuition',
    details: 'Learn to paint your story. From understanding your unique facial geography to mastering application techniques that work for your lifestyle. This isn\'t about trends—it\'s about timeless technique tailored to you.',
    color: '#FF69B4',
    accentColor: '#FF8FB3',
    hoverTextColor: '#2E1A1F',
  },
  {
    title: 'Styled Narrative',
    subtitle: 'Fashion Consultation',
    bookingService: 'Style Consultation',
    description: 'Wardrobe as self-expression',
    details: 'Your closet should speak your language. We curate a style vocabulary that honors your body, your life, and your aesthetic vision. No cookie-cutter formulas—just authentic style architecture.',
    color: '#2EC4B6',
    accentColor: '#2EC4B6',
    hoverTextColor: '#1A0E13',
  },
];

// Deterministic orb config avoids Math.random() jumps on re-render and uses soft radial gradients instead of costly blur filters
const backgroundOrbs = [
  { size: 360, left: '8%', top: '12%', color: '255, 107, 107', dx: 35, dy: -28, duration: 14 },
  { size: 420, left: '72%', top: '8%', color: '255, 184, 77', dx: -40, dy: 30, duration: 16 },
  { size: 320, left: '22%', top: '48%', color: '255, 105, 180', dx: 28, dy: 34, duration: 13 },
  { size: 390, left: '64%', top: '52%', color: '46, 196, 182', dx: -32, dy: -26, duration: 17 },
  { size: 340, left: '12%', top: '78%', color: '255, 184, 77', dx: 30, dy: -24, duration: 15 },
  { size: 380, left: '80%', top: '76%', color: '255, 107, 107', dx: -36, dy: 22, duration: 18 },
  { size: 300, left: '46%', top: '24%', color: '46, 196, 182', dx: 24, dy: 28, duration: 19 },
  { size: 350, left: '44%', top: '82%', color: '255, 105, 180', dx: -25, dy: -32, duration: 15 },
];

interface OfferingsProps {
  onSelectOffering?: (serviceName: string) => void;
}

export function Offerings({ onSelectOffering }: OfferingsProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const backgroundY = useTransform(scrollYProgress, [0, 1], ['0%', '30%']);

  return (
    <section
      id="offerings"
      ref={containerRef}
      className="relative min-h-screen py-32 px-4 overflow-hidden bg-gradient-to-br from-[#2E1A1F] to-[#1A0E13]"
    >
      {/* Animated background */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ y: backgroundY }}
      >
        {backgroundOrbs.map((orb, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{
              width: orb.size,
              height: orb.size,
              left: orb.left,
              top: orb.top,
              background: `radial-gradient(circle, rgba(${orb.color}, 0.22) 0%, rgba(${orb.color}, 0) 70%)`,
            }}
            animate={{
              x: [0, orb.dx],
              y: [0, orb.dy],
            }}
            transition={{
              duration: orb.duration,
              repeat: Infinity,
              repeatType: 'reverse',
              ease: 'easeInOut',
            }}
          />
        ))}
      </motion.div>

      <div className="relative z-10 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 1 }}
          className="mb-20 text-center"
        >
          <div className="text-sm font-medium tracking-widest uppercase text-[#FFB84D] mb-6">
            What I Offer
          </div>
          <h2
            className="text-6xl md:text-8xl text-white"
            style={{ fontWeight: 600, letterSpacing: '0.01em' }}
          >
            Three Paths
          </h2>
        </motion.div>

        <div className="space-y-8">
          {offerings.map((offering, index) => {
            const isExpanded = expandedIndex === index;
            const panelId = `offering-panel-${index}`;

            return (
              <motion.div
                key={offering.title}
                initial={{ opacity: 0, x: index % 2 === 0 ? -100 : 100 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.8, delay: index * 0.2 }}
                className="group"
              >
                <div
                  className="relative overflow-hidden rounded-3xl border-2 transition-colors duration-500"
                  style={{
                    borderColor: isExpanded ? offering.color : 'rgba(255,255,255,0.14)',
                    backgroundColor: isExpanded
                      ? `${offering.color}18`
                      : 'rgba(255,255,255,0.04)',
                  }}
                >
                  <div className="p-8 md:p-12">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      onClick={() => setExpandedIndex(isExpanded ? null : index)}
                      className="w-full text-left flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white rounded-2xl"
                    >
                      <div className="flex-1">
                        <div
                          className="text-sm font-medium tracking-widest uppercase mb-3"
                          style={{ color: offering.accentColor }}
                        >
                          {offering.subtitle}
                        </div>
                        <h3
                          className="text-4xl md:text-6xl text-white mb-3"
                          style={{ fontWeight: 700 }}
                        >
                          {offering.title}
                        </h3>
                        <p
                          className="text-xl text-white/75 italic"
                          style={{ fontWeight: 300 }}
                        >
                          {offering.description}
                        </p>
                      </div>

                      <motion.div
                        aria-hidden="true"
                        className="flex-shrink-0"
                        animate={{ rotate: isExpanded ? 45 : 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        <div
                          className="w-16 h-16 rounded-full border-2 flex items-center justify-center text-3xl text-white"
                          style={{ borderColor: offering.color }}
                        >
                          +
                        </div>
                      </motion.div>
                    </button>

                    <motion.div
                      id={panelId}
                      initial={false}
                      animate={{
                        height: isExpanded ? 'auto' : 0,
                        opacity: isExpanded ? 1 : 0,
                      }}
                      transition={{ duration: 0.45 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-6 mt-4 border-t border-white/15">
                        <p className="text-white/90 text-lg leading-relaxed max-w-3xl">
                          {offering.details}
                        </p>
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="mt-8 px-8 py-4 rounded-full text-white font-medium border-2 transition-colors hover:bg-[var(--btn-accent)] hover:text-[var(--btn-hover-text)] focus-visible:bg-[var(--btn-accent)] focus-visible:text-[var(--btn-hover-text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                          style={
                            {
                              borderColor: offering.color,
                              '--btn-accent': offering.color,
                              '--btn-hover-text': offering.hoverTextColor,
                            } as React.CSSProperties
                          }
                          onClick={() => {
                            if (onSelectOffering) {
                              onSelectOffering(offering.bookingService);
                            } else {
                              document.getElementById('connect')?.scrollIntoView({ behavior: 'smooth' });
                            }
                          }}
                        >
                          Begin This Journey
                        </motion.button>
                      </div>
                    </motion.div>
                  </div>

                  {/* Accent line */}
                  <motion.div
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-1"
                    style={{ backgroundColor: offering.color }}
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1, delay: index * 0.2 }}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
