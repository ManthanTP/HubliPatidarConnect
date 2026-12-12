import { AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({ title, message, onRetry, className }: ErrorStateProps) {
  const { t } = useTranslation();

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-card border border-error bg-surface px-6 py-8 text-center shadow-brand-sm',
        className,
      )}
    >
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface-alt">
        <Icon icon={AlertCircle} size={24} className="text-error dark:text-magenta" />
      </span>
      <h3 className="mt-3 text-base font-semibold text-ink">{title ?? t('common.errorTitle')}</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{message}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          <Icon icon={RefreshCw} size={15} />
          {t('common.retry')}
        </Button>
      ) : null}
    </div>
  );
}
