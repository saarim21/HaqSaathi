// Spec 015 AC-14: the Web Speech mic stops by itself when the person stops speaking.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { webSpeechSTT } from '@frontend/features/voice/webspeech';
import { END_MS, HOLD_MS } from '@frontend/features/voice/endpointing';

class FakeSR {
  static last: FakeSR;
  lang = ''; interimResults = false; continuous = false; maxAlternatives = 1;
  onstart: (() => void) | null = null; onend: (() => void) | null = null; onspeechend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onresult: ((e: unknown) => void) | null = null;
  stopped = 0;
  constructor() { FakeSR.last = this; }
  start() { this.onstart?.(); }
  stop() { this.stopped++; this.onend?.(); }
  abort() {}
  say(text: string, final: boolean) {
    const r = Object.assign([{ transcript: text }], { isFinal: final });
    this.onresult?.({ resultIndex: 0, results: [r] });
  }
}

beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('window', { webkitSpeechRecognition: FakeSR }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const listen = () => {
  const h = { onStart: vi.fn(), onInterim: vi.fn(), onFinal: vi.fn(), onError: vi.fn(), onEnd: vi.fn() };
  webSpeechSTT.listen('hi', h);
  return { h, sr: FakeSR.last };
};

describe('Web Speech stops by itself (AC-14)', () => {
  it('final words, then quiet → stops after the short end delay and sends the answer', () => {
    const { h, sr } = listen();
    sr.say('hum chaar log', false);
    sr.say('hum chaar log hain', true);
    vi.advanceTimersByTime(END_MS - 1);
    expect(sr.stopped).toBe(0);
    vi.advanceTimersByTime(1);
    expect(sr.stopped).toBe(1);
    expect(h.onFinal).toHaveBeenCalledWith('hum chaar log hain', ['hum chaar log hain']);
  });
  it('the browser\'s end-of-speech signal stops it too', () => {
    const { sr } = listen();
    sr.say('Gaya', false);
    sr.onspeechend?.();
    vi.advanceTimersByTime(END_MS);
    expect(sr.stopped).toBe(1);
  });
  it('repeated events with the same text do not keep the mic open', () => {
    const { sr } = listen();
    sr.say('Patna', true);
    for (let i = 0; i < 10; i++) { vi.advanceTimersByTime(END_MS / 2); if (!sr.stopped) sr.say('Patna', true); }
    expect(sr.stopped).toBe(1);
  });
  it('a trailing "aur" waits longer for the rest', () => {
    const { sr } = listen();
    sr.say('meri patni aur', true);
    vi.advanceTimersByTime(END_MS);
    expect(sr.stopped).toBe(0);
    vi.advanceTimersByTime(HOLD_MS - END_MS);
    expect(sr.stopped).toBe(1);
  });
});
