// Spec 015 AC-14/AC-15: when listening stops, and which transcripts are tried.
import { describe, expect, it } from 'vitest';
import { alternatives, HOLD_MS, SILENCE_MS, silenceDelay } from '@frontend/features/voice/endpointing';

describe('silence before stopping', () => {
  it.each([
    ['mere ghar mein 4 log hain', SILENCE_MS], ['mere ghar mein 4 log aur', HOLD_MS], ['umm', HOLD_MS], ['my wife and', HOLD_MS],
    ['हम चार लोग हैं', SILENCE_MS], ['हम चार लोग और', HOLD_MS], ['matlab', HOLD_MS], ['', SILENCE_MS],
  ])('"%s" → %i ms', (t, ms) => expect(silenceDelay(t)).toBe(ms));
});

describe('recognition alternatives', () => {
  const r = (...ts: string[]) => ts.map((transcript) => ({ transcript }));
  it('best first, then the last segment swapped for other guesses, no duplicates', () => {
    expect(alternatives([r('mera naam'), r('seeta hai', 'sita hai', 'seeta hai')])).toEqual(['mera naam seeta hai', 'mera naam sita hai']);
  });
  it('empty when nothing final', () => expect(alternatives([])).toEqual([]));
});

import { EASY_HOLD_MS, EASY_SILENCE_MS } from '@frontend/features/voice/endpointing';
describe('Easy mode patience (spec 016 AC-5)', () => {
  it('waits longer, and longer still after a connector', () => {
    expect(silenceDelay('hum chaar log hain', true)).toBe(EASY_SILENCE_MS);
    expect(silenceDelay('hum chaar log aur', true)).toBe(EASY_HOLD_MS);
  });
});

import { END_MS, EASY_END_MS, endDelay } from '@frontend/features/voice/endpointing';
describe('after speech ended (AC-14)', () => {
  it('short wait, unless the last word says more is coming', () => {
    expect(endDelay('hum chaar log hain')).toBe(END_MS);
    expect(endDelay('hum chaar log hain', true)).toBe(EASY_END_MS);
    expect(endDelay('meri patni aur')).toBe(HOLD_MS);
  });
});
