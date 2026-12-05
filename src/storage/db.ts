import type { WordEntry } from '../types/vocab';

const DB_NAME = 'phraselet_db';
const DB_VERSION = 1;
const STORE_NAME = 'words';
const FALLBACK_KEY = 'phraselet_words_fallback_v1';

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readFallback(): WordEntry[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as WordEntry[]) : [];
  } catch {
    return [];
  }
}

function writeFallback(words: WordEntry[]): void {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(words));
  } catch {
    // Ignore storage quota errors in fallback
  }
}

export async function getAllWords(): Promise<WordEntry[]> {
  if (!hasIndexedDB()) {
    return readFallback().sort((a, b) => b.createdAt - a.createdAt);
  }

  try {
    const db = await openDB();
    return await new Promise<WordEntry[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as WordEntry[]) ?? [];
        resolve(list.sort((a, b) => b.createdAt - a.createdAt));
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return readFallback().sort((a, b) => b.createdAt - a.createdAt);
  }
}

export async function saveWord(word: WordEntry): Promise<void> {
  if (!hasIndexedDB()) {
    const list = readFallback().filter((w) => w.id !== word.id);
    writeFallback([word, ...list]);
    return;
  }

  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(word);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save word'));
    };
  });
}

export async function saveManyWords(words: WordEntry[]): Promise<void> {
  if (words.length === 0) return;
  if (!hasIndexedDB()) {
    const map = new Map(readFallback().map((w) => [w.id, w]));
    for (const w of words) map.set(w.id, w);
    writeFallback(Array.from(map.values()));
    return;
  }

  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const word of words) {
      store.put(word);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save words'));
    };
  });
}

export async function deleteWord(id: string): Promise<void> {
  if (!hasIndexedDB()) {
    writeFallback(readFallback().filter((w) => w.id !== id));
    return;
  }

  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to delete word'));
    };
  });
}

export async function replaceAllWords(words: WordEntry[]): Promise<void> {
  if (!hasIndexedDB()) {
    writeFallback(words);
    return;
  }

  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    for (const word of words) {
      store.put(word);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to replace words'));
    };
  });
}

export async function clearAllWords(): Promise<void> {
  try {
    localStorage.removeItem(FALLBACK_KEY);
  } catch {
    // Ignore storage errors
  }

  if (!hasIndexedDB()) {
    return;
  }

  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to clear words'));
    };
  });
}
