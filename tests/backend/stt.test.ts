// Spec 018: Sarvam speech-to-text route. fetch is mocked; no network.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Fastify from 'fastify';
import { Writable } from 'node:stream';
import { config } from '../../backend/src/config';
import { registerRateLimit, resetGuards, sarvamEnvStatus } from '../../backend/src/middleware/guard';
import { sttRoutes } from '../../backend/src/features/stt/route';
import { SARVAM_URL } from '../../backend/src/features/stt/provider';

const USER_KEY = 'sk_user_1234567890';
const ENV_KEY = 'sk_env_0987654321';
const AUDIO = Buffer.from('fake-opus-audio-bytes');

let logs = '';
function app() {
  logs = '';
  const stream = new Writable({ write(c, _e, cb) { logs += c.toString(); cb(); } });
  const a = Fastify({ logger: { level: 'info', stream }, disableRequestLogging: true });
  registerRateLimit(a);
  sttRoutes(a);
  return a;
}
const post = (a: ReturnType<typeof app>, headers: Record<string, string> = {}, body: Buffer = AUDIO) =>
  a.inject({ method: 'POST', url: '/api/stt', headers: { 'content-type': 'audio/webm;codecs=opus', ...headers }, payload: body });

const fetchMock = vi.fn();
type R = [number, unknown?];
/** Sarvam answers per mode: translate (auto-detect → English) and transcribe (chosen language). */
const sarvam = (translate: R, transcribe: R = translate) => fetchMock.mockImplementation(async (_u: string, init: { body: FormData }) => {
  const [status, json = {}] = init.body.get('mode') === 'translate' ? translate : transcribe;
  return new Response(JSON.stringify(json), { status });
});
const reply = (status: number, json: unknown = {}) => sarvam([status, json]);

beforeEach(() => { vi.stubGlobal('fetch', fetchMock); fetchMock.mockReset(); });
afterEach(() => { vi.unstubAllGlobals(); resetGuards(); config.keys.sarvam = 'not_set'; delete process.env.SARVAM_API_KEY; });

const withEnvKey = () => { process.env.SARVAM_API_KEY = ENV_KEY; config.keys.sarvam = 'set'; };
const sentKey = () => (fetchMock.mock.calls[0][1].headers as Record<string, string>)['api-subscription-key'];

