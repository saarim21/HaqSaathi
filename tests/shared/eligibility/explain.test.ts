import { describe, expect, it } from 'vitest';
import { SCHEMES } from '@shared/kb';
import { describeRule, evaluateAll, evaluateScheme, explainScheme, explanationSpeech, UNKNOWN_HINT, type Answers } from '@shared/eligibility';

const widow: Answers = { gender: 'female', age: 45, maritalStatus: 'widowed', state: 'KL', area: 'rural', category: 'general', disability: 'no', minority: 'no', student: 'no', employment: 'unemployed', bpl: 'yes', income: 60000 };
const byId = (id: string) => SCHEMES.find((s) => s.id === id)!;

describe('spec 014 AC-20: rules as plain sentences', () => {
  it('each op reads as a sentence in both languages', () => {
    expect(describeRule({ field: 'age', op: 'gte', value: 60 }, 'en')).toBe('You are 60 or older');
    expect(describeRule({ field: 'age', op: 'lte', value: 79 }, 'hi')).toContain('79 साल');
    expect(describeRule({ field: 'income', op: 'lte', value: 250000 }, 'en')).toBe('Family income is up to ₹2.5 lakh a year');
    expect(describeRule({ field: 'category', op: 'in', value: ['sc', 'st'] }, 'en')).toMatch(/SC.*or.*ST/);
    expect(describeRule({ field: 'gender', op: 'eq', value: 'female' }, 'en')).toBe('Your gender is Female');
    expect(describeRule({ field: 'govtEmployee', op: 'eq', value: 'yes' }, 'en', true)).toBe('You are not a government employee');
  });

  it('widow 45 with BPL: every widow-pension check is met, with her answers', () => {
    const e = explainScheme(evaluateScheme(byId('ignwps'), widow), widow, 'en');
    expect(e.checks.every((c) => c.state === 'met')).toBe(true);
    expect(e.checks.find((c) => c.text.includes('40'))?.yourAnswer).toBe('45');
    expect(e.outcomeLine).toMatch(/likely eligible.*official office/);
  });

  it('skipped BPL is "not answered", never "no", and the possibly line names it', () => {
    const a = { ...widow, bpl: null };
    const e = explainScheme(evaluateScheme(byId('ignwps'), a), a, 'en');
    expect(e.checks.find((c) => c.text.includes('BPL'))?.state).toBe('unknown');
    expect(e.outcomeLine).toMatch(/^You may be eligible.*BPL/);
    expect(UNKNOWN_HINT.en).toMatch(/If it is true.*if not/);
  });

  it('a man: Ujjwala gender check unmet, with the household note', () => {
    const a: Answers = { ...widow, gender: 'male', hasLpg: 'no' };
    const e = explainScheme(evaluateScheme(byId('pmuy'), a), a, 'en');
    expect(e.checks.find((c) => c.text.includes('gender'))?.state).toBe('unmet');
    expect(e.outcomeLine).toMatch(/probably not for you.*Female/);
    expect(e.note).toMatch(/adult woman in your household/);
  });
});

describe('spec 014 AC-21/AC-22: documents, apply route, wording', () => {
  it('speech includes documents and how to apply', () => {
    const e = explainScheme(evaluateScheme(byId('ignwps'), widow), widow, 'hi');
    const s = explanationSpeech('विधवा पेंशन', e, 'hi');
    expect(s).toContain('दस्तावेज़ तैयार रखें');
    expect(s).toContain('मृत्यु प्रमाण पत्र');
    expect(s).toContain('आवेदन कैसे करें');
  });

  it('every scheme explains in both languages for several profiles, never claiming "you are eligible"', () => {
    const profiles: Answers[] = [widow, {}, { ...widow, gender: 'male', age: 70, state: 'BR' }, { ...widow, age: 22, student: 'yes', state: 'MH' }, { ...widow, state: 'TN', employment: 'self_employed', occupation: 'street_vendor', area: 'urban' }];
    for (const a of profiles) for (const lang of ['en', 'hi'] as const) {
      for (const r of evaluateAll(a)) {
        const e = explainScheme(r, a, lang);
        const all = explanationSpeech(r.scheme.name[lang], e, lang) + e.checks.map((c) => c.text).join(' ');
        expect(e.documents.length, r.scheme.id).toBeGreaterThan(0);
        expect(all).not.toMatch(/undefined|NaN/);
        for (const bad of ['you are eligible', "you're eligible", 'आप पात्र हैं']) expect(all.toLowerCase()).not.toContain(bad);
      }
    }
  });
});
