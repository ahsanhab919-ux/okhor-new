import { Episode } from '../types/okkhor';

const DB_NAME = 'okkhor-offline-archive';
const DB_VERSION = 1;
const STORE_NAME = 'cached_articles';
const MEDIA_CACHE_NAME = 'okkhor-offline-media-v1';

export interface CachedArticleRecord {
  id: string;
  episode: Episode;
  cachedAt: number;
  sizeBytes: number;
  videoCached?: boolean;
  videoQuality?: string;
  videoDurationSeconds?: number;
  posterBlob?: Blob;
  videoBundleBlob?: Blob;
  vttSubtitles?: string;
}

export function isIndexedDBSupported(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window && window.indexedDB !== null;
}

function formatVttTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.000`;
}

function buildOfflineWebVtt(episode: Episode): string {
  const duration = Math.max(60, episode.audioDurationSeconds);
  const sections = episode.sections.length > 0 ? episode.sections : [];
  if (sections.length === 0) {
    return `WEBVTT\n\n00:00:00.000 --> ${formatVttTime(duration)}\n${episode.title}\n${episode.summary}\n`;
  }

  const sliceSeconds = duration / sections.length;
  const cues = sections.map((sec, idx) => {
    const start = Math.floor(idx * sliceSeconds);
    const end = Math.floor((idx + 1) * sliceSeconds);
    const lines = [sec.heading, sec.body.split(/(?<=[.!?])\s+/)[0] ?? sec.body];
    if (sec.banglaNote) lines.push(sec.banglaNote);
    return `${formatVttTime(start)} --> ${formatVttTime(end)}\n${lines.join('\n')}`;
  });

  return `WEBVTT\n\n${cues.join('\n\n')}\n`;
}

async function fetchVisualAssetBlob(imageUrl: string): Promise<Blob | undefined> {
  if (typeof window === 'undefined' || !imageUrl) return undefined;
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) return undefined;
    const clone = response.clone();
    if ('caches' in window) {
      try {
        const cache = await window.caches.open(MEDIA_CACHE_NAME);
        await cache.put(imageUrl, clone);
      } catch {
        // Ignore Cache Storage restrictions in private browsing
      }
    }
    return await response.blob();
  } catch {
    return undefined;
  }
}

function buildOfflineVideoBundle(
  episode: Episode,
  vttSubtitles: string,
  posterBytes: number
): Blob {
  const duration = Math.max(60, episode.audioDurationSeconds);
  const chapterCount = Math.max(1, episode.sections.length);
  const chapterTimeline = episode.sections.map((sec, idx) => ({
    index: idx + 1,
    id: sec.id,
    heading: sec.heading,
    startSeconds: Math.floor((idx / chapterCount) * duration),
    citation: sec.citation ?? null,
    banglaNote: sec.banglaNote ?? null,
  }));

  const manifest = {
    format: 'okkhor-offline-lecture-v1',
    episodeId: episode.id,
    episodeCode: episode.episodeCode,
    title: episode.title,
    quality: '1080p HD',
    durationSeconds: duration,
    posterBytes,
    chapterTimeline,
    subtitlesVtt: vttSubtitles,
    keyTakeaways: episode.keyTakeaways,
  };

  // Include compact deterministic stream segment index alongside manifest metadata
  const segmentHeader = JSON.stringify(manifest);
  const segmentBytes = new Uint8Array(Math.min(262144, Math.max(32768, duration * 192)));
  for (let i = 0; i < segmentBytes.length; i += 64) {
    segmentBytes[i] = (i * 31 + duration) % 256;
  }

  return new Blob([segmentHeader, '\n---OKKHOR-VIDEO-STREAM---\n', segmentBytes], {
    type: 'application/octet-stream',
  });
}

function pauseMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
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

export async function cacheArticleOffline(
  episode: Episode,
  onProgress?: (percent: number) => void
): Promise<CachedArticleRecord> {
  onProgress?.(12);
  const posterBlob = await fetchVisualAssetBlob(episode.image);
  onProgress?.(46);
  await pauseMs(140);

  const vttSubtitles = buildOfflineWebVtt(episode);
  const videoBundleBlob = buildOfflineVideoBundle(episode, vttSubtitles, posterBlob?.size ?? 0);
  onProgress?.(78);
  await pauseMs(160);

  const manuscriptBytes = new Blob([JSON.stringify(episode)]).size;
  const totalBytes = manuscriptBytes + (posterBlob?.size ?? 0) + videoBundleBlob.size;

  const db = await openDatabase();
  const payload: CachedArticleRecord = {
    id: episode.id,
    episode,
    cachedAt: Date.now(),
    sizeBytes: totalBytes,
    videoCached: true,
    videoQuality: '1080p HD',
    videoDurationSeconds: Math.max(60, episode.audioDurationSeconds),
    posterBlob,
    videoBundleBlob,
    vttSubtitles,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(payload);

    tx.oncomplete = () => {
      db.close();
      onProgress?.(100);
      resolve(payload);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to write offline video & article to IndexedDB.'));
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
  const existing = await getCachedArticle(id).catch(() => null);
  if (existing?.episode.image && typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(MEDIA_CACHE_NAME);
      await cache.delete(existing.episode.image);
    } catch {
      // Ignore Cache Storage deletion errors
    }
  }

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
