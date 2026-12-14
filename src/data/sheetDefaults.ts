import { COLOR_TYPES, getColorTypeBySlug, type PaletteSwatch } from '@/data/colorTypes';
import {
  getDefaultMakeupProducts,
  type MakeupBrandTier,
  type MakeupProductRec,
} from '@/data/makeupProducts';

export type { MakeupBrandTier, MakeupProductRec };

export interface DnaSwatch {
  feature: string;
  label: string;
  hex: string;
}

export interface PowerSwatch {
  name: string;
  shortName: string;
  hex: string;
  why: string;
}

export interface AnchorNeutral {
  name: string;
  hex: string;
  role: string;
}

export interface SisterBorrow {
  name: string;
  hex: string;
  source: string;
}

export interface MakeupColorRow {
  category: string;
  tone: string;
  hex: string;
  tip: string;
}

export interface ColorFormulaRow {
  label: string;
  formula: string;
  swatches: string[];
}

export interface ClosetNoteRow {
  topic: string;
  guidance: string;
}

export type LeanMode = 'pure' | 'sister' | 'balanced';

export type SkinUndertoneId = 'cool' | 'cool-neutral' | 'neutral' | 'warm-neutral' | 'warm';
export type SurfaceCastId = 'even' | 'redness' | 'tan-glow' | 'olive';

export const SKIN_UNDERTONE_OPTIONS: ReadonlyArray<{
  id: SkinUndertoneId;
  label: string;
  dotHex: string;
  short: string;
}> = [
  { id: 'cool', label: 'Cool', dotHex: '#B89FC0', short: 'Blue / Rosy Base' },
  { id: 'cool-neutral', label: 'Cool-Neutral', dotHex: '#C7B0C4', short: 'Cool-Leaning Neutral' },
  { id: 'neutral', label: 'Neutral', dotHex: '#D6BEAC', short: 'Balanced Base' },
  { id: 'warm-neutral', label: 'Warm-Neutral', dotHex: '#DFBE99', short: 'Warm-Leaning Neutral' },
  { id: 'warm', label: 'Warm', dotHex: '#E8B872', short: 'Golden / Peach Base' },
];

export const SURFACE_CAST_OPTIONS: ReadonlyArray<{
  id: SurfaceCastId;
  label: string;
  dotHex: string;
  short: string;
}> = [
  { id: 'even', label: 'Even Surface', dotHex: '#E4D0C2', short: 'Minimal Surface Shift' },
  { id: 'redness', label: 'Rosy / Redness', dotHex: '#E39AA2', short: 'Surface Pinkness or Flushing' },
  { id: 'tan-glow', label: 'Golden / Tan', dotHex: '#C98A49', short: 'Sun-Kissed Surface Warmth' },
  { id: 'olive', label: 'Olive Cast', dotHex: '#A7AA7F', short: 'Muted Greenish-Gold Cast' },
];

export function getDefaultSkinUndertoneForSeason(seasonSlug: string): SkinUndertoneId {
  const type = getColorTypeBySlug(seasonSlug);
  if (!type) return 'neutral';
  const temp = type.dimensions.temperature;
  if (temp <= 15) return 'cool';
  if (temp < 50) return 'cool-neutral';
  if (temp >= 85) return 'warm';
  return 'warm-neutral';
}

export function buildUndertoneCastStatement(
  undertone: SkinUndertoneId,
  cast: SurfaceCastId,
): string {
  const map: Record<SkinUndertoneId, Record<SurfaceCastId, string>> = {
    cool: {
      even: 'Your skin carries a true cool (blue-rosy) undertone with an even surface cast — cool blue-based colors and silver echo your natural clarity effortlessly.',
      redness:
        'Your skin carries a true cool undertone with a rosy surface cast — cool, blue-based shades and silver calm surface flushing and keep your complexion looking even and luminous.',
      'tan-glow':
        'Your skin carries a true cool undertone beneath a golden surface tan — even when sun-kissed warmth sits on top, your permanent undertone remains cool, so blue-based hues and silver still flatter you most.',
      olive:
        'Your skin carries a true cool undertone beneath a muted olive surface cast — olive overtone can mask coolness at first glance, yet cool blue-based tones and silver clear away sallowness immediately.',
    },
    'cool-neutral': {
      even: 'Your skin carries a cool-neutral undertone with an even surface cast — cool-leaning hues and silver harmonize effortlessly while allowing gentle neutral balance.',
      redness:
        'Your skin carries a cool-neutral undertone with a rosy surface cast — cool, balanced shades and silver soothe surface pinkness without looking stark.',
      'tan-glow':
        'Your skin carries a cool-neutral undertone beneath a golden surface tan — surface warmth may make you look slightly warmer in summer, yet cool-leaning colors and silver remain your most flattering base.',
      olive:
        'Your skin carries a cool-neutral undertone beneath a soft olive surface cast — olive overtone can disguise a cool base, so cool-leaning shades and silver keep your skin bright and clear.',
    },
    neutral: {
      even: 'Your skin carries a balanced neutral undertone with an even surface cast — harmonious mid-temperature colors flatter you best without swinging too icy or overly orange.',
      redness:
        'Your skin carries a balanced neutral undertone with a rosy surface cast — surface redness can make skin appear cooler than it is, so calm, balanced shades even out your complexion cleanly.',
      'tan-glow':
        'Your skin carries a balanced neutral undertone beneath a golden surface tan — sun-kissed warmth sits on the surface while your balanced base shines in colors clear of extreme iciness or heavy orange.',
      olive:
        'Your skin carries a balanced neutral undertone beneath a soft olive surface cast — balanced, harmonious shades bring out your natural glow without emphasizing greenish-yellow shadows.',
    },
    'warm-neutral': {
      even: 'Your skin carries a warm-neutral undertone with an even surface cast — sunlit warm-leaning colors and soft gold bring out your natural radiance effortlessly.',
      redness:
        'Your skin carries a warm-neutral undertone beneath a rosy surface cast — surface pinkness can easily look cool at first glance, yet gentle warmth and gold actually calm the redness and brighten your skin.',
      'tan-glow':
        'Your skin carries a warm-neutral undertone with a golden surface cast — surface warmth reinforces your natural golden base, making warm-leaning hues and soft gold glow seamlessly.',
      olive:
        'Your skin carries a warm-neutral undertone with a soft olive surface cast — warm earthy greens, golden neutrals, and soft gold harmonize with your olive cast and bring instant vibrancy.',
    },
    warm: {
      even: 'Your skin carries a true warm (golden-peach) undertone with an even surface cast — warm yellow-based colors and polished gold illuminate your complexion effortlessly.',
      redness:
        'Your skin carries a true warm undertone beneath a rosy surface cast — surface flushing often tricks warm skin into looking cool, yet warm peach, golden hues, and yellow gold calm the redness immediately.',
      'tan-glow':
        'Your skin carries a true warm undertone with a golden sun-kissed surface cast — warm surface radiance amplifies your golden base, making rich warm hues and yellow gold look luminous.',
      olive:
        'Your skin carries a true warm undertone with a golden-olive surface cast — warm earthy greens, spiced neutrals, and rich gold bring your complexion to life while cool greys dull it.',
    },
  };
  return map[undertone][cast];
}

