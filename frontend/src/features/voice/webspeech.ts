import type { STTError, STTHandlers, STTProvider } from './stt';
import { alternatives, silenceDelay } from './endpointing';

// Chrome's SpeechRecognition is server-based: it needs internet. Firefox has none.
type SR = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onstart: (() => void) | null; onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; length: number; [k: number]: { transcript: string } }> }) => void) | null;
  start(): void; stop(): void; abort(): void;
};

const ctor = (): (new () => SR) | null => {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const MAX_MS = 20_000; // cap a turn at 20 s

const mapError = (e: string): STTError =>
  e === 'not-allowed' || e === 'service-not-allowed' ? 'permission_denied'
  : e === 'network' ? 'network'
  : e === 'no-speech' ? 'no_speech'
  : e === 'aborted' ? 'aborted'
  : 'other';

export const webSpeechSTT: STTProvider = {
  id: 'webspeech',
  supported: () => ctor() !== null,
  listen(lang, h: STTHandlers, opts) {
    const C = ctor();
    if (!C) { h.onError('unsupported'); h.onEnd(); return { stop: () => {} }; }
    const rec = new C();
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = true;
    // Continuous + our own silence timer: people pause mid-sentence and Chrome's default cuts them off.
    rec.continuous = true;
    rec.maxAlternatives = 3;
    let finals: Array<ArrayLike<{ transcript: string }>> = [];
    let errored = false;
    const stop = () => { try { rec.stop(); } catch { /* already stopped */ } };
    // Nothing said within 8 s: stop, which reports no_speech.
    let silence: ReturnType<typeof setTimeout> | undefined = setTimeout(stop, 8_000);
    const cap = setTimeout(stop, MAX_MS);
    rec.onstart = () => h.onStart();
    rec.onresult = (e) => {
      const fs: Array<ArrayLike<{ transcript: string }>> = [];
      let interim = '';
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) fs.push(r); else interim += r[0].transcript;
      }
      finals = fs;
      const best = fs.map((r) => r[0].transcript).join(' ');
      const shown = `${best} ${interim}`.trim();
      if (interim) h.onInterim(shown);
      clearTimeout(silence);
      silence = setTimeout(stop, silenceDelay(shown, !!opts?.easy));
    };
    rec.onerror = (e) => { errored = true; h.onError(mapError(e.error)); };
    rec.onend = () => {
      clearTimeout(cap); clearTimeout(silence);
      if (!errored) {
        const alts = alternatives(finals);
        if (alts.length) h.onFinal(alts[0], alts);
        else h.onError('no_speech');
      }
      h.onEnd();
    };
    try { rec.start(); } catch { h.onError('other'); h.onEnd(); }
    return { stop };
  },
};
