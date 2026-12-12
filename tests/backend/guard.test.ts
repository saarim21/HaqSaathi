// Spec 015 AC-18/19: rejected-key cache, rate limit, health status.
import { afterEach, describe, expect, it } from 'vitest';
import Fastify from 'fastify';
import { config } from '../../backend/src/config';
import { llmStatus, markKeyInvalid, registerRateLimit, resetGuards, takeToken } from '../../backend/src/middleware/guard';
import { healthRoutes } from '../../backend/src/features/health/route';

afterEach(() => { resetGuards(); config.keys.anthropic = 'not_set'; });

describe('rejected key', () => {
  it('not_set without a key, even after a rejection', () => { markKeyInvalid(0); expect(llmStatus(1)).toBe('not_set'); });
  it('invalid for 5 minutes after a rejection, then tried again', () => {
    config.keys.anthropic = 'set';
    markKeyInvalid(0);
    expect(llmStatus(60_000)).toBe('invalid_key');
    expect(llmStatus(5 * 60_000 + 1)).toBe('set');
  });
});

describe('rate limit', () => {
  it('allows a burst of 20, then refuses until it refills', () => {
    for (let i = 0; i < 20; i++) expect(takeToken('a', 0)).toBe(true);
    expect(takeToken('a', 0)).toBe(false);
    expect(takeToken('b', 0)).toBe(true);
    expect(takeToken('a', 1000)).toBe(true);
  });
  it('returns 429 on the LLM routes only', async () => {
    const app = Fastify();
    registerRateLimit(app);
    app.post('/api/extract', async () => ({ status: 'ok' }));
    healthRoutes(app);
    for (let i = 0; i < 20; i++) await app.inject({ method: 'POST', url: '/api/extract' });
    expect((await app.inject({ method: 'POST', url: '/api/extract' })).statusCode).toBe(429);
    const h = await app.inject({ method: 'GET', url: '/api/health' });
    expect(h.statusCode).toBe(200);
    expect(h.json()).toEqual({ ok: true, llm: 'not_set' });
  });
});
