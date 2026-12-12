import logoHorizontalDark from '@/assets/brand/logo-horizontal-dark.svg';
import logoHorizontal from '@/assets/brand/logo-horizontal.svg';
import logoMark from '@/assets/brand/logo-mark.svg';
import logoMonoWhite from '@/assets/brand/logo-monochrome-white.svg';
import logoStackedDark from '@/assets/brand/logo-stacked-dark.svg';
import logoStacked from '@/assets/brand/logo-stacked.svg';
import { cn } from '@/lib/cn';

export type BrandLogoVariant = 'mark' | 'horizontal' | 'stacked' | 'monochrome-white';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  surface?: 'auto' | 'light' | 'dark';
  className?: string;
  alt?: string;
}

export function BrandLogo({
  variant = 'horizontal',
  surface = 'auto',
  className,
  alt = 'Hubli Patidar Connect logo',
}: BrandLogoProps) {
  if (variant === 'mark') {
    return (
      <img
        src={logoMark}
        alt={alt}
        className={cn('select-none object-contain', className)}
        decoding="async"
      />
    );
  }

  if (variant === 'monochrome-white' || surface === 'dark') {
    const src =
      variant === 'monochrome-white'
        ? logoMonoWhite
        : variant === 'stacked'
          ? logoStackedDark
          : logoHorizontalDark;
    return (
      <img
        src={src}
        alt={alt}
        className={cn('select-none object-contain', className)}
        decoding="async"
      />
    );
  }

  const lightSrc = variant === 'stacked' ? logoStacked : logoHorizontal;
  const darkSrc = variant === 'stacked' ? logoStackedDark : logoHorizontalDark;

  if (surface === 'light') {
    return (
      <img
        src={lightSrc}
        alt={alt}
        className={cn('select-none object-contain', className)}
        decoding="async"
      />
    );
  }

  return (
    <>
      <img
        src={lightSrc}
        alt={alt}
        className={cn('select-none object-contain dark:hidden', className)}
        decoding="async"
      />
      <img
        src={darkSrc}
        alt={alt}
        className={cn('hidden select-none object-contain dark:block', className)}
        decoding="async"
      />
    </>
  );
}

export const Logo = BrandLogo;
