/**
 * Browser-side image optimisation used by the CMS upload button.
 *
 * Why: phone / camera photos are often 3-8 MB. Resizing and re-encoding them
 * before upload keeps the Cloudinary library small and the public pages fast.
 * Re-encoding through a canvas also drops EXIF metadata (including GPS).
 */

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Largest original file we will even try to decode. */
export const MAX_INPUT_BYTES = 25 * 1024 * 1024;

/** Hard ceiling for the optimised file. */
export const MAX_OUTPUT_BYTES = 3 * 1024 * 1024;

export interface CompressOptions {
  /** Longest edge in pixels after resizing (never upscales). */
  maxDimension?: number;
  /** Starting encoder quality, 0-1. */
  quality?: number;
}

export interface CompressedImage {
  blob: Blob;
  contentType: 'image/webp' | 'image/jpeg';
  extension: 'webp' | 'jpg';
  width: number;
  height: number;
  originalBytes: number;
}

export function isAcceptedImageType(type: string): boolean {
  return (ACCEPTED_IMAGE_TYPES as readonly string[]).includes(type);
}

/** "My Photo (1).JPG" -> "my-photo-1" (max 40 chars, never empty). */
export function slugifyFileName(name: string): string {
  const base = name.replace(/\.[^.]+$/, '');
  const slug = base
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
  return slug || 'image';
}

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function decodeImage(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // fall through to <img> decoding
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('This file could not be read as an image.');
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality));
}

function drawScaled(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  scale: number,
  whiteBackground: boolean
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(srcW * scale));
  canvas.height = Math.max(1, Math.round(srcH * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available in this browser.');
  if (whiteBackground) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function compressImage(file: File, options: CompressOptions = {}): Promise<CompressedImage> {
  if (!isAcceptedImageType(file.type)) {
    throw new Error('Please choose a JPG, PNG or WebP image.');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('That file is larger than 25 MB. Please choose a smaller image.');
  }

  const maxDimension = options.maxDimension ?? 1600;
  let quality = options.quality ?? 0.82;

  const decoded = await decodeImage(file);
  try {
    const longest = Math.max(decoded.width, decoded.height);
    let scale = longest > maxDimension ? maxDimension / longest : 1;

    // Up to 4 attempts: if the result is still too big, lower quality, then size.
    for (let attempt = 0; attempt < 4; attempt++) {
      let canvas = drawScaled(decoded.source, decoded.width, decoded.height, scale, false);
      let blob = await canvasToBlob(canvas, 'image/webp', quality);
      let contentType: 'image/webp' | 'image/jpeg' = 'image/webp';

      // Some browsers silently return PNG when WebP encoding is unsupported.
      if (!blob || blob.type !== 'image/webp') {
        canvas = drawScaled(decoded.source, decoded.width, decoded.height, scale, true);
        blob = await canvasToBlob(canvas, 'image/jpeg', quality);
        contentType = 'image/jpeg';
      }
      if (!blob) throw new Error('The image could not be encoded.');

      if (blob.size <= MAX_OUTPUT_BYTES) {
        return {
          blob,
          contentType,
          extension: contentType === 'image/webp' ? 'webp' : 'jpg',
          width: canvas.width,
          height: canvas.height,
          originalBytes: file.size,
        };
      }
      quality = Math.max(0.5, quality - 0.12);
      scale *= 0.8;
    }
    throw new Error('The image is still too large after optimising. Please use a smaller image.');
  } finally {
    decoded.release();
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
