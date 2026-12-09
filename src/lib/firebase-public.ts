import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  orderBy,
  type DocumentData,
} from 'firebase/firestore/lite';
import firebaseConfig from '../../firebase-applet-config.json';
import { CACHE_FRESH_MS, readCache, sameItems, writeCache } from './content-cache';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const dbLite = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// The placeholder lists in each page stay hidden (html.cms-pending, see global.scss) until the CMS has answered.
let pending = 0;
let revealTimer: ReturnType<typeof setTimeout> | undefined;

export function revealCmsContent(): void {
  if (typeof document !== 'undefined') document.documentElement.classList.remove('cms-pending');
}

async function tracked<T>(silent: boolean | undefined, job: () => Promise<T>): Promise<T> {
  if (silent) return job();
  pending++;
  try {
    return await job();
  } finally {
    pending--;
    if (pending <= 0 && typeof window !== 'undefined') {
      clearTimeout(revealTimer);
      // A short pause lets a page start its next request before the lists are shown.
      revealTimer = setTimeout(() => {
        if (pending <= 0) revealCmsContent();
      }, 80);
    }
  }
}

// Two parts of a page asking for the same list at the same moment share one read.
const inFlight = new Map<string, Promise<Array<Record<string, any>>>>();

/** Reads a whole list from Firestore (every document is one read of the free daily allowance) and saves a copy. */
function readFromFirestore(collectionName: string): Promise<Array<Record<string, any>>> {
  let job = inFlight.get(collectionName);
  if (!job) {
    job = (async () => {
      const q = query(collection(dbLite, collectionName), orderBy('order', 'asc'));
      const snap = await getDocs(q);
      // Plain data only (the public pages do not use the timestamp), so a saved copy and a fresh read look the same.
      const items = snap.docs.map((d) => {
        const { updatedAt: _stamp, ...data } = d.data() as Record<string, any>;
        return { id: d.id, ...JSON.parse(JSON.stringify(data)) };
      });
      writeCache(collectionName, items);
      return items;
    })().finally(() => {
      inFlight.delete(collectionName);
    });
    inFlight.set(collectionName, job);
  }
  return job;
}

/**
 * A list from the CMS, in display order.
 *
 * - A copy read less than CACHE_FRESH_MS ago is used as it is: no request at all.
 * - With `onUpdate`, an older copy is shown straight away and the list is checked in the background; `onUpdate` is
 *   called with the new list only if something changed. Without `onUpdate`, an older copy is read again first.
 * - If Firestore cannot be reached (offline, or the free daily allowance is used up), the last saved copy is used
 *   rather than leaving the page empty.
 */
export async function fetchCollectionOrdered<T = DocumentData>(
  collectionName: string,
  options: { silent?: boolean; onUpdate?: (items: Array<T & { id: string }>) => void } = {}
): Promise<Array<T & { id: string }>> {
  type Row = T & { id: string };
  return tracked(options.silent, async () => {
    const saved = readCache<Row>(collectionName);
    if (saved && Date.now() - saved.t < CACHE_FRESH_MS) return saved.items;

    const { onUpdate } = options;
    if (saved && onUpdate) {
      readFromFirestore(collectionName)
        .then((fresh) => {
          if (!sameItems(fresh, saved.items)) onUpdate(fresh as Row[]);
        })
        .catch(() => {
          // keep showing the saved copy
        });
      return saved.items;
    }

    try {
      return (await readFromFirestore(collectionName)) as Row[];
    } catch (error) {
      if (saved) return saved.items;
      throw error;
    }
  });
}

export async function fetchSiteAsset<T = DocumentData>(
  assetId: string
): Promise<(T & { id: string }) | null> {
  return tracked(false, async () => {
    const snap = await getDoc(doc(dbLite, 'siteAssets', assetId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as T) };
  });
}
