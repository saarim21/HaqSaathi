// Spec 015 AC-1…AC-4: the utterance table. Input → what the rules should see.
import { describe, expect, it } from 'vitest';
import { cleanUtterance, MAX_UTTERANCE } from '@shared/engine';
import { findNumbers, tokenize } from '../../../shared/engine/normalise';

const rows: Array<[string, string, boolean?]> = [
  // fillers
  ['umm mera naam Ram hai', 'mera naam ram hai'],
  ['uh, I live in Patna', 'i live in patna'],
  ['arre yaar 4 log hain', '4 log hain'],
  ['dekhiye hum gaon mein rehte hain', 'hum gaon mein rehte hain'],
  ['उम्म, मेरा नाम सीता है', 'मेरा नाम सीता है'],
  ['accha toh hum 5 log hain', 'hum 5 log hain'],
  ['you know, we are six people', 'we are six people'],
  // soft yes on its own survives
  ['hmm', 'hmm'],
  ['accha', 'accha'],
  ['अच्छा', 'अच्छा'],
  // leading markers are fillers
  ['actually I am 45', 'i am 45'],
  ['sorry, Patna', 'patna'],
  // corrections: number replaces number
  ['35, sorry 45', '45', true],
  ['umar 35 no wait 45', 'umar 45', true],
  ['3 log hain, I mean 4', '4 log hain', true],
  ['do bachche, nahi nahi, teen bachche', 'teen bachche', true],
  ['मेरी उम्र 30 है, माफ कीजिए 32', 'मेरी उम्र 32 है', true],
  // corrections: word replaces last content word
  ['mera naam Ram hai, sorry, Shyam', 'mera naam shyam', true],
  ['gaon mein, matlab shahar', 'shahar', true],
  ['Gaya, I mean Patna', 'patna', true],
  ['Patna, galti se, Nalanda', 'nalanda', true],
  // long restatement replaces everything
  ['hum chaar log hain, actually hum paanch log hain', 'hum paanch log hain', true],
  // nothing after the marker: no correction
  ['nahi nahi', 'nahi nahi'],
  ['wait', 'wait'],
  // ordinary sentences untouched
  ['mere ghar mein 4 log hain', 'mere ghar mein 4 log hain'],
  ['naya ration card banwana hai', 'naya ration card banwana hai'],
  ['', ''],
];

describe('spec 015 AC-1/AC-2: fillers and self-corrections', () => {
  it.each(rows)('%s → %s', (input, text, corrected = false) => {
    const c = cleanUtterance(input);
    expect(c.text).toBe(text);
    expect(c.corrected).toBe(corrected);
  });
});

describe('spec 015 AC-3: number words', () => {
  const num = (s: string) => findNumbers(tokenize(s), { allowDo: true }).map((h) => h.value);
  it.each([
    ['chhattis saal', [36]], ['बयालीस', [42]], ['ikkis', [21]], ['pachpan', [55]], ['निन्यानवे', [99]], ['sau', [100]],
    ['thirty two', [32]], ['forty-five years', [45]], ['sixty five', [65]], ['twenty', [20]], ['two', [2]],
  ])('%s → %j', (s, v) => expect(num(s as string)).toEqual(v));
});

describe('spec 015 AC-4: length cap', () => {
  it('caps rule input at 500 characters', () => {
    expect(cleanUtterance('ram '.repeat(400)).text.length).toBeLessThanOrEqual(MAX_UTTERANCE);
  });
});

// Spec 015 AC-7: "undo" is recognised only as the whole reply, and the reply re-asks the restored question.
import { createSession, isUndo, startSession, undoResponse } from '@shared/engine';
describe('undo', () => {
  it.each(['undo', 'Undo.', 'umm undo', 'wapas karo', 'पिछला हटाओ'])('"%s" is undo', (t) => expect(isUndo(t)).toBe(true));
  it.each(['undo the district and say Patna', 'wapas jana hai', 'Gaya'])('"%s" is not undo', (t) => expect(isUndo(t)).toBe(false));
  it('response says it undid and asks the question again', () => {
    const s = startSession(createSession({ sessionId: 't', language: 'en', mode: 'nokey', now: 0 })).state;
    expect(undoResponse(s).text).toMatch(/^Done, I undid/);
  });
});

// Spec 015 AC-24: of the recogniser's guesses, never pick one that "corrects" a name to what is already recorded.
import { bestAlternative } from '@shared/engine';
import { converse } from '../../helpers/run';
describe('recognition alternatives (engine)', () => {
  it('prefers the guess that actually changes the misheard name', () => {
    const { state } = converse(['मुझे नया राशन कार्ड बनवाना है', 'गया', 'गांव', 'दो लोग', 'माँ', 'सोनिया सिंह', '30', 'पदम सिंह']);
    expect(bestAlternative(['उनका नाम पदम सिंह है', 'उनका नाम पद्म सिंह है'], state)).toBe('उनका नाम पद्म सिंह है');
  });
});
