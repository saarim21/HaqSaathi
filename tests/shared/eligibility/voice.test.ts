// Spec 014 AC-23…26 / spec 015 AC-9…13: scheme-check voice answers as people actually say them.
import { describe, expect, it } from 'vitest';
import { extraAnswers, matchDetailed, parseSavedAnswers, type MatchResult } from '@shared/eligibility';
import type { EligibilityField } from '@shared/kb';

const v = (value: string | number): MatchResult => ({ kind: 'value', value });
const rows: Array<[EligibilityField, string, MatchResult]> = [
  // last said / corrections
  ['gender', 'female… no male', v('male')],
  ['gender', 'female, sorry, male', v('male')],
  ['gender', 'mahila nahi, purush', v('male')],
  ['gender', 'umm main aurat hoon', v('female')],
  ['gender', 'मैं महिला हूं', v('female')],
  ['gender', 'I am a woman', v('female')],
  ['gender', 'man', v('male')],
  ['gender', 'transgender', v('transgender')],
  // negation
  ['maritalStatus', 'not married', v('unmarried')],
  ['maritalStatus', 'married nahi hoon', v('unmarried')],
  ['maritalStatus', 'shaadi nahi hui', v('unmarried')],
  ['maritalStatus', 'शादी नहीं हुई', v('unmarried')],
  ['maritalStatus', 'vidhwa hoon', v('widowed')],
  ['maritalStatus', 'married, I mean widowed', v('widowed')],
  ['maritalStatus', 'haan shaadi ho gayi hai', v('married')],
  ['area', 'gaon mein nahi, shahar mein', v('urban')],
  ['area', 'not in a village', v('urban')],
  ['area', 'hum gaon mein rehte hain', v('rural')],
  ['employment', 'naukri nahi hai', v('unemployed')],
  ['employment', 'apna kaam karta hoon', v('self_employed')],
  ['employment', 'I am not employed', v('unemployed')],
  // yes/no
  ['disability', 'nahi', v('no')],
  ['disability', 'haan ji', v('yes')],
  ['bpl', 'umm haan hai', v('yes')],
  ['bpl', 'nahi hai', v('no')],
  ['student', 'no I am not a student', v('no')],
  // numbers
  ['age', 'chhattis saal', v(36)],
  ['age', 'thirty two', v(32)],
  ['age', '35, sorry 45', v(45)],
  ['age', 'मेरी उम्र बयालीस साल है', v(42)],
  ['income', '1,20,000', v(120000)],
  ['income', 'dedh lakh', v(150000)],
  ['income', '15 hazaar mahina', v(180000)],
  ['income', '1 lakh, sorry 2 lakh', v(200000)],
  // state / category
  ['state', 'Bihar', v('BR')],
  ['state', 'main Patna, Bihar se hoon', v('BR')],
  ['state', 'Karnataka nahi, Tamil Nadu', v('TN')],
  ['category', 'OBC', v('obc')],
  ['category', 'anusuchit jati', v('sc')],
  ['category', 'adivasi', v('st')],
  // ambiguity: two options, no correction → ask
  ['gender', 'male female', { kind: 'ambiguous', options: ['male', 'female'] }],
  ['area', 'gaon aur shahar dono', { kind: 'ambiguous', options: ['rural', 'urban'] }],
  // commands
  ['gender', 'go back', { kind: 'command', command: 'back' }],
  ['age', 'pichla sawal', { kind: 'command', command: 'back' }],
  ['state', 'repeat', { kind: 'command', command: 'repeat' }],
  ['state', 'फिर से बोलो', { kind: 'command', command: 'repeat' }],
  ['bpl', 'start over', { kind: 'command', command: 'restart' }],
  ['bpl', 'शुरू से', { kind: 'command', command: 'restart' }],
  // unsure / nothing
  ['income', 'pata nahi', { kind: 'unsure' }],
  ['gender', 'skip', { kind: 'unsure' }],
  ['gender', 'what is the weather', { kind: 'none' }],
  ['gender', '', { kind: 'none' }],
];

describe('scheme-check voice answers', () => {
  it.each(rows)('%s: "%s"', (field, input, expected) => expect(matchDetailed(field, input)).toEqual(expected));
});

describe('several answers in one sentence (strong signals only)', () => {
  it("I'm a 45 year old widow from Bihar", () => {
    expect(extraAnswers("I'm a 45 year old widow from Bihar", {}, 'gender')).toEqual({ age: 45, maritalStatus: 'widowed', state: 'BR' });
    expect(extraAnswers("I'm a 45 year old widow from Bihar", {}, 'age')).toEqual({ gender: 'female', maritalStatus: 'widowed', state: 'BR' });
  });
  it('Hindi: main 60 saal ki vidhwa hoon, gaon mein rehti hoon, BPL card hai', () => {
    expect(extraAnswers('main 60 saal ki vidhwa hoon, gaon mein rehti hoon, BPL card hai', {}, 'gender'))
      .toEqual({ age: 60, maritalStatus: 'widowed', area: 'rural', bpl: 'yes' });
  });
  it('never overrides an existing answer and ignores weak signals', () => {
    expect(extraAnswers('45 year old from Bihar', { age: 30, state: 'KA' }, 'gender')).toEqual({});
    expect(extraAnswers('I have 2 children', {}, 'gender')).toEqual({}); // a number without an age word is not an age
    expect(extraAnswers('shaadi mein gaye the', {}, 'gender')).toEqual({}); // bare "shaadi" is not a marital status
  });
});

describe('saved answers are validated', () => {
  it('accepts known fields, rejects anything else', () => {
    expect(parseSavedAnswers({ gender: 'female', age: 45, bpl: null })).toEqual({ gender: 'female', age: 45, bpl: null });
    expect(parseSavedAnswers({ gender: 'female', hacked: 1 })).toBeNull();
    expect(parseSavedAnswers({ age: { x: 1 } })).toBeNull();
    expect(parseSavedAnswers('nope')).toBeNull();
  });
});
