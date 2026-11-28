'use client';

import * as React from 'react';
import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
  colorSchemeDark,
  colorSchemeLight,
  type CellValueChangedEvent,
  type ColDef,
  type ColumnState,
  type GridApi,
  type GridReadyEvent,
  type ICellRendererParams,
  type IDatasource,
  type IGetRowsParams,
  type RowSelectionOptions,
} from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Database } from 'lucide-react';
import { APP_CONFIG } from '@/config/app.config';
import { useDebounce } from '@/hooks/use-debounce';
import { resolveThemeMode, useThemeStore } from '@/store/theme-store';
import type {
  ApiError,
  BaseEntity,
  FilterValue,
  GridColumnSchema,
  GridCrudConfig,
} from '@/types';
import { Button } from '@/components/ui';
import { ActionsCellRenderer } from './actions-cell-renderer';
import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { DetailDrawer } from './detail-drawer';
import { exportGridToCsv, exportGridToExcel } from './grid-export';
import { GridToolbar } from './grid-toolbar';

ModuleRegistry.registerModules([AllCommunityModule]);

export interface DataGridProps<
  TEntity extends BaseEntity,
  TCreateDto = Partial<TEntity>,
  TUpdateDto = Partial<TEntity>,
> {
  columns: GridColumnSchema<TEntity>[];
  config: GridCrudConfig<TEntity, TCreateDto, TUpdateDto>;
  height?: number | string;
}

function mapFilterType(type?: 'text' | 'number' | 'date'): string {
  if (type === 'number') return 'agNumberColumnFilter';
  if (type === 'date') return 'agDateColumnFilter';
  return 'agTextColumnFilter';
}

function extractFilters(filterModel: Record<string, unknown>): Record<string, FilterValue> {
  const filters: Record<string, FilterValue> = {};
  for (const [field, model] of Object.entries(filterModel)) {
    if (!model || typeof model !== 'object') continue;
    const m = model as { filter?: FilterValue; dateFrom?: string };
    if (m.filter !== undefined && m.filter !== null && m.filter !== '') {
      filters[field] = m.filter;
    } else if (m.dateFrom) {
      filters[field] = m.dateFrom;
    }
  }
  return filters;
}

export function DataGridInner<
  TEntity extends BaseEntity,
  TCreateDto = Partial<TEntity>,
  TUpdateDto = Partial<TEntity>,
