import type { FastifyInstance } from 'fastify';
import { config } from '../../config.js';
import { markSarvamEnvInvalid } from '../../middleware/guard.js';
import { sarvamKey } from '../stt/route.js';
import { REPLY_LANGS, voiceReply, type ReplyResult } from './provider.js';

// Spec 018 AC-22: POST /api/voice-reply. The body (reply text) is never logged; only the error reason is.
export function voiceReplyRoutes(app: FastifyInstance) {
  app.post('/api/voice-reply', { bodyLimit: 8 * 1024 }, async (req, reply): Promise<ReplyResult> => {
    const b = (req.body ?? {}) as { text?: unknown; from?: unknown; to?: unknown; speak?: unknown };
    const text = typeof b.text === 'string' ? b.text.trim() : '';
    if (!text || text.length > 1000 || !(REPLY_LANGS as readonly string[]).includes(String(b.to)) || (b.from !== 'hi' && b.from !== 'en')) {
      reply.code(400); return { status: 'error', reason: 'bad_request' };
    }
    const k = sarvamKey(req.headers['x-sarvam-key']);
    if ('status' in k) return k;
    const r = await voiceReply(text, b.from, String(b.to), b.speak === true, k.key);
    if (r.status === 'invalid_key' && !k.userKey && config.keys.sarvam === 'set') markSarvamEnvInvalid();
    if (r.status === 'error') req.log.warn({ reason: r.reason }, 'sarvam voice reply failed');
    return r;
  });
}
