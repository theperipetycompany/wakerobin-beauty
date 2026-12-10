import { motion } from 'motion/react';
import chiaraPhoto from '@/assets/chiara-portrait.webp';

const highlights = [
  {
    title: 'A Symphony of Light',
    description:
      "Color isn’t static pigment—it’s wavelengths of light cascading, reflecting, and absorbing in ways that feel as if they’re speaking.",
    accent: '#FFB84D',
  },
  {
    title: 'The Light You Hold',
    description:
      'Your skin, eyes, and hair each hold light a little differently. Certain shades come alive beside you because we live in a universe of harmony.',
    accent: '#FF69B4',
  },
  {
    title: 'Everyday Confidence',
    description:
      'When your colors harmonize, you look in the mirror and see a vibrant, glowing woman looking back—ready for whatever your heart desires.',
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
        {/* About Me Headline */}
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9 }}
          className="mb-12 sm:mb-16 max-w-4xl"
        >
          <div className="text-sm font-medium tracking-widest uppercase text-[#C83E4D] mb-4">
            About Me
          </div>
          <h2
            className="text-5xl md:text-7xl leading-tight text-foreground"
            style={{ fontWeight: 500 }}
          >
            A symphony of light.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C83E4D] via-[#B8286B] to-[#B45309]">
              A universe of harmony.
            </span>
          </h2>
        </motion.div>

        {/* Top-Aligned Balanced Portrait + Story Grid */}
        <div className="grid md:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Portrait + Compact Credential Caption */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.9 }}
            className="md:col-span-5 relative"
          >
            <div className="relative">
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
                className="absolute -bottom-5 -right-5 w-32 h-32 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255, 107, 107, 0.35) 0%, rgba(255, 184, 77, 0.2) 45%, transparent 70%)',
                }}
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 4, repeat: Infinity }}
              />
            </div>

            <div className="mt-5 pt-4 border-t border-foreground/12 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-[11px] font-medium tracking-[0.11em] uppercase text-foreground/70">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#C83E4D]" />
                Founder, Wakerobin Beauty
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#B45309]" />
                12-Season System
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#006D77]" />
                Virtual 1-on-1
              </span>
            </div>
          </motion.div>

          {/* Chiara's Story */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.9, delay: 0.1 }}
            className="md:col-span-7"
          >
            <div className="mb-6">
              <h3
                className="text-4xl md:text-5xl leading-none text-foreground"
                style={{ fontWeight: 500, letterSpacing: '0.01em' }}
              >
                Chiara Hamilton
              </h3>
              <p className="mt-2.5 text-xs sm:text-sm font-medium tracking-[0.2em] uppercase text-[#8B1538]">
                Color Theory Specialist
              </p>
            </div>

            <div
              className="space-y-5 text-lg md:text-[1.22rem] text-foreground/85"
              style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif', lineHeight: 1.78 }}
            >
              <p>
                I&rsquo;ve always been drawn to color. Color captivates me, as if it&rsquo;s
                speaking! Did you know, color isn&rsquo;t materially present&mdash;it&rsquo;s
                birthed from wavelengths of light that hit your eye. A symphony of light cascading
                onto objects in the world, sometimes reflecting, sometimes absorbing, light and your
                brain create the thing we know as color.
              </p>
              <p>
                By being in existence, you&rsquo;re holding light&mdash;in your skin, eyes, and
                hair, we all hold it a little differently. Some colors work better with other colors
                because we live in a universe of harmony.
              </p>
              <p>
                When you look in the mirror and see a vibrant, glowing, beautiful woman looking back
                at you, that&rsquo;s confidence! You&rsquo;re harmonizing. You stand there, knowing
                you can do whatever your heart desires and there&rsquo;s nothing that can stop you.
                That&rsquo;s the kind of experience I want my clients to have every day for the rest
                of their lives!
              </p>
            </div>
          </motion.div>
        </div>

        {/* Full-Width Centered Closing Quote */}
        <motion.blockquote
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8 }}
          className="my-14 sm:my-16 py-10 sm:py-12 border-y border-foreground/12 text-center"
        >
          <div
            aria-hidden="true"
            className="w-10 h-0.5 mx-auto mb-5 bg-gradient-to-r from-[#C83E4D] via-[#B8286B] to-[#B45309]"
          />
          <p
            className="max-w-3xl mx-auto text-2xl sm:text-3xl md:text-[2rem] italic text-foreground/95 leading-snug"
            style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif' }}
          >
            &ldquo;I&rsquo;m honored to come into your life, even if only for an hour, to help you{' '}
            <span className="font-semibold text-[#8B1538]">see the light you hold</span>!&rdquo;
          </p>
        </motion.blockquote>

        {/* 3 Derived Highlights */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8 }}
          className="grid md:grid-cols-3 gap-8"
        >
          {highlights.map((item) => (
            <div
              key={item.title}
              className="border-l-4 pl-6"
              style={{ borderColor: item.accent }}
            >
              <h4 className="text-xl mb-2.5 text-foreground" style={{ fontWeight: 600 }}>
                {item.title}
              </h4>
              <p className="text-foreground/80 leading-relaxed text-[15px]">
                {item.description}
              </p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
