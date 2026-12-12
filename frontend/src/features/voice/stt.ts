export type STTError = 'permission_denied' | 'network' | 'no_speech' | 'unsupported' | 'aborted' | 'other';

export type STTHandlers = {
  onStart: () => void;
  onInterim: (text: string) => void;
  /** Best transcript, plus the recogniser's alternatives (best first) when it has them. */
  onFinal: (text: string, alternatives?: string[]) => void;
  onError: (e: STTError) => void;
  onEnd: () => void;
};

export interface STTProvider {
  id: 'webspeech' | 'sarvam' | 'wispr';
  supported(): boolean;
  /** Starts one push-to-talk turn. Returns a stop function. */
  listen(lang: 'hi' | 'en', h: STTHandlers, opts?: { easy?: boolean }): { stop: () => void };
}
