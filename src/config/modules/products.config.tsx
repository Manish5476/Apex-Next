'use client';

import type { ICellRendererParams } from 'ag-grid-community';
import { z } from 'zod';
import type { FormFieldConfig } from '@/components/form';
import { Badge } from '@/components/ui';
import { formatCurrency } from '@/lib/utils';
import type { GridColumnSchema } from '@/types';
import type { Product, ProductStatus } from '@/types/product';

const STATUS_BADGE: Record<
  ProductStatus,
  { label: string; variant: 'success' | 'warning' | 'destructive' | 'secondary' }
> = {
  active: { label: 'Active', variant: 'success' },
  inactive: { label: 'Inactive', variant: 'secondary' },
  archived: { label: 'Archived', variant: 'secondary' },
  out_of_stock: { label: 'Out of Stock', variant: 'destructive' },
};

export const PRODUCT_COLUMNS: GridColumnSchema<Product>[] = [
  {
    field: 'sku',
    headerName: 'SKU',
    width: 130,
    pinned: 'left',
  },
  {
    field: 'name',
    headerName: 'Product Name',
    minWidth: 230,
    flex: 1.5,
  },
  {
    field: 'sellingPrice',
    headerName: 'Selling Price',
    width: 140,
    filterType: 'number',
    valueFormatter: (p) => (typeof p.value === 'number' ? formatCurrency(p.value) : '—'),
  },
  {
    field: 'purchasePrice',
    headerName: 'Cost Price',
    width: 130,
    filterType: 'number',
    valueFormatter: (p) => (typeof p.value === 'number' ? formatCurrency(p.value) : '—'),
  },
  {
    field: 'taxRate',
    headerName: 'Tax %',
    width: 100,
    filterType: 'number',
    valueFormatter: (p) => (typeof p.value === 'number' ? `${p.value}%` : '—'),
  },
  {
    field: 'hsnCode',
    headerName: 'HSN',
    width: 120,
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 135,
    cellRenderer: (params: ICellRendererParams<Product>) => {
      const status = (params.value as ProductStatus) || 'active';
      const meta = STATUS_BADGE[status] ?? { label: status, variant: 'secondary' as const };
      return <Badge variant={meta.variant}>{meta.label}</Badge>;
    },
  },
];

export const productFormSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  hsnCode: z.string().optional(),
  sellingPrice: z.number().min(0, 'Selling price cannot be negative'),
  purchasePrice: z.number().min(0).optional(),
  mrp: z.number().min(0).optional(),
  taxRate: z.number().min(0).optional(),
  status: z.enum(['active', 'inactive', 'archived', 'out_of_stock']).default('active'),
  description: z.string().optional(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const PRODUCT_FORM_FIELDS: FormFieldConfig<ProductFormValues>[] = [
  {
    name: 'name',
    label: 'Product Name',
    type: 'text',
    placeholder: 'Wireless Barcode Scanner Pro',
    required: true,
    colSpan: 2,
  },
  {
    name: 'sku',
    label: 'SKU',
    type: 'text',
    placeholder: 'SKU-2040',
  },
  {
    name: 'barcode',
    label: 'Barcode / UPC',
    type: 'text',
    placeholder: '8901234567890',
  },
  {
    name: 'sellingPrice',
    label: 'Selling Price (INR)',
    type: 'number',
    placeholder: '2499',
    required: true,
  },
  {
    name: 'purchasePrice',
    label: 'Cost Price (INR)',
    type: 'number',
    placeholder: '1800',
  },
  {
    name: 'mrp',
    label: 'MRP (INR)',
    type: 'number',
    placeholder: '2999',
  },
  {
    name: 'taxRate',
    label: 'Tax Rate (%)',
    type: 'number',
    placeholder: '18',
  },
  {
    name: 'hsnCode',
    label: 'HSN / SAC Code',
    type: 'text',
    placeholder: '8471',
  },
  {
    name: 'status',
    label: 'Catalog Status',
    type: 'select',
    options: [
      { label: 'Active', value: 'active' },
      { label: 'Inactive', value: 'inactive' },
      { label: 'Out of Stock', value: 'out_of_stock' },
      { label: 'Archived', value: 'archived' },
    ],
  },
  {
    name: 'description',
    label: 'Description',
    type: 'textarea',
    placeholder: 'Specifications, warranty, and packaging details...',
    colSpan: 2,
  },
];
