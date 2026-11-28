'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Palette,
  Building2,
  Users,
  Package,
  FileText,
  UserCheck,
  Wallet,
  ShieldCheck,
  Settings,
  X,
  Pin,
  PinOff,
  ChevronLeft,
  ChevronRight,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { useNavigationStore } from '@/store/navigation-store';
import { cn } from '@/lib/utils';

const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  Palette,
  Building2,
  Users,
  Package,
  FileText,
  UserCheck,
  Wallet,
  ShieldCheck,
  Settings,
};

export function TabStrip() {
  const router = useRouter();
  const {
    navMode,
    tabs,
    activeTabId,
    setActiveTab,
    closeTab,
    togglePinTab,
    reorderTabs,
    closeAllUnpinned,
  } = useNavigationStore();

  const viewportRef = React.useRef<HTMLDivElement>(null);
  const [dragIndex, setDragIndex] = React.useState<number | null>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const checkScroll = React.useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  React.useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [tabs.length, checkScroll]);

  if (navMode !== 'tab' || tabs.length === 0) return null;

  const scrollBy = (delta: number) => {
    viewportRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleTabClick = (id: string, href: string) => {
    setActiveTab(id);
    router.push(href);
  };

  const handleClose = (e: React.SyntheticEvent, id: string) => {
    e.stopPropagation();
    const nextId = closeTab(id);
    if (nextId) {
      const target = useNavigationStore.getState().tabs.find((t) => t.id === nextId);
      if (target) router.push(target.href);
    }
  };

  return (
    <div className="border-b border-[var(--border-primary)] bg-[var(--bg-primary)] px-4 py-1.5">
      <nav
        aria-label="Workspace tabs"
        className="flex items-center h-10 w-full min-w-0 rounded-xl border border-[var(--border-primary)] bg-[color-mix(in_srgb,var(--bg-secondary)_70%,transparent)] px-1.5 gap-1 select-none"
      >
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollBy(-180)}
            aria-label="Scroll tabs left"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        )}

        <div
          ref={viewportRef}
          onScroll={checkScroll}
          className="flex flex-1 min-w-0 items-center gap-1 overflow-x-auto no-scrollbar py-1"
        >
          {tabs.map((tab, index) => {
            const isActive = tab.id === activeTabId;
            const Icon = (tab.icon && ICON_MAP[tab.icon]) || FileText;

            return (
              <div
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                tabIndex={0}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== index) {
                    reorderTabs(dragIndex, index);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                onMouseDown={(e) => {
                  if (e.button === 1 && tab.closable !== false && !tab.pinned) {
                    e.preventDefault();
                    handleClose(e, tab.id);
                  }
                }}
                onClick={() => handleTabClick(tab.id, tab.href)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTabClick(tab.id, tab.href);
                  }
                }}
                className={cn(
                  'group relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 text-xs font-medium transition-all duration-150 max-w-[220px]',
                  isActive
                    ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] font-semibold border border-[var(--border-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] border border-transparent hover:bg-[color-mix(in_srgb,var(--bg-primary)_60%,transparent)] hover:text-[var(--text-primary)]',
                  dragIndex === index && 'opacity-50'
                )}
              >
                <Icon
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 transition-colors',
                    isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-tertiary)]'
                  )}
                />
                <span className="truncate">{tab.title}</span>

                {tab.dirty && (
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.7)]"
                    title="Unsaved changes"
                  />
                )}

                {tab.closable !== false && (
                  <button
                    type="button"
                    title={tab.pinned ? 'Unpin tab' : 'Pin tab'}
                    aria-label={tab.pinned ? `Unpin ${tab.title}` : `Pin ${tab.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePinTab(tab.id);
                    }}
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded text-[var(--text-tertiary)] transition-opacity hover:text-[var(--accent-primary)] cursor-pointer',
                      tab.pinned
                        ? 'opacity-90 text-[var(--accent-primary)]'
                        : 'opacity-0 group-hover:opacity-70 group-hover:hover:opacity-100'
                    )}
                  >
                    {tab.pinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
                  </button>
                )}

                {tab.closable !== false && !tab.pinned && (
                  <button
                    type="button"
                    aria-label={`Close ${tab.title}`}
                    onClick={(e) => handleClose(e, tab.id)}
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[var(--text-tertiary)] transition-all hover:bg-red-500/15 hover:text-red-500 cursor-pointer',
                      isActive ? 'opacity-70 hover:opacity-100' : 'opacity-0 group-hover:opacity-70 group-hover:hover:opacity-100'
                    )}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}

                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-[12%] right-[12%] h-[2px] rounded-t-full bg-[image:var(--accent-gradient)]"
                  />
                )}
              </div>
            );
          })}
        </div>

        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollBy(180)}
            aria-label="Scroll tabs right"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}

        {tabs.some((t) => t.closable !== false && !t.pinned) && (
          <button
            type="button"
            onClick={() => {
              closeAllUnpinned();
              const first = useNavigationStore.getState().tabs[0];
              if (first) router.push(first.href);
            }}
            title="Close all unpinned tabs"
            aria-label="Close all unpinned tabs"
            className="ml-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-tertiary)] hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer"
          >
            <XCircle className="h-3.5 w-3.5" />
          </button>
        )}
      </nav>
    </div>
  );
}
