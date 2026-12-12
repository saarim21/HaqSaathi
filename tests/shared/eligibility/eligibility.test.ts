import { describe, expect, it } from 'vitest';
import { SCHEMES, SchemeDef, sourceById } from '@shared/kb';
import { QUESTIONS, evaluateAll, evaluateScheme, matchAnswer, nextField, type Answers } from '@shared/eligibility';
import { UI } from '@frontend/features/i18n/ui';

const pmuy = SCHEMES.find((s) => s.id === 'pmuy')!;
const nfsa = SCHEMES.find((s) => s.id === 'nfsa_bihar')!;

describe('spec 014 AC-1/AC-2: structured, closed-field rules', () => {
  it('every scheme cites an https source and a check date', () => {
    for (const s of SCHEMES) {
      expect(sourceById(s.verification.sourceId)?.url).toMatch(/^https:\/\//);
      expect(s.verification.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
  it('a rule on a field the form does not ask fails to parse', () => {
    const bad = { ...pmuy, requires: [{ field: 'income', op: 'eq', value: 'low' }] };
    expect(SchemeDef.safeParse(bad).success).toBe(false);
  });
  it('every field a rule uses has a question', () => {
    const asked = new Set(QUESTIONS.map((q) => q.field));
    for (const s of SCHEMES) for (const r of [...s.requires, ...s.anyOf, ...s.excludes]) expect(asked.has(r.field)).toBe(true);
  });
});

describe('spec 014 AC-3/AC-4/AC-5: outcomes', () => {
  it('Ujjwala likely: adult woman, no LPG, SC household', () => {
    expect(evaluateScheme(pmuy, { adultWoman: 'yes', hasLpg: 'no', category: 'sc' }).outcome).toBe('likely');
  });
  it('Ujjwala unlikely when the household already has LPG', () => {
    const r = evaluateScheme(pmuy, { adultWoman: 'yes', hasLpg: 'yes' });
    expect(r.outcome).toBe('unlikely');
    expect(r.fields).toEqual(['hasLpg']);
  });
  it('unknown is not no: skipped LPG question gives possibly, depends on LPG', () => {
    const r = evaluateScheme(pmuy, { adultWoman: 'yes', hasLpg: null, category: 'st' });
    expect(r.outcome).toBe('possibly');
    expect(r.fields).toContain('hasLpg');
  });
  it('no listed category still leaves the 14-point declaration: possibly, never unlikely', () => {
    const r = evaluateScheme(pmuy, { adultWoman: 'yes', hasLpg: 'no', category: 'general', rationCard: 'none', pmayg: 'no' });
    expect(r.outcome).toBe('possibly');
    expect(r.extraNeed?.en).toMatch(/declaration/);
  });
  it('unverified NFSA criteria cap the result at possibly', () => {
    const r = evaluateScheme(nfsa, { rationCard: 'none' });
    expect(r.outcome).toBe('possibly');
    expect(r.extraNeed).toBeDefined();
  });
  it('NFSA unlikely when the family already has a card', () => {
    expect(evaluateScheme(nfsa, { rationCard: 'phh' }).outcome).toBe('unlikely');
  });
  it('nothing answered: every scheme is possibly', () => {
    expect(evaluateAll({}).every((r) => r.outcome === 'possibly')).toBe(true);
  });
  it('no string claims "you are eligible"', () => {
    const all = JSON.stringify([UI, SCHEMES, QUESTIONS]).toLowerCase();
    for (const bad of ['you are eligible', "you're eligible", 'आप पात्र हैं']) expect(all).not.toContain(bad);
  });
});

describe('spec 014 AC-7: only questions that can change a result', () => {
  it('starts with the ration card question', () => expect(nextField({})).toBe('rationCard'));
  it('no adult woman: skips the rest of the Ujjwala questions', () => {
    expect(nextField({ rationCard: 'none', adultWoman: 'no' })).toBeNull();
  });
  it('SC household: skips the PM Awas question', () => {
    expect(nextField({ rationCard: 'none', adultWoman: 'yes', hasLpg: 'no', category: 'sc' })).toBeNull();
  });
  it('AAY card: no category or PM Awas question needed', () => {
    expect(nextField({ rationCard: 'aay', adultWoman: 'yes', hasLpg: 'no' })).toBeNull();
  });
  it('a skipped answer counts as asked', () => {
    const a: Answers = { rationCard: null };
    expect(nextField(a)).toBe('adultWoman');
  });
});

describe('spec 014 AC-6: voice answers in three scripts', () => {
  it.each([
    ['adultWoman', 'haan hai', 'yes'], ['adultWoman', 'हाँ', 'yes'], ['adultWoman', 'yes', 'yes'],
    ['hasLpg', 'nahi hai', 'no'], ['hasLpg', 'गैस नहीं है', 'no'], ['hasLpg', 'no', 'no'],
    ['category', 'anusuchit jati', 'sc'], ['category', 'हम अति पिछड़ा वर्ग से हैं', 'bc_ebc'], ['category', 'general', 'general'],
    ['rationCard', 'antyodaya card hai', 'aay'], ['rationCard', 'प्राथमिकता वाला', 'phh'], ['rationCard', 'koi card nahi hai', 'none'],
  ] as const)('%s: "%s" → %s', (field, text, value) => expect(matchAnswer(field, text)).toBe(value));

  it('"pata nahi" is a skip, not a no', () => {
    expect(matchAnswer('hasLpg', 'pata nahi')).toBeNull();
    expect(matchAnswer('rationCard', 'पता नहीं')).toBeNull();
  });
  it('a bare "haan" to the card question is unmatched (which card?)', () => {
    expect(matchAnswer('rationCard', 'haan')).toBeUndefined();
  });
});
