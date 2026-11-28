'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { APP_CONFIG } from '@/config/app.config';

export type NavigationMode = 'route' | 'tab';

export interface WorkspaceTab {
  id: string;
  title: string;
  href: string;
  icon?: string;
  pinned?: boolean;
  dirty?: boolean;
  closable?: boolean;
  tabState?: Record<string, unknown>;
}

interface NavigationState {
  navMode: NavigationMode;
  hasChosenNavMode: boolean;
  tabs: WorkspaceTab[];
  activeTabId: string | null;

  setNavMode: (mode: NavigationMode) => void;
  openTab: (tab: Omit<WorkspaceTab, 'closable'> & { closable?: boolean }) => void;
  closeTab: (id: string) => string | null;
  setActiveTab: (id: string) => void;
  togglePinTab: (id: string) => void;
  reorderTabs: (fromIndex: number, toIndex: number) => void;
  setTabDirty: (id: string, dirty: boolean) => void;
  setTabState: (id: string, patch: Record<string, unknown>) => void;
  closeOtherTabs: (id: string) => void;
  closeAllUnpinned: () => void;
  activateAdjacentTab: (direction: 1 | -1) => string | null;
}

const DEFAULT_DASHBOARD_TAB: WorkspaceTab = {
  id: '/dashboard',
  title: 'Dashboard',
  href: '/dashboard',
  icon: 'LayoutDashboard',
  pinned: true,
  closable: false,
  tabState: {},
};

export const useNavigationStore = create<NavigationState>()(
  persist(
    (set, get) => ({
      navMode: 'route',
      hasChosenNavMode: false,
      tabs: [DEFAULT_DASHBOARD_TAB],
      activeTabId: '/dashboard',

      setNavMode: (mode) => set({ navMode: mode, hasChosenNavMode: true }),

      openTab: (incoming) =>
        set((state) => {
          const existing = state.tabs.find((t) => t.href === incoming.href);
          if (existing) {
            return { activeTabId: existing.id };
          }
          const newTab: WorkspaceTab = {
            ...incoming,
            closable: incoming.closable ?? true,
            tabState: incoming.tabState ?? {},
          };
          return {
            tabs: [...state.tabs, newTab],
            activeTabId: newTab.id,
          };
        }),

      closeTab: (id) => {
        const state = get();
        const target = state.tabs.find((t) => t.id === id);
        if (!target || target.pinned || target.closable === false) {
          return state.activeTabId;
        }
        const idx = state.tabs.findIndex((t) => t.id === id);
        const nextTabs = state.tabs.filter((t) => t.id !== id);
        let nextActive = state.activeTabId;
        if (state.activeTabId === id) {
          const fallback = nextTabs[idx - 1] ?? nextTabs[0] ?? null;
          nextActive = fallback ? fallback.id : null;
        }
        set({ tabs: nextTabs, activeTabId: nextActive });
        return nextActive;
      },

      setActiveTab: (id) => set({ activeTabId: id }),

      togglePinTab: (id) =>
        set((state) => {
          const updated = state.tabs.map((t) =>
            t.id === id ? { ...t, pinned: !t.pinned } : t
          );
          // Keep pinned tabs grouped to the left for browser-like ergonomics
          const pinned = updated.filter((t) => t.pinned);
          const unpinned = updated.filter((t) => !t.pinned);
          return { tabs: [...pinned, ...unpinned] };
        }),

      reorderTabs: (fromIndex, toIndex) =>
        set((state) => {
          if (
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= state.tabs.length ||
            toIndex >= state.tabs.length ||
            fromIndex === toIndex
          ) {
            return state;
          }
          const copy = [...state.tabs];
          const [moved] = copy.splice(fromIndex, 1);
          copy.splice(toIndex, 0, moved);
          return { tabs: copy };
        }),

      setTabDirty: (id, dirty) =>
        set((state) => ({
          tabs: state.tabs.map((t) => (t.id === id ? { ...t, dirty } : t)),
        })),

      setTabState: (id, patch) =>
        set((state) => ({
          tabs: state.tabs.map((t) =>
            t.id === id ? { ...t, tabState: { ...t.tabState, ...patch } } : t
          ),
        })),

      closeOtherTabs: (id) =>
        set((state) => ({
          tabs: state.tabs.filter((t) => t.id === id || t.pinned || t.closable === false),
          activeTabId: id,
        })),

      closeAllUnpinned: () =>
        set((state) => {
          const remaining = state.tabs.filter((t) => t.pinned || t.closable === false);
          const stillActive = remaining.some((t) => t.id === state.activeTabId);
          return {
            tabs: remaining,
            activeTabId: stillActive ? state.activeTabId : (remaining[0]?.id ?? null),
          };
        }),

      activateAdjacentTab: (direction) => {
        const { tabs, activeTabId } = get();
        if (tabs.length <= 1) return activeTabId;
        const idx = tabs.findIndex((t) => t.id === activeTabId);
        const nextIdx = (idx + direction + tabs.length) % tabs.length;
        const nextId = tabs[nextIdx].id;
        set({ activeTabId: nextId });
        return nextId;
      },
    }),
    {
      name: APP_CONFIG.storageKeys.navMode,
    }
  )
);
