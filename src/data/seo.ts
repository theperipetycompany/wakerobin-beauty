import { COLOR_TYPES, getColorTypeBySlug, type ColorTypeData } from './colorTypes';

export const SITE_ORIGIN = 'https://wakerobinbeauty.com';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.jpg`;

export const HOMEPAGE_TITLE =
  'Virtual Personal Color Analysis | Wakerobin Beauty';
export const HOMEPAGE_DESCRIPTION =
  'Discover your 12-season palette with Chiara Hamilton. 1-hour virtual Personal Color Analysis with live color demos and a custom Color Profile.';

export interface FaqItem {
  question: string;
  answer: string;
}

export const HOMEPAGE_FAQS: FaqItem[] = [
  {
    question: 'How does a virtual personal color analysis work?',
    answer:
      'When you book your 1-hour session ($100), you choose an open time on the calendar and upload three natural-light headshot photos. Before we meet, Chiara privately analyzes your photos across hue, value, and chroma to identify your season within the 12-type framework. During our live private browser video call (no app download required), Chiara walks you through color theory, side-by-side color demos using your photos, and tailored guidance for clothing, jewelry, and makeup.',
  },
  {
    question: 'Who is a Personal Color Analysis designed for?',
    answer:
      'Chiara specializes in women’s personal color analysis. Every 1-hour session and bespoke Personal Color Profile is tailored around wardrobe palettes, jewelry metals, hair tones, and curated makeup recommendations (lip, blush, eyeshadow, and foundation). Partners, friends, and family are always welcome to purchase a gift certificate for someone in their life.',
  },
  {
    question: 'How accurate is online color analysis compared to in-person draping?',
    answer:
      'When evaluated from clear, unfiltered photos taken facing indirect natural daylight, virtual color analysis is remarkably accurate. Chiara studies all three submitted angles on a calibrated neutral mid-grey background before running side-by-side color and metallic comparisons — eliminating distracting room reflections and allowing you to see the exact visual effect next to your face during our call.',
  },
  {
    question: 'What photos do I need to submit when booking?',
    answer:
      'You will upload three original, high-resolution camera photos (at least 600px, no filters or makeup) taken facing a bright window in indirect daylight: (1) a front-facing natural daylight portrait, (2) a photo with your hair pulled back showing your jawline and neck, and (3) a closer shot showing your eye color, brows, and natural skin tone. If any photo has shadows or indoor lighting, Chiara can send a private link for a quick retake before your session.',
  },
  {
    question: 'What if my hair is dyed, highlighted, or naturally greying?',
    answer:
      'Dyed, highlighted, or naturally greying hair is completely welcome and never prevents an accurate typing. The booking form asks whether your hair is your natural shade so Chiara has full context, and the hair-pulled-back photo keeps the focus on your skin undertone, eye clarity, and natural contrast level.',
  },
  {
    question: 'What is the 12-season color analysis system?',
    answer:
      'The 12-season system expands the classic four seasons (Spring, Summer, Autumn, and Winter) into three nuanced sub-types per family based on three measurable dimensions: temperature (warm vs. cool), depth (light vs. dark), and clarity (soft/muted vs. bright/clear). This precision captures neutral-leaning and sister-season nuances that four-season systems often miss.',
  },
  {
    question: 'What do I receive after my 1-hour color analysis?',
    answer:
      'Every Personal Color Analysis includes your bespoke digital Personal Color Profile prepared under your name — featuring your exact season placement, sampled Personal Color DNA, Power 5 signature shades, full seasonal palette of neutrals and accents, shades to avoid, jewelry metal guidance, curated Clean / Non-Toxic or standard makeup product recommendations, and a pocket Phone Swatch Card sized for your camera roll while shopping.',
  },
  {
    question: 'Can I purchase a Personal Color Analysis as a gift?',
    answer:
      'Yes! Select "Gift a Session" in the booking section below to purchase a pre-paid 1-hour Personal Color Analysis gift certificate ($100) that never expires. You can include a personal note and choose to either email a gift invitation directly to your recipient (with zero pricing shown) or receive a printable gift certificate PDF and share link to present in person. Recipients simply click their link to pick any open time on Chiara’s calendar and upload their photos with nothing due at checkout.',
  },
  {
    question: 'What is your rescheduling and cancellation policy?',
    answer:
      'You can reschedule for free or request a full $100 refund anytime up to 24 hours before your scheduled appointment by emailing hello@wakerobinbeauty.com. Because Chiara privately analyzes your photos and prepares custom color demos ahead of our call, cancellations within 24 hours are non-refundable (one-time reschedules may still be accommodated when possible).',
  },
];

export function buildColorTypeFaqs(
  type: ColorTypeData,
  sister?: ColorTypeData,
): FaqItem[] {
  const sigNames = type.palette.signatureColors
    .slice(0, 5)
    .map((c) => c.name.toLowerCase())
    .join(', ');
  const neutralNames = [
    ...type.palette.lightNeutrals.slice(0, 2),
    ...type.palette.darkNeutrals.slice(0, 2),
  ]
    .map((c) => c.name.toLowerCase())
    .join(', ');

  const sisterComparison = sister
    ? `${type.name} and ${sister.name} are sister seasons that share overlapping qualities, which is why they are the two types most often confused. ${type.name} leads with ${type.primaryTrait.toLowerCase()} and ${type.secondaryTrait.toLowerCase()} coloring (${type.dimensions.temperatureLabel}, ${type.dimensions.valueLabel}, ${type.dimensions.chromaLabel}), whereas ${sister.name} leans ${sister.dimensions.temperatureLabel.toLowerCase()}, ${sister.dimensions.valueLabel.toLowerCase()}, and ${sister.dimensions.chromaLabel.toLowerCase()}. Side-by-side color demos next to your face make it immediately clear which palette brightens your skin.`
    : `${type.name} sits directly beside its sister season ${type.sisterSeason.name} on the 12-season wheel. Comparing shades from both palettes side by side reveals which undertone and contrast level harmonizes best with your natural coloring.`;

  return [
    {
      question: `What colors look best on a ${type.name}?`,
      answer: `${type.name} coloring is defined first by ${type.primaryTrait.toLowerCase()} and second by ${type.secondaryTrait.toLowerCase()} harmony. Flattering signature shades include ${sigNames}, anchored by core neutrals like ${neutralNames}. ${type.avoidSummary}`,
    },
    {
      question: `${type.name} vs. ${type.sisterSeason.name}: what is the difference?`,
      answer: sisterComparison,
    },
    {
      question: `Does ${type.name} look better in gold or silver jewelry?`,
      answer: type.styling.jewelry,
    },
  ];
}

export interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  ogImage: string;
  ogImageAlt: string;
  jsonLd: Record<string, unknown>;
}

const ORG_ID = `${SITE_ORIGIN}/#organization`;
const PERSON_ID = `${SITE_ORIGIN}/#chiara-hamilton`;
const WEBSITE_ID = `${SITE_ORIGIN}/#website`;
const SERVICE_ID = `${SITE_ORIGIN}/#color-analysis-service`;

