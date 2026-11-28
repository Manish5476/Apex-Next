'use client';

import * as React from 'react';
import { Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DatePickerProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  error?: boolean;
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <div className="relative flex items-center w-full">
        <span className="pointer-events-none absolute left-3 text-[var(--text-tertiary)] flex items-center">
          <Calendar className="h-4 w-4" />
        </span>
        <input
          ref={ref}
          type="date"
          aria-invalid={error || undefined}
          className={cn(
            'flex h-10 w-full rounded-lg border bg-[var(--bg-primary)] pl-9 pr-3 py-2 text-sm text-[var(--text-primary)] transition-all duration-150',
            'border-[var(--border-primary)] focus-visible:outline-none focus-visible:border-[var(--accent-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent-focus)]',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error && 'border-[var(--color-error)] focus-visible:border-[var(--color-error)] focus-visible:ring-red-500/20',
            className
          )}
          {...props}
        />
      </div>
    );
  }
);
DatePicker.displayName = 'DatePicker';
