import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  FileText,
  Gem,
  Lock,
  Palette,
  Scissors,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import {
  COLOR_TYPES,
  SEASON_FAMILIES,
  getColorTypeBySlug,
  getColorTypesByFamily,
  type ColorTypeData,
} from '@/data/colorTypes';
import { buildColorTypeFaqs } from '@/data/seo';

interface ColorTypeSheetProps {
  slug: string;
  navigate: (to: string) => void;
}

const personalizedUnlocks = [
  {
    icon: Sparkles,
    title: 'Your Personal Color DNA',
    detail: 'Exact undertones sampled from your skin, hair, eyes, and lip flush — plus your personal contrast level.',
  },
  {
    icon: Palette,
    title: 'Your Power 5 & Full 24+ Palette',
    detail: 'Your top 5 showstopper shades and 3 anchor neutrals selected during your color demos, plus shades to avoid.',
  },
  {
    icon: Gem,
    title: 'Makeup & Jewelry Color Guide',
    detail: 'Your flattering lip, blush, and eye undertone families — with curated Clean / Non-Toxic or classic makeup shade picks — plus ideal jewelry metals and stones.',
  },
  {
    icon: Scissors,
    title: 'Color Pairing & Closet Notes',
    detail: 'Color-combination formulas for your contrast level, hair undertone notes, and ways to bridge pieces you already own.',
  },
  {
    icon: Smartphone,
    title: 'Phone Pocket Swatch Card',
    detail: 'A 9:16 mobile palette card saved to your camera roll for effortless in-store and online matching.',
  },
  {
    icon: FileText,
    title: 'Printable Personal Color Profile',
    detail: 'Prepared exclusively under your name with your exact wheel placement, sister-season borrows, and Chiara’s notes.',
  },
];

function DimensionMeter({
  label,
  leftLabel,
  rightLabel,
  value,
  valueLabel,
}: {
  label: string;
  leftLabel: string;
  rightLabel: string;
  value: number;
  valueLabel: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-xs font-medium tracking-[0.16em] uppercase text-foreground/70">
          {label}
        </span>
        <span className="text-sm font-medium text-foreground">{valueLabel}</span>
      </div>
      <div className="relative h-2 rounded-full bg-foreground/10 overflow-visible">
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#8B1538] ring-4 ring-[#FFFBF5] shadow-sm"
          style={{ left: `${value}%` }}
        />
      </div>
      <div className="flex justify-between mt-1.5 text-[11px] text-foreground/60">
        <span>{leftLabel}</span>
        <span>{rightLabel}</span>
      </div>
    </div>
  );
}

