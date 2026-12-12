import type { FastifyServerOptions } from 'fastify';

// disableRequestLogging: never log transcripts or member details (they arrive in request bodies).
export const fastifyOptions: FastifyServerOptions = { logger: { level: 'info' }, disableRequestLogging: true };
