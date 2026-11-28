'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { APP_CONFIG } from '@/config/app.config';
import type { ResolvedTheme, ThemeMode } from '@/config/design-tokens';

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
      toggleMode: () =>
        set((s) => ({
          mode: s.mode === 'dark' ? 'light' : 'dark',
        })),
      toggleSidebarPinned: () => set((s) => ({ sidebarPinned: !s.sidebarPinned })),
      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
    }),
    {
      name: APP_CONFIG.storageKeys.theme,
      partialize: (s) => ({ mode: s.mode, sidebarPinned: s.sidebarPinned }),
    }
  )
);

/** Resolves `'system'` against `prefers-color-scheme`. */
export function resolveThemeMode(mode: ThemeMode): ResolvedTheme {
  if (mode !== 'system') return mode;
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
