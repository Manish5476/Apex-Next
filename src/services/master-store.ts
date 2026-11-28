import { apiClient } from '@/lib/api/client';
import { masterCrypto } from '@/lib/master-cache/crypto';
import {
  MASTER_CACHE_SCHEMA_VERSION,
  masterIdbStore,
  type CategorySyncMeta,
  type EncryptedRecordRow,
} from '@/lib/master-cache/idb-store';
import {
  getMasterCategoryConfig,
  getPreloadCategoriesInOrder,
  MASTER_REGISTRY,
  type MasterRecord,
} from '@/config/master-registry';

export type ConnectionStatus = 'live' | 'reconnecting' | 'offline';

export interface PreloadProgress {
  status: 'idle' | 'loading' | 'ready' | 'error';
  total: number;
  completed: number;
  currentCategory: string | null;
  errors: Record<string, string>;
}

export interface MasterFilter {
  search?: string;
  parentId?: string | null;
  isActive?: boolean;
  includeLocked?: boolean;
}

type StoreListener = () => void;

function normalizeRecord(raw: Record<string, unknown>, leanFields?: string[]): MasterRecord {
  const id = String(raw.id ?? raw._id ?? raw.value ?? '');
  if (leanFields && leanFields.length > 0) {
    const picked: Record<string, unknown> = { id };
    for (const field of leanFields) {
      if (raw[field] !== undefined) picked[field] = raw[field];
    }
    if (!picked.name && raw.label) picked.name = raw.label;
    return picked as MasterRecord;
  }
  return {
    ...raw,
    id,
    _id: id,
    name: (raw.name ?? raw.title ?? raw.label ?? '') as string,
  } as MasterRecord;
}

function generateClientRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

class MasterStoreService {
  private orgId: string | null = null;
  private userId: string | null = null;
  private userPermissions: string[] = [];
  private isInitialized = false;

  // In-memory decrypted index: category -> Map<id, MasterRecord>
  private memoryIndex = new Map<string, Map<string, MasterRecord>>();
  private metaIndex = new Map<string, CategorySyncMeta>();
  private listeners = new Set<StoreListener>();

  // Signal / fetch dedupe & throttling
  private recentClientRequestIds = new Map<string, number>();
  private pendingSyncTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private inFlightSyncs = new Map<string, Promise<void>>();

  private connectionStatus: ConnectionStatus = 'offline';
  private preloadProgress: PreloadProgress = {
    status: 'idle',
    total: 0,
    completed: 0,
    currentCategory: null,
    errors: {},
  };

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  getConnectionStatus(): ConnectionStatus {
    return this.connectionStatus;
  }

  setConnectionStatus(status: ConnectionStatus): void {
    if (this.connectionStatus !== status) {
      this.connectionStatus = status;
      this.notify();
    }
  }

  getPreloadProgress(): PreloadProgress {
    return this.preloadProgress;
  }

  isRecentOwnRequest(clientRequestId?: string): boolean {
    if (!clientRequestId) return false;
    const ts = this.recentClientRequestIds.get(clientRequestId);
    if (!ts) return false;
    if (Date.now() - ts > 60_000) {
      this.recentClientRequestIds.delete(clientRequestId);
      return false;
    }
    return true;
  }

  private trackOwnRequest(clientRequestId: string): void {
    this.recentClientRequestIds.set(clientRequestId, Date.now());
  }

  canAccessCategory(category: string): boolean {
    const cfg = getMasterCategoryConfig(category);
    if (!cfg.permissions || cfg.permissions.length === 0) return true;
    if (this.userPermissions.includes('*')) return true;
    return cfg.permissions.some((p) => this.userPermissions.includes(p));
  }

  async initSession(params: {
    userId: string;
    orgId: string;
    permissions?: string[];
    cacheKeyBase64?: string;
  }): Promise<void> {
    const switching =
      this.isInitialized && (this.orgId !== params.orgId || this.userId !== params.userId);

    if (switching) {
      await this.destroySession({ wipeDb: true });
    }

    this.orgId = params.orgId;
    this.userId = params.userId;
    this.userPermissions = params.permissions ?? [];

    let key = masterCrypto.getKey(params.orgId, params.userId);
    if (!key) {
      let base64Key = params.cacheKeyBase64;
      if (!base64Key) {
        const res = await apiClient.get<{ data?: { cacheKey?: string } }>('/auth/cache-key');
        base64Key = res.data?.data?.cacheKey;
      }
      if (base64Key) {
        key = await masterCrypto.setKeyFromBase64(base64Key, params.orgId, params.userId);
      }
    }

    await masterIdbStore.open(params.orgId, params.userId);

    if (key) {
      await this.hydrateMemoryFromIdb(key, params.orgId, params.userId);
    } else {
      await masterIdbStore.clearAll();
      this.memoryIndex.clear();
      this.metaIndex.clear();
    }

    this.isInitialized = true;
    this.notify();
  }

