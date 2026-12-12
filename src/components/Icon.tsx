import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export type ModuleIconName =
  | 'members'
  | 'family-tree'
  | 'events'
  | 'wadi-calendar'
  | 'businesses'
  | 'notices'
  | 'complaints'
  | 'gallery'
  | 'search'
  | 'emergency'
  | 'board'
  | 'links'
  | 'id-card';

export interface ModuleIconProps {
  name: ModuleIconName;
  size?: number;
  className?: string;
  withTile?: boolean;
}

export interface UiIconProps {
  icon: LucideIcon;
  size?: number;
  className?: string;
  label?: string;
}

function ModuleSvg({ name, size }: { name: ModuleIconName; size: number }) {
  const sharedProps = {
    width: size,
    height: size,
    viewBox: '0 0 48 48',
    fill: 'none',
    'aria-hidden': true as const,
  };

  switch (name) {
    case 'members':
      return (
        <svg {...sharedProps}>
          <circle
            cx="14"
            cy="19"
            r="4.5"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7 34 C7 29.5 10 26.5 14 26.5 C16.2 26.5 18 27.3 19.3 28.6"
            fill="var(--color-gold)"
          />
          <path
            d="M7 34 C7 29.5 10 26.5 14 26.5 C16.2 26.5 18 27.3 19.3 28.6"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="34"
            cy="19"
            r="4.5"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M41 34 C41 29.5 38 26.5 34 26.5 C31.8 26.5 30 27.3 28.7 28.6"
            fill="var(--color-gold)"
          />
          <path
            d="M41 34 C41 29.5 38 26.5 34 26.5 C31.8 26.5 30 27.3 28.7 28.6"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="24"
            cy="16"
            r="5.5"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 36 C14.5 30 18.6 26 24 26 C29.4 26 33.5 30 33.5 36 Z"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'family-tree':
      return (
        <svg {...sharedProps}>
          <path
            d="M24 20 V26 M12 26 H36 M12 26 V30 M24 26 V30 M36 26 V30"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="24"
            cy="12"
            r="3.5"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M18.5 21 C18.5 18 20.8 16.5 24 16.5 C27.2 16.5 29.5 18 29.5 21 Z"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle
            cx="12"
            cy="33"
            r="3"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M7.5 40 C7.5 37.8 9.4 36.5 12 36.5 C14.6 36.5 16.5 37.8 16.5 40 Z"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle
            cx="24"
            cy="33"
            r="3"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M19.5 40 C19.5 37.8 21.4 36.5 24 36.5 C26.6 36.5 28.5 37.8 28.5 40 Z"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle
            cx="36"
            cy="33"
            r="3"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M31.5 40 C31.5 37.8 33.4 36.5 36 36.5 C38.6 36.5 40.5 37.8 40.5 40 Z"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'events':
      return (
        <svg {...sharedProps}>
          <rect
            x="9"
            y="13"
            width="30"
            height="26"
            rx="4"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M9 17 C9 14.8 10.8 13 13 13 H35 C37.2 13 39 14.8 39 17 V21 H9 V17 Z"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M17 9 V15 M31 9 V15"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M24 24.5 L25.9 28.4 L30.2 29 L27.1 32 L27.8 36.3 L24 34.3 L20.2 36.3 L20.9 32 L17.8 29 L22.1 28.4 Z"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'wadi-calendar':
      return (
        <svg {...sharedProps}>
          <rect
            x="8"
            y="12"
            width="27"
            height="25"
            rx="4"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M8 16 C8 13.8 9.8 12 12 12 H31 C33.2 12 35 13.8 35 16 V19.5 H8 V16 Z"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M15 8.5 V14 M28 8.5 V14"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M13.5 24.5 H16.5 M20 24.5 H23 M26.5 24.5 H29.5 M13.5 29.5 H16.5 M20 29.5 H23"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle
            cx="33"
            cy="32"
            r="8"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M33 28.5 V32.2 L35.5 33.8"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'businesses':
      return (
        <svg {...sharedProps}>
          <rect
            x="10"
            y="20"
            width="24"
            height="17"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect
            x="14.5"
            y="26"
            width="7"
            height="11"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M8 20 L11 11 H33 L36 20 Z"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M16.5 11 L15.5 20 M22 11 V20 M27.5 11 L28.5 20"
            stroke="var(--color-gold)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect
            x="25"
            y="27"
            width="15"
            height="11"
            rx="2.5"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M29.5 27 V24.5 C29.5 23.7 30.2 23 31 23 H34 C34.8 23 35.5 23.7 35.5 24.5 V27"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'notices':
      return (
        <svg {...sharedProps}>
          <path
            d="M11 12 H37 V32 L31 38 H11 V12 Z"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M31 38 V32 H37"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle
            cx="24"
            cy="11"
            r="3"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M17 24.5 L28 19.5 V31.5 L17 26.5 Z"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect
            x="14.5"
            y="23.5"
            width="3.5"
            height="4"
            rx="1"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M31.5 22.5 L33.5 21.5 M32 25.5 H34.5 M31.5 28.5 L33.5 29.5"
            stroke="var(--color-gold)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'complaints':
      return (
        <svg {...sharedProps}>
          <path
            d="M10 12 H38 V30 H22 L14 37 V30 H10 V12 Z"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M24 17 V23"
            stroke="var(--color-magenta)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="24" cy="26.5" r="1.5" fill="var(--color-gold)" />
        </svg>
      );
    case 'gallery':
      return (
        <svg {...sharedProps}>
          <rect
            x="9"
            y="13"
            width="30"
            height="22"
            rx="4"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <circle
            cx="17"
            cy="20"
            r="3"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M11 33 L20 24 L27 30 L31 26 L37 33 Z"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'search':
      return (
        <svg {...sharedProps}>
          <circle
            cx="21"
            cy="21"
            r="10"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <circle cx="21" cy="21" r="5" fill="var(--color-gold)" />
          <path
            d="M28.5 28.5 L37 37"
            stroke="var(--color-magenta)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M28.5 28.5 L37 37"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'emergency':
      return (
        <svg {...sharedProps}>
          <rect
            x="9"
            y="14"
            width="30"
            height="22"
            rx="5"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M24 19 V31 M18 25 H30"
            stroke="var(--color-magenta)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M18 14 V11 C18 9.9 18.9 9 20 9 H28 C29.1 9 30 9.9 30 11 V14"
            stroke="var(--color-gold)"
            strokeWidth="2"
          />
        </svg>
      );
    case 'board':
      return (
        <svg {...sharedProps}>
          <rect
            x="10"
            y="11"
            width="28"
            height="26"
            rx="4"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <rect
            x="14"
            y="17"
            width="9"
            height="9"
            rx="1.5"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <rect
            x="26"
            y="19"
            width="8"
            height="10"
            rx="1.5"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path d="M15 31 H22" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'links':
      return (
        <svg {...sharedProps}>
          <path
            d="M20 28 L28 20"
            stroke="var(--color-gold)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M19 22 L15 26 C12.8 28.2 12.8 31.8 15 34 C17.2 36.2 20.8 36.2 23 34 L27 30"
            stroke="var(--color-ink)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M29 26 L33 22 C35.2 19.8 35.2 16.2 33 14 C30.8 11.8 27.2 11.8 25 14 L21 18"
            stroke="var(--color-magenta)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'id-card':
      return (
        <svg {...sharedProps}>
          <rect
            x="8"
            y="13"
            width="32"
            height="22"
            rx="4"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <circle
            cx="17"
            cy="22"
            r="3.5"
            fill="var(--color-magenta)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
          <path
            d="M12.5 30 C12.5 27.5 14.5 26 17 26 C19.5 26 21.5 27.5 21.5 30"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect
            x="26"
            y="19"
            width="9"
            height="9"
            rx="1"
            fill="var(--color-gold)"
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
        </svg>
      );
  }
}

export function ModuleIcon({ name, size = 32, className, withTile = true }: ModuleIconProps) {
  if (!withTile) {
    return (
      <span className={cn('inline-flex items-center justify-center', className)}>
        <ModuleSvg name={name} size={size} />
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-tile bg-surface-alt p-3',
        className,
      )}
    >
      <ModuleSvg name={name} size={size} />
    </span>
  );
}

export function Icon({ icon: LucideComponent, size = 20, className, label }: UiIconProps) {
  return (
    <LucideComponent
      size={size}
      className={cn('shrink-0', className)}
      aria-hidden={label ? undefined : true}
      aria-label={label}
    />
  );
}
