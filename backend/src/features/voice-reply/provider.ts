// Spec 018 AC-18..22: translate an engine reply (Hindi/English) into the language the user spoke, and voice it.
// Text and audio only pass through memory; neither is logged.
export type ReplyResult =
  | { status: 'ok'; text: string; audio: string | null }
  | { status: 'not_set' } | { status: 'invalid_key' } | { status: 'no_credits' } | { status: 'error'; reason: string };

export const TRANSLATE_URL = 'https://api.sarvam.ai/translate';
export const TTS_URL = 'https://api.sarvam.ai/text-to-speech';
/** Languages Sarvam can both translate into (mayura:v1) and speak (bulbul:v3), other than Hindi/English. */
export const REPLY_LANGS = ['bn-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN'] as const;
const TIMEOUT_MS = 8_000;

async function call(url: string, key: string, body: unknown): Promise<{ ok: true; json: Record<string, unknown> } | { ok: false; r: ReplyResult }> {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'api-subscription-key': key, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (r.status === 403 || r.status === 401) return { ok: false, r: { status: 'invalid_key' } };
    if (r.status === 402) return { ok: false, r: { status: 'no_credits' } };
    if (r.status === 429) return { ok: false, r: { status: 'error', reason: 'rate_limit' } };
    if (!r.ok) return { ok: false, r: { status: 'error', reason: `api_${r.status}` } };
    return { ok: true, json: (await r.json()) as Record<string, unknown> };
  } catch (err) {
    return { ok: false, r: { status: 'error', reason: (err as Error)?.name === 'TimeoutError' ? 'timeout' : 'network' } };
  }
}

export async function voiceReply(text: string, from: 'hi' | 'en', to: string, speak: boolean, key: string): Promise<ReplyResult> {
  const t = await call(TRANSLATE_URL, key, { input: text, source_language_code: from === 'hi' ? 'hi-IN' : 'en-IN', target_language_code: to, model: 'mayura:v1', mode: 'modern-colloquial' });
  if (!t.ok) return t.r;
  const translated = typeof t.json.translated_text === 'string' ? t.json.translated_text.trim() : '';
  if (!translated) return { status: 'error', reason: 'empty' };
  if (!speak) return { status: 'ok', text: translated, audio: null };
  // The voice failing still leaves the translation usable (the browser shows it silently).
  const v = await call(TTS_URL, key, { text: translated.slice(0, 2500), language_code: to, model: 'bulbul:v3', output_audio_codec: 'mp3' });
  const audios = v.ok && Array.isArray(v.json.audios) ? v.json.audios.filter((a): a is string => typeof a === 'string') : [];
  return { status: 'ok', text: translated, audio: audios.length ? audios.join('') : null };
}
