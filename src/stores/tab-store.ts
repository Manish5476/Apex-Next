'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface WorkspaceTab {
  id: string;
  title: string;
  href: string;
  icon?: string;
  pinned?: boolean;
  dirty?: boolean;
  closable?: boolean;
}

interface TabState {
  tabs: WorkspaceTab[];
  activeTabId: string | null;
  openTab: (tab: Omit<WorkspaceTab, 'closable'> & { closable?: boolean }) => void;
  closeTab: (id: string) => string | null;
  setActiveTab: (id: string) => void;
  togglePin: (id: string) => void;
  closeAllUnpinned: () => void;
}

export const useTabStore = create<TabState>()(
  persist(
    (set, get) => ({
      tabs: [
        {
          id: '/dashboard',
          title: 'Dashboard',
          href: '/dashboard',
          icon: 'LayoutDashboard',
          pinned: true,
          closable: false,
        },
      ],
      activeTabId: '/dashboard',

      openTab: (incoming) =>
        set((state) => {
          const exists = state.tabs.find((t) => t.href === incoming.href);
          if (exists) {
            return { activeTabId: exists.id };
          }
          const newTab: WorkspaceTab = {
            ...incoming,
            closable: incoming.closable ?? true,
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

      togglePin: (id) =>
        set((state) => ({
          tabs: state.tabs.map((t) =>
            t.id === id ? { ...t, pinned: !t.pinned } : t
          ),
        })),

      closeAllUnpinned: () =>
        set((state) => {
          const remaining = state.tabs.filter((t) => t.pinned || t.closable === false);
          const activeStillExists = remaining.some((t) => t.id === state.activeTabId);
          return {
            tabs: remaining,
            activeTabId: activeStillExists ? state.activeTabId : (remaining[0]?.id ?? null),
          };
        }),
    }),
    {
      name: 'apex-next-tabs',
    }
  )
);
