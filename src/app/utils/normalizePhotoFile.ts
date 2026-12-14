const HEIC_MIME_RE = /^image\/(heic|heif)(-sequence)?$/i;
const HEIC_EXT_RE = /\.(heic|heif)$/i;

export function isHeicFile(file: Blob, filename?: string): boolean {
  if (file.type && HEIC_MIME_RE.test(file.type)) return true;
  const name = filename ?? (file instanceof File ? file.name : '');
  return Boolean(name && HEIC_EXT_RE.test(name));
}

export function isSupportedImageUpload(file: File): boolean {
  return file.type.startsWith('image/') || isHeicFile(file, file.name);
}

function toJpegFilename(originalName: string): string {
  const base = originalName.replace(/\.[^.]+$/, '').trim() || 'headshot';
  return `${base}.jpg`;
}

/**
 * Attempts native browser image decoding (works instantaneously in Safari/iOS/macOS,
 * automatically respecting EXIF orientation and converting Display P3 to sRGB on canvas).
 */
async function tryNativeDecodeToJpegBlob(
  blob: Blob,
  maxSide: number,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(null);
          return;
        }
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (out) => resolve(out && out.size > 0 ? out : null),
          'image/jpeg',
          quality,
        );
      } catch {
        resolve(null);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

/**
 * Converts a HEIC/HEIF Blob to a standard sRGB JPEG Blob so it renders reliably
 * across Chrome, Safari, Firefox, Edge, Android, Windows, and Print/PDF exports.
 */
export async function convertHeicBlobToJpegBlob(
  blob: Blob,
  opts?: { maxSide?: number; quality?: number },
): Promise<Blob | null> {
  const maxSide = opts?.maxSide ?? 2400;
  const quality = opts?.quality ?? 0.92;

  // 1. Fast native path (Safari / WebKit on Apple devices)
  const nativeJpeg = await tryNativeDecodeToJpegBlob(blob, maxSide, quality);
  if (nativeJpeg) return nativeJpeg;

  // 2. Cross-browser WASM fallback (Chrome / Firefox / Edge) — lazy-loaded only on demand
  try {
    const { heicTo } = await import('heic-to');
    const converted = await heicTo({
      blob,
      type: 'image/jpeg',
      quality,
    });
    if (!converted || converted.size === 0) return null;
    // Cap oversized outputs gently so uploads stay fast while keeping full zoom sharpness
    const normalized = await tryNativeDecodeToJpegBlob(converted, maxSide, quality);
    return normalized ?? converted;
  } catch {
    return null;
  }
}

/**
 * Normalizes uploaded image files: passes standard JPG/PNG/WebP straight through,
 * and transparently converts iPhone HEIC/HEIF photos into browser-universal JPEG Files.
 */
export async function normalizePhotoFile(
  file: File,
  opts?: { maxSide?: number; quality?: number },
): Promise<File> {
  if (!isHeicFile(file, file.name)) return file;

  const jpegBlob = await convertHeicBlobToJpegBlob(file, opts);
  if (!jpegBlob) {
    throw new Error(
      `Could not convert "${file.name}" from HEIC to JPEG. Please export or screenshot it as JPG/PNG and try again.`,
    );
  }

  return new File([jpegBlob], toJpegFilename(file.name), {
    type: 'image/jpeg',
    lastModified: file.lastModified || Date.now(),
  });
}

/**
 * Converts a list of uploaded files sequentially/in parallel, normalizing any HEIC/HEIF
 * images to JPEG and skipping any unreadable files gracefully if onError is provided.
 */
export async function normalizePhotoFiles(
  files: File[],
  opts?: { maxSide?: number; quality?: number; onError?: (err: Error, file: File) => void },
): Promise<File[]> {
  const out: File[] = [];
  for (const file of files) {
    try {
      out.push(await normalizePhotoFile(file, opts));
    } catch (err) {
      if (opts?.onError) {
        opts.onError(err instanceof Error ? err : new Error(String(err)), file);
      } else {
        throw err;
      }
    }
  }
  return out;
}
