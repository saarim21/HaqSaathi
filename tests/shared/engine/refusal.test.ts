import { describe, expect, test } from 'vitest';
import { extractRules } from '@shared/engine/extract';
import { matchDetailed } from '@shared/eligibility/match';
import type { SessionState } from '@shared/engine/state';

// Spec 015 AC-13a: a refusal skips the field; it is never parsed as data.
const st = { pending: { questionId: 'member_name:m1' }, members: [{ id: 'm1', relation: 'self' }], language: 'en' } as unknown as SessionState;
const REFUSALS = ['I prefer not to answer', "I'd rather not say", "I don't want to tell my name", 'no comment', 'naam nahi batana', 'मैं नाम नहीं बताऊंगा', 'मुझे अपना नाम नहीं बताना', 'mat poocho'];

describe('refusals', () => {
  test.each(REFUSALS)('"%s" skips the name', (t) => {
    expect(extractRules(t, st).actions).toEqual([{ type: 'update_member', id: 'm1', patch: { name: '' } }]);
  });
  test.each(REFUSALS)('"%s" is "don\'t know" in the scheme check', (t) => {
    expect(matchDetailed('gender', t).kind).toBe('unsure');
  });
  test.each(['Ramesh Kumar', 'Nahi, Suresh'])('real name "%s" still saved', (t) => {
    expect(extractRules(t, st).actions[0]).toMatchObject({ patch: { name: expect.stringMatching(/\w/) } });
  });
});
