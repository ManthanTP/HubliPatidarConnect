const PHONE_DOMAIN = 'phone.hubli-connect.example.com';

export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits;
  }
  return null;
}

export function phoneToInternalEmail(rawPhone: string): string | null {
  const normalized = normalizeIndianPhone(rawPhone);
  if (!normalized) return null;
  return `${normalized}@${PHONE_DOMAIN}`;
}

export function resolveLoginIdentifier(identifier: string): string | null {
  const trimmed = identifier.trim();
  if (!trimmed) return null;
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  return phoneToInternalEmail(trimmed);
}
