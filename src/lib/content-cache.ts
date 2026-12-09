/**
 * A saved copy of each CMS list in the visitor's browser, so that moving between pages (or coming back a little later)
 * does not read the whole collection from Firestore again. Firestore's free plan allows about 50,000 reads a day and
 * every document of a list counts as one read, so lists that grow (News, Gallery) would otherwise use the allowance up.
 *
 * Used by lib/firebase-public.ts. The CMS clears the copy after every save (lib/firebase.ts), so the person editing
 * sees their changes straight away; other visitors see them within CACHE_FRESH_MS.
 */

const PREFIX = 'elcms:v1:';

/** Within this time a saved copy is used as it is, without asking Firestore at all. */
export const CACHE_FRESH_MS = 5 * 60 * 1000;

/** A copy older than this is ignored and the list is read again. */
export const CACHE_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

/** Lists larger than this (in characters) are not saved; browsers allow about 5 MB per site. */
const MAX_CHARS = 1_200_000;

export interface CacheEntry<T> {
  /** When the list was read from Firestore (milliseconds since 1970). */
  t: number;
  items: T[];
}

function store(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null; // storage blocked (private mode, strict settings)
  }
}

export function readCache<T>(name: string, now: number = Date.now()): CacheEntry<T> | null {
  const s = store();
  if (!s) return null;
  try {
    const raw = s.getItem(PREFIX + name);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry<T>;
    if (!entry || typeof entry.t !== 'number' || !Array.isArray(entry.items)) return null;
    // Too old, or stamped by a clock that was ahead of this one: do not trust it.
    if (now - entry.t > CACHE_MAX_AGE_MS || entry.t > now + 60_000) return null;
    return entry;
  } catch {
    return null;
  }
}

export function writeCache<T>(name: string, items: T[], now: number = Date.now()): void {
  const s = store();
  if (!s) return;
  try {
    const raw = JSON.stringify({ t: now, items } satisfies CacheEntry<T>);
    if (raw.length > MAX_CHARS) {
      s.removeItem(PREFIX + name);
      return;
    }
    s.setItem(PREFIX + name, raw);
  } catch {
    // Storage full or blocked: the site just works without a saved copy.
    try {
      s.removeItem(PREFIX + name);
    } catch {
      // nothing more to do
    }
  }
}

/** Forgets the saved copy of one list, or of every list when no name is given. */
export function clearCache(name?: string): void {
  const s = store();
  if (!s) return;
  try {
    if (name) {
      s.removeItem(PREFIX + name);
      return;
    }
    for (let i = s.length - 1; i >= 0; i--) {
      const key = s.key(i);
      if (key && key.startsWith(PREFIX)) s.removeItem(key);
    }
  } catch {
    // nothing to clear
  }
}

/** True when two lists hold exactly the same data. */
export function sameItems(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
