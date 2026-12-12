export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] as const;

export const FIRM_TYPES = [
  'Manufacturing',
  'Trading',
  'Retail',
  'Construction & Real Estate',
  'Healthcare & Pharmacy',
  'Education & Training',
  'IT & Services',
  'Agriculture & Dairy',
  'Transport & Logistics',
  'Finance & Legal',
  'Other',
] as const;

export function getLocalizedName(
  item: { name_en: string; name_gu: string; name_hi: string } | null | undefined,
  lang: string,
): string {
  if (!item) return '';
  if (lang.startsWith('gu')) return item.name_gu || item.name_en;
  if (lang.startsWith('hi')) return item.name_hi || item.name_en;
  return item.name_en;
}

export function getLocalizedTriple(en: string, gu: string, hi: string, lang: string): string {
  if (lang.startsWith('gu')) return gu || en;
  if (lang.startsWith('hi')) return hi || en;
  return en;
}

export function cleanPhoneDigits(phone: string | null | undefined): string {
  if (!phone) return '';
  return phone.replace(/\D/g, '');
}

export function getWhatsAppHref(phone: string | null | undefined): string {
  const digits = cleanPhoneDigits(phone);
  if (!digits) return '#';
  const withCountry = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${withCountry}`;
}

export function getTelHref(phone: string | null | undefined): string {
  const digits = cleanPhoneDigits(phone);
  if (!digits) return '#';
  return `tel:${digits}`;
}
