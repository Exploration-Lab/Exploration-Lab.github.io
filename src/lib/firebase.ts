import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  sendEmailVerification,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  query,
  orderBy,
  serverTimestamp,
  type DocumentData,
} from 'firebase/firestore';
import imageHostConfig from '../../image-host-config.json';
import firebaseConfig from '../../firebase-applet-config.json';
import { clearCache } from './content-cache';

export const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const BOOTSTRAP_ADMIN_EMAILS = [
  'exploration.lab.ai@gmail.com',
  'mrinaldevnathiitk@gmail.com',
];

export function isPrimaryBootstrappedAdmin(email?: string | null): boolean {
  const normalized = (email || '').trim().toLowerCase();
  return BOOTSTRAP_ADMIN_EMAILS.includes(normalized);
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionChecked = false;
export async function testConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function emailToAdminId(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/@/g, '_at_')
    .replace(/\./g, '_dot_')
    .replace(/[^a-z0-9_-]+/g, '_');
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) throw new Error('No user signed in.');
  await sendEmailVerification(auth.currentUser);
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export async function checkIsAuthorizedAdmin(user: User | null): Promise<{
  authorized: boolean;
  isPrimaryAdmin: boolean;
  reason?: 'unauthenticated' | 'unverified' | 'not_admin';
}> {
  if (!user) return { authorized: false, isPrimaryAdmin: false, reason: 'unauthenticated' };
  if (!user.emailVerified) return { authorized: false, isPrimaryAdmin: false, reason: 'unverified' };

  const email = (user.email || '').trim().toLowerCase();
  if (isPrimaryBootstrappedAdmin(email)) {
    return { authorized: true, isPrimaryAdmin: true };
  }

  await testConnection();
  try {
    if (email) {
      const emailDoc = await getDoc(doc(db, 'admins', emailToAdminId(email)));
      if (emailDoc.exists()) return { authorized: true, isPrimaryAdmin: false };
    }
    const uidDoc = await getDoc(doc(db, 'admins', user.uid));
    if (uidDoc.exists()) return { authorized: true, isPrimaryAdmin: false };
  } catch {
    // Denied or missing -> treat as unauthorized
  }
  return { authorized: false, isPrimaryAdmin: false, reason: 'not_admin' };
}

export async function fetchAdminsList(): Promise<
  Array<{ id: string; email: string; role: string; addedBy?: string }>
