import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[color-mix(in_srgb,var(--accent-primary)_14%,transparent)] text-[var(--accent-primary)]',
        secondary: 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)]',
        success: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
        warning: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
        destructive: 'bg-red-500/12 text-red-600 dark:text-red-400',
        outline: 'border border-[var(--border-secondary)] text-[var(--text-secondary)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
