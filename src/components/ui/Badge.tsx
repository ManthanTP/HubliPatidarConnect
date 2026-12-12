import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type BadgeVariant = 'neutral' | 'brand' | 'magenta' | 'success' | 'warning' | 'error';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-alt text-ink border border-border dark:border-muted/50',
  brand: 'bg-brand text-on-brand border border-brand',
  magenta: 'bg-btn-primary text-on-magenta border border-btn-primary',
  success: 'bg-surface-alt text-ink border border-success',
  warning: 'bg-surface-alt text-ink border border-gold',
  error: 'bg-error text-on-magenta border border-error',
};

export function Badge({ className, variant = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-chip px-3 py-1 text-xs font-semibold leading-none',
        BADGE_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
