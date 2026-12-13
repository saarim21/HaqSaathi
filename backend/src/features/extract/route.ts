import type { FastifyInstance } from 'fastify';
import { config } from '../../config.js';
import { extract } from './provider.js';
import { ExtractRequest } from './schema.js';

// Live AI: returns proposals only. The browser validates them before applying anything.
// Request bodies are never logged (they contain what the household said).
export function extractRoutes(app: FastifyInstance) {
  app.post('/api/extract', { bodyLimit: 32 * 1024 }, async (req, reply) => {
    if (config.llmProvider !== 'anthropic') return { status: 'not_set' }; // key: the user's (header) or the server's, checked in extract()
    const parsed = ExtractRequest.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ status: 'error', reason: 'bad_request' });
    const r = await extract(parsed.data, req.headers['x-anthropic-key']);
    if (r.status === 'error') req.log.warn({ reason: r.reason }, 'llm extract failed');
    return r;
  });
}
