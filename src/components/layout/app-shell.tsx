'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { findNavItemByPath } from '@/config/navigation';
import { useNavigationStore } from '@/store/navigation-store';
import { useWorkspaceShortcuts } from '@/hooks/use-workspace-shortcuts';
import { Header } from './header';
import { TabStrip } from './tab-strip';
import { Breadcrumbs } from './breadcrumbs';
import { Sidebar } from './sidebar';
import { CommandPalette } from './command-palette';
import { NavModeModal } from './nav-mode-modal';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { navMode, tabs, activeTabId, openTab } = useNavigationStore();
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [tabViews, setTabViews] = React.useState<Record<string, React.ReactNode>>({});

  useWorkspaceShortcuts({
    onOpenCommandPalette: () => setPaletteOpen((prev) => !prev),
  });

  React.useEffect(() => {
    const match = findNavItemByPath(pathname);
    if (match) {
      openTab({
        id: match.href,
        title: match.label,
        href: match.href,
        icon: match.icon,
        pinned: match.href === '/dashboard',
        closable: match.closable ?? match.href !== '/dashboard',
      });
    }
  }, [pathname, openTab]);

  // Keep-alive cache for open tabs in Tab-based mode
  React.useEffect(() => {
    if (navMode !== 'tab') return;
    queueMicrotask(() => {
      setTabViews((prev) => {
        const openHrefs = new Set(tabs.map((t) => t.href));
        const next: Record<string, React.ReactNode> = {};
        for (const [href, node] of Object.entries(prev)) {
          if (openHrefs.has(href)) {
            next[href] = node;
          }
        }
        next[pathname] = children;
        return next;
      });
    });
  }, [navMode, pathname, children, tabs]);

  const activeKey = activeTabId ?? pathname;

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[var(--bg-secondary)]">
      <Header onOpenCommandPalette={() => setPaletteOpen(true)} />
      <TabStrip />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto bg-[var(--bg-secondary)] p-4 sm:p-6">
          <div className="mx-auto max-w-[1440px] flex flex-col gap-4">
            <Breadcrumbs />

            {navMode === 'tab' ? (
              <div>
                {Object.entries(tabViews).map(([href, content]) => (
                  <div
                    key={href}
                    style={{ display: activeKey === href ? 'block' : 'none' }}
                  >
                    {content}
                  </div>
                ))}
                {!tabViews[activeKey] && children}
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <NavModeModal />
    </div>
  );
}