>({ columns, config, height = 560 }: DataGridProps<TEntity, TCreateDto, TUpdateDto>) {
  const {
    gridId,
    title,
    service,
    rowIdField = '_id',
    mode = 'infinite',
    pageSize = APP_CONFIG.pagination.defaultPageSize,
    enableSelection = true,
    enableInlineEdit = false,
    actions = { view: true, edit: true, delete: true, duplicate: true },
    exportFileName = gridId,
    onEdit,
    onDuplicate,
    renderDetail,
  } = config;

  const themeMode = useThemeStore((s) => s.mode);
  const resolvedTheme = resolveThemeMode(themeMode);

  const gridTheme = React.useMemo(() => {
    const isDark = resolvedTheme === 'dark';
    const base = themeQuartz.withParams({
      borderRadius: 10,
      wrapperBorderRadius: 12,
      spacing: 8,
      cellHorizontalPadding: 14,
      fontSize: 13,
      headerFontSize: 12,
      headerFontWeight: 600,
      accentColor: isDark ? '#6366f1' : '#4f46e5',
      backgroundColor: isDark ? '#111622' : '#ffffff',
      headerBackgroundColor: isDark ? '#151b29' : '#f8fafc',
      rowHoverColor: isDark ? 'rgba(99, 102, 241, 0.08)' : '#f5f7ff',
      borderColor: isDark ? '#1f2937' : '#e4e7ec',
      foregroundColor: isDark ? '#f3f4f6' : '#0d1117',
    });
    return isDark ? base.withPart(colorSchemeDark) : base.withPart(colorSchemeLight);
  }, [resolvedTheme]);

  const gridApiRef = React.useRef<GridApi<TEntity> | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  const [search, setSearch] = React.useState('');
  const debouncedSearch = useDebounce(search, 350);

  const [infiniteLoading, setInfiniteLoading] = React.useState(false);
  const [infiniteError, setInfiniteError] = React.useState<string | null>(null);
  const [infiniteEmpty, setInfiniteEmpty] = React.useState(false);

  const clientQuery = useQuery({
    queryKey: ['grid-client', gridId, debouncedSearch],
    queryFn: ({ signal }) =>
      service.list({ page: 1, limit: 500, search: debouncedSearch || undefined }, signal),
    enabled: mode === 'client',
  });

  const clientRows = clientQuery.data?.items ?? [];
  const isLoading = mode === 'client' ? clientQuery.isFetching : infiniteLoading;
  const errorMessage =
    mode === 'client'
      ? (clientQuery.error as ApiError | null)?.message ?? null
      : infiniteError;
  const isEmpty =
    mode === 'client'
      ? !clientQuery.isLoading && clientRows.length === 0
      : infiniteEmpty;

  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [hiddenColumns, setHiddenColumns] = React.useState<Set<string>>(() => {
    return new Set(columns.filter((c) => c.hide).map((c) => c.field));
  });

  const [viewRow, setViewRow] = React.useState<TEntity | null>(null);
  const [deleteTargetIds, setDeleteTargetIds] = React.useState<string[] | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const storageKey = `${APP_CONFIG.storageKeys.gridStatePrefix}${gridId}`;

  const saveColumnState = React.useCallback(
    (api: GridApi<TEntity>) => {
      try {
        const state = api.getColumnState();
        localStorage.setItem(storageKey, JSON.stringify(state));
        const hidden = new Set(
          state.filter((s) => s.hide && s.colId).map((s) => s.colId as string)
        );
        setHiddenColumns(hidden);
      } catch {
        // Ignore storage quota errors
      }
    },
    [storageKey]
  );

  const restoreColumnState = React.useCallback(
    (api: GridApi<TEntity>) => {
      try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw) as ColumnState[];
        api.applyColumnState({ state: parsed, applyOrder: true });
        const hidden = new Set(
          parsed.filter((s) => s.hide && s.colId).map((s) => s.colId as string)
        );
        setHiddenColumns(hidden);
      } catch {
        // Ignore malformed saved state
      }
    },
    [storageKey]
  );

  const buildInfiniteDatasource = React.useCallback((): IDatasource => {
    return {
      getRows: async (params: IGetRowsParams) => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setInfiniteLoading(true);
        setInfiniteError(null);

        const startRow = params.startRow;
        const endRow = params.endRow;
        const blockLimit = Math.max(1, endRow - startRow);
        const page = Math.floor(startRow / blockLimit) + 1;
        const sortSpec = params.sortModel[0];

        try {
          const res = await service.list(
            {
              page,
              limit: blockLimit,
              sortBy: sortSpec?.colId,
              sortOrder: sortSpec?.sort,
              search: debouncedSearch || undefined,
              filters: extractFilters(params.filterModel as Record<string, unknown>),
            },
            controller.signal
          );

          const lastRow = Number.isFinite(res.total) ? Math.max(0, res.total) : res.items.length;
          setInfiniteEmpty(lastRow === 0);
          params.successCallback(res.items, lastRow);
        } catch (err) {
          const apiErr = err as ApiError;
          if (!apiErr.isCancelled) {
            setInfiniteError(apiErr.message || 'Failed to load data');
            setInfiniteEmpty(true);
            params.successCallback([], 0);
          }
        } finally {
          setInfiniteLoading(false);
        }
      },
    };
  }, [service, debouncedSearch]);

  const mountedRef = React.useRef(false);

  React.useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (mode === 'infinite' && gridApiRef.current) {
      gridApiRef.current.setGridOption('datasource', buildInfiniteDatasource());
    }
  }, [mode, debouncedSearch, buildInfiniteDatasource]);

  React.useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const refreshGrid = React.useCallback(() => {
    if (mode === 'client') {
      void clientQuery.refetch();
    } else {
      gridApiRef.current?.refreshInfiniteCache();
    }
  }, [mode, clientQuery]);

  const handleEditRow = React.useCallback(
    (row: TEntity, api?: GridApi<TEntity>) => {
      if (onEdit) {
        onEdit(row);
        return;
      }
      if (enableInlineEdit && api) {
        const firstEditable = columns.find((c) => c.editable !== false);
        const rowNode = api.getRowNode(String(row[rowIdField]));
        if (firstEditable && rowNode && rowNode.rowIndex !== null) {
          api.startEditingCell({
            rowIndex: rowNode.rowIndex,
            colKey: firstEditable.field,
          });
        }
      }
    },
    [onEdit, enableInlineEdit, columns, rowIdField]
  );

  const handleDuplicateRow = React.useCallback(
    async (row: TEntity, api?: GridApi<TEntity>) => {
      if (onDuplicate) {
        onDuplicate(row);
        return;
      }
      const clone = { ...row } as Record<string, unknown>;
      delete clone._id;
      delete clone.createdAt;
      delete clone.updatedAt;
      await service.create(clone as TCreateDto);
      if (mode === 'client') {
        void clientQuery.refetch();
      } else {
        api?.refreshInfiniteCache();
      }
    },
    [onDuplicate, service, mode, clientQuery]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTargetIds || deleteTargetIds.length === 0) return;
    setIsDeleting(true);
    try {
      if (deleteTargetIds.length === 1) {
        await service.remove(deleteTargetIds[0]);
      } else {
        await service.bulkDelete(deleteTargetIds);
      }
      setDeleteTargetIds(null);
      gridApiRef.current?.deselectAll();
      setSelectedIds([]);
      refreshGrid();
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCellValueChanged = React.useCallback(
    async (event: CellValueChangedEvent<TEntity>) => {
      if (!event.data || event.newValue === event.oldValue) return;
      const id = String(event.data[rowIdField]);
      const field = event.colDef.field;
      if (!field) return;
      try {
        await service.patch(id, { [field]: event.newValue } as unknown as Partial<TUpdateDto>);
      } catch {
        event.node.setDataValue(field, event.oldValue);
      }
    },
    [rowIdField, service]
  );

  const colDefs = React.useMemo<ColDef<TEntity>[]>(() => {
    const baseCols: ColDef<TEntity>[] = columns.map((col) => ({
      colId: col.field,
      field: col.field as never,
      headerName: col.headerName,
      width: col.width,
      minWidth: col.minWidth ?? 120,
      flex: col.flex ?? (col.width ? undefined : 1),
      sortable: col.sortable ?? true,
      filter: col.filterable !== false ? mapFilterType(col.filterType) : false,
      editable: enableInlineEdit ? (col.editable ?? true) : false,
      pinned: col.pinned,
      hide: col.hide,
      valueFormatter: col.valueFormatter,
      cellRenderer: col.cellRenderer
        ? (params: ICellRendererParams<TEntity>) => {
            if (!params.data) return null;
            return col.cellRenderer!(params);
          }
        : undefined,
    }));

    const hasAnyAction =
      actions.view !== false ||
      actions.edit !== false ||
      actions.delete !== false ||
      actions.duplicate !== false;

    if (hasAnyAction) {
      baseCols.push({
        colId: '__actions__',
        headerName: 'Actions',
        width: 120,
        minWidth: 110,
        pinned: 'right',
        sortable: false,
        filter: false,
        editable: false,
        resizable: false,
        suppressMovable: true,
        cellRenderer: ActionsCellRenderer,
        cellRendererParams: {
          actionsConfig: actions,
          onView: (row: TEntity) => setViewRow(row),
          onEdit: (row: TEntity, api?: GridApi<TEntity>) => handleEditRow(row, api),
          onDuplicate: (row: TEntity, api?: GridApi<TEntity>) => void handleDuplicateRow(row, api),
          onDelete: (row: TEntity) => setDeleteTargetIds([String(row[rowIdField])]),
        },
      });
    }

    return baseCols;
  }, [columns, enableInlineEdit, actions, handleEditRow, handleDuplicateRow, rowIdField]);

  const defaultColDef = React.useMemo<ColDef<TEntity>>(
    () => ({
      resizable: true,
      sortable: true,
      filter: true,
      floatingFilter: false,
    }),
    []
  );

  const rowSelection = React.useMemo<RowSelectionOptions<TEntity> | undefined>(() => {
    if (!enableSelection) return undefined;
    return {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true,
      enableClickSelection: false,
    };
  }, [enableSelection]);

  const handleGridReady = (event: GridReadyEvent<TEntity>) => {
    gridApiRef.current = event.api;
    restoreColumnState(event.api);
    if (mode === 'infinite') {
      event.api.setGridOption('datasource', buildInfiniteDatasource());
    }
  };

  const handleToggleColumn = (field: string) => {
    const api = gridApiRef.current;
    if (!api) return;
    const isCurrentlyHidden = hiddenColumns.has(field);
    api.setColumnsVisible([field], isCurrentlyHidden);
    saveColumnState(api);
  };

  const handleResetColumns = () => {
    const api = gridApiRef.current;
    if (!api) return;
    localStorage.removeItem(storageKey);
    api.resetColumnState();
    setHiddenColumns(new Set());
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      <GridToolbar
        search={search}
        onSearchChange={setSearch}
        selectedCount={selectedIds.length}
        onBulkDelete={
          actions.delete !== false ? () => setDeleteTargetIds(selectedIds) : undefined
        }
        onClearSelection={() => {
          gridApiRef.current?.deselectAll();
          setSelectedIds([]);
        }}
        columns={columns}
        hiddenColumns={hiddenColumns}
        onToggleColumn={handleToggleColumn}
        onResetColumns={handleResetColumns}
        onExportCsv={() => exportGridToCsv(gridApiRef.current, exportFileName)}
        onExportExcel={() => exportGridToExcel(gridApiRef.current, columns, exportFileName)}
        onRefresh={refreshGrid}
        isLoading={isLoading}
      />

      {errorMessage && (
        <div className="flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-600 dark:text-red-400">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <Button variant="outline" size="xs" onClick={refreshGrid}>
            Retry
          </Button>
        </div>
      )}

      <div
        className="relative w-full overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--surface-card)] shadow-[var(--shadow-card)]"
        style={{ height }}
      >
        <AgGridReact<TEntity>
          theme={gridTheme}
          columnDefs={colDefs}
          defaultColDef={defaultColDef}
          selectionColumnDef={{
            pinned: 'left',
            width: 48,
            minWidth: 48,
            maxWidth: 48,
            resizable: false,
            suppressMovable: true,
          }}
          rowHeight={52}
          headerHeight={42}
          rowModelType={mode === 'infinite' ? 'infinite' : 'clientSide'}
          rowData={mode === 'client' ? clientRows : undefined}
          cacheBlockSize={pageSize}
          maxBlocksInCache={10}
          pagination={mode === 'client'}
          paginationPageSize={pageSize}
          paginationPageSizeSelector={[...APP_CONFIG.pagination.pageSizeOptions]}
          rowSelection={rowSelection}
          getRowId={(params) => String(params.data[rowIdField])}
          animateRows={false}
          suppressCellFocus={false}
          onGridReady={handleGridReady}
          onCellValueChanged={handleCellValueChanged}
          onSelectionChanged={(e) => {
            const rows = e.api.getSelectedRows();
            setSelectedIds(rows.map((r) => String(r[rowIdField])));
          }}
          onColumnMoved={(e) => saveColumnState(e.api)}
          onColumnResized={(e) => {
            if (e.finished) saveColumnState(e.api);
          }}
          onColumnPinned={(e) => saveColumnState(e.api)}
          onColumnVisible={(e) => saveColumnState(e.api)}
        />

        {isEmpty && !isLoading && !errorMessage && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[color-mix(in_srgb,var(--surface-card)_80%,transparent)]">
            <Database className="h-8 w-8 text-[var(--text-tertiary)] opacity-50" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">No records found</p>
            <p className="text-xs text-[var(--text-tertiary)]">
              Try adjusting your search or filter criteria.
            </p>
          </div>
        )}
      </div>

      <DetailDrawer
        open={Boolean(viewRow)}
        row={viewRow}
        title={title ? `${title} Details` : 'Record Details'}
        columns={columns}
        renderDetail={renderDetail}
        onClose={() => setViewRow(null)}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTargetIds && deleteTargetIds.length > 0)}
        count={deleteTargetIds?.length ?? 0}
        loading={isDeleting}
        onCancel={() => setDeleteTargetIds(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
