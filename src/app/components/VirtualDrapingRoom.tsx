import { useEffect, useId, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Columns2,
  Grid2x2,
  Heart,
  Maximize2,
  Minimize2,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
  ZoomIn,
} from 'lucide-react';
import { COLOR_TYPES, getColorTypeBySlug } from '@/data/colorTypes';
import type { PowerSwatch } from '@/data/sheetDefaults';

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

type DemoMode = 'compare' | 'palette' | 'quad';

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

interface VirtualDrapingRoomProps {
  isActive?: boolean;
  photoUrl: string | null;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUseDemoPhoto: () => void;
  seasonSlug: string;
  powerFive: PowerSwatch[];
  onTogglePowerColor: (swatch: { name: string; hex: string }) => void;
}

export function VirtualDrapingRoom({
  isActive = true,
  photoUrl,
  onPhotoUpload,
  onUseDemoPhoto,
  seasonSlug,
  powerFive,
  onTogglePowerColor,
}: VirtualDrapingRoomProps) {
  const season = getColorTypeBySlug(seasonSlug) ?? COLOR_TYPES[0];
  const sister = getColorTypeBySlug(season.sisterSeason.slug) ?? COLOR_TYPES[0];

  const [mode, setMode] = useState<DemoMode>('compare');
  const [drapeStyle, setDrapeStyle] = useState<'collar' | 'frame'>('collar');
  const [showAdjust, setShowAdjust] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);

  // Face framing controls (tucked inside Adjust Photo popover)
  const [zoom, setZoom] = useState(1.12);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(-6);

  // Mode 1: Compare (A/B) state
  const [activeTestKey, setActiveTestKey] = useState<string>('warm-cool');
  const [pairIdx, setPairIdx] = useState(0);

  // Mode 2: Try Palette state
  const [paletteSource, setPaletteSource] = useState<string>(season.slug);
  const [paletteIdx, setPaletteIdx] = useState(0);

  // Mode 3: 4-Season state
  const [quadIdx, setQuadIdx] = useState(0);

  // Sync Try Palette to client's chosen season whenever season changes in Build Sheet
  useEffect(() => {
    setPaletteSource(season.slug);
    setPaletteIdx(0);
  }, [season.slug]);

  // Build Sister Showdown pairs dynamically for the active season
  const compareTests = useMemo<Record<string, { title: string; pairs: DiagnosticPair[] }>>(() => {
    const sisterPairs: DiagnosticPair[] = [0, 2, 5].map((i) => ({
      label: `${season.palette.signatureColors[i].name} vs. ${sister.palette.signatureColors[i].name}`,
      left: {
        name: season.palette.signatureColors[i].name,
        hex: season.palette.signatureColors[i].hex,
        subtitle: `${season.name} (Primary)`,
      },
      right: {
        name: sister.palette.signatureColors[i].name,
        hex: sister.palette.signatureColors[i].hex,
        subtitle: `${sister.name} (Sister)`,
      },
    }));

    return {
      ...DIAGNOSTIC_TESTS,
      sister: {
        title: `${season.name} vs. ${sister.name}`,
        pairs: sisterPairs,
      },
    };
  }, [season, sister]);

  const currentTest = compareTests[activeTestKey] ?? compareTests['warm-cool'];
  const safePairIdx = pairIdx % currentTest.pairs.length;
  const activePair = currentTest.pairs[safePairIdx];

  // Build Try Palette swatches (either any of the 12 seasons OR Metallic Foils)
  const paletteSwatches: DrapeOption[] = useMemo(() => {
    if (paletteSource === 'metals') return METALLIC_DRAPES;
    const s = getColorTypeBySlug(paletteSource) ?? season;
    return [
      ...s.palette.signatureColors.map((c) => ({ name: c.name, hex: c.hex, subtitle: `${s.name} · Signature` })),
      ...s.palette.accents.map((c) => ({ name: c.name, hex: c.hex, subtitle: `${s.name} · Accent` })),
      ...s.palette.lightNeutrals.map((c) => ({ name: c.name, hex: c.hex, subtitle: `${s.name} · Light Neutral` })),
      ...s.palette.darkNeutrals.map((c) => ({ name: c.name, hex: c.hex, subtitle: `${s.name} · Dark Neutral` })),
    ];
  }, [paletteSource, season]);

  const activePaletteDrape = paletteSwatches[paletteIdx % paletteSwatches.length] ?? paletteSwatches[0];
  const currentQuad = FOUR_SEASON_QUADS[quadIdx];

  const stepActiveView = (delta: number) => {
    if (mode === 'compare') {
      const len = currentTest.pairs.length;
      setPairIdx((i) => (i + delta + len) % len);
    } else if (mode === 'palette') {
      const len = paletteSwatches.length;
      setPaletteIdx((i) => (i + delta + len) % len);
    } else {
      const len = FOUR_SEASON_QUADS.length;
      setQuadIdx((i) => (i + delta + len) % len);
    }
  };

  // Keyboard shortcuts when Color Demos tab is active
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
      if (e.key === 'Escape' && presentationMode) {
        setPresentationMode(false);
      } else if (e.key === 'ArrowRight') {
        stepActiveView(1);
      } else if (e.key === 'ArrowLeft') {
        stepActiveView(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const isInPowerFive = (hex: string) =>
    powerFive.some((p) => p.hex.toLowerCase() === hex.toLowerCase());

  // =========================================================================
  // EMPTY STATE
  // =========================================================================
  if (!photoUrl) {
    return (
      <div className="rounded-3xl bg-white border border-foreground/12 p-10 sm:p-16 text-center max-w-2xl mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-[#2E1A1F] text-[#FFB84D] flex items-center justify-center mx-auto mb-5">
          <Sparkles aria-hidden="true" className="w-6 h-6" />
        </div>
        <div className="text-xs font-semibold tracking-[0.2em] uppercase text-[#C83E4D] mb-2">
          Color Demos · Agenda Step 04
        </div>
        <h2 className="text-3xl sm:text-4xl text-foreground mb-3" style={{ fontWeight: 500 }}>
          Side-by-Side Color Demos
        </h2>
        <p className="text-sm text-foreground/75 max-w-lg mx-auto mb-8 leading-relaxed">
          Upload a client&apos;s daylight headshot (or load one from the Schedule tab) to walk
          through A/B comparisons, 4-season checks, and their seasonal palette.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <label className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-xs font-semibold tracking-wider uppercase cursor-pointer shadow-lg transition-all">
            <Upload aria-hidden="true" className="w-4 h-4" />
            Upload Client Photo
            <input type="file" accept="image/*" onChange={onPhotoUpload} className="hidden" />
          </label>

          <button
            type="button"
            onClick={onUseDemoPhoto}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-foreground/20 text-foreground text-xs font-semibold tracking-wider uppercase hover:border-[#8B1538] hover:text-[#8B1538] transition-colors"
          >
            Try With Demo Portrait
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // FULL-SCREEN ZOOM PRESENTATION OVERLAY
  // =========================================================================
  if (presentationMode) {
    const headerStatus =
      mode === 'compare'
        ? `${currentTest.title} · ${activePair.label} (${safePairIdx + 1}/${currentTest.pairs.length})`
        : mode === 'palette'
          ? `${activePaletteDrape.name} (${(paletteIdx % paletteSwatches.length) + 1}/${paletteSwatches.length})`
          : `4-Season ${currentQuad.label} (${quadIdx + 1}/${FOUR_SEASON_QUADS.length})`;

    return (
      <div className="fixed inset-0 z-[100] bg-[#1F1F22] text-[#FFFBF5] flex flex-col justify-between p-5 sm:p-8 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 max-w-6xl w-full mx-auto">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium tracking-[0.2em] uppercase text-[#FFFBF5]/60">
              Wakerobin Color Demo
            </span>
            <span className="text-xs font-medium text-[#FFB84D]">{headerStatus}</span>
          </div>

          <div className="flex items-center gap-2">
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
          {mode === 'compare' && (
            <div className="grid sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
              <DrapeFrame
                photoUrl={photoUrl}
                drape={activePair.left}
                drapeStyle={drapeStyle}
                zoom={zoom}
                offsetX={offsetX}
                offsetY={offsetY}
                isInPowerFive={isInPowerFive(activePair.left.hex)}
                onTogglePowerFive={() =>
                  onTogglePowerColor({ name: activePair.left.name, hex: activePair.left.hex })
                }
              />
              <DrapeFrame
                photoUrl={photoUrl}
                drape={activePair.right}
                drapeStyle={drapeStyle}
                zoom={zoom}
                offsetX={offsetX}
                offsetY={offsetY}
                isInPowerFive={isInPowerFive(activePair.right.hex)}
                onTogglePowerFive={() =>
                  onTogglePowerColor({ name: activePair.right.name, hex: activePair.right.hex })
                }
              />
            </div>
          )}

          {mode === 'palette' && (
            <div className="max-w-md mx-auto">
              <DrapeFrame
                photoUrl={photoUrl}
                drape={activePaletteDrape}
                drapeStyle={drapeStyle}
                zoom={zoom}
                offsetX={offsetX}
                offsetY={offsetY}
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

          {mode === 'quad' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {currentQuad.drapes.map((d) => (
                <DrapeFrame
                  key={`${d.subtitle}-${d.hex}`}
                  photoUrl={photoUrl}
                  drape={d}
                  drapeStyle={drapeStyle}
                  zoom={zoom}
                  offsetX={offsetX}
                  offsetY={offsetY}
                  compact
                  isInPowerFive={isInPowerFive(d.hex)}
                  onTogglePowerFive={() => onTogglePowerColor({ name: d.name, hex: d.hex })}
                />
              ))}
            </div>
          )}
        </div>

        <div className="text-center text-[11px] text-white/45">
          Use ← and → arrow keys to step smoothly while screen-sharing · Press Esc to exit
        </div>
      </div>
    );
  }

  // =========================================================================
  // SIMPLIFIED 3-MODE STUDIO WORKSPACE
  // =========================================================================
  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-[#262326] p-5 sm:p-6 text-[#FFFBF5] shadow-xl space-y-5">
        {/* Clean Single-Row Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* 3 Focused Workflow Modes */}
          <div
            role="tablist"
            aria-label="Color demo mode"
            className="inline-flex gap-1 p-1 rounded-xl bg-black/30 border border-white/10"
          >
            {[
              { id: 'compare', label: 'Compare (A/B)', icon: Columns2 },
              { id: 'palette', label: 'Try Palette', icon: Palette },
              { id: 'quad', label: '4-Season', icon: Grid2x2 },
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

          {/* Right Utilities: Collar/Surround, Collapsible Adjust Photo, Full-Screen */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex gap-1 p-1 rounded-xl bg-black/30 border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setDrapeStyle('collar')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  drapeStyle === 'collar' ? 'bg-white/20 text-white font-medium' : 'text-white/65'
                }`}
              >
                Collar
              </button>
              <button
                type="button"
                onClick={() => setDrapeStyle('frame')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  drapeStyle === 'frame' ? 'bg-white/20 text-white font-medium' : 'text-white/65'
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
              onClick={() => setPresentationMode(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FFB84D] text-[#2E1A1F] text-xs font-semibold uppercase tracking-wider hover:brightness-105 transition-all"
            >
              <Maximize2 aria-hidden="true" className="w-3.5 h-3.5" />
              Full-Screen
            </button>
          </div>
        </div>

        {/* Collapsible Face Alignment Drawer (hidden by default so stage stays uncluttered) */}
        {showAdjust && (
          <div className="rounded-2xl bg-black/30 border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-4 text-xs text-white/80">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2">
                <ZoomIn aria-hidden="true" className="w-3.5 h-3.5 text-[#FFB84D]" />
                <span>Zoom</span>
                <input
                  type="range"
                  min={0.95}
                  max={2.0}
                  step={0.02}
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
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
                  value={offsetY}
                  onChange={(e) => setOffsetY(parseInt(e.target.value, 10))}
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
                  value={offsetX}
                  onChange={(e) => setOffsetX(parseInt(e.target.value, 10))}
                  className="w-24 accent-[#FFB84D]"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setZoom(1.12);
                  setOffsetX(0);
                  setOffsetY(-6);
                }}
                className="inline-flex items-center gap-1 text-white/65 hover:text-white"
              >
                <RotateCcw aria-hidden="true" className="w-3 h-3" />
                Reset
              </button>
            </div>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-white cursor-pointer transition-colors">
              <Upload aria-hidden="true" className="w-3.5 h-3.5" />
              Swap Photo
              <input type="file" accept="image/*" onChange={onPhotoUpload} className="hidden" />
            </label>
          </div>
        )}

        {/* ================================================================
            MODE 1: COMPARE (A/B) — 2 BIG PORTRAITS + CLEAN PREV/NEXT STEPPER
            ================================================================ */}
        {mode === 'compare' && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-5 max-w-4xl mx-auto">
              <DrapeFrame
                photoUrl={photoUrl}
                drape={activePair.left}
                drapeStyle={drapeStyle}
                zoom={zoom}
                offsetX={offsetX}
                offsetY={offsetY}
                isInPowerFive={isInPowerFive(activePair.left.hex)}
                onTogglePowerFive={() =>
                  onTogglePowerColor({ name: activePair.left.name, hex: activePair.left.hex })
                }
              />
              <DrapeFrame
                photoUrl={photoUrl}
                drape={activePair.right}
                drapeStyle={drapeStyle}
                zoom={zoom}
                offsetX={offsetX}
                offsetY={offsetY}
                isInPowerFive={isInPowerFive(activePair.right.hex)}
                onTogglePowerFive={() =>
                  onTogglePowerColor({ name: activePair.right.name, hex: activePair.right.hex })
                }
              />
            </div>

            {/* Simple Prev / Next Comparison Stepper */}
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
            MODE 2: TRY PALETTE — FACE + 24 SWATCHES SIDE-BY-SIDE (ZERO SCROLL!)
            ================================================================ */}
        {mode === 'palette' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 max-w-md mx-auto w-full">
              <DrapeFrame
                photoUrl={photoUrl}
                drape={activePaletteDrape}
                drapeStyle={drapeStyle}
                zoom={zoom}
                offsetX={offsetX}
                offsetY={offsetY}
                isInPowerFive={isInPowerFive(activePaletteDrape.hex)}
                onTogglePowerFive={() =>
                  onTogglePowerColor({
                    name: activePaletteDrape.name,
                    hex: activePaletteDrape.hex,
                  })
                }
              />
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFB84D]">
                    Click Any Color to Preview
                  </div>
                  <div className="text-xs text-white/65 mt-0.5">
                    Tap ♥ on the portrait to save favorites · Power 5 ({powerFive.length}/5)
                  </div>
                </div>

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
                    <option value="metals" className="text-foreground">
                      Metallic Foils (7)
                    </option>
                    {COLOR_TYPES.map((t) => (
                      <option key={t.slug} value={t.slug} className="text-foreground">
                        {t.name}
                        {t.slug === season.slug ? ' (Client)' : ''}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-white/70"
                  />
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
            </div>
          </div>
        )}

        {/* ================================================================
            MODE 3: 4-SEASON QUAD — SPRING / SUMMER / AUTUMN / WINTER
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
                  zoom={zoom}
                  offsetX={offsetX}
                  offsetY={offsetY}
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
      </div>

      {/* ONLY shown in Compare (A/B) mode: One Calm Diagnostic Test Picker Bar */}
      {mode === 'compare' && (
        <div className="rounded-2xl bg-white border border-foreground/10 p-5 space-y-4">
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
