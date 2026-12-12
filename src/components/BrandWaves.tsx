import { cn } from '@/lib/cn';

interface BrandWavesProps {
  className?: string;
}

export function BrandWaves({ className }: BrandWavesProps) {
  return (
    <div
      className={cn('pointer-events-none fixed inset-0 overflow-hidden', className)}
      aria-hidden="true"
    >
      <svg
        className="absolute left-0 top-0 h-36 w-56 sm:h-48 sm:w-80"
        viewBox="0 0 360 190"
        fill="none"
        preserveAspectRatio="none"
      >
        <path d="M0 0 H360 C270 50 180 80 0 190 Z" fill="var(--color-surface-alt)" opacity="0.85" />
        <path d="M0 0 H290 C210 42 135 72 0 148 Z" fill="var(--color-gold)" opacity="0.9" />
        <path d="M0 0 H260 C185 38 110 66 0 132 Z" fill="var(--color-magenta)" />
        <path d="M0 0 H200 C130 32 70 56 0 104 Z" fill="var(--color-brand)" />
      </svg>

      <svg
        className="absolute bottom-0 right-0 h-36 w-56 sm:h-48 sm:w-80"
        viewBox="0 0 440 250"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M440 250 H0 C130 190 260 140 440 0 Z"
          fill="var(--color-surface-alt)"
          opacity="0.85"
        />
        <path d="M440 250 H80 C190 195 300 145 440 35 Z" fill="var(--color-gold)" />
        <path d="M440 250 H120 C225 202 325 158 440 62 Z" fill="var(--color-magenta)" />
        <path d="M440 250 H190 C280 212 360 174 440 98 Z" fill="var(--color-brand)" />
      </svg>
    </div>
  );
}
