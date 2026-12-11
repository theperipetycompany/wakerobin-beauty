import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Move, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

interface ColorDnaPhotoSamplerProps {
  photoUrl: string;
  activeFeature: string;
  onSampleHex: (hex: string) => void;
}

const ZOOM_PRESETS = [1, 2, 4, 6] as const;
const MIN_ZOOM = 1;
const MAX_ZOOM = 8;

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

interface HoverSample {
  mx: number;
  my: number;
  srcX: number;
  srcY: number;
  hex: string;
}

export function ColorDnaPhotoSampler({
  photoUrl,
  activeFeature,
  onSampleHex,
}: ColorDnaPhotoSamplerProps) {
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  // Center of visible viewport in source-canvas pixel coordinates
  const [center, setCenter] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sampleMode, setSampleMode] = useState<'smooth' | 'pinpoint'>('smooth');
  const [hoverSample, setHoverSample] = useState<HoverSample | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startClientX: number;
    startClientY: number;
    startCenterX: number;
    startCenterY: number;
  }>({
    active: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    startCenterX: 0,
    startCenterY: 0,
  });

  // Compute clamped display CSS dimensions matching the photo aspect ratio cleanly
  const viewWidth = 440;
  const viewHeight = imgSize
    ? Math.max(300, Math.min(500, Math.round((imgSize.h / imgSize.w) * viewWidth)))
    : 440;

  const clampCenter = useCallback(
    (cx: number, cy: number, z: number, dims: { w: number; h: number }) => {
      const baseScale = Math.min(viewWidth / dims.w, viewHeight / dims.h);
      const scale = baseScale * z;
      const halfVisW = viewWidth / 2 / scale;
      const halfVisH = viewHeight / 2 / scale;

      const x =
        halfVisW >= dims.w / 2
          ? dims.w / 2
          : Math.max(halfVisW, Math.min(dims.w - halfVisW, cx));
      const y =
        halfVisH >= dims.h / 2
          ? dims.h / 2
          : Math.max(halfVisH, Math.min(dims.h - halfVisH, cy));
      return { x, y };
    },
    [viewHeight],
  );

  // Load high-resolution photo into offscreen source canvas (up to 1600px wide for crisp 6x-8x zoom)
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const offCtx = off.getContext('2d', { willReadFrequently: true });
      if (!offCtx) return;
      offCtx.drawImage(img, 0, 0, w, h);

      sourceCanvasRef.current = off;
      setImgSize({ w, h });
      setZoom(1);
      setCenter({ x: w / 2, y: h / 2 });
      setHoverSample(null);
    };
    img.src = photoUrl;

    return () => {
      cancelled = true;
    };
  }, [photoUrl]);

  // Draw zoomed & panned view onto the visible Retina-sharp canvas
  useEffect(() => {
    const viewCanvas = viewCanvasRef.current;
    const srcCanvas = sourceCanvasRef.current;
    if (!viewCanvas || !srcCanvas || !imgSize) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewCanvas.width = Math.round(viewWidth * dpr);
    viewCanvas.height = Math.round(viewHeight * dpr);

    const ctx = viewCanvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#1E1A1D';
    ctx.fillRect(0, 0, viewWidth, viewHeight);

    const baseScale = Math.min(viewWidth / imgSize.w, viewHeight / imgSize.h);
    const scale = baseScale * zoom;
    const clamped = clampCenter(center.x, center.y, zoom, imgSize);

    const drawX = viewWidth / 2 - clamped.x * scale;
    const drawY = viewHeight / 2 - clamped.y * scale;
    const drawW = imgSize.w * scale;
    const drawH = imgSize.h * scale;

    ctx.imageSmoothingEnabled = zoom < 5;
    ctx.drawImage(srcCanvas, drawX, drawY, drawW, drawH);
    ctx.restore();
  }, [imgSize, zoom, center, viewHeight, clampCenter]);

  // Helper: map client pointer position to exact source pixel + sampled hex
  const computeSampleAtClient = useCallback(
    (clientX: number, clientY: number): HoverSample | null => {
      const viewCanvas = viewCanvasRef.current;
      const srcCanvas = sourceCanvasRef.current;
      if (!viewCanvas || !srcCanvas || !imgSize) return null;

      const rect = viewCanvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      const mx = ((clientX - rect.left) / rect.width) * viewWidth;
      const my = ((clientY - rect.top) / rect.height) * viewHeight;

      const baseScale = Math.min(viewWidth / imgSize.w, viewHeight / imgSize.h);
      const scale = baseScale * zoom;
      const clamped = clampCenter(center.x, center.y, zoom, imgSize);

      const srcX = clamped.x + (mx - viewWidth / 2) / scale;
      const srcY = clamped.y + (my - viewHeight / 2) / scale;

      if (srcX < 0 || srcY < 0 || srcX >= imgSize.w || srcY >= imgSize.h) {
        return null;
      }

      const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
      if (!srcCtx) return null;

      const px = Math.floor(srcX);
      const py = Math.floor(srcY);
      const radius = sampleMode === 'pinpoint' ? 0 : 2;
      const sx = Math.max(0, px - radius);
      const sy = Math.max(0, py - radius);
      const sw = Math.min(radius * 2 + 1, imgSize.w - sx);
      const sh = Math.min(radius * 2 + 1, imgSize.h - sy);

      const data = srcCtx.getImageData(sx, sy, sw, sh).data;
      let r = 0;
      let g = 0;
      let b = 0;
      const count = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
      }

      return {
        mx,
        my,
        srcX,
        srcY,
        hex: rgbToHex(r / count, g / count, b / count),
      };
    },
    [imgSize, viewHeight, zoom, center, clampCenter, sampleMode],
  );

  // Draw magnified circular loupe whenever hoverSample updates
  useEffect(() => {
    const loupe = loupeCanvasRef.current;
    const srcCanvas = sourceCanvasRef.current;
    if (!loupe || !srcCanvas || !imgSize || !hoverSample) return;

    const size = 96;
    loupe.width = size;
    loupe.height = size;
    const ctx = loupe.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#1E1A1D';
    ctx.fillRect(0, 0, size, size);

    // Show a crisp tight pixel neighborhood around the exact crosshair point
    const patchRadius = sampleMode === 'pinpoint' ? 8 : 14;
    const patchSpan = patchRadius * 2 + 1;
    const sx = hoverSample.srcX - patchRadius;
    const sy = hoverSample.srcY - patchRadius;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(srcCanvas, sx, sy, patchSpan, patchSpan, 0, 0, size, size);

    // Subtle center reticle box showing the exact sampled pixel / 5x5 region
    const boxSize = sampleMode === 'pinpoint' ? 8 : 16;
    const half = size / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(half - boxSize / 2, half - boxSize / 2, boxSize, boxSize);
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(half - boxSize / 2 - 1, half - boxSize / 2 - 1, boxSize + 2, boxSize + 2);
  }, [hoverSample, imgSize, sampleMode]);

  const applyZoom = useCallback(
    (nextZoom: number, focusSrc?: { x: number; y: number }) => {
      if (!imgSize) return;
      const clampedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoom * 100) / 100));
      const targetCenter = focusSrc ?? center;
      setZoom(clampedZoom);
      setCenter(clampCenter(targetCenter.x, targetCenter.y, clampedZoom, imgSize));
    },
    [imgSize, center, clampCenter],
  );

  // Attach non-passive wheel listener so scrolling over the photo zooms cleanly without scrolling the page
  useEffect(() => {
    const viewCanvas = viewCanvasRef.current;
    if (!viewCanvas || !imgSize) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.25 : 0.8;
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * factor));
      const sample = computeSampleAtClient(e.clientX, e.clientY);

      if (sample && nextZoom > 1) {
        const ratio = zoom / nextZoom;
        const nextCx = sample.srcX + (center.x - sample.srcX) * ratio;
        const nextCy = sample.srcY + (center.y - sample.srcY) * ratio;
        setZoom(nextZoom);
        setCenter(clampCenter(nextCx, nextCy, nextZoom, imgSize));
      } else {
        applyZoom(nextZoom);
      }
    };

    viewCanvas.addEventListener('wheel', onWheel, { passive: false });
    return () => viewCanvas.removeEventListener('wheel', onWheel);
  }, [imgSize, zoom, center, computeSampleAtClient, clampCenter, applyZoom]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || !imgSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCenterX: center.x,
      startCenterY: center.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (drag.active && imgSize && zoom > 1) {
      const dx = e.clientX - drag.startClientX;
      const dy = e.clientY - drag.startClientY;
      if (Math.hypot(dx, dy) > 4) {
        drag.moved = true;
        setIsDragging(true);
        const viewCanvas = viewCanvasRef.current;
        if (viewCanvas) {
          const rect = viewCanvas.getBoundingClientRect();
          const cssScaleX = viewWidth / rect.width;
          const cssScaleY = viewHeight / rect.height;
          const baseScale = Math.min(viewWidth / imgSize.w, viewHeight / imgSize.h);
          const scale = baseScale * zoom;
          const nextCx = drag.startCenterX - (dx * cssScaleX) / scale;
          const nextCy = drag.startCenterY - (dy * cssScaleY) / scale;
          setCenter(clampCenter(nextCx, nextCy, zoom, imgSize));
        }
        setHoverSample(null);
        return;
      }
    }

    const sample = computeSampleAtClient(e.clientX, e.clientY);
    setHoverSample(sample);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const wasDrag = drag.moved;
    drag.active = false;
    drag.moved = false;
    setIsDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    // Only sample on clean click (not after panning)
    if (!wasDrag) {
      const sample = computeSampleAtClient(e.clientX, e.clientY);
      if (sample) {
        onSampleHex(sample.hex);
      }
    }
  };

  // Keep floating loupe inside canvas bounds and offset away from cursor
  const loupeLeftPct = hoverSample
    ? Math.max(14, Math.min(86, ((hoverSample.mx + (hoverSample.mx > viewWidth * 0.65 ? -72 : 72)) / viewWidth) * 100))
    : 50;
  const loupeTopPct = hoverSample
    ? Math.max(16, Math.min(82, ((hoverSample.my + (hoverSample.my < viewHeight * 0.35 ? 72 : -72)) / viewHeight) * 100))
    : 50;

  return (
    <div className="space-y-2.5">
      {/* Compact Precision Zoom & Sample Mode Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F6EFE6] border border-foreground/10 px-2.5 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={zoom <= MIN_ZOOM}
            onClick={() => applyZoom(zoom / 1.5)}
            aria-label="Zoom out photo"
            title="Zoom out"
            className="p-1.5 rounded-lg bg-white border border-foreground/12 text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] disabled:opacity-35 transition-colors"
          >
            <ZoomOut aria-hidden="true" className="w-3.5 h-3.5" />
          </button>

          <div className="inline-flex items-center gap-0.5 bg-white border border-foreground/12 rounded-lg p-0.5">
            {ZOOM_PRESETS.map((preset) => {
              const active = Math.abs(zoom - preset) < 0.15;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => applyZoom(preset)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#2E1A1F] text-[#FFFBF5]'
                      : 'text-foreground/70 hover:text-foreground'
                  }`}
                >
                  {preset}×
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={zoom >= MAX_ZOOM}
            onClick={() => applyZoom(zoom * 1.5)}
            aria-label="Zoom in photo"
            title="Zoom in"
            className="p-1.5 rounded-lg bg-white border border-foreground/12 text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] disabled:opacity-35 transition-colors"
          >
            <ZoomIn aria-hidden="true" className="w-3.5 h-3.5" />
          </button>

          {zoom > 1 && (
            <button
              type="button"
              onClick={() => {
                if (!imgSize) return;
                setZoom(1);
                setCenter({ x: imgSize.w / 2, y: imgSize.h / 2 });
              }}
              aria-label="Reset photo zoom"
              title="Reset zoom"
              className="p-1.5 rounded-lg text-foreground/65 hover:text-[#8B1538] transition-colors"
            >
              <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Smooth 5px average vs Pinpoint 1px toggle for subtle iris/limbal ring picks */}
        <div
          role="group"
          aria-label="Eyedropper precision"
          className="inline-flex items-center gap-0.5 bg-white border border-foreground/12 rounded-lg p-0.5 text-[10px]"
        >
          <button
            type="button"
            aria-pressed={sampleMode === 'smooth'}
            onClick={() => setSampleMode('smooth')}
            title="Average a 5×5 pixel patch (best for skin and hair)"
            className={`px-2 py-1 rounded-md font-semibold transition-colors ${
              sampleMode === 'smooth'
                ? 'bg-[#8B1538] text-white'
                : 'text-foreground/70 hover:text-foreground'
            }`}
          >
            Smooth
          </button>
          <button
            type="button"
            aria-pressed={sampleMode === 'pinpoint'}
            onClick={() => setSampleMode('pinpoint')}
            title="Exact single pixel (best for iris flecks & limbal ring)"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold transition-colors ${
              sampleMode === 'pinpoint'
                ? 'bg-[#8B1538] text-white'
                : 'text-foreground/70 hover:text-foreground'
            }`}
          >
            <Crosshair aria-hidden="true" className="w-2.5 h-2.5" />
            Pinpoint
          </button>
        </div>
      </div>

      {/* Interactive High-Res Zoom/Pan Canvas + Floating Magnifier Loupe */}
      <div className="relative rounded-xl overflow-hidden border-2 border-[#8B1538]/35 bg-[#1E1A1D] select-none">
        <canvas
          ref={viewCanvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            dragRef.current.active = false;
            dragRef.current.moved = false;
            setIsDragging(false);
            setHoverSample(null);
          }}
          style={{
            aspectRatio: `${viewWidth} / ${viewHeight}`,
            touchAction: zoom > 1 ? 'none' : 'manipulation',
          }}
          className={`w-full h-auto block ${isDragging ? 'cursor-grabbing' : 'cursor-crosshair'}`}
        />

        {/* Active Sampling Pill in top-left corner */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2E1A1F]/85 text-[#FFFBF5] text-[10px] font-semibold backdrop-blur-xs">
          {hoverSample && (
            <span
              className="w-3 h-3 rounded-full border border-white/70 shrink-0"
              style={{ backgroundColor: hoverSample.hex }}
            />
          )}
          <span>Sampling: {activeFeature}</span>
          {hoverSample && (
            <span className="font-mono text-[#FFB84D] ml-0.5">{hoverSample.hex}</span>
          )}
        </div>

        {/* Zoom Badge in top-right corner when zoomed */}
        {zoom > 1 && (
          <div className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#2E1A1F]/80 text-[#FFB84D] text-[10px] font-semibold backdrop-blur-xs">
            <Move aria-hidden="true" className="w-2.5 h-2.5" />
            {zoom.toFixed(zoom % 1 === 0 ? 0 : 1)}× · Drag to pan
          </div>
        )}

        {/* Live Floating Circular Magnifier Loupe */}
        {hoverSample && !isDragging && (
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10"
            style={{ left: `${loupeLeftPct}%`, top: `${loupeTopPct}%` }}
          >
            <div
              className="w-24 h-24 rounded-full overflow-hidden border-[3px] border-white"
              style={{ boxShadow: `0 0 0 3px ${hoverSample.hex}, 0 8px 24px rgba(0,0,0,0.45)` }}
            >
              <canvas ref={loupeCanvasRef} className="w-full h-full block" />
            </div>
            <span className="mt-1.5 px-2 py-0.5 rounded-full bg-[#2E1A1F]/90 text-[#FFFBF5] text-[10px] font-mono shadow">
              {hoverSample.hex}
            </span>
          </div>
        )}
      </div>

      {/* Concise Interaction Hint */}
      <p className="text-[11px] text-foreground/60">
        Click <strong>2×–6×</strong> or scroll to zoom into eyes &amp; lips · Drag when zoomed to
        pan · Click to capture <strong>{activeFeature}</strong>.
      </p>
    </div>
  );
}
