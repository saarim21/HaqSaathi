// "Remind me" (spec 016 AC-10): a calendar file built in the browser. No names, ages or personal data:
// only the documents still to arrange and KB facts (portal, helpline).

const pad = (n: number) => String(n).padStart(2, '0');
const day = (ms: number) => { const d = new Date(ms); return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`; };
const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
/** RFC 5545 text escaping; lines folded at 73 chars. */
// shortcut: folds by UTF-16 length, not octets, so Devanagari lines exceed 75 bytes; Android/iOS calendars accept it. Fold by bytes if a client rejects it.
const esc = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const fold = (line: string) => { const out: string[] = []; for (let i = 0; i < line.length; i += 73) out.push((i ? ' ' : '') + line.slice(i, i + 73)); return out.join('\r\n'); };

export function reminderIcs(opts: { now: number; title: string; description: string; daysAhead?: number }): string {
  const start = opts.now + (opts.daysAhead ?? 3) * 86_400_000;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HaqSaathi//Reminder//EN', 'BEGIN:VEVENT',
    `UID:${stamp(opts.now)}-reminder@haqsaathi.local`, `DTSTAMP:${stamp(opts.now)}`,
    `DTSTART;VALUE=DATE:${day(start)}`, `DTEND;VALUE=DATE:${day(start + 86_400_000)}`,
    `SUMMARY:${esc(opts.title)}`, `DESCRIPTION:${esc(opts.description)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function downloadIcs(ics: string, filename = 'haqsaathi-reminder.ics') {
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
