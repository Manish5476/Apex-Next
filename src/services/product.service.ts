import { API_ENDPOINTS } from '@/config/api-endpoints';
import { createCrudService } from '@/services/crud.factory';
import { createCrudQueryHooks } from '@/hooks/use-crud-query';
import type { CreateProductDto, Product, UpdateProductDto } from '@/types/product';

export const productService = createCrudService<
  Product,
  CreateProductDto,
  UpdateProductDto
>(API_ENDPOINTS.inventory.products.list.path);

export const productQueries = createCrudQueryHooks('products', productService);