  private async hydrateMemoryFromIdb(key: CryptoKey, orgId: string, userId: string): Promise<void> {
    const metas = await masterIdbStore.getAllMeta();
    this.memoryIndex.clear();
    this.metaIndex.clear();

    for (const meta of metas) {
      const rows = await masterIdbStore.getCategoryRows(meta.category);
      const map = new Map<string, MasterRecord>();
      try {
        for (const row of rows) {
          const decrypted = await masterCrypto.decryptJson<MasterRecord>(key, {
            iv: row.iv,
            ciphertext: row.ciphertext,
          });
          map.set(decrypted.id, decrypted);
        }
        this.memoryIndex.set(meta.category, map);
        this.metaIndex.set(meta.category, meta);
      } catch {
        // Key mismatch or corrupted cache: wipe DB silently and refetch
        await masterIdbStore.destroyDatabase(orgId, userId);
        await masterIdbStore.open(orgId, userId);
        this.memoryIndex.clear();
        this.metaIndex.clear();
        return;
      }
    }
  }

  async destroySession(opts?: { wipeDb?: boolean }): Promise<void> {
    const prevOrg = this.orgId;
    const prevUser = this.userId;

    for (const timer of this.pendingSyncTimers.values()) {
      clearTimeout(timer);
    }
    this.pendingSyncTimers.clear();
    this.inFlightSyncs.clear();
    this.memoryIndex.clear();
    this.metaIndex.clear();
    masterCrypto.destroyKey();

    if (opts?.wipeDb && prevOrg && prevUser) {
      await masterIdbStore.destroyDatabase(prevOrg, prevUser);
    } else {
      await masterIdbStore.close();
    }

    this.orgId = null;
    this.userId = null;
    this.userPermissions = [];
    this.isInitialized = false;
    this.connectionStatus = 'offline';
    this.preloadProgress = {
      status: 'idle',
      total: 0,
      completed: 0,
      currentCategory: null,
      errors: {},
    };
    this.notify();
  }

  // ── Read API (In-Memory Decrypted Index — Zero Decryption on Render) ─────────

  getAll(category: string): MasterRecord[] {
    const map = this.memoryIndex.get(category.toLowerCase().trim());
    return map ? Array.from(map.values()) : [];
  }

  getById(category: string, id: string): MasterRecord | undefined {
    return this.memoryIndex.get(category.toLowerCase().trim())?.get(id);
  }

  query(category: string, filters: MasterFilter = {}): MasterRecord[] {
    let items = this.getAll(category);
    if (filters.isActive !== undefined) {
      items = items.filter((item) => Boolean(item.isActive) === filters.isActive);
    }
    if (!filters.includeLocked) {
      items = items.filter((item) => !item.isLocked);
    }
    if (filters.parentId !== undefined) {
      items = items.filter((item) => (item.parentId ?? null) === filters.parentId);
    }
    if (filters.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter(
        (item) =>
          (item.name && item.name.toLowerCase().includes(q)) ||
          (item.code && item.code.toLowerCase().includes(q))
      );
    }
    return items;
  }

  getMeta(category: string): CategorySyncMeta | undefined {
    return this.metaIndex.get(category.toLowerCase().trim());
  }

  // ── Write / Cache Mutation API ─────────────────────────────────────────────

