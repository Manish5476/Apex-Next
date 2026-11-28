import { API_ENDPOINTS } from '@/config/api-endpoints';
import { apiClient, serializeListParams } from '@/lib/api/client';
import { createCrudService, type CrudService } from '@/services/crud.factory';
import { createCrudQueryHooks } from '@/hooks/use-crud-query';
import type { ListQueryParams } from '@/types/api';
import type { CreateEmployeeDto, Employee, UpdateEmployeeDto } from '@/types/employee';

const basePath = API_ENDPOINTS.hrms.employees.list.path;
const baseService = createCrudService<Employee, CreateEmployeeDto, UpdateEmployeeDto>(basePath);

function normalizeEmployee(raw: unknown): Employee {
  const emp = (raw ?? {}) as Employee;
  return {
    ...emp,
    _id: String(emp._id ?? emp.id ?? ''),
    id: String(emp.id ?? emp._id ?? ''),
  };
}

export const employeeService: CrudService<Employee, CreateEmployeeDto, UpdateEmployeeDto> & {
  deactivate: (id: string) => Promise<void>;
  toggleStatus: (id: string) => Promise<Employee>;
  duplicate: (id: string) => Promise<Employee>;
  exportAll: (params?: ListQueryParams) => Promise<Employee[]>;
} = {
  ...baseService,

  async list(params, signal) {
    const res = await baseService.list(params, signal);
    return {
      ...res,
      items: res.items.map(normalizeEmployee),
    };
  },

  async getById(id, signal) {
    const res = await baseService.getById(id, signal);
    return normalizeEmployee(res);
  },

  async create(payload, signal) {
    const res = await baseService.create(payload, signal);
    return normalizeEmployee(res);
  },

  async update(id, payload, signal) {
    const res = await baseService.update(id, payload, signal);
    return normalizeEmployee(res);
  },

  async deactivate(id: string) {
    await apiClient.patch(`${basePath}/${id}/deactivate`);
  },

  async toggleStatus(id: string) {
    const res = await apiClient.patch(`${basePath}/${id}/toggle-status`);
    return normalizeEmployee((res.data as { data?: unknown })?.data ?? res.data);
  },

  async duplicate(id: string) {
    const res = await apiClient.post(`${basePath}/${id}/duplicate`);
    return normalizeEmployee((res.data as { data?: unknown })?.data ?? res.data);
  },

  async exportAll(params?: ListQueryParams) {
    const res = await apiClient.get(`${basePath}/export`, {
      params: serializeListParams(params),
    });
    const list = ((res.data as { data?: unknown[] })?.data ?? []) as unknown[];
    return list.map(normalizeEmployee);
  },
};

export const employeeQueries = createCrudQueryHooks('employees', employeeService);
