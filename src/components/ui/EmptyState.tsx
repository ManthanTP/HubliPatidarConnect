import type { ReactNode } from 'react';
import lotusHands from '@/assets/brand/lotus-hands.svg';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-card border border-border bg-surface px-6 py-10 text-center shadow-brand-sm',
        className,
      )}
    >
      <img src={lotusHands} alt="" aria-hidden="true" className="h-28 w-auto select-none" />
      <h3 className="mt-4 text-lg font-semibold text-ink">{title}</h3>
      {description ? <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
