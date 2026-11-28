import type * as React from 'react';
import type { ColDef, ValueFormatterParams } from 'ag-grid-community';
import type { CrudService } from '@/services/crud.factory';
import type { BaseEntity } from './common';

export type GridRowMode = 'infinite' | 'client';

export type GridFilterType = 'text' | 'number' | 'date';

export interface GridColumnSchema<TEntity extends BaseEntity = BaseEntity> {
  field: keyof TEntity & string;
  headerName: string;
  width?: number;
  minWidth?: number;
  flex?: number;
  sortable?: boolean;
  filterable?: boolean;
  filterType?: GridFilterType;
  editable?: boolean;
  pinned?: 'left' | 'right';
  hide?: boolean;
  valueFormatter?: (params: ValueFormatterParams<TEntity>) => string;
  cellRenderer?: ColDef<TEntity>['cellRenderer'];
}

export interface GridActionsConfig {
  view?: boolean;
  edit?: boolean;
  delete?: boolean;
  duplicate?: boolean;
}

export interface GridCrudConfig<
  TEntity extends BaseEntity,
  TCreateDto = Partial<TEntity>,
  TUpdateDto = Partial<TEntity>,
> {
  gridId: string;
  title?: string;
  service: CrudService<TEntity, TCreateDto, TUpdateDto>;
  rowIdField?: keyof TEntity & string;
  mode?: GridRowMode;
  pageSize?: number;
  enableSelection?: boolean;
  enableInlineEdit?: boolean;
  actions?: GridActionsConfig;
  exportFileName?: string;
  onEdit?: (row: TEntity) => void;
  onDuplicate?: (row: TEntity) => void;
  renderDetail?: (row: TEntity) => React.ReactNode;
}
