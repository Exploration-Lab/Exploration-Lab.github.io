/**
 * The HTML of the Gallery page. Written once here and used both by the page itself (the placeholder photos) and by the
 * script that fills the page from the CMS. Every text is escaped.
 *
 * The page is meant to stay calm. "All Photos" is an overview: each section shows only its first few photos (the
 * rest are drawn but hidden by the stylesheet, see gallery.astro) with a link to open the whole section. Picking a
 * section shows its photos, a batch at a time with "Show more". A click on a photo opens it large
 * (see lib/lightbox.ts); the tiles show a small copy of the photo that loads lazily (see lib/image-url.ts).
 */
import { escHtml } from './cms-sync';
import { imageSrcset, resizedImageUrl } from './image-url';
import { GALLERY_SECTION_META, GALLERY_SECTION_ORDER } from '../data/gallery-sections';

export interface GalleryItem {
  id?: string;
  caption?: string;
  alt?: string;
  section?: string;
  path?: string;
}

export interface GallerySection {
  id: string;
  title: string;
  description: string;
  images: GalleryItem[];
}

/** Photos per section in the "All Photos" overview. Keep in step with the :nth-child(n + 7) rule in gallery.astro. */
export const GALLERY_OVERVIEW_SIZE = 6;

/** Photos a section draws at first, and how many more each click on "Show more" adds. */
export const GALLERY_PAGE_SIZE = 12;

const THUMB_WIDTHS = [480, 960];
const FULL_WIDTH = 1600;
// The grid has two columns up to 959px and three above (see gallery.astro).
const TILE_SIZES = '(min-width: 960px) 360px, 46vw';

/** Groups the photos into the sections shown on the page, in the page's order; empty sections are left out. */
export function gallerySectionsOf(items: GalleryItem[]): GallerySection[] {
  return GALLERY_SECTION_ORDER.map((id) => ({
    id,
    ...GALLERY_SECTION_META[id],
    images: items.filter((item) => item.section === id),
  })).filter((section) => section.images.length > 0);
}

export function galleryTileHtml(item: GalleryItem): string {
  const path = String(item.path ?? '').trim();
  const caption = String(item.caption ?? '');
  const srcset = imageSrcset(path, THUMB_WIDTHS);
  return `
    <figure class="gallery-tile">
      <a class="gallery-tile__link" href="${escHtml(resizedImageUrl(path, FULL_WIDTH))}" data-lightbox data-caption="${escHtml(caption)}" title="View larger">
        <img class="gallery-tile__img" src="${escHtml(resizedImageUrl(path, THUMB_WIDTHS[0]))}" ${srcset ? `srcset="${escHtml(srcset)}" sizes="${TILE_SIZES}"` : ''} alt="${escHtml(item.alt || caption)}" loading="lazy" decoding="async" />
      </a>
      <figcaption class="gallery-tile__cap">${escHtml(caption)}</figcaption>
    </figure>`;
}

/** "Show more" under a section (shown when that section is open on its own); nothing once every photo is on the page. */
export function galleryMoreHtml(sectionId: string, remaining: number): string {
  if (remaining <= 0) return '';
  return `<button type="button" class="gallery-btn" data-gallery-more="${escHtml(sectionId)}">Show more <span class="gallery-btn__left">(${remaining} left)</span></button>`;
}

/** The next batch of a section, given how many of its photos are already on the page. */
export function galleryChunk(section: GallerySection, rendered: number): { html: string; remaining: number } {
  const next = section.images.slice(rendered, rendered + GALLERY_PAGE_SIZE);
  return {
    html: next.map(galleryTileHtml).join(''),
    remaining: Math.max(0, section.images.length - rendered - next.length),
  };
}

/** One section, drawn with its first `shown` photos (at least one batch). */
export function gallerySectionHtml(section: GallerySection, shown: number = GALLERY_PAGE_SIZE): string {
  const first = section.images.slice(0, Math.max(shown, GALLERY_PAGE_SIZE));
  const total = section.images.length;
  return `
    <section class="gallery-group" data-gallery-section="${escHtml(section.id)}">
      <div class="gallery-group__head">
        <h2>${escHtml(section.title)}</h2>
        <p>${escHtml(section.description)}</p>
      </div>
      <div class="gallery-grid">${first.map(galleryTileHtml).join('')}</div>
      <div class="gallery-foot">
        ${
          total > GALLERY_OVERVIEW_SIZE
            ? `<button type="button" class="gallery-btn gallery-btn--overview" data-gallery-open="${escHtml(section.id)}">View all ${total} photos <span aria-hidden="true">→</span></button>`
            : ''
        }
        <span class="gallery-foot__more">${galleryMoreHtml(section.id, total - first.length)}</span>
      </div>
    </section>`;
}

export function gallerySectionsHtml(sections: GallerySection[]): string {
  return sections.map((section) => gallerySectionHtml(section)).join('');
}

export function galleryFiltersHtml(sections: GallerySection[], active = 'all'): string {
  const button = (id: string, label: string) =>
    `<button type="button" class="filter-btn${active === id ? ' is-active' : ''}" data-gallery-filter="${escHtml(id)}">${escHtml(label)}</button>`;
  return button('all', 'All Photos') + sections.map((s) => button(s.id, `${s.title} (${s.images.length})`)).join('');
}
