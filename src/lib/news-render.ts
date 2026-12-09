/**
 * The HTML of the News page. Written once here and used both by the page itself (the placeholder entries) and by the
 * script that fills the page from the CMS, so the two can never drift apart. Every text is escaped.
 *
 * The page is meant to stay calm: each entry is a headline and a line or two, with a small photo that enlarges on
 * click (see lib/lightbox.ts). Each group shows its latest entries and keeps the rest behind a quiet "Show more".
 */
import { escHtml, isFilled, softTrim } from './cms-sync';
import { imageSrcset, resizedImageUrl } from './image-url';
import {
  NEWS_CATEGORIES,
  NEWS_PAGE_SIZE,
  NEWS_SUMMARY_MAX,
  NEWS_VISIBLE_PER_GROUP,
  newsCategoryOf,
} from './news-categories';

export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

export interface NewsItem {
  id: string;
  title?: string;
  date?: string;
  category?: string;
  summary?: string;
  /** Older entries may still carry a long text here; only the start of it is shown. */
  details?: string;
  photo?: string;
}

export interface NewsGroup {
  cat: NewsCategory;
  items: NewsItem[];
}

const THUMB_WIDTHS = [200, 400];
const FULL_WIDTH = 1600;

/** The one or two lines shown under the headline. Longer (older) texts are shortened here, not in the database. */
export function newsBlurb(item: NewsItem): string {
  const source = isFilled(item.summary) ? item.summary : item.details;
  const text = String(source ?? '').replace(/\s+/g, ' ').trim();
  return text.length > NEWS_SUMMARY_MAX ? softTrim(text, NEWS_SUMMARY_MAX) : text;
}

/** Splits the news into the four groups, keeping the CMS order inside each group; empty groups are left out. */
export function groupNews(items: NewsItem[]): NewsGroup[] {
  return NEWS_CATEGORIES.map((cat) => ({
    cat,
    items: items.filter((item) => newsCategoryOf(item.category).id === cat.id),
  })).filter((group) => group.items.length > 0);
}

export function newsItemHtml(item: NewsItem, groupTitle: string): string {
  const raw = String(item.category ?? '').trim();
  // An older, more specific label (Workshop, Conference, ...) is kept as a small tag; the four group names are not repeated.
  const tag = raw && raw.toLowerCase() !== groupTitle.toLowerCase() ? raw : '';
  const title = String(item.title ?? '');
  const blurb = newsBlurb(item);
  const photo = isFilled(item.photo) ? String(item.photo).trim() : '';
  const srcset = photo ? imageSrcset(photo, THUMB_WIDTHS) : '';
  return `
    <article class="news-item" id="${escHtml(item.id)}">
      <div class="news-item__date">
        ${tag ? `<span class="news-item__cat">${escHtml(tag)}</span>` : ''}
        <span>${escHtml(item.date)}</span>
      </div>
      <div class="news-item__main">
        <h3 class="news-item__title">${escHtml(title)}</h3>
        ${blurb ? `<p class="news-item__body">${escHtml(blurb)}</p>` : ''}
      </div>
      ${
        photo
          ? `<a class="news-item__thumb" href="${escHtml(resizedImageUrl(photo, FULL_WIDTH))}" data-lightbox data-caption="${escHtml(title)}" title="View photo">
        <img src="${escHtml(resizedImageUrl(photo, THUMB_WIDTHS[0]))}" ${srcset ? `srcset="${escHtml(srcset)}" sizes="100px"` : ''} alt="${escHtml(title)}" loading="lazy" decoding="async" />
      </a>`
          : ''
      }
    </article>`;
}

/** "Show more" under a dropdown; nothing once every entry is on the page. */
export function newsNextButtonHtml(catId: string, remaining: number): string {
  if (remaining <= 0) return '';
  return `<button type="button" class="news-more__btn" data-news-next="${escHtml(catId)}">Show more <span class="news-more__left">(${remaining} left)</span></button>`;
}

/** The entries that sit behind a group's dropdown (everything after the visible ones). */
export function newsRest(group: NewsGroup): NewsItem[] {
  return group.items.slice(NEWS_VISIBLE_PER_GROUP);
}

/** The next batch of a dropdown, given how many of its entries are already on the page. */
export function newsChunk(group: NewsGroup, rendered: number): { html: string; remaining: number } {
  const rest = newsRest(group);
  const next = rest.slice(rendered, rendered + NEWS_PAGE_SIZE);
  return {
    html: next.map((item) => newsItemHtml(item, group.cat.title)).join(''),
    remaining: Math.max(0, rest.length - rendered - next.length),
  };
}

export function newsGroupHtml(group: NewsGroup): string {
  const { cat, items } = group;
  const shown = items.slice(0, NEWS_VISIBLE_PER_GROUP);
  const rest = newsRest(group);
  const first = newsChunk(group, 0);
  const id = escHtml(cat.id);
  return `
    <section class="news-group" data-news-group="${id}">
      <div class="news-group__head">
        <h2 class="news-group__title">${escHtml(cat.title)}</h2>
        <span class="news-group__count">${items.length} ${items.length === 1 ? 'item' : 'items'}</span>
        <p class="news-group__blurb">${escHtml(cat.blurb)}</p>
      </div>
      <div class="news-timeline">${shown.map((item) => newsItemHtml(item, cat.title)).join('')}</div>
      ${
        rest.length
          ? `<div class="news-more">
        <button type="button" class="news-more__btn news-more__toggle" data-news-toggle="${id}" aria-expanded="false" aria-controls="news-more-${id}" data-total="${rest.length}">
          <span class="news-more__label">Show ${rest.length} more</span>
          <span class="news-more__chevron" aria-hidden="true">▾</span>
        </button>
        <div class="news-more__panel" id="news-more-${id}">
          <div class="news-timeline">${first.html}</div>
          <div class="news-more__foot">
            <span class="news-more__next">${newsNextButtonHtml(cat.id, first.remaining)}</span>
            <button type="button" class="news-more__btn" data-news-collapse="${id}">Show fewer</button>
          </div>
        </div>
      </div>`
          : ''
      }
    </section>`;
}

export function newsGroupsHtml(groups: NewsGroup[]): string {
  return groups.map(newsGroupHtml).join('');
}
