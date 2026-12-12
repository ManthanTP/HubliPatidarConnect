import { describe, expect, it } from 'vitest';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const LIGHT_TOKENS = {
  ink: '#3B0B22',
  brand: '#5C1031',
  magenta: '#C81E6B',
  btnPrimary: '#C81E6B',
  gold: '#F5A623',
  bg: '#FFF8FB',
  surface: '#FFFFFF',
  surfaceAlt: '#F8E9F0',
  muted: '#7A5568',
  onBrand: '#FFF8FB',
  onMagenta: '#FFFFFF',
} as const;

const DARK_TOKENS = {
  bg: '#1A0610',
  surface: '#2A0B1B',
  surfaceAlt: '#3B0B22',
  ink: '#FFF8FB',
  muted: '#D9B8C8',
  magenta: '#E0408A',
  btnPrimary: '#C81E6B',
  onMagenta: '#FFFFFF',
  gold: '#F5A623',
  brand: '#5C1031',
  onBrand: '#FFF8FB',
} as const;

describe('PRD 7.2 & 7.3 color token WCAG AA contrast', () => {
  it('meets AA (>= 4.5:1) for all light theme text/background pairs', () => {
    expect(contrastRatio(LIGHT_TOKENS.ink, LIGHT_TOKENS.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(LIGHT_TOKENS.ink, LIGHT_TOKENS.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(LIGHT_TOKENS.ink, LIGHT_TOKENS.surfaceAlt)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(LIGHT_TOKENS.muted, LIGHT_TOKENS.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(LIGHT_TOKENS.muted, LIGHT_TOKENS.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(LIGHT_TOKENS.magenta, LIGHT_TOKENS.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(LIGHT_TOKENS.magenta, LIGHT_TOKENS.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(LIGHT_TOKENS.onMagenta, LIGHT_TOKENS.btnPrimary)).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(contrastRatio(LIGHT_TOKENS.onBrand, LIGHT_TOKENS.brand)).toBeGreaterThanOrEqual(4.5);
  });

  it('meets AA (>= 4.5:1 text, >= 3:1 borders) for all dark theme pairs', () => {
    expect(contrastRatio(DARK_TOKENS.ink, DARK_TOKENS.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(DARK_TOKENS.ink, DARK_TOKENS.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(DARK_TOKENS.ink, DARK_TOKENS.surfaceAlt)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(DARK_TOKENS.muted, DARK_TOKENS.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(DARK_TOKENS.muted, DARK_TOKENS.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(DARK_TOKENS.magenta, DARK_TOKENS.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(DARK_TOKENS.magenta, DARK_TOKENS.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(DARK_TOKENS.onMagenta, DARK_TOKENS.btnPrimary)).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(contrastRatio(DARK_TOKENS.gold, DARK_TOKENS.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(DARK_TOKENS.gold, DARK_TOKENS.brand)).toBeGreaterThanOrEqual(4.5);
    // Dark outline button border contrast >= 3:1
    expect(contrastRatio(DARK_TOKENS.muted, DARK_TOKENS.surface)).toBeGreaterThanOrEqual(3);
  });

  it('enforces that gold text fails contrast on light backgrounds (PRD 7.2 rule)', () => {
    expect(contrastRatio(LIGHT_TOKENS.gold, LIGHT_TOKENS.bg)).toBeLessThan(3);
    expect(contrastRatio(LIGHT_TOKENS.gold, LIGHT_TOKENS.surface)).toBeLessThan(3);
    expect(contrastRatio(LIGHT_TOKENS.gold, LIGHT_TOKENS.brand)).toBeGreaterThanOrEqual(4.5);
  });
});
