import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/<\//g, '<\\/');
}

async function loadTsModules() {
  const result = await build({
    stdin: {
      contents: `
        export * from './src/data/colorTypes.ts';
        export * from './src/data/seo.ts';
      `,
      resolveDir: ROOT_DIR,
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
  });

  const code = result.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
  return import(dataUrl);
}

function replaceMetaAttr(html, pattern, replacement) {
  if (!pattern.test(html)) {
    throw new Error(`Expected meta pattern not found in dist/index.html: ${pattern}`);
  }
  return html.replace(pattern, replacement);
}

function renderSeoPage(templateHtml, seo, fallbackBodyHtml, { isPortraitOg = false } = {}) {
  let html = templateHtml;

  html = replaceMetaAttr(
    html,
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(seo.title)}</title>`,
  );
  html = replaceMetaAttr(
    html,
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
  );
  html = replaceMetaAttr(
    html,
    /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/>/i,
    `<link rel="canonical" href="${escapeHtml(seo.canonicalUrl)}" />`,
  );
  html = replaceMetaAttr(
    html,
    /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:url" content="${escapeHtml(seo.canonicalUrl)}" />`,
  );
  html = replaceMetaAttr(
    html,
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
  );
  html = replaceMetaAttr(
    html,
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
  );
  html = replaceMetaAttr(
    html,
    /<meta\s+property="og:image"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:image" content="${escapeHtml(seo.ogImage)}" />`,
  );
  html = replaceMetaAttr(
    html,
    /<meta\s+property="og:image:alt"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`,
  );
  html = replaceMetaAttr(
    html,
    /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`,
  );
  html = replaceMetaAttr(
    html,
    /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
  );
  html = replaceMetaAttr(
    html,
    /<meta\s+name="twitter:image"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="twitter:image" content="${escapeHtml(seo.ogImage)}" />`,
  );

  // Portrait season previews are 4:5 (not 1200x630), so remove hardcoded landscape og:image dimensions on season pages
  if (isPortraitOg) {
    html = html
      .replace(/\s*<meta\s+property="og:image:width"\s+content="[^"]*"\s*\/>/i, '')
      .replace(/\s*<meta\s+property="og:image:height"\s+content="[^"]*"\s*\/>/i, '');
  }

  // Validate JSON-LD parses cleanly before embedding
  const jsonLdString = safeJsonLd(seo.jsonLd);
  JSON.parse(jsonLdString.replace(/<\\\//g, '</'));

  const jsonLdTag = `    <script id="wakerobin-jsonld" type="application/ld+json">${jsonLdString}</script>\n  </head>`;
  html = html.replace('</head>', jsonLdTag);

  // Keep #root empty for JS browsers (avoids flashing unstyled fallback text before React mounts)
  // while providing clean, crawlable semantic HTML inside <noscript> for non-JS crawlers
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root"></div>\n    <noscript>${fallbackBodyHtml}</noscript>`,
  );

  return html;
}

