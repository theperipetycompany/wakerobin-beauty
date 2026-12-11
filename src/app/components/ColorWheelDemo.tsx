import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Layers,
  Maximize2,
  Minimize2,
  Palette,
  RotateCcw,
} from 'lucide-react';
import { getColorTypeBySlug, type ColorTypeData } from '@/data/colorTypes';

type WheelTab = 'theory' | 'undertone' | 'seasons';
type UndertoneId = 'cool' | 'neutral' | 'warm';
type OvertoneDepthId = 'fair' | 'light' | 'medium' | 'tan' | 'deep';
type SurfaceCastId = 'even' | 'redness' | 'tan-glow' | 'olive';

interface RybHue {
  index: number;
  name: string;
  short: string;
  hslHue: number;
  temp: 'Warm' | 'Cool';
  complementTip: string;
}

/**
 * Traditional 12-Hue Artist (RYB) Color Wheel — Red↔Green, Blue↔Orange, and
 * Yellow↔Violet sit directly opposite, split cleanly into Warm and Cool halves.
 */
const RYB_HUES: RybHue[] = [
  {
    index: 0,
    name: 'Red',
    short: 'Red',
    hslHue: 0,
    temp: 'Warm',
    complementTip: 'Red & Green sit opposite: green cancels redness when layered, yet makes red pop side by side.',
  },
  {
    index: 1,
    name: 'Red-Orange',
    short: 'R-O',
    hslHue: 18,
    temp: 'Warm',
    complementTip: 'Red-Orange & Blue-Green sit opposite: teal intensifies warm red-orange tones next to the face.',
  },
  {
    index: 2,
    name: 'Orange',
    short: 'Orange',
    hslHue: 33,
    temp: 'Warm',
    complementTip: 'Orange & Blue sit opposite: warm peach/orange cancels blue undereye shadows and makes blue eyes pop.',
  },
  {
    index: 3,
    name: 'Yellow-Orange',
    short: 'Y-O',
    hslHue: 44,
    temp: 'Warm',
    complementTip: 'Yellow-Orange & Blue-Violet sit opposite: warm gold brightens deep indigo/periwinkle eyes.',
  },
  {
    index: 4,
    name: 'Yellow',
    short: 'Yellow',
    hslHue: 54,
    temp: 'Warm',
    complementTip: 'Yellow & Violet sit opposite: lavender neutralizes sallow yellow cast; together they create crisp contrast.',
  },
  {
    index: 5,
    name: 'Yellow-Green',
    short: 'Y-G',
    hslHue: 84,
    temp: 'Warm',
    complementTip: 'Yellow-Green & Red-Violet sit opposite: berry and plum make hazel-green eyes come alive.',
  },
  {
    index: 6,
    name: 'Green',
    short: 'Green',
    hslHue: 136,
    temp: 'Cool',
    complementTip: 'Green & Red sit opposite: green concealer neutralizes skin redness, while wearing stark green near flushed cheeks can spotlight redness.',
  },
  {
    index: 7,
    name: 'Blue-Green',
    short: 'B-G',
    hslHue: 176,
    temp: 'Cool',
    complementTip: 'Blue-Green & Red-Orange sit opposite: teal and coral create vibrant high-energy contrast.',
  },
  {
    index: 8,
    name: 'Blue',
    short: 'Blue',
    hslHue: 214,
    temp: 'Cool',
    complementTip: 'Blue & Orange sit opposite: wearing crisp blue makes warm amber/copper tones glow beside it.',
  },
  {
    index: 9,
    name: 'Blue-Violet',
    short: 'B-V',
    hslHue: 248,
    temp: 'Cool',
    complementTip: 'Blue-Violet & Yellow-Orange sit opposite: cool periwinkle brings out golden flecks in warm eyes.',
  },
  {
    index: 10,
    name: 'Violet',
    short: 'Violet',
    hslHue: 278,
    temp: 'Cool',
    complementTip: 'Violet & Yellow sit opposite: soft violet tones counteract brassy yellow in hair or skin.',
  },
  {
    index: 11,
    name: 'Red-Violet',
    short: 'R-V',
    hslHue: 326,
    temp: 'Cool',
    complementTip: 'Red-Violet & Yellow-Green sit opposite: cool plum and raspberry make green and hazel irises sparkle.',
  },
];

const UNDERTONE_OPTIONS: Array<{
  id: UndertoneId;
  label: string;
  baseHex: string;
  tintHex: string;
  short: string;
  harmonyNote: string;
}> = [
  {
    id: 'cool',
    label: 'Cool',
    baseHex: '#D5B2C6',
    tintHex: '#B89FC0',
    short: 'Blue / Rosy Base',
    harmonyNote: 'Harmonizes with cool blue-based colors & silver (Summer / Winter).',
  },
  {
    id: 'neutral',
    label: 'Neutral',
    baseHex: '#DBC4B4',
    tintHex: '#D6BEAC',
    short: 'Balanced Base',
    harmonyNote: 'Sits near a season border — leans subtly warm-neutral or cool-neutral.',
  },
  {
    id: 'warm',
    label: 'Warm',
    baseHex: '#EAC58E',
    tintHex: '#E8B872',
    short: 'Golden / Peach Base',
    harmonyNote: 'Harmonizes with warm yellow-based colors & gold (Spring / Autumn).',
  },
];

const OVERTONE_DEPTHS: Array<{ id: OvertoneDepthId; label: string; hex: string }> = [
  { id: 'fair', label: 'Fair', hex: '#F3E1D7' },
  { id: 'light', label: 'Light', hex: '#E5C6B4' },
  { id: 'medium', label: 'Medium', hex: '#CE9F84' },
  { id: 'tan', label: 'Tan', hex: '#B17E60' },
  { id: 'deep', label: 'Deep', hex: '#6E4735' },
];

const SURFACE_CASTS: Array<{
  id: SurfaceCastId;
  label: string;
  overlayHex: string | null;
  weight: number;
  swatchHex: string;
  note: string;
}> = [
  {
    id: 'even',
    label: 'Even Surface',
    overlayHex: null,
    weight: 0,
    swatchHex: '#E5D5C8',
    note: 'Minimal surface cast — your underlying undertone reads fairly cleanly.',
  },
  {
    id: 'redness',
    label: 'Rosy Redness',
    overlayHex: '#DC7580',
    weight: 0.22,
    swatchHex: '#E39AA2',
    note: 'Surface pinkness/flushing sits on top of skin — it does NOT automatically mean a cool undertone.',
  },
  {
    id: 'tan-glow',
    label: 'Summer Tan',
    overlayHex: '#C98A49',
    weight: 0.24,
    swatchHex: '#C98A49',
    note: 'A golden surface tan temporarily deepens and warms the surface without changing your true undertone.',
  },
  {
    id: 'olive',
    label: 'Olive Cast',
    overlayHex: '#9FA374',
    weight: 0.2,
    swatchHex: '#A7AA7F',
    note: 'A muted greenish-golden surface cast can appear on either cool or warm undertones.',
  },
];