function buildBreadcrumbList(items: Array<{ name: string; url: string }>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function buildFaqSchema(faqs: FaqItem[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function getHomeSeo(): RouteSeoMeta {
  return {
    title: HOMEPAGE_TITLE,
    description: HOMEPAGE_DESCRIPTION,
    canonicalUrl: `${SITE_ORIGIN}/`,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt:
      'Wakerobin Beauty — 12-Season Virtual Personal Color Analysis by Chiara Hamilton',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': ORG_ID,
          name: 'Wakerobin Beauty',
          url: `${SITE_ORIGIN}/`,
          email: 'hello@wakerobinbeauty.com',
          logo: {
            '@type': 'ImageObject',
            url: `${SITE_ORIGIN}/logo-schema.png`,
            width: 512,
            height: 512,
          },
          image: DEFAULT_OG_IMAGE,
          founder: { '@id': PERSON_ID },
        },
        {
          '@type': 'Person',
          '@id': PERSON_ID,
          name: 'Chiara Hamilton',
          jobTitle: 'Color Theory Specialist',
          worksFor: { '@id': ORG_ID },
          url: `${SITE_ORIGIN}/#about`,
          description:
            'Color Theory Specialist and founder of Wakerobin Beauty offering 1-on-1 virtual 12-season Personal Color Analysis sessions.',
        },
        {
          '@type': 'WebSite',
          '@id': WEBSITE_ID,
          name: 'Wakerobin Beauty',
          url: `${SITE_ORIGIN}/`,
          publisher: { '@id': ORG_ID },
        },
        {
          '@type': 'Service',
          '@id': SERVICE_ID,
          name: 'Virtual Personal Color Analysis',
          serviceType: '12-Season Personal Color Analysis',
          provider: { '@id': ORG_ID },
          areaServed: 'Worldwide',
          availableChannel: {
            '@type': 'ServiceChannel',
            serviceUrl: `${SITE_ORIGIN}/#book`,
            availableLanguage: 'English',
          },
          description:
            'One-hour virtual 1-on-1 Personal Color Analysis with Chiara Hamilton covering color theory, your color history, 12-season typing, photo-based color demos, clothing, jewelry, and makeup guidance — plus a custom Personal Color Profile and Phone Swatch Card.',
          offers: {
            '@type': 'Offer',
            price: '100.00',
            priceCurrency: 'USD',
            availability: 'https://schema.org/InStock',
            url: `${SITE_ORIGIN}/#book`,
          },
        },
        buildFaqSchema(HOMEPAGE_FAQS),
      ],
    },
  };
}

