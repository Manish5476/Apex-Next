export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: string;
  section: string;
  badge?: string;
  closable?: boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export interface BreadcrumbItem {
  label: string;
  href: string;
}

/**
 * Single source of truth for BOTH Route-based and Tab-based navigation modes.
 * Future modules only need to register their route entry here.
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        href: '/dashboard',
        icon: 'LayoutDashboard',
        section: 'Overview',
        closable: false,
      },
      {
        id: 'ui-kit',
        label: 'UI Kit',
        href: '/ui-kit',
        icon: 'Palette',
        section: 'Overview',
        badge: 'Core',
      },
    ],
  },
  {
    title: 'CRM & Sales',
    items: [
      { id: 'customers', label: 'Customers', href: '/customers', icon: 'Users', section: 'CRM & Sales' },
      { id: 'products', label: 'Products', href: '/products', icon: 'Package', section: 'CRM & Sales' },
      { id: 'invoices', label: 'Invoices', href: '/invoices', icon: 'FileText', section: 'CRM & Sales' },
    ],
  },
  {
    title: 'People & Operations',
    items: [
      {
        id: 'organizations',
        label: 'Organizations',
        href: '/organizations',
        icon: 'Building2',
        section: 'People & Operations',
      },
      {
        id: 'employees',
        label: 'Employees (HRMS)',
        href: '/employees',
        icon: 'UserCheck',
        section: 'People & Operations',
      },
      {
        id: 'accounting',
        label: 'Accounting',
        href: '/accounting',
        icon: 'Wallet',
        section: 'People & Operations',
      },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'roles', label: 'Roles & Permissions', href: '/roles', icon: 'ShieldCheck', section: 'System' },
      { id: 'settings', label: 'Settings', href: '/settings', icon: 'Settings', section: 'System' },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);

export function findNavItemByPath(pathname: string): NavItem | undefined {
  return ALL_NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
}

export function getBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const matched = findNavItemByPath(pathname);
  if (!matched) {
    return [{ label: 'Home', href: '/dashboard' }];
  }
  const crumbs: BreadcrumbItem[] = [{ label: 'Home', href: '/dashboard' }];
  if (matched.href !== '/dashboard') {
    crumbs.push({ label: matched.section, href: matched.href });
    crumbs.push({ label: matched.label, href: matched.href });
  } else {
    crumbs.push({ label: 'Dashboard', href: '/dashboard' });
  }
  return crumbs;
}
