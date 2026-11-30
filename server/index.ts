import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config, publicConfig } from './config.js';
import { extract, ExtractRequest } from './providers/anthropic.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(here, '..', 'dist');

// logger: false on request bodies: never log transcripts or member details.
const app = Fastify({ logger: { level: 'info' }, disableRequestLogging: true });

app.get('/api/health', async () => ({ ok: true }));
app.get('/api/config', async () => publicConfig());

// Live AI: returns proposals only. The browser validates them before applying anything.
// Request bodies are never logged (they contain what the household said).
app.post('/api/extract', { bodyLimit: 32 * 1024 }, async (req, reply) => {
  if (config.llmProvider !== 'anthropic' || config.keys.anthropic !== 'set') return { status: 'not_set' };
  const parsed = ExtractRequest.safeParse(req.body);
  if (!parsed.success) return reply.code(400).send({ status: 'error', reason: 'bad_request' });
  const r = await extract(parsed.data);
  if (r.status === 'error') req.log.warn({ reason: r.reason }, 'llm extract failed');
  return r;
});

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

try {
  await app.listen({ port: config.port, host: config.host });
  app.log.info(`HaqSaathi on http://${config.host}:${config.port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
