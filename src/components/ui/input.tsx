import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', error, leftIcon, rightIcon, ...props }, ref) => {
    if (leftIcon || rightIcon) {
      return (
        <div className="relative flex items-center w-full">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3 text-[var(--text-tertiary)] flex items-center">
              {leftIcon}
            </span>
          )}
          <input
            type={type}
            ref={ref}
            aria-invalid={error || undefined}
            className={cn(
              'flex h-10 w-full rounded-lg border bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-all duration-150',
              'border-[var(--border-primary)] focus-visible:outline-none focus-visible:border-[var(--accent-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent-focus)]',
              'disabled:cursor-not-allowed disabled:opacity-50',
              error && 'border-[var(--color-error)] focus-visible:border-[var(--color-error)] focus-visible:ring-red-500/20',
              leftIcon && 'pl-9',
              rightIcon && 'pr-9',
              className
            )}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-3 text-[var(--text-tertiary)] flex items-center">
              {rightIcon}
            </span>
          )}
        </div>
      );
    }

    return (
      <input
        type={type}
        ref={ref}
        aria-invalid={error || undefined}
        className={cn(
          'flex h-10 w-full rounded-lg border bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-all duration-150',
          'border-[var(--border-primary)] focus-visible:outline-none focus-visible:border-[var(--accent-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent-focus)]',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-[var(--color-error)] focus-visible:border-[var(--color-error)] focus-visible:ring-red-500/20',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
