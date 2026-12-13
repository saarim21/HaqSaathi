// Sarvam speech-to-text (spec 018). The audio and the key only pass through memory here:
// nothing is stored, and neither the audio, the transcript nor the key is logged.
export type SttError = { status: 'not_set' } | { status: 'invalid_key' } | { status: 'no_credits' } | { status: 'error'; reason: string };
export type SttResult =
  | { status: 'ok'; transcript: string; alternatives: string[]; detected: string | null; translated: string | null }
  | SttError;
type One = { status: 'ok'; transcript: string; language: string | null } | SttError;

export const SARVAM_URL = 'https://api.sarvam.ai/speech-to-text';
const MODEL = 'saaras:v4';
const TIMEOUT_MS = 9_000; // shorter than the browser's 10 s abort, so the browser always gets a reply

/** One Sarvam call. translate: any Indian language → English, source auto-detected. transcribe: in the chosen language. */
export async function transcribe(audio: Buffer, mime: string, lang: 'hi' | 'en', key: string, mode: 'transcribe' | 'translate' = 'transcribe'): Promise<One> {
  const form = new FormData();
  const ext = mime.includes('mp4') ? 'mp4' : mime.includes('ogg') ? 'ogg' : mime.includes('wav') ? 'wav' : 'webm';
  form.append('file', new Blob([new Uint8Array(audio)], { type: mime.split(';')[0] }), `audio.${ext}`);
  form.append('model', MODEL);
  form.append('mode', mode);
  form.append('language_code', mode === 'translate' ? 'unknown' : lang === 'hi' ? 'hi-IN' : 'en-IN');
  try {
    const r = await fetch(SARVAM_URL, { method: 'POST', headers: { 'api-subscription-key': key }, body: form, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (r.status === 403 || r.status === 401) return { status: 'invalid_key' };
    if (r.status === 402) return { status: 'no_credits' };
    if (r.status === 429) return { status: 'error', reason: 'rate_limit' };
    if (!r.ok) return { status: 'error', reason: `api_${r.status}` };
    const j = (await r.json()) as { transcript?: unknown; language_code?: unknown };
    return { status: 'ok', transcript: typeof j.transcript === 'string' ? j.transcript.trim() : '', language: typeof j.language_code === 'string' ? j.language_code : null };
  } catch (err) {
    return { status: 'error', reason: (err as Error)?.name === 'TimeoutError' ? 'timeout' : 'network' };
  }
}

const HOME = /^(hi|en)(-|$)/i; // languages the engine reads natively

/** Spec 018 AC-14..16: translate (auto-detect) and chosen-language transcribe in parallel, ordered by detected language. */
export async function transcribeBoth(audio: Buffer, mime: string, lang: 'hi' | 'en', key: string): Promise<SttResult> {
  const [t, n] = await Promise.all([transcribe(audio, mime, lang, key, 'translate'), transcribe(audio, mime, lang, key, 'transcribe')]);
  const tOk = t.status === 'ok' ? t : null;
  const nOk = n.status === 'ok' ? n : null;
  if (!tOk && !nOk) {
    // Both failed: the more serious error wins (key rejected, then no credits, then the first error).
    for (const s of ['invalid_key', 'no_credits'] as const) if (t.status === s || n.status === s) return { status: s };
    return t as SttError;
  }
  const detected = tOk?.language ?? nOk?.language ?? null;
  const translated = tOk?.transcript || null;
  const native = nOk?.transcript || null;
  // Hindi/English (or not detected): the chosen-language text first, it keeps names and districts as said.
  const ordered = !detected || HOME.test(detected) ? [native, translated] : [translated, native];
  const alternatives = [...new Set(ordered.filter((x): x is string => !!x))];
  return { status: 'ok', transcript: alternatives[0] ?? '', alternatives, detected, translated };
}
