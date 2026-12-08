import { motion } from 'motion/react';
import chiaraPhoto from '@/assets/chiara-portrait.webp';

export function About() {
  return (
    <section
      id="about"
      className="relative min-h-screen flex items-center justify-center py-32 px-4 overflow-hidden"
      style={{ backgroundColor: '#FFFBF5' }}
    >
      {/* Decorative gradient orbs (radial-gradient avoids expensive blur repaints) */}
      <motion.div
        aria-hidden="true"
        className="absolute top-10 right-10 w-[30rem] h-[30rem] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(255, 107, 107, 0.18) 0%, rgba(255, 107, 107, 0) 70%)',
        }}
        animate={{
          scale: [1, 1.3, 1],
          x: [0, 50, 0],
          y: [0, -30, 0],
        }}
        transition={{ duration: 15, repeat: Infinity }}
      />
      <motion.div
        aria-hidden="true"
        className="absolute bottom-10 left-10 w-[30rem] h-[30rem] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(255, 184, 77, 0.2) 0%, rgba(255, 184, 77, 0) 70%)',
        }}
        animate={{
          scale: [1, 1.2, 1],
          x: [0, -50, 0],
          y: [0, 30, 0],
        }}
        transition={{ duration: 12, repeat: Infinity }}
      />

      <div className="relative z-10 max-w-7xl mx-auto w-full">
        <div className="grid md:grid-cols-2 gap-16 items-center">
          {/* Photo side */}
          <motion.div
            initial={{ opacity: 0, x: -100 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 1.2 }}
            className="relative"
          >
            <motion.div
              className="relative rounded-2xl overflow-hidden shadow-2xl"
              whileHover={{ scale: 1.02 }}
              transition={{ duration: 0.3 }}
            >
              {/* Decorative border gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-[#FF6B6B] via-[#FF69B4] to-[#FFB84D] opacity-20 blur-xl" />

              <div className="relative">
                <img
                  src={chiaraPhoto}
                  alt="Chiara Hamilton - Beauty Artist"
                  loading="lazy"
                  decoding="async"
                  width={1200}
                  height={1200}
                  className="w-full h-auto object-cover"
                  style={{
                    aspectRatio: '1/1',
                    objectPosition: 'center',
                  }}
                />
                {/* Subtle overlay gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent" />
              </div>
            </motion.div>

            {/* Decorative accent */}
            <motion.div
              aria-hidden="true"
              className="absolute -bottom-6 -right-6 w-40 h-40 rounded-full pointer-events-none"
              style={{
                background: 'radial-gradient(circle, rgba(255, 107, 107, 0.45) 0%, rgba(255, 184, 77, 0.25) 45%, transparent 70%)',
              }}
              animate={{
                scale: [1, 1.2, 1],
              }}
              transition={{ duration: 3, repeat: Infinity }}
            />
          </motion.div>

          {/* Text side */}
          <motion.div
            initial={{ opacity: 0, x: 100 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 1.2, delay: 0.2 }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 }}
              className="text-sm font-medium tracking-widest uppercase text-[#C83E4D] mb-6"
            >
              Meet Your Artist
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5 }}
              className="text-5xl md:text-7xl mb-8 text-foreground"
              style={{ fontWeight: 500, letterSpacing: '0.01em' }}
            >
              Chiara Hamilton
            </motion.h2>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.6 }}
              className="space-y-6 text-lg md:text-xl text-foreground/85"
              style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif', lineHeight: 1.8 }}
            >
              <p className="italic text-foreground/90">
                "Beauty is not about perfection—it's about authenticity. Every face tells a story, and my role is to enhance that narrative through color, technique, and artistry."
              </p>

              <p>
                With years of experience in virtual beauty consulting, I've helped clients across the globe discover their signature look. From personalized color analysis to bespoke makeup consultations, my approach combines technical expertise with an understanding of what makes each person uniquely beautiful.
              </p>

              <p>
                My journey in beauty artistry began with a fascination for how color transforms not just our appearance, but how we feel about ourselves. Today, I specialize in helping individuals unlock their most confident, radiant selves through customized beauty strategies that honor their individuality.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.8 }}
              className="mt-10 pt-8 border-t border-foreground/15"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm font-medium tracking-wider uppercase text-foreground/75">
                <span>Certified Color Analyst</span>
                <span aria-hidden="true" className="text-[#C83E4D]">•</span>
                <span>Virtual Beauty Expert</span>
                <span aria-hidden="true" className="text-[#B45309]">•</span>
                <span>Global Clientele</span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
