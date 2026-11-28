import { io, type Socket } from 'socket.io-client';
import { env } from '@/lib/env';
import { masterStore, type ConnectionStatus } from '@/services/master-store';

export type MasterSignalType =
  | 'master.updated'
  | 'master.created'
  | 'master.deleted'
  | 'master.locked'
  | 'master.unlocked'
  | 'master.bulkChanged'
  | 'master.invalidateCategory'
  | 'master.invalidateAll';

export interface MasterSignalPayload {
  type: MasterSignalType;
  orgId: string;
  category: string;
  recordIds?: string[];
  version: number;
  changedBy: string;
  changedAt: string;
  clientRequestId?: string;
}

type ChannelMessage =
  | { kind: 'CONNECTION_STATUS'; status: ConnectionStatus }
  | { kind: 'RELOAD_CATEGORY'; category: string }
  | { kind: 'RELOAD_ALL' };

class MasterSignalClient {
  private socket: Socket | null = null;
  private channel: BroadcastChannel | null = null;
  private abortController: AbortController | null = null;
  private activeOrgId: string | null = null;
  private activeUserId: string | null = null;
  private isLeader = false;

  start(params: { orgId: string; userId: string; token: string }): void {
    if (typeof window === 'undefined') return;

    if (this.activeOrgId === params.orgId && this.activeUserId === params.userId && this.abortController) {
      return;
    }

    this.stop();
    this.activeOrgId = params.orgId;
    this.activeUserId = params.userId;
    this.abortController = new AbortController();

    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(`apex_master_sync_${params.orgId}`);
      this.channel.onmessage = (event: MessageEvent<ChannelMessage>) => {
        if (this.isLeader) return;
        const msg = event.data;
        if (msg.kind === 'CONNECTION_STATUS') {
          masterStore.setConnectionStatus(msg.status);
        } else if (msg.kind === 'RELOAD_CATEGORY' || msg.kind === 'RELOAD_ALL') {
          // Follower tabs re-hydrate from the shared encrypted IndexedDB
          if (this.activeOrgId && this.activeUserId) {
            void masterStore.initSession({
              orgId: this.activeOrgId,
              userId: this.activeUserId,
            });
          }
        }
      };
    }

    this.electLeader(params);
  }

  private electLeader(params: { orgId: string; userId: string; token: string }): void {
    const signal = this.abortController?.signal;
    if (typeof navigator !== 'undefined' && navigator.locks) {
      void navigator.locks
        .request(
          `apex_master_leader_${params.orgId}`,
          { mode: 'exclusive', signal },
          async () => {
            if (signal?.aborted) return;
            this.isLeader = true;
            this.connectSocket(params.orgId, params.token);

            // Hold the lock until this tab closes or stops
            await new Promise<void>((resolve) => {
              signal?.addEventListener('abort', () => resolve(), { once: true });
            });
          }
        )
        .catch(() => {
          // AbortError when stopped
        });
    } else {
      // Fallback for environments without navigator.locks
      this.isLeader = true;
      this.connectSocket(params.orgId, params.token);
    }
  }

  private broadcast(msg: ChannelMessage): void {
    try {
      this.channel?.postMessage(msg);
    } catch {
      // Ignore closed channel
    }
  }

  private setStatus(status: ConnectionStatus): void {
    masterStore.setConnectionStatus(status);
    this.broadcast({ kind: 'CONNECTION_STATUS', status });
  }

  private connectSocket(orgId: string, token: string): void {
    this.setStatus('reconnecting');

    const socket = io(env.socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30000,
      randomizationFactor: 0.4,
    });

    socket.on('connect', () => {
      this.setStatus('live');
      void masterStore.catchUpFromServerSyncState();
    });

    socket.on('disconnect', () => {
      this.setStatus('reconnecting');
    });

    socket.on('connect_error', () => {
      this.setStatus('reconnecting');
    });

    socket.io.on('reconnect', () => {
      this.setStatus('live');
      void masterStore.catchUpFromServerSyncState();
    });

    socket.on('master.signal', (payload: MasterSignalPayload) => {
      if (!payload || payload.orgId !== orgId) return;
      void this.handleSignal(payload);
    });

    this.socket = socket;
  }

  async handleSignal(signal: MasterSignalPayload): Promise<void> {
    if (masterStore.isRecentOwnRequest(signal.clientRequestId)) {
      return;
    }

    const cat = signal.category.toLowerCase().trim();
    const localMeta = masterStore.getMeta(cat);

    switch (signal.type) {
      case 'master.deleted': {
        if (signal.recordIds?.length) {
          await masterStore.remove(cat, signal.recordIds, signal.version);
          this.broadcast({ kind: 'RELOAD_CATEGORY', category: cat });
        }
        break;
      }

      case 'master.locked':
      case 'master.unlocked': {
        if (signal.recordIds?.length) {
          await masterStore.markLocked(
            cat,
            signal.recordIds,
            signal.type === 'master.locked',
            signal.version
          );
          this.broadcast({ kind: 'RELOAD_CATEGORY', category: cat });
        }
        break;
      }

      case 'master.created':
      case 'master.updated': {
        const hasVersionGap = localMeta && signal.version > localMeta.version + 1;
        if (!hasVersionGap && signal.recordIds?.length) {
          masterStore.scheduleCategorySync(cat, 100, { ids: signal.recordIds });
        } else {
          masterStore.scheduleCategorySync(cat, 150);
        }
        this.broadcast({ kind: 'RELOAD_CATEGORY', category: cat });
        break;
      }

      case 'master.bulkChanged':
      case 'master.invalidateCategory': {
        masterStore.scheduleCategorySync(cat, 150, {
          forceFull: signal.type === 'master.invalidateCategory',
        });
        this.broadcast({ kind: 'RELOAD_CATEGORY', category: cat });
        break;
      }

      case 'master.invalidateAll': {
        await masterStore.syncAll({ forceFull: true });
        this.broadcast({ kind: 'RELOAD_ALL' });
        break;
      }
    }
  }

  stop(): void {
    this.abortController?.abort();
    this.abortController = null;
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    this.isLeader = false;
    this.activeOrgId = null;
    this.activeUserId = null;
    masterStore.setConnectionStatus('offline');
  }
}

export const masterSignalClient = new MasterSignalClient();
