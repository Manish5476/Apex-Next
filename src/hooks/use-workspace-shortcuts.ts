'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useNavigationStore } from '@/store/navigation-store';

interface UseWorkspaceShortcutsOptions {
  onOpenCommandPalette: () => void;
}

/**
 * Registers global & tab-workspace keyboard shortcuts:
 * - Ctrl+K / Cmd+K: Open Command Palette
 * - Alt+W: Close active tab (Tab mode)
 * - Alt+P: Pin/Unpin active tab (Tab mode)
 * - Alt+ArrowRight / Alt+ArrowLeft: Switch next/previous tab (Tab mode)
 * - Alt+1..9: Jump to tab 1..9 (Tab mode)
 */
export function useWorkspaceShortcuts({ onOpenCommandPalette }: UseWorkspaceShortcutsOptions) {
  const router = useRouter();

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenCommandPalette();
        return;
      }

      const state = useNavigationStore.getState();
      if (state.navMode !== 'tab') return;

      if (e.altKey && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        if (!state.activeTabId) return;
        const nextId = state.closeTab(state.activeTabId);
        if (nextId) {
          const target = useNavigationStore.getState().tabs.find((t) => t.id === nextId);
          if (target) router.push(target.href);
        }
        return;
      }

      if (e.altKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        if (state.activeTabId) state.togglePinTab(state.activeTabId);
        return;
      }

      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        const nextId = state.activateAdjacentTab(1);
        const target = useNavigationStore.getState().tabs.find((t) => t.id === nextId);
        if (target) router.push(target.href);
        return;
      }

      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        const prevId = state.activateAdjacentTab(-1);
        const target = useNavigationStore.getState().tabs.find((t) => t.id === prevId);
        if (target) router.push(target.href);
        return;
      }

      if (e.altKey && /^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const target = state.tabs[idx];
        if (target) {
          e.preventDefault();
          state.setActiveTab(target.id);
          router.push(target.href);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenCommandPalette, router]);
}
