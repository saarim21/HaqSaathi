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

import { voiceDetector } from '@frontend/features/voice/endpointing';
describe('voiceDetector (Sarvam auto-stop, spec 018 AC-22)', () => {
  // Feed readings every 100 ms; returns [stop reason, time] or null.
  const run = (levels: (t: number) => number, ms = 25_000, silence = 1800) => {
    const v = voiceDetector({ noSpeechMs: 6000, maxMs: 20_000 });
    for (let t = 0; t <= ms; t += 100) { const r = v.push(levels(t), t, silence); if (r) return [r, t] as const; }
    return null;
  };
  const noise = (t: number) => 0.004 + 0.002 * Math.sin(t / 37);
  it('quiet room: stops ~1.8 s after the person stops talking', () => {
    const r = run((t) => (t > 500 && t < 2500 ? (t % 400 < 300 ? 0.12 : 0.006) : noise(t)));
    expect(r?.[0]).toBe('silence'); expect(r![1]).toBeGreaterThan(4000); expect(r![1]).toBeLessThan(5000);
  });
  it('steady fan/TV noise: still stops after speech ends, long before the 20 s cap', () => {
    const fan = (t: number) => 0.045 + 0.005 * Math.sin(t / 53);
    const r = run((t) => (t > 1000 && t < 3000 ? (t % 400 < 300 ? 0.2 : 0.05) : fan(t)));
    expect(r?.[0]).toBe('silence'); expect(r![1]).toBeLessThan(6000);
  });
  it('long continuous talk with word gaps is not cut off', () => {
    const r = run((t) => (t < 8000 ? (t % 500 < 400 ? 0.1 : 0.008) : noise(t)));
    expect(r?.[0]).toBe('silence'); expect(r![1]).toBeGreaterThan(9000);
  });
  it('a short word right at the start still counts as speech', () => {
    const r = run((t) => (t < 400 ? 0.1 : noise(t)));
    expect(r?.[0]).toBe('silence');
  });
  it('nothing said → no_speech after 6 s', () => {
    expect(run(noise)?.[0]).toBe('no_speech');
  });
});
