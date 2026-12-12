export interface IcsEventInput {
  uid: string;
  title: string;
  description?: string;
  location?: string;
  startsAt: string | Date;
  endsAt?: string | Date | null;
  allDay?: boolean;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatUtcTimestamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10).replace(/-/g, '');
}

/**
 * Generates an RFC 5545 compliant .ics calendar string with a 1-day VALARM reminder (PRD F15).
 */
export function buildIcsContent(input: IcsEventInput): string {
  const start = input.startsAt instanceof Date ? input.startsAt : new Date(input.startsAt);
  const end = input.endsAt
    ? input.endsAt instanceof Date
      ? input.endsAt
      : new Date(input.endsAt)
    : input.allDay
      ? new Date(start.getTime() + 86_400_000)
      : new Date(start.getTime() + 2 * 3_600_000);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hubli Patidar Connect//Samaj Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${input.uid}@hublipatidarconnect`,
    `DTSTAMP:${formatUtcTimestamp(new Date())}`,
    input.allDay
      ? `DTSTART;VALUE=DATE:${formatDateOnly(start)}`
      : `DTSTART:${formatUtcTimestamp(start)}`,
    input.allDay ? `DTEND;VALUE=DATE:${formatDateOnly(end)}` : `DTEND:${formatUtcTimestamp(end)}`,
    `SUMMARY:${escapeIcsText(input.title)}`,
  ];

  if (input.description) {
    lines.push(`DESCRIPTION:${escapeIcsText(input.description)}`);
  }
  if (input.location) {
    lines.push(`LOCATION:${escapeIcsText(input.location)}`);
  }

  lines.push(
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Reminder from Hubli Patidar Connect',
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  );

  return lines.join('\r\n');
}

export function downloadIcsFile(filename: string, input: IcsEventInput): void {
  const content = buildIcsContent(input);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
