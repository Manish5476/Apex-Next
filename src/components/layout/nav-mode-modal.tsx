'use client';

import * as React from 'react';
import { Route, AppWindow, Check } from 'lucide-react';
import { useNavigationStore, type NavigationMode } from '@/store/navigation-store';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import { cn } from '@/lib/utils';

const emptySubscribe = () => () => {};

export function NavModeModal() {
  const { navMode, hasChosenNavMode, setNavMode } = useNavigationStore();
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [selected, setSelected] = React.useState<NavigationMode>(navMode);

  if (!isClient || hasChosenNavMode) return null;

  const handleConfirm = () => {
    setNavMode(selected);
  };

  return (
    <Dialog open={!hasChosenNavMode} onOpenChange={(open) => !open && setNavMode(selected)}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>How do you want to use the app?</DialogTitle>
          <DialogDescription>
            Choose your preferred workspace navigation style. You can switch anytime from the top header.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 py-2">
          <button
            type="button"
            onClick={() => setSelected('route')}
            className={cn(
              'relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all cursor-pointer',
              selected === 'route'
                ? 'border-[var(--accent-primary)] bg-[color-mix(in_srgb,var(--accent-primary)_8%,transparent)] ring-2 ring-[var(--accent-focus)]'
                : 'border-[var(--border-primary)] bg-[var(--bg-secondary)] hover:border-[var(--border-secondary)]'
            )}
          >
            <div className="flex w-full items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--bg-primary)] text-[var(--accent-primary)] border border-[var(--border-primary)]">
                <Route className="h-4 w-4" />
              </div>
              {selected === 'route' && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </div>
            <div className="font-bold text-sm text-[var(--text-primary)]">Route-based</div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Standard Next.js page routing with clean URLs and browser back/forward history.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelected('tab')}
            className={cn(
              'relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all cursor-pointer',
              selected === 'tab'
                ? 'border-[var(--accent-primary)] bg-[color-mix(in_srgb,var(--accent-primary)_8%,transparent)] ring-2 ring-[var(--accent-focus)]'
                : 'border-[var(--border-primary)] bg-[var(--bg-secondary)] hover:border-[var(--border-secondary)]'
            )}
          >
            <div className="flex w-full items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--bg-primary)] text-[var(--accent-primary)] border border-[var(--border-primary)]">
                <AppWindow className="h-4 w-4" />
              </div>
              {selected === 'tab' && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </div>
            <div className="font-bold text-sm text-[var(--text-primary)]">Tab-based (Browser-like)</div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Open multiple screens as tabs, pin & reorder them, preserve tab state, and use Alt+1..9 shortcuts.
            </p>
          </button>
        </div>

        <DialogFooter>
          <Button variant="gradient" onClick={handleConfirm}>
            Continue with {selected === 'tab' ? 'Tab Workspace' : 'Route Navigation'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
