/** provider: the chosen engine stopped working for this session (e.g. Sarvam key rejected); the next tap uses another. */
export type STTError = 'permission_denied' | 'network' | 'no_speech' | 'unsupported' | 'aborted' | 'provider' | 'other';

export type STTHandlers = {
  onStart: () => void;
  onInterim: (text: string) => void;
  /** Best transcript, plus the recogniser's alternatives (best first) when it has them. */
  /** info (Sarvam, spec 018): the English translation, if any, and the detected spoken language (e.g. 'ta-IN'). */
  onFinal: (text: string, alternatives?: string[], info?: { translated?: string | null; detected?: string | null }) => void;
  onError: (e: STTError) => void;
  onEnd: () => void;
};

export interface STTProvider {
  id: 'webspeech' | 'sarvam' | 'wispr';
  supported(): boolean;
  /** Starts one push-to-talk turn. Returns a stop function. */
  listen(lang: 'hi' | 'en', h: STTHandlers, opts?: { easy?: boolean }): { stop: () => void };
}

/** Spec 018: which engine listens. Sarvam when a key exists (user's or server's), it has not been turned off
 *  this session (key rejected / no credits / 2 failures in a row), and the browser can record audio. */
export function pickSTT(o: { userKey: boolean; serverKey: boolean; off: boolean; failures: number; canRecord: boolean }): 'sarvam' | 'webspeech' {
  return (o.userKey || o.serverKey) && !o.off && o.failures < 2 && o.canRecord ? 'sarvam' : 'webspeech';
}
