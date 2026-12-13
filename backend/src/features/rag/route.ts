import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { generate, grounded } from './answer.js';
import { guidanceText, loadIndexes, retrieve } from './retrieve.js';
import { loadModel } from './embed.js';
import type { Chunk } from './chunk.js';

const Req = z.object({
  question: z.string().trim().min(1).max(500),
  lang: z.enum(['hi', 'en']),
  history: z.array(z.object({ q: z.string().max(500), a: z.string().max(1000) })).max(3).default([]),
});
type Citation = { id: string; heading: string; sourceUrl: string | null; status: Chunk['status']; lastVerified: string | null };
export type AskResult =
  | { status: 'ok'; mode: 'rag' | 'passage'; text: string; citations: Citation[] }
  | { status: 'ok'; mode: 'none' }
  | { status: 'error'; reason: string };

const cite = (c: Chunk): Citation => ({ id: c.id, heading: c.headingPath[c.headingPath.length - 1], sourceUrl: c.sourceUrl, status: c.status, lastVerified: c.lastVerified });

// Spec 019 AC-15: POST /api/saathi/ask. Nothing about the question or answer is logged, only error reasons.
export function ragRoutes(app: FastifyInstance) {
  // Warm the model in the background so the first question isn't slow (only if an index uses vectors).
  if (loadIndexes().some((l) => l.file.model !== 'none')) void loadModel();
  app.post('/api/saathi/ask', { bodyLimit: 16 * 1024 }, async (req, reply): Promise<AskResult> => {
    const p = Req.safeParse(req.body);
    if (!p.success) { reply.code(400); return { status: 'error', reason: 'bad_request' }; }
    const { question, lang, history } = p.data;
    const r = await retrieve(question, history.length ? history[history.length - 1].q : null);
    if (!r.hits.length) return { status: 'ok', mode: 'none' };
    const chunks = r.hits.map((h) => h.chunk);
    const g = await generate(question, lang, history, chunks, guidanceText(), req.headers['x-anthropic-key']);
    if (g.status === 'ok' && g.answerable && g.answer.trim() && grounded(g.answer, g.citations, chunks)) {
      return { status: 'ok', mode: 'rag', text: g.answer.trim(), citations: chunks.filter((c) => g.citations.includes(c.id)).map(cite) };
    }
    if (g.status === 'error') req.log.warn({ reason: g.reason }, 'saathi rag answer failed');
    if (g.status === 'ok' && g.answerable) req.log.warn({ reason: 'ungrounded' }, 'saathi rag answer rejected');
    // AC-14: no key / failed / not answerable → the best section as written (the browser decides whether the rule engine does better).
    if (g.status === 'ok' && !g.answerable) return { status: 'ok', mode: 'none' };
    return { status: 'ok', mode: 'passage', text: chunks[0].text, citations: [cite(chunks[0])] };
  });
}
