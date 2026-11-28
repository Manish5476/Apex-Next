'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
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
  type LucideIcon,
} from 'lucide-react';
import { NAV_SECTIONS, type NavItem } from '@/config/navigation';
import { useThemeStore } from '@/store/theme-store';
import { useNavigationStore } from '@/store/navigation-store';
import { Badge } from '@/components/ui';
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

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarPinned, mobileSidebarOpen, setMobileSidebarOpen } = useThemeStore();
  const { navMode, activeTabId, openTab } = useNavigationStore();

  const handleNavigate = (item: NavItem) => {
    setMobileSidebarOpen(false);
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

  const navContent = (
    <div className="flex h-full flex-col gap-5 overflow-y-auto px-3 py-4">
      {NAV_SECTIONS.map((section) => (
        <div key={section.title} className="flex flex-col gap-1">
          <div className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
            {section.title}
          </div>
          {section.items.map((item) => {
            const Icon = ICON_MAP[item.icon] || FileText;
            const active =
              navMode === 'tab'
                ? activeTabId === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item)}
                className={cn(
                  'relative group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-all duration-150 cursor-pointer',
                  active
                    ? 'bg-[color-mix(in_srgb,var(--accent-primary)_10%,transparent)] text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
                )}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[var(--accent-primary)]"
                  />
                )}
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0 transition-colors',
                      active
                        ? 'text-[var(--accent-primary)]'
                        : 'text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)]'
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <Badge variant={active ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0">
                    {item.badge}
                  </Badge>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 border-r border-[var(--border-primary)] bg-[var(--bg-primary)] transition-all duration-200 overflow-hidden',
          sidebarPinned ? 'w-60' : 'w-0 border-r-0'
        )}
      >
        {navContent}
      </aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-2xl">
            <div className="flex h-[58px] items-center justify-between border-b border-[var(--border-primary)] px-4">
              <span className="text-sm font-bold text-[var(--text-primary)]">Navigation</span>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-[var(--text-tertiary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
