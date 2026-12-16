export type SeasonFamily = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export interface PaletteSwatch {
  name: string;
  hex: string;
}

export interface CelebrityExample {
  name: string;
  image: string;
  note: string;
  credit?: string;
}

export interface SeasonArchetype {
  title: string;
  traits: [string, string, string];
  description: string;
}

export interface ColorTypeData {
  slug: string;
  name: string;
  family: SeasonFamily;
  tagline: string;
  archetype: SeasonArchetype;
  primaryTrait: string;
  secondaryTrait: string;
  flowsToward: string;
  sisterSeason: {
    name: string;
    slug: string;
  };
  dimensions: {
    /** 0 = Cool, 100 = Warm */
    temperature: number;
    temperatureLabel: string;
    /** 0 = Dark, 100 = Light */
    value: number;
    valueLabel: string;
    /** 0 = Muted/Soft, 100 = Bright/Clear */
    chroma: number;
    chromaLabel: string;
  };
  summary: string;
  description: string[];
  /** 5 representative colors for overview preview strips */
  previewHexes: [string, string, string, string, string];
  palette: {
    lightNeutrals: PaletteSwatch[];
    darkNeutrals: PaletteSwatch[];
    signatureColors: PaletteSwatch[];
    accents: PaletteSwatch[];
    avoid: PaletteSwatch[];
  };
  avoidSummary: string;
  styling: {
    clothing: string;
    jewelry: string;
    makeup: string;
  };
  celebrities: [CelebrityExample, CelebrityExample, CelebrityExample];
}

export const SEASON_FAMILIES: {
  family: SeasonFamily;
  subtitle: string;
  accent: string;
  summary: string;
}[] = [
  {
    family: 'Spring',
    subtitle: 'Warm · Clear · Sunlit',
    accent: '#C83E4D',
    summary:
      'Spring types carry golden warmth and fresh clarity — from delicate, airy pastels to sunlit tropical vibrancy.',
  },
  {
    family: 'Summer',
    subtitle: 'Cool · Soft · Misty',
    accent: '#4A6DA1',
    summary:
      'Summer types radiate cool, blue-undertoned elegance — ranging from featherlight pastels to smoky, blended mid-tones.',
  },
  {
    family: 'Autumn',
    subtitle: 'Warm · Earthy · Rich',
    accent: '#B45309',
    summary:
      'Autumn types glow in warm, grounded richness — spanning hushed sage and camel to velvety spiced espresso and rust.',
  },
  {
    family: 'Winter',
    subtitle: 'Cool · Crisp · Dramatic',
    accent: '#8B1538',
    summary:
      'Winter types shine in cool, high-contrast clarity — from electric jewel tones and optic white to deep nocturnal velvet.',
  },
];

/**
 * All 12 seasonal color types aligned to the standard 12-Season Color Analysis
 * (Sci\ART Munsell Hue / Value / Chroma) framework as codified by The Concept Wardrobe.
 */
