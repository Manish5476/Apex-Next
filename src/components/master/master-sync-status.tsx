'use client';

import * as React from 'react';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useMasterSync } from '@/components/providers/master-provider';
import { masterStore } from '@/services/master-store';
import { Button } from '@/components/ui';

export function MasterSyncStatus({ category }: { category?: string }) {
  const { connectionStatus, preloadProgress, refreshCategory, refreshAllMasters } = useMasterSync();
  const [refreshing, setRefreshing] = React.useState(false);

  const meta = category ? masterStore.getMeta(category) : undefined;
  const lastSyncedLabel = meta?.lastSyncedAt
    ? new Date(meta.lastSyncedAt).toLocaleTimeString()
    : 'Never';

  const statusColor =
    connectionStatus === 'live'
      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
      : connectionStatus === 'reconnecting'
        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
        : 'bg-muted text-muted-foreground border-border';

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      if (category) {
        await refreshCategory(category, true);
      } else {
        await refreshAllMasters(true);
      }
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="inline-flex items-center gap-2 text-xs">
      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${statusColor}`}>
        {connectionStatus === 'offline' ? (
          <WifiOff className="h-3 w-3" />
        ) : (
          <Wifi className="h-3 w-3" />
        )}
        <span className="capitalize">{connectionStatus}</span>
        {preloadProgress.status === 'loading' && (
          <span className="opacity-80">
            ({preloadProgress.completed}/{preloadProgress.total})
          </span>
        )}
      </span>
      {category && (
        <span className="text-muted-foreground hidden sm:inline">
          Synced: {lastSyncedLabel}
        </span>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleRefresh}
        disabled={refreshing}
        title={category ? `Refresh ${category}` : 'Refresh all masters'}
      >
        <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
      </Button>
    </div>
  );
}
