import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Sparkles } from 'lucide-react';
import {
  SEASON_FAMILIES,
  getColorTypesByFamily,
  type SeasonFamily,
} from '@/data/colorTypes';

interface ColorTypesPageProps {
  navigate: (to: string) => void;
}

export function ColorTypesPage({ navigate }: ColorTypesPageProps) {
  const [selectedFamily, setSelectedFamily] = useState<SeasonFamily | 'All'>('All');

  const visibleFamilies =
    selectedFamily === 'All'
      ? SEASON_FAMILIES
      : SEASON_FAMILIES.filter((f) => f.family === selectedFamily);

  return (
    <div className="min-h-screen bg-[#FFFBF5] pt-28 sm:pt-36 pb-24 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Editorial Page Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="text-center max-w-3xl mx-auto mb-14"
        >
          <div className="text-sm font-medium tracking-[0.2em] uppercase text-[#C83E4D] mb-4">
            12-Season Color Analysis
          </div>
          <h1
            className="text-5xl sm:text-6xl md:text-7xl text-foreground mb-6 leading-tight"
            style={{ fontWeight: 500 }}
          >
            The{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C83E4D] via-[#B8286B] to-[#B45309]">
              Twelve Color Types
            </span>
          </h1>
          <p
            className="text-xl sm:text-2xl italic text-foreground/80 leading-relaxed"
            style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif' }}
          >
            Every person's natural coloring falls along three dimensions — temperature, depth, and
            clarity — creating twelve harmonious seasonal palettes. Select any type to preview its
            condensed Color Profile.
          </p>
        </motion.div>

        {/* Season Filter Bar — editorial underline tabs, generous mobile tap targets */}
        <div
          role="tablist"
          aria-label="Filter color types by season"
          className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-8 gap-y-1 border-b border-foreground/12 pb-1 mb-16"
        >
          {(['All', 'Spring', 'Summer', 'Autumn', 'Winter'] as const).map((tab) => {
            const isSelected = selectedFamily === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedFamily(tab)}
                className={`relative inline-flex items-center min-h-[44px] px-2.5 text-xs sm:text-sm font-medium tracking-[0.16em] sm:tracking-[0.18em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8B1538] ${
                  isSelected ? 'text-[#8B1538]' : 'text-foreground/65 hover:text-foreground'
                }`}
              >
                {tab === 'All' ? 'All 12 Types' : tab}
                {isSelected && (
                  <motion.span
                    layoutId="seasonFilterUnderline"
                    aria-hidden="true"
                    className="absolute left-2.5 right-2.5 bottom-1 h-[2px] bg-[#8B1538]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Grouped Seasonal Sections */}
        <div className="space-y-20">
          {visibleFamilies.map((season, seasonIdx) => {
            const types = getColorTypesByFamily(season.family);
            const displayIndex = SEASON_FAMILIES.findIndex((f) => f.family === season.family) + 1;

            return (
              <motion.section
                key={season.family}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: seasonIdx * 0.04 }}
                aria-labelledby={`season-${season.family.toLowerCase()}`}
              >
                {/* Season Header */}
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8 pb-5 border-b border-foreground/10">
                  <div>
                    <div
                      className="text-xs font-medium tracking-[0.2em] uppercase mb-2"
                      style={{ color: season.accent }}
                    >
                      0{displayIndex} · {season.subtitle}
                    </div>
                    <h2
                      id={`season-${season.family.toLowerCase()}`}
                      className="text-4xl sm:text-5xl text-foreground"
                      style={{ fontWeight: 500 }}
                    >
                      {season.family}
                    </h2>
                  </div>
                  <p className="text-foreground/75 text-sm sm:text-base max-w-xl leading-relaxed">
                    {season.summary}
                  </p>
                </div>

                {/* 3 Sub-Types Grid */}
                <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
                  {types.map((type) => (
                    <a
                      key={type.slug}
                      href={`/types/${type.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/types/${type.slug}`);
                      }}
                      className="group flex flex-col rounded-2xl overflow-hidden bg-white border border-foreground/10 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8B1538]"
                    >
                      {/* 5-Color Preview Strip */}
                      <div className="grid grid-cols-5 h-16 w-full" aria-hidden="true">
                        {type.previewHexes.map((hex) => (
                          <div key={hex} style={{ backgroundColor: hex }} />
                        ))}
                      </div>

                      <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] font-medium tracking-[0.16em] uppercase text-foreground/65 mb-2.5">
                            <span>
                              {type.primaryTrait} · {type.secondaryTrait}
                            </span>
                            <span style={{ color: season.accent }}>{type.family}</span>
                          </div>

                          <h3
                            className="text-3xl text-foreground mb-1.5 group-hover:text-[#8B1538] transition-colors"
                            style={{ fontWeight: 600 }}
                          >
                            {type.name}
                          </h3>

                          <p
                            className="text-base italic text-foreground/75 mb-4"
                            style={{ fontFamily: 'Cormorant Garamond, serif' }}
                          >
                            {type.tagline}
                          </p>

                          <p className="text-sm text-foreground/80 leading-relaxed mb-6">
                            {type.summary}
                          </p>
                        </div>

                        <div>
                          {/* Mini Celebrity Preview Row */}
                          <div className="flex items-center justify-between pt-4 border-t border-foreground/10">
                            <div className="flex items-center gap-2.5">
                              <div className="flex -space-x-2">
                                {type.celebrities.map((celeb) => (
                                  <img
                                    key={celeb.name}
                                    src={celeb.image}
                                    alt={celeb.name}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-8 h-8 rounded-full object-cover object-top ring-2 ring-white"
                                  />
                                ))}
                              </div>
                              <span className="text-xs text-foreground/70">3 examples</span>
                            </div>

                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-[#8B1538] group-hover:translate-x-0.5 transition-transform">
                              View Type
                              <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </motion.section>
            );
          })}
        </div>

        {/* Bottom Consultation Callout */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7 }}
          className="mt-24 rounded-3xl bg-gradient-to-br from-[#2E1A1F] to-[#170B10] p-8 sm:p-12 text-center text-[#FFFBF5]"
        >
          <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.2em] uppercase text-[#FFB84D] mb-4">
            <Sparkles aria-hidden="true" className="w-4 h-4" />
            Discover Yours with Confidence
          </div>
          <h2 className="text-3xl sm:text-5xl mb-4" style={{ fontWeight: 500 }}>
            Not sure which of the twelve is yours?
          </h2>
          <p className="text-[#FFFBF5]/80 max-w-2xl mx-auto mb-8 leading-relaxed">
            Book a 1-hour virtual Personal Color Analysis ($100) with Chiara for personalized color
            demos, wardrobe, jewelry, and makeup guidance, plus your own Personal Color Profile.
          </p>
          <a
            href="/#book"
            onClick={(e) => {
              e.preventDefault();
              navigate('/#book');
            }}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-sm font-semibold tracking-wider uppercase shadow-xl transition-all focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFB84D]"
          >
            Book Your Color Analysis — $100
            <ArrowRight aria-hidden="true" className="w-4 h-4" />
          </a>
        </motion.div>
      </div>
    </div>
  );
}
