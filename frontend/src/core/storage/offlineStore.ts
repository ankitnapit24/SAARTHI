/**
 * OfflineStore: Lightweight IndexedDB wrapper for offline preferences and saved phrases.
 * Strict Privacy Rule: No camera images or raw audio recordings are stored.
 */

const DB_NAME = 'saarthi_local_store';
const DB_VERSION = 1;
const STORE_PREFERENCES = 'preferences';
const STORE_PHRASES = 'phrases';

export class OfflineStore {
  private static instance: OfflineStore;
  private db: IDBDatabase | null = null;

  private constructor() {}

  public static getInstance(): OfflineStore {
    if (!OfflineStore.instance) {
      OfflineStore.instance = new OfflineStore();
    }
    return OfflineStore.instance;
  }

  public async open(): Promise<IDBDatabase> {
    if (this.db) return this.db;

    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        reject(new Error('IndexedDB is not supported in this environment'));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_PREFERENCES)) {
          db.createObjectStore(STORE_PREFERENCES, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_PHRASES)) {
          db.createObjectStore(STORE_PHRASES, { keyPath: 'id', autoIncrement: true });
        }
      };

      request.onsuccess = (event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        reject((event.target as IDBOpenDBRequest).error);
      };
    });
  }

  public async setPreference(key: string, value: unknown): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PREFERENCES, 'readwrite');
      const store = tx.objectStore(STORE_PREFERENCES);
      const req = store.put({ key, value });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  public async getPreference<T>(key: string): Promise<T | null> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PREFERENCES, 'readonly');
      const store = tx.objectStore(STORE_PREFERENCES);
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(req.result ? (req.result.value as T) : null);
      };
      req.onerror = () => reject(req.error);
    });
  }
}