export function ColorTypeSheet({ slug, navigate }: ColorTypeSheetProps) {
  const type: ColorTypeData = getColorTypeBySlug(slug) ?? COLOR_TYPES[0];
  const sister = getColorTypeBySlug(type.sisterSeason.slug);
  const typeFaqs = buildColorTypeFaqs(type, sister);
  const currentIdx = COLOR_TYPES.findIndex((t) => t.slug === type.slug);
  const prevType = COLOR_TYPES[(currentIdx - 1 + COLOR_TYPES.length) % COLOR_TYPES.length];
  const nextType = COLOR_TYPES[(currentIdx + 1) % COLOR_TYPES.length];

  // Condensed 12-swatch snapshot (4 core neutrals + 8 signature hues)
  const previewNeutrals = [
    ...type.palette.lightNeutrals.slice(0, 2),
    ...type.palette.darkNeutrals.slice(0, 2),
  ];
  const previewSignatures = type.palette.signatureColors.slice(0, 8);

  return (
    <div className="min-h-screen bg-[#FFFBF5] pt-24 sm:pt-32 pb-24 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Top Breadcrumb & Compact 12-Type Switcher */}
        <div className="mb-10 pb-6 border-b border-foreground/10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-foreground/65">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
                className="hover:text-[#8B1538] transition-colors"
              >
                Home
              </a>
              <span aria-hidden="true" className="text-foreground/30">/</span>
              <a
                href="/types"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/types');
                }}
                className="hover:text-[#8B1538] transition-colors"
              >
                The 12 Color Types
              </a>
              <span aria-hidden="true" className="text-foreground/30">/</span>
              <span aria-current="page" className="font-semibold text-[#8B1538]">
                {type.name}
              </span>
            </nav>

            <span className="text-xs tracking-[0.16em] uppercase text-foreground/60">
              Season Preview · {currentIdx + 1} of 12
            </span>
          </div>

          {/* 12-Type Quick Tabs grouped cleanly by Season */}
          <nav
            aria-label="Switch between the 12 color types"
            className="grid grid-cols-2 lg:grid-cols-4 gap-3"
          >
            {SEASON_FAMILIES.map((fam) => {
              const famTypes = getColorTypesByFamily(fam.family);
              return (
                <div
                  key={fam.family}
                  className="rounded-xl border border-foreground/10 bg-white/65 px-3 py-2.5"
                >
                  <div
                    className="text-[10px] font-semibold tracking-[0.2em] uppercase mb-1.5"
                    style={{ color: fam.accent }}
                  >
                    {fam.family}
                  </div>
                  <div className="flex flex-wrap gap-x-1.5 gap-y-1">
                    {famTypes.map((item) => {
                      const active = item.slug === type.slug;
                      return (
                        <a
                          key={item.slug}
                          href={`/types/${item.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/types/${item.slug}`);
                          }}
                          aria-current={active ? 'page' : undefined}
                          className={`inline-flex items-center min-h-[38px] sm:min-h-[30px] px-2 -mx-0.5 rounded-md text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B1538] ${
                            active
                              ? 'bg-[#8B1538]/10 text-[#8B1538] font-semibold'
                              : 'text-foreground/75 hover:text-foreground hover:bg-foreground/5'
                          }`}
                        >
                          {item.name.replace(` ${fam.family}`, '')}
                        </a>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Main Condensed Sheet */}
        <motion.div
          key={type.slug}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          {/* Header */}
          <div className="mb-10">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium tracking-[0.2em] uppercase text-[#C83E4D] mb-4">
              <span>{type.family} Family</span>
              <span aria-hidden="true" className="text-foreground/30">·</span>
              <span>Primary: {type.primaryTrait}</span>
              <span aria-hidden="true" className="text-foreground/30">·</span>
              <span>Secondary: {type.secondaryTrait}</span>
            </div>

            <h1
              className="text-5xl sm:text-7xl text-foreground mb-4 leading-none"
              style={{ fontWeight: 500 }}
            >
              {type.name}
            </h1>

            <p
              className="text-2xl sm:text-3xl italic text-foreground/80"
              style={{ fontWeight: 400, fontFamily: 'Cormorant Garamond, serif' }}
            >
              {type.tagline}
            </p>
          </div>

          {/* 5-Swatch Signature Ribbon */}
          <div
            className="grid grid-cols-5 h-4 sm:h-5 rounded-full overflow-hidden mb-14 shadow-xs"
            aria-hidden="true"
          >
            {type.previewHexes.map((hex) => (
              <div key={hex} style={{ backgroundColor: hex }} />
            ))}
          </div>

          {/* Description + 3-Dimension Color Profile */}
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start mb-16">
            <div className="lg:col-span-7 space-y-5">
              <h2 className="text-3xl text-foreground" style={{ fontWeight: 500 }}>
                About {type.name}
              </h2>
              <div
                className="space-y-5 text-lg sm:text-xl text-foreground/85 leading-relaxed"
                style={{ fontFamily: 'Cormorant Garamond, serif', lineHeight: 1.8 }}
              >
                {type.description.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-foreground/10 bg-white/85 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-foreground/10">
                <span className="text-xs font-semibold tracking-[0.18em] uppercase text-foreground/75">
                  Color Dimensions
                </span>
                <span className="text-xs text-foreground/65">12-Season Scale</span>
              </div>

              <DimensionMeter
                label="Temperature (Hue)"
                leftLabel="Cool"
                rightLabel="Warm"
                value={type.dimensions.temperature}
                valueLabel={type.dimensions.temperatureLabel}
              />
              <DimensionMeter
                label="Depth (Value)"
                leftLabel="Dark"
                rightLabel="Light"
                value={type.dimensions.value}
                valueLabel={type.dimensions.valueLabel}
              />
              <DimensionMeter
                label="Clarity (Chroma)"
                leftLabel="Muted"
                rightLabel="Bright"
                value={type.dimensions.chroma}
                valueLabel={type.dimensions.chromaLabel}
              />

              <div className="pt-4 border-t border-foreground/10 flex items-center justify-between text-xs">
                <span className="uppercase tracking-wider text-foreground/65">Sister Season</span>
                <a
                  href={`/types/${type.sisterSeason.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/types/${type.sisterSeason.slug}`);
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#8B1538] hover:underline underline-offset-4"
                >
                  {type.sisterSeason.name}
                  <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* 3 Visual References */}
          <section aria-labelledby="references-heading" className="mb-18">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-8">
              <div>
                <div className="text-xs font-medium tracking-[0.2em] uppercase text-[#C83E4D] mb-2">
                  Visual References
                </div>
                <h2 id="references-heading" className="text-4xl text-foreground" style={{ fontWeight: 500 }}>
                  {type.name} Examples
                </h2>
              </div>
              <p className="text-xs text-foreground/65 max-w-sm sm:text-right">
                Illustrative examples of {type.name}'s natural contrast and color harmony.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-6 lg:gap-8">
              {type.celebrities.map((celeb) => (
                <figure
                  key={celeb.name}
                  className="rounded-2xl overflow-hidden bg-white border border-foreground/10 shadow-sm flex flex-col"
                >
                  <div className="aspect-[4/5] w-full overflow-hidden bg-foreground/5">
                    <img
                      src={celeb.image}
                      alt={`${celeb.name} — ${type.name} color palette example (${type.primaryTrait.toLowerCase()}, ${type.secondaryTrait.toLowerCase()} natural harmony)`}
                      loading="lazy"
                      decoding="async"
                      width={480}
                      height={600}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <figcaption className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-2xl text-foreground display-text font-semibold mb-1.5">
                        {celeb.name}
                      </div>
                      <p className="text-sm text-foreground/80 leading-relaxed">{celeb.note}</p>
                    </div>
                    {celeb.credit && (
                      <div className="mt-4 pt-3 border-t border-foreground/8 text-[11px] text-foreground/70">
                        Photo: {celeb.credit}
                      </div>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>

          {/* Condensed 12-Swatch Palette Snapshot */}
          <section aria-labelledby="palette-heading" className="mb-18">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-8 pb-5 border-b border-foreground/10">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.2em] uppercase text-[#C83E4D] mb-2">
                  <Palette aria-hidden="true" className="w-4 h-4" />
                  Condensed Palette Preview
                </div>
                <h2 id="palette-heading" className="text-4xl text-foreground" style={{ fontWeight: 500 }}>
                  Signature {type.name} Hues
                </h2>
              </div>
              <p className="text-xs text-foreground/65">
                A 12-color snapshot — your Personal Color Profile unlocks the full 24+ palette &amp;
                custom Power 5.
              </p>
            </div>

            <div className="space-y-8">
              {/* 4 Key Neutrals */}
              <div>
                <div className="text-xs font-semibold tracking-[0.18em] uppercase text-foreground/65 mb-3">
                  Key Neutrals
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  {previewNeutrals.map((swatch) => (
                    <div
                      key={swatch.hex}
                      className="rounded-xl overflow-hidden bg-white border border-foreground/10"
                    >
                      <div className="h-16 sm:h-20 w-full" style={{ backgroundColor: swatch.hex }} />
                      <div className="px-3 py-2.5 text-xs font-semibold text-foreground truncate">
                        {swatch.name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 8 Signature Colors */}
              <div>
                <div className="text-xs font-semibold tracking-[0.18em] uppercase text-foreground/65 mb-3">
                  Signature Colors
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  {previewSignatures.map((swatch) => (
                    <div
                      key={swatch.hex}
                      className="rounded-xl overflow-hidden bg-white border border-foreground/10"
                    >
                      <div className="h-16 sm:h-20 w-full" style={{ backgroundColor: swatch.hex }} />
                      <div className="px-3 py-2.5 text-xs font-semibold text-foreground truncate">
                        {swatch.name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Season-Specific & Sister-Season FAQ */}
          <section aria-labelledby="type-faq-heading" className="mb-16">
            <div className="mb-6">
              <div className="text-xs font-medium tracking-[0.2em] uppercase text-[#C83E4D] mb-2">
                Quick Guide &amp; Sister-Season Comparison
              </div>
              <h2
                id="type-faq-heading"
                className="text-3xl sm:text-4xl text-foreground"
                style={{ fontWeight: 500 }}
              >
                Common Questions About {type.name}
              </h2>
            </div>

            <div className="space-y-3">
              {typeFaqs.map((faq, idx) => (
                <details
                  key={faq.question}
                  open={idx === 1}
                  className="group rounded-2xl bg-white border border-foreground/10 shadow-xs open:border-[#8B1538]/25"
                >
                  <summary className="list-none cursor-pointer flex items-center justify-between gap-4 px-6 py-4.5 text-left select-none [&::-webkit-details-marker]:hidden">
                    <h3
                      className="text-lg sm:text-xl text-foreground group-hover:text-[#8B1538] transition-colors"
                      style={{ fontWeight: 500 }}
                    >
                      {faq.question}
                    </h3>
                    <ChevronDown
                      aria-hidden="true"
                      className="w-4 h-4 shrink-0 text-[#8B1538] transition-transform duration-200 group-open:rotate-180"
                    />
                  </summary>
                  <div className="px-6 pb-5 pt-0 text-sm text-foreground/80 leading-relaxed border-t border-foreground/8">
                    <p className="pt-3.5">{faq.answer}</p>
                  </div>
                </details>
              ))}
            </div>
          </section>

          {/* What's Unlocked in Your Personalized Sheet */}
          <section
            aria-labelledby="unlock-heading"
            className="rounded-3xl bg-gradient-to-br from-[#2E1A1F] to-[#170B10] p-8 sm:p-12 text-[#FFFBF5] mb-12"
          >
            <div className="max-w-3xl mb-10">
              <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.2em] uppercase text-[#FFB84D] mb-3">
                <Lock aria-hidden="true" className="w-3.5 h-3.5" />
                Included With Your 1-Hour Color Analysis ($100)
              </div>
              <h2 id="unlock-heading" className="text-3xl sm:text-5xl mb-4" style={{ fontWeight: 500 }}>
                Go Beyond a Generic Season Chart
              </h2>
              <p className="text-[#FFFBF5]/80 leading-relaxed">
                This page is a condensed overview of {type.name}. Almost no one fits a generic
                chart 100% — during your 1-hour session, Chiara maps your exact nuances and builds
                a bespoke Color Profile + pocket swatch card just for you.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
              {personalizedUnlocks.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/12 bg-white/[0.04] p-5"
                  >
                    <Icon aria-hidden="true" className="w-4 h-4 text-[#FFB84D] mb-3" />
                    <div className="text-lg display-text font-semibold text-[#FFFBF5] mb-1.5">
                      {item.title}
                    </div>
                    <p className="text-xs text-[#FFFBF5]/75 leading-relaxed">{item.detail}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <a
                href="/sample-sheet"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/sample-sheet');
                }}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl border border-white/30 hover:border-[#FFB84D] hover:text-[#FFB84D] text-[#FFFBF5] text-sm font-medium tracking-wider uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFB84D]"
              >
                <FileText aria-hidden="true" className="w-4 h-4" />
                View a Sample Color Profile
              </a>

              <a
                href="/#book"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/#book');
                }}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-sm font-semibold tracking-wider uppercase shadow-xl transition-all focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFB84D]"
              >
                Book Your Color Analysis — $100
                <ArrowRight aria-hidden="true" className="w-4 h-4" />
              </a>
            </div>
          </section>

          {/* Previous / Next Season Navigation */}
          <div className="flex items-center justify-between pt-8 border-t border-foreground/12 text-sm">
            <a
              href={`/types/${prevType.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/types/${prevType.slug}`);
              }}
              className="group inline-flex items-center gap-2.5 text-foreground/80 hover:text-[#8B1538] transition-colors"
            >
              <ArrowLeft
                aria-hidden="true"
                className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform"
              />
              <span>
                <span className="block text-[10px] uppercase tracking-widest text-foreground/55">
                  Previous
                </span>
                <span className="display-text text-xl font-medium">{prevType.name}</span>
              </span>
            </a>

            <a
              href={`/types/${nextType.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/types/${nextType.slug}`);
              }}
              className="group inline-flex items-center gap-2.5 text-right text-foreground/80 hover:text-[#8B1538] transition-colors"
            >
              <span>
                <span className="block text-[10px] uppercase tracking-widest text-foreground/55">
                  Next
                </span>
                <span className="display-text text-xl font-medium">{nextType.name}</span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
              />
            </a>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
