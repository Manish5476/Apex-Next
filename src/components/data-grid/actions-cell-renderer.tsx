'use client';

import * as React from 'react';
import type { GridApi, ICellRendererParams } from 'ag-grid-community';
import { Eye, Pencil, Trash2, Copy, MoreHorizontal } from 'lucide-react';
import type { BaseEntity, GridActionsConfig } from '@/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui';

export interface ActionsCellProps<TEntity extends BaseEntity>
  extends ICellRendererParams<TEntity> {
  actionsConfig?: GridActionsConfig;
  onView?: (row: TEntity) => void;
  onEdit?: (row: TEntity, api?: GridApi<TEntity>) => void;
  onDelete?: (row: TEntity) => void;
  onDuplicate?: (row: TEntity, api?: GridApi<TEntity>) => void;
}

export function ActionsCellRenderer<TEntity extends BaseEntity>({
  data,
  api,
  actionsConfig = { view: true, edit: true, delete: true, duplicate: true },
  onView,
  onEdit,
  onDelete,
  onDuplicate,
}: ActionsCellProps<TEntity>) {
  if (!data) return null;

  return (
    <div className="flex h-full items-center justify-end gap-1">
      {actionsConfig.view !== false && onView && (
        <button
          type="button"
          title="View details"
          aria-label="View details"
          onClick={() => onView(data)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5" />
        </button>
      )}

      {actionsConfig.edit !== false && onEdit && (
        <button
          type="button"
          title="Edit"
          aria-label="Edit"
          onClick={() => onEdit(data, api)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title="More actions"
            aria-label="More actions"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {actionsConfig.view !== false && onView && (
            <DropdownMenuItem onClick={() => onView(data)}>
              <Eye className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
              <span>View Details</span>
            </DropdownMenuItem>
          )}
          {actionsConfig.edit !== false && onEdit && (
            <DropdownMenuItem onClick={() => onEdit(data, api)}>
              <Pencil className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
              <span>Edit</span>
            </DropdownMenuItem>
          )}
          {actionsConfig.duplicate !== false && onDuplicate && (
            <DropdownMenuItem onClick={() => onDuplicate(data, api)}>
              <Copy className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
              <span>Duplicate</span>
            </DropdownMenuItem>
          )}
          {actionsConfig.delete !== false && onDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onDelete(data)}
                className="text-red-500 focus:text-red-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
