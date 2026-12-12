import { describe, expect, it } from 'vitest';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { buildIcsContent } from '@/lib/ics';
import { PUBLIC_SEO, type PublicPageKey } from '@/lib/seo';
import { formatEventShareText, formatWadiDateShareText } from '@/lib/whatsappShare';

describe('Phase 4 ICS, WhatsApp share, and SEO metadata bounds', () => {
  it('builds a valid .ics calendar event with a 1-day VALARM', () => {
    const ics = buildIcsContent({
      uid: 'ev-123',
      title: 'Navratri Garba 2026',
      description: 'Annual community festival',
      location: 'Samaj Wadi, Hubballi',
      startsAt: '2026-10-15T13:00:00Z',
    });

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('SUMMARY:Navratri Garba 2026');
    expect(ics).toContain('LOCATION:Samaj Wadi\\, Hubballi');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('TRIGGER:-P1D');
    expect(ics).toContain('END:VCALENDAR');
  });

  it('builds public-safe WhatsApp share messages', () => {
    const evMsg = formatEventShareText({
      title: 'Diwali Snehamilan',
      dateText: 'Nov 10',
      venue: 'Samaj Wadi',
    });
    expect(evMsg).toContain('Diwali Snehamilan');
    expect(evMsg).toContain('Hubli Patidar Connect');

    const wadiMsg = formatWadiDateShareText('2026-12-01', 'booked');
    expect(wadiMsg).toContain('2026-12-01');
    expect(wadiMsg).toContain('booked');
  });

  it('enforces title <= 60 chars and description <= 160 chars for every public page and language', () => {
    for (const pageKey of Object.keys(PUBLIC_SEO) as PublicPageKey[]) {
      for (const lang of SUPPORTED_LANGUAGES) {
        const entry = PUBLIC_SEO[pageKey][lang];
        expect(entry.title.length, `${pageKey}.${lang}.title`).toBeLessThanOrEqual(60);
        expect(entry.description.length, `${pageKey}.${lang}.description`).toBeLessThanOrEqual(160);
      }
    }
  });
});
