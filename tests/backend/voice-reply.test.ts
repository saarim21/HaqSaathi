// Spec 018 AC-19..22: reply in the spoken language. fetch is mocked; no network.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Fastify from 'fastify';
import { Writable } from 'node:stream';
import { config } from '../../backend/src/config';
import { registerRateLimit, resetGuards, sarvamEnvStatus } from '../../backend/src/middleware/guard';
import { voiceReplyRoutes } from '../../backend/src/features/voice-reply/route';
import { TRANSLATE_URL, TTS_URL } from '../../backend/src/features/voice-reply/provider';

const USER_KEY = 'sk_user_1234567890';
const TEXT = 'How many people are in your family?';
let logs = '';
function app() {
  logs = '';
  const stream = new Writable({ write(c, _e, cb) { logs += c.toString(); cb(); } });
  const a = Fastify({ logger: { level: 'info', stream }, disableRequestLogging: true });
  registerRateLimit(a);
  voiceReplyRoutes(a);
  return a;
}
const body = { text: TEXT, from: 'en', to: 'ta-IN', speak: true };
const post = (a: ReturnType<typeof app>, b: unknown = body, headers: Record<string, string> = { 'x-sarvam-key': USER_KEY }) =>
  a.inject({ method: 'POST', url: '/api/voice-reply', headers, payload: b as object });

const fetchMock = vi.fn();
type R = [number, unknown?];
const sarvam = (translate: R, tts: R = [200, { audios: ['QUJD', 'REVG'] }]) => fetchMock.mockImplementation(async (url: string) => {
  const [status, json = {}] = url === TRANSLATE_URL ? translate : tts;
  return new Response(JSON.stringify(json), { status });
});
const sent = (url: string) => JSON.parse(fetchMock.mock.calls.find((c) => c[0] === url)![1].body);

beforeEach(() => { vi.stubGlobal('fetch', fetchMock); fetchMock.mockReset(); });
afterEach(() => { vi.unstubAllGlobals(); resetGuards(); config.keys.sarvam = 'not_set'; delete process.env.SARVAM_API_KEY; });

describe('/api/voice-reply', () => {
  it('translates then voices the reply (AC-19)', async () => {
    sarvam([200, { translated_text: 'உங்கள் குடும்பத்தில் எத்தனை பேர்?' }]);
    expect((await post(app())).json()).toEqual({ status: 'ok', text: 'உங்கள் குடும்பத்தில் எத்தனை பேர்?', audio: 'QUJDREVG' });
    expect(sent(TRANSLATE_URL)).toMatchObject({ input: TEXT, source_language_code: 'en-IN', target_language_code: 'ta-IN', model: 'mayura:v1' });
    expect(sent(TTS_URL)).toMatchObject({ text: 'உங்கள் குடும்பத்தில் எத்தனை பேர்?', language_code: 'ta-IN', model: 'bulbul:v3', output_audio_codec: 'mp3' });
    expect(fetchMock.mock.calls[0][1].headers['api-subscription-key']).toBe(USER_KEY);
  });
  it('muted: no voice call', async () => {
    sarvam([200, { translated_text: 'x' }]);
    expect((await post(app(), { ...body, speak: false })).json()).toEqual({ status: 'ok', text: 'x', audio: null });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('voice fails → translation still returned, audio null', async () => {
    sarvam([200, { translated_text: 'x' }], [500]);
    expect((await post(app())).json()).toEqual({ status: 'ok', text: 'x', audio: null });
  });
  it('maps translate errors; a rejected server key is remembered', async () => {
    sarvam([402]); expect((await post(app())).json()).toEqual({ status: 'no_credits' });
    process.env.SARVAM_API_KEY = 'sk_env_0987654321'; config.keys.sarvam = 'set';
    sarvam([403]); expect((await post(app(), body, {})).json()).toEqual({ status: 'invalid_key' });
    expect(sarvamEnvStatus()).toBe('invalid_key');
  });
  it('no key → not_set, Sarvam never called', async () => {
    expect((await post(app(), body, {})).json()).toEqual({ status: 'not_set' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('rejects bad input (AC-22)', async () => {
    for (const b of [{ ...body, to: 'hi-IN' }, { ...body, to: 'xx' }, { ...body, from: 'ta' }, { ...body, text: '' }, { ...body, text: 'a'.repeat(1001) }]) {
      expect((await post(app(), b)).statusCode).toBe(400);
    }
  });
  it('never logs the text or the key', async () => {
    sarvam([500]);
    await post(app());
    expect(logs).toContain('api_500');
    expect(logs).not.toContain(TEXT); expect(logs).not.toContain(USER_KEY);
  });
});
