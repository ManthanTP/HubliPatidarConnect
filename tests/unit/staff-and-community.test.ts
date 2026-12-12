import { describe, expect, it } from 'vitest';
import {
  BLOOD_GROUPS,
  FIRM_TYPES,
  cleanPhoneDigits,
  getLocalizedName,
  getTelHref,
  getWhatsAppHref,
} from '@/lib/communityData';
import { STAFF_BASE_PATH, STAFF_ROUTE_SEGMENT } from '@/lib/staffConfig';

describe('staffConfig and communityData helpers', () => {
  it('normalizes staff base path and route segment cleanly', () => {
    expect(STAFF_BASE_PATH.startsWith('/')).toBe(true);
    expect(STAFF_ROUTE_SEGMENT.startsWith('/')).toBe(false);
    expect(STAFF_BASE_PATH).toBe(`/${STAFF_ROUTE_SEGMENT}`);
  });

  it('picks localized group and subgroup names for en, gu, and hi', () => {
    const group = {
      name_en: 'Yuvak Mandal',
      name_gu: 'યુવક મંડળ',
      name_hi: 'युवक मंडल',
    };
    expect(getLocalizedName(group, 'en')).toBe('Yuvak Mandal');
    expect(getLocalizedName(group, 'gu')).toBe('યુવક મંડળ');
    expect(getLocalizedName(group, 'hi')).toBe('युवक मंडल');
    expect(getLocalizedName(null, 'gu')).toBe('');
  });

  it('formats phone digits for tel and WhatsApp links', () => {
    expect(cleanPhoneDigits('+91 98450-12345')).toBe('919845012345');
    expect(getTelHref('9845012345')).toBe('tel:9845012345');
    expect(getWhatsAppHref('9845012345')).toBe('https://wa.me/919845012345');
    expect(getWhatsAppHref('')).toBe('#');
  });

  it('exports standard blood groups and firm categories', () => {
    expect(BLOOD_GROUPS).toContain('O+');
    expect(BLOOD_GROUPS).toHaveLength(8);
    expect(FIRM_TYPES).toContain('Trading');
  });
});
