import { API_ENDPOINTS } from '@/config/api-endpoints';
import { apiClient, serializeListParams } from '@/lib/api/client';
import { createCrudService, type CrudService } from '@/services/crud.factory';
import { createCrudQueryHooks } from '@/hooks/use-crud-query';
import type { BulkDeleteResponse, ListQueryParams } from '@/types/api';
import type {
  CreateOrganizationDto,
  Organization,
  UpdateOrganizationDto,
} from '@/types/organization';

const basePath = API_ENDPOINTS.organizations.list.path;
const baseService = createCrudService<Organization, CreateOrganizationDto, UpdateOrganizationDto>(
  basePath
);

function normalizeOrg(raw: unknown): Organization {
  const obj = (raw ?? {}) as { organization?: Organization } & Organization;
  const entity = obj.organization ?? obj;
  return {
    ...entity,
    _id: String(entity._id ?? entity.id ?? ''),
  };
}

export const organizationService: CrudService<
  Organization,
  CreateOrganizationDto,
  UpdateOrganizationDto
> & {
  toggleStatus: (id: string) => Promise<Organization>;
  duplicate: (id: string) => Promise<Organization>;
  removeCascade: (id: string, cascade?: boolean) => Promise<void>;
  bulkDeleteCascade: (ids: string[], cascade?: boolean) => Promise<BulkDeleteResponse>;
  exportAll: (params?: ListQueryParams) => Promise<Organization[]>;
} = {
  ...baseService,

  async list(params, signal) {
    const res = await baseService.list(params, signal);
    return {
      ...res,
      items: res.items.map(normalizeOrg),
    };
  },

  async getById(id, signal) {
    const res = await baseService.getById(id, signal);
    return normalizeOrg(res);
  },

  async create(payload, signal) {
    const res = await baseService.create(payload, signal);
    return normalizeOrg(res);
  },

  async update(id, payload, signal) {
    const res = await baseService.update(id, payload, signal);
    return normalizeOrg(res);
  },

  async toggleStatus(id: string) {
    const res = await apiClient.patch(`${basePath}/${id}/toggle-status`);
    return normalizeOrg((res.data as { data?: unknown })?.data ?? res.data);
  },

  async duplicate(id: string) {
    const res = await apiClient.post(`${basePath}/${id}/duplicate`);
    return normalizeOrg((res.data as { data?: unknown })?.data ?? res.data);
  },

  async removeCascade(id: string, cascade = false) {
    await apiClient.delete(`${basePath}/${id}`, {
      params: cascade ? { cascade: 'true' } : undefined,
    });
  },

  async bulkDeleteCascade(ids: string[], cascade = false) {
    const res = await apiClient.post(
      `${basePath}/bulk-delete`,
      { ids },
      { params: cascade ? { cascade: 'true' } : undefined }
    );
    const data = (res.data as { data?: BulkDeleteResponse })?.data ?? res.data;
    return data as BulkDeleteResponse;
  },

  async exportAll(params?: ListQueryParams) {
    const res = await apiClient.get(`${basePath}/export`, {
      params: serializeListParams(params),
    });
    const list = ((res.data as { data?: unknown[] })?.data ?? []) as unknown[];
    return list.map(normalizeOrg);
  },
};

export const organizationQueries = createCrudQueryHooks('organizations', organizationService);
