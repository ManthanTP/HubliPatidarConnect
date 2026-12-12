import { describe, expect, it } from 'vitest';
import { compareSemver } from '@/lib/forcedUpdate';
import {
  normalizeIndianPhone,
  phoneToInternalEmail,
  resolveLoginIdentifier,
} from '@/lib/phoneAuth';

describe('Phone auth mapping and semver comparison', () => {
  it('normalizes 10-digit, leading-zero, and 91-prefixed numbers', () => {
    expect(normalizeIndianPhone('9876543210')).toBe('919876543210');
    expect(normalizeIndianPhone('09876543210')).toBe('919876543210');
    expect(normalizeIndianPhone('+91 98765 43210')).toBe('919876543210');
    expect(normalizeIndianPhone('12345')).toBeNull();
  });

  it('maps phone numbers to the reserved internal email domain', () => {
    expect(phoneToInternalEmail('9876543210')).toBe('919876543210@phone.hubli-connect.example.com');
    expect(resolveLoginIdentifier('9876543210')).toBe(
      '919876543210@phone.hubli-connect.example.com',
    );
    expect(resolveLoginIdentifier('User@Example.COM')).toBe('user@example.com');
  });

  it('compares semver strings accurately for forced app updates', () => {
    expect(compareSemver('0.1.0', '0.2.0')).toBe(-1);
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0);
    expect(compareSemver('1.2.0', '1.1.9')).toBe(1);
  });
});
