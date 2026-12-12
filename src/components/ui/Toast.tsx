import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useCallback, useState, type ReactNode } from 'react';
import { Icon } from '@/components/Icon';
import { ToastContext, type ToastMessage } from '@/components/ui/toastContext';
import { cn } from '@/lib/cn';

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (msg: Omit<ToastMessage, 'id'>) => {
      const id = `${String(Date.now())}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-3), { ...msg, id }]);
      setTimeout(() => {
        dismiss(id);
      }, 4500);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pb-safe pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      >
        {items.map((item) => {
          const variant = item.variant ?? 'default';
          const IconComp =
            variant === 'success' ? CheckCircle2 : variant === 'error' ? AlertCircle : Info;
          return (
            <div
              key={item.id}
              role="status"
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-card border bg-surface p-4 text-ink shadow-brand',
                variant === 'error'
                  ? 'border-error'
                  : variant === 'success'
                    ? 'border-success'
                    : 'border-border',
              )}
            >
              <Icon
                icon={IconComp}
                size={18}
                className={cn(
                  'mt-0.5',
                  variant === 'error'
                    ? 'text-error dark:text-magenta'
                    : variant === 'success'
                      ? 'text-success'
                      : 'text-magenta',
                )}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{item.title}</p>
                {item.description ? (
                  <p className="mt-0.5 text-xs text-muted">{item.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => {
                  dismiss(item.id);
                }}
                className="rounded-button p-1 text-muted hover:bg-surface-alt hover:text-ink"
              >
                <Icon icon={X} size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
