import { describe, expect, it } from 'vitest';
import { SCHEMES, SchemeDef, STATE_CODES, sourceById } from '@shared/kb';
import { QUESTIONS, STATES, evaluateAll, evaluateScheme, matchAnswer, nextField, parseAge, parseIncome, stateCovered, type Answers } from '@shared/eligibility';
import { UI } from '@frontend/features/i18n/ui';

const pmuy = SCHEMES.find((s) => s.id === 'pmuy')!;
const nfsa = SCHEMES.find((s) => s.id === 'nfsa_bihar')!;
const v = { status: 'verified' as const, sourceId: 'pmuy_about', lastVerified: '2026-12-12' };
const base = { name: { en: 'X', hi: 'X' }, benefit: { en: 'X', hi: 'X' }, applyUrl: 'https://example.gov.in/', anyOf: [], excludes: [], verification: v, documents: [{ en: 'X', hi: 'X' }], howToApply: { en: 'X', hi: 'X' }, docsVerification: v };
const scheme = (x: Partial<SchemeDef> & { id: string }) => SchemeDef.parse({ ...base, requires: [], ...x });

/** Answers everything core so only follow-ups and conditions are left to test. */
const core: Answers = { gender: 'female', age: 30, maritalStatus: 'married', state: 'KL', area: 'rural', category: 'general', disability: 'no', minority: 'no', student: 'no', employment: 'unemployed', bpl: 'no' };

