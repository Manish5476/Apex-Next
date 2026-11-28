import type { BaseEntity } from './common';

export type ProductStatus = 'active' | 'inactive' | 'archived' | 'out_of_stock';

export interface Product extends BaseEntity {
  name: string;
  description?: string;
  sku?: string;
  barcode?: string;
  hsnCode?: string;
  categoryId?: string;
  purchasePrice?: number;
  sellingPrice: number;
  mrp?: number;
  taxRate?: number;
  defaultSupplierId?: string;
  tags?: string[];
  status?: ProductStatus;
}

export type CreateProductDto = Omit<Product, '_id' | 'createdAt' | 'updatedAt'>;
export type UpdateProductDto = Partial<CreateProductDto>;
