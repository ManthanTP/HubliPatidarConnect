import { describe, expect, it } from 'vitest';
import {
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  getPublicPath,
  isIndexingAllowed,
  PUBLIC_SEO,
} from '@/lib/seo';

describe('SEO configuration and JSON-LD builders', () => {
  it('defaults indexing to disabled unless VITE_ALLOW_INDEXING=true', () => {
    expect(isIndexingAllowed()).toBe(false);
  });

  it('keeps public titles <= 60 chars and descriptions <= 160 chars across en, gu, hi', () => {
    for (const page of ['home', 'about'] as const) {
      for (const lang of ['en', 'gu', 'hi'] as const) {
        const entry = PUBLIC_SEO[page][lang];
        expect(entry.title.length).toBeGreaterThan(10);
        expect(entry.title.length).toBeLessThanOrEqual(60);
        expect(entry.description.length).toBeGreaterThan(30);
        expect(entry.description.length).toBeLessThanOrEqual(160);
      }
    }
  });

  it('builds localized paths and valid Organization/WebSite JSON-LD', () => {
    expect(getPublicPath('home', 'en')).toBe('/');
    expect(getPublicPath('home', 'gu')).toBe('/gu');
    expect(getPublicPath('about', 'hi')).toBe('/hi/about');

    const org = buildOrganizationJsonLd('https://example.com');
    const site = buildWebsiteJsonLd('https://example.com');
    expect(org['@type']).toBe('Organization');
    expect(org.logo).toBe('https://example.com/icon-512.png');
    expect(site['@type']).toBe('WebSite');
    expect(site.inLanguage).toEqual(['en', 'gu', 'hi']);
  });
});
