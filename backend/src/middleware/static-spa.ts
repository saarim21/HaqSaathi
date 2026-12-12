import fastifyStatic from '@fastify/static';
import type { FastifyInstance } from 'fastify';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Compiled to server-dist/middleware/static-spa.js, so the built SPA is two levels up in dist/.
const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(here, '..', '..', 'dist');

export async function registerStaticSpa(app: FastifyInstance) {
  if (existsSync(distDir)) {
    await app.register(fastifyStatic, { root: distDir, wildcard: false });
  }

  app.setNotFoundHandler((req, reply) => {
    if (req.url.startsWith('/api/')) return reply.code(404).send({ error: 'not_found' });
    if (!existsSync(path.join(distDir, 'index.html'))) {
      return reply.code(503).type('text/plain').send('HaqSaathi: frontend not built. Run npm run build.');
    }
    return reply.type('text/html').sendFile('index.html');
  });
}
