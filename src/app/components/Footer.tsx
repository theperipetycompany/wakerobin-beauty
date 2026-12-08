import { motion } from 'motion/react';
import { WakerobinLogo } from '@/app/components/WakerobinLogo';

const footerLinks = [
  { label: 'Enter', href: '#home', hoverColor: 'hover:text-[#FF6B6B]' },
  { label: 'Philosophy', href: '#philosophy', hoverColor: 'hover:text-[#FFB84D]' },
  { label: 'About', href: '#about', hoverColor: 'hover:text-[#FF8FB3]' },
  { label: 'Offerings', href: '#offerings', hoverColor: 'hover:text-[#2EC4B6]' },
  { label: 'Connect', href: '#connect', hoverColor: 'hover:text-[#FFB84D]' },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative py-24 px-4 overflow-hidden bg-gradient-to-b from-[#2E1A1F] to-[#12090D]">
      {/* Subtle ambient glow */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <div
          className="absolute -top-24 left-1/4 w-[28rem] h-[28rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255, 107, 107, 0.14) 0%, rgba(255, 107, 107, 0) 70%)',
          }}
        />
        <div
          className="absolute -bottom-24 right-1/4 w-[28rem] h-[28rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255, 184, 77, 0.14) 0%, rgba(255, 184, 77, 0) 70%)',
          }}
        />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <a
            href="#home"
            aria-label="Wakerobin Beauty — Back to top"
            className="inline-block w-52 sm:w-64 mb-6 text-[#FFFBF5] hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#FFB84D] rounded-lg"
          >
            <WakerobinLogo aria-hidden="true" className="w-full h-auto" />
          </a>

          <p
            className="text-[#FFFBF5]/85 text-xl sm:text-2xl italic max-w-xl mx-auto leading-relaxed"
            style={{ fontWeight: 300, fontFamily: 'Cormorant Garamond, serif' }}
          >
            Where color meets soul, and beauty becomes personal
          </p>
        </motion.div>

        <div
          aria-hidden="true"
          className="h-px w-24 mx-auto mb-10 bg-gradient-to-r from-transparent via-[#FFB84D]/50 to-transparent"
        />

        <motion.nav
          aria-label="Footer navigation"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.25, duration: 0.8 }}
          className="flex flex-wrap justify-center items-center gap-x-7 gap-y-3 mb-14 text-[#FFFBF5]/80 text-xs font-medium tracking-[0.2em] uppercase"
        >
          {footerLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className={`py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFB84D] ${link.hoverColor}`}
            >
              {link.label}
            </a>
          ))}
        </motion.nav>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="pt-8 border-t border-white/12 flex flex-col sm:flex-row items-center justify-between gap-4 text-[#FFFBF5]/75 text-xs tracking-wider"
        >
          <p>© {currentYear} Wakerobin Beauty · Chiara Hamilton</p>
          <a
            href="mailto:hello@wakerobinbeauty.com"
            className="underline decoration-white/30 underline-offset-4 hover:text-[#FFB84D] hover:decoration-[#FFB84D] transition-colors"
          >
            hello@wakerobinbeauty.com
          </a>
          <p className="text-[#FFFBF5]/65">Virtual Consultations Worldwide</p>
        </motion.div>
      </div>
    </footer>
  );
}
