export type MakeupBrandTier = 'clean' | 'standard' | 'none';

export interface MakeupProductRec {
  category: string;
  brand: string;
  product: string;
  shade: string;
  hex: string;
  note: string;
}

export interface MakeupTrackMeta {
  id: MakeupBrandTier;
  label: string;
  badge: string;
  shortDesc: string;
  brandsLine: string;
  profileSubtitle: (seasonName: string) => string;
}

export const MAKEUP_TRACKS: Record<MakeupBrandTier, MakeupTrackMeta> = {
  clean: {
    id: 'clean',
    label: 'Clean / Non-Toxic',
    badge: 'Clean & Non-Toxic Edit',
    shortDesc: 'Non-toxic, clean-ingredient beauty favorites',
    brandsLine: 'ILIA Beauty, MERIT, Saie, RMS Beauty, Tower 28 & Kosas',
    profileSubtitle: (seasonName) =>
      `Clean, non-toxic formulas curated for your ${seasonName} undertone, value, and clarity.`,
  },
  standard: {
    id: 'standard',
    label: 'Standard / Mainstream',
    badge: 'Classic Mainstream Edit',
    shortDesc: 'Widely available Sephora, Ulta & counter classics',
    brandsLine: 'MAC, NARS, Charlotte Tilbury, Clinique, Rare Beauty, Bobbi Brown & more',
    profileSubtitle: (seasonName) =>
      `Iconic, widely available shades curated for your ${seasonName} undertone, value, and clarity.`,
  },
  none: {
    id: 'none',
    label: 'Color Families Only',
    badge: 'Color Families Only',
    shortDesc: 'Show undertone guidance without specific brand picks',
    brandsLine: 'Undertone direction only',
    profileSubtitle: () => '',
  },
};

type SeasonProductLibrary = Record<string, Record<'clean' | 'standard', MakeupProductRec[]>>;

/**
 * Curated, verified shade recommendations across all 12 seasonal color types.
 * Every product line and shade name is verified against current retail offerings
 * and matched to seasonal temperature, value, and chroma.
 */
