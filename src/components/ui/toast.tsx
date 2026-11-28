'use client';

import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useToastStore, type ToastVariant } from '@/store/toast-store';
import { cn } from '@/lib/utils';

const VARIANT_STYLES: Record<ToastVariant, string> = {
  default: 'border-[var(--border-primary)] bg-[var(--surface-card)] text-[var(--text-primary)]',
  success: 'border-emerald-500/30 bg-[var(--surface-card)] text-[var(--text-primary)]',
  warning: 'border-amber-500/30 bg-[var(--surface-card)] text-[var(--text-primary)]',
  error: 'border-red-500/30 bg-[var(--surface-card)] text-[var(--text-primary)]',
  info: 'border-sky-500/30 bg-[var(--surface-card)] text-[var(--text-primary)]',
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  if (variant === 'success') return <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />;
  if (variant === 'warning') return <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />;
  if (variant === 'error') return <XCircle className="h-4 w-4 text-red-500 shrink-0" />;
  return <Info className="h-4 w-4 text-sky-500 shrink-0" />;
}

export function Toaster() {
  const { toasts, dismiss } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2 pointer-events-none"
    >
      {toasts.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cn(
            'pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-xl backdrop-blur-md transition-all',
            VARIANT_STYLES[item.variant]
          )}
        >
          <ToastIcon variant={item.variant} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold leading-tight">{item.title}</p>
            {item.description && (
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismiss(item.id)}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-[var(--text-tertiary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