export function resolveUndertoneCast(data: Pick<
  PersonalizedSheetData,
  'seasonSlug' | 'skinUndertone' | 'surfaceCast' | 'undertoneCastNote'
>): {
  undertoneId: SkinUndertoneId;
  castId: SurfaceCastId;
  undertoneLabel: string;
  undertoneDotHex: string;
  castLabel: string;
  castDotHex: string;
  statement: string;
} {
  const undertoneId = data.skinUndertone ?? getDefaultSkinUndertoneForSeason(data.seasonSlug);
  const castId = data.surfaceCast ?? 'even';
  const undertoneOpt =
    SKIN_UNDERTONE_OPTIONS.find((o) => o.id === undertoneId) ?? SKIN_UNDERTONE_OPTIONS[2];
  const castOpt = SURFACE_CAST_OPTIONS.find((o) => o.id === castId) ?? SURFACE_CAST_OPTIONS[0];
  const statement =
    data.undertoneCastNote?.trim() || buildUndertoneCastStatement(undertoneId, castId);

  return {
    undertoneId,
    castId,
    undertoneLabel: undertoneOpt.label,
    undertoneDotHex: undertoneOpt.dotHex,
    castLabel: castOpt.label,
    castDotHex: castOpt.dotHex,
    statement,
  };
}

export interface ClosetPresetOption {
  id: string;
  chipLabel: string;
  buildNote: (seasonSlug: string) => ClosetNoteRow;
}

export const CONTRAST_DESCRIPTIONS: Record<(typeof CONTRAST_OPTIONS)[number], string> = {
  'Low Contrast':
    'Your features blend gently with minimal light-to-dark jump. Monochrome and soft tonal layering look effortless and refined, while stark black-and-white contrast feels too abrupt.',
  'Medium-Low Contrast':
    'Your features blend smoothly without stark dark-to-light jumps. Tonal dressing (pairing mid-tones with soft lights) looks effortlessly elevated, whereas harsh dark/light splits overwhelm.',
  'Medium Contrast':
    'Your natural coloring carries balanced medium contrast. Pairing your light and dark neutrals with a lively signature hue creates clean, natural harmony.',
  'Medium-High Contrast':
    'Your features have noticeable depth and definition. Grounding looks with your deeper neutrals accented by a crisp lighter tone or rich jewel color highlights your clarity.',
  'High Contrast':
    'Your natural coloring shines in crisp light-against-dark pairings and bold clarity. High contrast brings your features into immediate focus rather than feeling loud.',
};

export function buildWheelCopy(
  seasonSlug: string,
  lean: LeanMode,
): { subPlacement: string; wheelNote: string } {
  const type = getColorTypeBySlug(seasonSlug) ?? COLOR_TYPES[0];
  const sister = getColorTypeBySlug(type.sisterSeason.slug) ?? COLOR_TYPES[0];

  if (lean === 'pure') {
    return {
      subPlacement: `Classic ${type.name}`,
      wheelNote: `Your natural coloring sits squarely at the center of ${type.name} (Primary: ${type.primaryTrait}, Secondary: ${type.secondaryTrait}). Staying anchored in this core palette brings out your brightest, clearest glow.`,
    };
  }
  if (lean === 'balanced') {
    return {
      subPlacement: `${type.name} — balanced with ${sister.name}`,
      wheelNote: `You sit right along the graceful bridge between ${type.name} and ${sister.name}. Your core home is ${type.name}, and you can comfortably weave in selected ${sister.name} tones for extra versatility.`,
    };
  }
  return {
    subPlacement: `${type.name} — leaning gently toward ${sister.name}`,
    wheelNote: `Your coloring sits firmly in ${type.name} (Primary: ${type.primaryTrait}, Secondary: ${type.secondaryTrait}) with a subtle pull toward ${sister.name}. You can selectively borrow ${sister.name} shades while keeping your anchor neutrals grounded in ${type.name}.`,
  };
}

