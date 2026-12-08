import { motion } from 'motion/react';
import { useState } from 'react';

const colorStories = [
  {
    name: 'Coral',
    hex: '#FF6B6B',
    meaning: 'Vitality & Warmth',
    description: 'The color of confidence blooming',
    lightSwatch: true,
  },
  {
    name: 'Amber',
    hex: '#FFB84D',
    meaning: 'Radiance & Joy',
    description: 'Golden hour captured in pigment',
    lightSwatch: true,
  },
  {
    name: 'Rose',
    hex: '#FF69B4',
    meaning: 'Grace & Power',
    description: 'Softness that commands attention',
    lightSwatch: true,
  },
  {
    name: 'Teal',
    hex: '#006D77',
    meaning: 'Depth & Wisdom',
    description: 'The quiet strength of ocean depths',
    lightSwatch: false,
  },
  {
    name: 'Burgundy',
    hex: '#8B1538',
    meaning: 'Luxury & Mystery',
    description: 'Velvet nights and secret gardens',
    lightSwatch: false,
  },
];

export function ColorPalette() {
  const [activeColor, setActiveColor] = useState<string | null>(null);

  return (
    <section id="colors" className="relative py-32 px-4 overflow-hidden bg-[#FFFBF5]">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 1 }}
          className="text-center mb-20"
        >
          <div className="text-sm font-medium tracking-widest uppercase text-[#C83E4D] mb-6">
            My Palette
          </div>
          <h2
            className="text-5xl md:text-7xl mb-6 text-foreground"
            style={{ fontWeight: 500 }}
          >
            Colors That{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C83E4D] via-[#B8286B] to-[#006D77]">
              Speak
            </span>
          </h2>
          <p className="text-xl text-foreground/80 max-w-2xl mx-auto italic" style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif' }}>
            These aren't just hues—they're the emotional vocabulary I use to help you tell your story
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          {colorStories.map((color, index) => {
            const isRevealed = activeColor === color.name;
            const isLastOddMobile = index === colorStories.length - 1;

            return (
              <motion.button
                key={color.name}
                type="button"
                aria-pressed={isRevealed}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                onMouseEnter={() => setActiveColor(color.name)}
                onMouseLeave={() => setActiveColor(null)}
                onFocus={() => setActiveColor(color.name)}
                onBlur={() => setActiveColor(null)}
                onClick={() => setActiveColor(isRevealed ? null : color.name)}
                className={`group text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8B1538] rounded-3xl ${
                  isLastOddMobile ? 'col-span-2 max-w-[calc(50%-0.75rem)] mx-auto w-full md:col-span-1 md:max-w-none' : ''
                }`}
              >
                <motion.div
                  className="relative aspect-square rounded-3xl mb-4 overflow-hidden shadow-md"
                  style={{ backgroundColor: color.hex }}
                  whileHover={{ scale: 1.08, rotate: 4 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <motion.div
                    className={`absolute inset-0 flex flex-col items-center justify-center p-4 sm:p-5 text-center ${
                      color.lightSwatch
                        ? 'text-[#2E1A1F]'
                        : 'text-[#FFFBF5]'
                    }`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isRevealed ? 1 : 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className="text-sm font-semibold mb-1.5 leading-snug">
                      {color.meaning}
                    </div>
                    <div className="text-xs font-medium italic leading-relaxed">
                      {color.description}
                    </div>
                  </motion.div>
                </motion.div>

                <div className="text-center">
                  <div className="text-lg mb-1 text-foreground" style={{ fontWeight: 600 }}>
                    {color.name}
                  </div>
                  <div className="text-sm text-foreground/75 font-mono">
                    {color.hex}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="mt-20 text-center"
        >
          <p className="text-2xl text-foreground/80 italic max-w-3xl mx-auto" style={{ fontWeight: 300 }}>
            "Every person has a color story waiting to be written. Let me help you find yours."
          </p>
        </motion.div>
      </div>
    </section>
  );
}
