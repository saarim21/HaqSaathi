import type { FastifyInstance } from 'fastify';
import { llmStatus } from '../../middleware/guard.js';

// Status only, never key values.
export function healthRoutes(app: FastifyInstance) {
  app.get('/api/health', async () => ({ ok: true, llm: llmStatus() }));
}
