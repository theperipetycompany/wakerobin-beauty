import { useEffect, useId, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  Columns2,
  Columns4,
  Grid2x2,
  Heart,
  Images,
  Maximize2,
  Minimize2,
  Palette,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  COLOR_TYPES,
  SEASON_FAMILIES,
  getColorTypeBySlug,
  getColorTypesByFamily,
  type ColorTypeData,
  type PaletteSwatch,
} from '@/data/colorTypes';
import type { ClientPhotoSlot, PowerSwatch } from '@/data/sheetDefaults';

export interface DrapeOption {
  name: string;
  hex: string;
  subtitle?: string;
  metallicGradient?: string;
  metallicStops?: Array<{ offset: string; color: string }>;
}

interface DiagnosticPair {
  label: string;
  left: DrapeOption;
  right: DrapeOption;
}

interface QuadTest {
  label: string;
  drapes: [DrapeOption, DrapeOption, DrapeOption, DrapeOption];
}

interface PhotoFraming {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

type DemoMode = 'intake' | 'compare' | 'quad' | 'palette' | 'full-palette';
type PaletteBarSubset = 'all' | 'colors' | 'neutrals';

function getSeasonPaletteBars(
  season: ColorTypeData,
  subset: PaletteBarSubset,
): Array<PaletteSwatch & { group: string }> {
  const light = season.palette.lightNeutrals.map((c) => ({ ...c, group: 'Light Neutral' }));
  const sig = season.palette.signatureColors.map((c) => ({ ...c, group: 'Signature' }));
  const acc = season.palette.accents.map((c) => ({ ...c, group: 'Accent' }));
  const dark = season.palette.darkNeutrals.map((c) => ({ ...c, group: 'Dark Neutral' }));

  if (subset === 'colors') return [...sig, ...acc];
  if (subset === 'neutrals') return [...light, ...dark];
  return [...light, ...sig, ...acc, ...dark];
}

const DEFAULT_FRAMING: PhotoFraming = { zoom: 1.12, offsetX: 0, offsetY: -6 };

const METALLIC_DRAPES: DrapeOption[] = [
  {
    name: 'Polished Yellow Gold',
    hex: '#D4AF37',
    subtitle: 'Warm · Bright',
    metallicGradient:
      'linear-gradient(135deg, #B8860B 0%, #F5D76E 28%, #D4AF37 52%, #FFF0A8 74%, #9E7316 100%)',
    metallicStops: [
      { offset: '0%', color: '#B8860B' },
      { offset: '28%', color: '#F5D76E' },
      { offset: '52%', color: '#D4AF37' },
      { offset: '74%', color: '#FFF0A8' },
      { offset: '100%', color: '#9E7316' },
    ],
  },
  {
    name: 'Champagne Gold',
    hex: '#E5CFA0',
    subtitle: 'Light · Warm-Neutral',
    metallicGradient:
      'linear-gradient(135deg, #C7B082 0%, #F7EAD0 32%, #DFC89A 58%, #FFF7E6 80%, #B89F71 100%)',
    metallicStops: [
      { offset: '0%', color: '#C7B082' },
      { offset: '32%', color: '#F7EAD0' },
      { offset: '58%', color: '#DFC89A' },
      { offset: '80%', color: '#FFF7E6' },
      { offset: '100%', color: '#B89F71' },
    ],
  },
  {
    name: 'Rose Gold',
    hex: '#D99B8C',
    subtitle: 'Soft · Warm-Pink',
    metallicGradient:
      'linear-gradient(135deg, #B57367 0%, #F2C6BA 30%, #D99B8C 55%, #FCE2DA 78%, #A36458 100%)',
    metallicStops: [
      { offset: '0%', color: '#B57367' },
      { offset: '30%', color: '#F2C6BA' },
      { offset: '55%', color: '#D99B8C' },
      { offset: '78%', color: '#FCE2DA' },
      { offset: '100%', color: '#A36458' },
    ],
  },
  {
    name: 'Antique Bronze',
    hex: '#8C6239',
    subtitle: 'Warm · Rich',
    metallicGradient:
      'linear-gradient(135deg, #5E3F22 0%, #BA8D5C 32%, #8C6239 58%, #CFA67A 80%, #52351A 100%)',
    metallicStops: [
      { offset: '0%', color: '#5E3F22' },
      { offset: '32%', color: '#BA8D5C' },
      { offset: '58%', color: '#8C6239' },
      { offset: '80%', color: '#CFA67A' },
      { offset: '100%', color: '#52351A' },
    ],
  },
  {
    name: 'Polished Silver',
    hex: '#D4D9DF',
    subtitle: 'Cool · Bright',
    metallicGradient:
      'linear-gradient(135deg, #98A0AA 0%, #EEF2F6 30%, #C8CFD8 54%, #FFFFFF 76%, #88919C 100%)',
    metallicStops: [
      { offset: '0%', color: '#98A0AA' },
      { offset: '30%', color: '#EEF2F6' },
      { offset: '54%', color: '#C8CFD8' },
      { offset: '76%', color: '#FFFFFF' },
      { offset: '100%', color: '#88919C' },
    ],
  },
  {
    name: 'Brushed Pewter',
    hex: '#9398A1',
    subtitle: 'Cool · Muted',
    metallicGradient:
      'linear-gradient(135deg, #6E737D 0%, #BFC4CC 35%, #8C929C 60%, #CFD4DC 82%, #636872 100%)',
    metallicStops: [
      { offset: '0%', color: '#6E737D' },
      { offset: '35%', color: '#BFC4CC' },
      { offset: '60%', color: '#8C929C' },
      { offset: '82%', color: '#CFD4DC' },
      { offset: '100%', color: '#636872' },
    ],
  },
  {
    name: 'Icy Platinum',
    hex: '#E4E9F0',
    subtitle: 'Pure Cool · Crisp',
    metallicGradient:
      'linear-gradient(135deg, #AEB7C4 0%, #F6F9FC 32%, #D7DFE8 55%, #FFFFFF 78%, #9AA4B3 100%)',
    metallicStops: [
      { offset: '0%', color: '#AEB7C4' },
      { offset: '32%', color: '#F6F9FC' },
      { offset: '55%', color: '#D7DFE8' },
      { offset: '78%', color: '#FFFFFF' },
      { offset: '100%', color: '#9AA4B3' },
    ],
  },
];

const DIAGNOSTIC_TESTS: Record<string, { title: string; pairs: DiagnosticPair[] }> = {
  'warm-cool': {
    title: 'Warm vs. Cool',
    pairs: [
      {
        label: 'Coral vs. Raspberry',
        left: { name: 'Warm Coral', hex: '#F06449', subtitle: 'Warm (Spring)' },
        right: { name: 'Cool Raspberry', hex: '#B95B7F', subtitle: 'Cool (Summer)' },
      },
      {
        label: 'Camel vs. Silver Grey',
        left: { name: 'Golden Camel', hex: '#CFA876', subtitle: 'Warm (Autumn)' },
        right: { name: 'Silver Grey', hex: '#C8D0DB', subtitle: 'Cool (Summer/Winter)' },
      },
      {
        label: 'Warm Ivory vs. Optic White',
        left: { name: 'Warm Cream', hex: '#FAF3E3', subtitle: 'Warm Neutral' },
        right: { name: 'Optical White', hex: '#FFFFFF', subtitle: 'Cool Neutral' },
      },
      {
        label: 'Olive vs. Spruce Teal',
        left: { name: 'Olive Leaf', hex: '#556B2F', subtitle: 'Warm (Autumn)' },
        right: { name: 'Spruce Teal', hex: '#558B87', subtitle: 'Cool (Summer)' },
      },
    ],
  },
  metals: {
    title: 'Gold vs. Silver',
    pairs: [
      {
        label: 'Yellow Gold vs. Polished Silver',
        left: METALLIC_DRAPES[0],
        right: METALLIC_DRAPES[4],
      },
      {
        label: 'Champagne Gold vs. Icy Platinum',
        left: METALLIC_DRAPES[1],
        right: METALLIC_DRAPES[6],
      },
      {
        label: 'Rose Gold vs. Brushed Pewter',
        left: METALLIC_DRAPES[2],
        right: METALLIC_DRAPES[5],
      },
      {
        label: 'Antique Bronze vs. Brushed Pewter',
        left: METALLIC_DRAPES[3],
        right: METALLIC_DRAPES[5],
      },
    ],
  },
  'light-dark': {
    title: 'Light vs. Dark',
    pairs: [
      {
        label: 'Powder Blue vs. Midnight Navy',
        left: { name: 'Powder Blue', hex: '#9CC4E4', subtitle: 'Light Cool' },
        right: { name: 'Midnight Navy', hex: '#141D38', subtitle: 'Dark Cool' },
      },
      {
        label: 'Warm Peach vs. Oxblood',
        left: { name: 'Warm Peach', hex: '#FFAD87', subtitle: 'Light Warm' },
        right: { name: 'Oxblood Burgundy', hex: '#7A102B', subtitle: 'Dark Cool' },
      },
      {
        label: 'Light Camel vs. Espresso',
        left: { name: 'Light Camel', hex: '#E3CFAF', subtitle: 'Light Warm' },
        right: { name: 'Dark Chocolate', hex: '#3B281E', subtitle: 'Dark Warm' },
      },
    ],
  },
  'muted-bright': {
    title: 'Muted vs. Bright',
    pairs: [
      {
        label: 'Dusty Mauve vs. Electric Magenta',
        left: { name: 'Dusty Mauve', hex: '#C898A3', subtitle: 'Muted Cool' },
        right: { name: 'Electric Magenta', hex: '#E6005C', subtitle: 'Bright Cool' },
      },
      {
        label: 'Soft Sage vs. Vivid Emerald',
        left: { name: 'Soft Sage', hex: '#9FA67B', subtitle: 'Muted Warm' },
        right: { name: 'Vivid Emerald', hex: '#00C47D', subtitle: 'Bright Warm' },
      },
      {
        label: 'Slate Blue vs. Cobalt Blue',
        left: { name: 'Slate Blue', hex: '#8397AA', subtitle: 'Muted Cool' },
        right: { name: 'Cobalt Blue', hex: '#0052CC', subtitle: 'Bright Cool' },
      },
    ],
  },
  blacks: {
    title: 'Black vs. Soft Darks',
    pairs: [
      {
        label: 'True Black vs. Soft Navy',
        left: { name: 'True Black', hex: '#0A0B0E', subtitle: 'Winter Black' },
        right: { name: 'Soft Navy', hex: '#4B586E', subtitle: 'Summer Dark' },
      },
      {
        label: 'True Black vs. Cool Charcoal',
        left: { name: 'True Black', hex: '#0A0B0E', subtitle: 'Winter Black' },
        right: { name: 'Cool Charcoal', hex: '#545963', subtitle: 'Soft Cool Dark' },
      },
      {
        label: 'True Black vs. Rich Chocolate',
        left: { name: 'True Black', hex: '#0A0B0E', subtitle: 'Winter Black' },
        right: { name: 'Rich Chocolate', hex: '#4E3524', subtitle: 'Autumn Dark' },
      },
      {
        label: 'True Black vs. Warm Espresso',
        left: { name: 'True Black', hex: '#0A0B0E', subtitle: 'Winter Black' },
        right: { name: 'Espresso Black', hex: '#2B231D', subtitle: 'Dark Autumn' },
      },
    ],
  },
};

const FOUR_SEASON_QUADS: QuadTest[] = [
  {
    label: 'Reds',
    drapes: [
      { name: 'Poppy Red', hex: '#E63F32', subtitle: 'Spring' },
      { name: 'Cool Raspberry', hex: '#B95B7F', subtitle: 'Summer' },
      { name: 'Terracotta Rust', hex: '#B83B28', subtitle: 'Autumn' },
      { name: 'True Blue-Red', hex: '#C80036', subtitle: 'Winter' },
    ],
  },
  {
    label: 'Blues',
    drapes: [
      { name: 'Bright Turquoise', hex: '#2BB5A3', subtitle: 'Spring' },
      { name: 'Wedgewood Blue', hex: '#7297BC', subtitle: 'Summer' },
      { name: 'Autumn Teal', hex: '#2F7A78', subtitle: 'Autumn' },
      { name: 'Royal Blue', hex: '#1646A8', subtitle: 'Winter' },
    ],
  },
  {
    label: 'Greens',
    drapes: [
      { name: 'Kelly Green', hex: '#6CB83F', subtitle: 'Spring' },
      { name: 'Cool Sage', hex: '#7AA396', subtitle: 'Summer' },
      { name: 'Olive Leaf', hex: '#556B2F', subtitle: 'Autumn' },
      { name: 'Emerald Pine', hex: '#007A5E', subtitle: 'Winter' },
    ],
  },
  {
    label: 'Neutrals',
    drapes: [
      { name: 'Warm Camel', hex: '#E4C393', subtitle: 'Spring' },
      { name: 'Cool Silver', hex: '#C9CED6', subtitle: 'Summer' },
      { name: 'Rich Chocolate', hex: '#4E3524', subtitle: 'Autumn' },
      { name: 'Jet Black', hex: '#0A0B0E', subtitle: 'Winter' },
    ],
  },
];

// Smooth C1-continuous salon draping cape path (400x220)
const CAPE_PATH =
  'M 0,24 C 36,12 78,6 118,12 C 146,16 164,54 200,54 C 236,54 254,16 282,12 C 322,6 364,12 400,24 L 400,220 L 0,220 Z';
const CAPE_NECKLINE_CURVE =
  'M 0,24 C 36,12 78,6 118,12 C 146,16 164,54 200,54 C 236,54 254,16 282,12 C 322,6 364,12 400,24';

function formatHairBadge(status?: string, detail?: string): string | null {
  if (!status) return null;
  if (status === 'natural') return 'Hair: Natural color';
  if (status === 'colored') {
    return detail ? `Hair: Dyed (Natural: ${detail})` : 'Hair: Dyed / Highlighted';
  }
  if (status === 'grey') {
    return detail ? `Hair: Grey/Silver (Before: ${detail})` : 'Hair: Naturally Grey / Silver';
  }
  return null;
}

interface DrapeFrameProps {
  photoUrl: string;
  drape: DrapeOption;
  drapeStyle: 'collar' | 'frame';
  zoom: number;
  offsetX: number;
  offsetY: number;
  compact?: boolean;
  isInPowerFive?: boolean;
  onTogglePowerFive?: () => void;
}

function DrapeFrame({
  photoUrl,
  drape,
  drapeStyle,
  zoom,
  offsetX,
  offsetY,
  compact = false,
  isInPowerFive = false,
  onTogglePowerFive,
}: DrapeFrameProps) {
  const uid = useId().replace(/:/g, '');
  const fillStyle: React.CSSProperties = drape.metallicGradient
    ? { background: drape.metallicGradient }
    : { backgroundColor: drape.hex };

  return (
    <div className="relative rounded-2xl overflow-hidden ring-1 ring-white/15 shadow-lg select-none">
      <div
        className={`relative w-full overflow-hidden ${compact ? 'aspect-[4/4.6]' : 'aspect-[4/4.8]'}`}
        style={drapeStyle === 'frame' ? fillStyle : { backgroundColor: '#D6D8DC' }}
      >
        {drapeStyle === 'frame' ? (
          <div className="absolute inset-0 flex items-center justify-center p-[11%]">
            <div className="relative w-full h-full rounded-[46%] overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.22)]">
              <img
                src={photoUrl}
                alt="Client portrait for color demo"
                draggable={false}
                className="w-full h-full object-cover"
                style={{
                  transform: `translate(${offsetX}%, ${offsetY}%) scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
              />
            </div>
          </div>
        ) : (
          <>
            <img
              src={photoUrl}
              alt="Client portrait for color demo"
              draggable={false}
              className="w-full h-full object-cover"
              style={{
                transform: `translate(${offsetX}%, ${offsetY}%) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
            />

            <svg
              aria-hidden="true"
              viewBox="0 0 400 220"
              preserveAspectRatio="none"
              className="absolute inset-x-0 bottom-0 w-full h-[47%] pointer-events-none"
            >
              <defs>
                {drape.metallicStops && (
                  <linearGradient id={`metal-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    {drape.metallicStops.map((s) => (
                      <stop key={s.offset} offset={s.offset} stopColor={s.color} />
                    ))}
                  </linearGradient>
                )}
                <linearGradient id={`folds-${uid}`} x1="0%" y1="0%" x2="100%" y2="15%">
                  <stop offset="0%" stopColor="#000000" stopOpacity="0.16" />
                  <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.14" />
                  <stop offset="36%" stopColor="#000000" stopOpacity="0.08" />
                  <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.13" />
                  <stop offset="72%" stopColor="#000000" stopOpacity="0.12" />
                  <stop offset="88%" stopColor="#FFFFFF" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
                </linearGradient>
                <radialGradient id={`chin-${uid}`} cx="50%" cy="18%" r="44%">
                  <stop offset="0%" stopColor="#000000" stopOpacity="0.28" />
                  <stop offset="55%" stopColor="#000000" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>
              </defs>

              <path
                d={CAPE_PATH}
                fill={drape.metallicStops ? `url(#metal-${uid})` : drape.hex}
              />
              <path
                d={CAPE_PATH}
                fill={`url(#folds-${uid})`}
                opacity={drape.metallicStops ? 0.55 : 0.9}
              />
              <path d={CAPE_PATH} fill={`url(#chin-${uid})`} />
              <path
                d={CAPE_NECKLINE_CURVE}
                fill="none"
                stroke="rgba(0,0,0,0.18)"
                strokeWidth="2.5"
              />
            </svg>
          </>
        )}

        {onTogglePowerFive && !drape.metallicGradient && (
          <button
            type="button"
            onClick={onTogglePowerFive}
            title={isInPowerFive ? 'Remove from Power 5' : 'Save to Power 5'}
            className={`absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium backdrop-blur-sm transition-all ${
              isInPowerFive
                ? 'bg-[#8B1538] text-white shadow-md'
                : 'bg-[#1F1A1D]/75 text-white/90 hover:bg-[#8B1538]'
            }`}
          >
            <Heart
              aria-hidden="true"
              className={`w-3.5 h-3.5 ${isInPowerFive ? 'fill-current' : ''}`}
            />
            {!compact && (isInPowerFive ? 'In Power 5' : 'Power 5')}
          </button>
        )}
      </div>

      <div className="bg-[#231D20] text-[#FFFBF5] px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-5 h-5 rounded-full shrink-0 border border-white/25"
            style={fillStyle}
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{drape.name}</div>
            {drape.subtitle && (
              <div className="text-[11px] text-[#FFFBF5]/65 truncate">{drape.subtitle}</div>
            )}
          </div>
        </div>
        <span className="text-[11px] font-mono text-[#FFFBF5]/60 shrink-0 uppercase">
          {drape.hex}
        </span>
      </div>
    </div>
  );
}

interface FullPaletteDrapeFrameProps {
  photoUrl: string;
  season: ColorTypeData;
  subset: PaletteBarSubset;
  drapeStyle: 'collar' | 'frame';
  zoom: number;
  offsetX: number;
  offsetY: number;
  isAssigned?: boolean;
}

function FullPaletteDrapeFrame({
  photoUrl,
  season,
  subset,
  drapeStyle,
  zoom,
  offsetX,
  offsetY,
  isAssigned = false,
}: FullPaletteDrapeFrameProps) {
  const uid = useId().replace(/:/g, '');
  const [hoveredBar, setHoveredBar] = useState<(PaletteSwatch & { group: string }) | null>(null);
  const bars = useMemo(() => getSeasonPaletteBars(season, subset), [season, subset]);
  const barWidth = 400 / Math.max(bars.length, 1);

  const subsetLabel =
    subset === 'colors'
      ? `Colors Only · ${bars.length} bars`
      : subset === 'neutrals'
        ? `Neutrals Only · ${bars.length} bars`
        : `Full Palette · ${bars.length} colors`;

  return (
    <div className="relative rounded-2xl overflow-hidden ring-1 ring-white/15 shadow-lg select-none">
      <div
        className="relative w-full overflow-hidden aspect-[4/4.8]"
        style={{ backgroundColor: '#D6D8DC' }}
      >
        {drapeStyle === 'frame' ? (
          <>
            {/* Edge-to-edge full-season vertical color bars behind portrait */}
            <div className="absolute inset-0 flex w-full h-full" aria-hidden="true">
              {bars.map((bar, idx) => (
                <div
                  key={`${bar.hex}-${idx}`}
                  className="flex-1 h-full"
                  style={{ backgroundColor: bar.hex }}
                />
              ))}
            </div>

            <div className="absolute inset-0 flex items-center justify-center p-[11%]">
              <div className="relative w-full h-full rounded-[46%] overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.28)] ring-2 ring-black/10">
                <img
                  src={photoUrl}
                  alt={`Client portrait framed by ${season.name} full palette`}
                  draggable={false}
                  className="w-full h-full object-cover"
                  style={{
                    transform: `translate(${offsetX}%, ${offsetY}%) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <img
              src={photoUrl}
              alt={`Client portrait draped with ${season.name} full palette`}
              draggable={false}
              className="w-full h-full object-cover"
              style={{
                transform: `translate(${offsetX}%, ${offsetY}%) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
            />

            <svg
              aria-hidden="true"
              viewBox="0 0 400 220"
              preserveAspectRatio="none"
              className="absolute inset-x-0 bottom-0 w-full h-[47%] pointer-events-none"
            >
              <defs>
                <clipPath id={`fp-clip-${uid}`}>
                  <path d={CAPE_PATH} />
                </clipPath>
                <linearGradient id={`fp-folds-${uid}`} x1="0%" y1="0%" x2="100%" y2="15%">
                  <stop offset="0%" stopColor="#000000" stopOpacity="0.14" />
                  <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.1" />
                  <stop offset="36%" stopColor="#000000" stopOpacity="0.06" />
                  <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.1" />
                  <stop offset="72%" stopColor="#000000" stopOpacity="0.1" />
                  <stop offset="88%" stopColor="#FFFFFF" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
                </linearGradient>
                <radialGradient id={`fp-chin-${uid}`} cx="50%" cy="18%" r="44%">
                  <stop offset="0%" stopColor="#000000" stopOpacity="0.26" />
                  <stop offset="55%" stopColor="#000000" stopOpacity="0.07" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>
              </defs>

              <g clipPath={`url(#fp-clip-${uid})`}>
                {bars.map((bar, idx) => (
                  <rect
                    key={`${bar.hex}-${idx}`}
                    x={idx * barWidth}
                    y={0}
                    width={barWidth + 0.5}
                    height={220}
                    fill={bar.hex}
                  />
                ))}
              </g>
              <path d={CAPE_PATH} fill={`url(#fp-folds-${uid})`} opacity={0.55} />
              <path d={CAPE_PATH} fill={`url(#fp-chin-${uid})`} />
              <path
                d={CAPE_NECKLINE_CURVE}
                fill="none"
                stroke="rgba(0,0,0,0.2)"
                strokeWidth="2.5"
              />
            </svg>
          </>
        )}

        {isAssigned && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2E1A1F]/85 text-[#FFB84D] text-[10px] font-semibold uppercase tracking-wider backdrop-blur-xs">
            <Check aria-hidden="true" className="w-3 h-3" />
            Assigned Type
          </span>
        )}
      </div>

      {/* Interactive thin vertical-bar swatch strip for inspecting individual hues */}
      <div
        className="flex h-3 w-full bg-[#1C1719]"
        onMouseLeave={() => setHoveredBar(null)}
        aria-label={`${season.name} palette color strip`}
      >
        {bars.map((bar, idx) => (
          <button
            key={`strip-${bar.hex}-${idx}`}
            type="button"
            onMouseEnter={() => setHoveredBar(bar)}
            onFocus={() => setHoveredBar(bar)}
            title={`${bar.name} (${bar.hex})`}
            aria-label={`${bar.name} ${bar.hex}`}
            className="flex-1 h-full transition-transform hover:scale-y-125 focus:outline-none"
            style={{ backgroundColor: bar.hex }}
          />
        ))}
      </div>

      <div className="bg-[#231D20] text-[#FFFBF5] px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold truncate">{season.name}</div>
          <div className="text-[11px] text-[#FFFBF5]/65 truncate">
            {hoveredBar
              ? `${hoveredBar.name} · ${hoveredBar.group}`
              : `${season.primaryTrait} · ${season.secondaryTrait}`}
          </div>
        </div>
        <span className="text-[11px] font-mono text-[#FFFBF5]/60 shrink-0 uppercase">
          {hoveredBar ? hoveredBar.hex : subsetLabel}
        </span>
      </div>
    </div>
  );
}

interface VirtualDrapingRoomProps {
  isActive?: boolean;
  /** Unique ID of the active client session/draft so intake resets cleanly when opening a new client */
  clientSessionKey: string;
  clientName: string;
  onClientNameChange?: (name: string) => void;
  isManualClient?: boolean;
  naturalHairStatus?: string;
  naturalHairDetail?: string;
  clientNotes?: string;
  photos: ClientPhotoSlot[];
  activePhotoIndex: number;
  onSelectPhotoIndex: (idx: number) => void;
  onUploadPhotos: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemovePhoto: (idx: number) => void;
  onUseDemoPhoto: () => void;
  onGoToSchedule: () => void;
  onRequestBetterPhotos?: () => void;
  /** Empty string ('') means untyped — never pre-load a default season */
  seasonSlug: string;
  onAssignSeason: (slug: string) => void;
  onClearSeason: () => void;
  onGoToBuildProfile: () => void;
  powerFive: PowerSwatch[];
  onTogglePowerColor: (swatch: { name: string; hex: string }) => void;
}

export function VirtualDrapingRoom({
  isActive = true,
  clientSessionKey,
  clientName,
  onClientNameChange,
  isManualClient = false,
  naturalHairStatus,
  naturalHairDetail,
  clientNotes,
  photos,
  activePhotoIndex,
  onSelectPhotoIndex,
  onUploadPhotos,
  onRemovePhoto,
  onUseDemoPhoto,
  onGoToSchedule,
  onRequestBetterPhotos,
  seasonSlug,
  onAssignSeason,
  onClearSeason,
  onGoToBuildProfile,
  powerFive,
  onTogglePowerColor,
}: VirtualDrapingRoomProps) {
  const assignedSeason = seasonSlug ? getColorTypeBySlug(seasonSlug) ?? null : null;
  const assignedSister = assignedSeason
    ? getColorTypeBySlug(assignedSeason.sisterSeason.slug) ?? null
    : null;

  const activePhoto = photos[activePhotoIndex] ?? photos[0] ?? null;
  const photoUrl = activePhoto?.url ?? null;

  const [mode, setMode] = useState<DemoMode>(() => (photos.length > 1 ? 'intake' : 'compare'));
  const [drapeStyle, setDrapeStyle] = useState<'collar' | 'frame'>('collar');
  const [showAdjust, setShowAdjust] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);

  // Per-photo framing alignment memory so switching between Photos 1, 2, and 3 stays aligned
  const [framingById, setFramingById] = useState<Record<string, PhotoFraming>>({});
  const currentFraming: PhotoFraming = activePhoto
    ? framingById[activePhoto.id] ??
      (activePhoto.shortLabel === 'Close-Up'
        ? { zoom: 1.02, offsetX: 0, offsetY: -2 }
        : DEFAULT_FRAMING)
    : DEFAULT_FRAMING;

  const updateCurrentFraming = (patch: Partial<PhotoFraming>) => {
    if (!activePhoto) return;
    setFramingById((prev) => ({
      ...prev,
      [activePhoto.id]: { ...currentFraming, ...patch },
    }));
  };

  // Mode: Compare (A/B) state
  const [activeTestKey, setActiveTestKey] = useState<string>('warm-cool');
  const [pairIdx, setPairIdx] = useState(0);

  // Mode: Try Palette & Full Palette state — NEVER defaults to a season until Chiara chooses one (or client is already typed)
  const [paletteSource, setPaletteSource] = useState<string>(seasonSlug || '');
  const [paletteIdx, setPaletteIdx] = useState(0);
  const [paletteBarSubset, setPaletteBarSubset] = useState<PaletteBarSubset>('all');
  const [fullPaletteCompare, setFullPaletteCompare] = useState(false);
  const [comparePaletteSlug, setComparePaletteSlug] = useState<string>('');

  // Mode: 4-Season state
  const [quadIdx, setQuadIdx] = useState(0);

  // Reset unbiased view when a brand-new client session is opened
  useEffect(() => {
    setShowTypePicker(false);
    setShowAdjust(false);
    setActiveTestKey('warm-cool');
    setPairIdx(0);
    setPaletteSource(seasonSlug || '');
    setPaletteIdx(0);
    setPaletteBarSubset('all');
    setFullPaletteCompare(false);
    setComparePaletteSlug('');
    if (!seasonSlug && photos.length >= 2) {
      setMode('intake');
    } else if (photos.length > 0 && mode === 'intake' && photos.length < 2) {
      setMode('compare');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientSessionKey]);

  // Keep palette source aligned when Chiara explicitly assigns or clears a type
  useEffect(() => {
    if (seasonSlug) {
      setPaletteSource(seasonSlug);
      setPaletteIdx(0);
    } else {
      setPaletteSource('');
      setPaletteIdx(0);
      setFullPaletteCompare(false);
      setComparePaletteSlug('');
      setActiveTestKey((cur) => (cur === 'sister' ? 'warm-cool' : cur));
    }
  }, [seasonSlug]);

  // Unbiased Compare (A/B) suites — Sister Showdown unlocks ONLY after Chiara selects a Color Type
  const compareTests = useMemo<Record<string, { title: string; pairs: DiagnosticPair[] }>>(() => {
    if (!assignedSeason || !assignedSister) {
      return DIAGNOSTIC_TESTS;
    }

    const sisterPairs: DiagnosticPair[] = [0, 2, 5].map((i) => ({
      label: `${assignedSeason.palette.signatureColors[i].name} vs. ${assignedSister.palette.signatureColors[i].name}`,
      left: {
        name: assignedSeason.palette.signatureColors[i].name,
        hex: assignedSeason.palette.signatureColors[i].hex,
        subtitle: `${assignedSeason.name} (Primary)`,
      },
      right: {
        name: assignedSister.palette.signatureColors[i].name,
        hex: assignedSister.palette.signatureColors[i].hex,
        subtitle: `${assignedSister.name} (Sister)`,
      },
    }));

    return {
      ...DIAGNOSTIC_TESTS,
      sister: {
        title: `${assignedSeason.name} vs. ${assignedSister.name}`,
        pairs: sisterPairs,
      },
    };
  }, [assignedSeason, assignedSister]);

  const currentTest = compareTests[activeTestKey] ?? compareTests['warm-cool'];
  const safePairIdx = pairIdx % currentTest.pairs.length;
  const activePair = currentTest.pairs[safePairIdx];

  // Try Palette swatches (empty until Chiara explicitly chooses a test season or Metals!)
  const paletteSwatches: DrapeOption[] = useMemo(() => {
    if (!paletteSource) return [];
    if (paletteSource === 'metals') return METALLIC_DRAPES;
    const s = getColorTypeBySlug(paletteSource);
    if (!s) return [];
    return [
      ...s.palette.signatureColors.map((c) => ({
        name: c.name,
        hex: c.hex,
        subtitle: `${s.name} · Signature`,
      })),
      ...s.palette.accents.map((c) => ({
        name: c.name,
        hex: c.hex,
        subtitle: `${s.name} · Accent`,
      })),
      ...s.palette.lightNeutrals.map((c) => ({
        name: c.name,
        hex: c.hex,
        subtitle: `${s.name} · Light Neutral`,
      })),
      ...s.palette.darkNeutrals.map((c) => ({
        name: c.name,
        hex: c.hex,
        subtitle: `${s.name} · Dark Neutral`,
      })),
    ];
  }, [paletteSource]);

  const activePaletteSeason =
    paletteSource && paletteSource !== 'metals' ? getColorTypeBySlug(paletteSource) ?? null : null;
  const fullPaletteSeason = activePaletteSeason ?? assignedSeason ?? null;
  const compareFullPaletteSeason = useMemo(() => {
    if (!fullPaletteSeason) return null;
    if (comparePaletteSlug && comparePaletteSlug !== fullPaletteSeason.slug) {
      return getColorTypeBySlug(comparePaletteSlug) ?? null;
    }
    return getColorTypeBySlug(fullPaletteSeason.sisterSeason.slug) ?? null;
  }, [fullPaletteSeason, comparePaletteSlug]);
  const activePaletteDrape =
    paletteSwatches.length > 0 ? paletteSwatches[paletteIdx % paletteSwatches.length] : null;
  const currentQuad = FOUR_SEASON_QUADS[quadIdx];

  const stepActiveView = (delta: number) => {
    if (mode === 'compare') {
      const len = currentTest.pairs.length;
      setPairIdx((i) => (i + delta + len) % len);
    } else if (mode === 'palette' && paletteSwatches.length > 0) {
      const len = paletteSwatches.length;
      setPaletteIdx((i) => (i + delta + len) % len);
    } else if (mode === 'full-palette' && fullPaletteSeason) {
      const idx = COLOR_TYPES.findIndex((t) => t.slug === fullPaletteSeason.slug);
      const next = COLOR_TYPES[(idx + delta + COLOR_TYPES.length) % COLOR_TYPES.length];
      setPaletteSource(next.slug);
      setPaletteIdx(0);
    } else if (mode === 'quad') {
      const len = FOUR_SEASON_QUADS.length;
      setQuadIdx((i) => (i + delta + len) % len);
    }
  };

  // Keyboard shortcuts: ←/→ step drapes, 1/2/3 switch client photos, Esc exits Full-Screen
  useEffect(() => {
    if (!isActive || !photoUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        if (presentationMode) setPresentationMode(false);
        if (showTypePicker) setShowTypePicker(false);
      } else if (e.key === 'ArrowRight') {
        stepActiveView(1);
      } else if (e.key === 'ArrowLeft') {
        stepActiveView(-1);
      } else if (e.key === '1' && photos.length >= 1) {
        onSelectPhotoIndex(0);
      } else if (e.key === '2' && photos.length >= 2) {
        onSelectPhotoIndex(1);
      } else if (e.key === '3' && photos.length >= 3) {
        onSelectPhotoIndex(2);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const isInPowerFive = (hex: string) =>
    powerFive.some((p) => p.hex.toLowerCase() === hex.toLowerCase());

  const hairBadge = formatHairBadge(naturalHairStatus, naturalHairDetail);

  // =========================================================================
  // EMPTY STATE (NO CLIENT PHOTOS YET)
  // =========================================================================
  if (!photoUrl) {
    return (
      <div className="rounded-3xl bg-white border border-foreground/12 p-10 sm:p-16 text-center max-w-2xl mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-[#2E1A1F] text-[#FFB84D] flex items-center justify-center mx-auto mb-5">
          <Sparkles aria-hidden="true" className="w-6 h-6" />
        </div>
        <div className="text-xs font-semibold tracking-[0.2em] uppercase text-[#C83E4D] mb-2">
          Private Pre-Call Analysis &amp; Live Demos
        </div>
        <h2 className="text-3xl sm:text-4xl text-foreground mb-3" style={{ fontWeight: 500 }}>
          Start an Unbiased Color Analysis
        </h2>
        <p className="text-sm text-foreground/75 max-w-lg mx-auto mb-8 leading-relaxed">
          Open a booked or saved manual client from <strong>Clients &amp; Schedule</strong> to pull
          in all 3 daylight headshots and hair-color notes, or upload 1–3 photos directly. Nothing
          is pre-typed until you assign a season.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToSchedule}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-xs font-semibold tracking-wider uppercase shadow-lg transition-all"
          >
            <Calendar aria-hidden="true" className="w-4 h-4" />
            Open Clients &amp; Schedule
          </button>

          <label className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-foreground/20 text-foreground text-xs font-semibold tracking-wider uppercase cursor-pointer hover:border-[#8B1538] hover:text-[#8B1538] transition-colors">
            <Upload aria-hidden="true" className="w-4 h-4" />
            Upload 1–3 Photos
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={onUploadPhotos}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={onUseDemoPhoto}
            className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl text-foreground/65 text-xs font-medium hover:text-[#8B1538] transition-colors"
          >
            Try With Demo Portrait
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // FULL-SCREEN SCREEN-SHARE PRESENTATION OVERLAY
  // (Clean stage only — hides private intake notes & untyped badges)
  // =========================================================================
  if (presentationMode) {
    const presentationModeResolved = mode === 'intake' ? 'compare' : mode;
    const headerStatus =
      presentationModeResolved === 'compare'
        ? `${currentTest.title} · ${activePair.label} (${safePairIdx + 1}/${currentTest.pairs.length})`
        : presentationModeResolved === 'palette' && activePaletteDrape
          ? `${activePaletteDrape.name} (${(paletteIdx % paletteSwatches.length) + 1}/${paletteSwatches.length})`
          : presentationModeResolved === 'full-palette' && fullPaletteSeason
            ? fullPaletteCompare && compareFullPaletteSeason
              ? `Full Palette · ${fullPaletteSeason.name} vs. ${compareFullPaletteSeason.name}`
              : `Full Palette · ${fullPaletteSeason.name} (${COLOR_TYPES.findIndex((t) => t.slug === fullPaletteSeason.slug) + 1}/12)`
            : `4-Season ${currentQuad.label} (${quadIdx + 1}/${FOUR_SEASON_QUADS.length})`;

    return (
      <div className="fixed inset-0 z-[100] bg-[#1F1F22] text-[#FFFBF5] flex flex-col justify-between p-5 sm:p-8 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 max-w-6xl w-full mx-auto">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium tracking-[0.2em] uppercase text-[#FFFBF5]/60">
              Wakerobin Color Demo
            </span>
            <span className="text-xs font-medium text-[#FFB84D]">{headerStatus}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick 1 / 2 / 3 Photo Switcher inside Full-Screen */}
            {photos.length > 1 && (
              <div className="inline-flex gap-1 p-1 rounded-lg bg-white/10 text-xs mr-1">
                {photos.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPhotoIndex(idx)}
                    className={`px-2 py-1 rounded-md transition-colors ${
                      idx === activePhotoIndex
                        ? 'bg-[#FFB84D] text-[#2E1A1F] font-semibold'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {idx + 1} · {p.shortLabel}
                  </button>
                ))}
              </div>
            )}

            <div className="inline-flex gap-1 p-1 rounded-lg bg-white/10 text-xs mr-1">
              <button
                type="button"
                onClick={() => setDrapeStyle('collar')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  drapeStyle === 'collar' ? 'bg-white text-[#2E1A1F] font-medium' : 'text-white/75'
                }`}
              >
                Collar
              </button>
              <button
                type="button"
                onClick={() => setDrapeStyle('frame')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  drapeStyle === 'frame' ? 'bg-white text-[#2E1A1F] font-medium' : 'text-white/75'
                }`}
              >
                Surround
              </button>
            </div>

            {presentationModeResolved === 'full-palette' && fullPaletteSeason && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const next = !fullPaletteCompare;
                    setFullPaletteCompare(next);
                    if (
                      next &&
                      (!comparePaletteSlug || comparePaletteSlug === fullPaletteSeason.slug)
                    ) {
                      setComparePaletteSlug(fullPaletteSeason.sisterSeason.slug);
                    }
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs transition-colors mr-1 ${
                    fullPaletteCompare
                      ? 'bg-white text-[#2E1A1F] font-semibold'
                      : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  {fullPaletteCompare ? '2 Seasons' : 'Compare 2'}
                </button>
                <div className="inline-flex gap-1 p-1 rounded-lg bg-white/10 text-xs mr-1">
                  {(
                    [
                      { id: 'all', label: 'All 24' },
                      { id: 'colors', label: 'Colors' },
                      { id: 'neutrals', label: 'Neutrals' },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setPaletteBarSubset(s.id)}
                      className={`px-2 py-1 rounded-md transition-colors ${
                        paletteBarSubset === s.id
                          ? 'bg-[#FFB84D] text-[#2E1A1F] font-semibold'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            <button
              type="button"
              onClick={() => stepActiveView(-1)}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              title="Previous (Left Arrow)"
            >
              <ArrowLeft aria-hidden="true" className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => stepActiveView(1)}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              title="Next (Right Arrow)"
            >
              <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPresentationMode(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium uppercase tracking-wider"
            >
              <Minimize2 aria-hidden="true" className="w-3.5 h-3.5" />
              Exit
            </button>
          </div>
        </div>

        <div className="my-auto py-6 max-w-6xl w-full mx-auto">
          {presentationModeResolved === 'compare' && (
            <div className="grid sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
              <DrapeFrame
                photoUrl={photoUrl}
                drape={activePair.left}
                drapeStyle={drapeStyle}
                zoom={currentFraming.zoom}
                offsetX={currentFraming.offsetX}
                offsetY={currentFraming.offsetY}
                isInPowerFive={isInPowerFive(activePair.left.hex)}
                onTogglePowerFive={() =>
                  onTogglePowerColor({ name: activePair.left.name, hex: activePair.left.hex })
                }
              />
              <DrapeFrame
                photoUrl={photoUrl}
                drape={activePair.right}
                drapeStyle={drapeStyle}
                zoom={currentFraming.zoom}
                offsetX={currentFraming.offsetX}
                offsetY={currentFraming.offsetY}
                isInPowerFive={isInPowerFive(activePair.right.hex)}
                onTogglePowerFive={() =>
                  onTogglePowerColor({ name: activePair.right.name, hex: activePair.right.hex })
                }
              />
            </div>
          )}

          {presentationModeResolved === 'palette' && activePaletteDrape && (
            <div className="max-w-md mx-auto">
              <DrapeFrame
                photoUrl={photoUrl}
                drape={activePaletteDrape}
                drapeStyle={drapeStyle}
                zoom={currentFraming.zoom}
                offsetX={currentFraming.offsetX}
                offsetY={currentFraming.offsetY}
                isInPowerFive={isInPowerFive(activePaletteDrape.hex)}
                onTogglePowerFive={() =>
                  onTogglePowerColor({
                    name: activePaletteDrape.name,
                    hex: activePaletteDrape.hex,
                  })
                }
              />
            </div>
          )}

          {presentationModeResolved === 'full-palette' && fullPaletteSeason && (
            fullPaletteCompare && compareFullPaletteSeason ? (
              <div className="grid sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
                <FullPaletteDrapeFrame
                  photoUrl={photoUrl}
                  season={fullPaletteSeason}
                  subset={paletteBarSubset}
                  drapeStyle={drapeStyle}
                  zoom={currentFraming.zoom}
                  offsetX={currentFraming.offsetX}
                  offsetY={currentFraming.offsetY}
                  isAssigned={fullPaletteSeason.slug === seasonSlug}
                />
                <FullPaletteDrapeFrame
                  photoUrl={photoUrl}
                  season={compareFullPaletteSeason}
                  subset={paletteBarSubset}
                  drapeStyle={drapeStyle}
                  zoom={currentFraming.zoom}
                  offsetX={currentFraming.offsetX}
                  offsetY={currentFraming.offsetY}
                  isAssigned={compareFullPaletteSeason.slug === seasonSlug}
                />
              </div>
            ) : (
              <div className="max-w-md mx-auto">
                <FullPaletteDrapeFrame
                  photoUrl={photoUrl}
                  season={fullPaletteSeason}
                  subset={paletteBarSubset}
                  drapeStyle={drapeStyle}
                  zoom={currentFraming.zoom}
                  offsetX={currentFraming.offsetX}
                  offsetY={currentFraming.offsetY}
                  isAssigned={fullPaletteSeason.slug === seasonSlug}
                />
              </div>
            )
          )}

          {presentationModeResolved === 'quad' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {currentQuad.drapes.map((d) => (
                <DrapeFrame
                  key={`${d.subtitle}-${d.hex}`}
                  photoUrl={photoUrl}
                  drape={d}
                  drapeStyle={drapeStyle}
                  zoom={currentFraming.zoom}
                  offsetX={currentFraming.offsetX}
                  offsetY={currentFraming.offsetY}
                  compact
                  isInPowerFive={isInPowerFive(d.hex)}
                  onTogglePowerFive={() => onTogglePowerColor({ name: d.name, hex: d.hex })}
                />
              ))}
            </div>
          )}
        </div>

        <div className="text-center text-[11px] text-white/45">
          Use ← and → to step colors · Press 1–3 to switch client photos · Press Esc to exit
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN ANALYST WORKSPACE
  // =========================================================================
  return (
    <div className="space-y-4">
      {/* 1. CALM CLIENT CONTEXT & TYPING VERDICT BAR */}
      <div className="rounded-2xl bg-white border border-foreground/10 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Client Identity + Hair Context */}
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            {isManualClient && onClientNameChange ? (
              <div className="inline-flex items-center gap-2 min-w-0">
                <input
                  type="text"
                  aria-label="Manual client name"
                  value={clientName}
                  onChange={(e) => onClientNameChange(e.target.value)}
                  placeholder="Name this manual client…"
                  className="text-base sm:text-lg font-semibold text-foreground display-text bg-[#FFFBF5] border border-foreground/15 hover:border-[#8B1538]/40 focus:border-[#8B1538] rounded-lg px-2.5 py-0.5 outline-none w-52 sm:w-64 placeholder:text-foreground/40 placeholder:font-normal"
                />
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#8B1538]/10 text-[#8B1538] text-[10px] font-semibold uppercase tracking-wider shrink-0">
                  Manual
                </span>
              </div>
            ) : (
              <div className="text-base sm:text-lg font-semibold text-foreground display-text truncate">
                {clientName.trim() || 'Active Client Analysis'}
              </div>
            )}
            {hairBadge && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#F5EFE6] border border-foreground/10 text-[11px] font-medium text-foreground/80">
                {hairBadge}
              </span>
            )}
            <span className="text-[11px] text-foreground/55">
              {photos.length} {photos.length === 1 ? 'photo' : 'photos'} loaded
            </span>
            {onRequestBetterPhotos && (
              <button
                type="button"
                onClick={onRequestBetterPhotos}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#B45309]/30 bg-[#FFFBF5] text-[11px] font-medium text-[#B45309] hover:bg-[#B45309]/10 transition-colors"
                title="Email this client a private form to upload clearer daylight photos"
              >
                <Camera aria-hidden="true" className="w-3 h-3" />
                Request Better Photos
              </button>
            )}
          </div>

          {/* Typing Status & Action */}
          <div className="flex flex-wrap items-center gap-2">
            {assignedSeason ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowTypePicker((v) => !v)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#8B1538]/10 border border-[#8B1538]/30 text-xs font-semibold text-[#8B1538] hover:bg-[#8B1538]/15 transition-colors"
                >
                  <span className="flex -space-x-1" aria-hidden="true">
                    {assignedSeason.previewHexes.slice(0, 3).map((hex) => (
                      <span
                        key={hex}
                        className="w-3 h-3 rounded-full ring-1 ring-white"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                  <span>Typed: {assignedSeason.name}</span>
                  <ChevronDown aria-hidden="true" className="w-3.5 h-3.5 opacity-70" />
                </button>

                <button
                  type="button"
                  onClick={onGoToBuildProfile}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-semibold uppercase tracking-wider hover:bg-[#42252C] transition-colors"
                >
                  Build Profile
                  <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#B45309]/10 border border-[#B45309]/25 text-[11px] font-semibold text-[#B45309]">
                  Not Yet Typed
                </span>

                <button
                  type="button"
                  aria-expanded={showTypePicker}
                  onClick={() => setShowTypePicker((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-xs font-semibold uppercase tracking-wider shadow-xs transition-all"
                >
                  <Tag aria-hidden="true" className="w-3.5 h-3.5" />
                  Assign Color Type
                  <ChevronDown aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {clientNotes && (
          <p className="text-xs text-foreground/70 bg-[#FFFBF5] border border-foreground/8 rounded-xl px-3.5 py-2 italic">
            Client note: &ldquo;{clientNotes}&rdquo;
          </p>
        )}

        {/* Inline 12-Season Typing Drawer (opens when Chiara is ready to assign or update type) */}
        {showTypePicker && (
          <div className="pt-4 border-t border-foreground/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D]">
                Assign Client Color Type
              </div>
              <div className="flex items-center gap-3">
                {assignedSeason && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearSeason();
                      setShowTypePicker(false);
                    }}
                    className="text-[11px] font-medium text-foreground/60 hover:text-[#C83E4D]"
                  >
                    Clear Type (Back to Untyped)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowTypePicker(false)}
                  className="p-1 rounded-lg text-foreground/55 hover:text-foreground"
                  aria-label="Close type picker"
                >
                  <X aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {SEASON_FAMILIES.map((fam) => (
                <div
                  key={fam.family}
                  className="rounded-xl border border-foreground/10 bg-[#FFFBF5] p-2.5 space-y-1.5"
                >
                  <div
                    className="text-[10px] font-semibold tracking-[0.2em] uppercase px-1"
                    style={{ color: fam.accent }}
                  >
                    {fam.family}
                  </div>
                  {getColorTypesByFamily(fam.family).map((t) => {
                    const active = t.slug === seasonSlug;
                    return (
                      <button
                        key={t.slug}
                        type="button"
                        onClick={() => {
                          onAssignSeason(t.slug);
                          setShowTypePicker(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-all ${
                          active
                            ? 'bg-[#2E1A1F] text-[#FFFBF5] font-semibold shadow-xs'
                            : 'bg-white text-foreground/85 hover:bg-foreground/5'
                        }`}
                      >
                        <span>{t.name}</span>
                        <span className="flex -space-x-1" aria-hidden="true">
                          {t.previewHexes.slice(0, 3).map((hex) => (
                            <span
                              key={hex}
                              className="w-3 h-3 rounded-full ring-1 ring-white/80"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. DARK DRAPING & INTAKE STAGE */}
      <div className="rounded-3xl bg-[#262326] p-5 sm:p-6 text-[#FFFBF5] shadow-xl space-y-5">
        {/* Clean Single-Row Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* 4 Workflow Modes in Natural Analytical Order */}
          <div
            role="tablist"
            aria-label="Color demo mode"
            className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-black/30 border border-white/10"
          >
            {[
              { id: 'intake', label: `All Photos (${photos.length})`, icon: Images },
              { id: 'compare', label: 'Compare (A/B)', icon: Columns2 },
              { id: 'quad', label: '4-Season', icon: Grid2x2 },
              { id: 'palette', label: 'Try Palette', icon: Palette },
              { id: 'full-palette', label: 'Full Palette', icon: Columns4 },
            ].map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(m.id as DemoMode)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                    active ? 'bg-[#FFFBF5] text-[#2E1A1F]' : 'text-white/75 hover:text-white'
                  }`}
                >
                  <Icon aria-hidden="true" className="w-3.5 h-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Right Utilities (shown when actively draping) */}
          {mode !== 'intake' ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex gap-1 p-1 rounded-xl bg-black/30 border border-white/10 text-xs">
                <button
                  type="button"
                  onClick={() => setDrapeStyle('collar')}
                  className={`px-2.5 py-1 rounded-lg transition-colors ${
                    drapeStyle === 'collar'
                      ? 'bg-white/20 text-white font-medium'
                      : 'text-white/65'
                  }`}
                >
                  Collar
                </button>
                <button
                  type="button"
                  onClick={() => setDrapeStyle('frame')}
                  className={`px-2.5 py-1 rounded-lg transition-colors ${
                    drapeStyle === 'frame'
                      ? 'bg-white/20 text-white font-medium'
                      : 'text-white/65'
                  }`}
                >
                  Full Surround
                </button>
              </div>

              <button
                type="button"
                aria-expanded={showAdjust}
                onClick={() => setShowAdjust((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs transition-colors ${
                  showAdjust
                    ? 'bg-white/25 text-white font-medium'
                    : 'bg-white/10 hover:bg-white/20 text-white/85'
                }`}
              >
                <SlidersHorizontal aria-hidden="true" className="w-3.5 h-3.5" />
                Adjust Photo
              </button>

              <button
                type="button"
                disabled={
                  (mode === 'palette' && !activePaletteDrape) ||
                  (mode === 'full-palette' && !fullPaletteSeason)
                }
                onClick={() => setPresentationMode(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FFB84D] text-[#2E1A1F] text-xs font-semibold uppercase tracking-wider hover:brightness-105 transition-all disabled:opacity-45"
              >
                <Maximize2 aria-hidden="true" className="w-3.5 h-3.5" />
                Full-Screen
              </button>
            </div>
          ) : (
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-medium text-white cursor-pointer transition-colors">
              <Plus aria-hidden="true" className="w-3.5 h-3.5" />
              {photos.length < 3 ? 'Add Photo' : 'Replace Photos'}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={onUploadPhotos}
                className="hidden"
              />
            </label>
          )}
        </div>

        {/* Persistent Compact 3-Photo Switcher Strip (in Compare / 4-Season / Try Palette modes) */}
        {mode !== 'intake' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-black/25 border border-white/10 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50 mr-1">
                Active Photo
              </span>
              {photos.map((p, idx) => {
                const active = idx === activePhotoIndex;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPhotoIndex(idx)}
                    className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border text-xs transition-all ${
                      active
                        ? 'border-[#FFB84D] bg-[#FFB84D]/15 text-[#FFFBF5] font-semibold'
                        : 'border-white/12 bg-white/[0.05] text-white/75 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <img
                      src={p.url}
                      alt={p.label}
                      className="w-6 h-6 rounded-lg object-cover object-top shrink-0"
                    />
                    <span>{p.label}</span>
                  </button>
                );
              })}

              {photos.length < 3 && (
                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-dashed border-white/20 text-[11px] text-white/65 hover:text-white hover:border-white/40 cursor-pointer transition-colors">
                  <Plus aria-hidden="true" className="w-3 h-3" />
                  Add Photo
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={onUploadPhotos}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {photos.length > 1 && (
              <span className="text-[11px] text-white/45 hidden md:inline">
                Keys 1–{photos.length} switch photos · ←/→ step colors
              </span>
            )}
          </div>
        )}

        {/* Collapsible Per-Photo Face Alignment Drawer */}
        {mode !== 'intake' && showAdjust && (
          <div className="rounded-2xl bg-black/30 border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-4 text-xs text-white/80">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-[11px] font-semibold text-[#FFB84D]">
                {activePhoto?.label}
              </span>
              <label className="inline-flex items-center gap-2">
                <ZoomIn aria-hidden="true" className="w-3.5 h-3.5 text-[#FFB84D]" />
                <span>Zoom</span>
                <input
                  type="range"
                  min={0.95}
                  max={2.0}
                  step={0.02}
                  value={currentFraming.zoom}
                  onChange={(e) => updateCurrentFraming({ zoom: parseFloat(e.target.value) })}
                  className="w-24 accent-[#FFB84D]"
                />
              </label>
              <label className="inline-flex items-center gap-2">
                <span>Up/Down</span>
                <input
                  type="range"
                  min={-30}
                  max={25}
                  step={1}
                  value={currentFraming.offsetY}
                  onChange={(e) => updateCurrentFraming({ offsetY: parseInt(e.target.value, 10) })}
                  className="w-24 accent-[#FFB84D]"
                />
              </label>
              <label className="inline-flex items-center gap-2">
                <span>Left/Right</span>
                <input
                  type="range"
                  min={-25}
                  max={25}
                  step={1}
                  value={currentFraming.offsetX}
                  onChange={(e) => updateCurrentFraming({ offsetX: parseInt(e.target.value, 10) })}
                  className="w-24 accent-[#FFB84D]"
                />
              </label>
              <button
                type="button"
                onClick={() => updateCurrentFraming(DEFAULT_FRAMING)}
                className="inline-flex items-center gap-1 text-white/65 hover:text-white"
              >
                <RotateCcw aria-hidden="true" className="w-3 h-3" />
                Reset
              </button>
            </div>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-white cursor-pointer transition-colors">
              <Upload aria-hidden="true" className="w-3.5 h-3.5" />
              Add / Upload Photos
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={onUploadPhotos}
                className="hidden"
              />
            </label>
          </div>
        )}

        {/* ================================================================
            MODE 0: ALL PHOTOS INTAKE REVIEW (NEUTRAL STUDIO GREY MAT)
            ================================================================ */}
        {mode === 'intake' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
              <span>
                Neutral-mat review — study undertone, hairline, eye clarity, and contrast across all
                submitted daylight photos before draping.
              </span>
              <button
                type="button"
                onClick={() => setMode('compare')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFB84D] text-[#2E1A1F] text-xs font-semibold uppercase tracking-wider hover:brightness-105 transition-all"
              >
                Begin A/B Color Tests
                <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
            </div>

            <div
              className={`grid gap-4 ${
                photos.length === 1
                  ? 'max-w-md mx-auto'
                  : photos.length === 2
                    ? 'sm:grid-cols-2 max-w-4xl mx-auto'
                    : 'sm:grid-cols-3'
              }`}
            >
              {photos.map((p, idx) => {
                const isSelected = idx === activePhotoIndex;
                return (
                  <div
                    key={p.id}
                    className={`rounded-2xl overflow-hidden transition-all ${
                      isSelected
                        ? 'ring-2 ring-[#FFB84D] shadow-lg'
                        : 'ring-1 ring-white/15 hover:ring-white/35'
                    }`}
                  >
                    {/* True neutral studio mid-grey mat (#B6B8BC) prevents color cast bias */}
                    <div
                      onClick={() => onSelectPhotoIndex(idx)}
                      className="relative aspect-[4/5] w-full bg-[#B6B8BC] p-2.5 cursor-pointer"
                    >
                      <img
                        src={p.url}
                        alt={p.label}
                        className="w-full h-full object-cover object-top rounded-xl shadow-sm"
                      />
                      {isSelected && (
                        <span className="absolute top-4 left-4 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2E1A1F]/85 text-[#FFB84D] text-[10px] font-semibold uppercase tracking-wider backdrop-blur-xs">
                          <Check aria-hidden="true" className="w-3 h-3" />
                          Selected
                        </span>
                      )}
                      {photos.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemovePhoto(idx);
                          }}
                          title={`Remove ${p.label}`}
                          className="absolute top-4 right-4 p-1.5 rounded-full bg-black/55 text-white/80 hover:bg-[#C83E4D] hover:text-white transition-colors"
                        >
                          <X aria-hidden="true" className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className="bg-[#231D20] px-4 py-3 flex items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-[#FFFBF5]">{p.label}</div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPhotoIndex(idx);
                          setMode('compare');
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FFB84D] hover:underline"
                      >
                        Drape This
                        <ArrowRight aria-hidden="true" className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================
            MODE 1: COMPARE (A/B) — UNBIASED DIAGNOSTIC PAIRINGS
            ================================================================ */}
        {mode === 'compare' && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-5 max-w-4xl mx-auto">
              <DrapeFrame
                photoUrl={photoUrl}
                drape={activePair.left}
                drapeStyle={drapeStyle}
                zoom={currentFraming.zoom}
                offsetX={currentFraming.offsetX}
                offsetY={currentFraming.offsetY}
                isInPowerFive={isInPowerFive(activePair.left.hex)}
                onTogglePowerFive={() =>
                  onTogglePowerColor({ name: activePair.left.name, hex: activePair.left.hex })
                }
              />
              <DrapeFrame
                photoUrl={photoUrl}
                drape={activePair.right}
                drapeStyle={drapeStyle}
                zoom={currentFraming.zoom}
                offsetX={currentFraming.offsetX}
                offsetY={currentFraming.offsetY}
                isInPowerFive={isInPowerFive(activePair.right.hex)}
                onTogglePowerFive={() =>
                  onTogglePowerColor({ name: activePair.right.name, hex: activePair.right.hex })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-3 max-w-4xl mx-auto pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => stepActiveView(-1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
              >
                <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                Prev
              </button>

              <div className="text-center">
                <div className="text-xs font-semibold text-[#FFFBF5]">{activePair.label}</div>
                <div className="text-[11px] text-white/55">
                  {currentTest.title} · {safePairIdx + 1} of {currentTest.pairs.length}
                </div>
              </div>

              <button
                type="button"
                onClick={() => stepActiveView(1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
              >
                Next
                <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* ================================================================
            MODE 2: 4-SEASON QUAD — SPRING / SUMMER / AUTUMN / WINTER
            ================================================================ */}
        {mode === 'quad' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {currentQuad.drapes.map((d) => (
                <DrapeFrame
                  key={`${d.subtitle}-${d.hex}`}
                  photoUrl={photoUrl}
                  drape={d}
                  drapeStyle={drapeStyle}
                  zoom={currentFraming.zoom}
                  offsetX={currentFraming.offsetX}
                  offsetY={currentFraming.offsetY}
                  compact
                  isInPowerFive={isInPowerFive(d.hex)}
                  onTogglePowerFive={() => onTogglePowerColor({ name: d.name, hex: d.hex })}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-white/10">
              {FOUR_SEASON_QUADS.map((q, i) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => setQuadIdx(i)}
                  className={`px-4 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                    quadIdx === i
                      ? 'bg-[#FFB84D] text-[#2E1A1F] font-semibold'
                      : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  4-Season {q.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================
            MODE 3: TRY PALETTE — ZERO PRELOADED SEASON UNTIL CHIARA CHOOSES
            ================================================================ */}
        {mode === 'palette' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 max-w-md mx-auto w-full">
              {activePaletteDrape ? (
                <DrapeFrame
                  photoUrl={photoUrl}
                  drape={activePaletteDrape}
                  drapeStyle={drapeStyle}
                  zoom={currentFraming.zoom}
                  offsetX={currentFraming.offsetX}
                  offsetY={currentFraming.offsetY}
                  isInPowerFive={isInPowerFive(activePaletteDrape.hex)}
                  onTogglePowerFive={() =>
                    onTogglePowerColor({
                      name: activePaletteDrape.name,
                      hex: activePaletteDrape.hex,
                    })
                  }
                />
              ) : (
                <div className="rounded-2xl overflow-hidden ring-1 ring-white/15 shadow-lg">
                  <div className="relative aspect-[4/4.8] w-full bg-[#B6B8BC] p-3">
                    <img
                      src={photoUrl}
                      alt="Client portrait awaiting palette test"
                      className="w-full h-full object-cover object-top rounded-xl"
                    />
                  </div>
                  <div className="bg-[#231D20] px-4 py-3 text-xs text-white/70">
                    No palette selected — choose a season on the right to test.
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-4">
              {!paletteSource ? (
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFB84D]">
                      Choose a Hypothesis Palette to Test
                    </div>
                    <p className="text-xs text-white/70 mt-1">
                      Nothing is pre-loaded. Select any of the 12 seasons (or Metallic Foils) to
                      drape its full 24-color palette on {clientName.trim() || 'this client'}.
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    {SEASON_FAMILIES.map((fam) => (
                      <div
                        key={fam.family}
                        className="rounded-2xl bg-black/25 border border-white/10 p-3 space-y-1.5"
                      >
                        <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55 px-1">
                          {fam.family}
                        </div>
                        {getColorTypesByFamily(fam.family).map((t) => (
                          <button
                            key={t.slug}
                            type="button"
                            onClick={() => {
                              setPaletteSource(t.slug);
                              setPaletteIdx(0);
                            }}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/15 text-xs font-medium text-[#FFFBF5] transition-colors"
                          >
                            <span>{t.name}</span>
                            <span className="flex -space-x-1" aria-hidden="true">
                              {t.previewHexes.slice(0, 4).map((hex) => (
                                <span
                                  key={hex}
                                  className="w-3.5 h-3.5 rounded-full ring-1 ring-black/30"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </span>
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPaletteSource('metals');
                      setPaletteIdx(0);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
                  >
                    <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-[#FFB84D]" />
                    Or Test 7 Metallic Foils (Gold · Silver · Pewter)
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFB84D]">
                        Testing: {activePaletteSeason ? activePaletteSeason.name : 'Metallic Foils'}
                      </div>
                      <div className="text-xs text-white/65 mt-0.5">
                        Tap ♥ on the portrait to save favorites · Power 5 ({powerFive.length}/5)
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {activePaletteSeason && (
                        <button
                          type="button"
                          onClick={() => setMode('full-palette')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-[#FFB84D] text-xs font-semibold transition-colors"
                          title="Drape all 24 colors of this season together in vertical bars"
                        >
                          <Columns4 aria-hidden="true" className="w-3.5 h-3.5" />
                          Full Palette Bars
                        </button>
                      )}

                      {activePaletteSeason && activePaletteSeason.slug !== seasonSlug && (
                        <button
                          type="button"
                          onClick={() => onAssignSeason(activePaletteSeason.slug)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#8B1538] hover:bg-[#A31B44] text-white text-xs font-semibold transition-colors"
                        >
                          <Check aria-hidden="true" className="w-3.5 h-3.5" />
                          Assign as {activePaletteSeason.name}
                        </button>
                      )}

                      <div className="relative inline-flex items-center">
                        <select
                          aria-label="Choose palette or metals to preview"
                          value={paletteSource}
                          onChange={(e) => {
                            setPaletteSource(e.target.value);
                            setPaletteIdx(0);
                          }}
                          className="appearance-none pl-3 pr-8 py-1.5 rounded-lg bg-white/12 border border-white/15 text-xs font-medium text-white outline-none focus:border-[#FFB84D]"
                        >
                          <option value="" className="text-foreground">
                            — Choose a Season —
                          </option>
                          <option value="metals" className="text-foreground">
                            Metallic Foils (7)
                          </option>
                          {COLOR_TYPES.map((t) => (
                            <option key={t.slug} value={t.slug} className="text-foreground">
                              {t.name}
                              {assignedSeason && t.slug === assignedSeason.slug ? ' (Assigned)' : ''}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          aria-hidden="true"
                          className="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-white/70"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {paletteSwatches.map((swatch, idx) => {
                      const selected = idx === paletteIdx % paletteSwatches.length;
                      const starred = !swatch.metallicGradient && isInPowerFive(swatch.hex);
                      return (
                        <button
                          key={`${paletteSource}-${swatch.hex}-${idx}`}
                          type="button"
                          onClick={() => setPaletteIdx(idx)}
                          className={`relative text-left rounded-xl overflow-hidden border transition-all ${
                            selected
                              ? 'border-[#FFB84D] ring-2 ring-[#FFB84D]/40 bg-white/15'
                              : 'border-white/12 bg-white/[0.06] hover:border-white/35'
                          }`}
                        >
                          <div
                            className="h-9 w-full"
                            style={
                              swatch.metallicGradient
                                ? { background: swatch.metallicGradient }
                                : { backgroundColor: swatch.hex }
                            }
                          />
                          {starred && (
                            <Heart
                              aria-label="Saved to Power 5"
                              className="absolute top-1.5 right-1.5 w-3.5 h-3.5 text-white fill-[#8B1538] drop-shadow"
                            />
                          )}
                          <div className="px-2 py-1 text-[11px] font-medium text-[#FFFBF5] truncate">
                            {swatch.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            MODE 4: FULL PALETTE — ALL SEASONAL COLORS IN VERTICAL BARS
            ================================================================ */}
        {mode === 'full-palette' && (
          <div className="space-y-5">
            {!fullPaletteSeason ? (
              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 max-w-md mx-auto w-full">
                  <div className="rounded-2xl overflow-hidden ring-1 ring-white/15 shadow-lg">
                    <div className="relative aspect-[4/4.8] w-full bg-[#B6B8BC] p-3">
                      <img
                        src={photoUrl}
                        alt="Client portrait awaiting full palette drape"
                        className="w-full h-full object-cover object-top rounded-xl"
                      />
                    </div>
                    <div className="bg-[#231D20] px-4 py-3 text-xs text-white/70">
                      No season selected — pick a palette on the right to drape all 24 vertical bars.
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-4">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFB84D]">
                      Full Palette Vertical-Bar Drape
                    </div>
                    <p className="text-xs text-white/70 mt-1">
                      Nothing is pre-loaded. Select any of the 12 seasons to drape its entire
                      24-color palette in crisp vertical bars on {clientName.trim() || 'this client'}.
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    {SEASON_FAMILIES.map((fam) => (
                      <div
                        key={fam.family}
                        className="rounded-2xl bg-black/25 border border-white/10 p-3 space-y-1.5"
                      >
                        <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55 px-1">
                          {fam.family}
                        </div>
                        {getColorTypesByFamily(fam.family).map((t) => (
                          <button
                            key={t.slug}
                            type="button"
                            onClick={() => {
                              setPaletteSource(t.slug);
                              setPaletteIdx(0);
                            }}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/15 text-xs font-medium text-[#FFFBF5] transition-colors"
                          >
                            <span>{t.name}</span>
                            <span
                              className="flex h-3.5 w-16 rounded-sm overflow-hidden ring-1 ring-black/30 shrink-0"
                              aria-hidden="true"
                            >
                              {getSeasonPaletteBars(t, 'all').map((bar, idx) => (
                                <span
                                  key={`${t.slug}-${bar.hex}-${idx}`}
                                  className="flex-1 h-full"
                                  style={{ backgroundColor: bar.hex }}
                                />
                              ))}
                            </span>
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Top Controls Row: Single vs Compare 2 + Bar Subset Filter + Assign Action */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex gap-1 p-1 rounded-xl bg-black/30 border border-white/10 text-xs">
                      <button
                        type="button"
                        onClick={() => setFullPaletteCompare(false)}
                        className={`px-3 py-1 rounded-lg transition-colors ${
                          !fullPaletteCompare
                            ? 'bg-white/20 text-white font-medium'
                            : 'text-white/65 hover:text-white'
                        }`}
                      >
                        Single Season
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFullPaletteCompare(true);
                          if (!comparePaletteSlug || comparePaletteSlug === fullPaletteSeason.slug) {
                            setComparePaletteSlug(fullPaletteSeason.sisterSeason.slug);
                          }
                        }}
                        className={`px-3 py-1 rounded-lg transition-colors ${
                          fullPaletteCompare
                            ? 'bg-white/20 text-white font-medium'
                            : 'text-white/65 hover:text-white'
                        }`}
                      >
                        Compare 2 Seasons
                      </button>
                    </div>

                    <div className="inline-flex gap-1 p-1 rounded-xl bg-black/30 border border-white/10 text-xs">
                      {(
                        [
                          { id: 'all', label: 'All 24 Colors' },
                          { id: 'colors', label: 'Colors Only (16)' },
                          { id: 'neutrals', label: 'Neutrals Only (8)' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPaletteBarSubset(opt.id)}
                          className={`px-2.5 py-1 rounded-lg transition-colors ${
                            paletteBarSubset === opt.id
                              ? 'bg-[#FFB84D] text-[#2E1A1F] font-semibold'
                              : 'text-white/70 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {fullPaletteSeason.slug !== seasonSlug && (
                      <button
                        type="button"
                        onClick={() => onAssignSeason(fullPaletteSeason.slug)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#8B1538] hover:bg-[#A31B44] text-white text-xs font-semibold transition-colors"
                      >
                        <Check aria-hidden="true" className="w-3.5 h-3.5" />
                        Assign as {fullPaletteSeason.name}
                      </button>
                    )}

                    {fullPaletteCompare &&
                      compareFullPaletteSeason &&
                      compareFullPaletteSeason.slug !== seasonSlug && (
                        <button
                          type="button"
                          onClick={() => onAssignSeason(compareFullPaletteSeason.slug)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/12 hover:bg-[#8B1538] text-white text-xs font-semibold transition-colors"
                        >
                          <Check aria-hidden="true" className="w-3.5 h-3.5" />
                          Assign {compareFullPaletteSeason.name}
                        </button>
                      )}
                  </div>
                </div>

                {/* Main Vertical-Bar Drape Stage */}
                {fullPaletteCompare && compareFullPaletteSeason ? (
                  <div className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-5 max-w-4xl mx-auto">
                      <div className="space-y-2">
                        <div className="relative flex items-center">
                          <select
                            aria-label="Left comparison season"
                            value={fullPaletteSeason.slug}
                            onChange={(e) => {
                              setPaletteSource(e.target.value);
                              setPaletteIdx(0);
                            }}
                            className="w-full appearance-none pl-3.5 pr-9 py-2 rounded-xl bg-black/30 border border-white/15 text-xs font-semibold text-white outline-none focus:border-[#FFB84D]"
                          >
                            {COLOR_TYPES.map((t) => (
                              <option key={t.slug} value={t.slug} className="text-foreground">
                                Left: {t.name}
                                {t.slug === seasonSlug ? ' (Assigned)' : ''}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3 w-3.5 h-3.5 text-white/70"
                          />
                        </div>
                        <FullPaletteDrapeFrame
                          photoUrl={photoUrl}
                          season={fullPaletteSeason}
                          subset={paletteBarSubset}
                          drapeStyle={drapeStyle}
                          zoom={currentFraming.zoom}
                          offsetX={currentFraming.offsetX}
                          offsetY={currentFraming.offsetY}
                          isAssigned={fullPaletteSeason.slug === seasonSlug}
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="relative flex items-center">
                          <select
                            aria-label="Right comparison season"
                            value={compareFullPaletteSeason.slug}
                            onChange={(e) => setComparePaletteSlug(e.target.value)}
                            className="w-full appearance-none pl-3.5 pr-9 py-2 rounded-xl bg-black/30 border border-white/15 text-xs font-semibold text-white outline-none focus:border-[#FFB84D]"
                          >
                            {COLOR_TYPES.map((t) => (
                              <option key={t.slug} value={t.slug} className="text-foreground">
                                Right: {t.name}
                                {t.slug === fullPaletteSeason.sisterSeason.slug ? ' (Sister)' : ''}
                                {t.slug === seasonSlug ? ' (Assigned)' : ''}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3 w-3.5 h-3.5 text-white/70"
                          />
                        </div>
                        <FullPaletteDrapeFrame
                          photoUrl={photoUrl}
                          season={compareFullPaletteSeason}
                          subset={paletteBarSubset}
                          drapeStyle={drapeStyle}
                          zoom={currentFraming.zoom}
                          offsetX={currentFraming.offsetX}
                          offsetY={currentFraming.offsetY}
                          isAssigned={compareFullPaletteSeason.slug === seasonSlug}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="max-w-md mx-auto">
                      <FullPaletteDrapeFrame
                        photoUrl={photoUrl}
                        season={fullPaletteSeason}
                        subset={paletteBarSubset}
                        drapeStyle={drapeStyle}
                        zoom={currentFraming.zoom}
                        offsetX={currentFraming.offsetX}
                        offsetY={currentFraming.offsetY}
                        isAssigned={fullPaletteSeason.slug === seasonSlug}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 max-w-md mx-auto">
                      <button
                        type="button"
                        onClick={() => stepActiveView(-1)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
                      >
                        <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                        Prev Season
                      </button>
                      <span className="text-[11px] text-white/55">
                        Hover bottom strip to inspect any bar
                      </span>
                      <button
                        type="button"
                        onClick={() => stepActiveView(1)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
                      >
                        Next Season
                        <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Quick 12-Season Vertical-Bar Switcher Grid */}
                <div className="pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                  {COLOR_TYPES.map((t) => {
                    const isPrimary = t.slug === fullPaletteSeason.slug;
                    const isRight =
                      fullPaletteCompare && compareFullPaletteSeason?.slug === t.slug;
                    return (
                      <button
                        key={`fp-pick-${t.slug}`}
                        type="button"
                        onClick={() => {
                          setPaletteSource(t.slug);
                          setPaletteIdx(0);
                        }}
                        className={`text-left rounded-xl overflow-hidden border transition-all ${
                          isPrimary
                            ? 'border-[#FFB84D] ring-2 ring-[#FFB84D]/35 bg-white/15'
                            : isRight
                              ? 'border-white/50 bg-white/10'
                              : 'border-white/10 bg-white/[0.04] hover:border-white/30'
                        }`}
                      >
                        <div className="flex h-4 w-full" aria-hidden="true">
                          {getSeasonPaletteBars(t, paletteBarSubset).map((bar, idx) => (
                            <span
                              key={`mini-${t.slug}-${bar.hex}-${idx}`}
                              className="flex-1 h-full"
                              style={{ backgroundColor: bar.hex }}
                            />
                          ))}
                        </div>
                        <div className="px-2.5 py-1.5 text-[11px] font-medium text-[#FFFBF5] truncate">
                          {t.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* ONLY shown in Compare (A/B) mode: Calm Unbiased Diagnostic Suite Picker */}
      {mode === 'compare' && (
        <div className="rounded-2xl bg-white border border-foreground/10 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {Object.entries(compareTests).map(([key, pack]) => {
                const active = activeTestKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setActiveTestKey(key);
                      setPairIdx(0);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                      active
                        ? 'border-[#8B1538] bg-[#8B1538] text-white shadow-xs'
                        : 'border-foreground/15 bg-[#FFFBF5] text-foreground/80 hover:border-foreground/35'
                    }`}
                  >
                    {pack.title}
                  </button>
                );
              })}
            </div>

            {!assignedSeason && (
              <span className="text-[11px] text-foreground/55">
                Sister-season showdown unlocks once you assign a Color Type above.
              </span>
            )}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-3 border-t border-foreground/10">
            {currentTest.pairs.map((pair, idx) => {
              const active = idx === safePairIdx;
              return (
                <button
                  key={pair.label}
                  type="button"
                  onClick={() => setPairIdx(idx)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs transition-colors ${
                    active
                      ? 'bg-[#2E1A1F] text-[#FFFBF5] font-medium shadow-xs'
                      : 'bg-[#FFFBF5] text-foreground/85 hover:bg-foreground/5 border border-foreground/8'
                  }`}
                >
                  <span className="flex shrink-0">
                    <span
                      className="w-4 h-4 rounded-full border border-white/60"
                      style={
                        pair.left.metallicGradient
                          ? { background: pair.left.metallicGradient }
                          : { backgroundColor: pair.left.hex }
                      }
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-white/60 -ml-2"
                      style={
                        pair.right.metallicGradient
                          ? { background: pair.right.metallicGradient }
                          : { backgroundColor: pair.right.hex }
                      }
                    />
                  </span>
                  <span className="truncate">{pair.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
