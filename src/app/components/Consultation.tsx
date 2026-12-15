import { motion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { ArrowRight, Clock, DollarSign, FileText, Gift, Sparkles } from 'lucide-react';
import { SEASON_FAMILIES } from '@/data/colorTypes';

const agendaItems = [
  {
    step: '01',
    title: 'General Color Theory',
    detail: 'Understanding hue (warm vs. cool), value (light vs. dark), and chroma (soft vs. bright) and how they interact with skin.',
    accent: '#FF6B6B',
  },
  {
    step: '02',
    title: 'Your History with Color Theory',
    detail: 'Exploring the shades you naturally gravitate toward, past styling wins, and colors that have never quite felt right.',
    accent: '#FFB84D',
  },
  {
    step: '03',
    title: 'Your Type & Palette',
    detail: 'Pinpointing your season within the 12-type color framework and introducing your signature neutral and accent colors.',
    accent: '#FF8FB3',
  },
  {
    step: '04',
    title: 'Color Demos',
    detail: 'Side-by-side digital color demos using your natural-light photos so you can clearly see how different hues and metals interact with your complexion.',
    accent: '#2EC4B6',
  },
  {
    step: '05',
    title: 'Clothing & Jewelry',
    detail: 'Pairing your best neutrals, statement pieces, contrast levels, jewelry metals, finishes, and gemstones to build a cohesive, effortless wardrobe.',
    accent: '#FF6B6B',
  },
  {
    step: '06',
    title: 'Makeup',
    detail: 'Translating your seasonal palette into foolproof lip, cheek, and eye tones — with curated Clean / Non-Toxic or mainstream product recommendations.',
    accent: '#FFB84D',
  },
];

const backgroundOrbs = [
  { size: 380, left: '6%', top: '10%', color: '255, 107, 107', dx: 35, dy: -26, duration: 15 },
  { size: 440, left: '72%', top: '8%', color: '255, 184, 77', dx: -38, dy: 28, duration: 17 },
  { size: 340, left: '18%', top: '58%', color: '255, 105, 180', dx: 28, dy: 30, duration: 14 },
  { size: 400, left: '66%', top: '62%', color: '46, 196, 182', dx: -30, dy: -24, duration: 18 },
];

interface ConsultationProps {
  navigate: (to: string) => void;
}

export function Consultation({ navigate }: ConsultationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const backgroundY = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);

  return (
    <section
      id="consultation"
      ref={containerRef}
      className="relative py-28 sm:py-36 px-4 overflow-hidden bg-gradient-to-br from-[#2E1A1F] to-[#170B10]"
    >
      {/* Ambient glows */}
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
              background: `radial-gradient(circle, rgba(${orb.color}, 0.18) 0%, rgba(${orb.color}, 0) 70%)`,
            }}
            animate={{ x: [0, orb.dx], y: [0, orb.dy] }}
            transition={{
              duration: orb.duration,
              repeat: Infinity,
              repeatType: 'reverse',
              ease: 'easeInOut',
            }}
          />
        ))}
      </motion.div>

      <div className="relative z-10 max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9 }}
          className="text-center mb-14"
        >
          <div className="text-sm font-medium tracking-widest uppercase text-[#FFB84D] mb-5">
            One-on-One Offering
          </div>
          <h2
            className="text-5xl md:text-7xl text-[#FFFBF5] mb-6"
            style={{ fontWeight: 500, letterSpacing: '0.01em' }}
          >
            Personal Color Analysis
          </h2>
          <p
            className="text-xl md:text-2xl italic text-[#FFFBF5]/80 max-w-2xl mx-auto"
            style={{ fontWeight: 300, fontFamily: 'Cormorant Garamond, serif' }}
          >
            A focused, collaborative hour tailored to women’s styling — dedicated to discovering
            your seasonal color type and translating it into everyday confidence.
          </p>
        </motion.div>

        {/* Session Summary Strip */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8 }}
          className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/15 border-y border-white/15 py-6 mb-16 text-center"
        >
          <div className="py-3 sm:py-0 px-4 flex flex-col items-center gap-1.5">
            <Clock aria-hidden="true" className="w-5 h-5 text-[#FFB84D]" />
            <div className="text-xs uppercase tracking-[0.2em] text-white/65">Duration</div>
            <div className="text-2xl text-[#FFFBF5] display-text font-medium">1 Hour Virtual</div>
          </div>
          <div className="py-3 sm:py-0 px-4 flex flex-col items-center gap-1.5">
            <DollarSign aria-hidden="true" className="w-5 h-5 text-[#FF8FB3]" />
            <div className="text-xs uppercase tracking-[0.2em] text-white/65">Investment</div>
            <div className="text-2xl text-[#FFFBF5] display-text font-medium">$100</div>
          </div>
          <div className="py-3 sm:py-0 px-4 flex flex-col items-center gap-1.5">
            <FileText aria-hidden="true" className="w-5 h-5 text-[#2EC4B6]" />
            <div className="text-xs uppercase tracking-[0.2em] text-white/65">Included</div>
            <div className="text-2xl text-[#FFFBF5] display-text font-medium">
              Personal Color Profile
            </div>
          </div>
        </motion.div>

        {/* 6-Step Agenda (3x2 Desktop / 2x3 Tablet) */}
        <div className="mb-16">
          <div className="text-xs font-medium tracking-[0.22em] uppercase text-[#FFB84D] mb-8 text-center">
            What We Cover Together
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {agendaItems.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.55, delay: idx * 0.05 }}
                className="rounded-2xl border border-white/12 bg-white/[0.04] p-6 sm:p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className="text-xs font-mono tracking-widest"
                      style={{ color: item.accent }}
                    >
                      {item.step}
                    </span>
                    <span
                      aria-hidden="true"
                      className="w-8 h-[1.5px]"
                      style={{ backgroundColor: item.accent }}
                    />
                  </div>
                  <h3 className="text-2xl text-[#FFFBF5] mb-2.5" style={{ fontWeight: 600 }}>
                    {item.title}
                  </h3>
                  <p className="text-[#FFFBF5]/80 text-sm leading-relaxed">{item.detail}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Personalized Color Type Sheet Deliverable + Link to The 12 Types */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8 }}
          className="rounded-3xl border border-white/15 bg-white/[0.05] p-8 sm:p-10 lg:p-12"
        >
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.2em] uppercase text-[#2EC4B6] mb-4">
                <Sparkles aria-hidden="true" className="w-4 h-4" />
                Included with Every Color Analysis
              </div>
              <h3 className="text-3xl sm:text-4xl text-[#FFFBF5] mb-4" style={{ fontWeight: 500 }}>
                Your Personal Color Profile
              </h3>
              <p className="text-[#FFFBF5]/85 leading-relaxed mb-6">
                After our session, you'll receive a bespoke digital Color Profile tailored to your
                exact coloring — your full seasonal palette of neutrals, signature colors, and
                accents, plus tailored guidance for clothing, jewelry metals, and makeup so you can
                shop and dress with complete confidence.
              </p>
              <div className="flex flex-wrap gap-3 text-xs tracking-wider uppercase text-[#FFFBF5]/75">
                {SEASON_FAMILIES.map((s) => (
                  <span
                    key={s.family}
                    className="px-3 py-1 rounded-md border border-white/15 bg-white/[0.04]"
                  >
                    {s.family} (3 types)
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-4">
              <a
                href="/#book"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/#book');
                }}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-sm font-semibold tracking-wider uppercase shadow-xl transition-all focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFB84D]"
              >
                Book Your Color Analysis — $100
                <ArrowRight aria-hidden="true" className="w-4 h-4" />
              </a>

              <a
                href="/#gift"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/#gift');
                }}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl border border-[#FFB84D]/55 bg-[#FFB84D]/10 hover:bg-[#FFB84D]/20 text-[#FFFBF5] text-sm font-semibold tracking-wider uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFB84D]"
              >
                <Gift aria-hidden="true" className="w-4 h-4 text-[#FFB84D]" />
                Gift a Session
              </a>

              <a
                href="/sample-sheet"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/sample-sheet');
                }}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl border border-white/25 hover:border-[#FFB84D] hover:text-[#FFB84D] text-[#FFFBF5] text-sm font-medium tracking-wider uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFB84D]"
              >
                View Sample Color Profile
                <ArrowRight aria-hidden="true" className="w-4 h-4" />
              </a>

              <a
                href="/types"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/types');
                }}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-[#FFFBF5]/80 hover:text-[#2EC4B6] text-xs font-medium tracking-[0.18em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2EC4B6]"
              >
                Or Explore the 12 Color Types
                <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
