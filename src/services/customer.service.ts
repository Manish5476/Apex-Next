import { API_ENDPOINTS } from '@/config/api-endpoints';
import { createCrudService } from '@/services/crud.factory';
import { createCrudQueryHooks } from '@/hooks/use-crud-query';
import type { CreateCustomerDto, Customer, UpdateCustomerDto } from '@/types/customer';

export const customerService = createCrudService<
  Customer,
  CreateCustomerDto,
  UpdateCustomerDto
>(API_ENDPOINTS.crm.customers.list.path);

export const customerQueries = createCrudQueryHooks('customers', customerService);
