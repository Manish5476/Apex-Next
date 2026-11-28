import { apiClient, serializeListParams } from '@/lib/api/client';
import type {
  BulkDeletePayload,
  BulkDeleteResponse,
  ListQueryParams,
  PaginatedResponse,
} from '@/types/api';

export interface CrudService<
  TEntity,
  TCreateDto = Partial<TEntity>,
  TUpdateDto = Partial<TEntity>,
> {
  readonly basePath: string;
  list: (params?: ListQueryParams, signal?: AbortSignal) => Promise<PaginatedResponse<TEntity>>;
  getById: (id: string, signal?: AbortSignal) => Promise<TEntity>;
  create: (payload: TCreateDto, signal?: AbortSignal) => Promise<TEntity>;
  update: (id: string, payload: TUpdateDto, signal?: AbortSignal) => Promise<TEntity>;
  patch: (id: string, payload: Partial<TUpdateDto>, signal?: AbortSignal) => Promise<TEntity>;
  remove: (id: string, signal?: AbortSignal) => Promise<void>;
  bulkDelete: (ids: string[], signal?: AbortSignal) => Promise<BulkDeleteResponse>;
}

interface RawPaginatedShape<T> {
  items?: T[];
  results?: T[];
  docs?: T[];
  data?: T[] | RawPaginatedShape<T>;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    hasNext?: boolean;
    hasPrev?: boolean;
  };
  total?: number;
  totalCount?: number;
  count?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
}

function unwrapItem<T>(raw: unknown): T {
  if (raw && typeof raw === 'object' && 'data' in raw) {
    const inner = (raw as { data: unknown }).data;
    if (inner !== undefined) return inner as T;
  }
  return raw as T;
}

function normalizePaginated<T>(raw: unknown, params?: ListQueryParams): PaginatedResponse<T> {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 25;

  if (Array.isArray(raw)) {
    return {
      items: raw as T[],
      total: raw.length,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(raw.length / limit)),
      hasNextPage: false,
      hasPrevPage: page > 1,
    };
  }

  const root = (raw ?? {}) as RawPaginatedShape<T>;
  const nested =
    root.data && !Array.isArray(root.data) && typeof root.data === 'object'
      ? (root.data as RawPaginatedShape<T>)
      : root;

  const items =
    nested.items ??
    nested.results ??
    nested.docs ??
    (Array.isArray(root.data) ? root.data : []) ??
    [];

  const total =
    nested.total ??
    nested.totalCount ??
    nested.count ??
    root.meta?.total ??
    root.total ??
    items.length;
  const resolvedPage = nested.page ?? root.meta?.page ?? page;
  const resolvedLimit = nested.limit ?? root.meta?.limit ?? limit;
  const totalPages =
    nested.totalPages ??
    root.meta?.totalPages ??
    Math.max(1, Math.ceil(total / resolvedLimit));

  return {
    items,
    total,
    page: resolvedPage,
    limit: resolvedLimit,
    totalPages,
    hasNextPage: nested.hasNextPage ?? resolvedPage < totalPages,
    hasPrevPage: nested.hasPrevPage ?? resolvedPage > 1,
  };
}

/**
 * Generic CRUD service factory.
 * Future modules only need to pass their endpoint basePath from `API_ENDPOINTS`.
 */
export function createCrudService<
  TEntity,
  TCreateDto = Partial<TEntity>,
  TUpdateDto = Partial<TEntity>,
>(basePath: string): CrudService<TEntity, TCreateDto, TUpdateDto> {
  return {
    basePath,

    async list(params?: ListQueryParams, signal?: AbortSignal) {
      const res = await apiClient.get(basePath, {
        params: serializeListParams(params),
        signal,
      });
      return normalizePaginated<TEntity>(res.data, params);
    },

    async getById(id: string, signal?: AbortSignal) {
      const res = await apiClient.get(`${basePath}/${id}`, { signal });
      return unwrapItem<TEntity>(res.data);
    },

    async create(payload: TCreateDto, signal?: AbortSignal) {
      const res = await apiClient.post(basePath, payload, { signal });
      return unwrapItem<TEntity>(res.data);
    },

    async update(id: string, payload: TUpdateDto, signal?: AbortSignal) {
      const res = await apiClient.put(`${basePath}/${id}`, payload, { signal });
      return unwrapItem<TEntity>(res.data);
    },

    async patch(id: string, payload: Partial<TUpdateDto>, signal?: AbortSignal) {
      const res = await apiClient.patch(`${basePath}/${id}`, payload, { signal });
      return unwrapItem<TEntity>(res.data);
    },

    async remove(id: string, signal?: AbortSignal) {
      await apiClient.delete(`${basePath}/${id}`, { signal });
    },

    async bulkDelete(ids: string[], signal?: AbortSignal) {
      const payload: BulkDeletePayload = { ids };
      const res = await apiClient.post(`${basePath}/bulk-delete`, payload, { signal });
      return unwrapItem<BulkDeleteResponse>(res.data);
    },
  };
}
