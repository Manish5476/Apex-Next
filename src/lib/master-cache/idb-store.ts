import { openDB, deleteDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { EncryptedBlob } from './crypto';

export const MASTER_CACHE_SCHEMA_VERSION = 1;

export interface EncryptedRecordRow extends EncryptedBlob {
  key: string; // `${category}:${id}`
  category: string;
  id: string;
  updatedAt: number;
}

export interface CategorySyncMeta {
  category: string;
  version: number;
  lastSyncedAt: number;
  recordCount: number;
  schemaVersion: number;
}

interface MasterCacheDBSchema extends DBSchema {
  records: {
    key: string;
    value: EncryptedRecordRow;
    indexes: {
      'by-category': string;
      'by-updated': number;
    };
  };
  meta: {
    key: string;
    value: CategorySyncMeta;
  };
}

export function getMasterDbName(orgId: string, userId: string): string {
  return `apex_${orgId}_${userId}`;
}

export class MasterIdbStore {
  private db: IDBPDatabase<MasterCacheDBSchema> | null = null;
  private activeDbName: string | null = null;
  private categoryLocks = new Map<string, Promise<void>>();

  private async withCategoryLock<T>(category: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.categoryLocks.get(category) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.categoryLocks.set(category, prev.then(() => next));

    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  async open(orgId: string, userId: string): Promise<IDBPDatabase<MasterCacheDBSchema>> {
    const dbName = getMasterDbName(orgId, userId);
    if (this.db && this.activeDbName === dbName) {
      return this.db;
    }

    await this.close();

    this.db = await openDB<MasterCacheDBSchema>(dbName, MASTER_CACHE_SCHEMA_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion !== MASTER_CACHE_SCHEMA_VERSION) {
          if (db.objectStoreNames.contains('records')) {
            db.deleteObjectStore('records');
          }
          if (db.objectStoreNames.contains('meta')) {
            db.deleteObjectStore('meta');
          }
        }
        const recordStore = db.createObjectStore('records', { keyPath: 'key' });
        recordStore.createIndex('by-category', 'category');
        recordStore.createIndex('by-updated', 'updatedAt');
        db.createObjectStore('meta', { keyPath: 'category' });
      },
    });
    this.activeDbName = dbName;
    return this.db;
  }

  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.activeDbName = null;
    }
  }

  async destroyDatabase(orgId: string, userId: string): Promise<void> {
    const dbName = getMasterDbName(orgId, userId);
    if (this.activeDbName === dbName) {
      await this.close();
    }
    await deleteDB(dbName);
  }

  async getCategoryRows(category: string): Promise<EncryptedRecordRow[]> {
    if (!this.db) return [];
    return this.db.getAllFromIndex('records', 'by-category', category);
  }

  async getMeta(category: string): Promise<CategorySyncMeta | undefined> {
    if (!this.db) return undefined;
    return this.db.get('meta', category);
  }

  async getAllMeta(): Promise<CategorySyncMeta[]> {
    if (!this.db) return [];
    return this.db.getAll('meta');
  }

  private async evictLeastRecentlyUsedCategory(excludeCategory: string): Promise<boolean> {
    if (!this.db) return false;
    const metas = await this.getAllMeta();
    const candidates = metas
      .filter((m) => m.category !== excludeCategory)
      .sort((a, b) => a.lastSyncedAt - b.lastSyncedAt);

    const oldest = candidates[0];
    if (!oldest) return false;

    await this.clearCategoryUnsafe(oldest.category);
    return true;
  }

  private async clearCategoryUnsafe(category: string): Promise<void> {
    if (!this.db) return;
    const tx = this.db.transaction(['records', 'meta'], 'readwrite');
    const keys = await tx.objectStore('records').index('by-category').getAllKeys(category);
    await Promise.all(keys.map((k) => tx.objectStore('records').delete(k)));
    await tx.objectStore('meta').delete(category);
    await tx.done;
  }

  async replaceCategory(
    category: string,
    rows: EncryptedRecordRow[],
    meta: CategorySyncMeta
  ): Promise<void> {
    return this.withCategoryLock(category, async () => {
      if (!this.db) return;
      const run = async () => {
        if (!this.db) return;
        const tx = this.db.transaction(['records', 'meta'], 'readwrite');
        const store = tx.objectStore('records');
        const existingKeys = await store.index('by-category').getAllKeys(category);
        await Promise.all(existingKeys.map((k) => store.delete(k)));
        await Promise.all(rows.map((r) => store.put(r)));
        await tx.objectStore('meta').put(meta);
        await tx.done;
      };

      try {
        await run();
      } catch (err) {
        if (err instanceof DOMException && err.name === 'QuotaExceededError') {
          const evicted = await this.evictLeastRecentlyUsedCategory(category);
          if (evicted) {
            await run();
            return;
          }
        }
        throw err;
      }
    });
  }

  async upsertRows(
    category: string,
    rows: EncryptedRecordRow[],
    deletedIds: string[],
    meta: CategorySyncMeta
  ): Promise<void> {
    return this.withCategoryLock(category, async () => {
      if (!this.db) return;
      const run = async () => {
        if (!this.db) return;
        const tx = this.db.transaction(['records', 'meta'], 'readwrite');
        const store = tx.objectStore('records');
        await Promise.all(deletedIds.map((id) => store.delete(`${category}:${id}`)));
        await Promise.all(rows.map((r) => store.put(r)));
        await tx.objectStore('meta').put(meta);
        await tx.done;
      };

      try {
        await run();
      } catch (err) {
        if (err instanceof DOMException && err.name === 'QuotaExceededError') {
          const evicted = await this.evictLeastRecentlyUsedCategory(category);
          if (evicted) {
            await run();
            return;
          }
        }
        throw err;
      }
    });
  }

  async clearCategory(category: string): Promise<void> {
    return this.withCategoryLock(category, async () => {
      await this.clearCategoryUnsafe(category);
    });
  }

  async clearAll(): Promise<void> {
    if (!this.db) return;
    const tx = this.db.transaction(['records', 'meta'], 'readwrite');
    await tx.objectStore('records').clear();
    await tx.objectStore('meta').clear();
    await tx.done;
  }
}

export const masterIdbStore = new MasterIdbStore();
