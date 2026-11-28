import { z } from 'zod';

export const masterRecordSchema = z.object({
  id: z.string(),
  _id: z.string().optional(),
  organizationId: z.string().optional(),
  type: z.string().optional(),
  name: z.string().optional(),
  title: z.string().optional(),
  label: z.string().optional(),
  code: z.string().nullable().optional(),
  slug: z.string().optional(),
  description: z.string().nullable().optional(),
  parentId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  isLocked: z.boolean().optional(),
  lockedBy: z.string().nullable().optional(),
  lockedAt: z.string().nullable().optional(),
  recordVersion: z.number().optional(),
  updatedAt: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
}).passthrough();

export type MasterRecord = z.infer<typeof masterRecordSchema>;

export type MasterScope = 'org' | 'global';

export interface MasterCategoryConfig {
  key: string;
  label: string;
  source: 'fw_master' | 'dropdown' | 'master_types';
  endpoint: string;
  scope: MasterScope;
  cache: boolean;
  preloadForProduct?: boolean;
  dependsOn?: string[];
  permissions?: string[];
  leanFields?: string[];
  schema: z.ZodType<MasterRecord>;
}

/**
 * Single registry driving ALL master & lookup categories.
 * - `cache: false` categories are NEVER written to IndexedDB (live-only).
 * - `preloadForProduct: true` categories are preloaded in dependency order after login.
 */
