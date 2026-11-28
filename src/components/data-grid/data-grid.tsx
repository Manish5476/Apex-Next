'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { BaseEntity } from '@/types';
import { Skeleton } from '@/components/ui';
import type { DataGridProps } from './data-grid-inner';

const DynamicDataGrid = dynamic(
  () => import('./data-grid-inner').then((mod) => mod.DataGridInner),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-col gap-3 w-full">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-9 w-72" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-24" />
          </div>
        </div>
        <Skeleton className="h-[500px] w-full rounded-2xl" />
      </div>
    ),
  }
);

export function DataGrid<
  TEntity extends BaseEntity,
  TCreateDto = Partial<TEntity>,
  TUpdateDto = Partial<TEntity>,
>(props: DataGridProps<TEntity, TCreateDto, TUpdateDto>) {
  const TypedGrid = DynamicDataGrid as unknown as ComponentType<
    DataGridProps<TEntity, TCreateDto, TUpdateDto>
  >;
  return <TypedGrid {...props} />;
}