  async upsert(category: string, records: MasterRecord[], version?: number): Promise<void> {
    const cat = category.toLowerCase().trim();
    const cfg = getMasterCategoryConfig(cat);
    const map = new Map(this.memoryIndex.get(cat) ?? []);

    for (const rec of records) {
      map.set(rec.id, rec);
    }
    this.memoryIndex.set(cat, map);

    const existingMeta = this.metaIndex.get(cat);
    const nextMeta: CategorySyncMeta = {
      category: cat,
      version: version ?? existingMeta?.version ?? 1,
      lastSyncedAt: Date.now(),
      recordCount: map.size,
      schemaVersion: MASTER_CACHE_SCHEMA_VERSION,
    };
    this.metaIndex.set(cat, nextMeta);

    if (cfg.cache && this.orgId && this.userId) {
      const key = masterCrypto.getKey(this.orgId, this.userId);
      if (key) {
        const encryptedRows: EncryptedRecordRow[] = await Promise.all(
          records.map(async (rec) => {
            const blob = await masterCrypto.encryptJson(key, rec);
            return {
              key: `${cat}:${rec.id}`,
              category: cat,
              id: rec.id,
              updatedAt: Date.now(),
              ...blob,
            };
          })
        );
        await masterIdbStore.upsertRows(cat, encryptedRows, [], nextMeta);
      }
    }
    this.notify();
  }

  async remove(category: string, ids: string[], version?: number): Promise<void> {
    const cat = category.toLowerCase().trim();
    const cfg = getMasterCategoryConfig(cat);
    const map = new Map(this.memoryIndex.get(cat) ?? []);
    for (const id of ids) {
      map.delete(id);
    }
    this.memoryIndex.set(cat, map);

    const existingMeta = this.metaIndex.get(cat);
    const nextMeta: CategorySyncMeta = {
      category: cat,
      version: version ?? existingMeta?.version ?? 1,
      lastSyncedAt: Date.now(),
      recordCount: map.size,
      schemaVersion: MASTER_CACHE_SCHEMA_VERSION,
    };
    this.metaIndex.set(cat, nextMeta);

    if (cfg.cache) {
      await masterIdbStore.upsertRows(cat, [], ids, nextMeta);
    }
    this.notify();
  }

  async markLocked(category: string, ids: string[], isLocked: boolean, version?: number): Promise<void> {
    const cat = category.toLowerCase().trim();
    const map = this.memoryIndex.get(cat);
    if (!map) return;

    const updated: MasterRecord[] = [];
    for (const id of ids) {
      const existing = map.get(id);
      if (existing) {
        updated.push({ ...existing, isLocked });
      }
    }
    if (updated.length > 0) {
      await this.upsert(cat, updated, version);
    }
  }

  async clearCategory(category: string): Promise<void> {
    const cat = category.toLowerCase().trim();
    this.memoryIndex.delete(cat);
    this.metaIndex.delete(cat);
    await masterIdbStore.clearCategory(cat);
    this.notify();
  }

  async clearAll(): Promise<void> {
    this.memoryIndex.clear();
    this.metaIndex.clear();
    await masterIdbStore.clearAll();
    this.notify();
  }

  // ── Network Sync (Delta + Full Refresh) ────────────────────────────────────

