/**
 * Photos are stored as Cloudinary links. For previews the page asks Cloudinary for a smaller copy of the same picture
 * by adding a width to the link (the original stays untouched, and a small copy is a few dozen kilobytes instead of
 * several hundred). Links that are not Cloudinary links are returned as they are.
 */

const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/?#]+\/image\/upload\/)(.+)$/i;

// The settings this site already puts in front of the picture name, and the ones added below, are replaced, never stacked.
const OWN_SETTINGS = /^f_auto,q_auto(?:,w_\d+,c_limit)?\//;

export function isCloudinaryImage(url: unknown): boolean {
  return CLOUDINARY_UPLOAD.test(String(url ?? '').trim());
}

/** The same picture, at most `width` pixels wide (never enlarged). */
export function resizedImageUrl(url: string, width: number): string {
  const link = String(url ?? '').trim();
  const match = CLOUDINARY_UPLOAD.exec(link);
  if (!match) return link;
  const rest = match[2].replace(OWN_SETTINGS, '');
  return `${match[1]}f_auto,q_auto,w_${Math.max(1, Math.round(width))},c_limit/${rest}`;
}

/** A srcset value (one entry per width) so the browser picks the size that fits the screen; empty for other links. */
export function imageSrcset(url: string, widths: number[]): string {
  if (!isCloudinaryImage(url)) return '';
  return widths.map((w) => `${resizedImageUrl(url, w)} ${w}w`).join(', ');
}
