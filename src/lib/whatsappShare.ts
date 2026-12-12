/**
 * Builds public-safe WhatsApp share URLs (PRD F14 — never includes personal phone/email/private fields).
 */
export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function formatEventShareText(params: {
  title: string;
  dateText: string;
  venue: string;
  publicUrl?: string;
}): string {
  const parts = [`*${params.title}*`, `Date: ${params.dateText}`, `Venue: ${params.venue}`];
  if (params.publicUrl) {
    parts.push(params.publicUrl);
  }
  parts.push('Hubli Patidar Connect');
  return parts.join('\n');
}

export function formatNoticeShareText(title: string, body: string): string {
  const trimmed = body.length > 350 ? `${body.slice(0, 347)}...` : body;
  return `*${title}*\n\n${trimmed}\n\n— Hubli Patidar Samaj`;
}

export function formatWadiDateShareText(dateStr: string, status: string): string {
  return `Hubli Patidar Samaj Wadi\nDate: ${dateStr}\nStatus: ${status}\nHubli Patidar Connect`;
}
