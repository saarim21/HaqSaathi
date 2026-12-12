import type { FastifyInstance } from 'fastify';
import { publicConfig } from '../../config.js';

export function configRoutes(app: FastifyInstance) {
  app.get('/api/config', async () => publicConfig());
}
