import { motion } from 'motion/react';
import { WakerobinLogo } from '@/app/components/WakerobinLogo';

const footerLinks = [
  { label: 'Home', href: '/#home', hoverColor: 'hover:text-[#FF6B6B]' },
  { label: 'About Me', href: '/#about', hoverColor: 'hover:text-[#FFB84D]' },
  { label: 'The Types', href: '/types', hoverColor: 'hover:text-[#2EC4B6]' },
  { label: 'Sample Profile', href: '/sample-sheet', hoverColor: 'hover:text-[#F4A261]' },
  { label: 'Book Now', href: '/#book', hoverColor: 'hover:text-[#FF8FB3]' },
];

interface FooterProps {
  navigate: (to: string) => void;
}

export function Footer({ navigate }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative py-24 px-4 overflow-hidden bg-gradient-to-b from-[#2E1A1F] to-[#12090D] print:hidden">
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
          className="text-center mb-10"
        >
          <a
            href="/#home"
            onClick={(e) => {
              e.preventDefault();
              navigate('/#home');
            }}
            aria-label="Wakerobin Beauty — Back to home"
            className="inline-block w-52 sm:w-64 text-[#FFFBF5] hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#FFB84D] rounded-lg"
          >
            <WakerobinLogo aria-hidden="true" className="w-full h-auto" />
          </a>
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
          className="flex flex-wrap justify-center items-center gap-x-8 gap-y-3 mb-14 text-[#FFFBF5]/80 text-xs font-medium tracking-[0.2em] uppercase"
        >
          {footerLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                navigate(link.href);
              }}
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
          <p className="text-[#FFFBF5]/65">Virtual Color Analysis Worldwide</p>
        </motion.div>
      </div>
    </footer>
  );
}
