import type { FastifyInstance } from 'fastify';
import { publicConfig } from '../../config.js';
import { llmStatus, sarvamEnvStatus } from '../../middleware/guard.js';

export function configRoutes(app: FastifyInstance) {
  app.get('/api/config', async () => publicConfig(llmStatus(), sarvamEnvStatus()));
}
