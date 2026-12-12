import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useEffect, useId, type ReactNode } from 'react';
import { Icon } from '@/components/Icon';
import { cn } from '@/lib/cn';
import { pushOverlay, removeOverlay } from '@/lib/overlayStack';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function Sheet({ open, onOpenChange, title, description, children, className }: SheetProps) {
  const overlayId = useId();

  useEffect(() => {
    if (!open) {
      removeOverlay(overlayId);
      return;
    }
    pushOverlay(overlayId, () => {
      onOpenChange(false);
    });
    return () => {
      removeOverlay(overlayId);
    };
  }, [open, overlayId, onOpenChange]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-brand/60 backdrop-blur-sm" />
        <DialogPrimitive.Content
          className={cn(
            'pb-safe fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-t-card border-t border-border bg-surface px-5 pb-6 pt-3 text-ink shadow-brand focus-visible:outline-none',
            className,
          )}
        >
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-chip bg-border" aria-hidden="true" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogPrimitive.Title className="text-lg font-bold text-ink">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-1 text-sm text-muted">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <DialogPrimitive.Close
              aria-label="Close"
              className="rounded-button p-1.5 text-ink hover:bg-surface-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta"
            >
              <Icon icon={X} size={18} />
            </DialogPrimitive.Close>
          </div>
          <div className="mt-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
