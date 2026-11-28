import { Episode } from '../types/okkhor';

const DB_NAME = 'okkhor-offline-archive';
const DB_VERSION = 1;
const STORE_NAME = 'cached_articles';

export interface CachedArticleRecord {
  id: string;
  episode: Episode;
  cachedAt: number;
  sizeBytes: number;
}

export function isIndexedDBSupported(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window && window.indexedDB !== null;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDBSupported()) {
      reject(new Error('IndexedDB is not supported in this browser environment.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('cachedAt', 'cachedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open Okkhor IndexedDB store.'));
  });
}

export async function cacheArticleOffline(episode: Episode): Promise<CachedArticleRecord> {
  const db = await openDatabase();
  const payload: CachedArticleRecord = {
    id: episode.id,
    episode,
    cachedAt: Date.now(),
    sizeBytes: new Blob([JSON.stringify(episode)]).size,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(payload);

    tx.oncomplete = () => {
      db.close();
      resolve(payload);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to write article to IndexedDB.'));
    };
  });
}

export async function getCachedArticle(id: string): Promise<CachedArticleRecord | null> {
  if (!isIndexedDBSupported()) return null;
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => {
      db.close();
      resolve((request.result as CachedArticleRecord | undefined) ?? null);
    };
    request.onerror = () => {
      db.close();
      reject(request.error ?? new Error('Failed to read article from IndexedDB.'));
    };
  });
}

export async function getAllCachedArticles(): Promise<CachedArticleRecord[]> {
  if (!isIndexedDBSupported()) return [];
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      db.close();
      const rows = (request.result as CachedArticleRecord[] | undefined) ?? [];
      rows.sort((a, b) => b.cachedAt - a.cachedAt);
      resolve(rows);
    };
    request.onerror = () => {
      db.close();
      reject(request.error ?? new Error('Failed to list cached articles from IndexedDB.'));
    };
  });
}

export async function removeCachedArticle(id: string): Promise<void> {
  if (!isIndexedDBSupported()) return;
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to remove article from IndexedDB.'));
    };
  });
}

export function formatCacheBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
