'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import type { BaseEntity, GridColumnSchema } from '@/types';
import { Button } from '@/components/ui';

interface DetailDrawerProps<TEntity extends BaseEntity> {
  open: boolean;
  row: TEntity | null;
  title?: string;
  columns: GridColumnSchema<TEntity>[];
  renderDetail?: (row: TEntity) => React.ReactNode;
  onClose: () => void;
}

export function DetailDrawer<TEntity extends BaseEntity>({
  open,
  row,
  title = 'Record Details',
  columns,
  renderDetail,
  onClose,
}: DetailDrawerProps<TEntity>) {
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !row) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-primary)] bg-[var(--surface-card)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">{title}</h2>
            <p className="text-xs text-[var(--text-tertiary)] font-mono mt-0.5">
              ID: {row._id}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close drawer">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {renderDetail ? (
            renderDetail(row)
          ) : (
            <dl className="flex flex-col divide-y divide-[var(--border-primary)]">
              {columns.map((col) => {
                const rawVal = row[col.field];
                const displayVal =
                  rawVal === null || rawVal === undefined || rawVal === ''
                    ? '—'
                    : typeof rawVal === 'object'
                      ? JSON.stringify(rawVal)
                      : String(rawVal);

                return (
                  <div key={col.field} className="flex flex-col gap-1 py-3">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                      {col.headerName}
                    </dt>
                    <dd className="text-sm font-medium text-[var(--text-primary)] break-words">
                      {displayVal}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}
        </div>
      </aside>
    </div>
  );
}
