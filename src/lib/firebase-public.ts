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

export async function fetchCollectionOrdered<T = DocumentData>(
  collectionName: string,
  options: { silent?: boolean } = {}
): Promise<Array<T & { id: string }>> {
  return tracked(options.silent, async () => {
    const q = query(collection(dbLite, collectionName), orderBy('order', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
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
