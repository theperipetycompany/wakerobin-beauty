import { ChevronDown, HelpCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { HOMEPAGE_FAQS } from '@/data/seo';

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="relative py-24 sm:py-28 px-4 border-y border-foreground/8"
      style={{ backgroundColor: '#F9F2E8' }}
    >
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.2em] uppercase text-[#C83E4D] mb-4">
            <HelpCircle aria-hidden="true" className="w-3.5 h-3.5" />
            Common Questions
          </div>
          <h2
            id="faq-heading"
            className="text-4xl sm:text-5xl text-foreground mb-4"
            style={{ fontWeight: 500 }}
          >
            Virtual Color Analysis FAQ
          </h2>
          <p
            className="text-lg sm:text-xl italic text-foreground/75 max-w-2xl mx-auto"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}
          >
            Everything you need to know about submitting photos, how online color analysis works,
            and what you take home.
          </p>
        </motion.div>

        <div className="space-y-3">
          {HOMEPAGE_FAQS.map((faq, idx) => (
            <details
              key={faq.question}
              open={idx === 0}
              className="group rounded-2xl bg-white/90 border border-foreground/10 shadow-xs transition-colors open:border-[#8B1538]/25"
            >
              <summary className="list-none cursor-pointer flex items-center justify-between gap-4 px-6 py-5 text-left select-none [&::-webkit-details-marker]:hidden">
                <h3
                  className="text-xl sm:text-2xl text-foreground group-hover:text-[#8B1538] transition-colors leading-snug"
                  style={{ fontWeight: 500 }}
                >
                  {faq.question}
                </h3>
                <ChevronDown
                  aria-hidden="true"
                  className="w-5 h-5 shrink-0 text-[#8B1538] transition-transform duration-200 group-open:rotate-180"
                />
              </summary>
              <div className="px-6 pb-6 pt-0 text-sm sm:text-[15px] text-foreground/80 leading-relaxed border-t border-foreground/8">
                <p className="pt-4">{faq.answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
