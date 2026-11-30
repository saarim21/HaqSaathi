import type { STTError, STTHandlers, STTProvider } from './stt';

// Chrome's SpeechRecognition is server-based: it needs internet. Firefox has none.
type SR = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onstart: (() => void) | null; onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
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
  listen(lang, h: STTHandlers) {
    const C = ctor();
    if (!C) { h.onError('unsupported'); h.onEnd(); return { stop: () => {} }; }
    const rec = new C();
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    let finalText = '';
    let errored = false;
    const timer = setTimeout(() => rec.stop(), MAX_MS);
    rec.onstart = () => h.onStart();
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      if (interim) h.onInterim(finalText + interim);
    };
    rec.onerror = (e) => { errored = true; h.onError(mapError(e.error)); };
    rec.onend = () => {
      clearTimeout(timer);
      if (!errored) {
        if (finalText.trim()) h.onFinal(finalText.trim());
        else h.onError('no_speech');
      }
      h.onEnd();
    };
    try { rec.start(); } catch { h.onError('other'); h.onEnd(); }
    return { stop: () => { try { rec.stop(); } catch { /* already stopped */ } } };
  },
};
