import { motion } from 'motion/react';
import chiaraPhoto from '@/assets/chiara-portrait.webp';

const pillars = [
  {
    title: 'Color as Language',
    description:
      "Every shade tells a story. Understanding your color harmony is like learning to speak your skin's native tongue.",
    accent: '#FFB84D',
  },
  {
    title: 'Intuition Over Rules',
    description:
      'Forget the "shoulds." My work is about helping you trust your instincts while giving you the clarity to wear color with ease.',
    accent: '#FF69B4',
  },
  {
    title: 'Virtual, Yet Intimate',
    description:
      "Distance doesn't diminish connection. Our one-on-one session is personal, focused, and tailored entirely to your natural coloring.",
    accent: '#006D77',
  },
];

export function AboutMe() {
  return (
    <section
      id="about"
      className="relative py-28 sm:py-36 px-4 overflow-hidden"
      style={{ backgroundColor: '#FFFBF5' }}
    >
      {/* Decorative gradient orbs */}
      <motion.div
        aria-hidden="true"
        className="absolute top-12 right-10 w-[30rem] h-[30rem] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(255, 107, 107, 0.16) 0%, rgba(255, 107, 107, 0) 70%)',
        }}
        animate={{
          scale: [1, 1.25, 1],
          x: [0, 40, 0],
          y: [0, -25, 0],
        }}
        transition={{ duration: 15, repeat: Infinity }}
      />
      <motion.div
        aria-hidden="true"
        className="absolute bottom-12 left-10 w-[30rem] h-[30rem] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(255, 184, 77, 0.18) 0%, rgba(255, 184, 77, 0) 70%)',
        }}
        animate={{
          scale: [1, 1.2, 1],
          x: [0, -40, 0],
          y: [0, 25, 0],
        }}
        transition={{ duration: 12, repeat: Infinity }}
      />

      <div className="relative z-10 max-w-6xl mx-auto w-full">
        {/* Philosophy Headline */}
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9 }}
          className="mb-16 sm:mb-20 max-w-4xl"
        >
          <div className="text-sm font-medium tracking-widest uppercase text-[#C83E4D] mb-5">
            About Me &amp; Philosophy
          </div>
          <h2
            className="text-5xl md:text-7xl leading-tight text-foreground"
            style={{ fontWeight: 500 }}
          >
            Beauty is not a formula.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C83E4D] via-[#B8286B] to-[#B45309]">
              It's a discovery.
            </span>
          </h2>
        </motion.div>

        {/* Portrait + Bio Grid */}
        <div className="grid md:grid-cols-12 gap-12 lg:gap-16 items-center mb-20">
          {/* Portrait */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.9 }}
            className="md:col-span-5 relative"
          >
            <motion.div
              className="relative rounded-2xl overflow-hidden shadow-2xl"
              whileHover={{ scale: 1.015 }}
              transition={{ duration: 0.3 }}
            >
              <img
                src={chiaraPhoto}
                alt="Chiara Hamilton — Color Theory Specialist"
                loading="lazy"
                decoding="async"
                width={1200}
                height={1200}
                className="w-full h-auto object-cover"
                style={{ aspectRatio: '1/1', objectPosition: 'center' }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent" />
            </motion.div>

            <motion.div
              aria-hidden="true"
              className="absolute -bottom-6 -right-6 w-36 h-36 rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(255, 107, 107, 0.4) 0%, rgba(255, 184, 77, 0.22) 45%, transparent 70%)',
              }}
              animate={{ scale: [1, 1.18, 1] }}
              transition={{ duration: 4, repeat: Infinity }}
            />
          </motion.div>

          {/* Bio + Personal Quote */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.9, delay: 0.1 }}
            className="md:col-span-7"
          >
            <h3
              className="text-4xl md:text-5xl mb-6 text-foreground"
              style={{ fontWeight: 500, letterSpacing: '0.01em' }}
            >
              Chiara Hamilton
            </h3>

            <blockquote className="mb-7 pl-5 border-l-2 border-[#C83E4D]">
              <p
                className="text-xl md:text-2xl italic text-foreground/90 leading-relaxed"
                style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif' }}
              >
                "I don't believe in making you look like someone else. I believe in revealing the
                version of yourself that makes you feel most{' '}
                <span className="font-semibold">alive</span>."
              </p>
            </blockquote>

            <div
              className="space-y-5 text-lg md:text-xl text-foreground/85"
              style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif', lineHeight: 1.8 }}
            >
              <p>
                My journey in beauty and color artistry began with a fascination for how the right
                hues transform not just how we look, but how effortlessly confident we feel. Using
                the 12-season color framework, I help clients around the world uncover the exact
                temperature, depth, and clarity that harmonize with their natural features.
              </p>
              <p>
                Whether you're refining your everyday wardrobe, choosing metals that brighten your
                skin, or simplifying your makeup bag, my approach combines grounded color theory
                with your personal instincts — so getting dressed feels intuitive, expressive, and
                unmistakably you.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-foreground/15">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium tracking-[0.12em] uppercase text-foreground/75">
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#C83E4D]" />
                  Color Theory Specialist
                </span>
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#B45309]" />
                  12-Season Analysis
                </span>
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#006D77]" />
                  Virtual 1-on-1 Color Analysis
                </span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* 3 Philosophy Pillars */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8 }}
          className="grid md:grid-cols-3 gap-8 pt-12 border-t border-foreground/10"
        >
          {pillars.map((pillar) => (
            <div
              key={pillar.title}
              className="border-l-4 pl-6"
              style={{ borderColor: pillar.accent }}
            >
              <h4 className="text-xl mb-2.5 text-foreground" style={{ fontWeight: 600 }}>
                {pillar.title}
              </h4>
              <p className="text-foreground/80 leading-relaxed text-[15px]">
                {pillar.description}
              </p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
