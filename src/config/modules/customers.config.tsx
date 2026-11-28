'use client';

import type { ICellRendererParams } from 'ag-grid-community';
import { z } from 'zod';
import type { FormFieldConfig } from '@/components/form';
import { Avatar, AvatarFallback, Badge } from '@/components/ui';
import { formatCurrency, getInitials } from '@/lib/utils';
import type { GridColumnSchema } from '@/types';
import type { Customer, CustomerStatus, CustomerType } from '@/types/customer';

const STATUS_BADGE: Record<
  CustomerStatus,
  { label: string; variant: 'success' | 'secondary' | 'destructive' }
> = {
  active: { label: 'Active', variant: 'success' },
  inactive: { label: 'Inactive', variant: 'secondary' },
  churned: { label: 'Churned', variant: 'destructive' },
};

export const CUSTOMER_COLUMNS: GridColumnSchema<Customer>[] = [
  {
    field: 'name',
    headerName: 'Customer',
    minWidth: 230,
    flex: 1.4,
    pinned: 'left',
    cellRenderer: (params: ICellRendererParams<Customer>) => {
      const c = params.data;
      if (!c) return null;
      return (
        <div className="flex h-full items-center gap-2.5">
          <Avatar className="h-7 w-7 shrink-0">
            <AvatarFallback className="text-[10px]">{getInitials(c.name)}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col leading-tight min-w-0">
            <span className="truncate font-semibold text-xs text-[var(--text-primary)]">
              {c.name}
            </span>
            <span className="truncate text-[11px] text-[var(--text-tertiary)]">
              {c.email || c.phone || 'No contact'}
            </span>
          </div>
        </div>
      );
    },
  },
  {
    field: 'type',
    headerName: 'Type',
    width: 120,
    cellRenderer: (params: ICellRendererParams<Customer>) => {
      const t = (params.value as CustomerType) || 'individual';
      return (
        <Badge variant="outline">
          {t === 'business' ? 'Business' : 'Individual'}
        </Badge>
      );
    },
  },
  {
    field: 'phone',
    headerName: 'Phone',
    width: 145,
  },
  {
    field: 'gstNumber',
    headerName: 'GSTIN',
    width: 155,
  },
  {
    field: 'creditLimit',
    headerName: 'Credit Limit',
    width: 140,
    filterType: 'number',
    valueFormatter: (p) =>
      typeof p.value === 'number' ? formatCurrency(p.value) : '—',
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 120,
    cellRenderer: (params: ICellRendererParams<Customer>) => {
      const status = (params.value as CustomerStatus) || 'active';
      const meta = STATUS_BADGE[status] ?? { label: status, variant: 'secondary' as const };
      return <Badge variant={meta.variant}>{meta.label}</Badge>;
    },
  },
];

export const customerFormSchema = z.object({
  name: z.string().min(1, 'Customer name is required'),
  type: z.enum(['individual', 'business']).default('business'),
  contactPerson: z.string().optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  gstNumber: z.string().optional(),
  panNumber: z.string().optional(),
  creditLimit: z.number().min(0, 'Cannot be negative').optional(),
  paymentTerms: z.string().optional(),
  status: z.enum(['active', 'inactive', 'churned']).default('active'),
  notes: z.string().optional(),
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;

export const CUSTOMER_FORM_FIELDS: FormFieldConfig<CustomerFormValues>[] = [
  {
    name: 'name',
    label: 'Customer Name',
    type: 'text',
    placeholder: 'Acme Enterprises Pvt Ltd',
    required: true,
  },
  {
    name: 'type',
    label: 'Customer Type',
    type: 'select',
    options: [
      { label: 'Business (B2B)', value: 'business' },
      { label: 'Individual (B2C)', value: 'individual' },
    ],
  },
  {
    name: 'contactPerson',
    label: 'Contact Person',
    type: 'text',
    placeholder: 'Primary point of contact',
  },
  {
    name: 'status',
    label: 'Account Status',
    type: 'select',
    options: [
      { label: 'Active', value: 'active' },
      { label: 'Inactive', value: 'inactive' },
      { label: 'Churned', value: 'churned' },
    ],
  },
  {
    name: 'email',
    label: 'Email Address',
    type: 'email',
    placeholder: 'billing@acme.com',
  },
  {
    name: 'phone',
    label: 'Phone Number',
    type: 'text',
    placeholder: '+91 98765 43210',
  },
  {
    name: 'gstNumber',
    label: 'GSTIN',
    type: 'text',
    placeholder: '22AAAAA0000A1Z5',
  },
  {
    name: 'panNumber',
    label: 'PAN Number',
    type: 'text',
    placeholder: 'AAAAA0000A',
  },
  {
    name: 'creditLimit',
    label: 'Credit Limit (INR)',
    type: 'number',
    placeholder: '50000',
  },
  {
    name: 'paymentTerms',
    label: 'Payment Terms',
    type: 'text',
    placeholder: 'Net 30',
  },
  {
    name: 'notes',
    label: 'Notes',
    type: 'textarea',
    placeholder: 'Special terms or account notes...',
    colSpan: 2,
  },
];
