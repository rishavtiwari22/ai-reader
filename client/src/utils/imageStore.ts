import type { CapturedImage } from '../types';

/**
 * Keeps captured images in IndexedDB so a page reload (e.g. the phone unloading the tab while
 * the camera is open) doesn't lose them. Object URLs are recreated on load.
 */

export type StoredImage = Omit<CapturedImage, 'url'> & { sessionId: string; order: number };

const DB_NAME = 'reader-images';
const STORE = 'images';
let dbPromise: Promise<IDBDatabase> | null = null;

function openDb() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => void) {
  const db = await openDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAllImages(): Promise<StoredImage[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    req.onsuccess = () => resolve((req.result as StoredImage[]).sort((a, b) => a.order - b.order));
    req.onerror = () => reject(req.error);
  });
}

export function saveImages(records: StoredImage[]) {
  if (records.length === 0) return Promise.resolve();
  return run('readwrite', (s) => records.forEach((r) => s.put(r)));
}

export function deleteImages(ids: string[]) {
  if (ids.length === 0) return Promise.resolve();
  return run('readwrite', (s) => ids.forEach((id) => s.delete(id)));
}
