'use client';

import * as React from 'react';
import { Route, AppWindow } from 'lucide-react';
import { useNavigationStore, type NavigationMode } from '@/store/navigation-store';
import { cn } from '@/lib/utils';

export function NavModeSwitcher() {
  const { navMode, setNavMode } = useNavigationStore();

  const handleSelect = (mode: NavigationMode) => {
    setNavMode(mode);
  };

  return (
    <div
      role="group"
      aria-label="Navigation mode"
      className="inline-flex items-center rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-0.5"
    >
      <button
        type="button"
        onClick={() => handleSelect('route')}
        title="Route-based navigation"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer',
          navMode === 'route'
            ? 'bg-[var(--bg-primary)] text-[var(--accent-primary)] shadow-2xs'
            : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
        )}
      >
        <Route className="h-3.5 w-3.5" />
        <span className="hidden xl:inline">Routes</span>
      </button>
      <button
        type="button"
        onClick={() => handleSelect('tab')}
        title="Tab-based workspace"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer',
          navMode === 'tab'
            ? 'bg-[var(--bg-primary)] text-[var(--accent-primary)] shadow-2xs'
            : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
        )}
      >
        <AppWindow className="h-3.5 w-3.5" />
        <span className="hidden xl:inline">Tabs</span>
      </button>
    </div>
  );
}
