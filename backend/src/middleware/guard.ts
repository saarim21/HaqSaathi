// Live-AI guards (spec 015 AC-18/19): remember a rejected key, and rate-limit the paid routes per IP.
// In memory only; nothing about the request body is kept.
import type { FastifyInstance } from 'fastify';
import { config } from '../config.js';

export type LlmStatus = 'set' | 'not_set' | 'invalid_key';
const INVALID_MS = 5 * 60_000;
let invalidUntil = 0;

/** A key the API rejected stays "invalid" for 5 minutes, so we stop paying for doomed calls. */
export function llmStatus(now = Date.now()): LlmStatus {
  if (config.keys.anthropic !== 'set') return 'not_set';
  return now < invalidUntil ? 'invalid_key' : 'set';
}
export function markKeyInvalid(now = Date.now()) { invalidUntil = now + INVALID_MS; }

// Same 5-minute cache for the server's SARVAM_API_KEY (spec 018 AC-9). A user's own key is never cached here.
let sarvamInvalidUntil = 0;
export function sarvamEnvStatus(now = Date.now()): LlmStatus {
  if (config.keys.sarvam !== 'set') return 'not_set';
  return now < sarvamInvalidUntil ? 'invalid_key' : 'set';
}
export function markSarvamEnvInvalid(now = Date.now()) { sarvamInvalidUntil = now + INVALID_MS; }
export function resetGuards() { invalidUntil = 0; sarvamInvalidUntil = 0; buckets.clear(); }

// Token bucket: bursts of 20, refills 1 per second. A judge clicking fast never hits it; a loop does.
const CAP = 20;
const REFILL_PER_MS = 1 / 1000;
const buckets = new Map<string, { tokens: number; at: number }>();
export function takeToken(ip: string, now = Date.now()): boolean {
  const b = buckets.get(ip) ?? { tokens: CAP, at: now };
  b.tokens = Math.min(CAP, b.tokens + (now - b.at) * REFILL_PER_MS);
  b.at = now;
  const ok = b.tokens >= 1;
  if (ok) b.tokens -= 1;
  buckets.set(ip, b);
  // shortcut: unbounded map of IPs, fine for a single demo container; add eviction if exposed publicly.
  return ok;
}

const LIMITED = new Set(['/api/extract', '/api/eligibility-match', '/api/stt', '/api/voice-reply', '/api/saathi/ask']);
export function registerRateLimit(app: FastifyInstance) {
  app.addHook('onRequest', async (req, reply) => {
    if (req.method === 'POST' && LIMITED.has(req.url.split('?')[0]) && !takeToken(req.ip)) {
      return reply.code(429).send({ status: 'error', reason: 'rate_limit' });
    }
  });
}
