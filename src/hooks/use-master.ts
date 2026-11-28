'use client';

import * as React from 'react';
import { masterStore, type MasterFilter } from '@/services/master-store';
import type { MasterRecord } from '@/config/master-registry';

export interface UseMasterOptions extends MasterFilter {
  autoSync?: boolean;
}

export function useMaster(category: string, options: UseMasterOptions = {}) {
  const { autoSync = true, search, parentId, isActive, includeLocked } = options;

  const [, forceUpdate] = React.useReducer((x: number) => x + 1, 0);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    return masterStore.subscribe(forceUpdate);
  }, []);

  React.useEffect(() => {
    if (!autoSync) return;
    const meta = masterStore.getMeta(category);
    if (!meta) {
      let active = true;
      void Promise.resolve().then(async () => {
        if (!active) return;
        setIsLoading(true);
        try {
          await masterStore.syncCategory(category);
        } catch (err) {
          if (active) setError(err instanceof Error ? err.message : 'Sync failed');
        } finally {
          if (active) setIsLoading(false);
        }
      });
      return () => {
        active = false;
      };
    } else {
      // Stale-while-revalidate background confirmation
      masterStore.scheduleCategorySync(category, 250);
    }
  }, [category, autoSync]);

  const items = masterStore.query(category, { search, parentId, isActive, includeLocked });
  const meta = masterStore.getMeta(category);
  const connectionStatus = masterStore.getConnectionStatus();

  const refresh = React.useCallback(
    async (forceFull = false) => {
      setIsLoading(true);
      setError(null);
      try {
        await masterStore.syncCategory(category, { forceFull });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to refresh');
      } finally {
        setIsLoading(false);
      }
    },
    [category]
  );

  return {
    items,
    meta,
    isLoading,
    error,
    connectionStatus,
    refresh,
  };
}

export interface MasterSelectOption {
  label: string;
  value: string;
  disabled?: boolean;
  isLocked?: boolean;
  record: MasterRecord;
}

export function useMasterOptions(
  category: string,
  opts: {
    dependsOn?: string | null;
    selectedId?: string | null;
    isActive?: boolean;
  } = {}
) {
  const { items, isLoading, error, meta, connectionStatus, refresh } = useMaster(category, {
    parentId: opts.dependsOn !== undefined ? opts.dependsOn : undefined,
    isActive: opts.isActive ?? true,
    includeLocked: true, // Include locked so existing selectedId resolves and locked options render disabled
  });

  const options: MasterSelectOption[] = React.useMemo(() => {
    return items.map((rec) => ({
      label: rec.isLocked ? `${rec.name ?? rec.id} (Locked)` : (rec.name ?? rec.id),
      value: rec.id,
      disabled: Boolean(rec.isLocked),
      isLocked: Boolean(rec.isLocked),
      record: rec,
    }));
  }, [items]);

  const resolveLabel = React.useCallback(
    (id?: string | null): string => {
      if (!id) return '';
      const rec = masterStore.getById(category, id);
      return rec?.name ?? 'Unavailable (Deleted)';
    },
    [category]
  );

  const isSelectionMissing =
    Boolean(opts.selectedId) && !isLoading && !masterStore.getById(category, opts.selectedId!);

  const isSelectionLocked = Boolean(
    opts.selectedId && masterStore.getById(category, opts.selectedId)?.isLocked
  );

  return {
    options,
    isLoading,
    error,
    meta,
    connectionStatus,
    refresh,
    resolveLabel,
    isSelectionMissing,
    isSelectionLocked,
  };
}