export const MASTER_REGISTRY: Record<string, MasterCategoryConfig> = {
  // Reference Master (Phase 3 primary)
  category: {
    key: 'category',
    label: 'Categories',
    source: 'fw_master',
    endpoint: '/master',
    scope: 'org',
    cache: true,
    preloadForProduct: true,
    permissions: ['master.read', 'inventory.read'],
    schema: masterRecordSchema,
  },
  sub_category: {
    key: 'sub_category',
    label: 'Sub-Categories',
    source: 'fw_master',
    endpoint: '/master',
    scope: 'org',
    cache: true,
    preloadForProduct: true,
    dependsOn: ['category'],
    permissions: ['master.read', 'inventory.read'],
    schema: masterRecordSchema,
  },
  brand: {
    key: 'brand',
    label: 'Brands',
    source: 'fw_master',
    endpoint: '/master',
    scope: 'org',
    cache: true,
    preloadForProduct: true,
    permissions: ['master.read', 'inventory.read'],
    schema: masterRecordSchema,
  },
  unit: {
    key: 'unit',
    label: 'Units',
    source: 'fw_master',
    endpoint: '/master',
    scope: 'org',
    cache: true,
    preloadForProduct: true,
    permissions: ['master.read', 'inventory.read'],
    schema: masterRecordSchema,
  },
  tax_rate: {
    key: 'tax_rate',
    label: 'Tax Rates',
    source: 'fw_master',
    endpoint: '/master',
    scope: 'org',
    cache: true,
    preloadForProduct: true,
    permissions: ['master.read', 'inventory.read'],
    schema: masterRecordSchema,
  },
  warranty_plan: {
    key: 'warranty_plan',
    label: 'Warranty Plans',
    source: 'fw_master',
    endpoint: '/master',
    scope: 'org',
    cache: true,
    preloadForProduct: true,
    permissions: ['master.read', 'inventory.read'],
    schema: masterRecordSchema,
  },
  product_condition: {
    key: 'product_condition',
    label: 'Product Conditions',
    source: 'fw_master',
    endpoint: '/master',
    scope: 'org',
    cache: true,
    preloadForProduct: true,
    permissions: ['master.read', 'inventory.read'],
    schema: masterRecordSchema,
  },
  tag: {
    key: 'tag',
    label: 'Tags',
    source: 'fw_master',
    endpoint: '/master',
    scope: 'org',
    cache: true,
    preloadForProduct: true,
    permissions: ['master.read', 'inventory.read'],
    schema: masterRecordSchema,
  },
  department: {
    key: 'department',
    label: 'Master Departments',
    source: 'fw_master',
    endpoint: '/master',
    scope: 'org',
    cache: true,
    permissions: ['master.read'],
    schema: masterRecordSchema,
  },
  supplier_category: {
    key: 'supplier_category',
    label: 'Supplier Categories',
    source: 'fw_master',
    endpoint: '/master',
    scope: 'org',
    cache: true,
    permissions: ['master.read'],
    schema: masterRecordSchema,
  },

  // Global Master Types
  master_types: {
    key: 'master_types',
    label: 'Master Types',
    source: 'master_types',
    endpoint: '/master-types',
    scope: 'global',
    cache: true,
    schema: masterRecordSchema,
  },

  // Org-scoped cacheable domain dropdowns
  branches: {
    key: 'branches',
    label: 'Branches',
    source: 'dropdown',
    endpoint: '/dropdowns/branches',
    scope: 'org',
    cache: true,
    preloadForProduct: true,
    schema: masterRecordSchema,
  },
  roles: {
    key: 'roles',
    label: 'Roles',
    source: 'dropdown',
    endpoint: '/dropdowns/roles',
    scope: 'org',
    cache: true,
    leanFields: ['id', '_id', 'name', 'label', 'value'],
    schema: masterRecordSchema,
  },
  departments: {
    key: 'departments',
    label: 'HRMS Departments',
    source: 'dropdown',
    endpoint: '/dropdowns/departments',
    scope: 'org',
    cache: true,
    permissions: ['hrms.employee.read', 'hrms.read'],
    schema: masterRecordSchema,
  },
  designations: {
    key: 'designations',
    label: 'Designations',
    source: 'dropdown',
    endpoint: '/dropdowns/designations',
    scope: 'org',
    cache: true,
    permissions: ['hrms.employee.read', 'hrms.read'],
    schema: masterRecordSchema,
  },
  shifts: {
    key: 'shifts',
    label: 'Shifts',
    source: 'dropdown',
    endpoint: '/dropdowns/shifts',
    scope: 'org',
    cache: true,
    permissions: ['hrms.employee.read', 'hrms.read'],
    schema: masterRecordSchema,
  },
  holidays: {
    key: 'holidays',
    label: 'Holidays',
    source: 'dropdown',
    endpoint: '/dropdowns/holidays',
    scope: 'org',
    cache: true,
    permissions: ['hrms.employee.read', 'hrms.read'],
    schema: masterRecordSchema,
  },
  products: {
    key: 'products',
    label: 'Products (Lean)',
    source: 'dropdown',
    endpoint: '/dropdowns/products',
    scope: 'org',
    cache: true,
    leanFields: ['id', '_id', 'name', 'sku', 'sellingPrice', 'category', 'brand', 'unit', 'taxRate', 'isActive'],
    permissions: ['inventory.read'],
    schema: masterRecordSchema,
  },

  // Live-only (cache: false) — financial, balances, or sensitive PII
  users: { key: 'users', label: 'Users', source: 'dropdown', endpoint: '/dropdowns/users', scope: 'org', cache: false, schema: masterRecordSchema },
  customers: { key: 'customers', label: 'Customers', source: 'dropdown', endpoint: '/dropdowns/customers', scope: 'org', cache: false, schema: masterRecordSchema },
  suppliers: { key: 'suppliers', label: 'Suppliers', source: 'dropdown', endpoint: '/dropdowns/suppliers', scope: 'org', cache: false, schema: masterRecordSchema },
  accounts: { key: 'accounts', label: 'Accounts', source: 'dropdown', endpoint: '/dropdowns/accounts', scope: 'org', cache: false, schema: masterRecordSchema },
  invoices: { key: 'invoices', label: 'Invoices', source: 'dropdown', endpoint: '/dropdowns/invoices', scope: 'org', cache: false, schema: masterRecordSchema },
  payments: { key: 'payments', label: 'Payments', source: 'dropdown', endpoint: '/dropdowns/payments', scope: 'org', cache: false, schema: masterRecordSchema },
  emis: { key: 'emis', label: 'EMIs', source: 'dropdown', endpoint: '/dropdowns/emis', scope: 'org', cache: false, schema: masterRecordSchema },
  purchases: { key: 'purchases', label: 'Purchases', source: 'dropdown', endpoint: '/dropdowns/purchases', scope: 'org', cache: false, schema: masterRecordSchema },
  sales: { key: 'sales', label: 'Sales', source: 'dropdown', endpoint: '/dropdowns/sales', scope: 'org', cache: false, schema: masterRecordSchema },
  'sales-returns': { key: 'sales-returns', label: 'Sales Returns', source: 'dropdown', endpoint: '/dropdowns/sales-returns', scope: 'org', cache: false, schema: masterRecordSchema },
  'purchase-returns': { key: 'purchase-returns', label: 'Purchase Returns', source: 'dropdown', endpoint: '/dropdowns/purchase-returns', scope: 'org', cache: false, schema: masterRecordSchema },
};

export function getMasterCategoryConfig(category: string): MasterCategoryConfig {
  const key = category.toLowerCase().trim();
  if (MASTER_REGISTRY[key]) {
    return MASTER_REGISTRY[key];
  }
  return {
    key,
    label: key,
    source: 'fw_master',
    endpoint: '/master',
    scope: 'org',
    cache: true,
    schema: masterRecordSchema,
  };
}

/**
 * Returns product-creation preload categories sorted topologically by `dependsOn`.
 */
export function getPreloadCategoriesInOrder(): MasterCategoryConfig[] {
  const configs = Object.values(MASTER_REGISTRY).filter((c) => c.cache && c.preloadForProduct);
  const visited = new Set<string>();
  const ordered: MasterCategoryConfig[] = [];

  const visit = (cfg: MasterCategoryConfig) => {
    if (visited.has(cfg.key)) return;
    visited.add(cfg.key);
    for (const dep of cfg.dependsOn ?? []) {
      const depCfg = MASTER_REGISTRY[dep];
      if (depCfg) visit(depCfg);
    }
    ordered.push(cfg);
  };

  configs.forEach(visit);
  return ordered;
}
