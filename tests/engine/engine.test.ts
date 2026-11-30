import { describe, it, expect } from 'vitest';
import { converse } from '../helpers/run';
import { normaliseText, findNumbers } from '../../src/engine/normalise';
import { createSession, calcEntitlement, buildDraft } from '../../src/engine';
import { applyAction } from '../../src/engine/reducer';
import { COUNTABLE_NEXT } from '../../src/engine/lexicon';
import { tokenize } from '../../src/engine/normalise';

const P0 = ['mujhe naya ration card banwana hai', 'Gaya', 'gaon', '4 log', 'patni aur do bachche', 'Ramesh Kumar', '38', 'Sunita', '34', 'Aman', '10', 'Pooja', '7', 'nahi', 'obc', 'sab hai', 'haan'];

describe('normalise', () => {
  it('folds nukta and chandrabindu, converts Devanagari digits', () => {
    expect(normaliseText('माँ')).toBe(normaliseText('मां'));
    expect(normaliseText('ज़िला')).toBe('जिला');
    expect(normaliseText('३२ साल')).toBe('32 साल');
  });
  it('"do" is two only before a noun/relation or when asked for a count', () => {
    expect(findNumbers(tokenize('naam add kar do'), { countableNext: COUNTABLE_NEXT })).toHaveLength(0);
    expect(findNumbers(tokenize('do bachche'), { countableNext: COUNTABLE_NEXT })[0].value).toBe(2);
    expect(findNumbers(tokenize('do'), { allowDo: true })[0].value).toBe(2);
  });
});

describe('reducer', () => {
  const s0 = createSession({ sessionId: 't', language: 'hi', mode: 'nokey', now: 0 });
  it('rejects unknown districts and out-of-range ages', () => {
    expect(applyAction(s0, { type: 'set_location', district: 'lucknow' }).error).toBe('unknown_district');
    const withM = applyAction(s0, { type: 'add_member', relation: 'wife' }).state;
    expect(applyAction(withM, { type: 'update_member', id: 'm2', patch: { age: 150 } }).error).toBe('schema');
  });
  it('never reuses member ids after removal', () => {
    let s = applyAction(s0, { type: 'add_member', relation: 'wife' }).state; // m1 self, m2 wife
    s = applyAction(s, { type: 'remove_member', id: 'm2' }).state;
    s = applyAction(s, { type: 'add_member', relation: 'son' }).state;
    expect(s.members.map((m) => m.id)).toEqual(['m1', 'm3']);
  });
});

describe('P0 journey (typed, Hindi)', () => {
  it('reaches complete with the right household', () => {
    const { state, last } = converse(P0);
    expect(state.stage).toBe('complete');
    expect(state.location).toMatchObject({ district: 'gaya', areaType: 'rural' });
    expect(state.members.map((m) => [m.relation, m.name, m.age])).toEqual([
      ['self', 'Ramesh Kumar', 38], ['wife', 'Sunita', 34], ['child', 'Aman', 10], ['child', 'Pooja', 7],
    ]);
    expect(last.text).toContain('कुछ भी जमा नहीं किया गया है');
  });
  it('draft is labelled unofficial and marks the head of household', () => {
    const { state } = converse(P0);
    const d = buildDraft(state, 0);
    expect(d.disclaimer).toMatch(/कुछ भी जमा नहीं/);
    expect(d.members.find((m) => m.isHead)?.name).toBe('Sunita');
    expect(d.entitlement.phhKg).toBe(20);
  });
});

describe('portal companion', () => {
  it('has six steps with the household answers and no secrets', () => {
    const { state } = converse(P0);
    const d = buildDraft(state, 0);
    expect(d.portalUrl).toBe('https://rconline.bihar.gov.in');
    expect(d.companion).toHaveLength(6);
    expect(d.companion.find((c) => c.id === 'members')!.yours.map((y) => y.value)).toEqual(['Ramesh Kumar', 'Sunita', 'Aman', 'Pooja']);
    expect(d.companion.find((c) => c.id === 'registration')!.portalOnly.length).toBeGreaterThan(0);
    expect(JSON.stringify(d.companion)).not.toMatch(/\d{4}\s?\d{4}\s?\d{4}/);
  });
});

