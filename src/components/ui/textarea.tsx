import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-invalid={error || undefined}
      className={cn(
        'flex min-h-[88px] w-full rounded-lg border bg-[var(--bg-primary)] px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-all duration-150',
        'border-[var(--border-primary)] focus-visible:outline-none focus-visible:border-[var(--accent-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent-focus)]',
        'disabled:cursor-not-allowed disabled:opacity-50',
        error && 'border-[var(--color-error)] focus-visible:border-[var(--color-error)] focus-visible:ring-red-500/20',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';
