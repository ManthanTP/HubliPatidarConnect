import logoMark from '@/assets/brand/logo-mark.svg';
import logoHorizontal from '@/assets/brand/logo-horizontal.svg';
import logoStacked from '@/assets/brand/logo-stacked.svg';
import logoMonoWhite from '@/assets/brand/logo-monochrome-white.svg';
import { cn } from '@/lib/cn';

export type BrandLogoVariant = 'mark' | 'horizontal' | 'stacked' | 'monochrome-white';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  className?: string;
  alt?: string;
}

const VARIANT_SRC: Record<BrandLogoVariant, string> = {
  mark: logoMark,
  horizontal: logoHorizontal,
  stacked: logoStacked,
  'monochrome-white': logoMonoWhite,
};

export function BrandLogo({
  variant = 'horizontal',
  className,
  alt = 'Hubli Patidar Connect logo',
}: BrandLogoProps) {
  return (
    <img
      src={VARIANT_SRC[variant]}
      alt={alt}
      className={cn('select-none object-contain', className)}
      decoding="async"
    />
  );
}
