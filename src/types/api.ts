import type { SortDirection } from './common';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type FilterPrimitive = string | number | boolean | null | undefined;
export type FilterValue = FilterPrimitive | FilterPrimitive[];

export interface ListQueryParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: SortDirection;
  search?: string;
  filters?: Record<string, FilterValue>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiResponse<T> {
  success?: boolean;
  message?: string;
  data: T;
}

export interface ApiError {
  status: number;
  code: string;
  message: string;
  details?: unknown;
  isCancelled: boolean;
  isNetworkError: boolean;
  timestamp: string;
}

export interface BulkDeletePayload {
  ids: string[];
}

export interface BulkDeleteResponse {
  deletedCount: number;
  failedIds?: string[];
}