export function getTypesIndexSeo(): RouteSeoMeta {
  const canonicalUrl = `${SITE_ORIGIN}/types`;
  return {
    title: '12 Seasonal Color Types & Palettes | Wakerobin Beauty',
    description:
      'Explore all 12 seasonal color types across Spring, Summer, Autumn, and Winter — compare undertones, contrast, visual examples, and signature palettes.',
    canonicalUrl,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'The 12 Seasonal Color Types — Spring, Summer, Autumn, and Winter Palettes',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          '@id': `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: 'The 12 Seasonal Color Types & Palettes',
          description:
            'Complete overview of all 12 seasonal color analysis types across Spring, Summer, Autumn, and Winter.',
          isPartOf: { '@id': WEBSITE_ID },
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: COLOR_TYPES.length,
            itemListElement: COLOR_TYPES.map((t, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: t.name,
              url: `${SITE_ORIGIN}/types/${t.slug}`,
            })),
          },
        },
        buildBreadcrumbList([
          { name: 'Home', url: `${SITE_ORIGIN}/` },
          { name: 'The 12 Color Types', url: canonicalUrl },
        ]),
      ],
    },
  };
}

export function getColorTypeSeo(slug: string): RouteSeoMeta {
  const type = getColorTypeBySlug(slug) ?? COLOR_TYPES[0];
  const sister = getColorTypeBySlug(type.sisterSeason.slug);
  const canonicalUrl = `${SITE_ORIGIN}/types/${type.slug}`;
  const ogImage = `${SITE_ORIGIN}${type.celebrities[0].image}`;
  const faqs = buildColorTypeFaqs(type, sister);
  const sigPreview = type.palette.signatureColors
    .slice(0, 2)
    .map((c) => c.name.toLowerCase())
    .join(' and ');

  return {
    title: `${type.name} Color Palette & Guide | Wakerobin Beauty`,
    description: `${type.name} (${type.primaryTrait} & ${type.secondaryTrait}) palette: best shades like ${sigPreview}, metals, examples, and ${type.name} vs. ${type.sisterSeason.name}.`,
    canonicalUrl,
    ogImage,
    ogImageAlt: `${type.name} color palette and natural harmony example — Wakerobin Beauty`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: `${type.name} Color Palette & Guide`,
          description: `${type.name} (${type.primaryTrait} & ${type.secondaryTrait}): ${type.summary}`,
          isPartOf: { '@id': WEBSITE_ID },
          primaryImageOfPage: {
            '@type': 'ImageObject',
            url: ogImage,
          },
          author: { '@id': PERSON_ID },
        },
        buildBreadcrumbList([
          { name: 'Home', url: `${SITE_ORIGIN}/` },
          { name: 'The 12 Color Types', url: `${SITE_ORIGIN}/types` },
          { name: type.name, url: canonicalUrl },
        ]),
        buildFaqSchema(faqs),
      ],
    },
  };
}

export function getSampleSheetSeo(): RouteSeoMeta {
  const canonicalUrl = `${SITE_ORIGIN}/sample-sheet`;
  return {
    title: 'Sample Personal Color Profile | Wakerobin Beauty',
    description:
      'Preview the custom Personal Color Profile and 9:16 Phone Swatch Card included with every 1-hour virtual Personal Color Analysis by Chiara Hamilton.',
    canonicalUrl,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Sample Personal Color Profile and Phone Swatch Card — Wakerobin Beauty',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: 'Sample Personal Color Profile & Phone Swatch Card',
          description:
            'Preview the bespoke digital Personal Color Profile and mobile Phone Swatch Card delivered after every 1-hour Personal Color Analysis.',
          isPartOf: { '@id': WEBSITE_ID },
          author: { '@id': PERSON_ID },
        },
        buildBreadcrumbList([
          { name: 'Home', url: `${SITE_ORIGIN}/` },
          { name: 'Sample Personal Color Profile', url: canonicalUrl },
        ]),
      ],
    },
  };
}
