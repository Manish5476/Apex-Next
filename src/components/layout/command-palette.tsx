'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowRight } from 'lucide-react';
import { ALL_NAV_ITEMS, type NavItem } from '@/config/navigation';
import { useNavigationStore } from '@/store/navigation-store';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const { navMode, openTab } = useNavigationStore();
  const [query, setQuery] = React.useState('');

  const filtered = ALL_NAV_ITEMS.filter(
    (item) =>
      item.label.toLowerCase().includes(query.toLowerCase()) ||
      item.href.toLowerCase().includes(query.toLowerCase())
  );

  const navigate = (item: NavItem) => {
    onOpenChange(false);
    setQuery('');
    if (navMode === 'tab') {
      openTab({
        id: item.href,
        title: item.label,
        href: item.href,
        icon: item.icon,
        pinned: item.href === '/dashboard',
        closable: item.closable ?? item.href !== '/dashboard',
      });
    }
    router.push(item.href);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 overflow-hidden max-w-lg gap-0">
        <DialogTitle className="sr-only">Quick Navigation</DialogTitle>
        <div className="flex items-center gap-2.5 border-b border-[var(--border-primary)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-tertiary)] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module or page..."
            autoFocus
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
          />
        </div>
        <div className="max-h-72 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-tertiary)]">
              No matching routes found.
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <span className="font-medium">{item.label}</span>
                <span className="flex items-center gap-1.5 text-xs text-[var(--text-tertiary)]">
                  <span>{item.href}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