export const CLOSET_PRESET_OPTIONS: ClosetPresetOption[] = [
  {
    id: 'black-closet',
    chipLabel: 'Lots of black in closet',
    buildNote: (slug) => {
      const t = getColorTypeBySlug(slug) ?? COLOR_TYPES[0];
      const darkAlt = t.palette.darkNeutrals[0];
      const lightBuf = t.palette.lightNeutrals[0];
      if (t.family === 'Winter') {
        return {
          topic: 'Wearing Black With Maximum Impact',
          guidance: `Good news — black works naturally in your ${t.name} palette. Keep it crisp and fresh rather than faded, and lift it near your face with ${lightBuf.name} (${lightBuf.hex}) or one of your Power 5 statement shades.`,
        };
      }
      return {
        topic: 'Bridging Black You Already Own',
        guidance: `No need to purge black overnight. Keep black away from your neckline (or below the waist), buffer it near your collarbone with ${lightBuf.name} (${lightBuf.hex}), and reach for ${darkAlt.name} (${darkAlt.hex}) as your softer dark neutral going forward.`,
      };
    },
  },
  {
    id: 'wrong-metal',
    chipLabel: 'Sentimental gold / silver jewelry',
    buildNote: (slug) => {
      const t = getColorTypeBySlug(slug) ?? COLOR_TYPES[0];
      const isWarm = t.dimensions.temperature >= 50;
      return {
        topic: 'Wearing Out-of-Season Metals You Love',
        guidance: isWarm
          ? 'Cool silver or stark chrome reflects greyness near warm skin. Save sentimental silver for rings or bracelets away from your face, and prioritize warm gold, brass, or champagne metals at your ears and neckline.'
          : 'Bright yellow gold reflects sallow warmth under cool skin. Save sentimental yellow gold for rings or bracelets away from your face, and prioritize sterling silver, white gold, or cool pearl at your ears and neckline.',
      };
    },
  },
  {
    id: 'prints-scale',
    chipLabel: 'Prints & pattern contrast',
    buildNote: (slug) => {
      const t = getColorTypeBySlug(slug) ?? COLOR_TYPES[0];
      const isHighChroma = t.dimensions.chroma >= 70;
      return {
        topic: 'Choosing Flattering Prints & Patterns',
        guidance: isHighChroma
          ? `Your ${t.name} clarity shines in crisp, well-defined prints with clean background contrast — avoid muddy, heavily blended, or faded dusty patterns.`
          : `Favor soft tonal prints, blended watercolor patterns, and gentle value transitions rather than stark black-and-white checks or sharp high-contrast stripes.`,
      };
    },
  },
  {
    id: 'minimal-makeup',
    chipLabel: 'Minimal / effortless makeup',
    buildNote: (slug) => {
      const t = getColorTypeBySlug(slug) ?? COLOR_TYPES[0];
      const lip = t.palette.signatureColors[0];
      return {
        topic: 'Effortless 2-Minute Color Polish',
        guidance: `When keeping makeup minimal, a single sheer touch of ${lip.name} (${lip.hex}) on lips and cheeks immediately echoes your ${t.name} harmony without needing full coverage.`,
      };
    },
  },
  {
    id: 'hair-color',
    chipLabel: 'Coloring or highlighting hair',
    buildNote: (slug) => {
      const t = getColorTypeBySlug(slug) ?? COLOR_TYPES[0];
      const isWarm = t.dimensions.temperature >= 50;
      return {
        topic: 'Keeping Hair Color in Harmony',
        guidance: isWarm
          ? `Keep glosses and dimension on the warm side (golden, honey, or warm chestnut) — overly ashy or icy toners can leave your ${t.name} skin looking flat.`
          : `Ask for cool-neutral or ash toners to keep brassiness away — warm golden or caramel highlights compete with your cool ${t.name} undertone.`,
      };
    },
  },
  {
    id: 'bright-hesitant',
    chipLabel: 'New to wearing color',
    buildNote: (slug) => {
      const t = getColorTypeBySlug(slug) ?? COLOR_TYPES[0];
      const neutral = t.palette.darkNeutrals[0];
      const pop = t.palette.signatureColors[0];
      return {
        topic: 'Easing Into Color Naturally',
        guidance: `Start by swapping one neutral at a time (like ${neutral.name}) and introduce color in small, easy doses — a scarf, lip tint, or top in ${pop.name} — until it feels second nature.`,
      };
    },
  },
];

export interface ClientPhotoSlot {
  id: string;
  label: string;
  shortLabel: string;
  url: string;
  /** Cloudflare R2 key (or local key) once persisted */
  r2Key?: string;
  filename?: string;
  contentType?: string;
  /** Static public path (e.g. /models/...) that should not be uploaded to R2 */
  staticUrl?: string;
  /** Raw File kept in memory until saved/uploaded to R2 */
  file?: File;
}

export interface ManualClientPhotoMeta {
  id: string;
  key: string;
  label: string;
  shortLabel: string;
  filename: string;
  contentType: string;
  staticUrl?: string;
  /** Only populated in offline local preview mode */
  previewUrl?: string;
}

export interface ManualClientCallMeta {
  date: string;
  time: string;
  timezone: string;
  clientEmail?: string;
  videoRoomName?: string;
  videoRoomUrl?: string;
  videoHostUrl?: string;
  icsSequence?: number;
  emailSent?: boolean;
  scheduledAt: string;
  updatedAt: string;
}

export interface ManualClientRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  sheet: PersonalizedSheetData;
  coverPhotoIndex: number | null;
  photos: ManualClientPhotoMeta[];
  scheduledCall?: ManualClientCallMeta;
}

