'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark';

interface ThemeState {
  mode: ThemeMode;
  sidebarPinned: boolean;
  mobileSidebarOpen: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  toggleSidebarPinned: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'light',
      sidebarPinned: true,
      mobileSidebarOpen: false,
      setMode: (mode) => set({ mode }),
      toggleMode: () => set((s) => ({ mode: s.mode === 'light' ? 'dark' : 'light' })),
      toggleSidebarPinned: () => set((s) => ({ sidebarPinned: !s.sidebarPinned })),
      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
    }),
    {
      name: 'apex-next-theme',
      partialize: (s) => ({ mode: s.mode, sidebarPinned: s.sidebarPinned }),
    }
  )
);