  scheduleCategorySync(category: string, delayMs = 150, opts?: { ids?: string[]; forceFull?: boolean }): void {
    const cat = category.toLowerCase().trim();
    const existing = this.pendingSyncTimers.get(cat);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      this.pendingSyncTimers.delete(cat);
      void this.syncCategory(cat, opts);
    }, delayMs);
    this.pendingSyncTimers.set(cat, timer);
  }

  async syncCategory(
    category: string,
    opts?: { forceFull?: boolean; ids?: string[] }
  ): Promise<void> {
    const cat = category.toLowerCase().trim();
    if (!this.canAccessCategory(cat)) return;

    const existingFlight = this.inFlightSyncs.get(cat);
    if (existingFlight && !opts?.forceFull) {
      return existingFlight;
    }

    const run = this.executeCategorySync(cat, opts).finally(() => {
      this.inFlightSyncs.delete(cat);
    });
    this.inFlightSyncs.set(cat, run);
    return run;
  }

  private async executeCategorySync(
    cat: string,
    opts?: { forceFull?: boolean; ids?: string[] }
  ): Promise<void> {
    const cfg = getMasterCategoryConfig(cat);
    const localMeta = this.metaIndex.get(cat);
    const useDelta = !opts?.forceFull && !opts?.ids?.length && localMeta && localMeta.version > 0;

    let rawRecords: Record<string, unknown>[] = [];
    let serverVersion = localMeta?.version ?? 0;
    let deletedIds: string[] = [];
    let fullRefreshRequired = false;

    if (cfg.source === 'fw_master') {
      const res = await apiClient.get<{
        version?: number;
        deletedIds?: string[];
        fullRefreshRequired?: boolean;
        data?: { masters?: Record<string, unknown>[] };
      }>(cfg.endpoint, {
        params: {
          type: cat,
          limit: 500,
          ...(useDelta ? { sinceVersion: localMeta.version } : {}),
          ...(opts?.ids?.length ? { ids: opts.ids.join(',') } : {}),
        },
      });
      rawRecords = res.data?.data?.masters ?? [];
      serverVersion = res.data?.version ?? serverVersion;
      deletedIds = res.data?.deletedIds ?? [];
      fullRefreshRequired = Boolean(res.data?.fullRefreshRequired);
    } else if (cfg.source === 'master_types') {
      const res = await apiClient.get<{ data?: Record<string, unknown>[] }>(cfg.endpoint);
      rawRecords = res.data?.data ?? [];
      serverVersion = Date.now();
    } else {
      const res = await apiClient.get<{
        version?: number;
        deletedIds?: string[];
        fullRefreshRequired?: boolean;
        data?: Array<{ data?: Record<string, unknown>; value?: string; label?: string }>;
      }>(cfg.endpoint, {
        params: {
          limit: 500,
          isActive: 'all',
          ...(useDelta ? { sinceVersion: localMeta.version } : {}),
          ...(opts?.ids?.length ? { ids: opts.ids.join(',') } : {}),
        },
      });
      rawRecords = (res.data?.data ?? []).map((item) => item.data ?? (item as Record<string, unknown>));
      serverVersion = res.data?.version ?? Date.now();
      deletedIds = res.data?.deletedIds ?? [];
      fullRefreshRequired = Boolean(res.data?.fullRefreshRequired);
    }

    if (fullRefreshRequired && !opts?.forceFull) {
      await this.executeCategorySync(cat, { forceFull: true });
      return;
    }

    const normalized = rawRecords.map((r) => normalizeRecord(r, cfg.leanFields));

    if (!cfg.cache) {
      // Live-only: keep in memory ONLY, never touch IndexedDB
      const map = new Map<string, MasterRecord>();
      normalized.forEach((r) => map.set(r.id, r));
      this.memoryIndex.set(cat, map);
      this.metaIndex.set(cat, {
        category: cat,
        version: serverVersion,
        lastSyncedAt: Date.now(),
        recordCount: map.size,
        schemaVersion: MASTER_CACHE_SCHEMA_VERSION,
      });
      this.notify();
      return;
    }

    if (useDelta || opts?.ids?.length) {
      if (normalized.length > 0) {
        await this.upsert(cat, normalized, serverVersion);
      }
      if (deletedIds.length > 0) {
        await this.remove(cat, deletedIds, serverVersion);
      }
      if (normalized.length === 0 && deletedIds.length === 0 && serverVersion !== localMeta?.version) {
        const nextMeta: CategorySyncMeta = {
          category: cat,
          version: serverVersion,
          lastSyncedAt: Date.now(),
          recordCount: this.memoryIndex.get(cat)?.size ?? 0,
          schemaVersion: MASTER_CACHE_SCHEMA_VERSION,
        };
        this.metaIndex.set(cat, nextMeta);
        await masterIdbStore.upsertRows(cat, [], [], nextMeta);
        this.notify();
      }
      return;
    }

    // Full replacement
    const map = new Map<string, MasterRecord>();
    normalized.forEach((r) => map.set(r.id, r));
    this.memoryIndex.set(cat, map);

    const nextMeta: CategorySyncMeta = {
      category: cat,
      version: serverVersion,
      lastSyncedAt: Date.now(),
      recordCount: map.size,
      schemaVersion: MASTER_CACHE_SCHEMA_VERSION,
    };
    this.metaIndex.set(cat, nextMeta);

    if (this.orgId && this.userId) {
      const key = masterCrypto.getKey(this.orgId, this.userId);
      if (key) {
        const encryptedRows: EncryptedRecordRow[] = await Promise.all(
          normalized.map(async (rec) => {
            const blob = await masterCrypto.encryptJson(key, rec);
            return {
              key: `${cat}:${rec.id}`,
              category: cat,
              id: rec.id,
              updatedAt: Date.now(),
              ...blob,
            };
          })
        );
        await masterIdbStore.replaceCategory(cat, encryptedRows, nextMeta);
      }
    }
    this.notify();
  }

  async preloadProductMasters(opts?: { forceFull?: boolean }): Promise<void> {
    const categories = getPreloadCategoriesInOrder().filter((c) => this.canAccessCategory(c.key));
    this.preloadProgress = {
      status: 'loading',
      total: categories.length,
      completed: 0,
      currentCategory: null,
      errors: {},
    };
    this.notify();

    for (const cfg of categories) {
      this.preloadProgress = {
        ...this.preloadProgress,
        currentCategory: cfg.key,
      };
      this.notify();
      try {
        await this.syncCategory(cfg.key, { forceFull: opts?.forceFull });
      } catch (err) {
        this.preloadProgress.errors[cfg.key] =
          err instanceof Error ? err.message : 'Failed to sync category';
      }
      this.preloadProgress = {
        ...this.preloadProgress,
        completed: this.preloadProgress.completed + 1,
      };
      this.notify();
    }

    this.preloadProgress = {
      ...this.preloadProgress,
      status: Object.keys(this.preloadProgress.errors).length > 0 ? 'error' : 'ready',
      currentCategory: null,
    };
    this.notify();
  }

  async syncAll(opts?: { forceFull?: boolean }): Promise<void> {
    if (opts?.forceFull) {
      await this.clearAll();
    }
    const cacheableKeys = Object.values(MASTER_REGISTRY)
      .filter((c) => c.cache && this.canAccessCategory(c.key))
      .map((c) => c.key);

    for (const key of cacheableKeys) {
      await this.syncCategory(key, { forceFull: opts?.forceFull });
    }
  }

  async catchUpFromServerSyncState(): Promise<void> {
    try {
      const res = await apiClient.get<{ data?: Record<string, { version: number }> }>('/master/sync-state');
      const serverState = res.data?.data ?? {};
      for (const [category, info] of Object.entries(serverState)) {
        const local = this.metaIndex.get(category);
        if (!local || info.version > local.version) {
          await this.syncCategory(category);
        }
      }
    } catch {
      // Catch-up will retry on next reconnect
    }
  }

  // ── Authenticated Mutations (with X-Client-Request-Id dedupe) ──────────────

  async createItem(category: string, payload: Record<string, unknown>): Promise<MasterRecord> {
    const clientRequestId = generateClientRequestId();
    this.trackOwnRequest(clientRequestId);
    const res = await apiClient.post<{ data?: { master?: Record<string, unknown> } }>(
      '/master',
      { ...payload, type: category },
      { headers: { 'X-Client-Request-Id': clientRequestId } }
    );
    const created = normalizeRecord(res.data?.data?.master ?? {});
    await this.upsert(category, [created], created.recordVersion);
    return created;
  }

  async updateItem(category: string, id: string, payload: Record<string, unknown>): Promise<MasterRecord> {
    const clientRequestId = generateClientRequestId();
    this.trackOwnRequest(clientRequestId);
    const res = await apiClient.patch<{ data?: { master?: Record<string, unknown> } }>(
      `/master/${id}`,
      payload,
      { headers: { 'X-Client-Request-Id': clientRequestId } }
    );
    const updated = normalizeRecord(res.data?.data?.master ?? {});
    await this.upsert(category, [updated], updated.recordVersion);
    return updated;
  }

  async deleteItem(category: string, id: string): Promise<void> {
    const clientRequestId = generateClientRequestId();
    this.trackOwnRequest(clientRequestId);
    await apiClient.delete(`/master/${id}`, {
      headers: { 'X-Client-Request-Id': clientRequestId },
    });
    await this.remove(category, [id]);
  }

  async lockItem(category: string, id: string): Promise<MasterRecord> {
    const clientRequestId = generateClientRequestId();
    this.trackOwnRequest(clientRequestId);
    const res = await apiClient.post<{ data?: { master?: Record<string, unknown> } }>(
      `/master/${id}/lock`,
      {},
      { headers: { 'X-Client-Request-Id': clientRequestId } }
    );
    const updated = normalizeRecord(res.data?.data?.master ?? {});
    await this.upsert(category, [updated], updated.recordVersion);
    return updated;
  }

  async unlockItem(category: string, id: string): Promise<MasterRecord> {
    const clientRequestId = generateClientRequestId();
    this.trackOwnRequest(clientRequestId);
    const res = await apiClient.post<{ data?: { master?: Record<string, unknown> } }>(
      `/master/${id}/unlock`,
      {},
      { headers: { 'X-Client-Request-Id': clientRequestId } }
    );
    const updated = normalizeRecord(res.data?.data?.master ?? {});
    await this.upsert(category, [updated], updated.recordVersion);
    return updated;
  }
}

export const masterStore = new MasterStoreService();
