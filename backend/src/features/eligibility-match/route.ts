import type { FastifyInstance } from 'fastify';
import { config } from '../../config.js';
import { matchOption } from './provider.js';
import { MatchRequest } from './schema.js';

// Request bodies are never logged (they contain what the household said).
export function eligibilityMatchRoutes(app: FastifyInstance) {
  app.post('/api/eligibility-match', { bodyLimit: 4 * 1024 }, async (req, reply) => {
    if (config.llmProvider !== 'anthropic') return { status: 'not_set' }; // key checked in matchOption()
    const parsed = MatchRequest.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ status: 'error', reason: 'bad_request' });
    const r = await matchOption(parsed.data, req.headers['x-anthropic-key']);
    if (r.status === 'error') req.log.warn({ reason: r.reason }, 'eligibility match failed');
    return r;
  });
}
