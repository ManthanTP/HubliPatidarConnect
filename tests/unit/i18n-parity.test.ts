import { describe, expect, it } from 'vitest';
import en from '@/i18n/locales/en.json';
import gu from '@/i18n/locales/gu.json';
import hi from '@/i18n/locales/hi.json';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      return collectKeys(value as Record<string, unknown>, path);
    }
    return [path];
  });
}

describe('i18n key parity across en, gu, hi', () => {
  it('has identical translation keys in English, Gujarati, and Hindi', () => {
    const enKeys = collectKeys(en).sort();
    const guKeys = collectKeys(gu).sort();
    const hiKeys = collectKeys(hi).sort();

    expect(guKeys).toEqual(enKeys);
    expect(hiKeys).toEqual(enKeys);
  });
});
