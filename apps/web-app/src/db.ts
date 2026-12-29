import { AppData, PhotoAsset, createStarterLocationsData } from '@memory-box/core';

const DB_NAME = 'memory-box-db';
const DB_VERSION = 1;
const STATE_STORE = 'state';
const PHOTO_STORE = 'photos';
const STATE_KEY = 'app_data_v1';
const LS_FALLBACK_KEY = 'memory_box_fallback_state_v1';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STATE_STORE)) {
          db.createObjectStore(STATE_STORE);
        }
        if (!db.objectStoreNames.contains(PHOTO_STORE)) {
          db.createObjectStore(PHOTO_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export async function loadAppData(): Promise<AppData> {
  const db = await openDb();
  if (db) {
    try {
      const saved = await new Promise<AppData | undefined>((resolve, reject) => {
        const tx = db.transaction(STATE_STORE, 'readonly');
        const req = tx.objectStore(STATE_STORE).get(STATE_KEY);
        req.onsuccess = () => resolve(req.result as AppData | undefined);
        req.onerror = () => reject(req.error);
      });
      if (saved && Array.isArray(saved.locations) && Array.isArray(saved.items)) {
        return { ...saved, plans: Array.isArray(saved.plans) ? saved.plans : [] };
      }
    } catch {
      // fall through
    }
  }
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (Array.isArray(parsed.locations) && Array.isArray(parsed.items)) {
        return { ...parsed, plans: Array.isArray(parsed.plans) ? parsed.plans : [] };
      }
    }
  } catch {
    // ignore
  }
  const starter = createStarterLocationsData();
  await saveAppData(starter);
  return starter;
}

export async function saveAppData(data: AppData): Promise<void> {
  const db = await openDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STATE_STORE, 'readwrite');
        tx.objectStore(STATE_STORE).put(data, STATE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return;
    } catch {
      // fall through
    }
  }
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // quota exceeded
  }
}

export async function savePhoto(photo: PhotoAsset): Promise<void> {
  const db = await openDb();
  if (!db) {
    try {
      localStorage.setItem(`mb_photo_${photo.id}`, JSON.stringify(photo));
    } catch {
      // ignore
    }
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readwrite');
    tx.objectStore(PHOTO_STORE).put(photo);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPhoto(id: string): Promise<PhotoAsset | undefined> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = localStorage.getItem(`mb_photo_${id}`);
      return raw ? (JSON.parse(raw) as PhotoAsset) : undefined;
    } catch {
      return undefined;
    }
  }
  return new Promise<PhotoAsset | undefined>((resolve) => {
    try {
      const tx = db.transaction(PHOTO_STORE, 'readonly');
      const req = tx.objectStore(PHOTO_STORE).get(id);
      req.onsuccess = () => resolve(req.result as PhotoAsset | undefined);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

export async function getAllPhotos(): Promise<Record<string, PhotoAsset>> {
  const db = await openDb();
  if (!db) return {};
  return new Promise<Record<string, PhotoAsset>>((resolve) => {
    try {
      const tx = db.transaction(PHOTO_STORE, 'readonly');
      const req = tx.objectStore(PHOTO_STORE).getAll();
      req.onsuccess = () => {
        const map: Record<string, PhotoAsset> = {};
        for (const row of (req.result as PhotoAsset[]) ?? []) {
          if (row?.id) map[row.id] = row;
        }
        resolve(map);
      };
      req.onerror = () => resolve({});
    } catch {
      resolve({});
    }
  });
}

export async function deletePhoto(id: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    try {
      localStorage.removeItem(`mb_photo_${id}`);
    } catch {
      // ignore
    }
    return;
  }
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(PHOTO_STORE, 'readwrite');
      tx.objectStore(PHOTO_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export interface StorageReport {
  photoCount: number;
  photoBytes: number;
  dataBytes: number;
  orphanCount: number;
}

export async function computeStorageReport(
  data: AppData,
  referencedPhotoIds: Set<string>
): Promise<StorageReport> {
  const photos = await getAllPhotos();
  let photoBytes = 0;
  let orphanCount = 0;
  for (const [id, asset] of Object.entries(photos)) {
    photoBytes += asset.size ?? Math.round((asset.dataUrl?.length ?? 0) * 0.75);
    if (!referencedPhotoIds.has(id)) orphanCount += 1;
  }
  const dataBytes = new Blob([JSON.stringify(data)]).size;
  return {
    photoCount: Object.keys(photos).length,
    photoBytes,
    dataBytes,
    orphanCount,
  };
}

export async function cleanupOrphanPhotos(referencedPhotoIds: Set<string>): Promise<number> {
  const photos = await getAllPhotos();
  let removed = 0;
  for (const id of Object.keys(photos)) {
    if (!referencedPhotoIds.has(id)) {
      await deletePhoto(id);
      removed += 1;
    }
  }
  return removed;
}
