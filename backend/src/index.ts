import Fastify from 'fastify';
import { config } from './config.js';
import { fastifyOptions } from './middleware/logging.js';
import { registerRateLimit } from './middleware/guard.js';
import { registerStaticSpa } from './middleware/static-spa.js';
import { healthRoutes } from './features/health/route.js';
import { configRoutes } from './features/config/route.js';
import { extractRoutes } from './features/extract/route.js';
import { eligibilityMatchRoutes } from './features/eligibility-match/route.js';
import { sttRoutes } from './features/stt/route.js';
import { voiceReplyRoutes } from './features/voice-reply/route.js';
import { ragRoutes } from './features/rag/route.js';

const app = Fastify(fastifyOptions);

registerRateLimit(app);
healthRoutes(app);
configRoutes(app);
extractRoutes(app);
eligibilityMatchRoutes(app);
sttRoutes(app);
voiceReplyRoutes(app);
ragRoutes(app);
await registerStaticSpa(app);

try {
  await app.listen({ port: config.port, host: config.host });
  app.log.info(`HaqSaathi on http://${config.host}:${config.port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