function buildHomeFallbackHtml({ COLOR_TYPES, HOMEPAGE_FAQS }) {
  const typeLinks = COLOR_TYPES.map(
    (t) => `<li><a href="/types/${escapeHtml(t.slug)}">${escapeHtml(t.name)}</a> — ${escapeHtml(t.summary)}</li>`,
  ).join('');
  const faqHtml = HOMEPAGE_FAQS.map(
    (f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`,
  ).join('');

  return `
<main style="max-width:960px;margin:0 auto;padding:48px 20px;font-family:Georgia,serif;color:#2E1A1F;background:#FFFBF5;">
  <header>
    <h1>Wakerobin Beauty — Virtual Personal Color Analysis by Chiara Hamilton</h1>
    <p>Discover your 12-season color palette with Chiara Hamilton, Color Theory Specialist. 1-hour virtual Personal Color Analysis with photo-based color demos, styling guidance for clothing, jewelry, and makeup, and a custom Personal Color Profile.</p>
    <nav aria-label="Primary navigation">
      <a href="/">Home</a> · <a href="/#about">About Me</a> · <a href="/types">The 12 Color Types</a> · <a href="/sample-sheet">Sample Color Profile</a> · <a href="/#book">Book Now</a>
    </nav>
  </header>
  <section id="about">
    <h2>About Me — Chiara Hamilton, Color Theory Specialist</h2>
    <p>I've always been drawn to color. Color captivates me, as if it's speaking! Did you know, color isn't materially present—it's birthed from wavelengths of light that hit your eye. A symphony of light cascading onto objects in the world, sometimes reflecting, sometimes absorbing, light and your brain create the thing we know as color.</p>
    <p>By being in existence, you're holding light—in your skin, eyes, and hair, we all hold it a little differently. Some colors work better with other colors because we live in a universe of harmony.</p>
    <p>When you look in the mirror and see a vibrant, glowing, beautiful woman looking back at you, that's confidence! You're harmonizing. I'm honored to come into your life, even if only for an hour, to help you see the light you hold!</p>
  </section>
  <section id="consultation">
    <h2>1-Hour Virtual Personal Color Analysis</h2>
    <ol>
      <li>General Color Theory — Hue, value, and chroma and how they interact with skin.</li>
      <li>Your History with Color Theory — Exploring shades you gravitate toward and past styling wins.</li>
      <li>Your Type &amp; Palette — Pinpointing your season within the 12-type color framework.</li>
      <li>Color Demos — Side-by-side digital color demos using your three natural-light photos.</li>
      <li>Clothing &amp; Jewelry — Pairing neutrals, statement pieces, contrast levels, metals, finishes, and gemstones.</li>
      <li>Makeup — Translating your seasonal palette into lip, cheek, eye, and brow tones.</li>
    </ol>
    <p>Included with every session: your bespoke digital Personal Color Profile and 9:16 Phone Pocket Swatch Card.</p>
  </section>
  <section>
    <h2>Explore All 12 Seasonal Color Types</h2>
    <ul>${typeLinks}</ul>
  </section>
  <section id="faq">
    <h2>Virtual Color Analysis FAQ</h2>
    <dl>${faqHtml}</dl>
  </section>
</main>`.trim();
}

function buildTypesIndexFallbackHtml({ SEASON_FAMILIES, getColorTypesByFamily }) {
  const familySections = SEASON_FAMILIES.map((fam) => {
    const items = getColorTypesByFamily(fam.family)
      .map(
        (t) => `
      <article>
        <h3><a href="/types/${escapeHtml(t.slug)}">${escapeHtml(t.name)}</a></h3>
        <p><strong>${escapeHtml(t.primaryTrait)} · ${escapeHtml(t.secondaryTrait)}</strong> — ${escapeHtml(t.tagline)}</p>
        <p>${escapeHtml(t.summary)}</p>
      </article>`,
      )
      .join('');
    return `<section><h2>${escapeHtml(fam.family)} (${escapeHtml(fam.subtitle)})</h2><p>${escapeHtml(fam.summary)}</p>${items}</section>`;
  }).join('');

  return `
<main style="max-width:960px;margin:0 auto;padding:48px 20px;font-family:Georgia,serif;color:#2E1A1F;background:#FFFBF5;">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>The 12 Color Types</span></nav>
  <h1>The Twelve Color Types — 12-Season Color Analysis</h1>
  <p>Every person's natural coloring falls along three dimensions — temperature, depth, and clarity — creating twelve harmonious seasonal palettes across Spring, Summer, Autumn, and Winter.</p>
  ${familySections}
  <p><a href="/#book">Book a 1-Hour Virtual Personal Color Analysis</a> or <a href="/sample-sheet">view a Sample Personal Color Profile</a>.</p>
</main>`.trim();
}

function buildColorTypeFallbackHtml(type, sister, faqs, prevType, nextType) {
  const previewNeutrals = [
    ...type.palette.lightNeutrals.slice(0, 2),
    ...type.palette.darkNeutrals.slice(0, 2),
  ];
  const previewSignatures = type.palette.signatureColors.slice(0, 8);
  const swatchNames = [...previewNeutrals, ...previewSignatures]
    .map((s) => `<li>${escapeHtml(s.name)} (${escapeHtml(s.hex)})</li>`)
    .join('');
  const descHtml = type.description.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
  const refHtml = type.celebrities
    .map((c) => `<li><strong>${escapeHtml(c.name)}</strong>: ${escapeHtml(c.note)}</li>`)
    .join('');
  const faqHtml = faqs
    .map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`)
    .join('');

  return `
<main style="max-width:960px;margin:0 auto;padding:48px 20px;font-family:Georgia,serif;color:#2E1A1F;background:#FFFBF5;">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/types">The 12 Color Types</a> / <span>${escapeHtml(type.name)}</span></nav>
  <h1>${escapeHtml(type.name)} Color Palette &amp; Guide</h1>
  <p><em>${escapeHtml(type.tagline)}</em> — ${escapeHtml(type.family)} Family · Primary: ${escapeHtml(type.primaryTrait)} · Secondary: ${escapeHtml(type.secondaryTrait)}</p>
  <section>
    <h2>About ${escapeHtml(type.name)}</h2>
    ${descHtml}
    <ul>
      <li>Temperature (Hue): ${escapeHtml(type.dimensions.temperatureLabel)}</li>
      <li>Depth (Value): ${escapeHtml(type.dimensions.valueLabel)}</li>
      <li>Clarity (Chroma): ${escapeHtml(type.dimensions.chromaLabel)}</li>
      <li>Sister Season: <a href="/types/${escapeHtml(type.sisterSeason.slug)}">${escapeHtml(type.sisterSeason.name)}</a></li>
    </ul>
  </section>
  <section>
    <h2>${escapeHtml(type.name)} Visual Examples</h2>
    <ul>${refHtml}</ul>
  </section>
  <section>
    <h2>Signature ${escapeHtml(type.name)} Hues &amp; Key Neutrals</h2>
    <ul>${swatchNames}</ul>
  </section>
  <section>
    <h2>Common Questions About ${escapeHtml(type.name)}</h2>
    <dl>${faqHtml}</dl>
  </section>
  <p>Not sure if you are ${escapeHtml(type.name)}${sister ? ` or ${escapeHtml(sister.name)}` : ''}? <a href="/#book">Book your 1-Hour Virtual Personal Color Analysis</a> with Chiara Hamilton or <a href="/sample-sheet">preview a Sample Color Profile</a>.</p>
  <nav aria-label="Adjacent color types">
    <a href="/types/${escapeHtml(prevType.slug)}">Previous: ${escapeHtml(prevType.name)}</a> · <a href="/types/${escapeHtml(nextType.slug)}">Next: ${escapeHtml(nextType.name)}</a>
  </nav>
</main>`.trim();
}

function buildSampleSheetFallbackHtml() {
  return `
<main style="max-width:960px;margin:0 auto;padding:48px 20px;font-family:Georgia,serif;color:#2E1A1F;background:#FFFBF5;">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Sample Personal Color Profile</span></nav>
  <h1>Sample Personal Color Profile &amp; Phone Swatch Card</h1>
  <p>Preview the bespoke digital Personal Color Profile and 9:16 Pocket Phone Swatch Card included with every 1-hour virtual Personal Color Analysis by Chiara Hamilton.</p>
  <ul>
    <li>Sampled Personal Color DNA (skin, eyes, hair, and lip flush) &amp; contrast level</li>
    <li>Your Power 5 signature showstopper colors &amp; 3 anchor wardrobe neutrals</li>
    <li>Full 24+ seasonal color palette, sister-season borrows, and shades to avoid</li>
    <li>Tailored clothing pairing, jewelry metal, and makeup undertone notes</li>
    <li>Mobile-sized 1080x1920 Phone Pocket Swatch Card for effortless shopping</li>
  </ul>
  <p><a href="/#book">Book Your 1-Hour Personal Color Analysis</a> · <a href="/types">Explore All 12 Color Types</a></p>
</main>`.trim();
}

function buildSitemapXml({ SITE_ORIGIN, DEFAULT_OG_IMAGE, COLOR_TYPES }) {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = [
    {
      loc: `${SITE_ORIGIN}/`,
      changefreq: 'weekly',
      priority: '1.0',
      images: [
        {
          loc: DEFAULT_OG_IMAGE,
          title: 'Wakerobin Beauty — Virtual Personal Color Analysis',
          caption: '12-Season Virtual Personal Color Analysis with Chiara Hamilton',
        },
      ],
    },
    {
      loc: `${SITE_ORIGIN}/types`,
      changefreq: 'monthly',
      priority: '0.9',
      images: [],
    },
    {
      loc: `${SITE_ORIGIN}/sample-sheet`,
      changefreq: 'monthly',
      priority: '0.8',
      images: [],
    },
    ...COLOR_TYPES.map((t) => ({
      loc: `${SITE_ORIGIN}/types/${t.slug}`,
      changefreq: 'monthly',
      priority: '0.85',
      images: t.celebrities.map((c) => ({
        loc: `${SITE_ORIGIN}${c.image}`,
        title: `${t.name} Color Type — ${c.name}`,
        caption: `${t.name} (${t.primaryTrait}, ${t.secondaryTrait}) visual color harmony example`,
      })),
    })),
  ];

  const entries = urls
    .map((u) => {
      const imgXml = u.images
        .map(
          (img) => `
    <image:image>
      <image:loc>${escapeXml(img.loc)}</image:loc>
      <image:title>${escapeXml(img.title)}</image:title>
      <image:caption>${escapeXml(img.caption)}</image:caption>
    </image:image>`,
        )
        .join('');
      return `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>${imgXml}
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries}
</urlset>
`;
}

async function writeRouteFile(relativePath, content) {
  const fullPath = path.join(DIST_DIR, relativePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, content, 'utf8');
}

async function main() {
  const mods = await loadTsModules();
  const {
    COLOR_TYPES,
    SEASON_FAMILIES,
    getColorTypeBySlug,
    getColorTypesByFamily,
    SITE_ORIGIN,
    DEFAULT_OG_IMAGE,
    HOMEPAGE_FAQS,
    buildColorTypeFaqs,
    getHomeSeo,
    getTypesIndexSeo,
    getColorTypeSeo,
    getSampleSheetSeo,
  } = mods;

  const templateHtml = await fs.readFile(path.join(DIST_DIR, 'index.html'), 'utf8');

  // 1. Homepage (dist/index.html)
  const homeHtml = renderSeoPage(
    templateHtml,
    getHomeSeo(),
    buildHomeFallbackHtml({ COLOR_TYPES, HOMEPAGE_FAQS }),
  );
  await writeRouteFile('index.html', homeHtml);

  // 2. /types (emit both types/index.html and types.html for GitHub Pages clean-URL resolution)
  const typesHtml = renderSeoPage(
    templateHtml,
    getTypesIndexSeo(),
    buildTypesIndexFallbackHtml({ SEASON_FAMILIES, getColorTypesByFamily }),
  );
  await writeRouteFile('types/index.html', typesHtml);
  await writeRouteFile('types.html', typesHtml);

  // 3. /sample-sheet (flat .html returns direct HTTP 200 without 301 trailing-slash redirect on GitHub Pages)
  const sampleHtml = renderSeoPage(
    templateHtml,
    getSampleSheetSeo(),
    buildSampleSheetFallbackHtml(),
  );
  await writeRouteFile('sample-sheet.html', sampleHtml);

  // 4. All 12 /types/<slug> pages (flat types/<slug>.html -> direct HTTP 200 on GitHub Pages!)
  for (let i = 0; i < COLOR_TYPES.length; i++) {
    const type = COLOR_TYPES[i];
    const sister = getColorTypeBySlug(type.sisterSeason.slug);
    const prevType = COLOR_TYPES[(i - 1 + COLOR_TYPES.length) % COLOR_TYPES.length];
    const nextType = COLOR_TYPES[(i + 1) % COLOR_TYPES.length];
    const faqs = buildColorTypeFaqs(type, sister);

    const html = renderSeoPage(
      templateHtml,
      getColorTypeSeo(type.slug),
      buildColorTypeFallbackHtml(type, sister, faqs, prevType, nextType),
      { isPortraitOg: true },
    );
    await writeRouteFile(`types/${type.slug}.html`, html);
  }

  // 5. Private /studio & unlisted /profile entries (direct HTTP 200 on GitHub Pages without 404.html redirect; strictly noindex, excluded from sitemap)
  const rewritePrivateMeta = (baseHtml, { title, description, ogImage, ogImageAlt }) =>
    baseHtml
      .replace(
        /<title>[\s\S]*?<\/title>/i,
        `<title>${escapeHtml(title)}</title>\n    <meta name="robots" content="noindex, nofollow" />`,
      )
      .replace(
        /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/i,
        `<meta name="description" content="${escapeHtml(description)}" />`,
      )
      .replace(/<link\s+rel="canonical"[^>]*\/>\s*/i, '')
      .replace(/<meta\s+property="og:url"[^>]*\/>\s*/i, '')
      .replace(
        /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/>/i,
        `<meta property="og:title" content="${escapeHtml(title)}" />`,
      )
      .replace(
        /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/i,
        `<meta property="og:description" content="${escapeHtml(description)}" />`,
      )
      .replace(
        /<meta\s+property="og:image"\s+content="[\s\S]*?"\s*\/>/i,
        `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
      )
      .replace(
        /<meta\s+property="og:image:alt"\s+content="[\s\S]*?"\s*\/>/i,
        `<meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}" />`,
      )
      .replace(
        /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/>/i,
        `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
      )
      .replace(
        /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/>/i,
        `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
      )
      .replace(
        /<meta\s+name="twitter:image"\s+content="[\s\S]*?"\s*\/>/i,
        `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
      );

  const studioHtml = rewritePrivateMeta(templateHtml, {
    title: 'Wakerobin Studio — Chiara Hamilton',
    description: 'Private color analysis workspace for Wakerobin Beauty.',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Wakerobin Beauty Studio',
  })
    .replace(
      /<meta\s+name="viewport"\s+content="[^"]*"\s*\/>/i,
      '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />',
    )
    .replace(
      /<meta\s+name="theme-color"\s+content="[^"]*"\s*\/>/i,
      `<meta name="theme-color" content="#F5EFE6" />
    <link rel="manifest" href="/studio-manifest.webmanifest" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="Wakerobin Studio" />`,
    );
  await writeRouteFile('studio.html', studioHtml);

  const profileOgImage = `${SITE_ORIGIN}/og-profile.jpg`;
  const profileHtml = rewritePrivateMeta(templateHtml, {
    title: 'Personal Color Profile — Wakerobin Beauty',
    description:
      'Your bespoke 12-season Personal Color Profile, custom palette, makeup guide, and pocket swatch card prepared by Chiara Hamilton.',
    ogImage: profileOgImage,
    ogImageAlt: 'Personal Color Profile — Wakerobin Beauty by Chiara Hamilton',
  });
  await writeRouteFile('profile.html', profileHtml);

  // 6. Generate dist/sitemap.xml (15 indexable URLs + 37 image entries)
  const sitemapXml = buildSitemapXml({ SITE_ORIGIN, DEFAULT_OG_IMAGE, COLOR_TYPES });
  await writeRouteFile('sitemap.xml', sitemapXml);

  console.log(
    `✓ Prerendered 15 static SEO routes (/, /types, /sample-sheet, 12 color types) + dist/sitemap.xml`,
  );
}

main().catch((err) => {
  console.error('SEO prerender failed:', err);
  process.exit(1);
});