const UNDERTONE_EXAMPLES: Array<{
  id: string;
  label: string;
  undertone: UndertoneId;
  depth: OvertoneDepthId;
  cast: SurfaceCastId;
  insight: string;
}> = [
  {
    id: 'warm-redness',
    label: 'Warm + Surface Redness',
    undertone: 'warm',
    depth: 'light',
    cast: 'redness',
    insight:
      'Rosy cheeks or redness sit in the overtone. Because the undertone underneath is warm, cool pinks clash while warm peaches calm the redness.',
  },
  {
    id: 'cool-tan',
    label: 'Cool + Summer Tan',
    undertone: 'cool',
    depth: 'tan',
    cast: 'tan-glow',
    insight:
      'A golden tan warms the surface overtone in summer, yet the cool undertone beneath stays permanent — cool berries and silver still glow best.',
  },
  {
    id: 'deep-cool',
    label: 'Deep Skin + Cool Undertone',
    undertone: 'cool',
    depth: 'deep',
    cast: 'even',
    insight:
      'Skin depth (fair to deep) is overtone, not undertone. Rich deep complexions can carry pure cool, neutral, or warm undertones.',
  },
];

function blendHex(hexA: string, hexB: string, weightB: number): string {
  const parse = (h: string) => {
    const clean = h.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  const r = Math.round(r1 * (1 - w) + r2 * w);
  const g = Math.round(g1 * (1 - w) + g2 * w);
  const b = Math.round(b1 * (1 - w) + b2 * w);
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/** Canonical continuous 12-season chromatic flow wheel (clockwise starting at 12 o'clock). */
const TWELVE_SEASON_FLOW_SLUGS = [
  'light-spring',
  'true-spring',
  'bright-spring',
  'bright-winter',
  'true-winter',
  'dark-winter',
  'dark-autumn',
  'true-autumn',
  'soft-autumn',
  'soft-summer',
  'true-summer',
  'light-summer',
] as const;

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = Math.max(0, Math.min(100, s)) / 100;
  const lNorm = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return (
    '#' +
    [r + m, g + m, b + m]
      .map((v) => Math.round(v * 255).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function getReadableText(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#2E1A1F';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return lum > 0.36 ? '#2E1A1F' : '#FFFBF5';
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeAnnularWedge(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function describeValueLabel(value: number): string {
  if (value >= 70) return 'Light';
  if (value <= 34) return 'Dark';
  return 'Medium';
}

function describeChromaLabel(chroma: number): string {
  if (chroma <= 34) return 'Soft / Muted';
  if (chroma >= 72) return 'Bright / Clear';
  return 'Balanced';
}

interface ColorWheelDemoProps {
  clientName: string;
  /** Empty string when untyped — never pre-selects a season for the client */
  assignedSeasonSlug: string;
}

export function ColorWheelDemo({
  clientName,
  assignedSeasonSlug,
}: ColorWheelDemoProps) {
  const [wheelTab, setWheelTab] = useState<WheelTab>('theory');
  const [presentationMode, setPresentationMode] = useState(false);

  // Tab 1: Simple Color Wheel state
  const [selectedHueIdx, setSelectedHueIdx] = useState<number>(0);
  const [valueLevel, setValueLevel] = useState<number>(52);
  const [chromaLevel, setChromaLevel] = useState<number>(78);
  const [showTempSplit, setShowTempSplit] = useState<boolean>(true);
  const [showComplement, setShowComplement] = useState<boolean>(false);

  // Tab 2: Undertone vs. Overtone visualizer state
  const [undertoneId, setUndertoneId] = useState<UndertoneId>('warm');
  const [overtoneDepthId, setOvertoneDepthId] = useState<OvertoneDepthId>('light');
  const [surfaceCastId, setSurfaceCastId] = useState<SurfaceCastId>('redness');
  const [activeExampleId, setActiveExampleId] = useState<string | null>('warm-redness');

  // Tab 3: 12-Season Flow Wheel state (never pre-reveals client's type automatically)
  const [inspectSeasonSlug, setInspectSeasonSlug] = useState<string | null>(null);
  const [revealClientType, setRevealClientType] = useState<boolean>(false);

  useEffect(() => {
    if (!presentationMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresentationMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presentationMode]);

  useEffect(() => {
    if (!assignedSeasonSlug) {
      setRevealClientType(false);
    }
  }, [assignedSeasonSlug]);

  const activeHue = RYB_HUES[selectedHueIdx];
  const complementHueIdx = (selectedHueIdx + 6) % 12;
  const complementHue = RYB_HUES[complementHueIdx];
  const liveHex = useMemo(
    () => hslToHex(activeHue.hslHue, chromaLevel, valueLevel),
    [activeHue.hslHue, chromaLevel, valueLevel],
  );
  const complementHex = useMemo(
    () => hslToHex(complementHue.hslHue, chromaLevel, valueLevel),
    [complementHue.hslHue, chromaLevel, valueLevel],
  );

  // Undertone + Overtone computed blended appearance
  const activeUndertone =
    UNDERTONE_OPTIONS.find((u) => u.id === undertoneId) ?? UNDERTONE_OPTIONS[2];
  const activeDepth =
    OVERTONE_DEPTHS.find((d) => d.id === overtoneDepthId) ?? OVERTONE_DEPTHS[1];
  const activeCast =
    SURFACE_CASTS.find((c) => c.id === surfaceCastId) ?? SURFACE_CASTS[0];
  const activeExample =
    UNDERTONE_EXAMPLES.find((ex) => ex.id === activeExampleId) ?? null;

  const overtoneDisplayHex = useMemo(
    () =>
      activeCast.overlayHex
        ? blendHex(activeDepth.hex, activeCast.overlayHex, activeCast.weight)
        : activeDepth.hex,
    [activeDepth.hex, activeCast.overlayHex, activeCast.weight],
  );

  const combinedSkinHex = useMemo(() => {
    const withUndertone = blendHex(activeDepth.hex, activeUndertone.tintHex, 0.24);
    return activeCast.overlayHex
      ? blendHex(withUndertone, activeCast.overlayHex, activeCast.weight)
      : withUndertone;
  }, [activeDepth.hex, activeUndertone.tintHex, activeCast.overlayHex, activeCast.weight]);

  const flowSeasons: ColorTypeData[] = useMemo(
    () =>
      TWELVE_SEASON_FLOW_SLUGS.map((slug) => getColorTypeBySlug(slug)).filter(
        (t): t is ColorTypeData => Boolean(t),
      ),
    [],
  );

  const assignedSeason = assignedSeasonSlug ? getColorTypeBySlug(assignedSeasonSlug) ?? null : null;
  const displayedSeasonSlug =
    inspectSeasonSlug ?? (revealClientType && assignedSeason ? assignedSeason.slug : null);
  const displayedSeason = displayedSeasonSlug
    ? getColorTypeBySlug(displayedSeasonSlug) ?? null
    : null;

  const isDarkStage = presentationMode;
  const isDefaultWheel =
    selectedHueIdx === 0 && valueLevel === 52 && chromaLevel === 78 && !showComplement;

  const content = (
    <div className={presentationMode ? 'max-w-5xl w-full mx-auto space-y-5' : 'space-y-5'}>
      {/* Calm Single-Row Mode & Full-Screen Bar */}
      <div
        className={`rounded-2xl p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3 ${
          isDarkStage
            ? 'bg-white/[0.06] border border-white/12 text-[#FFFBF5]'
            : 'bg-white border border-foreground/10 text-foreground'
        }`}
      >
        <div
          role="tablist"
          aria-label="Color wheel mode"
          className={`inline-flex gap-1 p-1 rounded-xl border ${
            isDarkStage
              ? 'bg-black/30 border-white/10'
              : 'bg-[#F5EFE6] border-foreground/10'
          }`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={wheelTab === 'theory'}
            onClick={() => setWheelTab('theory')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
              wheelTab === 'theory'
                ? isDarkStage
                  ? 'bg-[#FFFBF5] text-[#2E1A1F]'
                  : 'bg-[#2E1A1F] text-[#FFFBF5]'
                : isDarkStage
                  ? 'text-white/75 hover:text-white'
                  : 'text-foreground/75 hover:text-foreground'
            }`}
          >
            <Palette aria-hidden="true" className="w-3.5 h-3.5" />
            Color Wheel
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={wheelTab === 'undertone'}
            onClick={() => setWheelTab('undertone')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
              wheelTab === 'undertone'
                ? isDarkStage
                  ? 'bg-[#FFFBF5] text-[#2E1A1F]'
                  : 'bg-[#2E1A1F] text-[#FFFBF5]'
                : isDarkStage
                  ? 'text-white/75 hover:text-white'
                  : 'text-foreground/75 hover:text-foreground'
            }`}
          >
            <Layers aria-hidden="true" className="w-3.5 h-3.5" />
            Undertone vs. Overtone
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={wheelTab === 'seasons'}
            onClick={() => setWheelTab('seasons')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
              wheelTab === 'seasons'
                ? isDarkStage
                  ? 'bg-[#FFFBF5] text-[#2E1A1F]'
                  : 'bg-[#2E1A1F] text-[#FFFBF5]'
                : isDarkStage
                  ? 'text-white/75 hover:text-white'
                  : 'text-foreground/75 hover:text-foreground'
            }`}
          >
            <Compass aria-hidden="true" className="w-3.5 h-3.5" />
            12-Season Wheel
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {wheelTab === 'seasons' && assignedSeason && (
            <button
              type="button"
              onClick={() => {
                const next = !revealClientType;
                setRevealClientType(next);
                if (next) setInspectSeasonSlug(assignedSeason.slug);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider border transition-colors ${
                revealClientType
                  ? 'border-[#FFB84D] bg-[#FFB84D]/18 text-[#B45309]'
                  : isDarkStage
                    ? 'border-white/20 bg-white/10 text-white hover:bg-white/15'
                    : 'border-[#8B1538]/30 bg-[#8B1538]/8 text-[#8B1538] hover:bg-[#8B1538]/15'
              }`}
            >
              {revealClientType ? (
                <EyeOff aria-hidden="true" className="w-3.5 h-3.5" />
              ) : (
                <Eye aria-hidden="true" className="w-3.5 h-3.5" />
              )}
              {revealClientType
                ? `Hide ${clientName.trim() ? `${clientName.split(/\s+/)[0]}'s` : "Client's"} Type`
                : `Reveal ${clientName.trim() ? `${clientName.split(/\s+/)[0]}'s` : "Client's"} Type`}
            </button>
          )}

          <button
            type="button"
            onClick={() => setPresentationMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors ${
              isDarkStage
                ? 'bg-[#C83E4D] hover:bg-[#B23341] text-white'
                : 'bg-[#2E1A1F] hover:bg-[#42252C] text-[#FFFBF5]'
            }`}
          >
            {presentationMode ? (
              <>
                <Minimize2 aria-hidden="true" className="w-3.5 h-3.5" />
                Exit Full-Screen
              </>
            ) : (
              <>
                <Maximize2 aria-hidden="true" className="w-3.5 h-3.5 text-[#FFB84D]" />
                Full-Screen
              </>
            )}
          </button>
        </div>
      </div>

      {/* ====================================================================
          TAB 1: SIMPLE COLOR WHEEL (1 CLEAN RING + WARM/COOL + 2 SLIDERS)
          ==================================================================== */}
      {wheelTab === 'theory' && (
        <div className="grid lg:grid-cols-12 gap-5 items-stretch">
          {/* Left 7 cols: Single-Ring 12-Hue Wheel */}
          <div
            className={`lg:col-span-7 rounded-2xl p-6 flex flex-col items-center justify-between gap-4 ${
              isDarkStage
                ? 'bg-[#28272B] border border-white/10'
                : 'bg-[#231C20] text-[#FFFBF5] border border-foreground/10 shadow-sm'
            }`}
          >
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFB84D] block">
                  Hue &amp; Temperature
                </span>
                <p className="text-[11px] text-white/65 mt-0.5">
                  Warm hues carry a golden-yellow base; cool hues carry a crisp blue base.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-pressed={showTempSplit}
                  onClick={() => setShowTempSplit((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                    showTempSplit
                      ? 'border-[#FFB84D]/50 bg-[#FFB84D]/15 text-[#FFB84D]'
                      : 'border-white/15 bg-white/5 text-white/70 hover:text-white'
                  }`}
                >
                  Warm / Cool
                </button>
                <button
                  type="button"
                  aria-pressed={showComplement}
                  onClick={() => setShowComplement((v) => !v)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                    showComplement
                      ? 'border-[#2EC4B6]/60 bg-[#2EC4B6]/18 text-[#7AE7DC]'
                      : 'border-white/15 bg-white/5 text-white/70 hover:text-white'
                  }`}
                >
                  <ArrowLeftRight aria-hidden="true" className="w-3 h-3" />
                  Complementary
                </button>
              </div>
            </div>

            <div className="w-full max-w-[440px] mx-auto">
              <svg
                viewBox="0 0 480 430"
                role="img"
                aria-label="Interactive 12-hue color wheel showing warm and cool halves"
                className="w-full h-auto select-none"
              >
                {showTempSplit && (
                  <g pointerEvents="none">
                    <text
                      x="466"
                      y="34"
                      textAnchor="end"
                      fill="#FFB84D"
                      fontSize="11"
                      fontWeight="700"
                      letterSpacing="2.2"
                    >
                      WARM SIDE →
                    </text>
                    <text
                      x="14"
                      y="406"
                      textAnchor="start"
                      fill="#7DD3FC"
                      fontSize="11"
                      fontWeight="700"
                      letterSpacing="2.2"
                    >
                      ← COOL SIDE
                    </text>
                  </g>
                )}

                {/* Single Crisp 12-Hue Ring */}
                {RYB_HUES.map((hue, idx) => {
                  const startAngle = idx * 30 - 15;
                  const endAngle = startAngle + 30;
                  const midAngle = idx * 30;
                  const isSelected = idx === selectedHueIdx;
                  const isComplement = showComplement && idx === complementHueIdx;
                  const isDimmed = showComplement && !isSelected && !isComplement;
                  const fill = hslToHex(hue.hslHue, chromaLevel, valueLevel);
                  const labelPos = polarToCartesian(240, 215, 174, midAngle);
                  const labelAnchor =
                    midAngle > 15 && midAngle < 165
                      ? 'start'
                      : midAngle > 195 && midAngle < 345
                        ? 'end'
                        : 'middle';

                  return (
                    <g
                      key={hue.name}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${hue.name} (${hue.temp})`}
                      onClick={() => setSelectedHueIdx(idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedHueIdx(idx);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <path
                        d={describeAnnularWedge(240, 215, 86, 154, startAngle, endAngle)}
                        fill={fill}
                        stroke={
                          isSelected ? '#FFFFFF' : isComplement ? '#7AE7DC' : '#231C20'
                        }
                        strokeWidth={isSelected ? 4 : isComplement ? 3.5 : 2}
                        strokeDasharray={isComplement ? '6 4' : undefined}
                        opacity={isDimmed ? 0.36 : 1}
                      />
                      <text
                        x={labelPos.x}
                        y={labelPos.y + 4}
                        textAnchor={labelAnchor}
                        fill={
                          isSelected
                            ? '#FFB84D'
                            : isComplement
                              ? '#7AE7DC'
                              : 'rgba(255,251,245,0.82)'
                        }
                        fontSize={isSelected || isComplement ? '12' : '11'}
                        fontWeight={isSelected || isComplement ? '700' : '500'}
                      >
                        {hue.short}
                      </text>
                    </g>
                  );
                })}

                {/* Complementary Opposite Axis Line (180° across wheel) */}
                {showComplement &&
                  (() => {
                    const pA = polarToCartesian(240, 215, 120, selectedHueIdx * 30);
                    const pB = polarToCartesian(240, 215, 120, complementHueIdx * 30);
                    return (
                      <g pointerEvents="none">
                        <line
                          x1={pA.x}
                          y1={pA.y}
                          x2={pB.x}
                          y2={pB.y}
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                          strokeDasharray="6 4"
                          opacity="0.92"
                        />
                        <circle
                          cx={pA.x}
                          cy={pA.y}
                          r="6"
                          fill="#FFFFFF"
                          stroke="#231C20"
                          strokeWidth="2"
                        />
                        <circle
                          cx={pB.x}
                          cy={pB.y}
                          r="6"
                          fill="#7AE7DC"
                          stroke="#231C20"
                          strokeWidth="2"
                        />
                      </g>
                    );
                  })()}

                {/* Warm / Cool Axis Line */}
                {showTempSplit &&
                  (() => {
                    const p1 = polarToCartesian(240, 215, 166, -15);
                    const p2 = polarToCartesian(240, 215, 166, 165);
                    return (
                      <line
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke="#FFFBF5"
                        strokeWidth="1.5"
                        strokeDasharray="5 5"
                        opacity={showComplement ? 0.35 : 0.72}
                        pointerEvents="none"
                      />
                    );
                  })()}

                {/* Clean Center Live Swatch (splits cleanly when Complementary is ON) */}
                {showComplement ? (
                  <g>
                    <defs>
                      <clipPath id="wheel-center-left">
                        <rect x="170" y="145" width="70" height="140" />
                      </clipPath>
                      <clipPath id="wheel-center-right">
                        <rect x="240" y="145" width="70" height="140" />
                      </clipPath>
                    </defs>
                    <circle
                      cx="240"
                      cy="215"
                      r="66"
                      fill={liveHex}
                      clipPath="url(#wheel-center-left)"
                    />
                    <circle
                      cx="240"
                      cy="215"
                      r="66"
                      fill={complementHex}
                      clipPath="url(#wheel-center-right)"
                    />
                    <line
                      x1="240"
                      y1="149"
                      x2="240"
                      y2="281"
                      stroke="#FFFBF5"
                      strokeWidth="2"
                    />
                    <circle
                      cx="240"
                      cy="215"
                      r="66"
                      fill="none"
                      stroke="#FFFBF5"
                      strokeWidth="3.5"
                    />
                    <text
                      x="208"
                      y="219"
                      textAnchor="middle"
                      fill={getReadableText(liveHex)}
                      fontSize="11.5"
                      fontWeight="700"
                    >
                      {activeHue.short}
                    </text>
                    <text
                      x="272"
                      y="219"
                      textAnchor="middle"
                      fill={getReadableText(complementHue.index >= 0 ? complementHex : liveHex)}
                      fontSize="11.5"
                      fontWeight="700"
                    >
                      {complementHue.short}
                    </text>
                  </g>
                ) : (
                  <>
                    <circle
                      cx="240"
                      cy="215"
                      r="66"
                      fill={liveHex}
                      stroke="#FFFBF5"
                      strokeWidth="3.5"
                    />
                    <text
                      x="240"
                      y="211"
                      textAnchor="middle"
                      fill={getReadableText(liveHex)}
                      fontSize="15"
                      fontWeight="700"
                    >
                      {activeHue.name}
                    </text>
                    <text
                      x="240"
                      y="230"
                      textAnchor="middle"
                      fill={getReadableText(liveHex)}
                      fontSize="11"
                      opacity="0.88"
                    >
                      {activeHue.temp}
                    </text>
                  </>
                )}
              </svg>
            </div>
          </div>

          {/* Right 5 cols: Live Swatch + 2 Simple Sliders */}
          <div
            className={`lg:col-span-5 rounded-2xl p-6 flex flex-col justify-between gap-6 ${
              isDarkStage
                ? 'bg-[#28272B] border border-white/10 text-[#FFFBF5]'
                : 'bg-white border border-foreground/10 text-foreground'
            }`}
          >
            <div className="space-y-6">
              {/* Live Color Preview (automatically shows Opposite Pair when Complementary is ON) */}
              {showComplement ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 rounded-2xl overflow-hidden border border-black/10 shadow-sm min-h-[124px]">
                    <div
                      className="p-4 flex flex-col justify-end transition-colors"
                      style={{ backgroundColor: liveHex, color: getReadableText(liveHex) }}
                    >
                      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] opacity-80">
                        Selected ({activeHue.temp})
                      </div>
                      <div className="text-2xl font-semibold display-text leading-tight mt-0.5">
                        {activeHue.name}
                      </div>
                    </div>
                    <div
                      className="p-4 flex flex-col justify-end transition-colors border-l border-white/25"
                      style={{
                        backgroundColor: complementHex,
                        color: getReadableText(complementHex),
                      }}
                    >
                      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] opacity-80">
                        Opposite ({complementHue.temp})
                      </div>
                      <div className="text-2xl font-semibold display-text leading-tight mt-0.5">
                        {complementHue.name}
                      </div>
                    </div>
                  </div>
                  <p
                    className={`text-[11px] leading-relaxed rounded-xl px-3.5 py-2.5 border ${
                      isDarkStage
                        ? 'bg-white/[0.04] border-white/10 text-white/75'
                        : 'bg-[#FFFBF5] border-foreground/10 text-foreground/75'
                    }`}
                  >
                    <strong className={isDarkStage ? 'text-[#7AE7DC]' : 'text-[#006D77]'}>
                      How Complements Work:
                    </strong>{' '}
                    {activeHue.complementTip}
                  </p>
                </div>
              ) : (
                <div
                  className="rounded-2xl p-6 flex flex-col justify-end min-h-[136px] border border-black/10 shadow-sm transition-colors"
                  style={{ backgroundColor: liveHex, color: getReadableText(liveHex) }}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-[0.2em] opacity-80">
                    {activeHue.temp} Hue
                  </div>
                  <div className="text-3xl font-semibold display-text leading-tight mt-0.5">
                    {activeHue.name}
                  </div>
                  <div className="text-xs opacity-85 mt-1">
                    {describeValueLabel(valueLevel)} · {describeChromaLabel(chromaLevel)}
                  </div>
                </div>
              )}

              {/* Slider 1: Value (Dark ↔ Light) */}
              <div className="space-y-2">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="wheel-value-slider"
                      className="text-xs font-semibold uppercase tracking-[0.16em]"
                    >
                      Value
                    </label>
                    <span className="text-xs font-semibold text-[#B45309]">
                      {describeValueLabel(valueLevel)}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      isDarkStage ? 'text-white/60' : 'text-foreground/60'
                    }`}
                  >
                    How light or dark a color is (adding white vs. black).
                  </p>
                </div>
                <input
                  id="wheel-value-slider"
                  type="range"
                  min={18}
                  max={86}
                  value={valueLevel}
                  onChange={(e) => setValueLevel(Number(e.target.value))}
                  className="w-full accent-[#8B1538] cursor-pointer"
                />
                <div
                  className={`flex justify-between text-[11px] ${
                    isDarkStage ? 'text-white/60' : 'text-foreground/60'
                  }`}
                >
                  <span>Dark</span>
                  <span>Light</span>
                </div>
              </div>

              {/* Slider 2: Chroma (Soft ↔ Bright) */}
              <div className="space-y-2">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="wheel-chroma-slider"
                      className="text-xs font-semibold uppercase tracking-[0.16em]"
                    >
                      Chroma
                    </label>
                    <span className="text-xs font-semibold text-[#006D77]">
                      {describeChromaLabel(chromaLevel)}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      isDarkStage ? 'text-white/60' : 'text-foreground/60'
                    }`}
                  >
                    How soft or vivid a color is (muted with grey vs. pure clarity).
                  </p>
                </div>
                <input
                  id="wheel-chroma-slider"
                  type="range"
                  min={12}
                  max={94}
                  value={chromaLevel}
                  onChange={(e) => setChromaLevel(Number(e.target.value))}
                  className="w-full accent-[#006D77] cursor-pointer"
                />
                <div
                  className={`flex justify-between text-[11px] ${
                    isDarkStage ? 'text-white/60' : 'text-foreground/60'
                  }`}
                >
                  <span>Soft / Muted</span>
                  <span>Bright / Clear</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-current/10 flex items-center justify-between gap-2">
              <span className={`text-xs ${isDarkStage ? 'text-white/55' : 'text-foreground/55'}`}>
                Click any hue on the wheel
              </span>
              <button
                type="button"
                disabled={isDefaultWheel}
                onClick={() => {
                  setSelectedHueIdx(0);
                  setValueLevel(52);
                  setChromaLevel(78);
                  setShowComplement(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-40 ${
                  isDarkStage
                    ? 'border-white/15 text-white/80 hover:text-white'
                    : 'border-foreground/15 text-foreground/75 hover:border-[#8B1538] hover:text-[#8B1538]'
                }`}
              >
                <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: UNDERTONE VS. OVERTONE VISUALIZER
          ==================================================================== */}
      {wheelTab === 'undertone' && (
        <div className="grid lg:grid-cols-12 gap-5 items-stretch">
          {/* Left 7 cols: Visual Layer Stack (Undertone + Overtone = What You See) */}
          <div
            className={`lg:col-span-7 rounded-2xl p-6 flex flex-col justify-between gap-5 ${
              isDarkStage
                ? 'bg-[#28272B] border border-white/10 text-[#FFFBF5]'
                : 'bg-[#231C20] text-[#FFFBF5] border border-foreground/10 shadow-sm'
            }`}
          >
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFB84D] block">
                Undertone vs. Overtone
              </span>
              <p className="text-xs text-white/70 mt-1">
                Your <strong>undertone</strong> sits permanently beneath the surface and sets your
                season; your <strong>overtone</strong> is the surface depth or cast you see first.
              </p>
            </div>

            {/* 3-Step Visual Layer Diagram */}
            <div className="space-y-3 my-auto">
              {/* Layer 1: Undertone (Base) */}
              <div className="rounded-2xl bg-white/[0.06] border border-white/12 p-4 flex items-center gap-4">
                <div
                  className="w-16 h-16 rounded-xl shrink-0 border border-white/25 shadow-inner transition-colors"
                  style={{ backgroundColor: activeUndertone.baseHex }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FFB84D]">
                      Base Layer · Undertone (Permanent)
                    </span>
                    <span className="text-[11px] font-semibold text-white/90">
                      {activeUndertone.label}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-[#FFFBF5] mt-0.5">
                    {activeUndertone.short}
                  </div>
                  <p className="text-[11px] text-white/65 mt-0.5">{activeUndertone.harmonyNote}</p>
                </div>
              </div>

              <div className="text-center text-xs font-semibold text-white/45" aria-hidden="true">
                + layered beneath
              </div>

              {/* Layer 2: Overtone (Surface) */}
              <div className="rounded-2xl bg-white/[0.06] border border-white/12 p-4 flex items-center gap-4">
                <div
                  className="w-16 h-16 rounded-xl shrink-0 border border-white/25 shadow-inner transition-colors"
                  style={{ backgroundColor: overtoneDisplayHex }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7DD3FC]">
                      Surface Layer · Overtone (Shifts With Sun / Flushing)
                    </span>
                    <span className="text-[11px] font-semibold text-white/90">
                      {activeDepth.label} · {activeCast.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-white/70 mt-1 leading-relaxed">
                    {activeCast.note}
                  </p>
                </div>
              </div>

              <div className="text-center text-xs font-semibold text-white/45" aria-hidden="true">
                = what you see in the mirror
              </div>

              {/* Combined Skin Appearance + Live Warm vs Cool Drape Test Bar */}
              <div className="rounded-2xl overflow-hidden border border-white/15 shadow-md">
                <div
                  className="px-5 py-5 flex items-center justify-between gap-4 transition-colors"
                  style={{
                    backgroundColor: combinedSkinHex,
                    color: getReadableText(combinedSkinHex),
                  }}
                >
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] opacity-80">
                      Visible Surface Complexion
                    </div>
                    <div className="text-xl font-semibold display-text leading-tight mt-0.5">
                      {activeDepth.label} {activeCast.id !== 'even' ? `with ${activeCast.label}` : 'Skin'}
                    </div>
                  </div>
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-semibold shrink-0"
                    style={{
                      backgroundColor:
                        getReadableText(combinedSkinHex) === '#2E1A1F'
                          ? 'rgba(46,26,31,0.12)'
                          : 'rgba(255,255,255,0.2)',
                    }}
                  >
                    True Undertone: {activeUndertone.label}
                  </span>
                </div>

                {/* Live Warm vs. Cool Drape Strip directly touching the combined tone */}
                <div className="grid grid-cols-2 text-center text-[11px] font-semibold">
                  <div
                    className="py-2.5 px-3 flex items-center justify-center gap-2"
                    style={{ backgroundColor: '#EA6B4F', color: '#FFFBF5' }}
                  >
                    <span>Warm Coral &amp; Gold</span>
                    {undertoneId === 'warm' && (
                      <span className="px-1.5 py-0.5 rounded bg-black/25 text-[9px] uppercase tracking-wider">
                        Harmonizes
                      </span>
                    )}
                  </div>
                  <div
                    className="py-2.5 px-3 flex items-center justify-center gap-2"
                    style={{ backgroundColor: '#B54E7B', color: '#FFFBF5' }}
                  >
                    <span>Cool Berry &amp; Silver</span>
                    {undertoneId === 'cool' && (
                      <span className="px-1.5 py-0.5 rounded bg-black/25 text-[9px] uppercase tracking-wider">
                        Harmonizes
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Simple Controls + 3 Real-Life Myth-Buster Demos */}
          <div
            className={`lg:col-span-5 rounded-2xl p-6 flex flex-col justify-between gap-5 ${
              isDarkStage
                ? 'bg-[#28272B] border border-white/10 text-[#FFFBF5]'
                : 'bg-white border border-foreground/10 text-foreground'
            }`}
          >
            <div className="space-y-5">
              {/* Control 1: Undertone */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.16em] mb-1">
                  1 · Undertone (Beneath)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {UNDERTONE_OPTIONS.map((u) => {
                    const active = undertoneId === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setUndertoneId(u.id);
                          setActiveExampleId(null);
                        }}
                        className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                          active
                            ? 'border-[#8B1538] bg-[#8B1538] text-white shadow-xs'
                            : isDarkStage
                              ? 'border-white/12 bg-white/5 text-white/80 hover:border-white/30'
                              : 'border-foreground/12 bg-[#FFFBF5] text-foreground/85 hover:border-[#8B1538]'
                        }`}
                      >
                        <span
                          className="block w-full h-3 rounded-md mb-1.5 border border-black/10"
                          style={{ backgroundColor: u.baseHex }}
                        />
                        <span className="text-xs font-semibold block">{u.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Control 2: Overtone Depth */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.16em] mb-1.5">
                  2 · Overtone Depth (Surface)
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {OVERTONE_DEPTHS.map((d) => {
                    const active = overtoneDepthId === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setOvertoneDepthId(d.id);
                          setActiveExampleId(null);
                        }}
                        className={`rounded-xl border p-1.5 text-center transition-all ${
                          active
                            ? 'border-[#2E1A1F] ring-2 ring-[#8B1538]/35'
                            : isDarkStage
                              ? 'border-white/12 hover:border-white/35'
                              : 'border-foreground/12 hover:border-foreground/35'
                        }`}
                      >
                        <span
                          className="block h-6 w-full rounded-lg border border-black/10"
                          style={{ backgroundColor: d.hex }}
                        />
                        <span className="text-[10px] font-medium block mt-1">{d.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Control 3: Surface Cast */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.16em] mb-1.5">
                  3 · Surface Cast (Optional)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {SURFACE_CASTS.map((c) => {
                    const active = surfaceCastId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSurfaceCastId(c.id);
                          setActiveExampleId(null);
                        }}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-all ${
                          active
                            ? 'border-[#006D77] bg-[#006D77]/12 text-[#006D77] font-semibold'
                            : isDarkStage
                              ? 'border-white/12 bg-white/5 text-white/80 hover:border-white/30'
                              : 'border-foreground/12 bg-[#FFFBF5] text-foreground/80 hover:border-foreground/30'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                          style={{ backgroundColor: c.swatchHex }}
                        />
                        <span className="truncate">{c.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3 Classic Real-Life Examples */}
            <div className="pt-4 border-t border-current/10 space-y-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D]">
                Common Misconceptions (Click to Demo)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {UNDERTONE_EXAMPLES.map((ex) => {
                  const active = activeExampleId === ex.id;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => {
                        setUndertoneId(ex.undertone);
                        setOvertoneDepthId(ex.depth);
                        setSurfaceCastId(ex.cast);
                        setActiveExampleId(ex.id);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                        active
                          ? 'border-[#8B1538] bg-[#8B1538] text-white'
                          : isDarkStage
                            ? 'border-white/15 bg-white/5 text-white/75 hover:text-white'
                            : 'border-foreground/12 bg-[#FFFBF5] text-foreground/80 hover:border-[#8B1538]'
                      }`}
                    >
                      {ex.label}
                    </button>
                  );
                })}
              </div>
              {activeExample && (
                <p
                  className={`text-xs leading-relaxed rounded-xl px-3.5 py-2.5 border ${
                    isDarkStage
                      ? 'bg-white/[0.04] border-white/10 text-white/80'
                      : 'bg-[#FFFBF5] border-foreground/10 text-foreground/80'
                  }`}
                >
                  {activeExample.insight}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 3: STREAMLINED 12-SEASON WHEEL
          ==================================================================== */}
      {wheelTab === 'seasons' && (
        <div className="grid lg:grid-cols-12 gap-5 items-stretch">
          {/* Left 7 cols: 12-Season SVG Wheel */}
          <div
            className={`lg:col-span-7 rounded-2xl p-6 flex flex-col items-center justify-between gap-4 ${
              isDarkStage
                ? 'bg-[#28272B] border border-white/10 text-[#FFFBF5]'
                : 'bg-[#231C20] text-[#FFFBF5] border border-foreground/10 shadow-sm'
            }`}
          >
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFB84D]">
                12-Season Flow
              </span>
              {inspectSeasonSlug && (
                <button
                  type="button"
                  onClick={() => {
                    setInspectSeasonSlug(null);
                    setRevealClientType(false);
                  }}
                  className="px-2.5 py-1 rounded-lg border border-white/15 bg-white/5 text-[11px] text-white/75 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="w-full max-w-[540px] mx-auto">
              <svg
                viewBox="0 0 580 510"
                role="img"
                aria-label="Interactive 12-season color flow wheel"
                className="w-full h-auto select-none"
              >
                <text
                  x="290"
                  y="30"
                  textAnchor="middle"
                  fill="#FFB84D"
                  fontSize="11"
                  fontWeight="700"
                  letterSpacing="2.8"
                >
                  LIGHT
                </text>
                <text
                  x="468"
                  y="259"
                  textAnchor="start"
                  fill="#FF8FB3"
                  fontSize="11"
                  fontWeight="700"
                  letterSpacing="2.2"
                >
                  BRIGHT
                </text>
                <text
                  x="290"
                  y="494"
                  textAnchor="middle"
                  fill="#D4A373"
                  fontSize="11"
                  fontWeight="700"
                  letterSpacing="2.8"
                >
                  DARK
                </text>
                <text
                  x="112"
                  y="259"
                  textAnchor="end"
                  fill="#7DD3FC"
                  fontSize="11"
                  fontWeight="700"
                  letterSpacing="2.2"
                >
                  SOFT
                </text>

                {flowSeasons.map((season, idx) => {
                  const startAngle = idx * 30;
                  const endAngle = startAngle + 30;
                  const midAngle = startAngle + 15;
                  const isInspected = displayedSeason?.slug === season.slug;
                  const isClientMatch = revealClientType && assignedSeason?.slug === season.slug;
                  const isSisterHighlight =
                    Boolean(displayedSeason) && displayedSeason?.sisterSeason.slug === season.slug;
                  const isDimmed =
                    Boolean(displayedSeason) && !isInspected && !isSisterHighlight && !isClientMatch;

                  const [c0, c1, c2] = [
                    season.previewHexes[0],
                    season.previewHexes[2],
                    season.previewHexes[4],
                  ];

                  const isRightHalf = midAngle < 180;
                  const labelPt = polarToCartesian(290, 255, 174, midAngle);

                  return (
                    <g
                      key={season.slug}
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect ${season.name}`}
                      onClick={() => setInspectSeasonSlug(season.slug)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setInspectSeasonSlug(season.slug);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <path
                        d={describeAnnularWedge(290, 255, 130, 160, startAngle + 0.9, endAngle - 0.9)}
                        fill={c0}
                        opacity={isDimmed ? 0.34 : 1}
                      />
                      <path
                        d={describeAnnularWedge(290, 255, 102, 129, startAngle + 0.9, endAngle - 0.9)}
                        fill={c1}
                        opacity={isDimmed ? 0.34 : 1}
                      />
                      <path
                        d={describeAnnularWedge(290, 255, 74, 101, startAngle + 0.9, endAngle - 0.9)}
                        fill={c2}
                        opacity={isDimmed ? 0.34 : 1}
                      />

                      {(isInspected || isClientMatch || isSisterHighlight) && (
                        <path
                          d={describeAnnularWedge(290, 255, 73, 161, startAngle + 0.9, endAngle - 0.9)}
                          fill="none"
                          stroke={
                            isClientMatch ? '#FFB84D' : isInspected ? '#FFFFFF' : '#2EC4B6'
                          }
                          strokeWidth={isClientMatch || isInspected ? 3.5 : 2.5}
                          strokeDasharray={isSisterHighlight && !isInspected ? '5 4' : undefined}
                        />
                      )}

                      <text
                        x={labelPt.x}
                        y={labelPt.y + 4}
                        textAnchor={isRightHalf ? 'start' : 'end'}
                        fill={
                          isClientMatch
                            ? '#FFB84D'
                            : isInspected
                              ? '#FFFFFF'
                              : isSisterHighlight
                                ? '#2EC4B6'
                                : 'rgba(255,251,245,0.82)'
                        }
                        fontSize={isInspected || isClientMatch ? '11.5' : '10.5'}
                        fontWeight={isInspected || isClientMatch || isSisterHighlight ? '700' : '500'}
                      >
                        {season.name}
                      </text>
                    </g>
                  );
                })}

                <circle
                  cx="290"
                  cy="255"
                  r="64"
                  fill="#1B1518"
                  stroke="rgba(255,251,245,0.22)"
                  strokeWidth="1.5"
                />
                {displayedSeason ? (
                  <g>
                    <text
                      x="290"
                      y="239"
                      textAnchor="middle"
                      fill="#FFB84D"
                      fontSize="9"
                      fontWeight="700"
                      letterSpacing="1.6"
                    >
                      {revealClientType && assignedSeason?.slug === displayedSeason.slug
                        ? 'YOUR TYPE'
                        : displayedSeason.family.toUpperCase()}
                    </text>
                    <text
                      x="290"
                      y="259"
                      textAnchor="middle"
                      fill="#FFFBF5"
                      fontSize="13.5"
                      fontWeight="700"
                    >
                      {displayedSeason.name}
                    </text>
                    <text
                      x="290"
                      y="276"
                      textAnchor="middle"
                      fill="rgba(255,251,245,0.72)"
                      fontSize="9.5"
                    >
                      {displayedSeason.primaryTrait} · {displayedSeason.secondaryTrait}
                    </text>
                  </g>
                ) : (
                  <g>
                    <text
                      x="290"
                      y="249"
                      textAnchor="middle"
                      fill="#FFB84D"
                      fontSize="10"
                      fontWeight="700"
                      letterSpacing="1.8"
                    >
                      12 SEASONS
                    </text>
                    <text
                      x="290"
                      y="267"
                      textAnchor="middle"
                      fill="rgba(255,251,245,0.75)"
                      fontSize="10"
                    >
                      Click any slice
                    </text>
                  </g>
                )}
              </svg>
            </div>

            <div className="w-full pt-3 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] text-white/65">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-white inline-block" /> Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-[#2EC4B6] inline-block" />{' '}
                Sister Season (Shared Primary Trait)
              </span>
              {revealClientType && assignedSeason && (
                <span className="inline-flex items-center gap-1.5 text-[#FFB84D]">
                  <span className="w-3 h-0.5 bg-[#FFB84D] inline-block" /> Client&apos;s Type
                </span>
              )}
            </div>
          </div>

          {/* Right 5 cols: Streamlined Season Snapshot Card */}
          <div
            className={`lg:col-span-5 rounded-2xl p-6 flex flex-col justify-between gap-5 ${
              isDarkStage
                ? 'bg-[#28272B] border border-white/10 text-[#FFFBF5]'
                : 'bg-white border border-foreground/10 text-foreground'
            }`}
          >
            {displayedSeason ? (
              <div className="space-y-6 my-auto">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C83E4D]">
                      {displayedSeason.primaryTrait} · {displayedSeason.secondaryTrait}
                    </span>
                    {revealClientType && assignedSeason?.slug === displayedSeason.slug && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FFB84D]/20 text-[#B45309] text-[10px] font-semibold uppercase tracking-wider">
                        {clientName.trim() ? `${clientName.split(/\s+/)[0]}'s Type` : 'Assigned Type'}
                      </span>
                    )}
                  </div>
                  <h3 className="text-3xl font-semibold display-text leading-tight">
                    {displayedSeason.name}
                  </h3>
                  <p
                    className={`text-base italic mt-1 ${
                      isDarkStage ? 'text-white/75' : 'text-foreground/70'
                    }`}
                    style={{ fontFamily: 'Cormorant Garamond, serif' }}
                  >
                    {displayedSeason.tagline}
                  </p>
                </div>

                {/* 5-Swatch Preview Strip */}
                <div className="grid grid-cols-5 h-14 rounded-xl overflow-hidden border border-black/10">
                  {displayedSeason.previewHexes.map((hex) => (
                    <div key={hex} style={{ backgroundColor: hex }} />
                  ))}
                </div>

                {/* Compact 3-Dimension Indicators */}
                <div className="space-y-3.5 pt-2 border-t border-current/10">
                  {[
                    {
                      label: 'Temperature',
                      left: 'Cool',
                      right: 'Warm',
                      val: displayedSeason.dimensions.temperature,
                      text: displayedSeason.dimensions.temperatureLabel,
                    },
                    {
                      label: 'Value',
                      left: 'Dark',
                      right: 'Light',
                      val: displayedSeason.dimensions.value,
                      text: displayedSeason.dimensions.valueLabel,
                    },
                    {
                      label: 'Chroma',
                      left: 'Muted',
                      right: 'Bright',
                      val: displayedSeason.dimensions.chroma,
                      text: displayedSeason.dimensions.chromaLabel,
                    },
                  ].map((dim) => (
                    <div key={dim.label}>
                      <div className="flex items-baseline justify-between text-xs mb-1">
                        <span className={isDarkStage ? 'text-white/70' : 'text-foreground/70'}>
                          {dim.label}
                        </span>
                        <span className="font-semibold">{dim.text}</span>
                      </div>
                      <div
                        className={`relative h-2 rounded-full ${
                          isDarkStage ? 'bg-white/15' : 'bg-foreground/10'
                        }`}
                      >
                        <div
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#C83E4D] ring-2 ring-white shadow-xs"
                          style={{ left: `${dim.val}%` }}
                        />
                      </div>
                      <div
                        className={`flex justify-between text-[10px] mt-1 ${
                          isDarkStage ? 'text-white/50' : 'text-foreground/55'
                        }`}
                      >
                        <span>{dim.left}</span>
                        <span>{dim.right}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Sister Season Jump */}
                <div
                  className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
                    isDarkStage
                      ? 'bg-white/[0.05] border-white/10'
                      : 'bg-[#FFFBF5] border-foreground/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#006D77]">
                      Sister Season
                    </div>
                    <div className="text-sm font-semibold mt-0.5">
                      {displayedSeason.sisterSeason.name}
                    </div>
                    <p
                      className={`text-[11px] mt-1 leading-snug ${
                        isDarkStage ? 'text-white/65' : 'text-foreground/65'
                      }`}
                    >
                      Shares your primary {displayedSeason.primaryTrait.toLowerCase()} trait — your
                      closest cousin and safest palette to borrow from.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectSeasonSlug(displayedSeason.sisterSeason.slug)}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#006D77] hover:bg-[#005860] text-white text-xs font-semibold transition-colors"
                  >
                    Compare
                    <ArrowRight aria-hidden="true" className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="my-auto py-8 text-center space-y-5">
                <div className="w-12 h-12 mx-auto rounded-full bg-[#8B1538]/12 text-[#8B1538] flex items-center justify-center">
                  <Compass aria-hidden="true" className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-2xl font-medium display-text">
                    Select a Season
                  </h3>
                  <p
                    className={`text-xs mt-1.5 max-w-sm mx-auto leading-relaxed ${
                      isDarkStage ? 'text-white/70' : 'text-foreground/65'
                    }`}
                  >
                    Each season is led by one primary trait (<strong>Light</strong>,{' '}
                    <strong>Dark</strong>, <strong>Bright</strong>, <strong>Soft</strong>,{' '}
                    <strong>Warm</strong>, or <strong>Cool</strong>). Two seasons sharing the same
                    primary trait are <strong>sister seasons</strong> — your safest palette to
                    borrow from.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-left text-xs">
                  {(['true-spring', 'true-summer', 'true-autumn', 'true-winter'] as const)
                    .map((slug) => getColorTypeBySlug(slug))
                    .filter((t): t is ColorTypeData => Boolean(t))
                    .map((sample) => (
                      <button
                        key={sample.slug}
                        type="button"
                        onClick={() => setInspectSeasonSlug(sample.slug)}
                        className={`px-3 py-2.5 rounded-xl border transition-colors ${
                          isDarkStage
                            ? 'border-white/12 bg-white/5 hover:bg-white/10'
                            : 'border-foreground/10 bg-[#FFFBF5] hover:border-[#8B1538]'
                        }`}
                      >
                        <span className="font-semibold block">{sample.name}</span>
                        <span className="text-[10px] opacity-65">
                          {sample.primaryTrait} · {sample.secondaryTrait}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (presentationMode) {
    return (
      <div className="fixed inset-0 z-[100] bg-[#1A181B] text-[#FFFBF5] overflow-y-auto p-5 sm:p-8 flex items-center justify-center">
        {content}
      </div>
    );
  }

  return content;
}