describe('/api/stt key order', () => {
  it('no key anywhere → not_set, Sarvam never called', async () => {
    expect((await post(app())).json()).toEqual({ status: 'not_set' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('a placeholder user key counts as not set', async () => {
    expect((await post(app(), { 'x-sarvam-key': 'your_sarvam_api_key_here' })).json()).toEqual({ status: 'not_set' });
  });
  it('user key beats the server key', async () => {
    withEnvKey(); reply(200, { transcript: ' namaste ' });
    const r = await post(app(), { 'x-sarvam-key': USER_KEY });
    expect(r.json()).toMatchObject({ status: 'ok', transcript: 'namaste' });
    expect(sentKey()).toBe(USER_KEY);
    expect(fetchMock.mock.calls[0][0]).toBe(SARVAM_URL);
  });
  it('falls back to the server key', async () => {
    withEnvKey(); reply(200, { transcript: 'gaya' });
    expect((await post(app())).json()).toMatchObject({ status: 'ok', transcript: 'gaya' });
    expect(sentKey()).toBe(ENV_KEY);
  });
  it('makes two calls: translate with auto-detect, and transcribe in the chosen language (AC-14)', async () => {
    withEnvKey(); reply(200, { transcript: 'x' });
    await post(app(), { 'x-lang': 'en' });
    const forms = fetchMock.mock.calls.map((c) => c[1].body as FormData);
    expect(forms.map((f) => [f.get('mode'), f.get('language_code')]).sort()).toEqual([['transcribe', 'en-IN'], ['translate', 'unknown']]);
    for (const f of forms) { expect(f.get('model')).toBe('saaras:v4'); expect(f.get('file')).toBeInstanceOf(Blob); }
  });

});

describe('/api/stt status mapping', () => {
  it.each([[403, 'invalid_key'], [402, 'no_credits']])('%i → %s', async (code, status) => {
    reply(code); expect((await post(app(), { 'x-sarvam-key': USER_KEY })).json()).toEqual({ status });
  });
  it.each([[429, 'rate_limit'], [500, 'api_500']])('%i → error %s', async (code, reason) => {
    reply(code); expect((await post(app(), { 'x-sarvam-key': USER_KEY })).json()).toEqual({ status: 'error', reason });
  });
  it('network failure → error network', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    expect((await post(app(), { 'x-sarvam-key': USER_KEY })).json()).toEqual({ status: 'error', reason: 'network' });
  });
  it('timeout → error timeout', async () => {
    fetchMock.mockRejectedValueOnce(Object.assign(new Error('t'), { name: 'TimeoutError' }));
    expect((await post(app(), { 'x-sarvam-key': USER_KEY })).json()).toEqual({ status: 'error', reason: 'timeout' });
  });
  it('a rejected server key is not retried for 5 minutes; a user key is never cached', async () => {
    withEnvKey(); reply(403);
    expect((await post(app())).json()).toEqual({ status: 'invalid_key' });
    expect(sarvamEnvStatus()).toBe('invalid_key');
    expect((await post(app())).json()).toEqual({ status: 'invalid_key' });
    expect(fetchMock).toHaveBeenCalledTimes(2); // the first turn's two calls; the second turn never reaches Sarvam
    resetGuards(); reply(403);
    await post(app(), { 'x-sarvam-key': USER_KEY });
    expect(sarvamEnvStatus()).toBe('set');
  });
});

describe('/api/stt any Indian language (AC-15, AC-16)', () => {
  const U = { 'x-sarvam-key': USER_KEY, 'x-lang': 'en' };
  it('Tamil detected → English translation first, chosen-language text as fallback', async () => {
    sarvam([200, { transcript: 'No, there are two children.', language_code: 'ta-IN' }], [200, { transcript: 'Illa, 2 pasanga irukkunga.' }]);
    expect((await post(app(), U)).json()).toEqual({ status: 'ok', transcript: 'No, there are two children.', alternatives: ['No, there are two children.', 'Illa, 2 pasanga irukkunga.'], detected: 'ta-IN', translated: 'No, there are two children.' });
  });
  it('Hindi detected → the Hindi text first (names stay as said)', async () => {
    sarvam([200, { transcript: 'My name is Ramesh.', language_code: 'hi-IN' }], [200, { transcript: 'मेरा नाम रमेश है' }]);
    expect((await post(app(), { ...U, 'x-lang': 'hi' })).json()).toMatchObject({ alternatives: ['मेरा नाम रमेश है', 'My name is Ramesh.'], detected: 'hi-IN' });
  });
  it('nothing detected → chosen-language text first; identical texts are not repeated', async () => {
    sarvam([200, { transcript: 'yes' }], [200, { transcript: 'yes' }]);
    expect((await post(app(), U)).json()).toMatchObject({ alternatives: ['yes'], detected: null });
  });
  it('translate fails → chosen-language text alone', async () => {
    sarvam([500], [200, { transcript: 'Gaya' }]);
    expect((await post(app(), U)).json()).toMatchObject({ status: 'ok', alternatives: ['Gaya'], translated: null });
  });
  it('transcribe fails → translation alone', async () => {
    sarvam([200, { transcript: 'four people', language_code: 'te-IN' }], [500]);
    expect((await post(app(), U)).json()).toMatchObject({ status: 'ok', alternatives: ['four people'] });
  });
  it('both fail → the more serious error wins', async () => {
    sarvam([402], [500]);
    expect((await post(app(), U)).json()).toEqual({ status: 'no_credits' });
    sarvam([500], [403]);
    expect((await post(app(), U)).json()).toEqual({ status: 'invalid_key' });
  });
});

describe('/api/stt limits and privacy', () => {
  it('rejects a non-audio or empty body', async () => {
    const a = app();
    const r = await a.inject({ method: 'POST', url: '/api/stt', headers: { 'content-type': 'application/json', 'x-sarvam-key': USER_KEY }, payload: '{}' });
    expect(r.statusCode).toBe(400);
  });
  it('rejects audio over 2 MB', async () => {
    expect((await post(app(), { 'x-sarvam-key': USER_KEY }, Buffer.alloc(2 * 1024 * 1024 + 1))).statusCode).toBe(413);
  });
  it('is rate-limited like the LLM routes', async () => {
    const a = app();
    for (let i = 0; i < 20; i++) await post(a);
    expect((await post(a)).statusCode).toBe(429);
  });
  it('never logs the key, audio or transcript', async () => {
    const a = app();
    reply(200, { transcript: 'mera naam ramesh' }); await post(a, { 'x-sarvam-key': USER_KEY });
    fetchMock.mockReset();
    reply(500); await post(a, { 'x-sarvam-key': USER_KEY });
    expect(logs).toContain('sarvam stt failed');
    expect(logs).not.toContain(USER_KEY);
    expect(logs).not.toContain('ramesh');
    expect(logs).not.toContain('fake-opus');
  });
});
