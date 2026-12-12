// Spec 016 AC-10: reminder file is valid and carries no personal data.
import { describe, expect, it } from 'vitest';
import { reminderIcs } from '@frontend/features/complete/ics';
import { nextSteps } from '@shared/engine/templates';
import { converse } from '../helpers/run';

describe('reminder .ics', () => {
  const now = Date.UTC(2026, 11, 12, 10);
  const { state } = converse(['naya ration card banwana hai', 'Gaya', 'gaon', '1', 'Ramesh Kumar', '38', 'nahi', 'obc', 'photo nahi hai']);
  const ics = reminderIcs({ now, title: 'Ration card: arrange documents and apply', description: nextSteps(state).text });
  it('is a VCALENDAR with CRLF lines and a date 3 days later', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART;VALUE=DATE:20261215');
    expect(ics.split('\r\n').every((l) => l.length <= 75)).toBe(true);
  });
  it('contains no member names or ages', () => {
    expect(ics).not.toMatch(/Ramesh|38/);
  });
});
