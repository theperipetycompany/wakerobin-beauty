import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative py-20 px-4 overflow-hidden bg-gradient-to-br from-[#2E1A1F] to-[#0A0508]">
      {/* Subtle glow effect */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-0 left-1/4 w-[28rem] h-[28rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255, 107, 107, 0.2) 0%, rgba(255, 107, 107, 0) 70%)',
          }}
        />
        <div
          className="absolute bottom-0 right-1/4 w-[28rem] h-[28rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255, 184, 77, 0.2) 0%, rgba(255, 184, 77, 0) 70%)',
          }}
        />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center gap-3 mb-6">
            <Sparkles aria-hidden="true" className="w-8 h-8 text-[#FF6B6B]" />
            <span className="text-white text-3xl" style={{ fontWeight: 700, letterSpacing: '0.1em' }}>
              WAKEROBIN
            </span>
          </div>
          <p className="text-white/75 text-lg italic max-w-2xl mx-auto" style={{ fontWeight: 300 }}>
            Where color meets soul, and beauty becomes personal
          </p>
        </motion.div>

        <motion.nav
          aria-label="Footer navigation"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="flex flex-wrap justify-center items-center gap-x-6 gap-y-3 mb-12 text-white/70 text-sm"
        >
          <a href="#home" className="py-1.5 hover:text-[#FF6B6B] transition-colors">
            Enter
          </a>
          <span aria-hidden="true" className="text-white/25 hidden sm:inline">•</span>
          <a href="#philosophy" className="py-1.5 hover:text-[#FFB84D] transition-colors">
            Philosophy
          </a>
          <span aria-hidden="true" className="text-white/25 hidden sm:inline">•</span>
          <a href="#about" className="py-1.5 hover:text-[#FF69B4] transition-colors">
            About
          </a>
          <span aria-hidden="true" className="text-white/25 hidden sm:inline">•</span>
          <a href="#offerings" className="py-1.5 hover:text-[#FF69B4] transition-colors">
            Offerings
          </a>
          <span aria-hidden="true" className="text-white/25 hidden sm:inline">•</span>
          <a href="#connect" className="py-1.5 hover:text-[#FFB84D] transition-colors">
            Connect
          </a>
        </motion.nav>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="pt-8 border-t border-white/10 text-center text-white/60 text-sm"
        >
          <p>© {currentYear} Wakerobin Beauty • Chiara Hamilton</p>
          <p className="mt-2 text-xs text-white/50">Crafted with intention & color</p>
        </motion.div>
      </div>
    </footer>
  );
}