> {
  await testConnection();
  try {
    const snap = await getDocs(collection(db, 'admins'));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as { email: string; role: string; addedBy?: string }),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function addAdminByEmail(email: string, addedBy: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const id = emailToAdminId(normalized);
  if (!id || id.length > 128 || normalized.length > 100) {
    throw new Error('Invalid or oversized email address.');
  }
  const path = `admins/${id}`;
  try {
    await setDoc(doc(db, 'admins', id), {
      email: normalized,
      role: 'admin',
      addedBy: addedBy.trim().toLowerCase().slice(0, 200),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminDoc(adminId: string): Promise<void> {
  const path = `admins/${adminId}`;
  try {
    await deleteDoc(doc(db, 'admins', adminId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export { onAuthStateChanged };

export async function fetchCollectionOrdered<T = DocumentData>(
  collectionName: string
): Promise<Array<T & { id: string }>> {
  await testConnection();
  try {
    const q = query(collection(db, collectionName), orderBy('order', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function fetchSiteAsset<T = DocumentData>(
  assetId: string
): Promise<(T & { id: string }) | null> {
  await testConnection();
  const path = `siteAssets/${assetId}`;
  try {
    const snap = await getDoc(doc(db, 'siteAssets', assetId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as T) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertCmsDoc(
  collectionName: string,
  docId: string,
  payload: Record<string, any>
): Promise<void> {
  const path = `${collectionName}/${docId}`;
  try {
    await setDoc(doc(db, collectionName, docId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  } finally {
    // The public pages keep a short-lived copy of each list in this browser; drop it so edits show at once.
    clearCache(collectionName);
  }
}

export async function deleteCmsDoc(collectionName: string, docId: string): Promise<void> {
  const path = `${collectionName}/${docId}`;
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  } finally {
    clearCache(collectionName);
  }
}

/**
 * Saves new display numbers for the given documents. Only "order" (and the update time) is written, so the
 * rest of each document is left exactly as it is, and the caller passes only the documents that moved.
 */
export async function saveOrderBatch(
  collectionName: string,
  changes: Array<{ id: string; order: number }>
): Promise<void> {
  try {
    const CHUNK = 400;
    for (let i = 0; i < changes.length; i += CHUNK) {
      const batch = writeBatch(db);
      changes.slice(i, i + CHUNK).forEach(({ id, order }) => {
        batch.update(doc(db, collectionName, id), { order, updatedAt: serverTimestamp() });
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, collectionName);
  } finally {
    clearCache(collectionName);
  }
}

export async function batchUpsertCmsDocs(
  collectionName: string,
  items: Array<{ id: string; payload: Record<string, any> }>,
  replaceAll = false
): Promise<void> {
  try {
    const ops: Array<
      | { kind: 'set'; id: string; payload: Record<string, any> }
      | { kind: 'delete'; id: string }
    > = items.map(({ id, payload }) => ({ kind: 'set', id, payload }));

    if (replaceAll) {
      const incomingIds = new Set(items.map((it) => it.id));
      const existingSnap = await getDocs(collection(db, collectionName));
      existingSnap.docs.forEach((snapDoc) => {
        if (!incomingIds.has(snapDoc.id)) {
          ops.push({ kind: 'delete', id: snapDoc.id });
        }
      });
    }

    const CHUNK = 400;
    for (let i = 0; i < ops.length; i += CHUNK) {
      const slice = ops.slice(i, i + CHUNK);
      const batch = writeBatch(db);
      slice.forEach((op) => {
        const ref = doc(db, collectionName, op.id);
        if (op.kind === 'set') {
          batch.set(ref, {
            ...op.payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.delete(ref);
        }
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, collectionName);
  } finally {
    clearCache(collectionName);
  }
}

export function makeSafeId(seed: string, fallbackPrefix = 'item'): string {
  const cleaned = seed
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (cleaned && /^[a-zA-Z0-9_-]+$/.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

// ---------------------------------------------------------------------------
// Image uploads (CMS) - Cloudinary free plan, unsigned browser upload.
// Settings live in image-host-config.json (cloud name + unsigned upload preset).
// ---------------------------------------------------------------------------

export const CMS_IMAGE_FOLDERS = [
  'research',
  'publications',
  'people',
  'collaborators',
  'news',
  'gallery',
  'slides',
  'framework',
] as const;

export type CmsImageFolder = (typeof CMS_IMAGE_FOLDERS)[number];

/** Turns an upload failure into a message an admin can act on. */
export function describeUploadError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  return raw || 'Upload failed.';
}

/**
 * Uploads an already-optimised image to Cloudinary and resolves to its public https URL.
 * Stored as <rootFolder>/<folder>/<timestamp>-<name> in the Cloudinary media library.
 */
export function uploadCmsImage(
  folder: CmsImageFolder,
  blob: Blob,
  fileStem: string,
  _extension: string,
  _contentType: string,
  onProgress?: (fraction: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const cloudName = String(imageHostConfig.cloudName || '').trim();
    const uploadPreset = String(imageHostConfig.uploadPreset || '').trim();
    if (!cloudName || !uploadPreset) {
      reject(
        new Error(
          'Image hosting is not set up yet. Fill in cloudName and uploadPreset in image-host-config.json, then rebuild the site.'
        )
      );
      return;
    }
    const rootFolder = String(imageHostConfig.rootFolder || 'exploration-lab').replace(/^\/+|\/+$/g, '');
    const form = new FormData();
    form.append('file', blob);
    form.append('upload_preset', uploadPreset);
    form.append('folder', `${rootFolder}/${folder}`);
    form.append('public_id', `${Date.now().toString(36)}-${fileStem}`);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`);
    xhr.upload.onprogress = (e) => {
      if (onProgress && e.lengthComputable && e.total > 0) onProgress(e.loaded / e.total);
    };
    xhr.onerror = () => reject(new Error('The upload could not reach the image host. Check your connection and try again.'));
    xhr.onabort = () => reject(new Error('The upload was interrupted. Please try again.'));
    xhr.onload = () => {
      let body: { secure_url?: string; error?: { message?: string } } = {};
      try {
        body = JSON.parse(xhr.responseText || '{}');
      } catch {
        /* handled below */
      }
      if (xhr.status >= 200 && xhr.status < 300 && body.secure_url) {
        resolve(body.secure_url);
        return;
      }
      const detail = body.error?.message ? ` (${body.error.message})` : '';
      reject(new Error(`The image host refused the upload${detail}. Check cloudName and uploadPreset in image-host-config.json.`));
    };
    xhr.send(form);
  });
}
