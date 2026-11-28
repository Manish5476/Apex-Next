'use client';

import * as React from 'react';
import {
  Search,
  Columns3,
  Download,
  RefreshCw,
  Trash2,
  RotateCcw,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import type { BaseEntity, GridColumnSchema } from '@/types';
import {
  Button,
  Checkbox,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
} from '@/components/ui';

interface GridToolbarProps<TEntity extends BaseEntity> {
  search: string;
  onSearchChange: (value: string) => void;
  selectedCount: number;
  onBulkDelete?: () => void;
  onClearSelection: () => void;
  columns: GridColumnSchema<TEntity>[];
  hiddenColumns: Set<string>;
  onToggleColumn: (field: string) => void;
  onResetColumns: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onRefresh: () => void;
  isLoading?: boolean;
}

export function GridToolbar<TEntity extends BaseEntity>({
  search,
  onSearchChange,
  selectedCount,
  onBulkDelete,
  onClearSelection,
  columns,
  hiddenColumns,
  onToggleColumn,
  onResetColumns,
  onExportCsv,
  onExportExcel,
  onRefresh,
  isLoading,
}: GridToolbarProps<TEntity>) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Left: Debounced Search + Bulk Actions */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        <div className="w-full sm:w-72">
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search records..."
            leftIcon={<Search className="h-4 w-4" />}
            className="h-9"
          />
        </div>

        {selectedCount > 0 && (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--accent-primary)] bg-[color-mix(in_srgb,var(--accent-primary)_8%,transparent)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
            <span>{selectedCount} selected</span>
            {onBulkDelete && (
              <Button
                variant="destructive"
                size="xs"
                onClick={onBulkDelete}
                className="h-6 px-2"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </Button>
            )}
            <button
              type="button"
              onClick={onClearSelection}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Right: Columns, Export, Refresh */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Column Show/Hide & Reset */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <Columns3 className="h-3.5 w-3.5" />
              Columns
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Toggle Columns</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="max-h-60 overflow-y-auto px-1">
              {columns.map((col) => {
                const visible = !hiddenColumns.has(col.field);
                return (
                  <label
                    key={col.field}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
                  >
                    <Checkbox
                      checked={visible}
                      onCheckedChange={() => onToggleColumn(col.field)}
                    />
                    <span className="truncate">{col.headerName}</span>
                  </label>
                );
              })}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onResetColumns}>
              <RotateCcw className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
              <span>Reset Column Layout</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Export CSV / Excel */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <Download className="h-3.5 w-3.5" />
              Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={onExportCsv}>
              <FileText className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
              <span>Export CSV</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onExportExcel}>
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
              <span>Export Excel (.xlsx)</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Refresh */}
        <Button
          variant="outline"
          size="icon"
          onClick={onRefresh}
          aria-label="Refresh grid"
          className="h-8 w-8"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      </div>
    </div>
  );
}
