// Spec 016 AC-11..13: shareable texts are short, carry the disclaimer, and contain no ID numbers or "eligible".
import { describe, expect, it } from 'vitest';
import { buildDraft, draftToShortText } from '@shared/engine';
import { evaluateAll, resultsShareText } from '@shared/eligibility';
import { waLink } from '@frontend/components/share';
import { converse } from '../helpers/run';

const J = ['naya ration card banwana hai', 'Gaya', 'gaon', '2 log', 'patni', 'Ramesh Kumar', '38', 'Sunita', '34', 'nahi', 'obc', 'photo hai', 'signature hai', 'passbook nahi hai', 'mera aadhaar 1234 5678 9012 hai'];
describe('shareable summary', () => {
  for (const lang of ['hi', 'en'] as const) {
    it(`draft short text (${lang})`, () => {
      const { state } = converse(J, lang);
      const t = draftToShortText(buildDraft(state, 0), lang);
      expect(t.split('\n').length).toBeLessThanOrEqual(12);
      expect(t).toMatch(lang === 'hi' ? /कुछ भी जमा नहीं/ : /Nothing has been submitted|nothing was submitted|not submitted/i);
      expect(t).toContain('Ramesh Kumar');
      expect(t).toMatch(lang === 'hi' ? /✗ अभी तैयार करने हैं: [^\n]*पासबुक/ : /✗ Still to arrange: [^\n]*passbook/i);
      expect(t).not.toMatch(/\d{4}\s?\d{4}\s?\d{4}/);
      expect(waLink(t)).toMatch(/^https:\/\/wa\.me\/\?text=/);
    });
  }
  it('scheme results text never says eligible', () => {
    const r = evaluateAll({ gender: 'female', age: 45, state: 'BR', maritalStatus: 'widowed' });
    for (const lang of ['hi', 'en'] as const) {
      const t = resultsShareText(r, lang);
      expect(t).not.toMatch(/eligible|पात्र हैं/i);
      expect(t).toMatch(lang === 'hi' ? /गारंटी नहीं/ : /not a guarantee/);
    }
  });
});
