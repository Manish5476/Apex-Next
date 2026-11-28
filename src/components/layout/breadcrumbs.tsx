'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Home } from 'lucide-react';
import { getBreadcrumbs } from '@/config/navigation';
import { useNavigationStore } from '@/store/navigation-store';

export function Breadcrumbs() {
  const pathname = usePathname();
  const { navMode, tabs, activeTabId } = useNavigationStore();

  const activeTab = tabs.find((t) => t.id === activeTabId);
  const currentPath = navMode === 'tab' && activeTab ? activeTab.href : pathname;
  const crumbs = getBreadcrumbs(currentPath);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[var(--text-tertiary)]">
      {crumbs.map((crumb, idx) => {
        const isLast = idx === crumbs.length - 1;
        return (
          <span key={`${crumb.href}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx === 0 && <Home className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />}
            {isLast ? (
              <span className="font-semibold text-[var(--text-primary)]">{crumb.label}</span>
            ) : (
              <Link
                href={crumb.href}
                className="hover:text-[var(--text-primary)] transition-colors"
              >
                {crumb.label}
              </Link>
            )}
            {!isLast && <ChevronRight className="h-3.5 w-3.5 opacity-60" />}
          </span>
        );
      })}
    </nav>
  );
}
