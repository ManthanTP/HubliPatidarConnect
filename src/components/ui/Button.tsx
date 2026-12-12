import { Loader2 } from 'lucide-react';
import {
  cloneElement,
  forwardRef,
  isValidElement,
  type ButtonHTMLAttributes,
  type ReactElement,
} from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  asChild?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-btn-primary text-on-magenta hover:bg-btn-primary-hover focus-visible:ring-magenta',
  secondary: 'bg-brand text-on-brand hover:bg-brand-hover focus-visible:ring-brand',
  outline:
    'border border-brand text-brand hover:bg-surface-alt dark:border-muted dark:text-ink dark:hover:bg-surface-alt focus-visible:ring-magenta',
  ghost: 'text-ink hover:bg-surface-alt focus-visible:ring-magenta',
  destructive: 'bg-error text-on-magenta hover:opacity-90 focus-visible:ring-error',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3.5 py-1.5 text-xs',
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[48px] px-6 py-3 text-base',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      asChild = false,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const classes = cn(
      'inline-flex items-center justify-center gap-2 rounded-button font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-55',
      VARIANT_CLASSES[variant],
      SIZE_CLASSES[size],
      className,
    );

    if (asChild && isValidElement<{ className?: string }>(children)) {
      return cloneElement(children as ReactElement<{ className?: string }>, {
        ...props,
        className: cn(classes, children.props.className),
      });
    }

    return (
      <button ref={ref} type={type} disabled={disabled ?? loading} className={classes} {...props}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';
