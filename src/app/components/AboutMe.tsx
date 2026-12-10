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
          className="mb-16 sm:mb-20 max-w-4xl"
        >
          <div className="text-sm font-medium tracking-widest uppercase text-[#C83E4D] mb-5">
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

        {/* Portrait + About Me Grid */}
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
                className="text-4xl md:text-5xl text-foreground"
                style={{ fontWeight: 500, letterSpacing: '0.01em' }}
              >
                Chiara Hamilton
              </h3>
              <p className="mt-2 text-xs sm:text-sm font-medium tracking-[0.2em] uppercase text-[#8B1538]">
                Color Theory Specialist
              </p>
            </div>

            <div
              className="space-y-5 text-lg md:text-xl text-foreground/85"
              style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif', lineHeight: 1.8 }}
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

            <blockquote className="mt-7 pl-5 border-l-2 border-[#C83E4D]">
              <p
                className="text-xl md:text-2xl italic text-foreground/95 leading-relaxed"
                style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif' }}
              >
                &ldquo;I&rsquo;m honored to come into your life, even if only for an hour, to help
                you <span className="font-semibold">see the light you hold</span>!&rdquo;
              </p>
            </blockquote>

            <div className="mt-8 pt-6 border-t border-foreground/15">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium tracking-[0.12em] uppercase text-foreground/75">
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#C83E4D]" />
                  Founder, Wakerobin Beauty
                </span>
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#B45309]" />
                  12-Season Color System
                </span>
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#006D77]" />
                  Virtual 1-on-1 Analysis
                </span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* 3 Derived Highlights */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8 }}
          className="grid md:grid-cols-3 gap-8 pt-12 border-t border-foreground/10"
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