describe('entitlement', () => {
  it('uses NFSA figures', () => {
    expect(calcEntitlement('PHH', 4).kgPerMonth).toBe(20);
    expect(calcEntitlement('AAY', 9).kgPerMonth).toBe(35);
  });
});

describe('field correction', () => {
  const upToAge = ['naya ration card banwana hai', 'Gaya', 'gaon', '1', 'Ramesh'];
  it('"my name is wrong" re-asks the name instead of moving on', () => {
    const before = converse(upToAge, 'en');
    expect(before.last.questionId).toBe('member_age:m1');
    const { state, last } = converse([...upToAge, 'You got my name wrong I want to correct it before moving on to age'], 'en');
    expect(last.understood).toBe(true);
    expect(last.questionId).toBe('member_name:m1');
    expect(state.members[0].name).toBeNull();
    expect(converse([...upToAge, 'mera naam galat hai', 'Suresh'], 'hi').state.members[0].name).toBe('Suresh');
  });
  it('"my name is not on another card" does not clear the name', () => {
    const { state } = converse([...upToAge, '40', 'mera naam dusre card par nahi hai']);
    expect(state.members[0].name).toBe('Ramesh');
  });
  it('"kisi aur" does not split the sentence', () => {
    const { state } = converse([...upToAge, '40', 'mera naam kisi aur card par nahi hai']);
    expect(state.members[0].name).toBe('Ramesh');
  });
  it('"before that" re-asks the previous question', () => {
    const { last, state } = converse([...upToAge, 'before that'], 'en');
    expect(last.questionId).toBe('member_name:m1');
    expect(state.members[0].name).toBeNull();
  });
  it('a bare "galat hai" re-asks the previous answer', () => {
    expect(converse(['naya ration card banwana hai', 'Gaya', 'galat hai']).last.questionId).toBe('district');
  });
  it('"district galat hai" later in the flow reopens the district, other answers kept', () => {
    const { state, last } = converse([...upToAge, '40', 'district galat hai', 'Patna']);
    expect(state.location.district).toBe('patna');
    expect(state.members[0]).toMatchObject({ name: 'Ramesh', age: 40 });
    expect(last.questionId).toBe('other_card');
  });
  it('"varg galat hai" reopens the category', () => {
    const r = converse([...upToAge, '40', 'nahi', 'general', 'varg galat hai']);
    expect(r.state.declared.category).toBeNull();
    expect(r.last.questionId).toBe('category');
  });
});

describe('short intent answers', () => {
  it.each([['मौजूदा कार्ड', 'add_member'], ['maujuda card', 'add_member'], ['purana card', 'add_member'], ['naya', 'new_ration_card'], ['नया कार्ड', 'new_ration_card']])('%s → %s', (text, workflow) => {
    const { state, last } = converse([text]);
    expect(state.workflow).toBe(workflow);
    expect(last.understood).toBe(true);
  });
});

describe('pronoun corrections', () => {
  const upToChildName = ['naya ration card banwana hai', 'Gaya', 'gaon', '3 log', 'patni aur beta', 'Ramesh', '30', 'Sunita', '26'];
  it('"उनकी उम्र 25 है" corrects the previous member, not the pending question', () => {
    const before = converse(upToChildName);
    expect(before.last.questionId).toBe('member_name:m3');
    const { state, last } = converse([...upToChildName, 'अरे नहीं नहीं उनकी उम्र 25 है']);
    expect(state.members.find((m) => m.id === 'm2')).toMatchObject({ name: 'Sunita', age: 25 });
    expect(state.members.find((m) => m.id === 'm3')).toMatchObject({ name: null, age: null });
    expect(last.questionId).toBe('member_name:m3');
  });
});