export const MAKEUP_PRODUCT_LIBRARY: SeasonProductLibrary = {
  'light-spring': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'ILIA Beauty',
        product: 'Balmy Tint Hydrating Lip Balm',
        shade: 'Hold Me',
        hex: '#E59A84',
        note: 'Sheer warm peachy-nude tint that honors Light Spring’s delicate low contrast.',
      },
      {
        category: 'Statement Lip',
        brand: 'ILIA Beauty',
        product: 'Color Block High Impact Lipstick',
        shade: 'Grenadine',
        hex: '#E65D56',
        note: 'Soft, clear coral-red that adds lively warmth without feeling heavy.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'MERIT',
        product: 'Flush Balm Cream Blush',
        shade: 'Beverly Hills',
        hex: '#EEA28A',
        note: 'Airy warm peach balm that melts into skin for a sunlit watercolor flush.',
      },
      {
        category: 'Eye & Liner',
        brand: 'ILIA Beauty',
        product: 'Eye Stylus Shadow Stick',
        shade: 'Beam',
        hex: '#E3B69D',
        note: 'Luminous peach-pink shimmer that brightens lids without darkening your eyes.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'Clinique',
        product: 'Almost Lipstick',
        shade: 'Pink Honey',
        hex: '#E09A9E',
        note: 'Featherlight rosy-warm wash that keeps daytime contrast airy and fresh.',
      },
      {
        category: 'Statement Lip',
        brand: 'Bobbi Brown',
        product: 'Crushed Lip Color',
        shade: 'Cabana',
        hex: '#E46B5E',
        note: 'Fresh warm coral in a soft, blotted satin finish that never overwhelms.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Clinique',
        product: 'Cheek Pop Blush',
        shade: 'Melon Pop',
        hex: '#F19A82',
        note: 'Clear, luminous warm melon-peach that wakes up light complexions instantly.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Laura Mercier',
        product: 'Caviar Stick Eye Color',
        shade: 'Rosegold',
        hex: '#CFA593',
        note: 'Soft champagne-rose shimmer for effortless one-swipe golden brightness.',
      },
    ],
  },

  'true-spring': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'ILIA Beauty',
        product: 'Lip Sketch Hydrating Crayon',
        shade: 'Pampas',
        hex: '#DC8B72',
        note: 'Warm sunlit peach in a plush matte-balm hybrid for effortless everyday polish.',
      },
      {
        category: 'Statement Lip',
        brand: 'ILIA Beauty',
        product: 'Lip Sketch Hydrating Crayon',
        shade: 'Piazza',
        hex: '#E04A38',
        note: 'Vibrant poppy coral-red that harmonizes with True Spring’s pure golden warmth.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'RMS Beauty',
        product: 'ReDimension Hydra Powder Blush',
        shade: 'Mai Tai',
        hex: '#EA7D5B',
        note: 'Sunlit citrus-coral sheen that amplifies golden clarity cleanly.',
      },
      {
        category: 'Eye & Liner',
        brand: 'ILIA Beauty',
        product: 'Eye Stylus Shadow Stick',
        shade: 'Jubilee',
        hex: '#C99D5B',
        note: 'Radiant warm gold shimmer that brings out sunlit eye sparkle.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'Charlotte Tilbury',
        product: 'Matte Revolution Lipstick',
        shade: 'Sexy Sienna',
        hex: '#D67C65',
        note: 'Golden coral-nude that feels warm and lively rather than chalky or beige.',
      },
      {
        category: 'Statement Lip',
        brand: 'Bobbi Brown',
        product: 'Crushed Lip Color',
        shade: 'Watermelon',
        hex: '#E3535D',
        note: 'Clear bright coral-pink that pops cleanly against warm Spring skin.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'NARS',
        product: 'Blush',
        shade: 'Orgasm',
        hex: '#E88878',
        note: 'Warm peachy-pink with golden luminosity — a classic match for True Spring.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Urban Decay',
        product: '24/7 Glide-On Eye Pencil',
        shade: 'Bourbon',
        hex: '#6F4A33',
        note: 'Warm brown liner with subtle golden sheen — softer and warmer than stark black.',
      },
    ],
  },

  'bright-spring': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'ILIA Beauty',
        product: 'Balmy Tint Hydrating Lip Balm',
        shade: 'Heartbeats',
        hex: '#D9433B',
        note: 'Clear, buildable warm red balm that mirrors Bright Spring’s high clarity.',
      },
      {
        category: 'Statement Lip',
        brand: 'ILIA Beauty',
        product: 'Color Block High Impact Lipstick',
        shade: 'Flame',
        hex: '#DF362D',
        note: 'Crisp, saturated hot warm red — unapologetically clear without any muddiness.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Tower 28',
        product: 'BeachPlease Luminous Tinted Balm',
        shade: 'Happy Hour',
        hex: '#F0646F',
        note: 'Juicy sun-kissed coral-pink balm with dewy, fresh-faced radiance.',
      },
      {
        category: 'Eye & Liner',
        brand: 'ILIA Beauty',
        product: 'Clean Line Gel Liner',
        shade: 'Dusk',
        hex: '#4E372B',
        note: 'Crisp deep brown definition that honors Bright Spring contrast cleanly.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'Bobbi Brown',
        product: 'Crushed Lip Color',
        shade: 'Babe',
        hex: '#DC5A72',
        note: 'Lively clear bright pink that stays crisp and fresh all day.',
      },
      {
        category: 'Statement Lip',
        brand: 'MAC',
        product: 'MACximal Silky Matte Lipstick',
        shade: 'Lady Danger',
        hex: '#E23C28',
        note: 'Iconic vivid coral-red with unmistakable high-chroma energy.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Rare Beauty',
        product: 'Soft Pinch Liquid Blush',
        shade: 'Joy',
        hex: '#EC765C',
        note: 'Radiant dewy peach-coral that brings vibrant brightness to the cheeks.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Urban Decay',
        product: '24/7 Glide-On Eye Pencil',
        shade: 'Smog',
        hex: '#8F6138',
        note: 'Glossy warm copper-bronze shimmer that makes clear irises sparkle.',
      },
    ],
  },

  'light-summer': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'ILIA Beauty',
        product: 'Balmy Tint Hydrating Lip Balm',
        shade: 'Lullaby',
        hex: '#D68FA6',
        note: 'Sheer cool rose-pink hydration that flatters Light Summer’s delicate softness.',
      },
      {
        category: 'Statement Lip',
        brand: 'ILIA Beauty',
        product: 'Lip Sketch Hydrating Crayon',
        shade: 'Pink Door',
        hex: '#D97896',
        note: 'Fresh cool pink with gentle pigment that pops without overwhelming light features.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'ILIA Beauty',
        product: 'Multi-Stick',
        shade: 'Tenderly',
        hex: '#E19BB4',
        note: 'Airy blue-based petal pink that creates a natural, translucent cool flush.',
      },
      {
        category: 'Eye & Liner',
        brand: 'ILIA Beauty',
        product: 'Eye Stylus Shadow Stick',
        shade: 'Venetian',
        hex: '#C8A2B0',
        note: 'Soft cool pink shimmer that brightens lids while preserving gentle contrast.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'Bobbi Brown',
        product: 'Crushed Lip Color',
        shade: 'Lilac',
        hex: '#C98FA8',
        note: 'Delicate pink-lavender tint with a soft, effortless blotted finish.',
      },
      {
        category: 'Statement Lip',
        brand: 'Charlotte Tilbury',
        product: 'Matte Revolution Lipstick',
        shade: 'Gracefully Pink',
        hex: '#CC6A84',
        note: 'Refined cool tea-rose pink that delivers polish without heaviness.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Clinique',
        product: 'Cheek Pop Blush',
        shade: 'Pansy Pop',
        hex: '#C996C8',
        note: 'Watercolor cool lavender-pink that looks fresh and luminous on cool skin.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Laura Mercier',
        product: 'Caviar Stick Eye Color',
        shade: 'Cobblestone',
        hex: '#928B8A',
        note: 'Soft matte cool grey-taupe for subtle crease definition without harshness.',
      },
    ],
  },

  'true-summer': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'ILIA Beauty',
        product: 'Lip Sketch Hydrating Crayon',
        shade: 'Rhyme',
        hex: '#B97C90',
        note: 'Pure cool mauve-rose that echoes True Summer’s serene, warmth-free undertone.',
      },
      {
        category: 'Statement Lip',
        brand: 'ILIA Beauty',
        product: 'Balmy Tint Hydrating Lip Balm',
        shade: 'Wanderlust',
        hex: '#9B466A',
        note: 'Buildable blue-based cool berry stain for effortless evening depth.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'ILIA Beauty',
        product: 'Multi-Stick',
        shade: 'At Last',
        hex: '#C97D95',
        note: 'Signature cool dusty rose cream blush that blends like your natural flush.',
      },
      {
        category: 'Eye & Liner',
        brand: 'MERIT',
        product: 'Solo Shadow',
        shade: 'Studio',
        hex: '#7C7274',
        note: 'Velvety matte cool taupe that defines eyes cleanly without any brassy warmth.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'MAC',
        product: 'MACximal Silky Matte Lipstick',
        shade: 'Mehr',
        hex: '#B87488',
        note: 'Cult-favorite muted blue-pink — effortless everyday polish for True Summer.',
      },
      {
        category: 'Statement Lip',
        brand: 'Bobbi Brown',
        product: 'Crushed Lip Color',
        shade: 'Plum',
        hex: '#9C4A68',
        note: 'Soft cool berry-plum that feels rich and composed rather than harsh.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Clinique',
        product: 'Cheek Pop Blush',
        shade: 'Heather Pop',
        hex: '#C57F92',
        note: 'Silky muted rose-mauve blush with a soft, natural cool finish.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Urban Decay',
        product: '24/7 Glide-On Eye Pencil',
        shade: 'Sabbath',
        hex: '#2D3C57',
        note: 'Matte deep slate-navy liner — brightens eye whites more gently than jet black.',
      },
    ],
  },

  'soft-summer': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'ILIA Beauty',
        product: 'Balmy Tint Hydrating Lip Balm',
        shade: 'Memoir',
        hex: '#AD7B8A',
        note: 'Smoky neutral-cool mauve balm that blends seamlessly with muted coloring.',
      },
      {
        category: 'Statement Lip',
        brand: 'MERIT',
        product: 'Signature Lip Lightweight Matte',
        shade: 'Maison',
        hex: '#945C6E',
        note: 'Velvety muted berry-mauve that gives soft depth without stark edges.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Saie',
        product: 'Dew Blush',
        shade: 'Chilly',
        hex: '#B97C92',
        note: 'Translucent cool mauve liquid blush that echoes Soft Summer’s smoky softness.',
      },
      {
        category: 'Eye & Liner',
        brand: 'MERIT',
        product: 'Solo Shadow',
        shade: 'Social',
        hex: '#8F7785',
        note: 'Muted soft matte mauve for understated tonal eye shading.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'MAC',
        product: 'MACximal Silky Matte Lipstick',
        shade: 'Twig Twist',
        hex: '#A96E78',
        note: 'Muted dusty rose-brown "my lips but better" shade built for Soft Summer.',
      },
      {
        category: 'Statement Lip',
        brand: 'Charlotte Tilbury',
        product: 'Matte Revolution Lipstick',
        shade: 'Very Victoria',
        hex: '#A17879',
        note: 'Sophisticated cool-neutral taupe-rose that keeps contrast softly blended.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'NARS',
        product: 'Blush',
        shade: 'Behave',
        hex: '#C28894',
        note: 'Matte dusty pink-mauve that flatters muted undertones without glare.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Laura Mercier',
        product: 'Caviar Stick Eye Color',
        shade: 'Amethyst',
        hex: '#7D6976',
        note: 'Smoky muted mauve-taupe with soft pearl sheen for effortless dimension.',
      },
    ],
  },

  'soft-autumn': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'MERIT',
        product: 'Signature Lip Lightweight Satin',
        shade: 'Slip',
        hex: '#C18976',
        note: 'Sheer muted warm neutral that harmonizes with softly blended warm skin.',
      },
      {
        category: 'Statement Lip',
        brand: 'ILIA Beauty',
        product: 'Color Block High Impact Lipstick',
        shade: 'Marsala',
        hex: '#9E5D55',
        note: 'Soft muted warm rose-brown that adds rich polish without bright glare.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'ILIA Beauty',
        product: 'Multi-Stick',
        shade: 'Dreamer',
        hex: '#CA8470',
        note: 'Warm peachy-terracotta nude blush that gives an effortless sunlit glow.',
      },
      {
        category: 'Eye & Liner',
        brand: 'ILIA Beauty',
        product: 'Eye Stylus Shadow Stick',
        shade: 'Flax',
        hex: '#98816F',
        note: 'Velvety matte warm taupe-brown for soft, earthy lid definition.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'MAC',
        product: 'MACximal Silky Matte Lipstick',
        shade: 'Velvet Teddy',
        hex: '#B98170',
        note: 'Iconic muted warm beige-rose that honors Soft Autumn’s gentle warmth.',
      },
      {
        category: 'Statement Lip',
        brand: 'Charlotte Tilbury',
        product: 'Matte Revolution Lipstick',
        shade: 'M.I. Kiss',
        hex: '#9E5755',
        note: 'Muted warm berry-rosewood that reads refined and velvety, never stark.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Clinique',
        product: 'Cheek Pop Blush',
        shade: 'Nude Pop',
        hex: '#C99684',
        note: 'Soft sunlit warm nude blush that melts naturally into low-contrast skin.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Laura Mercier',
        product: 'Caviar Stick Eye Color',
        shade: 'Strapless',
        hex: '#A88874',
        note: 'Soft satin warm tan-taupe for subtle, blended everyday definition.',
      },
    ],
  },

  'true-autumn': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'ILIA Beauty',
        product: 'Lip Sketch Hydrating Crayon',
        shade: 'Earthen',
        hex: '#AC5C48',
        note: 'Rich warm terracotta-brown that brings instant golden-hour harmony.',
      },
      {
        category: 'Statement Lip',
        brand: 'ILIA Beauty',
        product: 'Color Block High Impact Lipstick',
        shade: 'Cinnabar',
        hex: '#A94232',
        note: 'Warm spiced brick-rust red made for True Autumn’s earthy richness.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Saie',
        product: 'Dew Blush',
        shade: 'Spicy',
        hex: '#B85D43',
        note: 'Warm terracotta liquid blush that mimics sunlit Autumn warmth.',
      },
      {
        category: 'Eye & Liner',
        brand: 'ILIA Beauty',
        product: 'Eye Stylus Shadow Stick',
        shade: 'Patina',
        hex: '#857845',
        note: 'Golden olive shimmer that makes warm hazel, green, and brown eyes glow.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'MAC',
        product: 'MACximal Silky Matte Lipstick',
        shade: 'Marrakesh',
        hex: '#9C4B33',
        note: 'Spiced warm orange-brown that flatters golden undertones effortlessly.',
      },
      {
        category: 'Statement Lip',
        brand: 'MAC',
        product: 'MACximal Silky Matte Lipstick',
        shade: 'Chili',
        hex: '#AC3828',
        note: 'Legendary warm brick-red with rich earthy warmth and zero blue undertone.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Rare Beauty',
        product: 'Soft Pinch Liquid Blush',
        shade: 'Love',
        hex: '#BC5B42',
        note: 'Rich matte warm terracotta that blends out to a natural harvest flush.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Laura Mercier',
        product: 'Caviar Stick Eye Color',
        shade: 'Copper',
        hex: '#A4643E',
        note: 'Burnished metallic copper shimmer that echoes True Autumn’s golden depth.',
      },
    ],
  },

  'dark-autumn': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'MERIT',
        product: 'Signature Lip Lightweight Satin',
        shade: "L'Avenue",
        hex: '#864546',
        note: 'Rich sheer berry-brown that matches Dark Autumn’s velvety natural depth.',
      },
      {
        category: 'Statement Lip',
        brand: 'MERIT',
        product: 'Signature Lip Lightweight Satin',
        shade: 'Tiger',
        hex: '#9B392C',
        note: 'Deep spiced brick-red that delivers sumptuous evening warmth.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'ILIA Beauty',
        product: 'Multi-Stick',
        shade: 'Cheek to Cheek',
        hex: '#A64538',
        note: 'Richly saturated warm sienna flush that stays luminous on deeper contrast.',
      },
      {
        category: 'Eye & Liner',
        brand: 'ILIA Beauty',
        product: 'Eye Stylus Shadow Stick',
        shade: 'Brocade',
        hex: '#694D3B',
        note: 'Deep burnished bronze shimmer for effortless smoky richness.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'Bobbi Brown',
        product: 'Crushed Lip Color',
        shade: 'Cranberry',
        hex: '#913E44',
        note: 'Iconic warm spiced berry stain — polished, rich, and effortlessly wearable.',
      },
      {
        category: 'Statement Lip',
        brand: 'Charlotte Tilbury',
        product: 'Matte Revolution Lipstick',
        shade: 'Walk of No Shame',
        hex: '#963B3D',
        note: 'Velvety deep warm berry-crimson that balances Dark Autumn richness.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Clinique',
        product: 'Cheek Pop Blush',
        shade: 'Cola Pop',
        hex: '#8E3B3E',
        note: 'Rich warm crimson-berry powder that buffs into a natural deep-warm flush.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Urban Decay',
        product: '24/7 Glide-On Eye Pencil',
        shade: 'Demolition',
        hex: '#422C22',
        note: 'Deep matte espresso brown — richer and more harmonious than stark blue-black.',
      },
    ],
  },

  'bright-winter': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'Kosas',
        product: 'Wet Lip Oil Gloss',
        shade: 'Malibu',
        hex: '#DF7FA4',
        note: 'Clear, luminous cool pink gloss that mirrors Bright Winter’s glassy clarity.',
      },
      {
        category: 'Statement Lip',
        brand: 'ILIA Beauty',
        product: 'Color Block High Impact Lipstick',
        shade: 'Knockout',
        hex: '#C72472',
        note: 'Vivid electric cool magenta that makes Bright Winter features sparkle.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Saie',
        product: 'Dew Blush',
        shade: 'Baby',
        hex: '#E184A8',
        note: 'Crisp dewy cool pink blush with zero dustiness or warmth.',
      },
      {
        category: 'Eye & Liner',
        brand: 'ILIA Beauty',
        product: 'Clean Line Gel Liner',
        shade: 'Twilight',
        hex: '#1E1C20',
        note: 'Sharp jet-black precision gel liner built for Bright Winter’s crisp contrast.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'Charlotte Tilbury',
        product: 'Matte Revolution Lipstick',
        shade: 'Lost Cherry',
        hex: '#D63B63',
        note: 'Clear bright cherry-pink — wear blotted sheer by day or built up at night.',
      },
      {
        category: 'Statement Lip',
        brand: 'MAC',
        product: 'MACximal Silky Matte Lipstick',
        shade: 'Ruby Woo',
        hex: '#C21A34',
        note: 'Legendary vivid blue-red — the gold standard for high-chroma Winter clarity.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Rare Beauty',
        product: 'Soft Pinch Liquid Blush',
        shade: 'Happy',
        hex: '#E0759C',
        note: 'Clear dewy cool pink that gives an instant radiant, crisp flush.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Urban Decay',
        product: '24/7 Glide-On Eye Pencil',
        shade: 'Zero',
        hex: '#1B1A1D',
        note: 'Creamy true jet black for unmistakable clean eye definition.',
      },
    ],
  },

  'true-winter': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'ILIA Beauty',
        product: 'Lip Sketch Hydrating Crayon',
        shade: 'Deco',
        hex: '#C75C7D',
        note: 'Crisp cool rose-pink that stays pure and icy-clean on True Winter skin.',
      },
      {
        category: 'Statement Lip',
        brand: 'ILIA Beauty',
        product: 'Lip Sketch Hydrating Crayon',
        shade: 'Blue Note',
        hex: '#B31E3A',
        note: 'Pure blue-based cool cherry red that brightens skin and teeth immediately.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'MERIT',
        product: 'Flush Balm Cream Blush',
        shade: 'Cheeky',
        hex: '#CC6E8C',
        note: 'Pure cool pink cream flush with zero peach or golden undertone.',
      },
      {
        category: 'Eye & Liner',
        brand: 'ILIA Beauty',
        product: 'Eye Stylus Shadow Stick',
        shade: 'Oscuro',
        hex: '#36363D',
        note: 'Cool black-pearl charcoal shimmer for sleek, high-contrast eye definition.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'Bobbi Brown',
        product: 'Crushed Lip Color',
        shade: 'Ruby',
        hex: '#AF3248',
        note: 'Buildable cool ruby-berry stain for polished daytime contrast.',
      },
      {
        category: 'Statement Lip',
        brand: 'MAC',
        product: 'MACximal Silky Matte Lipstick',
        shade: 'Russian Red',
        hex: '#A61932',
        note: 'Classic intense blue-based red tailored to True Winter’s sharp coolness.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'NARS',
        product: 'Blush',
        shade: 'Thrill',
        hex: '#D77FA4',
        note: 'Pure matte cool pink that reads fresh and icy-clean on cool skin.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Urban Decay',
        product: '24/7 Glide-On Eye Pencil',
        shade: 'Mushroom',
        hex: '#6C686D',
        note: 'Cool metallic pewter-taupe shimmer that complements silver jewelry cleanly.',
      },
    ],
  },

  'dark-winter': {
    clean: [
      {
        category: 'Everyday Lip',
        brand: 'ILIA Beauty',
        product: 'Lip Sketch Hydrating Crayon',
        shade: 'Kiln',
        hex: '#8A3352',
        note: 'Deep cool-neutral berry that echoes Dark Winter’s dramatic natural depth.',
      },
      {
        category: 'Statement Lip',
        brand: 'ILIA Beauty',
        product: 'Color Block High Impact Lipstick',
        shade: 'Rumba',
        hex: '#741F32',
        note: 'Rich velvety oxblood red — dramatic, jewel-toned, and powerfully composed.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'ILIA Beauty',
        product: 'Multi-Stick',
        shade: 'A Fine Romance',
        hex: '#9C3E62',
        note: 'Deep cool berry cream blush that shears out into an effortlessly sculpted flush.',
      },
      {
        category: 'Eye & Liner',
        brand: 'ILIA Beauty',
        product: 'Eye Stylus Shadow Stick',
        shade: 'Regal',
        hex: '#5C414E',
        note: 'Deep cool plum-bronze shimmer for rich nocturnal lid dimension.',
      },
    ],
    standard: [
      {
        category: 'Everyday Lip',
        brand: 'Clinique',
        product: 'Almost Lipstick',
        shade: 'Black Honey',
        hex: '#763442',
        note: 'Cult-classic sheer dark berry-wine — effortless everyday depth for Dark Winter.',
      },
      {
        category: 'Statement Lip',
        brand: 'MAC',
        product: 'MACximal Silky Matte Lipstick',
        shade: 'Diva',
        hex: '#721C30',
        note: 'Iconic deep cool burgundy-red with unmistakable high-contrast polish.',
      },
      {
        category: 'Cheek / Blush',
        brand: 'Rare Beauty',
        product: 'Soft Pinch Liquid Blush',
        shade: 'Faith',
        hex: '#873758',
        note: 'Velvety matte deep berry blush that balances dark hair and eyes cleanly.',
      },
      {
        category: 'Eye & Liner',
        brand: 'Urban Decay',
        product: '24/7 Glide-On Eye Pencil',
        shade: 'Rockstar',
        hex: '#422A45',
        note: 'Deep dark eggplant-plum with subtle pearl for rich, cool-toned definition.',
      },
    ],
  },
};

export function getDefaultMakeupProducts(
  seasonSlug: string,
  tier: MakeupBrandTier,
): MakeupProductRec[] {
  if (tier === 'none' || !seasonSlug) return [];
  const list = MAKEUP_PRODUCT_LIBRARY[seasonSlug]?.[tier];
  if (!list) return [];
  return list.map((item) => ({ ...item }));
}
