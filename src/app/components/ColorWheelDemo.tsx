import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { getColorTypeBySlug, type ColorTypeData } from '@/data/colorTypes';

type WheelTab = 'theory' | 'seasons';
type HarmonyMode = 'single' | 'complementary' | 'analogous' | 'triadic';

interface RybHue {
  index: number;
  name: string;
  short: string;
  /** True HSL hue angle matching traditional artist RYB color wheel */
  hslHue: number;
  baseHex: string;
  temp: 'Warm' | 'Cool';
  role: 'Primary' | 'Secondary' | 'Tertiary';
}

/**
 * Traditional 12-Hue Artist (RYB) Color Wheel — the exact wheel taught in
 * personal color analysis so Red↔Green, Blue↔Orange, and Yellow↔Violet sit directly opposite,
 * with the Warm hemisphere on the right/top and Cool hemisphere on the left/bottom.
 */
const RYB_HUES: RybHue[] = [
  { index: 0, name: 'Red', short: 'Red', hslHue: 0, baseHex: '#D92B2B', temp: 'Warm', role: 'Primary' },
  { index: 1, name: 'Red-Orange', short: 'R-O', hslHue: 18, baseHex: '#EC5228', temp: 'Warm', role: 'Tertiary' },
  { index: 2, name: 'Orange', short: 'Orange', hslHue: 33, baseHex: '#F28524', temp: 'Warm', role: 'Secondary' },
  { index: 3, name: 'Yellow-Orange', short: 'Y-O', hslHue: 44, baseHex: '#F7B529', temp: 'Warm', role: 'Tertiary' },
  { index: 4, name: 'Yellow', short: 'Yellow', hslHue: 54, baseHex: '#F4DC34', temp: 'Warm', role: 'Primary' },
  { index: 5, name: 'Yellow-Green', short: 'Y-G', hslHue: 84, baseHex: '#9AC836', temp: 'Warm', role: 'Tertiary' },
  { index: 6, name: 'Green', short: 'Green', hslHue: 136, baseHex: '#2FA35B', temp: 'Cool', role: 'Secondary' },
  { index: 7, name: 'Blue-Green', short: 'B-G', hslHue: 176, baseHex: '#189A99', temp: 'Cool', role: 'Tertiary' },
  { index: 8, name: 'Blue', short: 'Blue', hslHue: 214, baseHex: '#256AD6', temp: 'Cool', role: 'Primary' },
  { index: 9, name: 'Blue-Violet', short: 'B-V', hslHue: 248, baseHex: '#5B49C8', temp: 'Cool', role: 'Tertiary' },
  { index: 10, name: 'Violet', short: 'Violet', hslHue: 278, baseHex: '#8E3BC2', temp: 'Cool', role: 'Secondary' },
  { index: 11, name: 'Red-Violet', short: 'R-V', hslHue: 326, baseHex: '#C92C7B', temp: 'Cool', role: 'Tertiary' },
];

interface FourSeasonColorDemo {
  id: string;
  label: string;
  insight: string;
  seasons: Array<{
    season: 'Spring' | 'Summer' | 'Autumn' | 'Winter';
    traits: string;
    name: string;
    hex: string;
  }>;
}