export const COLOR_TYPES: ColorTypeData[] = [
  // =========================================================================
  // 1. SPRING
  // =========================================================================
  {
    slug: 'light-spring',
    name: 'Light Spring',
    family: 'Spring',
    tagline: 'Airy, sunlit, and delicately warm',
    archetype: {
      title: 'The Morning Light',
      traits: ['Radiant', 'Approachable', 'Fresh'],
      description:
        'Light Spring carries the unmistakable lift of first sunlight after a long winter — airy, optimistic, and effortlessly inviting. Your presence feels open, lively, and gently luminous, thriving in crisp daylight tones and delicate warmth rather than anything heavy or severe. You shine most when your wardrobe feels breezy, fresh, and quietly joyful.',
    },
    primaryTrait: 'Light',
    secondaryTrait: 'Warm',
    flowsToward: 'Light Summer',
    sisterSeason: { name: 'Light Summer', slug: 'light-summer' },
    dimensions: {
      temperature: 68,
      temperatureLabel: 'Warm-Neutral',
      value: 88,
      valueLabel: 'Light',
      chroma: 64,
      chromaLabel: 'Clear-Delicate',
    },
    summary:
      'Defined first by lightness and second by gentle golden warmth, Light Spring thrives in sunlit pastels, warm ivories, peach, and fresh aqua.',
    description: [
      'Light Spring sits on the delicate border between Spring and Summer. Your natural coloring has low-to-medium contrast and an unmistakably light, luminous quality — think golden blonde or strawberry hair, clear blue, green, or light hazel eyes, and warm-neutral ivory or peachy skin.',
      'Your best colors resemble a sunlit garden in early morning: light, warm, and clear without ever feeling heavy or harsh. Rather than stark black or optic white, warm ivories, light camel, soft peach, buttercup yellow, and warm aqua bring instant radiance to your complexion.',
    ],
    previewHexes: ['#FAF3E3', '#FFAD87', '#F8DF72', '#7AD1B8', '#7BA7E0'],
    palette: {
      lightNeutrals: [
        { name: 'Warm Ivory', hex: '#FAF3E3' },
        { name: 'Champagne Cream', hex: '#F4E4C8' },
        { name: 'Light Camel', hex: '#E3CFAF' },
        { name: 'Warm Stone', hex: '#D8D3C4' },
      ],
      darkNeutrals: [
        { name: 'Warm Taupe', hex: '#8E8577' },
        { name: 'Sage Grey', hex: '#7B8271' },
        { name: 'Golden Cocoa', hex: '#8F6F52' },
        { name: 'Soft Denim', hex: '#5E7180' },
      ],
      signatureColors: [
        { name: 'Warm Peach', hex: '#FFAD87' },
        { name: 'Light Coral', hex: '#FF8B7B' },
        { name: 'Apricot', hex: '#F9C9A8' },
        { name: 'Buttercup', hex: '#F8DF72' },
        { name: 'Spring Leaf', hex: '#BCE08A' },
        { name: 'Warm Mint', hex: '#7AD1B8' },
        { name: 'Light Aqua', hex: '#6EC6C5' },
        { name: 'Periwinkle Blue', hex: '#7BA7E0' },
        { name: 'Warm Lilac', hex: '#C99CE6' },
        { name: 'Flamingo Pink', hex: '#FF9BB3' },
      ],
      accents: [
        { name: 'Warm Poppy', hex: '#F76E62' },
        { name: 'Daffodil', hex: '#F5C242' },
        { name: 'Clear Turquoise', hex: '#4CC3AD' },
        { name: 'Soft Terracotta', hex: '#E88B68' },
        { name: 'Fresh Lime', hex: '#A3D977' },
        { name: 'Watermelon Sorbet', hex: '#F28EA8' },
      ],
      avoid: [
        { name: 'True Black', hex: '#101012' },
        { name: 'Deep Burgundy', hex: '#5E1226' },
        { name: 'Heavy Burnt Rust', hex: '#8C331A' },
        { name: 'Icy Charcoal', hex: '#383E46' },
      ],
    },
    avoidSummary:
      'Heavy, dark, and cool colors — especially true black, deep plum, and dark espresso — overpower your light contrast and cast shadows on the face.',
    styling: {
      clothing:
        'Keep outfits light and tonal using warm ivory, camel, and gentle pastel combinations rather than stark dark-versus-light contrast.',
      jewelry:
        'Delicate light yellow gold, champagne gold, and soft rose gold with luminous stones like citrine, aquamarine, or warm pearl.',
      makeup:
        'Peachy-pink blush, warm champagne highlighter, soft golden-taupe eyes, and sheer coral, apricot, or warm rose-pink lips.',
    },
    celebrities: [
      {
        name: 'Warm Ivory & Light Peach',
        image: '/models/light-spring-1.webp',
        note: 'Golden-blonde hair, clear light blue eyes, and low-contrast peach skin illuminated by warm ivory knitwear and delicate gold hoops.',
      },
      {
        name: 'Soft Apricot & Honey Brown',
        image: '/models/light-spring-2.webp',
        note: 'Sunlit honey-brown hair, clear warm amber eyes, and luminous peachy-ivory skin harmonized with soft apricot knitwear, sheer coral-peach lip, and fine yellow gold hoops.',
      },
      {
        name: 'Light Aqua & Champagne',
        image: '/models/light-spring-3.webp',
        note: 'Sunlit golden-blonde hair and sparkling aqua-grey eyes brightened by airy pastel aqua, sheer coral-pink gloss, and warm pearls.',
      },
    ],
  },
  {
    slug: 'true-spring',
    name: 'True Spring',
    family: 'Spring',
    tagline: 'Pure golden warmth and sunlit vibrancy',
    archetype: {
      title: 'The Sunlit Optimist',
      traits: ['Vibrant', 'Warmhearted', 'Magnetic'],
      description:
        'True Spring holds pure, golden energy — like an orchard in full bloom under a clear blue sky. Your natural coloring radiates warmth, vitality, and unmistakable charm that draws people in immediately. You come alive in sunlit, clear hues that echo your upbeat spirit rather than muted, shadowy, or overly restrained tones.',
    },
    primaryTrait: 'Warm',
    secondaryTrait: 'Bright',
    flowsToward: 'True Autumn',
    sisterSeason: { name: 'True Autumn', slug: 'true-autumn' },
    dimensions: {
      temperature: 95,
      temperatureLabel: 'Fully Warm',
      value: 66,
      valueLabel: 'Medium-Light',
      chroma: 78,
      chromaLabel: 'Clear & Bright',
    },
    summary:
      'The golden heart of Spring: purely warm with zero coolness or greyness, glowing in marigold, coral, poppy red, apple green, and bright turquoise.',
    description: [
      'True Spring is the classic, unadulterated Spring season. Every feature carries unmistakable golden warmth — from honey blonde, copper, or golden brown hair to warm green, amber, or bright turquoise-blue eyes and sun-kissed skin.',
      'Your palette looks like a fresh box of sunlit pigments: clean, saturated, and completely free of ash or coolness. Warm ivory, golden camel, marigold, coral, poppy red, bright turquoise, and kelly green echo your natural golden glow effortlessly.',
    ],
    previewHexes: ['#F9C72E', '#F06449', '#E63F32', '#6CB83F', '#2BB5A3'],
    palette: {
      lightNeutrals: [
        { name: 'Warm Cream', hex: '#FDF6E3' },
        { name: 'Honey Sand', hex: '#F3DFBA' },
        { name: 'Golden Camel', hex: '#E4C393' },
        { name: 'Warm Khaki', hex: '#D6C29F' },
      ],
      darkNeutrals: [
        { name: 'Milk Chocolate', hex: '#6D4C34' },
        { name: 'Warm Bronze', hex: '#5E5238' },
        { name: 'Moss Olive', hex: '#4E6140' },
        { name: 'Warm Navy', hex: '#335C7A' },
      ],
      signatureColors: [
        { name: 'Marigold', hex: '#F9C72E' },
        { name: 'Mango', hex: '#F59B23' },
        { name: 'Warm Coral', hex: '#F06449' },
        { name: 'Poppy Red', hex: '#E63F32' },
        { name: 'Warm Flamingo', hex: '#F27D9B' },
        { name: 'Kelly Green', hex: '#6CB83F' },
        { name: 'Bright Turquoise', hex: '#2BB5A3' },
        { name: 'Clear Warm Blue', hex: '#3E8EDE' },
        { name: 'Warm Violet', hex: '#9D6DC2' },
        { name: 'Golden Apricot', hex: '#D9822B' },
      ],
      accents: [
        { name: 'Vermilion', hex: '#FF4F40' },
        { name: 'Sunburst Yellow', hex: '#FFD43B' },
        { name: 'Jade Spring', hex: '#19B58C' },
        { name: 'Tangerine', hex: '#FF7A59' },
        { name: 'Apple Green', hex: '#8CD147' },
        { name: 'Geranium Pink', hex: '#E85B88' },
      ],
      avoid: [
        { name: 'Stark Black', hex: '#0B0B0D' },
        { name: 'Optic Blue-White', hex: '#F5F9FF' },
        { name: 'Dusty Lavender', hex: '#A496B0' },
        { name: 'Cool Slate Grey', hex: '#6D7A89' },
      ],
    },
    avoidSummary:
      'Cool, blue-based, and dusty greyed tones — along with stark black and icy white — fight your pure golden undertone and make skin look sallow.',
    styling: {
      clothing:
        'Anchor outfits in golden camel, warm cream, or warm navy and pair them with clear, joyful pops of coral, kelly green, or turquoise.',
      jewelry:
        'Polished yellow gold is your signature metal; brass, warm rose gold, turquoise, peridot, and coral gemstones shine against your skin.',
      makeup:
        'Golden bronzer, warm peach or coral blush, bronze and warm champagne lids, and lively coral, tangerine, or warm tomato-red lips.',
    },
    celebrities: [
      {
        name: 'Warm Coral & Golden Auburn',
        image: '/models/true-spring-1.webp',
        note: 'Golden-copper hair and warm green eyes brought to life by soft coral knitwear, peachy-nude lips, and sculpted yellow gold.',
      },
      {
        name: 'Clear Turquoise & Golden Amber',
        image: '/models/true-spring-2.webp',
        note: 'Warm golden-caramel skin, honey-amber hair, and bright warm brown eyes glowing against clear turquoise cotton, sheer peach gloss, and polished gold hoops.',
      },
      {
        name: 'Golden Camel & Sunlit Blonde',
        image: '/models/true-spring-3.webp',
        note: 'Honey-golden hair and bright turquoise-green eyes balanced by golden camel knitwear, warm coral lips, and yellow gold studs.',
      },
    ],
  },
  {
    slug: 'bright-spring',
    name: 'Bright Spring',
    family: 'Spring',
    tagline: 'Luminous, high-chroma, and warm-clear',
    archetype: {
      title: 'The Luminous Spark',
      traits: ['Vivid', 'Expressive', 'Dynamic'],
      description:
        'Bright Spring is pure kinetic brilliance — crisp, crystal-clear, and impossible to overlook. Your natural contrast and clarity give you an electric, modern polish that makes lively hues look effortless rather than loud. When you wear clean, high-energy color with crisp definition, your whole presence lights up the room.',
    },
    primaryTrait: 'Bright',
    secondaryTrait: 'Warm',
    flowsToward: 'Bright Winter',
    sisterSeason: { name: 'Bright Winter', slug: 'bright-winter' },
    dimensions: {
      temperature: 66,
      temperatureLabel: 'Warm-Neutral',
      value: 58,
      valueLabel: 'Medium',
      chroma: 94,
      chromaLabel: 'Very Bright',
    },
    summary:
      'Sitting on the electric edge between Spring and Winter, Bright Spring commands vivid, crystal-clear colors like electric coral, emerald, cobalt, and warm black.',
    description: [
      'Bright Spring is the highest-contrast, most saturated Spring type. Borrowing clarity and depth from Bright Winter while keeping a warm golden undertone, Bright Springs often have striking jewel-bright eyes or crisp contrast between hair, eyes, and skin.',
      'Your colors are pure, energetic, and utterly un-muddied: vivid coral, hot watermelon, bright emerald, clear turquoise, electric cobalt, and lemon yellow. Because of your Winter influence, you are the one Spring type who can carry a warm charcoal-black paired with vivid color.',
    ],
    previewHexes: ['#FF4D5A', '#FFE01B', '#00C47D', '#00B7C2', '#1E78E6'],
    palette: {
      lightNeutrals: [
        { name: 'Warm White', hex: '#FCFBF5' },
        { name: 'Ivory Silk', hex: '#F5EED8' },
        { name: 'Light Stone', hex: '#DFD5C0' },
        { name: 'Clear Taupe', hex: '#C7B69E' },
      ],
      darkNeutrals: [
        { name: 'Warm Black', hex: '#2A2825' },
        { name: 'Warm Charcoal', hex: '#3E3B36' },
        { name: 'Deep Espresso', hex: '#543E32' },
        { name: 'Bright Navy', hex: '#1F3D66' },
      ],
      signatureColors: [
        { name: 'Electric Coral', hex: '#FF4D5A' },
        { name: 'Vivid Watermelon', hex: '#FF3B7F' },
        { name: 'Tangelo', hex: '#FF8C1A' },
        { name: 'Lemon Sun', hex: '#FFE01B' },
        { name: 'Clear Emerald', hex: '#00C47D' },
        { name: 'Vivid Turquoise', hex: '#00B7C2' },
        { name: 'Clear Cobalt', hex: '#1E78E6' },
        { name: 'Bright Violet', hex: '#8B42D6' },
        { name: 'True Scarlet', hex: '#E62632' },
        { name: 'Electric Lime', hex: '#7ED321' },
      ],
      accents: [
        { name: 'Flame Orange', hex: '#FF6B4A' },
        { name: 'Caribbean Aqua', hex: '#00D4B4' },
        { name: 'Hot Flamingo', hex: '#FF52A8' },
        { name: 'Canary Gold', hex: '#FFCA00' },
        { name: 'Royal Sapphire', hex: '#2B5CE6' },
        { name: 'Clear Berry', hex: '#B83280' },
      ],
      avoid: [
        { name: 'Dusty Taupe', hex: '#9E938B' },
        { name: 'Muted Mauve', hex: '#9E7B88' },
        { name: 'Muddy Olive', hex: '#787354' },
        { name: 'Faded Slate', hex: '#7C8791' },
      ],
    },
    avoidSummary:
      'Muted, dusty, and heavily greyed shades dampen your natural brilliance and immediately make your complexion look dull or tired.',
    styling: {
      clothing:
        'Embrace crisp contrast: pair warm white, bright navy, or warm charcoal-black with at least one clear, saturated statement color.',
      jewelry:
        'High-shine polished yellow gold, sleek rose gold, or mixed bright gold and silver — shiny finishes echo your natural clarity better than brushed matte.',
      makeup:
        'Clean, glowing skin with defined lashes and a bright, clear lip in poppy red, vivid coral, or watermelon pink.',
    },
    celebrities: [
      {
        name: 'Poppy Coral & Crystal Blue',
        image: '/models/bright-spring-1.webp',
        note: 'High-contrast dark chestnut hair and jewel-bright blue eyes energized by vivid poppy-coral knitwear, hot flamingo lips, and bright gold hoops.',
      },
      {
        name: 'Clear Turquoise & Electric Coral',
        image: '/models/bright-spring-2.webp',
        note: 'Radiant warm-golden complexion and bright dark eyes popping against vivid turquoise, glossy electric-coral lips, and high-polish gold.',
      },
      {
        name: 'Bright Aqua & Clear Coral',
        image: '/models/bright-spring-3.webp',
        note: 'Rich golden-chestnut hair and clear green-hazel eyes lit up by bright aqua-turquoise knitwear, clear coral lips, and gleaming gold hoops.',
      },
    ],
  },

  // =========================================================================
  // 2. SUMMER
  // =========================================================================
  {
    slug: 'light-summer',
    name: 'Light Summer',
    family: 'Summer',
    tagline: 'Delicate, cool, and pastel-lit',
    archetype: {
      title: 'The Ethereal Romantic',
      traits: ['Graceful', 'Poetic', 'Luminous'],
      description:
        'Light Summer holds the serene, watercolor softness of sea glass and morning mist. Your presence feels refined, gentle, and quietly captivating — never forced or heavy. You look most harmonious when soft cool pastels and airy light layers frame your features without sharp contrast competing with your natural delicacy.',
    },
    primaryTrait: 'Light',
    secondaryTrait: 'Cool',
    flowsToward: 'Light Spring',
    sisterSeason: { name: 'Light Spring', slug: 'light-spring' },
    dimensions: {
      temperature: 32,
      temperatureLabel: 'Cool-Neutral',
      value: 88,
      valueLabel: 'Light',
      chroma: 46,
      chromaLabel: 'Soft-Delicate',
    },
    summary:
      'Defined by airy lightness with a cool undertone, Light Summer glows in powder blue, rose petal pink, soft lavender, seafoam, and dove grey.',
    description: [
      'Light Summer bridges the softness of Summer with the lightness of Spring. Features are light, refined, and low-contrast — typically ash blonde or light cool brown hair, light blue, grey, or cool green eyes, and cool-neutral porcelain or rosy skin.',
      'Your colors feel like sea glass and morning mist: cool, gentle, and sunlit without heaviness. Soft white, dove grey, cocoa taupe, powder blue, lavender, seafoam mint, and raspberry sorbet harmonize seamlessly without overwhelming your delicate features.',
    ],
    previewHexes: ['#FBB2C8', '#DEA3DB', '#95C5EB', '#82D4C7', '#D8DCE3'],
    palette: {
      lightNeutrals: [
        { name: 'Soft White', hex: '#F7F8FA' },
        { name: 'Rose Mist', hex: '#E9E6E8' },
        { name: 'Dove Grey', hex: '#D8DCE3' },
        { name: 'Cool Sand', hex: '#CFC8C5' },
      ],
      darkNeutrals: [
        { name: 'Soft Slate', hex: '#6C7484' },
        { name: 'Dusty Navy', hex: '#58687E' },
        { name: 'Cocoa Taupe', hex: '#6F6267' },
        { name: 'Pewter', hex: '#7E8087' },
      ],
      signatureColors: [
        { name: 'Powder Pink', hex: '#FBB2C8' },
        { name: 'Rose Petal', hex: '#F186AE' },
        { name: 'Soft Orchid', hex: '#DEA3DB' },
        { name: 'Periwinkle', hex: '#B8B7ED' },
        { name: 'Powder Blue', hex: '#95C5EB' },
        { name: 'Sky Blue', hex: '#77AADC' },
        { name: 'Seafoam Mint', hex: '#82D4C7' },
        { name: 'Primrose Lemon', hex: '#F7EEA9' },
        { name: 'Cool Sage', hex: '#94C9B2' },
        { name: 'Raspberry Sorbet', hex: '#DF759E' },
      ],
      accents: [
        { name: 'Soft Berry', hex: '#D1598B' },
        { name: 'Cornflower', hex: '#7394D1' },
        { name: 'Lagoon Mist', hex: '#5DB9B1' },
        { name: 'Wisteria', hex: '#B784D0' },
        { name: 'Ballet Rose', hex: '#EF99B6' },
        { name: 'Glacial Sky', hex: '#82B5DF' },
      ],
      avoid: [
        { name: 'Pitch Black', hex: '#0D0D10' },
        { name: 'Burnt Orange', hex: '#C2511B' },
        { name: 'Mustard Yellow', hex: '#C7921E' },
        { name: 'Heavy Forest', hex: '#1F3A28' },
      ],
    },
    avoidSummary:
      'Dark, heavy, and intensely warm tones — such as black, mustard, burnt orange, and deep olive — overwhelm your delicate lightness and clash with cool undertones.',
    styling: {
      clothing:
        'Build airy, low-contrast outfits pairing dove grey, soft white, or dusty navy with cool watercolor pastels.',
      jewelry:
        'Delicate silver, white gold, platinum, and cool champagne pearls; avoid heavy antique brass or bright yellow gold.',
      makeup:
        'Cool petal-pink blush, soft taupe or misty plum liner instead of harsh black, and sheer rose, soft berry, or ballet-pink lips.',
    },
    celebrities: [
      {
        name: 'Powder Blue & Ash Blonde',
        image: '/models/light-summer-1.webp',
        note: 'Cool ash-blonde hair and light blue-grey eyes softened by powder-blue cashmere, petal-pink lips, and cool silver-pearl studs.',
      },
      {
        name: 'Soft Lavender & Cool Rose',
        image: '/models/light-summer-2.webp',
        note: 'Translucent fair cool skin and pale icy blonde hair harmonized with powdery lavender knitwear and luminous white pearls.',
      },
      {
        name: 'Seafoam Mist & Luminous Silver',
        image: '/models/light-summer-3.webp',
        note: 'Airy natural silver-white curls and soft cool grey-hazel eyes refreshed by pale seafoam cotton, cool rose-petal lips, and delicate sterling silver hoops.',
      },
    ],
  },
  {
    slug: 'true-summer',
    name: 'True Summer',
    family: 'Summer',
    tagline: 'Pure cool elegance and watery serenity',
    archetype: {
      title: 'The Serene Classic',
      traits: ['Composed', 'Timeless', 'Graceful'],
      description:
        'True Summer embodies calm, effortless elegance — like still coastal water under a silver sky. There is a poised, quiet authority in your coloring that never needs harsh contrast or loud brightness to command attention. Cool, softly blended hues mirror your natural composure and make you look timelessly put together.',
    },
    primaryTrait: 'Cool',
    secondaryTrait: 'Muted',
    flowsToward: 'True Winter',
    sisterSeason: { name: 'True Winter', slug: 'true-winter' },
    dimensions: {
      temperature: 6,
      temperatureLabel: 'Fully Cool',
      value: 56,
      valueLabel: 'Medium',
      chroma: 38,
      chromaLabel: 'Soft & Blended',
    },
    summary:
      'The purely cool heart of Summer: blue-undertoned and gently softened, radiant in wedgewood blue, dusty rose, cool raspberry, spruce teal, and soft navy.',
    description: [
      'True Summer is the archetypal cool, serene Summer palette. There is zero golden or orange warmth in your coloring — ash brown or cool dark blonde hair, cool blue, grey, or slate-green eyes, and rosy or cool neutral skin create balanced medium contrast.',
      'Your palette evokes coastal water and English garden roses: refreshing, cool, and subtly blended. Soft navy, silver grey, cool cocoa, dusty rose, wedgewood blue, raspberry, cool lemon, and lavender flatter your undertone effortlessly without ever looking harsh.',
    ],
    previewHexes: ['#E084A6', '#C1537F', '#9D89CA', '#6B97C4', '#488D89'],
    palette: {
      lightNeutrals: [
        { name: 'Cool Off-White', hex: '#F2F4F7' },
        { name: 'Silver Grey', hex: '#DCE0E6' },
        { name: 'Mist Grey', hex: '#C9CED6' },
        { name: 'Rose Sand', hex: '#CEC5C7' },
      ],
      darkNeutrals: [
        { name: 'Soft Navy', hex: '#495871' },
        { name: 'Cool Charcoal', hex: '#545963' },
        { name: 'Plum Charcoal', hex: '#5F4C58' },
        { name: 'Cool Cocoa', hex: '#665B5E' },
      ],
      signatureColors: [
        { name: 'Dusty Rose', hex: '#E084A6' },
        { name: 'Cool Raspberry', hex: '#C1537F' },
        { name: 'Berry Wine', hex: '#A3426E' },
        { name: 'Cool Lavender', hex: '#9D89CA' },
        { name: 'Soft Indigo', hex: '#756AA6' },
        { name: 'Wedgewood Blue', hex: '#6B97C4' },
        { name: 'Denim Blue', hex: '#4A77A6' },
        { name: 'Cool Lemon', hex: '#F1E996' },
        { name: 'Spruce Teal', hex: '#488D89' },
        { name: 'Cool Sage', hex: '#70A695' },
      ],
      accents: [
        { name: 'Cool Fuchsia', hex: '#C53E70' },
        { name: 'Slate Sapphire', hex: '#4A6DA1' },
        { name: 'Sea Pine', hex: '#40968D' },
        { name: 'Orchid Rose', hex: '#AE5F98' },
        { name: 'Mauve Plum', hex: '#915681' },
        { name: 'Mulberry', hex: '#7F3D6A' },
      ],
      avoid: [
        { name: 'Warm Orange', hex: '#E06D22' },
        { name: 'Golden Yellow', hex: '#E6B422' },
        { name: 'Warm Camel', hex: '#C99B63' },
        { name: 'Jet Black', hex: '#09090B' },
      ],
    },
    avoidSummary:
      'Warm, golden, and earthy shades (orange, camel, mustard) clash directly with your pure cool undertone, while stark black looks harsh and aging.',
    styling: {
      clothing:
        'Rely on soft navy, cool charcoal, and silver grey as wardrobe anchors, layered with tonal blues, dusty rose, and soft berry.',
      jewelry:
        'Sterling silver, white gold, platinum, and cool brushed pewter; sapphire, amethyst, rose quartz, and silver-grey pearls.',
      makeup:
        'Cool rose or mauve blush, smoky slate, taupe, or plum eye definition, and cool pink, mauve, or berry-stained lips.',
    },
    celebrities: [
      {
        name: 'Wedgewood Blue & Slate Eyes',
        image: '/models/true-summer-1.webp',
        note: 'Cool mushroom ash-brown hair and slate blue-grey eyes paired with muted wedgewood-blue cashmere and polished silver studs.',
      },
      {
        name: 'Dusty Rose & Cool Berry',
        image: '/models/true-summer-2.webp',
        note: 'Cool dark charcoal-brown hair and fair rosy-cool skin harmonized with dusty rose linen, cool raspberry lips, and sleek silver hoops.',
      },
      {
        name: 'Soft Navy & Silver Ash',
        image: '/models/true-summer-3.webp',
        note: 'Cool silver-streaked ash hair and soft grey-green eyes balanced by slate-navy knitwear and classic white pearl studs.',
      },
    ],
  },
  {
    slug: 'soft-summer',
    name: 'Soft Summer',
    family: 'Summer',
    tagline: 'Smoky, muted, and quietly cool',
    archetype: {
      title: 'The Velvet Dreamer',
      traits: ['Understated', 'Artistic', 'Refined'],
      description:
        'Soft Summer moves with quiet, painterly sophistication — smoky, nuanced, and deeply calming. Your blended features have an understated, old-world allure that shines in tonal layers, misty roses, and soft pewter greys rather than stark edges or jarring pops of color. Subtlety is where your true magnetism lives.',
    },
    primaryTrait: 'Muted',
    secondaryTrait: 'Cool',
    flowsToward: 'Soft Autumn',
    sisterSeason: { name: 'Soft Autumn', slug: 'soft-autumn' },
    dimensions: {
      temperature: 34,
      temperatureLabel: 'Cool-Neutral',
      value: 54,
      valueLabel: 'Medium',
      chroma: 18,
      chromaLabel: 'Very Muted',
    },
    summary:
      'Defined first by softness and low saturation with a cool-neutral undertone, Soft Summer excels in dusty mauve, slate blue, eucalyptus sage, and pewter.',
    description: [
      'Soft Summer sits on the misty border between Summer and Autumn. Your defining quality is low chroma — features blend seamlessly together with muted ash-brown or taupe hair, soft grey-blue, hazel, or muted green eyes, and neutral-cool skin.',
      'Your colors look as though a delicate drop of grey has been stirred into every shade: smoky mauve, antique rose, slate blue, eucalyptus sage, mushroom brown, and faded navy. Harsh brightness or stark contrast overwhelms you; layered, tonal softness makes you look effortlessly expensive.',
    ],
    previewHexes: ['#CF94A2', '#9B91B1', '#7E98B0', '#67948F', '#84A594'],
    palette: {
      lightNeutrals: [
        { name: 'Soft Pearl', hex: '#EFECEB' },
        { name: 'Misty Grey', hex: '#DCD8D6' },
        { name: 'Cool Putty', hex: '#C9C3C1' },
        { name: 'Heather Taupe', hex: '#BDB4B2' },
      ],
      darkNeutrals: [
        { name: 'Smoky Charcoal', hex: '#5C5A61' },
        { name: 'Faded Navy', hex: '#505B6D' },
        { name: 'Mushroom Brown', hex: '#65585C' },
        { name: 'Deep Eucalyptus', hex: '#4D5F5B' },
      ],
      signatureColors: [
        { name: 'Dusty Mauve', hex: '#CF94A2' },
        { name: 'Antique Rose', hex: '#BC778D' },
        { name: 'Smoky Berry', hex: '#9D5D76' },
        { name: 'Foggy Lavender', hex: '#9B91B1' },
        { name: 'Slate Blue', hex: '#7E98B0' },
        { name: 'Chambray Blue', hex: '#63809A' },
        { name: 'Muted Teal', hex: '#67948F' },
        { name: 'Soft Lemon', hex: '#E6DF9B' },
        { name: 'Eucalyptus Sage', hex: '#84A594' },
        { name: 'Soft Burgundy', hex: '#8A536C' },
      ],
      accents: [
        { name: 'Rose Plum', hex: '#B0647F' },
        { name: 'Storm Blue', hex: '#577D8F' },
        { name: 'Sea Sage', hex: '#629181' },
        { name: 'Dusty Amethyst', hex: '#8F7093' },
        { name: 'Cocoa Rose', hex: '#BD8A95' },
        { name: 'Pewter Teal', hex: '#527082' },
      ],
      avoid: [
        { name: 'Neon Magenta', hex: '#FF1493' },
        { name: 'Electric Orange', hex: '#FF6600' },
        { name: 'Stark Black', hex: '#08080A' },
        { name: 'Bright Lemon', hex: '#FFF01F' },
      ],
    },
    avoidSummary:
      'High-saturation brights, neon accents, fiery oranges, and stark black-and-white pairings swallow up your blended, low-chroma elegance.',
    styling: {
      clothing:
        'Embrace monochrome and low-contrast layering in soft textures like brushed cashmere, suede, and matte silk in dusty rose, slate, and taupe.',
      jewelry:
        'Brushed or matte silver, pewter, white gold, and muted rose gold; avoid overly shiny chrome or bright yellow gold.',
      makeup:
        'Soft matte or satin finishes — dusty rose blush, smoky taupe and plum eyeshadows, and muted mauve or rose-brown "my lips but better" shades.',
    },
    celebrities: [
      {
        name: 'Eucalyptus Sage & Ash Brown',
        image: '/models/soft-summer-1.webp',
        note: 'Blended ash-brown hair and muted grey-blue eyes paired with smoky eucalyptus knitwear, soft mauve lips, and frosted pearls.',
      },
      {
        name: 'Dusty Mauve & Smoky Hazel',
        image: '/models/soft-summer-2.webp',
        note: 'Muted cool ash-brown hair, misty grey-hazel eyes, and cool-neutral skin echoed by smoky dusty-mauve cashmere, muted rosewood lips, and brushed pewter hoops.',
      },
      {
        name: 'Chambray Slate & Cool Taupe',
        image: '/models/soft-summer-3.webp',
        note: 'Softly blended cool-ash blonde hair and muted blue-green eyes harmonized with faded chambray cotton and matte silver studs.',
      },
    ],
  },

  // =========================================================================
  // 3. AUTUMN
  // =========================================================================
  {
    slug: 'soft-autumn',
    name: 'Soft Autumn',
    family: 'Autumn',
    tagline: 'Earthy, hushed, and warmly blended',
    archetype: {
      title: 'The Earthy Poet',
      traits: ['Grounded', 'Warm', 'Effortless'],
      description:
        'Soft Autumn carries the hushed beauty of late-summer fields and sunlit linen — approachable, soulful, and organically refined. Your gentle warmth and softly blended contrast make relaxed luxury look completely natural on you. Muted, nature-kissed tones bring out your quiet glow far better than stark, glossy extremes.',
    },
    primaryTrait: 'Muted',
    secondaryTrait: 'Warm',
    flowsToward: 'Soft Summer',
    sisterSeason: { name: 'Soft Summer', slug: 'soft-summer' },
    dimensions: {
      temperature: 66,
      temperatureLabel: 'Warm-Neutral',
      value: 52,
      valueLabel: 'Medium',
      chroma: 20,
      chromaLabel: 'Very Muted',
    },
    summary:
      'Muted first and gently warm second, Soft Autumn glows in soft camel, warm sage, dusty terracotta, muted peach, antique gold, and soft petrol.',
    description: [
      'Soft Autumn sits on the serene transition between Autumn and Summer. Your overall look is gentle, warm-neutral, and seamlessly blended — golden-ash or honey brown hair, hazel, soft green, or warm brown eyes, and creamy neutral-warm skin.',
      'Think late-afternoon sunlight filtering through dried grasses and sagebrush: every hue is warmed and softly muted. Soft cream, camel, mushroom taupe, moss olive, dusty terracotta, muted peach, and soft teal highlight your natural warmth without ever overpowering it.',
    ],
    previewHexes: ['#BFA98E', '#D9A78B', '#C98470', '#9FA67B', '#688F8B'],
    palette: {
      lightNeutrals: [
        { name: 'Soft Cream', hex: '#F4EFE4' },
        { name: 'Warm Oat', hex: '#E3D9C6' },
        { name: 'Warm Stone', hex: '#CFC2AA' },
        { name: 'Soft Camel', hex: '#BFA98E' },
      ],
      darkNeutrals: [
        { name: 'Mushroom Taupe', hex: '#615548' },
        { name: 'Espresso Grey', hex: '#4E473D' },
        { name: 'Deep Olive', hex: '#4F5A45' },
        { name: 'Muted Petrol', hex: '#3F585C' },
      ],
      signatureColors: [
        { name: 'Muted Peach', hex: '#D9A78B' },
        { name: 'Dusty Terracotta', hex: '#C98470' },
        { name: 'Warm Rose', hex: '#BA766B' },
        { name: 'Antique Gold', hex: '#D2B378' },
        { name: 'Soft Sage', hex: '#9FA67B' },
        { name: 'Moss Olive', hex: '#7F8A5E' },
        { name: 'Soft Teal', hex: '#688F8B' },
        { name: 'Dusty Aqua', hex: '#789499' },
        { name: 'Khaki Bronze', hex: '#A68B6B' },
        { name: 'Soft Rust', hex: '#9E6359' },
      ],
      accents: [
        { name: 'Warm Salmon', hex: '#C46E5A' },
        { name: 'Brass Olive', hex: '#8D7E52' },
        { name: 'Petrol Teal', hex: '#547D7A' },
        { name: 'Warm Mauve', hex: '#B0787E' },
        { name: 'Honey Tan', hex: '#C99D66' },
        { name: 'Spiced Fig', hex: '#7C4E4A' },
      ],
      avoid: [
        { name: 'Stark Black', hex: '#09090B' },
        { name: 'Optic White', hex: '#FFFFFF' },
        { name: 'Electric Fuchsia', hex: '#F00080' },
        { name: 'Icy Cobalt', hex: '#1B52D1' },
      ],
    },
    avoidSummary:
      'Harsh black, optic white, icy pastels, and neon brights look disjointed against your soft, warm-neutral harmony.',
    styling: {
      clothing:
        'Lean into rich natural textures — linen, suede, ribbed knits — in soft camel, oat, sage, and muted terracotta with gentle tonal transitions.',
      jewelry:
        'Brushed matte gold, antique gold, soft bronze, and muted rose gold; avoid glaring high-polish silver.',
      makeup:
        'Velvet satin skin, muted peach or terracotta-rose blush, warm bronze-taupe eyes, and soft spiced rose, muted coral, or warm nude lips.',
    },
    celebrities: [
      {
        name: 'Soft Sage & Honey Blonde',
        image: '/models/soft-autumn-1.webp',
        note: 'Muted honey-auburn hair and soft hazel-green eyes grounded by warm sage knitwear, muted peach lips, and brushed gold studs.',
      },
      {
        name: 'Warm Oat & Hazel Green',
        image: '/models/soft-autumn-2.webp',
        note: 'Soft warm-brown hair and blended hazel-green eyes enveloped in oatmeal-camel cashmere, muted terracotta rose, and brushed gold hoops.',
      },
      {
        name: 'Dusty Terracotta & Warm Chestnut',
        image: '/models/soft-autumn-3.webp',
        note: 'Soft chestnut-caramel hair, misty hazel-amber eyes, and velvety warm-neutral skin warmed by dusty terracotta linen, muted spiced-rose lips, and brushed bronze studs.',
      },
    ],
  },
  {
    slug: 'true-autumn',
    name: 'True Autumn',
    family: 'Autumn',
    tagline: 'Sun-drenched harvest richness and pure warmth',
    archetype: {
      title: 'The Golden Harvest',
      traits: ['Rich', 'Grounded', 'Magnetic'],
      description:
        'True Autumn holds the unmistakable warmth of golden hour — abundant, sensual, and deeply rooted. Your coloring radiates natural richness and timeless confidence that makes earthy spices, burnished metals, and textured fabrics look regal rather than rustic. You glow brightest in sumptuous, sun-baked warmth.',
    },
    primaryTrait: 'Warm',
    secondaryTrait: 'Muted',
    flowsToward: 'True Spring',
    sisterSeason: { name: 'True Spring', slug: 'true-spring' },
    dimensions: {
      temperature: 96,
      temperatureLabel: 'Fully Warm',
      value: 44,
      valueLabel: 'Medium-Deep',
      chroma: 44,
      chromaLabel: 'Rich & Earthy',
    },
    summary:
      'The purely warm heart of Autumn: golden, spiced, and grounded in terracotta, mustard, olive green, rust, warm chocolate, and autumn teal.',
    description: [
      'True Autumn is the classic, unmistakable Autumn season. Pure golden warmth runs through your entire palette — auburn, golden brown, or rich chestnut hair, warm amber, hazel, olive, or golden-brown eyes, and golden or bronze-undertoned skin.',
      'Your palette captures an autumn forest at golden hour: earthy, spiced, and deeply enveloping with zero icy coolness. Warm ecru, camel, rich chocolate, mustard, pumpkin, terracotta, olive moss, and warm teal make your complexion look immediately vibrant and alive.',
    ],
    previewHexes: ['#D49B27', '#D97B29', '#C4552D', '#556B2F', '#2F7A78'],
    palette: {
      lightNeutrals: [
        { name: 'Warm Ecru', hex: '#F7EEDB' },
        { name: 'Golden Sand', hex: '#E5D2B0' },
        { name: 'Warm Camel', hex: '#CFA876' },
        { name: 'Toasted Tan', hex: '#B89364' },
      ],
      darkNeutrals: [
        { name: 'Rich Chocolate', hex: '#4E3524' },
        { name: 'Deep Espresso', hex: '#3D3224' },
        { name: 'Forest Olive', hex: '#3F4D2A' },
        { name: 'Deep Teal', hex: '#284B4E' },
      ],
      signatureColors: [
        { name: 'Golden Mustard', hex: '#D49B27' },
        { name: 'Pumpkin Spice', hex: '#D97B29' },
        { name: 'Terracotta', hex: '#C4552D' },
        { name: 'Warm Tomato', hex: '#B83B28' },
        { name: 'Burnt Rust', hex: '#A6462A' },
        { name: 'Warm Moss', hex: '#7C8C3A' },
        { name: 'Olive Leaf', hex: '#556B2F' },
        { name: 'Autumn Teal', hex: '#2F7A78' },
        { name: 'Caramel Bronze', hex: '#9B6A37' },
        { name: 'Warm Ochre', hex: '#C88A3B' },
      ],
      accents: [
        { name: 'Bittersweet Red', hex: '#D44A27' },
        { name: 'Harvest Gold', hex: '#E0A526' },
        { name: 'Pine Moss', hex: '#3C6E47' },
        { name: 'Cinnamon', hex: '#B55239' },
        { name: 'Peacock Teal', hex: '#2B6E73' },
        { name: 'Mahogany', hex: '#8F3D2B' },
      ],
      avoid: [
        { name: 'Icy Pastel Pink', hex: '#F7D2E6' },
        { name: 'Cool Silver Blue', hex: '#B5CCE0' },
        { name: 'True Black', hex: '#09090B' },
        { name: 'Cool Fuchsia', hex: '#C71585' },
      ],
    },
    avoidSummary:
      'Cool, icy pastels, cool silver, magenta pinks, and stark blue-black fight your pure golden warmth and drain color from your skin.',
    styling: {
      clothing:
        'Anchor your wardrobe in rich chocolate brown, olive, warm ecru, and camel, then layer in terracotta, mustard, and deep teal.',
      jewelry:
        'Rich yellow gold, warm copper, brass, and bronze — especially in organic hammered finishes paired with amber, tiger’s eye, or turquoise.',
      makeup:
        'Golden terracotta or warm peach blush, copper, bronze, and olive-gold eye shades, and cinnamon, brick red, or spiced terracotta lips.',
    },
    celebrities: [
      {
        name: 'Moss Olive & Rich Copper',
        image: '/models/true-autumn-1.webp',
        note: 'Vivid copper-auburn hair and clear warm green eyes glowing against deep olive-moss knitwear, terracotta lips, and warm gold hoops.',
      },
      {
        name: 'Burnt Ochre & Deep Bronze',
        image: '/models/true-autumn-2.webp',
        note: 'Golden-honey skin and deep warm brown eyes illuminated by spiced ochre-rust cotton, warm nude-terracotta lips, and hammered gold.',
      },
      {
        name: 'Harvest Mustard & Golden Chestnut',
        image: '/models/true-autumn-3.webp',
        note: 'Warm golden-chestnut hair and amber-hazel eyes harmonized with harvest mustard knitwear, spiced brick lips, and polished gold hoops.',
      },
    ],
  },
  {
    slug: 'dark-autumn',
    name: 'Dark Autumn',
    family: 'Autumn',
    tagline: 'Velvety depth, spiced warmth, and sultry richness',
    archetype: {
      title: 'The Sultry Alchemist',
      traits: ['Depth-Filled', 'Commanding', 'Warm'],
      description:
        'Dark Autumn carries the velvety allure of candlelight and aged bronze — rich, mysterious, and quietly powerful. Your deep, warm features hold remarkable gravitas and sophistication that come alive in shadowed jewel tones and spiced darks. Richness and depth don’t overwhelm you; they bring your warmth into unmistakable focus.',
    },
    primaryTrait: 'Dark',
    secondaryTrait: 'Warm',
    flowsToward: 'Dark Winter',
    sisterSeason: { name: 'Dark Winter', slug: 'dark-winter' },
    dimensions: {
      temperature: 68,
      temperatureLabel: 'Warm-Neutral',
      value: 16,
      valueLabel: 'Deep & Dark',
      chroma: 54,
      chromaLabel: 'Rich-Saturated',
    },
    summary:
      'Defined first by rich depth and second by warmth, Dark Autumn commands espresso, burnt sienna, deep olive, cabernet, antique mustard, and dark petrol teal.',
    description: [
      'Dark Autumn sits on the rich, atmospheric border between Autumn and Winter. Your primary feature is depth — dark espresso or rich dark brown hair, deep brown, dark hazel, or deep olive eyes, and warm-neutral skin spanning light olive to deep bronze.',
      'Your palette is intense, velvety, and dramatic without feeling icy: dark chocolate, warm espresso-black, burnt sienna, cabernet burgundy, forest pine, dark teal, and burnished gold match your natural depth and high-to-medium contrast.',
    ],
    previewHexes: ['#9E2A2B', '#C78B20', '#2B4F38', '#1F5E63', '#3B281E'],
    palette: {
      lightNeutrals: [
        { name: 'Warm Almond', hex: '#F2E8D5' },
        { name: 'Warm Parchment', hex: '#DDD0BA' },
        { name: 'Rich Stone', hex: '#C4AE90' },
        { name: 'Bronze Taupe', hex: '#A88D6D' },
      ],
      darkNeutrals: [
        { name: 'Espresso Black', hex: '#2B231D' },
        { name: 'Dark Chocolate', hex: '#3B281E' },
        { name: 'Olive Charcoal', hex: '#333A2E' },
        { name: 'Midnight Petrol', hex: '#1E3538' },
      ],
      signatureColors: [
        { name: 'Deep Rust-Red', hex: '#9E2A2B' },
        { name: 'Warm Burgundy', hex: '#801F2E' },
        { name: 'Burnt Sienna', hex: '#A84426' },
        { name: 'Antique Mustard', hex: '#C78B20' },
        { name: 'Deep Moss', hex: '#53612B' },
        { name: 'Forest Pine', hex: '#2B4F38' },
        { name: 'Dark Teal', hex: '#1F5E63' },
        { name: 'Warm Aubergine', hex: '#6E3454' },
        { name: 'Cognac', hex: '#8C4B27' },
        { name: 'Deep Terracotta', hex: '#B85A3A' },
      ],
      accents: [
        { name: 'Crimson Spice', hex: '#B32D36' },
        { name: 'Burnished Gold', hex: '#D49B2A' },
        { name: 'Emerald Teal', hex: '#236B5E' },
        { name: 'Cabernet', hex: '#7A283B' },
        { name: 'Copper Amber', hex: '#C26B27' },
        { name: 'Dark Plum', hex: '#4F2A40' },
      ],
      avoid: [
        { name: 'Icy Baby Blue', hex: '#CBE3F7' },
        { name: 'Pale Dusty Pink', hex: '#E8C5D0' },
        { name: 'Optic Stark White', hex: '#FFFFFF' },
        { name: 'Neon Lime', hex: '#B8FF2E' },
      ],
    },
    avoidSummary:
      'Pale, frosty pastels, stark optic white, and cool bluish greys wash out your rich depth and disconnect from your warm undertone.',
    styling: {
      clothing:
        'Pair deep espresso, chocolate, or midnight petrol with warm almond or rich jewel-earth accents like burnt sienna, forest green, and antique gold.',
      jewelry:
        'Burnished gold, antique brass, bronze, and rich pewter; deep garnet, smoky topaz, tiger’s eye, and dark emerald stones.',
      makeup:
        'Rich terracotta or warm berry-bronze blush, smoky espresso and bronze eyes, and deep brick red, spiced plum, or warm cabernet lips.',
    },
    celebrities: [
      {
        name: 'Forest Olive & Deep Espresso',
        image: '/models/dark-autumn-1.webp',
        note: 'Rich velvety depth and warm deep-brown complexion anchored by dark forest-olive knitwear and burnished antique gold hoops.',
      },
      {
        name: 'Spiced Cognac & Dark Roast',
        image: '/models/dark-autumn-2.webp',
        note: 'Deep espresso hair and warm bronze-olive skin harmonized with burnt cognac linen, deep spiced-berry lips, and antique bronze studs.',
      },
      {
        name: 'Dark Petrol Teal & Warm Ivory',
        image: '/models/dark-autumn-3.webp',
        note: 'Deep espresso-brown hair, rich warm brown eyes, and light warm-olive skin elevated by velvety dark petrol-teal knitwear, warm terracotta lips, and burnished gold.',
      },
    ],
  },

  // =========================================================================
  // 4. WINTER
  // =========================================================================
  {
    slug: 'bright-winter',
    name: 'Bright Winter',
    family: 'Winter',
    tagline: 'Electric clarity, cool brilliance, and high contrast',
    archetype: {
      title: 'The Crystal Visionary',
      traits: ['Striking', 'Crisp', 'Unmistakable'],
      description:
        'Bright Winter radiates diamond-like clarity — bold, modern, and electrifyingly crisp. Your sharp natural contrast gives you an editorial edge where clear jewel hues and pure black-and-white pairings feel completely effortless. You shine brightest when you lean into precision, luster, and unapologetic clarity.',
    },
    primaryTrait: 'Bright',
    secondaryTrait: 'Cool',
    flowsToward: 'Bright Spring',
    sisterSeason: { name: 'Bright Spring', slug: 'bright-spring' },
    dimensions: {
      temperature: 32,
      temperatureLabel: 'Cool-Neutral',
      value: 34,
      valueLabel: 'High-Contrast',
      chroma: 96,
      chromaLabel: 'Electric & Clear',
    },
    summary:
      'The most vivid, high-contrast Winter: crystal-clear and cool-leaning, electric in jet black, optic white, hot fuchsia, cobalt, vivid emerald, and icy cyan.',
    description: [
      'Bright Winter sits on the dazzling intersection of Winter and Spring. Your defining trait is extraordinary clarity and crisp contrast — often jet or dark brown hair paired with piercing blue, emerald, or bright dark eyes and cool-neutral skin.',
      'Your colors are sharp, saturated, and luminous: pure white, jet black, electric magenta, cobalt blue, true crimson, vivid emerald, and icy silver. Unlike muted types, you need bold pigment clarity — even black-and-white looks best on you when punctuated with a vivid color pop.',
    ],
    previewHexes: ['#E6005C', '#0052CC', '#00A6D6', '#009E60', '#0D0E12'],
    palette: {
      lightNeutrals: [
        { name: 'Pure White', hex: '#FFFFFF' },
        { name: 'Ice Grey', hex: '#EAECEF' },
        { name: 'Cool Silver', hex: '#D3D9E2' },
        { name: 'Frost Mist', hex: '#C5CDD8' },
      ],
      darkNeutrals: [
        { name: 'Jet Black', hex: '#0D0E12' },
        { name: 'Deep Charcoal', hex: '#2B303A' },
        { name: 'Midnight Navy', hex: '#182442' },
        { name: 'Obsidian Plum', hex: '#2A1E36' },
      ],
      signatureColors: [
        { name: 'Electric Magenta', hex: '#E6005C' },
        { name: 'Hot Fuchsia', hex: '#FF1E8E' },
        { name: 'True Crimson', hex: '#D90429' },
        { name: 'Cobalt Blue', hex: '#0052CC' },
        { name: 'Electric Cyan', hex: '#00A6D6' },
        { name: 'Vivid Emerald', hex: '#009E60' },
        { name: 'Royal Purple', hex: '#6A1B9A' },
        { name: 'Icy Lemon', hex: '#F5EB3B' },
        { name: 'Icy Sky', hex: '#D6EFFF' },
        { name: 'Icy Pink', hex: '#FFD6EB' },
      ],
      accents: [
        { name: 'Shocking Pink', hex: '#FF006E' },
        { name: 'Brilliant Azure', hex: '#0077FF' },
        { name: 'Jewel Mint', hex: '#00B894' },
        { name: 'Vivid Amethyst', hex: '#9B1FE8' },
        { name: 'Cherry Red', hex: '#E50035' },
        { name: 'Glacial Aqua', hex: '#48CAE4' },
      ],
      avoid: [
        { name: 'Warm Camel', hex: '#C49A6C' },
        { name: 'Dusty Olive', hex: '#7D8262' },
        { name: 'Burnt Rust', hex: '#9E4B2E' },
        { name: 'Muted Taupe', hex: '#9E938D' },
      ],
    },
    avoidSummary:
      'Warm earthy browns, muted olive, mustard, and dusty low-chroma shades immediately dull your crisp clarity and clash with your cool undertone.',
    styling: {
      clothing:
        'Go bold with high contrast: crisp white and jet black grounded by electric cobalt, hot pink, or vivid emerald in sleek, structured silhouettes.',
      jewelry:
        'Mirror-bright platinum, white gold, and polished silver with clear sparkling diamonds, sapphires, emeralds, or hot-pink rubies.',
      makeup:
        'Crisp black liner, radiant skin, cool berry-pink cheek flush, and unapologetically clear statement lips in cherry red, fuchsia, or bright magenta.',
    },
    celebrities: [
      {
        name: 'Cobalt Blue & Icy Eyes',
        image: '/models/bright-winter-1.webp',
        note: 'High-contrast glossy jet-black hair and crystal-clear icy blue eyes electrified by vivid cobalt knitwear, fuchsia-berry lips, and platinum studs.',
      },
      {
        name: 'Vivid Emerald & Cool Magenta',
        image: '/models/bright-winter-2.webp',
        note: 'Luminous cool deep-ebony skin and sparkling clear eyes amplified by bright emerald silk, vivid magenta gloss, and mirror-bright silver hoops.',
      },
      {
        name: 'Optic White & Jet Black',
        image: '/models/bright-winter-3.webp',
        note: 'Crisp porcelain skin, jet-black hair, and clear obsidian eyes sharpened by optic-white cotton, cherry-pink gloss, and bright silver studs.',
      },
    ],
  },
  {
    slug: 'true-winter',
    name: 'True Winter',
    family: 'Winter',
    tagline: 'Pure icy coolness and razor-sharp contrast',
    archetype: {
      title: 'The Regal Modernist',
      traits: ['Poised', 'Striking', 'Crisp'],
      description:
        'True Winter embodies architectural elegance — pure, cool, and sharply defined like moonlight on fresh snow. There is an unmistakable clarity and poise in your coloring that thrives on dramatic contrast and icy brilliance. Clean lines, polished silver, and pure cool jewel tones let your natural command shine.',
    },
    primaryTrait: 'Cool',
    secondaryTrait: 'Bright',
    flowsToward: 'True Summer',
    sisterSeason: { name: 'True Summer', slug: 'true-summer' },
    dimensions: {
      temperature: 4,
      temperatureLabel: 'Fully Cool',
      value: 28,
      valueLabel: 'High-Contrast',
      chroma: 82,
      chromaLabel: 'Crisp & Bright',
    },
    summary:
      'The purely cool heart of Winter: pristine, frosty, and high-contrast — unbeatable in true black, optical white, blue-red, royal blue, emerald pine, and icy pastels.',
    description: [
      'True Winter is the quintessential cool, frosty Winter season. Your natural coloring carries zero golden warmth and bold, crisp contrast — cool dark brown, jet black, or silver-white hair, icy blue, cool brown, or stark dark eyes, and unmistakably cool-undertoned skin.',
      'Your palette is pristine and razor-sharp: true black, snow white, cool charcoal, royal blue, true blue-based red, emerald pine, cool fuchsia, and whisper-light icy accents. Even classic black-and-white alone looks extraordinary on you.',
    ],
    previewHexes: ['#C80036', '#1646A8', '#007A5E', '#D6ECFA', '#0A0B0E'],
    palette: {
      lightNeutrals: [
        { name: 'Optical White', hex: '#FFFFFF' },
        { name: 'Frost White', hex: '#E5EAF0' },
        { name: 'Cool Silver', hex: '#C8D0DB' },
        { name: 'Steel Mist', hex: '#AEB8C7' },
      ],
      darkNeutrals: [
        { name: 'True Black', hex: '#0A0B0E' },
        { name: 'Cool Charcoal', hex: '#262D38' },
        { name: 'True Navy', hex: '#142347' },
        { name: 'Deep Aubergine', hex: '#2E1A33' },
      ],
      signatureColors: [
        { name: 'True Blue-Red', hex: '#C80036' },
        { name: 'Cool Fuchsia', hex: '#B80F5E' },
        { name: 'Deep Raspberry', hex: '#9E1454' },
        { name: 'Royal Blue', hex: '#1646A8' },
        { name: 'Sapphire Cyan', hex: '#0077A8' },
        { name: 'Emerald Pine', hex: '#007A5E' },
        { name: 'Cool Violet', hex: '#5B2C86' },
        { name: 'Icy Blue', hex: '#D6ECFA' },
        { name: 'Icy Rose', hex: '#F6D6E8' },
        { name: 'Icy Lavender', hex: '#E6D9F5' },
      ],
      accents: [
        { name: 'Cherry Crimson', hex: '#D4004A' },
        { name: 'Cobalt Sapphire', hex: '#0B5ED7' },
        { name: 'Jewel Pine', hex: '#008B74' },
        { name: 'Royal Amethyst', hex: '#7B2CBF' },
        { name: 'Shocking Magenta', hex: '#E0218A' },
        { name: 'Glacier Ice', hex: '#A8D8F0' },
      ],
      avoid: [
        { name: 'Golden Ochre', hex: '#D19A2B' },
        { name: 'Warm Orange', hex: '#D96B27' },
        { name: 'Golden Brown', hex: '#8A5E35' },
        { name: 'Dusty Beige', hex: '#C7B8A4' },
      ],
    },
    avoidSummary:
      'Any warm, golden, or earthy hue (orange, camel, mustard, warm brown) clashes instantly with your icy cool undertone, while muted dust tones drain your brilliance.',
    styling: {
      clothing:
        'Classic high-contrast black and snow white are your signature power pairing, alongside pure cool jewel tones like royal blue, emerald, and blue-red.',
      jewelry:
        'Polished silver, platinum, and white gold exclusively; icy diamonds, sapphires, cool rubies, and pure white pearls.',
      makeup:
        'Cool-toned rose or berry blush, crisp silver-charcoal or navy eye definition, and classic blue-based red, cool berry, or frosty pink lips.',
    },
    celebrities: [
      {
        name: 'Royal Blue & Steel Eyes',
        image: '/models/true-winter-1.webp',
        note: 'Fair cool rosy-porcelain skin, dark espresso-black hair, and crisp steel-blue eyes radiant in true royal-blue cashmere and sterling silver.',
      },
      {
        name: 'Pine Emerald & Deep Berry',
        image: '/models/true-winter-2.webp',
        note: 'Pure cool porcelain skin and glossy jet-black hair contrasted by crisp pine-emerald knitwear, cool berry-plum lips, and platinum hoops.',
      },
      {
        name: 'Jet Black & Snow Silver',
        image: '/models/true-winter-3.webp',
        note: 'Natural salt-and-pepper silver hair and crisp icy-blue eyes commanding pure jet-black merino, crimson-rose lips, and classic white pearls.',
      },
    ],
  },
  {
    slug: 'dark-winter',
    name: 'Dark Winter',
    family: 'Winter',
    tagline: 'Nocturnal depth, cool drama, and velvet jewel tones',
    archetype: {
      title: 'The Midnight Sovereign',
      traits: ['Dramatic', 'Magnetic', 'Luxurious'],
      description:
        'Dark Winter holds the quiet drama of velvet night — deep, intense, and effortlessly regal. Your rich cool contrast carries natural luxury and presence that turns deep oxblood, ink black, and midnight sapphire into everyday elegance. You shine most when your wardrobe honors your depth with sleek, polished richness.',
    },
    primaryTrait: 'Dark',
    secondaryTrait: 'Cool',
    flowsToward: 'Dark Autumn',
    sisterSeason: { name: 'Dark Autumn', slug: 'dark-autumn' },
    dimensions: {
      temperature: 30,
      temperatureLabel: 'Cool-Neutral',
      value: 14,
      valueLabel: 'Very Deep',
      chroma: 66,
      chromaLabel: 'Deep & Clear',
    },
    summary:
      'Defined first by rich nocturnal depth and second by cool clarity, Dark Winter commands ink black, oxblood burgundy, midnight navy, deep emerald, and aubergine.',
    description: [
      'Dark Winter sits on the dramatic edge between Winter and Autumn. Depth is your dominant quality — deep black or dark espresso hair, deep dark brown, black, or intense cool hazel eyes, and cool-neutral skin spanning alabaster to rich deep brown.',
      'Your palette evokes midnight velvet and deep gemstones: ink black, crisp white, oxblood burgundy, deep crimson, midnight navy, dark emerald, and velvet aubergine, accented by crisp icy pink or silver highlights for striking contrast.',
    ],
    previewHexes: ['#7A102B', '#1A3166', '#0E5A44', '#4A1F5C', '#0B0B0F'],
    palette: {
      lightNeutrals: [
        { name: 'Crisp White', hex: '#F8FAFC' },
        { name: 'Cool Dove', hex: '#DCE2EA' },
        { name: 'Silver Pewter', hex: '#B8C0CC' },
        { name: 'Cool Stone', hex: '#9BA3B0' },
      ],
      darkNeutrals: [
        { name: 'Ink Black', hex: '#0B0B0F' },
        { name: 'Deep Slate', hex: '#24262E' },
        { name: 'Midnight Navy', hex: '#141D38' },
        { name: 'Black Plum', hex: '#261826' },
      ],
      signatureColors: [
        { name: 'Oxblood Burgundy', hex: '#7A102B' },
        { name: 'Deep Crimson', hex: '#9E1334' },
        { name: 'Dark Berry', hex: '#8E1C58' },
        { name: 'Midnight Royal', hex: '#1A3166' },
        { name: 'Deep Petrol-Teal', hex: '#0D4F5C' },
        { name: 'Deep Emerald', hex: '#0E5A44' },
        { name: 'Dark Aubergine', hex: '#4A1F5C' },
        { name: 'Pine Needle', hex: '#1F4736' },
        { name: 'Icy Blue Accent', hex: '#D8E6F2' },
        { name: 'Icy Pink Accent', hex: '#F2D5E3' },
      ],
      accents: [
        { name: 'Ruby Wine', hex: '#B01442' },
        { name: 'Deep Sapphire', hex: '#1D4E89' },
        { name: 'Jewel Pine', hex: '#0B6E5B' },
        { name: 'Velvet Plum', hex: '#66206E' },
        { name: 'Deep Magenta', hex: '#C2185B' },
        { name: 'Sterling Ice', hex: '#C9D6E3' },
      ],
      avoid: [
        { name: 'Warm Mustard', hex: '#D49E2A' },
        { name: 'Tangerine Orange', hex: '#ED7A2B' },
        { name: 'Warm Pastel Peach', hex: '#F7C6A3' },
        { name: 'Dusty Camel', hex: '#C2A37E' },
      ],
    },
    avoidSummary:
      'Warm golden oranges, camel, mustard, and muted warm pastels wash out your striking depth and look discordant against cool-neutral undertones.',
    styling: {
      clothing:
        'Anchor your look in deep darks — ink black, midnight navy, black plum, or deep emerald — accented by crisp white or jewel crimson for bold contrast.',
      jewelry:
        'Polished silver, white gold, gunmetal, and platinum (occasionally sleek light gold near the Autumn border); deep ruby, emerald, onyx, and amethyst.',
      makeup:
        'Deep berry or cool plum blush, crisp black or smoky charcoal eyes, and velvety oxblood, deep crimson, berry wine, or cool plum lips.',
    },
    celebrities: [
      {
        name: 'Oxblood Burgundy & Obsidian',
        image: '/models/dark-winter-1.webp',
        note: 'Deep cool-neutral brown skin and jet-black hair anchored by rich oxblood-burgundy merino, deep cool plum lips, and polished silver hoops.',
      },
      {
        name: 'Midnight Navy & Cool Ebony',
        image: '/models/dark-winter-2.webp',
        note: 'Velvety deep cool ebony skin and crisp obsidian eyes paired with midnight-navy cashmere, cool wine-berry gloss, and white-gold studs.',
      },
      {
        name: 'Deep Pine & Berry Wine',
        image: '/models/dark-winter-3.webp',
        note: 'High-contrast cool olive-ivory skin and deep charcoal-black hair framed by dark pine-emerald silk, berry-burgundy lips, and silver studs.',
      },
    ],
  },
];

export function getColorTypeBySlug(slug: string): ColorTypeData | undefined {
  return COLOR_TYPES.find((t) => t.slug === slug);
}

export function getColorTypesByFamily(family: SeasonFamily): ColorTypeData[] {
  return COLOR_TYPES.filter((t) => t.family === family);
}
