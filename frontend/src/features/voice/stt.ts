export type STTError = 'permission_denied' | 'network' | 'no_speech' | 'unsupported' | 'aborted' | 'other';

export type STTHandlers = {
  onStart: () => void;
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (e: STTError) => void;
  onEnd: () => void;
};

export interface STTProvider {
  id: 'webspeech' | 'sarvam' | 'wispr';
  supported(): boolean;
  /** Starts one push-to-talk turn. Returns a stop function. */
  listen(lang: 'hi' | 'en', h: STTHandlers): { stop: () => void };
}