const SAME_COLOR_FOUR_SEASONS: FourSeasonColorDemo[] = [
  {
    id: 'red',
    label: 'Red',
    insight:
      'Every season can wear red — Spring takes warm coral-poppy, Summer wears soft raspberry, Autumn shines in spiced terracotta, and Winter owns cool blue-red.',
    seasons: [
      { season: 'Spring', traits: 'Warm · Clear', name: 'Coral Poppy', hex: '#F05442' },
      { season: 'Summer', traits: 'Cool · Soft', name: 'Soft Raspberry', hex: '#B95B7F' },
      { season: 'Autumn', traits: 'Warm · Muted/Rich', name: 'Spiced Terracotta', hex: '#A6412E' },
      { season: 'Winter', traits: 'Cool · Crisp', name: 'True Blue-Red', hex: '#C8102E' },
    ],
  },
  {
    id: 'blue',
    label: 'Blue',
    insight:
      'Even cool blue shifts by season: warmed with yellow into aqua for Spring, softened with grey into dusty slate for Summer, deepened into petrol teal for Autumn, and sharpened into cobalt for Winter.',
    seasons: [
      { season: 'Spring', traits: 'Warm · Clear', name: 'Warm Aqua', hex: '#3EC4C6' },
      { season: 'Summer', traits: 'Cool · Soft', name: 'Dusty Slate Blue', hex: '#6F8BA8' },
      { season: 'Autumn', traits: 'Warm · Rich', name: 'Petrol Teal', hex: '#28646E' },
      { season: 'Winter', traits: 'Cool · Crisp', name: 'Electric Cobalt', hex: '#0047AB' },
    ],
  },
  {
    id: 'green',
    label: 'Green',
    insight:
      'Yellow-based greens flatter warm Spring and Autumn skin, while blue-based sage and jewel emerald illuminate cool Summer and Winter undertones.',
    seasons: [
      { season: 'Spring', traits: 'Warm · Clear', name: 'Fresh Leaf Green', hex: '#5DBE66' },
      { season: 'Summer', traits: 'Cool · Soft', name: 'Cool Eucalyptus', hex: '#6B9A94' },
      { season: 'Autumn', traits: 'Warm · Earthy', name: 'Olive Moss', hex: '#64723C' },
      { season: 'Winter', traits: 'Cool · Jewel', name: 'Pine Emerald', hex: '#006B54' },
    ],
  },
  {
    id: 'yellow',
    label: 'Yellow',
    insight:
      'Yellow is often avoided only because people try the wrong version — warm daffodil for Spring, pale pastel lemon for Summer, golden mustard for Autumn, and crisp icy lemon for Winter.',
    seasons: [
      { season: 'Spring', traits: 'Warm · Sunlit', name: 'Warm Daffodil', hex: '#FFD24C' },
      { season: 'Summer', traits: 'Cool · Delicate', name: 'Soft Primrose', hex: '#EFE9A8' },
      { season: 'Autumn', traits: 'Warm · Rich', name: 'Golden Mustard', hex: '#C89228' },
      { season: 'Winter', traits: 'Cool · Icy', name: 'Icy Lemon', hex: '#F7F99B' },
    ],
  },
  {
    id: 'pink',
    label: 'Pink',
    insight:
      'Peachy flamingo and warm salmon glow on warm undertones, while dusty rose and crisp fuchsia harmonize with cool blue undertones.',
    seasons: [
      { season: 'Spring', traits: 'Warm · Clear', name: 'Warm Flamingo', hex: '#FF7E79' },
      { season: 'Summer', traits: 'Cool · Soft', name: 'Dusty Rose', hex: '#C98A9C' },
      { season: 'Autumn', traits: 'Warm · Soft', name: 'Muted Salmon', hex: '#C97B6B' },
      { season: 'Winter', traits: 'Cool · Vivid', name: 'Magenta Fuchsia', hex: '#D90166' },
    ],
  },
  {
    id: 'neutral',
    label: 'Neutrals',
    insight:
      'Even "basic" neutrals carry temperature and softness: warm camel and cream vs. cool pewter and optic white.',
    seasons: [
      { season: 'Spring', traits: 'Warm · Light', name: 'Warm Camel', hex: '#CFA876' },
      { season: 'Summer', traits: 'Cool · Soft', name: 'Rose Taupe', hex: '#9A8C94' },
      { season: 'Autumn', traits: 'Warm · Deep', name: 'Espresso Brown', hex: '#4B3326' },
      { season: 'Winter', traits: 'Cool · Crisp', name: 'True Black', hex: '#111216' },
    ],
  },
];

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

function getHarmonyIndices(baseIdx: number, mode: HarmonyMode): number[] {
  const mod = (n: number) => ((n % 12) + 12) % 12;
  if (mode === 'complementary') return [baseIdx, mod(baseIdx + 6)];
  if (mode === 'analogous') return [mod(baseIdx - 1), baseIdx, mod(baseIdx + 1)];
  if (mode === 'triadic') return [baseIdx, mod(baseIdx + 4), mod(baseIdx + 8)];
  return [baseIdx];
}

function describeValueLevel(value: number): string {
  if (value >= 74) return 'Light (Tint — white added)';
  if (value <= 30) return 'Dark (Shade — black added)';
  return 'Medium (Pure Value)';
}

function describeChromaLevel(chroma: number): string {
  if (chroma <= 32) return 'Soft / Muted (Tone — grey added)';
  if (chroma >= 76) return 'Bright / Clear (Pure Saturation)';
  return 'Moderate Clarity';
}

