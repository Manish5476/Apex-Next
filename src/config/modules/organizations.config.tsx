'use client';

import type { ICellRendererParams } from 'ag-grid-community';
import { z } from 'zod';
import type { FormFieldConfig } from '@/components/form';
import { Avatar, AvatarFallback, Badge } from '@/components/ui';
import { getInitials } from '@/lib/utils';
import type { GridColumnSchema } from '@/types';
import type { Organization } from '@/types/organization';

export const ORGANIZATION_COLUMNS: GridColumnSchema<Organization>[] = [
  {
    field: 'name',
    headerName: 'Organization',
    minWidth: 230,
    flex: 1.5,
    pinned: 'left',
    cellRenderer: (params: ICellRendererParams<Organization>) => {
      const org = params.data;
      if (!org) return null;
      return (
        <div className="flex h-full items-center gap-2.5">
          <Avatar className="h-7 w-7 shrink-0">
            <AvatarFallback className="text-[10px]">{getInitials(org.name)}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col leading-tight min-w-0">
            <span className="truncate font-semibold text-xs text-[var(--text-primary)]">
              {org.name}
            </span>
            <span className="truncate text-[11px] font-mono text-[var(--text-tertiary)]">
              {org.uniqueShopId}
            </span>
          </div>
        </div>
      );
    },
  },
  {
    field: 'primaryEmail',
    headerName: 'Primary Email',
    minWidth: 190,
    flex: 1.2,
  },
  {
    field: 'primaryPhone',
    headerName: 'Phone',
    width: 145,
  },
  {
    field: 'gstNumber',
    headerName: 'GSTIN',
    width: 155,
    valueFormatter: (p) => (p.value ? String(p.value) : '—'),
  },
  {
    field: 'slug',
    headerName: 'Slug',
    width: 130,
    cellRenderer: (params: ICellRendererParams<Organization>) => {
      const slug = params.data?.slug;
      return slug ? (
        <span className="font-mono text-xs text-[var(--text-secondary)]">{slug}</span>
      ) : (
        <span className="text-[var(--text-tertiary)]">—</span>
      );
    },
  },
  {
    field: 'address',
    headerName: 'Country',
    width: 115,
    sortable: false,
    filterable: false,
    cellRenderer: (params: ICellRendererParams<Organization>) => {
      const addr = params.data?.address;
      const text = [addr?.city, addr?.country].filter(Boolean).join(', ') || '—';
      return <span className="text-xs text-[var(--text-secondary)]">{text}</span>;
    },
  },
  {
    field: 'settings',
    headerName: 'Currency / FY',
    width: 145,
    sortable: false,
    filterable: false,
    cellRenderer: (params: ICellRendererParams<Organization>) => {
      const s = params.data?.settings;
      if (!s?.currency) return <span className="text-[var(--text-tertiary)]">—</span>;
      return (
        <Badge variant="outline" className="font-mono text-[11px]">
          {s.currency} · {s.financialYearStart || 'April'}
        </Badge>
      );
    },
  },
  {
    field: 'branches',
    headerName: 'Branches',
    width: 105,
    sortable: false,
    filterable: false,
    cellRenderer: (params: ICellRendererParams<Organization>) => {
      return <Badge variant="secondary">{params.data?.branches?.length ?? 0}</Badge>;
    },
  },
  {
    field: 'whatsappWallet',
    headerName: 'WA Credits',
    width: 115,
    sortable: false,
    filterable: false,
    cellRenderer: (params: ICellRendererParams<Organization>) => {
      return (
        <span className="tabular-nums text-xs font-medium">
          {params.data?.whatsappWallet?.credits ?? 0}
        </span>
      );
    },
  },
  {
    field: 'isActive',
    headerName: 'Status',
    width: 120,
    editable: false,
    cellRenderer: (params: ICellRendererParams<Organization>) => {
      const active = Boolean(params.value);
      return (
        <Badge variant={active ? 'success' : 'secondary'}>
          {active ? 'Active' : 'Inactive'}
        </Badge>
      );
    },
  },
  {
    field: 'createdAt',
    headerName: 'Created',
    width: 130,
    editable: false,
    filterType: 'date',
    valueFormatter: (p) => (p.value ? new Date(String(p.value)).toLocaleDateString() : '—'),
  },
];

export const createOrganizationFormSchema = z.object({
  organizationName: z.string().min(2, 'Organization name must be at least 2 characters').max(100),
  uniqueShopId: z.string().min(2, 'Shop ID must be at least 2 characters').max(30).optional(),
  primaryEmail: z.string().email('Enter a valid email').optional().or(z.literal('')),
  primaryPhone: z.string().min(6, 'Phone must be at least 6 characters').optional().or(z.literal('')),
  gstNumber: z.string().optional(),
  ownerName: z.string().min(2, 'Owner name is required').max(100),
  ownerEmail: z.string().email('Valid owner email is required'),
  ownerPassword: z.string().min(8, 'Owner password must be at least 8 characters'),
});

export type CreateOrganizationFormValues = z.infer<typeof createOrganizationFormSchema>;

export const ORGANIZATION_CREATE_FIELDS: FormFieldConfig<CreateOrganizationFormValues>[] = [
  {
    name: 'organizationName',
    label: 'Organization Name',
    type: 'text',
    placeholder: 'Apex Global Enterprises',
    required: true,
  },
  {
    name: 'uniqueShopId',
    label: 'Unique Shop / Org ID',
    type: 'text',
    placeholder: 'APEX01',
  },
  {
    name: 'primaryEmail',
    label: 'Primary Email',
    type: 'email',
    placeholder: 'contact@apexglobal.com',
  },
  {
    name: 'primaryPhone',
    label: 'Primary Phone',
    type: 'text',
    placeholder: '+91 98765 43210',
  },
  {
    name: 'gstNumber',
    label: 'GSTIN',
    type: 'text',
    placeholder: '22AAAAA0000A1Z5',
    colSpan: 2,
  },
  {
    name: 'ownerName',
    label: 'Owner Full Name',
    type: 'text',
    placeholder: 'Jordan Taylor',
    required: true,
  },
  {
    name: 'ownerEmail',
    label: 'Owner Email',
    type: 'email',
    placeholder: 'owner@apexglobal.com',
    required: true,
  },
  {
    name: 'ownerPassword',
    label: 'Owner Initial Password',
    type: 'password',
    placeholder: 'Minimum 8 characters',
    required: true,
    colSpan: 2,
  },
];

export const updateOrganizationFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  uniqueShopId: z.string().min(2).max(30).optional(),
  primaryEmail: z.string().email('Enter a valid email').optional().or(z.literal('')),
  primaryPhone: z.string().min(6).optional().or(z.literal('')),
  gstNumber: z.string().optional(),
});

export type UpdateOrganizationFormValues = z.infer<typeof updateOrganizationFormSchema>;

export const ORGANIZATION_UPDATE_FIELDS: FormFieldConfig<UpdateOrganizationFormValues>[] = [
  {
    name: 'name',
    label: 'Organization Name',
    type: 'text',
    required: true,
  },
  {
    name: 'uniqueShopId',
    label: 'Unique Shop / Org ID',
    type: 'text',
  },
  {
    name: 'primaryEmail',
    label: 'Primary Email',
    type: 'email',
  },
  {
    name: 'primaryPhone',
    label: 'Primary Phone',
    type: 'text',
  },
  {
    name: 'gstNumber',
    label: 'GSTIN',
    type: 'text',
    colSpan: 2,
  },
];
