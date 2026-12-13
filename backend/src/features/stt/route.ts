import type { FastifyInstance } from 'fastify';
import { config, keyStatus } from '../../config.js';
import { markSarvamEnvInvalid, sarvamEnvStatus } from '../../middleware/guard.js';
import { transcribeBoth, type SttResult } from './provider.js';

const MAX_AUDIO = 2 * 1024 * 1024; // 20 s of opus is ~100 KB; this leaves room for wav/mp4

// Spec 018: POST /api/stt. Body = raw audio. Key order: the user's own key (x-sarvam-key) → SARVAM_API_KEY.
// Request bodies and headers are never logged (disableRequestLogging); only the error reason is.
/** Key order (spec 018): the user's own key (x-sarvam-key) → SARVAM_API_KEY. */
export function sarvamKey(header: unknown): { key: string; userKey: boolean } | { status: 'not_set' | 'invalid_key' } {
  if (typeof header === 'string' && header.length <= 200 && keyStatus(header) === 'set') return { key: header.trim(), userKey: true };
  const env = sarvamEnvStatus();
  if (env !== 'set') return { status: env };
  return { key: (process.env.SARVAM_API_KEY ?? '').trim(), userKey: false };
}

export function sttRoutes(app: FastifyInstance) {
  app.addContentTypeParser(/^audio\//, { parseAs: 'buffer', bodyLimit: MAX_AUDIO }, (_req, body, done) => done(null, body));

  app.post('/api/stt', { bodyLimit: MAX_AUDIO }, async (req, reply): Promise<SttResult> => {
    const k = sarvamKey(req.headers['x-sarvam-key']);
    if ('status' in k) return k;
    const { key, userKey } = k;
    const mime = String(req.headers['content-type'] ?? '');
    if (!Buffer.isBuffer(req.body) || !req.body.length || !mime.startsWith('audio/')) { reply.code(400); return { status: 'error', reason: 'bad_request' }; }
    const lang = req.headers['x-lang'] === 'en' ? 'en' : 'hi';

    const r = await transcribeBoth(req.body, mime, lang, key);
    if (r.status === 'invalid_key' && !userKey && config.keys.sarvam === 'set') markSarvamEnvInvalid();
    if (r.status === 'error') req.log.warn({ reason: r.reason }, 'sarvam stt failed');
    return r;
  });
}
