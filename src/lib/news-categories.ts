/**
 * The four groups the News page is split into, in the order they appear.
 * The CMS offers exactly these as the News "Category"; older entries that still carry a free-text
 * category (Outreach, Workshop, Conference, ...) are sorted into one of them by newsCategoryOf().
 */
export const NEWS_CATEGORIES = [
  { id: 'publication', title: 'Publication', blurb: 'Papers accepted or published by the lab.' },
  { id: 'events', title: 'Events', blurb: 'Workshops, conferences, outreach visits and other lab events.' },
  { id: 'awards', title: 'Awards', blurb: 'Honours and recognitions for faculty and students.' },
  { id: 'talks', title: 'Talks', blurb: 'Invited talks, lectures and seminars.' },
] as const;

export type NewsCategoryId = (typeof NEWS_CATEGORIES)[number]['id'];

/** How many items of a group are visible before the "show more" dropdown. */
export const NEWS_VISIBLE_PER_GROUP = 2;

/** Inside a dropdown, how many more items each click on "Show more" adds (long lists are never drawn all at once). */
export const NEWS_PAGE_SIZE = 10;

/**
 * News is a headline and a line or two, so the CMS holds the texts to these lengths (characters).
 * The Firestore rules (firestore.rules, isValidNews) allow a little more, as a safety net.
 */
export const NEWS_TITLE_MAX = 140;
export const NEWS_SUMMARY_MAX = 200;

export function newsCategoryOf(raw?: string | null): (typeof NEWS_CATEGORIES)[number] {
  const text = String(raw ?? '').trim().toLowerCase();
  const exact = NEWS_CATEGORIES.find((c) => c.id === text || c.title.toLowerCase() === text);
  if (exact) return exact;
  let id: NewsCategoryId = 'events'; // conferences, workshops, outreach and anything unrecognised
  if (/award|honou?r|prize|fellowship|scholarship|recogni|medal/.test(text)) id = 'awards';
  else if (/talk|lecture|seminar|keynote|colloquium|invited|panel/.test(text)) id = 'talks';
  else if (/publication|paper|journal|preprint|arxiv|accepted/.test(text)) id = 'publication';
  return NEWS_CATEGORIES.find((c) => c.id === id)!;
}

export function newsCategoryTitle(raw?: string | null): string {
  return newsCategoryOf(raw).title;
}
