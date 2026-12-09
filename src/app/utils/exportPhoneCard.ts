import { COLOR_TYPES, getColorTypeBySlug } from '@/data/colorTypes';
import type { PersonalizedSheetData } from '@/data/sheetDefaults';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Renders a crisp 1080×1920 (9:16) high-resolution PNG Pocket Shopping Swatch Card
 * directly in the browser and triggers a download for Chiara to share with her client.
 */
export async function downloadPhoneSwatchCardPng(data: PersonalizedSheetData) {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const type = getColorTypeBySlug(data.seasonSlug) ?? COLOR_TYPES[0];
  const displayName = data.clientName.trim() || 'Your Personal Palette';

  // Cream background
  ctx.fillStyle = '#FFFBF5';
  ctx.fillRect(0, 0, W, H);

  // Dark Espresso Header Block
  const headerH = 400;
  const grad = ctx.createLinearGradient(0, 0, W, headerH);
  grad.addColorStop(0, '#2E1A1F');
  grad.addColorStop(1, '#170B10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, headerH);

  // Subtle decorative glow inside header
  const glow = ctx.createRadialGradient(W * 0.85, 80, 10, W * 0.85, 80, 340);
  glow.addColorStop(0, 'rgba(255, 184, 77, 0.16)');
  glow.addColorStop(1, 'rgba(255, 184, 77, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, headerH);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 251, 245, 0.65)';
  ctx.font = '500 24px "DM Sans", -apple-system, sans-serif';
  ctx.fillText('WAKEROBIN BEAUTY  ·  POCKET PALETTE', W / 2, 118);

  ctx.fillStyle = '#FFFBF5';
  ctx.font = '500 84px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(displayName, W / 2, 228, W - 120);

  ctx.fillStyle = '#F2A3B8';
  ctx.font = 'italic 400 40px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(data.subPlacement || type.name, W / 2, 296, W - 120);

  // 5-Color Ribbon along bottom edge of header
  const ribbonColors = (data.powerFive.length > 0
    ? data.powerFive.map((c) => c.hex)
    : type.previewHexes
  ).slice(0, 5);
  const segW = W / ribbonColors.length;
  ribbonColors.forEach((hex, idx) => {
    ctx.fillStyle = hex;
    ctx.fillRect(idx * segW, headerH - 14, segW + 1, 14);
  });

  const pad = 72;
  const innerW = W - pad * 2;
  let y = headerH + 74;

  // SECTION 1: Power 5 Hero Colors
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8B1538';
  ctx.font = '600 24px "DM Sans", -apple-system, sans-serif';
  ctx.fillText('YOUR POWER 5 HERO COLORS', pad, y);
  y += 32;

  const p5 = data.powerFive.slice(0, 5);
  const p5Gap = 18;
  const p5W = (innerW - p5Gap * (Math.max(p5.length, 1) - 1)) / Math.max(p5.length, 1);
  p5.forEach((swatch, i) => {
    const sx = pad + i * (p5W + p5Gap);
    roundRect(ctx, sx, y, p5W, 196, 22);
    ctx.fillStyle = swatch.hex;
    ctx.fill();
    ctx.strokeStyle = 'rgba(46, 26, 31, 0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#2E1A1F';
    ctx.font = '600 22px "DM Sans", -apple-system, sans-serif';
    ctx.fillText((swatch.shortName || swatch.name).slice(0, 16), sx + p5W / 2, y + 232, p5W);
    ctx.fillStyle = 'rgba(46, 26, 31, 0.55)';
    ctx.font = '400 18px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(swatch.hex.toUpperCase(), sx + p5W / 2, y + 258, p5W);
  });

  y += 316;

  // SECTION 2: 3 Anchor Neutrals
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(46, 26, 31, 0.68)';
  ctx.font = '600 24px "DM Sans", -apple-system, sans-serif';
  ctx.fillText('3 EVERYDAY ANCHOR NEUTRALS', pad, y);
  y += 30;

  const anchors = data.anchorNeutrals.slice(0, 3);
  const aGap = 22;
  const aW = (innerW - aGap * (Math.max(anchors.length, 1) - 1)) / Math.max(anchors.length, 1);
  anchors.forEach((n, i) => {
    const ax = pad + i * (aW + aGap);
    roundRect(ctx, ax, y, aW, 168, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(46, 26, 31, 0.1)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    roundRect(ctx, ax, y, aW, 102, 20);
    ctx.clip();
    ctx.fillStyle = n.hex;
    ctx.fillRect(ax, y, aW, 102);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#2E1A1F';
    ctx.font = '600 22px "DM Sans", -apple-system, sans-serif';
    ctx.fillText(n.name, ax + aW / 2, y + 138, aW - 20);
  });

  y += 236;

  // SECTION 3: Full Harmonious Palette Grid (18 Swatches: 6 x 3)
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(46, 26, 31, 0.68)';
  ctx.font = '600 24px "DM Sans", -apple-system, sans-serif';
  ctx.fillText(`FULL ${type.name.toUpperCase()} HARMONY PALETTE`, pad, y);
  y += 30;

  const gridColors = [
    ...type.palette.lightNeutrals.slice(0, 2),
    ...type.palette.darkNeutrals.slice(0, 2),
    ...type.palette.signatureColors,
    ...type.palette.accents.slice(0, 4),
  ];

  const cols = 6;
  const rows = 3;
  const gGap = 14;
  const cellW = (innerW - gGap * (cols - 1)) / cols;
  const cellH = 114;
  gridColors.slice(0, cols * rows).forEach((s, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const gx = pad + c * (cellW + gGap);
    const gy = y + r * (cellH + gGap);
    roundRect(ctx, gx, gy, cellW, cellH, 16);
    ctx.fillStyle = s.hex;
    ctx.fill();
    ctx.strokeStyle = 'rgba(46, 26, 31, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  y += rows * (cellH + gGap) + 46;

  // SECTION 4: Quick Shopping Cheat Sheet Card
  const cardH = 264;
  roundRect(ctx, pad, y, innerW, cardH, 28);
  ctx.fillStyle = '#F5ECE2';
  ctx.fill();

  const rowsMeta = [
    { label: 'CONTRAST', value: data.contrastLevel },
    { label: 'METALS', value: data.pocketMetals },
    { label: 'BEST LIPS', value: data.pocketLips },
    { label: 'SKIP', value: data.pocketSkip },
  ];

  rowsMeta.forEach((row, i) => {
    const ry = y + 60 + i * 54;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8B1538';
    ctx.font = '600 22px "DM Sans", -apple-system, sans-serif';
    ctx.fillText(row.label, pad + 38, ry);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#2E1A1F';
    ctx.font = '500 24px "DM Sans", -apple-system, sans-serif';
    ctx.fillText(row.value, pad + innerW - 38, ry, innerW - 260);
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(46, 26, 31, 0.55)';
  ctx.font = '400 22px "DM Sans", -apple-system, sans-serif';
  ctx.fillText('Curated by Chiara Hamilton  ·  wakerobinbeauty.com', W / 2, H - 56);

  const safeSlug = (data.clientName.trim() || type.slug)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const link = document.createElement('a');
  link.download = `${safeSlug}-pocket-palette.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
