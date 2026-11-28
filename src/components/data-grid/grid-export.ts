import type { GridApi } from 'ag-grid-community';
import * as XLSX from 'xlsx';
import type { BaseEntity, GridColumnSchema } from '@/types';

/**
 * Exports visible grid data to CSV using AG Grid Community's built-in exporter.
 */
export function exportGridToCsv<TEntity extends BaseEntity>(
  api: GridApi<TEntity> | null,
  fileName = 'export'
): void {
  if (!api) return;
  api.exportDataAsCsv({
    fileName: `${fileName}.csv`,
  });
}

/**
 * Exports rows and visible columns to Excel (.xlsx) using SheetJS Community.
 */
export function exportGridToExcel<TEntity extends BaseEntity>(
  api: GridApi<TEntity> | null,
  columns: GridColumnSchema<TEntity>[],
  fileName = 'export'
): void {
  if (!api) return;

  const displayedCols = api.getAllDisplayedColumns();
  const visibleFields = new Set(
    displayedCols.map((col) => col.getColId()).filter((id) => id !== '__actions__' && id !== 'ag-Grid-SelectionColumn')
  );

  const exportCols = columns.filter((col) => visibleFields.has(col.field));
  const rows: Record<string, unknown>[] = [];

  api.forEachNode((node) => {
    if (!node.data) return;
    const rowObj: Record<string, unknown> = {};
    for (const col of exportCols) {
      rowObj[col.headerName] = node.data[col.field] ?? '';
    }
    rows.push(rowObj);
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}
