import { QueryClient } from '@tanstack/react-query';
import type { ApiError, ListQueryParams } from '@/types/api';

/**
 * Creates a configured TanStack QueryClient with smart retry and cache defaults.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000, // 30 seconds
        gcTime: 5 * 60 * 1000, // 5 minutes
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          const apiErr = error as Partial<ApiError> | undefined;
          if (apiErr?.isCancelled) return false;
          if (apiErr?.status && apiErr.status >= 400 && apiErr.status < 500) return false;
          return failureCount < 1;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

/**
 * Generates deterministic, hierarchical query keys for any resource.
 */
export function createQueryKeys(resource: string) {
  return {
    all: [resource] as const,
    lists: () => [resource, 'list'] as const,
    list: (params?: ListQueryParams) => [resource, 'list', params ?? {}] as const,
    details: () => [resource, 'detail'] as const,
    detail: (id: string) => [resource, 'detail', id] as const,
  };
}
