'use client';

import * as React from 'react';
import { useAuthStore } from '@/store/auth-store';
import { masterStore, type ConnectionStatus, type PreloadProgress } from '@/services/master-store';
import { masterSignalClient } from '@/lib/master-cache/signal-client';

interface MasterContextValue {
  connectionStatus: ConnectionStatus;
  preloadProgress: PreloadProgress;
  refreshCategory: (category: string, forceFull?: boolean) => Promise<void>;
  refreshAllMasters: (forceFull?: boolean) => Promise<void>;
}

const MasterContext = React.createContext<MasterContextValue | null>(null);

export function MasterProvider({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const [, forceUpdate] = React.useReducer((x: number) => x + 1, 0);

  React.useEffect(() => {
    return masterStore.subscribe(forceUpdate);
  }, []);

  React.useEffect(() => {
    const userId = user?._id;
    const orgId = user?.organizationId;

    if (!userId || !orgId || !token) {
      masterSignalClient.stop();
      void masterStore.destroySession({ wipeDb: true });
      return;
    }

    let cancelled = false;

    const boot = async () => {
      try {
        await masterStore.initSession({
          userId,
          orgId,
          permissions: user.permissions ?? [],
        });
        if (cancelled) return;

        masterSignalClient.start({ orgId, userId, token });
        await masterStore.preloadProductMasters();
      } catch {
        // Non-fatal: individual hooks can retry sync
      }
    };

    void boot();

    return () => {
      cancelled = true;
    };
  }, [user?._id, user?.organizationId, user?.permissions, token]);

  const connectionStatus = masterStore.getConnectionStatus();
  const preloadProgress = masterStore.getPreloadProgress();

  const value = React.useMemo<MasterContextValue>(
    () => ({
      connectionStatus,
      preloadProgress,
      refreshCategory: (category, forceFull = true) =>
        masterStore.syncCategory(category, { forceFull }),
      refreshAllMasters: (forceFull = true) =>
        masterStore.syncAll({ forceFull }),
    }),
    [connectionStatus, preloadProgress]
  );

  return <MasterContext.Provider value={value}>{children}</MasterContext.Provider>;
}

export function useMasterSync() {
  const ctx = React.useContext(MasterContext);
  if (!ctx) {
    throw new Error('useMasterSync must be used inside MasterProvider');
  }
  return ctx;
}
