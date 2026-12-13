// Reads env vars once. Every key is optional; empty or placeholder values count as "not set".
export type KeyStatus = 'set' | 'not_set';

const PLACEHOLDER = /^(your|xxx|changeme|sk-\.\.\.)/i;

export function keyStatus(value: string | undefined): KeyStatus {
  const v = (value ?? '').trim();
  return v === '' || PLACEHOLDER.test(v) ? 'not_set' : 'set';
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '0.0.0.0',
  llmProvider: process.env.LLM_PROVIDER || 'anthropic',
  llmModel: process.env.LLM_MODEL || 'claude-haiku-5-5',
  speechProvider: process.env.SPEECH_PROVIDER || 'browser',
  keys: {
    anthropic: keyStatus(process.env.ANTHROPIC_API_KEY),
    sarvam: keyStatus(process.env.SARVAM_API_KEY),
    wispr: keyStatus(process.env.WISPR_API_KEY),
  },
};

/** Public status only: never returns key values. */
export function publicConfig(key: 'set' | 'not_set' | 'invalid_key' = config.keys.anthropic, sarvam: 'set' | 'not_set' | 'invalid_key' = config.keys.sarvam) {
  return {
    llm: { provider: config.llmProvider, key, adapterBuilt: config.llmProvider === 'anthropic' },
    speech: {
      provider: config.speechProvider,
      sarvam,
      /** Spec 018: Sarvam speech-to-text is built; users may also bring their own key. */
      sarvamBuilt: true,
      wispr: config.keys.wispr,
      adaptersBuilt: false,
    },
  };
}
