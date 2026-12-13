// Spec 020: the user's own Anthropic key (x-anthropic-key). No network: fetch is stubbed.
import { afterEach, describe, expect, it, vi } from 'vitest';
import Fastify from 'fastify';
import { Writable } from 'node:stream';
import { config } from '../../backend/src/config';
import { llmStatus, resetGuards } from '../../backend/src/middleware/guard';
import { anthropicClient } from '../../backend/src/middleware/anthropicKey';
import { eligibilityMatchRoutes } from '../../backend/src/features/eligibility-match/route';

const USER_KEY = 'sk-ant-user-test-key-123';
const body = { field: 'hasLpg', text: 'gas hai', language: 'hi', allowed: ['yes', 'no'] };

afterEach(() => { vi.unstubAllGlobals(); resetGuards(); config.keys.anthropic = 'not_set'; delete process.env.ANTHROPIC_API_KEY; });

function appWithLogs() {
  let logs = '';
  const stream = new Writable({ write(c, _e, cb) { logs += c.toString(); cb(); } });
  const app = Fastify({ logger: { level: 'info', stream }, disableRequestLogging: true });
  eligibilityMatchRoutes(app);
  return { app, logs: () => logs };
}
const reply = (status: number, json: unknown) => vi.fn(async () => new Response(JSON.stringify(json), { status, headers: { 'content-type': 'application/json' } }));
const message = (text: string) => ({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text }] });

describe('key order (AC-3)', () => {
  it('user key first; empty or placeholder header ignored; nothing → not_set', () => {
    expect(anthropicClient(USER_KEY, 1000)).toMatchObject({ userKey: true });
    expect(anthropicClient('your_anthropic_api_key_here', 1000)).toEqual({ status: 'not_set' });
    expect(anthropicClient('  ', 1000)).toEqual({ status: 'not_set' });
    expect(anthropicClient(undefined, 1000)).toEqual({ status: 'not_set' });
    process.env.ANTHROPIC_API_KEY = 'sk-ant-server'; config.keys.anthropic = 'set';
    expect(anthropicClient(undefined, 1000)).toMatchObject({ userKey: false });
  });
});

describe('/api/eligibility-match with the user key (AC-2..4)', () => {
  it('no server key, user key in header → Claude is called with the user key; key never logged', async () => {
    const f = reply(200, message('{"value":"yes"}'));
    vi.stubGlobal('fetch', f);
    const { app, logs } = appWithLogs();
    const r = await app.inject({ method: 'POST', url: '/api/eligibility-match', headers: { 'x-anthropic-key': USER_KEY }, payload: body });
    expect(r.json()).toEqual({ status: 'ok', value: 'yes' });
    // SDK 1.x sends the API key as a bearer token.
    const sent = ((f.mock.calls[0] as unknown[])[1] as { headers: Headers }).headers.get('authorization');
    expect(sent).toBe(`Bearer ${USER_KEY}`);
    expect(logs()).not.toContain(USER_KEY);
    expect(logs()).not.toContain('gas hai');
  });
  it('rejected user key → invalid_key, and the server key stays usable', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-server'; config.keys.anthropic = 'set';
    vi.stubGlobal('fetch', reply(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }));
    const { app } = appWithLogs();
    const r = await app.inject({ method: 'POST', url: '/api/eligibility-match', headers: { 'x-anthropic-key': USER_KEY }, payload: body });
    expect(r.json()).toEqual({ status: 'invalid_key' });
    expect(llmStatus()).toBe('set');
  });
  it('no key anywhere → not_set, no call made', async () => {
    const f = reply(200, message('{"value":"yes"}'));
    vi.stubGlobal('fetch', f);
    const { app } = appWithLogs();
    const r = await app.inject({ method: 'POST', url: '/api/eligibility-match', payload: body });
    expect(r.json()).toEqual({ status: 'not_set' });
    expect(f).not.toHaveBeenCalled();
  });
});
