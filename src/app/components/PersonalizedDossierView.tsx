import { useState } from 'react';
import { Ban, Gem, Heart, Leaf, Scissors, Shirt, Sparkles } from 'lucide-react';
import { COLOR_TYPES, getColorTypeBySlug } from '@/data/colorTypes';
import {
  MAKEUP_TRACKS,
  ensureFoundationInMakeupProducts,
  type MakeupBrandTier,
} from '@/data/makeupProducts';
import {
  resolveUndertoneCast,
  type PersonalizedSheetData,
} from '@/data/sheetDefaults';
import { WakerobinLogo } from '@/app/components/WakerobinLogo';

function getReadableTextOnHex(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#2E1A1F';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return lum > 0.36 ? '#2E1A1F' : '#FFFBF5';
}

export function PersonalizedDossier({
  data,
  coverPhotoUrl,
}: {
  data: PersonalizedSheetData;
  coverPhotoUrl?: string | null;
}) {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const season = getColorTypeBySlug(data.seasonSlug) ?? COLOR_TYPES[0];

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((prev) => (prev === hex ? null : prev));
    }, 1500);
  };

  const displayName = data.clientName.trim() || 'Client Name';
  const ribbonColors = (
    data.powerFive.length > 0 ? data.powerFive.map((c) => c.hex) : season.previewHexes
  ).slice(0, 5);
  const makeupTier: MakeupBrandTier =
    data.makeupBrandTier ?? (data.makeupProducts?.length ? 'clean' : 'none');
  const makeupProducts = ensureFoundationInMakeupProducts(
    season.slug,
    makeupTier,
    data.makeupProducts,
  );
  const hasMakeupProducts = makeupTier !== 'none' && makeupProducts.length > 0;
  const undertoneCast = resolveUndertoneCast(data);

  return (
    <article className="dossier-printable rounded-2xl sm:rounded-3xl overflow-hidden print:overflow-visible bg-[#FFFBF5] border border-foreground/12 shadow-2xl print:shadow-none print:border-0 print:rounded-none print:bg-white">
      {/* Cover Header — Option 1: Separated Masthead + Centered Client Hero (Mobile-Centered, Desktop Side-by-Side) */}
      <header className="relative bg-gradient-to-br from-[#2E1A1F] to-[#170B10] text-[#FFFBF5] px-5 py-7 sm:px-14 sm:py-11 print:px-8 print:py-6 print:rounded-2xl print:overflow-hidden print-avoid-break">
        {/* Masthead Bar (Side-by-side on mobile, desktop, and print) */}
        <div className="flex flex-row items-end justify-between gap-3 sm:gap-4 pb-4 mb-6 sm:pb-6 sm:mb-7 print:pb-4 print:mb-5 border-b border-[#FFFBF5]/14">
          <div className="w-32 sm:w-52 print:w-40 text-[#FFFBF5] shrink-0">
            <WakerobinLogo aria-hidden="true" className="w-full h-auto" />
          </div>
          <div className="text-right text-[10px] sm:text-xs print:text-[10px] tracking-[0.16em] sm:tracking-[0.2em] uppercase text-[#FFFBF5]/70 space-y-0.5 sm:space-y-1 pb-0.5">
            <div>Personal Color Profile</div>
            <div className="text-[#FFB84D]">{data.sessionDate || 'Personal Color Analysis'}</div>
          </div>
        </div>

        {/* Client Hero Row (Centered portrait-first editorial cover on mobile; horizontal balanced split on sm+ and print) */}
        <div className="flex flex-col-reverse sm:flex-row print:flex-row items-center sm:items-center print:items-center sm:justify-between print:justify-between gap-5 sm:gap-10 print:gap-6 text-center sm:text-left print:text-left">
          <div className="flex-1 min-w-0 max-w-2xl">
            <div className="text-[11px] sm:text-xs print:text-[10px] font-medium tracking-[0.22em] uppercase text-[#FFFBF5]/65 mb-1.5 sm:mb-2 print:mb-1.5">
              Prepared Exclusively For
            </div>
            <h1
              className="text-4xl sm:text-6xl print:text-[42px] text-[#FFFBF5] mb-2 sm:mb-3 print:mb-1.5 leading-[1.05] sm:leading-none break-words"
              style={{ fontWeight: 500 }}
            >
              {displayName}
            </h1>
            <p
              className="text-xl sm:text-3xl print:text-xl italic text-[#F2A3B8] leading-snug"
              style={{ fontFamily: 'Cormorant Garamond, serif' }}
            >
              {data.subPlacement || season.name}
            </p>
          </div>

          {coverPhotoUrl && (
            <div className="shrink-0">
              <div className="relative w-28 h-36 sm:w-40 sm:h-48 print:w-[116px] print:h-[140px] rounded-2xl print:rounded-xl overflow-hidden bg-[#1D1116] shadow-2xl print:shadow-none ring-2 ring-[#FFFBF5]/25">
                <img
                  src={coverPhotoUrl}
                  alt={`${displayName} portrait`}
                  className="w-full h-full object-cover object-top"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl print:rounded-xl ring-1 ring-inset ring-white/15"
                />
              </div>
            </div>
          )}
        </div>

        {/* Signature Client Palette Bar */}
        <div className="grid grid-cols-5 h-2.5 sm:h-3 print:h-2.5 rounded-full overflow-hidden mt-6 sm:mt-8 print:mt-5">
          {ribbonColors.map((hex, i) => (
            <div key={`${hex}-${i}`} style={{ backgroundColor: hex }} />
          ))}
        </div>
      </header>

      {/* Season Archetype Band — directly beneath Cover Header */}
      <section className="bg-[#F6EFE6] border-b border-foreground/10 px-5 py-6 sm:px-14 sm:py-8 print:mt-3.5 print:rounded-2xl print:border print:border-foreground/10 print:px-7 print:py-4 print-avoid-break">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 mb-2.5 print:mb-1.5">
          <div className="inline-flex items-center gap-2 text-[11px] print:text-[10px] font-semibold tracking-[0.2em] uppercase text-[#8B1538]">
            <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-[#C83E4D]" />
            {season.name} Archetype
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {season.archetype.traits.map((trait) => (
              <span
                key={trait}
                className="px-2.5 py-0.5 rounded-full bg-white/85 border border-foreground/10 text-[11px] print:text-[10px] font-medium text-foreground/80"
              >
                {trait}
              </span>
            ))}
          </div>
        </div>

        <h2
          className="text-2xl sm:text-3xl print:text-2xl italic text-foreground mb-2 print:mb-1 leading-snug"
          style={{ fontFamily: 'Cormorant Garamond, serif', fontWeight: 600 }}
        >
          {season.archetype.title}
        </h2>
        <p className="text-sm sm:text-[15px] print:text-xs text-foreground/80 leading-relaxed max-w-3xl">
          {season.archetype.description}
        </p>
      </section>

      {/* Quick-Jump Section Bar (Thumb-friendly navigation for clients shopping on mobile; hidden in print) */}
      <nav
        aria-label="Jump to Color Profile section"
        className="bg-[#FFFBF5] border-b border-foreground/10 px-4 sm:px-14 py-2.5 overflow-x-auto no-scrollbar print:hidden"
      >
        <div className="flex items-center sm:justify-start gap-1.5 min-w-max">
          {[
            { id: 'dossier-dna', label: 'Color DNA' },
            { id: 'dossier-power5', label: 'Power 5' },
            { id: 'dossier-palette', label: '24 Palette' },
            { id: 'dossier-makeup', label: 'Makeup' },
            { id: 'dossier-styling', label: 'Styling' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                document.getElementById(item.id)?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                })
              }
              className="px-3 py-1.5 rounded-full bg-white border border-foreground/12 text-[11px] font-medium text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] active:bg-[#FFF5F0] transition-colors whitespace-nowrap"
            >
              {item.label}
            </button>
          ))}
        </div>
      </nav>

      <div className="px-5 py-8 sm:px-14 sm:py-12 space-y-10 sm:space-y-12 print:px-0 print:py-5 print:space-y-6">
        {/* SECTION 1: Personal Color DNA + Exact Wheel Placement (Page 1) */}
        <section id="dossier-dna" className="scroll-mt-6 print-avoid-break">
          <div className="text-xs print:text-[10px] font-medium tracking-[0.2em] uppercase text-[#C83E4D] mb-2 print:mb-1">
            01 · Your Personal Color DNA
          </div>
          <h2
            className="text-2xl sm:text-4xl print:text-2xl text-foreground mb-5 sm:mb-6 print:mb-3.5"
            style={{ fontWeight: 500 }}
          >
            Sampled From Your Natural Coloring
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-5 print:grid-cols-5 gap-2.5 sm:gap-3.5 print:gap-2.5 mb-6 sm:mb-7 print:mb-4">
            {data.colorDna.map((dna, i) => (
              <div
                key={`${dna.feature}-${i}`}
                className={`rounded-xl overflow-hidden bg-white border border-foreground/10 ${
                  i === data.colorDna.length - 1 && data.colorDna.length % 2 === 1
                    ? 'col-span-2 sm:col-span-1 print:col-span-1'
                    : ''
                }`}
              >
                <div className="h-14 sm:h-16 print:h-10 w-full" style={{ backgroundColor: dna.hex }} />
                <div className="p-3 print:p-2">
                  <div className="text-[10px] print:text-[9px] uppercase tracking-wider text-foreground/60">
                    {dna.feature}
                  </div>
                  <div className="text-xs print:text-[11px] font-semibold text-foreground mt-0.5 leading-snug">
                    {dna.label}
                  </div>
                  <div className="text-[10px] print:text-[9px] font-mono text-foreground/55 mt-0.5 uppercase">
                    {dna.hex}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 print:grid-cols-2 gap-5 print:gap-3.5">
            <div className="rounded-2xl print:rounded-xl border border-foreground/10 bg-white p-5 sm:p-6 print:p-4">
              <div className="text-[11px] print:text-[10px] font-semibold uppercase tracking-[0.18em] text-[#4F6D9A] mb-2 print:mb-1.5">
                Your Exact Wheel Placement
              </div>
              <p className="text-sm print:text-xs text-foreground/85 leading-relaxed mb-4 print:mb-2.5">
                {data.wheelNote}
              </p>
              {data.borrowFromSister.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-3 print:pt-2 border-t border-foreground/8">
                  <span className="text-[11px] print:text-[10px] uppercase tracking-wider text-foreground/60">
                    Safe Sister Borrows:
                  </span>
                  {data.borrowFromSister.map((b, i) => (
                    <span
                      key={`${b.hex}-${i}`}
                      className="inline-flex items-center gap-1.5 text-xs print:text-[11px] text-foreground/85"
                    >
                      <span
                        className="w-3.5 h-3.5 print:w-3 print:h-3 rounded-full border border-black/10"
                        style={{ backgroundColor: b.hex }}
                      />
                      {b.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl print:rounded-xl border border-foreground/10 bg-white p-5 sm:p-6 print:p-4 flex flex-col justify-between">
              <div>
                <div className="text-[11px] print:text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8B1538] mb-2 print:mb-1.5">
                  Personal Contrast: {data.contrastLevel}
                </div>
                <p className="text-sm print:text-xs text-foreground/85 leading-relaxed">
                  {data.contrastNote}
                </p>
              </div>

              <div className="mt-4 pt-3.5 print:mt-2.5 print:pt-2 border-t border-foreground/8 space-y-2 print:space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 print:gap-1.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFFBF5] border border-foreground/10 text-[11px] print:text-[10px] text-foreground/85">
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0"
                      style={{ backgroundColor: undertoneCast.undertoneDotHex }}
                    />
                    <span className="text-foreground/60">Undertone:</span>{' '}
                    <strong className="font-semibold text-foreground">
                      {undertoneCast.undertoneLabel}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFFBF5] border border-foreground/10 text-[11px] print:text-[10px] text-foreground/85">
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0"
                      style={{ backgroundColor: undertoneCast.castDotHex }}
                    />
                    <span className="text-foreground/60">Surface Cast:</span>{' '}
                    <strong className="font-semibold text-foreground">
                      {undertoneCast.castLabel}
                    </strong>
                  </span>
                </div>
                <p className="text-sm print:text-xs text-foreground/85 leading-relaxed">
                  {undertoneCast.statement}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Your Power 5 + 3 Anchor Neutrals (Page 2 Spread) */}
        <section
          id="dossier-power5"
          className="scroll-mt-6 pt-8 sm:pt-10 border-t border-foreground/10 print:pt-1 print:border-t-0 print-page-break print-avoid-break"
        >
          <div className="text-xs print:text-[10px] font-medium tracking-[0.2em] uppercase text-[#C83E4D] mb-2 print:mb-1">
            02 · Chosen During Your Color Demos
          </div>
          <h2
            className="text-2xl sm:text-4xl print:text-2xl text-foreground mb-2 print:mb-3.5"
            style={{ fontWeight: 500 }}
          >
            Your Power 5 &amp; Anchor Neutrals
          </h2>
          <p className="text-sm text-foreground/75 mb-5 sm:mb-6 print:hidden">
            If you only remember eight shades while shopping, start here. Tap any swatch to copy its
            hex code.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-5 print:grid-cols-5 gap-2.5 sm:gap-3.5 print:gap-2.5 mb-5 sm:mb-6 print:mb-4">
            {data.powerFive.map((color, i) => {
              const textColor = getReadableTextOnHex(color.hex);
              const isCopied = copiedHex === color.hex;
              const isOddLast = i === data.powerFive.length - 1 && data.powerFive.length % 2 === 1;
              return (
                <button
                  key={`${color.hex}-${i}`}
                  type="button"
                  onClick={() => handleCopyHex(color.hex)}
                  className={`group text-left rounded-2xl print:rounded-xl overflow-hidden bg-white border border-foreground/10 shadow-xs print:shadow-none hover:shadow-md transition-all ${
                    isOddLast ? 'col-span-2 sm:col-span-1 print:col-span-1' : ''
                  }`}
                >
                  <div
                    className={`p-3 print:p-2.5 flex flex-col justify-between ${
                      isOddLast && !color.why.trim()
                        ? 'h-20 sm:h-32 print:h-24'
                        : color.why.trim()
                          ? 'h-20 sm:h-24 print:h-20'
                          : 'h-24 sm:h-32 print:h-24'
                    }`}
                    style={{ backgroundColor: color.hex, color: textColor }}
                  >
                    <span className="text-[10px] print:text-[9px] font-mono uppercase tracking-wider opacity-85">
                      {isCopied ? 'Copied!' : color.hex}
                    </span>
                    <span className="text-sm print:text-xs font-semibold leading-tight">
                      {color.name}
                    </span>
                  </div>
                  {color.why.trim() && (
                    <div className="p-3 print:p-2 text-xs print:text-[10px] text-foreground/80 leading-relaxed">
                      {color.why}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid sm:grid-cols-3 print:grid-cols-3 gap-3 sm:gap-4 print:gap-3">
            {data.anchorNeutrals.map((neutral, i) => (
              <button
                key={`${neutral.hex}-${i}`}
                type="button"
                onClick={() => handleCopyHex(neutral.hex)}
                className="flex items-center gap-3.5 print:gap-2.5 p-4 print:p-3 rounded-xl bg-white border border-foreground/10 text-left hover:border-[#8B1538]/40 transition-colors"
              >
                <div
                  className="w-12 h-12 print:w-10 print:h-10 rounded-lg shrink-0 border border-black/10"
                  style={{ backgroundColor: neutral.hex }}
                />
                <div className="min-w-0">
                  <div className="text-sm print:text-xs font-semibold text-foreground truncate">
                    {neutral.name}
                  </div>
                  <div className="text-xs print:text-[11px] text-foreground/75 truncate">
                    {neutral.role}
                  </div>
                  <div className="text-[11px] print:text-[10px] font-mono text-foreground/55 mt-0.5 uppercase">
                    {copiedHex === neutral.hex ? 'Copied!' : neutral.hex}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* SECTION 3: Full 24-Color Seasonal Palette + Shades to Avoid (Page 2 Spread) */}
        <section
          id="dossier-palette"
          className="scroll-mt-6 pt-8 sm:pt-10 border-t border-foreground/10 print:pt-5 print-avoid-break"
        >
          <div className="text-xs print:text-[10px] font-medium tracking-[0.2em] uppercase text-[#C83E4D] mb-2 print:mb-1">
            03 · Complete {season.name} Reference Swatches
          </div>
          <h2
            className="text-2xl sm:text-4xl print:text-2xl text-foreground mb-5 sm:mb-6 print:mb-3.5"
            style={{ fontWeight: 500 }}
          >
            Your Full 24-Color Palette &amp; Shades to Avoid
          </h2>

          <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 print:grid-cols-8 gap-2 sm:gap-2.5 print:gap-1.5 mb-5 sm:mb-6 print:mb-4">
            {[
              ...season.palette.lightNeutrals,
              ...season.palette.darkNeutrals,
              ...season.palette.signatureColors,
              ...season.palette.accents,
            ].map((s) => (
              <button
                key={`${s.name}-${s.hex}`}
                type="button"
                onClick={() => handleCopyHex(s.hex)}
                title={`${s.name} (${s.hex})`}
                className="group text-left rounded-lg overflow-hidden bg-white border border-foreground/10 hover:shadow-sm transition-all"
              >
                <div className="h-11 sm:h-12 print:h-9 w-full" style={{ backgroundColor: s.hex }} />
                <div className="px-2 py-1.5 print:px-1.5 print:py-1">
                  <div className="text-[10px] print:text-[9px] font-medium text-foreground truncate">
                    {s.name}
                  </div>
                  <div className="text-[9px] print:text-[8px] font-mono text-foreground/60">
                    {copiedHex === s.hex ? 'Copied' : s.hex}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="rounded-2xl print:rounded-xl border border-foreground/12 bg-white/75 p-4 sm:p-5 print:p-4 flex flex-col md:flex-row print:flex-row md:items-center print:items-center gap-4 sm:gap-5 print:gap-4">
            <div className="grid grid-cols-4 sm:flex sm:flex-wrap items-start gap-2.5 sm:gap-3 print:flex print:gap-2 shrink-0">
              {season.palette.avoid.map((av) => (
                <div
                  key={av.hex}
                  className="sm:w-[68px] print:w-[56px] text-center flex flex-col items-center"
                >
                  <div
                    className="w-11 h-11 print:w-9 print:h-9 rounded-lg flex items-center justify-center border border-black/10"
                    style={{ backgroundColor: av.hex }}
                  >
                    <Ban
                      aria-hidden="true"
                      className="w-4 h-4 print:w-3.5 print:h-3.5 opacity-70"
                      style={{ color: getReadableTextOnHex(av.hex) }}
                    />
                  </div>
                  <div className="text-[10px] print:text-[9px] text-foreground/75 mt-1.5 print:mt-1 leading-tight">
                    {av.name}
                  </div>
                </div>
              ))}
            </div>
            <div className="text-sm print:text-xs text-foreground/80 leading-relaxed">
              <strong className="text-foreground">Shades to Keep Away From Your Face:</strong>{' '}
              {season.avoidSummary}
            </div>
          </div>
        </section>

        {/* SECTION 4: Makeup Color Families & Optional Curated Product Picks (Page 3 Spread) */}
        <section
          id="dossier-makeup"
          className="scroll-mt-6 pt-8 sm:pt-10 border-t border-foreground/10 space-y-6 print:pt-1 print:border-t-0 print:space-y-3 print-page-break"
        >
          <div className="print-avoid-break">
            <div className="text-xs print:text-[10px] font-medium tracking-[0.2em] uppercase text-[#C83E4D] mb-2 print:mb-0.5">
              04 · Makeup Color Direction
            </div>
            <h2
              className="text-2xl sm:text-4xl print:text-xl text-foreground mb-5 sm:mb-6 print:mb-2.5"
              style={{ fontWeight: 500 }}
            >
              Your Best Makeup Color Families
            </h2>

            <div className="grid md:grid-cols-2 print:grid-cols-2 gap-3.5 sm:gap-4 print:gap-2.5">
              {data.makeupColors.map((m, i) => (
                <div
                  key={`${m.category}-${i}`}
                  className="rounded-2xl print:rounded-xl bg-white border border-foreground/10 p-4 sm:p-5 print:p-2.5 flex gap-3.5 sm:gap-4 print:gap-2.5"
                >
                  <div
                    className="w-10 h-10 sm:w-12 sm:h-12 print:w-9 print:h-9 rounded-full shrink-0 border border-black/10 shadow-inner mt-0.5"
                    style={{ backgroundColor: m.hex }}
                  />
                  <div>
                    <div className="text-[11px] print:text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#8B1538]">
                      {m.category}
                    </div>
                    <div className="text-sm print:text-[11px] font-semibold text-foreground mt-1 print:mt-0.5 leading-snug">
                      {m.tone}
                    </div>
                    <p className="text-xs print:text-[10px] text-foreground/75 mt-1.5 print:mt-0.5 leading-relaxed print:leading-snug">
                      {m.tip}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {hasMakeupProducts && (() => {
            const isClean = makeupTier === 'clean';
            const trackMeta = MAKEUP_TRACKS[makeupTier];

            return (
              <div className="rounded-2xl print:rounded-xl bg-white border border-foreground/12 p-5 sm:p-7 print:p-4 print-avoid-break">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-5 print:mb-2.5">
                  <div>
                    <div
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.16em] mb-2 print:mb-1 ${
                        isClean
                          ? 'bg-[#006D77]/10 text-[#006D77] border border-[#006D77]/20'
                          : 'bg-[#8B1538]/10 text-[#8B1538] border border-[#8B1538]/20'
                      }`}
                    >
                      {isClean ? (
                        <Leaf aria-hidden="true" className="w-3 h-3" />
                      ) : (
                        <Sparkles aria-hidden="true" className="w-3 h-3" />
                      )}
                      {trackMeta.badge}
                    </div>
                    <h3
                      className="text-2xl print:text-lg text-foreground"
                      style={{ fontWeight: 600 }}
                    >
                      Curated Product Recommendations
                    </h3>
                    <p className="text-xs print:text-[10.5px] text-foreground/70 mt-1 print:mt-0.5">
                      {trackMeta.profileSubtitle(season.name)}
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 print:grid-cols-2 gap-3.5 print:gap-2">
                  {makeupProducts.map((rec, i) => {
                    const isMultiSwatch = Boolean(rec.paletteSwatches?.length);
                    const isFoundation = rec.category.toLowerCase().includes('foundation');
                    const swatchCaption =
                      rec.swatchLabel ?? (isFoundation ? 'Light · Med · Deep' : 'Lid · Crease · Depth');
                    const badgePrefix =
                      rec.shadeLabel ?? (isFoundation ? 'Undertone' : isMultiSwatch ? 'Palette' : 'Shade');
                    const anyPanCopied =
                      rec.paletteSwatches?.some((h) => copiedHex === h) || copiedHex === rec.hex;

                    return (
                      <div
                        key={`${rec.category}-${rec.brand}-${i}`}
                        className={`rounded-xl bg-[#FFFBF5] border border-foreground/10 p-3.5 sm:p-4 print:p-2.5 flex gap-3 sm:gap-3.5 print:gap-2.5 items-start ${
                          isMultiSwatch
                            ? 'flex-col sm:flex-row print:flex-row md:col-span-2 print:col-span-2 sm:items-center print:items-center'
                            : 'flex-row'
                        }`}
                      >
                        {isMultiSwatch && rec.paletteSwatches ? (
                          <div className="shrink-0">
                            <div
                              className={`inline-flex items-center gap-1.5 p-2 print:p-1.5 rounded-xl border ${
                                isFoundation
                                  ? 'bg-[#F5ECE2] border-foreground/12 shadow-2xs'
                                  : 'bg-[#2E1A1F] border-black/15 shadow-sm'
                              }`}
                              aria-label={`${rec.brand} ${rec.product} ${isFoundation ? 'undertone depth swatches' : 'tri-color eyeshadow compact swatches'}`}
                            >
                              {rec.paletteSwatches.map((panHex, panIdx) => (
                                <button
                                  key={`${panHex}-${panIdx}`}
                                  type="button"
                                  onClick={() => handleCopyHex(panHex)}
                                  title={
                                    isFoundation
                                      ? `Copy ${['Light', 'Medium', 'Deep'][panIdx] ?? 'tone'} undertone hex (${panHex})`
                                      : `Copy pan ${panIdx + 1} hex (${panHex})`
                                  }
                                  className={`w-9 h-9 print:w-7 print:h-7 shadow-inner cursor-pointer hover:scale-105 transition-transform ${
                                    isFoundation
                                      ? 'rounded-full border border-black/10'
                                      : 'rounded-lg border border-white/25'
                                  }`}
                                  style={{ backgroundColor: panHex }}
                                />
                              ))}
                            </div>
                            <div className="text-[9px] uppercase tracking-[0.14em] text-foreground/55 text-center mt-1.5 print:mt-0.5">
                              {swatchCaption}
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleCopyHex(rec.hex)}
                            title={`Copy shade hex (${rec.hex})`}
                            className="w-11 h-11 print:w-8 print:h-8 rounded-full shrink-0 border border-black/10 shadow-inner mt-0.5 cursor-pointer hover:scale-105 transition-transform"
                            style={{ backgroundColor: rec.hex }}
                          />
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] print:text-[9px] font-semibold uppercase tracking-[0.16em] text-foreground/60">
                              {rec.category}
                            </span>
                            {anyPanCopied && (
                              <span className="text-[10px] font-mono text-[#006D77] print:hidden">
                                Copied {copiedHex}
                              </span>
                            )}
                          </div>
                          <div className="text-sm print:text-[11px] text-foreground mt-0.5 leading-snug">
                            <strong className="font-semibold">{rec.brand}</strong>{' '}
                            <span className="text-foreground/80">· {rec.product}</span>
                          </div>
                          <div className="mt-1.5 print:mt-0.5">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] print:text-[9.5px] font-semibold leading-snug ${
                                isClean
                                  ? 'bg-[#006D77]/10 text-[#006D77]'
                                  : 'bg-[#8B1538]/10 text-[#8B1538]'
                              }`}
                            >
                              {badgePrefix}: {rec.shade}
                            </span>
                          </div>
                          {rec.note && (
                            <p className="text-xs print:text-[10px] text-foreground/75 mt-2 print:mt-1 leading-relaxed print:leading-snug">
                              {rec.note}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="text-[11px] print:text-[9.5px] text-foreground/55 mt-4 print:mt-2 pt-3 print:pt-1.5 border-t border-foreground/8">
                  Shades and foundation undertones are matched to your {season.name} coloring and
                  contrast level. Always swatch foundation along your jawline in natural daylight
                  and review ingredient labels for skin sensitivities.
                </p>
              </div>
            );
          })()}
        </section>

        {/* SECTION 5: Color Pairing Formulas, Hair Undertone, Jewelry & Closet Notes (Page 4 Spread) */}
        <section
          id="dossier-styling"
          className={`scroll-mt-6 pt-8 sm:pt-10 border-t border-foreground/10 space-y-6 sm:space-y-8 print:space-y-4 ${
            hasMakeupProducts ? 'print:pt-1 print:border-t-0 print-page-break' : 'print:pt-5'
          }`}
        >
          <div className="print-avoid-break">
            <div className="text-xs print:text-[10px] font-medium tracking-[0.2em] uppercase text-[#C83E4D] mb-2 print:mb-1">
              05 · Clothing, Jewelry &amp; Undertone Guide
            </div>
            <h2
              className="text-2xl sm:text-4xl print:text-2xl text-foreground mb-5 sm:mb-6 print:mb-3"
              style={{ fontWeight: 500 }}
            >
              Color-Pairing Formulas for Your Contrast
            </h2>

            <div className="grid md:grid-cols-3 print:grid-cols-3 gap-4 print:gap-3">
              {data.colorFormulas.map((o, i) => (
                <div
                  key={`${o.label}-${i}`}
                  className="rounded-2xl print:rounded-xl bg-white border border-foreground/10 p-5 print:p-3.5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs print:text-[10px] font-semibold uppercase tracking-wider text-foreground/70 mb-2 print:mb-1.5">
                      <Shirt aria-hidden="true" className="w-4 h-4 print:w-3.5 print:h-3.5 text-[#4F6D9A]" />
                      {o.label}
                    </div>
                    <p className="text-sm print:text-xs text-foreground/85 leading-relaxed mb-4 print:mb-2.5">
                      {o.formula}
                    </p>
                  </div>
                  <div className="flex gap-1.5 pt-3 print:pt-2 border-t border-foreground/8">
                    {o.swatches.map((hex, idx) => (
                      <span
                        key={`${hex}-${idx}`}
                        className="h-5 print:h-4 flex-1 rounded-md border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 print:grid-cols-2 gap-4 print:gap-3 print-avoid-break">
            <div className="rounded-2xl print:rounded-xl bg-white border border-foreground/10 p-5 sm:p-6 print:p-4">
              <div className="flex items-center gap-2 text-xs print:text-[10px] font-semibold uppercase tracking-wider text-[#8B1538] mb-2.5 print:mb-1.5">
                <Scissors aria-hidden="true" className="w-4 h-4 print:w-3.5 print:h-3.5" />
                Hair Undertone Direction
              </div>
              <p className="text-sm print:text-xs text-foreground/85 leading-relaxed">
                {data.hairUndertone}
              </p>
            </div>

            <div className="rounded-2xl print:rounded-xl bg-white border border-foreground/10 p-5 sm:p-6 print:p-4">
              <div className="flex items-center gap-2 text-xs print:text-[10px] font-semibold uppercase tracking-wider text-[#4F6D9A] mb-2.5 print:mb-1.5">
                <Gem aria-hidden="true" className="w-4 h-4 print:w-3.5 print:h-3.5" />
                Jewelry Metals &amp; Stone Tones
              </div>
              <p className="text-sm print:text-xs text-foreground/85 leading-relaxed mb-2 print:mb-1.5">
                <strong>Best Metals:</strong> {data.metals}
              </p>
              <p className="text-sm print:text-xs text-foreground/80 leading-relaxed">
                <strong>Stone Tones:</strong> {data.gemstones}
              </p>
            </div>
          </div>

          {data.closetNotes.length > 0 && (
            <div className="print-avoid-break">
              <h3
                className="text-2xl print:text-lg text-foreground mb-4 print:mb-2.5"
                style={{ fontWeight: 600 }}
              >
                Notes on Your Current Closet &amp; Color History
              </h3>
              <div className="space-y-3 print:space-y-2">
                {data.closetNotes.map((n, i) => (
                  <div
                    key={`${n.topic}-${i}`}
                    className="rounded-xl bg-white border border-foreground/8 border-l-4 border-l-[#4F6D9A] px-5 py-4 print:px-4 print:py-2.5 shadow-2xs print:shadow-none"
                  >
                    <div className="text-sm print:text-xs font-semibold text-foreground mb-1 print:mb-0.5">
                      {n.topic}
                    </div>
                    <p className="text-sm print:text-xs text-foreground/80 leading-relaxed">
                      {n.guidance}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Personal Closing Note */}
        {data.chiaraNote.trim() && (
          <section className="pt-10 border-t border-foreground/10 print:pt-4 print-avoid-break">
            <div className="rounded-2xl print:rounded-xl bg-[#F5ECE2] px-6 py-7 sm:px-9 sm:py-8 print:px-6 print:py-5">
              <div className="inline-flex items-center gap-2 text-xs print:text-[10px] font-medium tracking-[0.2em] uppercase text-[#8B1538] mb-3 print:mb-1.5">
                <Heart aria-hidden="true" className="w-3.5 h-3.5" />
                A Note From Chiara
              </div>
              <p
                className="text-xl sm:text-2xl print:text-lg italic text-foreground/90 leading-relaxed mb-4 print:mb-2"
                style={{ fontFamily: 'Cormorant Garamond, serif' }}
              >
                "{data.chiaraNote}"
              </p>
              <div className="text-xs print:text-[10px] font-semibold tracking-[0.18em] uppercase text-foreground/70">
                — Chiara Hamilton · Wakerobin Beauty
              </div>
            </div>
          </section>
        )}
      </div>
    </article>
  );
}

export function PhoneSwatchCardPreview({ data }: { data: PersonalizedSheetData }) {
  const season = getColorTypeBySlug(data.seasonSlug) ?? COLOR_TYPES[0];
  const displayName = data.clientName.trim() || 'Your Personal Palette';

  return (
    <div className="w-full max-w-[360px] sm:w-[375px] sm:max-w-none rounded-[2.4rem] sm:rounded-[2.6rem] bg-[#1A0E13] p-3 sm:p-3.5 shadow-2xl border-4 border-[#2E1A1F]">
      <div className="w-24 h-5 bg-[#1A0E13] rounded-full mx-auto -mb-2 relative z-10" />

      <div className="rounded-[2rem] overflow-hidden bg-[#FFFBF5] text-foreground">
        <div className="bg-[#2E1A1F] text-[#FFFBF5] px-5 pt-7 pb-5 text-center">
          <div className="text-[10px] tracking-[0.24em] uppercase text-[#FFFBF5]/65 mb-1">
            Wakerobin Beauty · Pocket Palette
          </div>
          <div className="display-text text-2xl font-medium truncate">{displayName}</div>
          <div
            className="text-xs italic text-[#F2A3B8] mt-0.5 truncate"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}
          >
            {data.subPlacement || season.name}
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <div className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#8B1538] mb-2">
              Power 5 Hero Colors
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {data.powerFive.slice(0, 5).map((c, i) => (
                <div key={`${c.hex}-${i}`}>
                  <div
                    className="h-14 rounded-lg shadow-xs border border-black/5"
                    style={{ backgroundColor: c.hex }}
                  />
                  <div className="text-[8.5px] sm:text-[9px] tracking-tight text-foreground/85 mt-1 leading-tight text-center truncate">
                    {c.shortName || c.name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold tracking-[0.2em] uppercase text-foreground/65 mb-2">
              3 Everyday Neutrals
            </div>
            <div className="grid grid-cols-3 gap-2">
              {data.anchorNeutrals.slice(0, 3).map((n, i) => (
                <div
                  key={`${n.hex}-${i}`}
                  className="rounded-lg overflow-hidden border border-foreground/10"
                >
                  <div className="h-8" style={{ backgroundColor: n.hex }} />
                  <div className="px-1.5 py-1 text-[9px] font-medium text-center bg-white truncate">
                    {n.name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold tracking-[0.2em] uppercase text-foreground/65 mb-2">
              Full {season.name} Palette
            </div>
            <div className="grid grid-cols-6 gap-1 rounded-xl overflow-hidden">
              {[
                ...season.palette.lightNeutrals.slice(0, 2),
                ...season.palette.darkNeutrals.slice(0, 2),
                ...season.palette.signatureColors,
                ...season.palette.accents.slice(0, 4),
              ].map((s) => (
                <div
                  key={`mob-${s.hex}`}
                  title={`${s.name} (${s.hex})`}
                  className="h-9 w-full"
                  style={{ backgroundColor: s.hex }}
                />
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#F5ECE2] p-3 text-[11px] space-y-1">
            <div className="flex justify-between gap-2">
              <span className="font-semibold text-foreground/75">Metals:</span>
              <span className="text-foreground text-right truncate">{data.pocketMetals}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="font-semibold text-foreground/75">Best Lip:</span>
              <span className="text-foreground text-right truncate">{data.pocketLips}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="font-semibold text-foreground/75">Skip:</span>
              <span className="text-foreground text-right truncate">{data.pocketSkip}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
