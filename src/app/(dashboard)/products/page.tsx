'use client';

import * as React from 'react';
import { Plus, Package, CheckCircle2, AlertTriangle, Tag } from 'lucide-react';
import {
  PRODUCT_COLUMNS,
  PRODUCT_FORM_FIELDS,
  productFormSchema,
  type ProductFormValues,
} from '@/config/modules/products.config';
import { productQueries, productService } from '@/services/product.service';
import { toast } from '@/store/toast-store';
import type { ApiError } from '@/types/api';
import type { CreateProductDto, Product, UpdateProductDto } from '@/types/product';
import { DataGrid } from '@/components/data-grid';
import { SchemaForm } from '@/components/form';
import { Badge, Button, Card, CardContent, Drawer } from '@/components/ui';
import { formatCurrency } from '@/lib/utils';
import { useMasterOptions } from '@/hooks/use-master';
import { masterStore } from '@/services/master-store';
import { MasterSyncStatus } from '@/components/master/master-sync-status';

export default function ProductsPage() {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingProduct, setEditingProduct] = React.useState<Product | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = React.useState<string>('');
  const [selectedSubCategoryId, setSelectedSubCategoryId] = React.useState<string>('');
  const [selectedBrandId, setSelectedBrandId] = React.useState<string>('');
  const [selectedUnitId, setSelectedUnitId] = React.useState<string>('');
  const [quickCatName, setQuickCatName] = React.useState('');
  const [addingQuickCat, setAddingQuickCat] = React.useState(false);
  const [gridVersion, setGridVersion] = React.useState(0);

  const categoryMaster = useMasterOptions('category', {
    selectedId: selectedCategoryId || undefined,
  });
  const subCategoryMaster = useMasterOptions('sub_category', {
    dependsOn: selectedCategoryId || null,
    selectedId: selectedSubCategoryId || undefined,
  });
  const brandMaster = useMasterOptions('brand', {
    selectedId: selectedBrandId || undefined,
  });
  const unitMaster = useMasterOptions('unit', {
    selectedId: selectedUnitId || undefined,
  });

  const summaryQuery = productQueries.useList({ page: 1, limit: 100 });
  const createMutation = productQueries.useCreate();
  const updateMutation = productQueries.useUpdate();

  const products = summaryQuery.data?.items ?? [];
  const totalCount = summaryQuery.data?.total ?? products.length;
  const activeCount = products.filter((p) => (p.status ?? 'active') === 'active').length;
  const outOfStockCount = products.filter((p) => p.status === 'out_of_stock').length;
  const avgSellingPrice =
    products.length > 0
      ? products.reduce((sum, p) => sum + (p.sellingPrice ?? 0), 0) / products.length
      : 0;

  const openCreate = () => {
    setEditingProduct(null);
    setSelectedCategoryId('');
    setSelectedSubCategoryId('');
    setSelectedBrandId('');
    setSelectedUnitId('');
    setDrawerOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    const raw = product as unknown as {
      category?: string;
      subCategory?: string;
      brand?: string;
      unit?: string;
    };
    setSelectedCategoryId(raw.category ?? '');
    setSelectedSubCategoryId(raw.subCategory ?? '');
    setSelectedBrandId(raw.brand ?? '');
    setSelectedUnitId(raw.unit ?? '');
    setDrawerOpen(true);
  };

  const handleQuickAddCategory = async () => {
    const trimmed = quickCatName.trim();
    if (!trimmed) return;
    setAddingQuickCat(true);
    try {
      const created = await masterStore.createItem('category', { name: trimmed });
      setSelectedCategoryId(created.id);
      setQuickCatName('');
      toast.success('Category added', created.name ?? trimmed);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Failed to add category', apiErr.message);
    } finally {
      setAddingQuickCat(false);
    }
  };

  const handleSubmit = async (values: ProductFormValues) => {
    const payload: CreateProductDto = {
      ...values,
      ...(selectedCategoryId ? { category: selectedCategoryId } : {}),
      ...(selectedSubCategoryId ? { subCategory: selectedSubCategoryId } : {}),
      ...(selectedBrandId ? { brand: selectedBrandId } : {}),
      ...(selectedUnitId ? { unit: selectedUnitId } : {}),
      purchasePrice: Number.isNaN(values.purchasePrice) ? undefined : values.purchasePrice,
      mrp: Number.isNaN(values.mrp) ? undefined : values.mrp,
      taxRate: Number.isNaN(values.taxRate) ? undefined : values.taxRate,
    };

    try {
      if (editingProduct) {
        await updateMutation.mutateAsync({ id: editingProduct._id, data: payload });
        toast.success('Product updated', values.name);
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Product created', values.name);
      }
      setDrawerOpen(false);
      setGridVersion((v) => v + 1);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Operation failed', apiErr.message);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Product Catalog
            </h1>
            <Badge>Inventory</Badge>
          </div>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Manage SKUs, pricing tiers, tax rates, and stock availability across branches.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <MasterSyncStatus category="category" />
          <Button variant="gradient" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Product
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Total SKUs
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">{totalCount}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--accent-primary)_12%,transparent)] text-[var(--accent-primary)]">
              <Package className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Active Catalog
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">{activeCount}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Out of Stock
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
                {outOfStockCount}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/12 text-red-500">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Avg Selling Price
              </p>
              <p className="mt-1 text-xl font-extrabold text-[var(--text-primary)]">
                {formatCurrency(avgSellingPrice)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
              <Tag className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <DataGrid<Product, CreateProductDto, UpdateProductDto>
        key={gridVersion}
        columns={PRODUCT_COLUMNS}
        config={{
          gridId: 'inventory-products',
          title: 'Product',
          service: productService,
          mode: 'infinite',
          enableSelection: true,
          enableInlineEdit: true,
          exportFileName: 'apex-products',
          onEdit: openEdit,
        }}
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingProduct ? 'Edit Product' : 'Create Product'}
        description={
          editingProduct
            ? `Update SKU & pricing for ${editingProduct.name}`
            : 'Add a new product to your inventory catalog'
        }
        size="lg"
      >
        <div className="mb-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Category (Encrypted Master Cache)
            </label>
            {categoryMaster.isSelectionMissing && (
              <span className="text-xs font-medium text-amber-600">
                Selected category is no longer available
              </span>
            )}
            {categoryMaster.isSelectionLocked && (
              <span className="text-xs font-medium text-red-500">Locked</span>
            )}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={selectedCategoryId}
              onChange={(e) => {
                setSelectedCategoryId(e.target.value);
                setSelectedSubCategoryId('');
              }}
              className="h-9 flex-1 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="">Select Category...</option>
              {categoryMaster.options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))}
            </select>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={quickCatName}
                onChange={(e) => setQuickCatName(e.target.value)}
                placeholder="Quick-add category..."
                className="h-9 w-40 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2.5 text-sm text-[var(--text-primary)]"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleQuickAddCategory}
                disabled={addingQuickCat || !quickCatName.trim()}
              >
                {addingQuickCat ? 'Adding...' : 'Add'}
              </Button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <select
              value={selectedSubCategoryId}
              onChange={(e) => setSelectedSubCategoryId(e.target.value)}
              disabled={!selectedCategoryId}
              className="h-9 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)] disabled:opacity-50"
            >
              <option value="">Sub-Category...</option>
              {subCategoryMaster.options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))}
            </select>
            <select
              value={selectedBrandId}
              onChange={(e) => setSelectedBrandId(e.target.value)}
              className="h-9 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="">Brand...</option>
              {brandMaster.options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))}
            </select>
            <select
              value={selectedUnitId}
              onChange={(e) => setSelectedUnitId(e.target.value)}
              className="h-9 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="">Unit...</option>
              {unitMaster.options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <SchemaForm
          schema={productFormSchema}
          fields={PRODUCT_FORM_FIELDS}
          defaultValues={
            editingProduct
              ? {
                  name: editingProduct.name,
                  sku: editingProduct.sku ?? '',
                  barcode: editingProduct.barcode ?? '',
                  hsnCode: editingProduct.hsnCode ?? '',
                  sellingPrice: editingProduct.sellingPrice,
                  purchasePrice: editingProduct.purchasePrice,
                  mrp: editingProduct.mrp,
                  taxRate: editingProduct.taxRate,
                  status: editingProduct.status ?? 'active',
                  description: editingProduct.description ?? '',
                }
              : {
                  sellingPrice: 0,
                  status: 'active',
                }
          }
          onSubmit={handleSubmit}
          onCancel={() => setDrawerOpen(false)}
          submitLabel={editingProduct ? 'Save Changes' : 'Create Product'}
          loading={createMutation.isPending || updateMutation.isPending}
        />
      </Drawer>
    </div>
  );
}
