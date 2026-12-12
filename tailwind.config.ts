import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      ink: 'var(--color-ink)',
      brand: {
        DEFAULT: 'var(--color-brand)',
        hover: 'var(--color-brand-hover)',
      },
      magenta: {
        DEFAULT: 'var(--color-magenta)',
        hover: 'var(--color-magenta-hover)',
      },
      'btn-primary': {
        DEFAULT: 'var(--color-btn-primary)',
        hover: 'var(--color-btn-primary-hover)',
      },
      gold: 'var(--color-gold)',
      bg: 'var(--color-bg)',
      surface: {
        DEFAULT: 'var(--color-surface)',
        alt: 'var(--color-surface-alt)',
      },
      border: 'var(--color-border)',
      muted: 'var(--color-muted)',
      lotus: {
        start: 'var(--color-lotus-start)',
        end: 'var(--color-lotus-end)',
      },
      success: 'var(--color-success)',
      warning: 'var(--color-warning)',
      error: 'var(--color-error)',
      info: 'var(--color-info)',
      'wadi-unavailable': 'var(--color-wadi-unavailable)',
      'on-brand': '#FFF8FB',
      'on-magenta': '#FFFFFF',
    },
    fontFamily: {
      sans: [
        'Poppins',
        '"Noto Sans Gujarati"',
        '"Noto Sans Devanagari"',
        'system-ui',
        'sans-serif',
      ],
    },
    extend: {
      borderRadius: {
        card: '20px',
        tile: '20px',
        button: '14px',
        chip: '9999px',
        icon: '28%',
      },
      boxShadow: {
        brand: '0 8px 24px -4px var(--shadow-brand)',
        'brand-sm': '0 2px 8px -2px var(--shadow-brand)',
      },
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1.5' }],
        sm: ['0.875rem', { lineHeight: '1.5' }],
        base: ['1rem', { lineHeight: '1.6' }],
        lg: ['1.125rem', { lineHeight: '1.6' }],
        xl: ['1.25rem', { lineHeight: '1.5' }],
        '2xl': ['1.5rem', { lineHeight: '1.4' }],
        '3xl': ['1.875rem', { lineHeight: '1.35' }],
        '4xl': ['2.25rem', { lineHeight: '1.25' }],
      },
    },
  },
  plugins: [],
};

export default config;