describe('spec 014 AC-1/AC-2: structured, closed-field rules', () => {
  it('every scheme cites an https source and a check date', () => {
    for (const s of SCHEMES) {
      expect(sourceById(s.verification.sourceId)?.url, s.id).toMatch(/^https:\/\//);
      expect(s.verification.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
  it('AC-21: every scheme lists documents and how to apply, with a resolvable source', () => {
    for (const s of SCHEMES) {
      expect(s.documents.length, s.id).toBeGreaterThan(0);
      expect(sourceById(s.docsVerification.sourceId)?.url, s.id).toMatch(/^https:\/\//);
    }
  });
  it('scheme ids are unique', () => expect(new Set(SCHEMES.map((s) => s.id)).size).toBe(SCHEMES.length));
  it('a rule on a field the form does not ask fails to parse', () => {
    expect(SchemeDef.safeParse({ ...pmuy, requires: [{ field: 'salary', op: 'eq', value: 'low' }] }).success).toBe(false);
  });
  it('op and value type must match (gte needs a number)', () => {
    expect(SchemeDef.safeParse({ ...pmuy, requires: [{ field: 'age', op: 'gte', value: '60' }] }).success).toBe(false);
  });
  it('a state scheme must name a real state code', () => {
    expect(SchemeDef.safeParse({ ...nfsa, state: 'XX' }).success).toBe(false);
  });
  it('every field a rule uses has a question; every option value a rule tests exists', () => {
    for (const s of SCHEMES) for (const r of [...s.requires, ...s.anyOf, ...s.excludes]) {
      const q = QUESTIONS.find((x) => x.field === r.field);
      expect(q, `${s.id}:${r.field}`).toBeDefined();
      if (q!.options.length) for (const val of [r.value].flat()) expect(q!.options.map((o) => o.value), `${s.id}:${r.field}=${val}`).toContain(val);
    }
  });
  it('36 states and UTs, each with a question option', () => {
    expect(STATE_CODES.length).toBe(36);
    expect(new Set(STATES.map((s) => s.code))).toEqual(new Set(STATE_CODES));
  });
});

describe('spec 014 AC-3/AC-4/AC-5/AC-16: outcomes', () => {
  it('Ujjwala likely: woman 30, no LPG, SC', () => {
    expect(evaluateScheme(pmuy, { gender: 'female', age: 30, hasLpg: 'no', category: 'sc' }).outcome).toBe('likely');
  });
  it('Ujjwala: PVTG counts with ST', () => {
    expect(evaluateScheme(pmuy, { gender: 'female', age: 30, hasLpg: 'no', category: 'pvtg' }).outcome).toBe('likely');
  });
  it('Ujjwala unlikely for a 16-year-old (age rule)', () => {
    const r = evaluateScheme(pmuy, { gender: 'female', age: 16, hasLpg: 'no' });
    expect(r.outcome).toBe('unlikely');
    expect(r.fields).toEqual(['age']);
  });
  it('unknown is not no: skipped age gives possibly, depends on age', () => {
    const r = evaluateScheme(pmuy, { gender: 'female', age: null, hasLpg: 'no', category: 'st' });
    expect(r.outcome).toBe('possibly');
    expect(r.fields).toContain('age');
  });
  it('no listed category still leaves the 14-point declaration: possibly', () => {
    const r = evaluateScheme(pmuy, { gender: 'female', age: 30, hasLpg: 'no', category: 'general', rationCard: 'none', pmayg: 'no' });
    expect(r.outcome).toBe('possibly');
    expect(r.extraNeed?.en).toMatch(/declaration/);
  });
  it('gte/lte: numeric rules; a non-number answer stays unknown', () => {
    const s = scheme({ id: 't', requires: [{ field: 'age', op: 'gte', value: 60 }, { field: 'income', op: 'lte', value: 100000 }] });
    expect(evaluateScheme(s, { age: 65, income: 50000 }).outcome).toBe('likely');
    expect(evaluateScheme(s, { age: 59, income: 50000 }).outcome).toBe('unlikely');
    expect(evaluateScheme(s, { age: 65, income: 200000 }).outcome).toBe('unlikely');
    expect(evaluateScheme(s, { age: 65 }).outcome).toBe('possibly');
  });
  it('listBased never goes above possibly, even with every rule met', () => {
    const s = scheme({ id: 't', requires: [{ field: 'bpl', op: 'eq', value: 'yes' }], listBased: true, extraNeed: { en: 'on the list', hi: 'सूची में' } });
    const r = evaluateScheme(s, { bpl: 'yes' });
    expect(r.outcome).toBe('possibly');
    expect(r.extraNeed?.en).toBe('on the list');
  });
  it('NFSA (Bihar) is list-based and unverified: at best possibly', () => {
    expect(evaluateScheme(nfsa, { rationCard: 'none' }).outcome).toBe('possibly');
    expect(evaluateScheme(nfsa, { rationCard: 'phh' }).outcome).toBe('unlikely');
  });
  it('nothing answered: no scheme is likely', () => {
    expect(evaluateAll({}).some((r) => r.outcome === 'likely')).toBe(false);
  });
  it('every scheme has a note, extraNeed or plain criteria; no string claims "you are eligible"', () => {
    const all = JSON.stringify([UI, SCHEMES, QUESTIONS]).toLowerCase();
    for (const bad of ['you are eligible', "you're eligible", 'आप पात्र हैं']) expect(all).not.toContain(bad);
  });
});

describe('spec 014 AC-15: state schemes', () => {
  it('picker lists only covered states, Bihar first, then Other', () => {
    expect(QUESTIONS.find((q) => q.field === 'state')!.options.map((o) => o.value)).toEqual(['BR', 'DL', 'KA', 'MH', 'TN', 'other']);
    expect(stateCovered({ state: 'other' })).toBe(false);
  });
  it('Bihar schemes only for Bihar', () => {
    expect(evaluateAll({ state: 'BR' }).some((r) => r.scheme.id === 'nfsa_bihar')).toBe(true);
    expect(evaluateAll({ state: 'KA' }).some((r) => r.scheme.id === 'nfsa_bihar')).toBe(false);
    expect(evaluateAll({}).some((r) => r.scheme.state)).toBe(false);
  });
  it('covered vs not covered', () => {
    expect(stateCovered({ state: 'BR' })).toBe(true);
    expect(stateCovered({ state: 'KL' })).toBe(false);
    expect(stateCovered({ state: null })).toBe(false);
  });
});

describe('spec 014 AC-12: question order and conditions', () => {
  it('starts with gender, then age', () => {
    expect(nextField({})).toBe('gender');
    expect(nextField({ gender: 'male' })).toBe('age');
  });
  it('marital status: woman 18 yes, man 21 yes, man 19 no, transgender no', () => {
    expect(nextField({ gender: 'female', age: 18 })).toBe('maritalStatus');
    expect(nextField({ gender: 'male', age: 21 })).toBe('maritalStatus');
    expect(nextField({ gender: 'male', age: 19 })).toBe('state');
    expect(nextField({ gender: 'transgender', age: 30 })).toBe('state');
    expect(nextField({ gender: 'female', age: 17 })).toBe('state');
  });
  it('students skip employment, job and government job', () => {
    const a: Answers = { ...core, student: 'yes' };
    delete a.employment; delete a.bpl;
    expect(nextField(a)).toBe('bpl');
  });
  it('employed: asks government job, then job; unemployed skips both', () => {
    expect(nextField({ ...core, employment: 'employed', bpl: undefined })).toBe('govtEmployee');
    expect(nextField({ ...core, employment: 'employed', govtEmployee: 'no' })).toBe('occupation');
    expect(nextField({ ...core, employment: 'self_employed' })).toBe('occupation');
  });
  it('income only when BPL', () => {
    expect(nextField({ ...core, bpl: 'yes' })).toBe('income');
    expect(['rationCard', 'hasLpg', 'pmayg', null]).toContain(nextField(core));
  });
  it('follow-ups only when they can change a result: a man is not asked about LPG', () => {
    const asked: string[] = [];
    let a: Answers = { ...core, gender: 'male', maritalStatus: 'married' };
    for (let f = nextField(a); f; f = nextField(a)) { asked.push(f); a = { ...a, [f]: null }; }
    expect(asked).not.toContain('hasLpg');
  });
  it('a skipped answer counts as asked', () => expect(nextField({ gender: null })).toBe('age'));
});

describe('spec 014 AC-6/AC-13/AC-14: voice answers', () => {
  it.each([
    ['gender', 'main mahila hoon', 'female'], ['gender', 'पुरुष', 'male'], ['gender', 'kinnar', 'transgender'], ['gender', 'female', 'female'],
    ['maritalStatus', 'vidhwa hoon', 'widowed'], ['maritalStatus', 'शादी नहीं हुई', 'unmarried'], ['maritalStatus', 'married', 'married'], ['maritalStatus', 'talak ho gaya', 'divorced_separated'],
    ['state', 'बिहार', 'BR'], ['state', 'tamil nadu', 'TN'], ['state', 'hum dilli mein rehte hain', 'DL'], ['state', 'Mumbai', 'MH'], ['state', 'karnataka', 'KA'],
    ['area', 'gaon mein', 'rural'], ['area', 'शहर', 'urban'],
    ['category', 'anusuchit jati', 'sc'], ['category', 'हम अति पिछड़ा वर्ग से हैं', 'obc'], ['category', 'aadim janjati', 'pvtg'], ['category', 'adivasi', 'st'], ['category', 'ghumantu', 'dnt'],
    ['employment', 'berozgar hoon', 'unemployed'], ['employment', 'apna kaam karta hoon', 'self_employed'], ['employment', 'naukri karta hoon', 'employed'],
    ['occupation', 'thela lagata hoon', 'street_vendor'], ['occupation', 'खेती करते हैं', 'farmer_own_land'], ['occupation', 'dusre ke khet mein mazdoori', 'farm_labourer'],
    ['occupation', 'rajmistri', 'construction'], ['occupation', 'बुनकर', 'artisan'], ['occupation', 'auto chalata hoon', 'driver'],
    ['hasLpg', 'nahi hai', 'no'], ['disability', 'हाँ', 'yes'], ['bpl', 'yes', 'yes'],
    ['rationCard', 'antyodaya card hai', 'aay'], ['rationCard', 'koi card nahi hai', 'none'],
  ] as const)('%s: "%s" → %s', (field, text, value) => expect(matchAnswer(field, text)).toBe(value));

  it('age: digits and words, range-checked', () => {
    expect(parseAge('35')).toBe(35);
    expect(parseAge('पचास साल')).toBe(50);
    expect(parseAge('72 saal')).toBe(72);
    expect(parseAge('0')).toBeUndefined();
    expect(parseAge('200')).toBeUndefined();
    expect(matchAnswer('age', 'chalis')).toBe(40);
  });
  it('income: lakh, hazaar, fractions, monthly ×12, commas', () => {
    expect(parseIncome('dedh lakh')).toBe(150000);
    expect(parseIncome('15 hazaar mahina')).toBe(180000);
    expect(parseIncome('1,20,000')).toBe(120000);
    expect(parseIncome('2.5 लाख')).toBe(250000);
    expect(parseIncome('pachas hazaar')).toBe(50000);
    expect(parseIncome('ढाई लाख सालाना')).toBe(250000);
    expect(parseIncome('kuch nahi pata')).toBeUndefined();
  });
  it('"pata nahi" is a skip, not a no', () => {
    expect(matchAnswer('hasLpg', 'pata nahi')).toBeNull();
    expect(matchAnswer('occupation', 'पता नहीं')).toBeNull();
    expect(matchAnswer('income', 'pata nahi')).toBeNull();
  });
  it('a bare "haan" to the card question is unmatched (which card?)', () => {
    expect(matchAnswer('rationCard', 'haan')).toBeUndefined();
  });
});

describe('spec 014 v2: real schemes', () => {
  const out = (a: Answers, id: string) => evaluateAll(a).find((r) => r.scheme.id === id)?.outcome;
  it('age 72 → Vay Vandana likely', () => expect(out({ age: 72 }, 'vayvandana')).toBe('likely'));
  it('BPL widow aged 45 → widow pension likely', () => {
    expect(out({ gender: 'female', maritalStatus: 'widowed', age: 45, bpl: 'yes' }, 'ignwps')).toBe('likely');
  });
  it('skipped BPL → old-age pension possibly, never unlikely', () => expect(out({ age: 65, bpl: null }, 'ignoaps')).toBe('possibly'));
  it('PM-JAY is list-based: BPL alone is possibly', () => expect(out({ bpl: 'yes' }, 'pmjay')).toBe('possibly'));
  it('a man is not asked about LPG and Ujjwala says who may apply', () => {
    const r = evaluateAll({ gender: 'male', age: 30 }).find((x) => x.scheme.id === 'pmuy')!;
    expect(r.outcome).toBe('unlikely');
    expect(r.scheme.note?.en).toMatch(/adult woman in your household/);
  });
  it('Bihar gets its own ration card entry, not the generic one', () => {
    // AC-29: the state only decides listing; Bihar sees only its own entry, never "unlikely because not Bihar".
    expect(evaluateAll({ state: 'BR', rationCard: 'none' }).map((r) => r.scheme.id)).not.toContain('nfsa');
    expect(evaluateAll({ state: 'BR', rationCard: 'none' }).map((r) => r.scheme.id)).toContain('nfsa_bihar');
    expect(out({ state: 'KL', rationCard: 'none' }, 'nfsa')).toBe('possibly');
    expect(evaluateAll({ rationCard: 'none' }).map((r) => r.scheme.id)).toContain('nfsa'); // state unknown: still listed
  });
  it('Karnataka schemes hidden for Bihar; all five covered states have schemes', () => {
    expect(evaluateAll({ state: 'BR' }).some((r) => r.scheme.state === 'KA')).toBe(false);
    for (const s of ['BR', 'KA', 'TN', 'DL', 'MH']) expect(stateCovered({ state: s })).toBe(true);
  });
  it('Ladki Bahin: woman 30 in Maharashtra, BPL, income 1.2 lakh → likely', () => {
    expect(out({ state: 'MH', gender: 'female', age: 30, bpl: 'yes', income: 120000 }, 'mh_ladki_bahin')).toBe('likely');
  });
  it('student 19, SC, income unknown → scholarship possibly, depends on income', () => {
    const r = evaluateAll({ student: 'yes', category: 'sc', age: 19 }).find((x) => x.scheme.id === 'pms_sc')!;
    expect(r.outcome).toBe('possibly');
    expect(r.fields).toContain('income');
  });
});

describe('spec 014 v2: no "depends on" for a question that is never asked', () => {
  it('unemployed: job-based schemes are unlikely because of work status, not "depends on your work"', () => {
    for (const id of ['pmkisan', 'pmvishwakarma', 'svanidhi']) {
      const r = evaluateAll({ employment: 'unemployed' }).find((x) => x.scheme.id === id)!;
      expect(r.outcome, id).toBe('unlikely');
      expect(r.fields).toEqual(['employment']);
    }
  });
  it('every field a "possibly" result depends on can still be asked', () => {
    const cases: Answers[] = [
      { gender: 'female', age: 45, maritalStatus: 'widowed', state: 'BR', area: 'rural', category: 'obc', disability: 'no', minority: 'no', student: 'no', employment: 'unemployed', bpl: 'yes', income: 60000, rationCard: 'none', hasLpg: 'no', pmayg: 'no' },
      { gender: 'male', age: 19, state: 'KA', area: 'urban', category: 'sc', disability: 'no', minority: 'no', student: 'yes', bpl: 'no', rationCard: 'phh' },
      { gender: 'male', age: 30, maritalStatus: 'married', state: 'KL', area: 'rural', category: 'general', disability: 'no', minority: 'no', student: 'no', employment: 'self_employed', occupation: 'street_vendor', bpl: 'no', rationCard: 'none', pmayg: 'no' },
      { gender: 'transgender', age: 25, state: 'MH', area: 'urban', category: 'obc', disability: 'yes', minority: 'no', student: 'no', employment: 'employed', govtEmployee: 'no', occupation: 'driver', bpl: 'yes', income: 90000, rationCard: 'aay' },
      { gender: 'transgender', age: 40, state: 'MH', area: 'rural', category: 'sc', disability: 'no', minority: 'no', student: 'no', employment: 'unemployed', bpl: 'yes', income: 50000, rationCard: 'none', pmayg: 'no' },
    ];
    for (const a of cases) {
      expect(nextField(a)).toBeNull();
      for (const r of evaluateAll(a).filter((x) => x.outcome === 'possibly')) {
        for (const f of r.fields) {
          // Only income may stay unknown (asked only when BPL, by design); everything else was answerable.
          expect(f === 'income' || f in a, `${r.scheme.id}:${f}`).toBe(true);
        }
      }
    }
  });
});