interface ColorWheelDemoProps {
  clientName: string;
  /** Empty string when untyped — never pre-selects a season for the client */
  assignedSeasonSlug: string;
  onGoToColorDemos: () => void;
}

export function ColorWheelDemo({
  clientName,
  assignedSeasonSlug,
  onGoToColorDemos,
}: ColorWheelDemoProps) {
  const [wheelTab, setWheelTab] = useState<WheelTab>('theory');
  const [presentationMode, setPresentationMode] = useState(false);

  // Mode 1: Color Theory Lab state
  const [selectedHueIdx, setSelectedHueIdx] = useState<number>(0); // Red
  const [valueLevel, setValueLevel] = useState<number>(52); // 16 (dark shade) .. 86 (light tint)
  const [chromaLevel, setChromaLevel] = useState<number>(78); // 12 (muted greyed tone) .. 92 (vivid clear)
  const [showTempSplit, setShowTempSplit] = useState<boolean>(true);
  const [harmonyMode, setHarmonyMode] = useState<HarmonyMode>('single');
  const [activeFourSeasonId, setActiveFourSeasonId] = useState<string>('red');

  // Mode 2: 12-Season Flow Wheel state
  // Never pre-reveal client's type automatically so Chiara controls the reveal moment during the call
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

  // Reset reveal toggle if client becomes untyped
  useEffect(() => {
    if (!assignedSeasonSlug) {
      setRevealClientType(false);
    }
  }, [assignedSeasonSlug]);

  const activeHue = RYB_HUES[selectedHueIdx];
  const liveHex = useMemo(
    () => hslToHex(activeHue.hslHue, chromaLevel, valueLevel),
    [activeHue.hslHue, chromaLevel, valueLevel],
  );

  const harmonyIndices = useMemo(
    () => getHarmonyIndices(selectedHueIdx, harmonyMode),
    [selectedHueIdx, harmonyMode],
  );

  const valueStrip = useMemo(
    () =>
      [84, 68, 52, 36, 22].map((v, i) => ({
        label: ['Pale Tint', 'Light', 'Pure', 'Deep', 'Dark Shade'][i],
        value: v,
        hex: hslToHex(activeHue.hslHue, chromaLevel, v),
      })),
    [activeHue.hslHue, chromaLevel],
  );

  const chromaStrip = useMemo(
    () =>
      [14, 34, 54, 74, 92].map((c, i) => ({
        label: ['Very Soft', 'Muted', 'Balanced', 'Clear', 'Vivid'][i],
        chroma: c,
        hex: hslToHex(activeHue.hslHue, c, valueLevel),
      })),
    [activeHue.hslHue, valueLevel],
  );

  const activeFourSeasonDemo =
    SAME_COLOR_FOUR_SEASONS.find((d) => d.id === activeFourSeasonId) ?? SAME_COLOR_FOUR_SEASONS[0];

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

  const content = (
    <div className={presentationMode ? 'max-w-6xl w-full mx-auto space-y-5' : 'space-y-5'}>
      {/* Top Mode & Presentation Bar */}
      <div
        className={`rounded-2xl p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3 ${
          isDarkStage
            ? 'bg-white/[0.06] border border-white/12 text-[#FFFBF5]'
            : 'bg-white border border-foreground/10 text-foreground'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Color wheel teaching mode"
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
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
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
              1 · Color Theory Lab
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={wheelTab === 'seasons'}
              onClick={() => setWheelTab('seasons')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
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
              2 · 12-Season Wheel
            </button>
          </div>

          {wheelTab === 'theory' && (
            <button
              type="button"
              onClick={() => {
                setSelectedHueIdx(0);
                setValueLevel(52);
                setChromaLevel(78);
                setHarmonyMode('single');
                setShowTempSplit(true);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-[11px] font-medium border transition-colors ${
                isDarkStage
                  ? 'border-white/15 text-white/75 hover:text-white'
                  : 'border-foreground/15 text-foreground/70 hover:border-[#8B1538]'
              }`}
            >
              <RotateCcw aria-hidden="true" className="w-3 h-3" />
              Reset
            </button>
          )}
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

          {!presentationMode && (
            <button
              type="button"
              onClick={onGoToColorDemos}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-foreground/15 text-xs font-medium text-foreground/80 hover:border-[#8B1538] transition-colors"
            >
              <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-[#C83E4D]" />
              Color Demos
              <ArrowRight aria-hidden="true" className="w-3 h-3" />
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
          MODE 1: COLOR THEORY LAB (HUE · VALUE · CHROMA + 4-SEASON COMPARE)
          ==================================================================== */}
      {wheelTab === 'theory' && (
        <div className="space-y-5">
          <div className="grid lg:grid-cols-12 gap-5 items-stretch">
            {/* Left 6 cols: Interactive RYB Color Wheel */}
            <div
              className={`lg:col-span-6 rounded-2xl p-6 flex flex-col items-center justify-between gap-4 ${
                isDarkStage
                  ? 'bg-[#28272B] border border-white/10'
                  : 'bg-[#231C20] text-[#FFFBF5] border border-foreground/10 shadow-sm'
              }`}
            >
              <div className="w-full flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FFB84D]">
                    Interactive Artist Color Wheel
                  </div>
                  <p className="text-xs text-white/70 mt-0.5">
                    Click any hue to explore temperature, tints, shades, and tones.
                  </p>
                </div>

                <button
                  type="button"
                  aria-pressed={showTempSplit}
                  onClick={() => setShowTempSplit((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                    showTempSplit
                      ? 'border-[#FFB84D]/50 bg-[#FFB84D]/15 text-[#FFB84D]'
                      : 'border-white/15 bg-white/5 text-white/70 hover:text-white'
                  }`}
                >
                  Warm / Cool Axis
                </button>
              </div>

              {/* Interactive SVG 12-Hue RYB Wheel with 3 Concentric Rings (Tint · Pure · Shade) */}
              <div className="w-full max-w-[440px] mx-auto relative">
                <svg
                  viewBox="0 0 480 430"
                  role="img"
                  aria-label="Interactive 12-hue artist color wheel showing warm and cool hemispheres"
                  className="w-full h-auto select-none"
                >
                  {/* Warm / Cool hemisphere badges placed cleanly in open corners beside the split axis */}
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

                  {/* 12 Interactive Hue Wedges (3 rings: Outer=Live, Mid=Tint, Inner=Shade) */}
                  {RYB_HUES.map((hue, idx) => {
                    const startAngle = idx * 30 - 15;
                    const endAngle = startAngle + 30;
                    const midAngle = idx * 30;
                    const isSelected = idx === selectedHueIdx;
                    const isHarmony = harmonyIndices.includes(idx);

                    const outerFill = hslToHex(hue.hslHue, chromaLevel, valueLevel);
                    const tintFill = hslToHex(
                      hue.hslHue,
                      Math.max(18, chromaLevel - 6),
                      Math.min(88, valueLevel + 20),
                    );
                    const shadeFill = hslToHex(
                      hue.hslHue,
                      chromaLevel,
                      Math.max(16, valueLevel - 20),
                    );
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
                        {/* Outer Live Ring (reflects current Value + Chroma) */}
                        <path
                          d={describeAnnularWedge(240, 215, 118, 154, startAngle, endAngle)}
                          fill={outerFill}
                          stroke={isSelected ? '#FFFFFF' : isHarmony ? '#FFB84D' : '#231C20'}
                          strokeWidth={isSelected ? 3.5 : isHarmony ? 2.5 : 1.5}
                          opacity={harmonyMode !== 'single' && !isHarmony ? 0.42 : 1}
                        />
                        {/* Middle Tint Ring */}
                        <path
                          d={describeAnnularWedge(240, 215, 92, 117, startAngle, endAngle)}
                          fill={tintFill}
                          stroke="#231C20"
                          strokeWidth="1"
                          opacity={harmonyMode !== 'single' && !isHarmony ? 0.38 : 0.96}
                        />
                        {/* Inner Shade Ring */}
                        <path
                          d={describeAnnularWedge(240, 215, 66, 91, startAngle, endAngle)}
                          fill={shadeFill}
                          stroke="#231C20"
                          strokeWidth="1"
                          opacity={harmonyMode !== 'single' && !isHarmony ? 0.38 : 0.96}
                        />

                        {/* Hue Name Label radiating cleanly outside ring */}
                        <text
                          x={labelPos.x}
                          y={labelPos.y + 4}
                          textAnchor={labelAnchor}
                          fill={
                            isSelected
                              ? '#FFB84D'
                              : isHarmony
                                ? '#FFFFFF'
                                : 'rgba(255,251,245,0.78)'
                          }
                          fontSize={isSelected ? '11.5' : '10.5'}
                          fontWeight={isSelected ? '700' : '500'}
                        >
                          {hue.short}
                        </text>
                      </g>
                    );
                  })}

                  {/* Warm vs. Cool Divider Axis Line (splits Red-Violet/Red on top & Yellow-Green/Green on bottom) */}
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
                          opacity="0.72"
                          pointerEvents="none"
                        />
                      );
                    })()}

                  {/* Harmony Geometric Connector Lines */}
                  {harmonyMode !== 'single' && harmonyIndices.length > 1 && (
                    <g pointerEvents="none">
                      {harmonyIndices.map((hi, i) => {
                        const nextHi = harmonyIndices[(i + 1) % harmonyIndices.length];
                        const pA = polarToCartesian(240, 215, 136, hi * 30);
                        const pB = polarToCartesian(240, 215, 136, nextHi * 30);
                        return (
                          <line
                            key={`${hi}-${nextHi}`}
                            x1={pA.x}
                            y1={pA.y}
                            x2={pB.x}
                            y2={pB.y}
                            stroke="#FFFFFF"
                            strokeWidth="2"
                            strokeDasharray={harmonyMode === 'analogous' ? '3 3' : undefined}
                            opacity="0.9"
                          />
                        );
                      })}
                      {harmonyIndices.map((hi) => {
                        const pt = polarToCartesian(240, 215, 136, hi * 30);
                        return (
                          <circle
                            key={`dot-${hi}`}
                            cx={pt.x}
                            cy={pt.y}
                            r="5.5"
                            fill="#FFFFFF"
                            stroke="#231C20"
                            strokeWidth="2"
                          />
                        );
                      })}
                    </g>
                  )}

                  {/* Center Live Swatch Preview */}
                  <circle
                    cx="240"
                    cy="215"
                    r="54"
                    fill={liveHex}
                    stroke="#FFFBF5"
                    strokeWidth="3"
                  />
                  <text
                    x="240"
                    y="211"
                    textAnchor="middle"
                    fill={getReadableText(liveHex)}
                    fontSize="13"
                    fontWeight="700"
                  >
                    {activeHue.name}
                  </text>
                  <text
                    x="240"
                    y="228"
                    textAnchor="middle"
                    fill={getReadableText(liveHex)}
                    fontSize="10"
                    opacity="0.85"
                  >
                    {activeHue.temp} · {liveHex}
                  </text>
                </svg>
              </div>

              {/* Harmony Mode Selector for Outfit Pairing */}
              <div className="w-full pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">
                  Color Harmony
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'single', label: 'Single Hue' },
                      { id: 'complementary', label: 'Complementary' },
                      { id: 'analogous', label: 'Analogous' },
                      { id: 'triadic', label: 'Triadic' },
                    ] as const
                  ).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setHarmonyMode(h.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                        harmonyMode === h.id
                          ? 'bg-[#FFFBF5] text-[#2E1A1F] font-semibold'
                          : 'bg-white/8 text-white/75 hover:bg-white/15'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 6 cols: Interactive 3 Dimensions Controls (Hue, Value, Chroma) */}
            <div
              className={`lg:col-span-6 rounded-2xl p-6 flex flex-col justify-between gap-5 ${
                isDarkStage
                  ? 'bg-[#28272B] border border-white/10 text-[#FFFBF5]'
                  : 'bg-white border border-foreground/10 text-foreground'
              }`}
            >
              <div className="space-y-5">
                {/* Active Color Readout */}
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-current/10">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-14 h-14 rounded-2xl shadow-md border border-black/10 shrink-0"
                      style={{ backgroundColor: liveHex }}
                    />
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D]">
                        The 3 Dimensions of Color
                      </div>
                      <h3 className="text-2xl font-semibold display-text leading-tight">
                        {activeHue.name}
                      </h3>
                      <div
                        className={`text-xs mt-0.5 ${
                          isDarkStage ? 'text-white/70' : 'text-foreground/65'
                        }`}
                      >
                        {activeHue.temp} Undertone · {activeHue.role} Hue ·{' '}
                        <span className="font-mono">{liveHex}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dimension 1: VALUE (Light <-> Dark) */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <label
                      htmlFor="wheel-value-slider"
                      className="text-xs font-semibold uppercase tracking-[0.16em]"
                    >
                      1 · Value (Light ↔ Dark)
                    </label>
                    <span className="text-xs font-medium text-[#B45309]">
                      {describeValueLevel(valueLevel)}
                    </span>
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
                  <div className="grid grid-cols-5 gap-1.5">
                    {valueStrip.map((step) => (
                      <button
                        key={step.label}
                        type="button"
                        onClick={() => setValueLevel(step.value)}
                        className="group rounded-lg overflow-hidden border border-black/10 text-left transition-transform hover:scale-[1.03]"
                        title={`Set Value to ${step.label}`}
                      >
                        <div className="h-8 w-full" style={{ backgroundColor: step.hex }} />
                        <div
                          className={`px-1.5 py-1 text-[10px] font-medium truncate ${
                            isDarkStage
                              ? 'bg-black/30 text-white/80'
                              : 'bg-[#FFFBF5] text-foreground/75'
                          }`}
                        >
                          {step.label}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dimension 2: CHROMA (Muted <-> Bright) */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <label
                      htmlFor="wheel-chroma-slider"
                      className="text-xs font-semibold uppercase tracking-[0.16em]"
                    >
                      2 · Chroma (Soft/Muted ↔ Bright/Clear)
                    </label>
                    <span className="text-xs font-medium text-[#006D77]">
                      {describeChromaLevel(chromaLevel)}
                    </span>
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
                  <div className="grid grid-cols-5 gap-1.5">
                    {chromaStrip.map((step) => (
                      <button
                        key={step.label}
                        type="button"
                        onClick={() => setChromaLevel(step.chroma)}
                        className="group rounded-lg overflow-hidden border border-black/10 text-left transition-transform hover:scale-[1.03]"
                        title={`Set Chroma to ${step.label}`}
                      >
                        <div className="h-8 w-full" style={{ backgroundColor: step.hex }} />
                        <div
                          className={`px-1.5 py-1 text-[10px] font-medium truncate ${
                            isDarkStage
                              ? 'bg-black/30 text-white/80'
                              : 'bg-[#FFFBF5] text-foreground/75'
                          }`}
                        >
                          {step.label}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Harmony Outfit Swatches when a harmony mode is active */}
                {harmonyMode !== 'single' && (
                  <div
                    className={`rounded-xl p-3.5 border space-y-2 ${
                      isDarkStage
                        ? 'bg-white/[0.04] border-white/10'
                        : 'bg-[#FFFBF5] border-foreground/10'
                    }`}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8B1538]">
                      {harmonyMode} Outfit Pairing Preview
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {harmonyIndices.map((hi) => {
                        const hObj = RYB_HUES[hi];
                        const hex = hslToHex(hObj.hslHue, chromaLevel, valueLevel);
                        return (
                          <div
                            key={hObj.name}
                            className="rounded-lg overflow-hidden border border-black/10"
                          >
                            <div className="h-9" style={{ backgroundColor: hex }} />
                            <div
                              className={`px-2 py-1 text-[10px] font-medium truncate ${
                                isDarkStage ? 'bg-black/30 text-white/85' : 'bg-white text-foreground'
                              }`}
                            >
                              {hObj.name}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Teaching Cue Card */}
              <div
                className={`rounded-xl px-4 py-3 text-xs leading-relaxed border ${
                  isDarkStage
                    ? 'bg-white/[0.04] border-white/10 text-white/80'
                    : 'bg-[#FFFBF5] border-foreground/10 text-foreground/75'
                }`}
              >
                <strong className={isDarkStage ? 'text-[#FFB84D]' : 'text-[#8B1538]'}>
                  Teaching Cue:
                </strong>{' '}
                Every color you wear has three dials — <strong>Hue</strong> (warm yellow base vs.
                cool blue base), <strong>Value</strong> (how light or dark), and{' '}
                <strong>Chroma</strong> (how soft/greyed or clear/bright). Your season matches the
                exact balance of light held in your skin, eyes, and hair.
              </div>
            </div>
          </div>

          {/* Bottom Full-Width Interactive Demo: "Same Color, 4 Seasons" */}
          <div
            className={`rounded-2xl p-5 sm:p-6 space-y-4 ${
              isDarkStage
                ? 'bg-[#28272B] border border-white/10 text-[#FFFBF5]'
                : 'bg-white border border-foreground/10 text-foreground'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D]">
                  <Sun aria-hidden="true" className="w-3.5 h-3.5" />
                  Live Demo · Same Color, Four Seasons
                </div>
                <p
                  className={`text-xs mt-0.5 ${
                    isDarkStage ? 'text-white/75' : 'text-foreground/70'
                  }`}
                >
                  {activeFourSeasonDemo.insight}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SAME_COLOR_FOUR_SEASONS.map((demo) => {
                  const active = demo.id === activeFourSeasonDemo.id;
                  return (
                    <button
                      key={demo.id}
                      type="button"
                      onClick={() => setActiveFourSeasonId(demo.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'border-[#8B1538] bg-[#8B1538] text-white'
                          : isDarkStage
                            ? 'border-white/15 bg-white/5 text-white/75 hover:text-white'
                            : 'border-foreground/15 bg-[#FFFBF5] text-foreground/75 hover:border-[#8B1538]'
                      }`}
                    >
                      {demo.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              {activeFourSeasonDemo.seasons.map((s) => (
                <div
                  key={s.season}
                  className={`rounded-2xl overflow-hidden border ${
                    isDarkStage ? 'border-white/12 bg-black/25' : 'border-foreground/10 bg-[#FFFBF5]'
                  }`}
                >
                  <div
                    className="h-24 sm:h-28 w-full flex items-end justify-between p-3"
                    style={{ backgroundColor: s.hex }}
                  >
                    <span
                      className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md"
                      style={{
                        color: getReadableText(s.hex),
                        backgroundColor:
                          getReadableText(s.hex) === '#2E1A1F'
                            ? 'rgba(255,255,255,0.45)'
                            : 'rgba(0,0,0,0.28)',
                      }}
                    >
                      {s.season}
                    </span>
                  </div>
                  <div className="p-3">
                    <div className="text-sm font-semibold">{s.name}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        isDarkStage ? 'text-white/65' : 'text-foreground/65'
                      }`}
                    >
                      {s.traits}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODE 2: INTERACTIVE 12-SEASON CHROMATIC FLOW WHEEL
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
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FFB84D]">
                  12-Season Color Flow Wheel
                </div>
                <p className="text-xs text-white/70 mt-0.5">
                  Click any season to compare traits and see how neighboring sister seasons connect.
                </p>
              </div>
              {inspectSeasonSlug && (
                <button
                  type="button"
                  onClick={() => {
                    setInspectSeasonSlug(null);
                    setRevealClientType(false);
                  }}
                  className="px-2.5 py-1 rounded-lg border border-white/15 bg-white/5 text-[11px] text-white/75 hover:text-white"
                >
                  Clear Selection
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
                {/* 4 Cardinal Dimension Poles placed cleanly outside the ring in open corridors */}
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

                {/* 12 Seasonal Wedges (3 concentric signature swatch arcs per season!) */}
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

                  // Outward hemisphere text anchoring keeps all 12 full names cleanly outside the r=160 ring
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
                      {/* Outer Swatch Band */}
                      <path
                        d={describeAnnularWedge(290, 255, 130, 160, startAngle + 0.9, endAngle - 0.9)}
                        fill={c0}
                        opacity={isDimmed ? 0.34 : 1}
                      />
                      {/* Middle Swatch Band */}
                      <path
                        d={describeAnnularWedge(290, 255, 102, 129, startAngle + 0.9, endAngle - 0.9)}
                        fill={c1}
                        opacity={isDimmed ? 0.34 : 1}
                      />
                      {/* Inner Swatch Band */}
                      <path
                        d={describeAnnularWedge(290, 255, 74, 101, startAngle + 0.9, endAngle - 0.9)}
                        fill={c2}
                        opacity={isDimmed ? 0.34 : 1}
                      />

                      {/* Highlight Outline for Selected / Client / Sister Season */}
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

                      {/* Full Unabbreviated Season Label radiating outward */}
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

                {/* Center Hub */}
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

            {/* Subtle Legend */}
            <div className="w-full pt-3 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] text-white/70">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-white inline-block" /> Selected Season
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-[#2EC4B6] inline-block" />{' '}
                Sister Season (Neighboring Flow)
              </span>
              {revealClientType && assignedSeason && (
                <span className="inline-flex items-center gap-1.5 text-[#FFB84D]">
                  <span className="w-3 h-0.5 bg-[#FFB84D] inline-block" /> Client&apos;s Assigned Type
                </span>
              )}
            </div>
          </div>

          {/* Right 5 cols: Selected Season Teaching Card */}
          <div
            className={`lg:col-span-5 rounded-2xl p-6 flex flex-col justify-between gap-5 ${
              isDarkStage
                ? 'bg-[#28272B] border border-white/10 text-[#FFFBF5]'
                : 'bg-white border border-foreground/10 text-foreground'
            }`}
          >
            {displayedSeason ? (
              <div className="space-y-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C83E4D]">
                      {displayedSeason.family} Family · {displayedSeason.primaryTrait} &amp;{' '}
                      {displayedSeason.secondaryTrait}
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
                      isDarkStage ? 'text-white/80' : 'text-foreground/75'
                    }`}
                    style={{ fontFamily: 'Cormorant Garamond, serif' }}
                  >
                    {displayedSeason.tagline}
                  </p>
                </div>

                {/* 5-Swatch Preview Strip */}
                <div className="grid grid-cols-5 h-12 rounded-xl overflow-hidden border border-black/10">
                  {displayedSeason.previewHexes.map((hex) => (
                    <div key={hex} style={{ backgroundColor: hex }} title={hex} />
                  ))}
                </div>

                <p
                  className={`text-sm leading-relaxed ${
                    isDarkStage ? 'text-white/85' : 'text-foreground/80'
                  }`}
                >
                  {displayedSeason.summary}
                </p>

                {/* 3 Dimension Bars */}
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
                      label: 'Depth (Value)',
                      left: 'Dark',
                      right: 'Light',
                      val: displayedSeason.dimensions.value,
                      text: displayedSeason.dimensions.valueLabel,
                    },
                    {
                      label: 'Clarity (Chroma)',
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

                {/* Sister Season Jump Button */}
                <div
                  className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
                    isDarkStage
                      ? 'bg-white/[0.05] border-white/10'
                      : 'bg-[#FFFBF5] border-foreground/10'
                  }`}
                >
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#006D77]">
                      Sister Season (Flows Toward)
                    </div>
                    <div className="text-sm font-semibold mt-0.5">
                      {displayedSeason.sisterSeason.name}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectSeasonSlug(displayedSeason.sisterSeason.slug)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#006D77] hover:bg-[#005860] text-white text-xs font-semibold transition-colors"
                  >
                    Compare
                    <ArrowRight aria-hidden="true" className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="my-auto py-8 text-center space-y-4">
                <div className="w-12 h-12 mx-auto rounded-full bg-[#8B1538]/12 text-[#8B1538] flex items-center justify-center">
                  <Compass aria-hidden="true" className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-medium display-text">
                  How the 12 Seasons Flow Together
                </h3>
                <p
                  className={`text-sm leading-relaxed max-w-sm mx-auto ${
                    isDarkStage ? 'text-white/75' : 'text-foreground/75'
                  }`}
                >
                  Click any slice on the wheel to explain how the four core seasons (Spring,
                  Summer, Autumn, Winter) blend seamlessly into twelve nuanced palettes — with
                  neighboring sister seasons sharing a primary trait.
                </p>
                <div className="grid grid-cols-2 gap-2 pt-2 text-left text-xs">
                  {(['true-spring', 'true-summer', 'true-autumn', 'true-winter'] as const)
                    .map((slug) => getColorTypeBySlug(slug))
                    .filter((t): t is ColorTypeData => Boolean(t))
                    .map((sample) => (
                    <button
                      key={sample.slug}
                      type="button"
                      onClick={() => setInspectSeasonSlug(sample.slug)}
                      className={`px-3 py-2 rounded-xl border transition-colors ${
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

            {!presentationMode && (
              <button
                type="button"
                onClick={onGoToColorDemos}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-xs font-semibold uppercase tracking-wider shadow-xs transition-all"
              >
                <Sparkles aria-hidden="true" className="w-3.5 h-3.5" />
                Next Step: Run Client Color Demos
                <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (presentationMode) {
    return (
      <div className="fixed inset-0 z-[100] bg-[#1A181B] text-[#FFFBF5] overflow-y-auto p-5 sm:p-8 flex items-start justify-center">
        {content}
      </div>
    );
  }

  return content;
}
