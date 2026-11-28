'use client';

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { createQueryKeys } from '@/lib/query/query-client';
import type { CrudService } from '@/services/crud.factory';
import type { BaseEntity } from '@/types/common';
import type { ApiError, ListQueryParams, PaginatedResponse } from '@/types/api';

/**
 * Generic TanStack Query hook suite for any CRUD service.
 * Includes caching, automatic invalidation, and optimistic updates with rollback.
 */
export function createCrudQueryHooks<
  TEntity extends BaseEntity,
  TCreateDto = Partial<TEntity>,
  TUpdateDto = Partial<TEntity>,
>(resource: string, service: CrudService<TEntity, TCreateDto, TUpdateDto>) {
  const keys = createQueryKeys(resource);

  function useList(
    params?: ListQueryParams,
    options?: Omit<
      UseQueryOptions<PaginatedResponse<TEntity>, ApiError>,
      'queryKey' | 'queryFn'
    >
  ) {
    return useQuery<PaginatedResponse<TEntity>, ApiError>({
      queryKey: keys.list(params),
      queryFn: ({ signal }) => service.list(params, signal),
      ...options,
    });
  }

  function useDetail(
    id: string | null | undefined,
    options?: Omit<UseQueryOptions<TEntity, ApiError>, 'queryKey' | 'queryFn'>
  ) {
    return useQuery<TEntity, ApiError>({
      queryKey: keys.detail(id ?? ''),
      queryFn: ({ signal }) => service.getById(id as string, signal),
      enabled: Boolean(id),
      ...options,
    });
  }

  function useCreate() {
    const queryClient = useQueryClient();
    return useMutation<TEntity, ApiError, TCreateDto>({
      mutationFn: (payload) => service.create(payload),
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: keys.lists() });
      },
    });
  }

  function useUpdate() {
    const queryClient = useQueryClient();
    return useMutation<
      TEntity,
      ApiError,
      { id: string; data: TUpdateDto },
      {
        previousDetail?: TEntity;
        previousLists: Array<[readonly unknown[], PaginatedResponse<TEntity> | undefined]>;
      }
    >({
      mutationFn: ({ id, data }) => service.update(id, data),
      onMutate: async ({ id, data }) => {
        await queryClient.cancelQueries({ queryKey: keys.all });

        const previousDetail = queryClient.getQueryData<TEntity>(keys.detail(id));
        const previousLists = queryClient.getQueriesData<PaginatedResponse<TEntity>>({
          queryKey: keys.lists(),
        });

        if (previousDetail) {
          queryClient.setQueryData<TEntity>(keys.detail(id), {
            ...previousDetail,
            ...data,
          });
        }

        queryClient.setQueriesData<PaginatedResponse<TEntity>>(
          { queryKey: keys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              items: old.items.map((item) =>
                item._id === id ? { ...item, ...data } : item
              ),
            };
          }
        );

        return { previousDetail, previousLists };
      },
      onError: (_err, { id }, context) => {
        if (context?.previousDetail) {
          queryClient.setQueryData(keys.detail(id), context.previousDetail);
        }
        context?.previousLists.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      },
      onSettled: (_data, _err, { id }) => {
        void queryClient.invalidateQueries({ queryKey: keys.detail(id) });
        void queryClient.invalidateQueries({ queryKey: keys.lists() });
      },
    });
  }

  function useDelete() {
    const queryClient = useQueryClient();
    return useMutation<
      void,
      ApiError,
      string,
      {
        previousLists: Array<[readonly unknown[], PaginatedResponse<TEntity> | undefined]>;
      }
    >({
      mutationFn: (id) => service.remove(id),
      onMutate: async (id) => {
        await queryClient.cancelQueries({ queryKey: keys.lists() });
        const previousLists = queryClient.getQueriesData<PaginatedResponse<TEntity>>({
          queryKey: keys.lists(),
        });

        queryClient.setQueriesData<PaginatedResponse<TEntity>>(
          { queryKey: keys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              items: old.items.filter((item) => item._id !== id),
              total: Math.max(0, old.total - 1),
            };
          }
        );

        return { previousLists };
      },
      onError: (_err, _id, context) => {
        context?.previousLists.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      },
      onSettled: () => {
        void queryClient.invalidateQueries({ queryKey: keys.lists() });
      },
    });
  }

  function useBulkDelete() {
    const queryClient = useQueryClient();
    return useMutation<
      { deletedCount: number; failedIds?: string[] },
      ApiError,
      string[],
      {
        previousLists: Array<[readonly unknown[], PaginatedResponse<TEntity> | undefined]>;
      }
    >({
      mutationFn: (ids) => service.bulkDelete(ids),
      onMutate: async (ids) => {
        await queryClient.cancelQueries({ queryKey: keys.lists() });
        const previousLists = queryClient.getQueriesData<PaginatedResponse<TEntity>>({
          queryKey: keys.lists(),
        });
        const idSet = new Set(ids);

        queryClient.setQueriesData<PaginatedResponse<TEntity>>(
          { queryKey: keys.lists() },
          (old) => {
            if (!old) return old;
            const filtered = old.items.filter((item) => !idSet.has(item._id));
            const removedCount = old.items.length - filtered.length;
            return {
              ...old,
              items: filtered,
              total: Math.max(0, old.total - removedCount),
            };
          }
        );

        return { previousLists };
      },
      onError: (_err, _ids, context) => {
        context?.previousLists.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      },
      onSettled: () => {
        void queryClient.invalidateQueries({ queryKey: keys.lists() });
      },
    });
  }

  return {
    keys,
    useList,
    useDetail,
    useCreate,
    useUpdate,
    useDelete,
    useBulkDelete,
  };
}