export function createManualClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `mc_${crypto.randomUUID()}`;
  }
  return `mc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * True when a client has a live published link AND either unsaved edits in the editor
 * or private Studio saves made after the last time `Update Link` was pushed.
 */
export function hasUnpublishedProfileChanges(
  sheet: PersonalizedSheetData,
  hasUnsavedEdits = false,
): boolean {
  if (!sheet.publishedToken) return false;
  if (hasUnsavedEdits) return true;
  const lastPublishedIso = sheet.publishedUpdatedAt ?? sheet.publishedAt;
  if (!lastPublishedIso || !sheet.updatedAt) return false;
  const updatedMs = new Date(sheet.updatedAt).getTime();
  const publishedMs = new Date(lastPublishedIso).getTime();
  if (Number.isNaN(updatedMs) || Number.isNaN(publishedMs)) return false;
  return updatedMs - publishedMs > 2000;
}

export interface PersonalizedSheetData {
  id: string;
  bookingId?: string;
  updatedAt: string;
  clientName: string;
  sessionDate: string;
  /** Empty string ('') means client has not yet been typed by Chiara */
  seasonSlug: string;
  /** Selected headshot index for the top-right Cover Header (null hides photo) */
  coverPhotoIndex?: number | null;
  /** Persistent private client share link token (/profile?id=<token>) */
  publishedToken?: string;
  /** ISO timestamp when the client share link was first published */
  publishedAt?: string;
  /** ISO timestamp when the live client link was last synced via Publish / Update Link */
  publishedUpdatedAt?: string;
  naturalHairStatus?: string;
  naturalHairDetail?: string;
  clientNotes?: string;
  leanMode?: LeanMode;
  selectedClosetPresets?: string[];
  subPlacement: string;
  wheelNote: string;
  contrastLevel: string;
  contrastNote: string;
  skinUndertone?: SkinUndertoneId;
  surfaceCast?: SurfaceCastId;
  undertoneCastNote?: string;
  colorDna: DnaSwatch[];
  powerFive: PowerSwatch[];
  anchorNeutrals: AnchorNeutral[];
  borrowFromSister: SisterBorrow[];
  makeupColors: MakeupColorRow[];
  makeupBrandTier?: MakeupBrandTier;
  makeupProducts?: MakeupProductRec[];
  colorFormulas: ColorFormulaRow[];
  hairUndertone: string;
  metals: string;
  gemstones: string;
  closetNotes: ClosetNoteRow[];
  chiaraNote: string;
  /** Short pocket-card cheat-sheet strings */
  pocketMetals: string;
  pocketLips: string;
  pocketSkip: string;
}

export const CONTRAST_OPTIONS = [
  'Low Contrast',
  'Medium-Low Contrast',
  'Medium Contrast',
  'Medium-High Contrast',
  'High Contrast',
] as const;

const CONTRAST_DEFAULTS: Record<string, { level: string; note: string }> = {
  'light-spring': {
    level: 'Low Contrast',
    note: 'Your features share a light, airy harmony with very little jump between skin, hair, and eyes. Light tonal combinations and gentle warm pastels illuminate you best.',
  },
  'true-spring': {
    level: 'Medium Contrast',
    note: 'Your warm, clear features carry lively medium contrast. Pair warm light neutrals with fresh, saturated Spring hues for effortless golden radiance.',
  },
  'bright-spring': {
    level: 'High Contrast',
    note: 'Your clarity and contrast are striking. Pair crisp warm whites or deep charcoal-black with vivid, high-chroma accents so your natural brightness shines.',
  },
  'light-summer': {
    level: 'Low Contrast',
    note: 'Your coloring is delicate, cool, and low-contrast. Soft watercolor pairings and light-to-medium tonal layers flatter you far more than stark dark/light splits.',
  },
  'true-summer': {
    level: 'Medium-Low Contrast',
    note: 'Your features blend smoothly without stark dark-to-light jumps. Tonal dressing (pairing mid-tones with soft lights) looks effortlessly elevated, whereas harsh jet black + optic white feels abrupt.',
  },
  'soft-summer': {
    level: 'Low Contrast',
    note: 'Your soft, smoky features harmonize seamlessly with minimal contrast. Monochrome and gentle tonal layering in muted cool shades look refined and expensive.',
  },
  'soft-autumn': {
    level: 'Low Contrast',
    note: 'Your warm-neutral coloring is softly blended. Low-contrast earthy tonal dressing lets your natural warmth glow without harsh edges.',
  },
  'true-autumn': {
    level: 'Medium Contrast',
    note: 'Your golden-rich coloring handles medium contrast beautifully — combine warm ecru or camel with rich chocolate, olive, and spiced harvest hues.',
  },
  'dark-autumn': {
    level: 'Medium-High Contrast',
    note: 'Your deep, velvety features carry natural richness and depth. Anchor looks in dark espresso, olive, or petrol with warm almond or burnished gold contrast.',
  },
  'bright-winter': {
    level: 'High Contrast',
    note: 'Your crystal-clear, high-contrast features thrive on crisp dark-and-light pairings punctuated by an electric cool jewel tone.',
  },
  'true-winter': {
    level: 'High Contrast',
    note: 'Your cool, sharp contrast is built for dramatic light-against-dark pairings — optical white, true black, and pure blue-based jewel tones.',
  },
  'dark-winter': {
    level: 'High Contrast',
    note: 'Your deep, cool drama shines when deep nocturnal shades (ink black, midnight navy, oxblood) are lifted with crisp white or cool jewel accents.',
  },
};

const HAIR_UNDERTONE_DEFAULTS: Record<string, string> = {
  'light-spring': 'Light golden blonde, champagne, or warm strawberry tones harmonize best; avoid heavy ash or dark espresso roots.',
  'true-spring': 'Warm honey, golden copper, and sunlit chestnut bring instant glow; avoid cool ash, platinum, or blue-black.',
  'bright-spring': 'Clear golden brown, bright chestnut, or warm clear blonde with glossy shine; avoid dusty ash or muddy muted tones.',
  'light-summer': 'Cool champagne-ash, pale beige blonde, or soft cool light brown; strictly avoid brassy gold or warm caramel.',
  'true-summer': 'Cool ash, mushroom brown, or neutral-cool pearl tones harmonize best with your skin; avoid warm golden, honey, or copper toners.',
  'soft-summer': 'Soft smoky ash brown, muted taupe-blonde, or blended cool mushroom tones; avoid brassy highlights or jet black.',
  'soft-autumn': 'Soft warm bronde, muted golden brown, or gentle honey-beige blends; avoid icy platinum or harsh blue-black.',
  'true-autumn': 'Rich auburn, chestnut, golden brown, and warm copper glosses amplify your glow; avoid cool ash or icy silver-blonde.',
  'dark-autumn': 'Deep espresso, dark warm chocolate, and subtle burnished bronze dimension; avoid frosty cool ash or pale bleached tones.',
  'bright-winter': 'Glossy jet black, cool deep espresso, or crisp icy platinum with sharp shine; avoid golden caramel or warm bronze.',
  'true-winter': 'Pure blue-black, cool dark espresso, or natural frosty silver-white; avoid any golden, brassy, or warm chestnut tint.',
  'dark-winter': 'Deep ink black, cool dark espresso, or subtle cool plum-brown depth; avoid warm honey, copper, or golden highlights.',
};

const METAL_DEFAULTS: Record<string, { metals: string; gemstones: string; short: string }> = {
  'light-spring': {
    metals: 'Light yellow gold, champagne gold, and delicate rose gold in luminous polished or soft-satin finishes.',
    gemstones: 'Citrine, aquamarine, peach moonstone, warm ivory pearl, and light peridot.',
    short: 'Light Gold · Champagne · Rose Gold',
  },
  'true-spring': {
    metals: 'Polished yellow gold, warm rose gold, and bright brass — skip cool silver or pewter near the face.',
    gemstones: 'Warm turquoise, coral, peridot, golden citrine, and cream pearls.',
    short: 'Polished Yellow Gold · Warm Brass',
  },
  'bright-spring': {
    metals: 'High-shine yellow gold, sleek rose gold, or clean mixed bright gold and silver.',
    gemstones: 'Clear emerald, bright turquoise, sparkling diamond, coral, and warm sapphire.',
    short: 'Polished Gold · Bright Mixed Metals',
  },
  'light-summer': {
    metals: 'Delicate sterling silver, white gold, platinum, and cool champagne pearls; avoid heavy yellow gold.',
    gemstones: 'Aquamarine, rose quartz, lavender amethyst, cool opal, and soft white pearl.',
    short: 'Silver · White Gold · Soft Pearl',
  },
  'true-summer': {
    metals: 'Sterling silver, white gold, platinum, and cool satin pewter — polished or soft-brushed finishes both flatter your coloring.',
    gemstones: 'Blue sapphire, rose quartz, cool amethyst, aquamarine, and white or silver-grey pearl tones.',
    short: 'Sterling Silver · White Gold',
  },
  'soft-summer': {
    metals: 'Brushed or matte sterling silver, soft pewter, satin white gold, and muted rose gold.',
    gemstones: 'Smoky quartz, moonstone, muted amethyst, grey pearl, and dusty blue chalcedony.',
    short: 'Brushed Silver · Pewter · Muted Rose',
  },
  'soft-autumn': {
    metals: 'Brushed matte gold, antique gold, soft bronze, and muted rose gold; avoid glaring mirror-chrome.',
    gemstones: 'Smoky topaz, matte turquoise, olive peridot, champagne quartz, and cream pearls.',
    short: 'Brushed Gold · Antique Bronze',
  },
  'true-autumn': {
    metals: 'Rich yellow gold, warm copper, hammered brass, and burnished bronze.',
    gemstones: 'Amber, tiger’s eye, warm turquoise, carnelian, moss agate, and golden topaz.',
    short: 'Rich Gold · Copper · Warm Brass',
  },
  'dark-autumn': {
    metals: 'Burnished gold, antique brass, deep bronze, and warm gunmetal.',
    gemstones: 'Deep garnet, dark emerald, smoky topaz, tiger’s eye, and warm cognac amber.',
    short: 'Burnished Gold · Bronze · Brass',
  },
  'bright-winter': {
    metals: 'Mirror-bright platinum, white gold, and high-polish silver.',
    gemstones: 'Clear diamond, cobalt sapphire, vivid emerald, ruby, and bright amethyst.',
    short: 'Platinum · High-Polish Silver',
  },
  'true-winter': {
    metals: 'Polished sterling silver, platinum, and white gold exclusively; avoid warm yellow gold or brass.',
    gemstones: 'Icy diamond, royal sapphire, cool blue-red ruby, emerald, and pure white pearls.',
    short: 'Polished Silver · Platinum',
  },
  'dark-winter': {
    metals: 'Polished silver, white gold, platinum, and sleek gunmetal (occasionally delicate light gold near the Autumn border).',
    gemstones: 'Deep ruby, dark emerald, black onyx, deep sapphire, and velvet amethyst.',
    short: 'Silver · White Gold · Gunmetal',
  },
};

function shortLabel(name: string): string {
  const parts = name.split(' ');
  const dropPrefixes = new Set(['Cool', 'Warm', 'Soft', 'Deep', 'Dark', 'Light', 'Bright', 'True', 'Muted', 'Clear', 'Electric', 'Vivid', 'Icy', 'Dusty']);
  if (parts.length > 1 && dropPrefixes.has(parts[0])) {
    return parts.slice(1).join(' ');
  }
  return name;
}

export function createDefaultSheetForSeason(
  seasonSlug: string,
  clientName = '',
  makeupBrandTier: MakeupBrandTier = 'clean',
): PersonalizedSheetData {
  const type = getColorTypeBySlug(seasonSlug) ?? COLOR_TYPES[0];
  const sister = getColorTypeBySlug(type.sisterSeason.slug) ?? COLOR_TYPES[0];
  const contrast = CONTRAST_DEFAULTS[type.slug] ?? {
    level: 'Medium Contrast',
    note: 'Balance light and dark tones in proportion to your natural feature contrast.',
  };
  const metalInfo = METAL_DEFAULTS[type.slug] ?? {
    metals: type.styling.jewelry,
    gemstones: 'Natural stones echoing your seasonal signature colors.',
    short: type.dimensions.temperature >= 50 ? 'Warm Gold' : 'Cool Silver',
  };

  const picks: PaletteSwatch[] = [
    type.palette.signatureColors[0],
    type.palette.signatureColors[2],
    type.palette.signatureColors[5],
    type.palette.signatureColors[7],
    type.palette.accents[0],
  ].filter(Boolean);

  const powerFive: PowerSwatch[] = picks.map((s) => ({
    name: s.name,
    shortName: shortLabel(s.name),
    hex: s.hex,
    why: `Echoes your ${type.name} ${type.primaryTrait.toLowerCase()} and ${type.secondaryTrait.toLowerCase()} harmony effortlessly.`,
  }));

  const anchorNeutrals: AnchorNeutral[] = [
    {
      name: type.palette.darkNeutrals[0].name,
      hex: type.palette.darkNeutrals[0].hex,
      role: 'Primary Dark Anchor',
    },
    {
      name: type.palette.darkNeutrals[1].name,
      hex: type.palette.darkNeutrals[1].hex,
      role: 'Secondary Dark Neutral',
    },
    {
      name: type.palette.lightNeutrals[1].name,
      hex: type.palette.lightNeutrals[1].hex,
      role: 'Everyday Light Base',
    },
  ];

  const borrowFromSister: SisterBorrow[] = sister.palette.signatureColors
    .slice(0, 3)
    .map((s) => ({
      name: s.name,
      hex: s.hex,
      source: sister.name,
    }));

  const isWarm = type.dimensions.temperature >= 50;
  const lipEveryday = type.palette.signatureColors[0];
  const lipStatement = type.palette.accents[0];
  const blushTone = type.palette.signatureColors[1] ?? lipEveryday;
  const eyeTone = type.palette.darkNeutrals[1] ?? type.palette.darkNeutrals[0];

  const makeupColors: MakeupColorRow[] = [
    {
      category: 'Everyday Lip Family',
      tone: `${lipEveryday.name} & Soft ${isWarm ? 'Warm' : 'Cool'} Natural Tints`,
      hex: lipEveryday.hex,
      tip: isWarm
        ? 'Look for golden, peachy, or warm rosy undertones; avoid blue-pink or frosty lavender.'
        : 'Look for cool rose, berry, or blue-pink undertones; avoid orange, peach, or warm terracotta.',
    },
    {
      category: 'Statement Lip Family',
      tone: `${lipStatement.name} & Rich ${type.family} Statement Tones`,
      hex: lipStatement.hex,
      tip: type.styling.makeup,
    },
    {
      category: 'Cheek / Blush Family',
      tone: `Soft ${blushTone.name} Flush`,
      hex: blushTone.hex,
      tip: isWarm
        ? 'Warm peach, apricot, coral, or terracotta-bronze echoes sunlit warmth cleanly.'
        : 'Cool rose, petal pink, mauve, or soft berry mimics your natural flush cleanly.',
    },
    {
      category: 'Eye & Liner Tones',
      tone: `${eyeTone.name} & Harmonious ${type.family} Neutrals`,
      hex: eyeTone.hex,
      tip: `Reach for ${type.palette.darkNeutrals[0].name.toLowerCase()} or ${type.palette.darkNeutrals[1].name.toLowerCase()} for flattering eye definition aligned to your depth.`,
    },
  ];

  const colorFormulas: ColorFormulaRow[] = [
    {
      label: 'Tonal Everyday Pairing',
      formula: `Pair ${type.palette.lightNeutrals[0].name} with ${type.palette.darkNeutrals[0].name}, finished with ${metalInfo.short.split('·')[0].trim().toLowerCase()} jewelry and a ${lipEveryday.name.toLowerCase()} lip.`,
      swatches: [
        type.palette.lightNeutrals[0].hex,
        type.palette.darkNeutrals[0].hex,
        type.palette.lightNeutrals[2].hex,
        lipEveryday.hex,
      ],
    },
    {
      label: 'Balanced Signature Pairing',
      formula: `Ground ${picks[0].name} with ${type.palette.darkNeutrals[1].name} and ${type.palette.lightNeutrals[1].name} for effortless ${contrast.level.toLowerCase()} harmony.`,
      swatches: [
        type.palette.darkNeutrals[1].hex,
        picks[0].hex,
        type.palette.lightNeutrals[1].hex,
        picks[2].hex,
      ],
    },
    {
      label: 'Rich Statement Pairing',
      formula: `Anchor ${picks[2].name} or ${picks[3].name} with ${type.palette.darkNeutrals[0].name} and a ${lipStatement.name} focal accent.`,
      swatches: [
        picks[2].hex,
        picks[3].hex,
        type.palette.darkNeutrals[0].hex,
        lipStatement.hex,
      ],
    },
  ];

  const now = new Date();
  const monthYear = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const defaultUndertone = getDefaultSkinUndertoneForSeason(type.slug);
  const defaultCast: SurfaceCastId = 'even';

  return {
    id: `draft-${Date.now()}`,
    updatedAt: now.toISOString(),
    clientName,
    sessionDate: monthYear,
    seasonSlug: type.slug,
    subPlacement: `${type.name} — leaning gently toward ${sister.name}`,
    wheelNote: `Your coloring sits squarely in ${type.name} (Primary: ${type.primaryTrait}, Secondary: ${type.secondaryTrait}) with a harmonious flow toward ${sister.name}. You can selectively borrow ${sister.name} tones while staying anchored in your core palette.`,
    contrastLevel: contrast.level,
    contrastNote: contrast.note,
    skinUndertone: defaultUndertone,
    surfaceCast: defaultCast,
    undertoneCastNote: buildUndertoneCastStatement(defaultUndertone, defaultCast),
    colorDna: [
      { feature: 'Skin Undertone', label: isWarm ? 'Warm Neutral Skin' : 'Cool Neutral Skin', hex: isWarm ? '#E7C8B3' : '#E8CFCB' },
      { feature: 'Natural Hair', label: `${type.family} Hair Tone`, hex: type.palette.darkNeutrals[0].hex },
      { feature: 'Iris Base', label: 'Primary Eye Tone', hex: type.palette.signatureColors[6]?.hex ?? '#6E7F8F' },
      { feature: 'Limbal Ring', label: 'Eye Depth Ring', hex: type.palette.darkNeutrals[1].hex },
      { feature: 'Natural Lip', label: 'Natural Lip Flush', hex: lipEveryday.hex },
    ],
    powerFive,
    anchorNeutrals,
    borrowFromSister,
    makeupColors,
    makeupBrandTier,
    makeupProducts: getDefaultMakeupProducts(type.slug, makeupBrandTier),
    colorFormulas,
    hairUndertone: HAIR_UNDERTONE_DEFAULTS[type.slug] ?? '',
    metals: metalInfo.metals,
    gemstones: metalInfo.gemstones,
    closetNotes: [
      {
        topic: 'Bridging Out-of-Season Pieces You Love',
        guidance: `Keep colors outside your ${type.name} palette away from your face (below the waist or in accessories), or buffer them near the neckline with ${type.palette.lightNeutrals[0].name} (${type.palette.lightNeutrals[0].hex}) and a flattering lip in your palette.`,
      },
      {
        topic: 'Metals Near Your Face',
        guidance: `Prioritize ${metalInfo.short.toLowerCase()} for earrings, glasses frames, and necklaces closest to your jawline.`,
      },
    ],
    chiaraNote: `Seeing your complexion come alive during our ${type.name} color demos was such a joy. Trust your pull toward ${type.tagline.toLowerCase()} tones — when your colors work with you, getting dressed becomes effortless.`,
    pocketMetals: metalInfo.short,
    pocketLips: `${shortLabel(lipEveryday.name)} · ${shortLabel(lipStatement.name)}`,
    pocketSkip: type.palette.avoid
      .slice(0, 3)
      .map((a) => shortLabel(a.name))
      .join(' · '),
  };
}

export const SAMPLE_CLIENT_SHEET: PersonalizedSheetData = {
  id: 'sample-claire-bennett',
  updatedAt: '2026-12-08T00:00:00.000Z',
  clientName: 'Claire Bennett',
  sessionDate: 'December 2026',
  seasonSlug: 'true-summer',
  subPlacement: 'True Summer — leaning gently toward Light Summer',
  wheelNote:
    'You sit squarely in True Summer (pure cool undertone, zero golden warmth) with a subtle pull toward Light Summer. You can freely borrow Light Summer’s airier pastels — skip Soft Summer’s muddier smoky greys.',
  contrastLevel: 'Medium-Low Contrast',
  contrastNote:
    'Your features blend smoothly without stark dark-to-light jumps. Tonal dressing (pairing mid-tones with soft lights) looks effortlessly elevated on you, whereas high-contrast jet black + optic white feels abrupt.',
  skinUndertone: 'cool',
  surfaceCast: 'redness',
  undertoneCastNote:
    'Your skin carries a true cool (blue-rosy) undertone with a light rosy surface cast — cool, blue-based shades like Wedgewood Blue and Dusty Rose calm surface flushing and keep your complexion looking even and luminous.',
  colorDna: [
    { feature: 'Skin Undertone', label: 'Cool Rosy Porcelain', hex: '#E8CFCB' },
    { feature: 'Natural Hair', label: 'Cool Ash Brown', hex: '#6F635D' },
    { feature: 'Iris Base', label: 'Slate Blue-Grey', hex: '#708799' },
    { feature: 'Limbal Ring', label: 'Muted Charcoal Blue', hex: '#465463' },
    { feature: 'Natural Lip', label: 'Soft Rose Mauve', hex: '#C68896' },
  ],
  powerFive: [
    { name: 'Wedgewood Blue', shortName: 'Wedgewood', hex: '#6B97C4', why: 'Mirrors your iris and brightens the whites of your eyes instantly.' },
    { name: 'Dusty Rose', shortName: 'Dusty Rose', hex: '#E084A6', why: 'Echoes your natural cheek flush for effortless warmth-free glow.' },
    { name: 'Spruce Teal', shortName: 'Spruce', hex: '#488D89', why: 'Brings crisp depth without feeling heavy or overpowering.' },
    { name: 'Cool Raspberry', shortName: 'Raspberry', hex: '#C1537F', why: 'Your signature "wow" statement color for evening and lips.' },
    { name: 'Cool Lavender', shortName: 'Lavender', hex: '#9D89CA', why: 'Softens redness and flatters your Light Summer lean.' },
  ],
  anchorNeutrals: [
    { name: 'Soft Navy', hex: '#495871', role: 'Primary Dark Anchor' },
    { name: 'Cool Charcoal', hex: '#545963', role: 'Soft Black Replacement' },
    { name: 'Silver Mist', hex: '#DCE0E6', role: 'Everyday Light Neutral' },
  ],
  borrowFromSister: [
    { name: 'Powder Blue', hex: '#95C5EB', source: 'Light Summer' },
    { name: 'Seafoam Mint', hex: '#82D4C7', source: 'Light Summer' },
    { name: 'Rose Petal', hex: '#F186AE', source: 'Light Summer' },
  ],
  makeupColors: [
    {
      category: 'Everyday Lip Family',
      tone: 'Sheer Dusty Rose & Soft Cool Mauve',
      hex: '#C9899C',
      tip: 'Look for blue-pink or rosy-mauve undertones in satin or sheer balmy finishes; skip peach, coral, or warm brown nudes.',
    },
    {
      category: 'Statement Lip Family',
      tone: 'Cool Raspberry & Blue-Based Berry',
      hex: '#A84B6E',
      tip: 'Choose berry, rosewood, or cool plum-red tones over orange-reds or stark neon magenta.',
    },
    {
      category: 'Cheek / Blush Family',
      tone: 'Cool Petal Pink & Muted Rose',
      hex: '#D48AA2',
      tip: 'Echoes your natural cool flush cleanly; avoid warm apricot, terracotta, or golden-orange bronzers.',
    },
    {
      category: 'Eye & Liner Tones',
      tone: 'Cool Taupe, Slate Navy & Soft Plum',
      hex: '#5E5B6B',
      tip: 'Use cool charcoal, smoky taupe, slate blue, or muted plum for definition instead of stark jet black or warm bronze.',
    },
  ],
  makeupBrandTier: 'clean',
  makeupProducts: getDefaultMakeupProducts('true-summer', 'clean'),
  colorFormulas: [
    {
      label: 'Tonal Light + Mid Pairing',
      formula:
        'Combine a light neutral (Silver Mist) with a soft dark neutral (Soft Navy), finished with silver jewelry and a sheer dusty rose lip.',
      swatches: ['#DCE0E6', '#495871', '#C8D0DB', '#E084A6'],
    },
    {
      label: 'Balanced Medium Contrast',
      formula:
        'Ground a signature mid-tone (Wedgewood Blue) with Cool Charcoal and a soft Rose Sand accent for calm, effortless polish.',
      swatches: ['#545963', '#6B97C4', '#CEC5C7', '#C8D0DB'],
    },
    {
      label: 'Rich Cool Statement',
      formula:
        'Anchor deeper color (Spruce Teal or Berry Wine) with Plum Charcoal and a Cool Raspberry accent for high-impact evening harmony.',
      swatches: ['#488D89', '#A3426E', '#5F4C58', '#C1537F'],
    },
  ],
  hairUndertone:
    'Cool ash, mushroom brown, or neutral-cool pearl tones harmonize best with your skin. Avoid warm golden, honey, caramel, or copper undertones that fight your cool complexion.',
  metals:
    'Sterling silver, white gold, platinum, and cool satin pewter — polished or soft-brushed finishes both flatter your coloring.',
  gemstones:
    'Blue sapphire, rose quartz, cool amethyst, aquamarine, and white or silver-grey pearl tones.',
  closetNotes: [
    {
      topic: 'Bridging Black You Already Own',
      guidance:
        'You shared that much of your closet is black. Keep dark neutrals below the waist or away from your neckline, and whenever black sits near your face, break it up with Soft White (#F2F4F7) or Dusty Rose (#E084A6) near the collarbone plus a cool berry lip to soften the contrast.',
    },
    {
      topic: 'Warm Gold Jewelry You Love',
      guidance:
        'Bright yellow gold casts a sallow reflection under your jawline. Save warm gold for rings or bracelets away from your face, and keep metals near your face in sterling silver, white gold, or cool pearl.',
    },
    {
      topic: 'Prints & Contrast Balance',
      guidance:
        'Favor soft tonal prints, blended watercolor patterns, and gentle contrast rather than sharp black-and-white checks or stark color-blocking.',
    },
  ],
  chiaraNote:
    "Claire, the moment we compared Wedgewood Blue and Cool Raspberry against your daylight photo during our color demos, your whole complexion lit up — every bit of redness calmed and your eyes looked twice as bright. Trust your pull toward serene, watery tones, and remember you don't need loud contrast to stand out. Your quiet coolness is your signature.",
  pocketMetals: 'Sterling Silver · White Gold',
  pocketLips: 'Dusty Rose · Cool Raspberry',
  pocketSkip: 'Orange · Camel · Jet Black',
};

export const NEUTRAL_DNA_PLACEHOLDER_HEX = '#D4CFC9';

/**
 * Create a completely unbiased, untyped client workspace before Chiara runs
 * private Color Demos and assigns a Color Type.
 */
export function createUntypedSheet(
  clientName = '',
  opts?: {
    bookingId?: string;
    sessionDate?: string;
    naturalHairStatus?: string;
    naturalHairDetail?: string;
    clientNotes?: string;
  },
): PersonalizedSheetData {
  const today =
    opts?.sessionDate ||
    new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });

  return {
    id: opts?.bookingId
      ? `client-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      : createManualClientId(),
    bookingId: opts?.bookingId,
    updatedAt: new Date().toISOString(),
    clientName,
    sessionDate: today,
    seasonSlug: '',
    coverPhotoIndex: 0,
    naturalHairStatus: opts?.naturalHairStatus,
    naturalHairDetail: opts?.naturalHairDetail,
    clientNotes: opts?.clientNotes,
    leanMode: 'sister',
    selectedClosetPresets: ['black-closet', 'wrong-metal'],
    subPlacement: '',
    wheelNote: '',
    contrastLevel: '',
    contrastNote: '',
    colorDna: [
      { feature: 'Skin Undertone', label: 'Not sampled', hex: NEUTRAL_DNA_PLACEHOLDER_HEX },
      { feature: 'Natural Hair', label: 'Not sampled', hex: NEUTRAL_DNA_PLACEHOLDER_HEX },
      { feature: 'Eye Color', label: 'Not sampled', hex: NEUTRAL_DNA_PLACEHOLDER_HEX },
      { feature: 'Lip Flush', label: 'Not sampled', hex: NEUTRAL_DNA_PLACEHOLDER_HEX },
      { feature: 'Vein / Cheek', label: 'Not sampled', hex: NEUTRAL_DNA_PLACEHOLDER_HEX },
    ],
    powerFive: [],
    anchorNeutrals: [],
    borrowFromSister: [],
    makeupColors: [],
    makeupBrandTier: 'clean',
    makeupProducts: [],
    colorFormulas: [],
    hairUndertone: '',
    metals: '',
    gemstones: '',
    closetNotes: [],
    chiaraNote: '',
    pocketMetals: '',
    pocketLips: '',
    pocketSkip: '',
  };
}
