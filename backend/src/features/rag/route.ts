import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { generate, grounded } from './answer.js';
import { guidanceText, indexesFor, loadIndexes, retrieve, TOPICS } from './retrieve.js';
import { loadModel } from './embed.js';
import type { Chunk } from './chunk.js';
import { tokenize } from './bm25.js';

const Req = z.object({
  question: z.string().trim().min(1).max(500),
  lang: z.enum(['hi', 'en']),
  history: z.array(z.object({ q: z.string().max(500), a: z.string().max(1000) })).max(3).default([]),
  topic: z.enum(TOPICS).default('aadhaar'),
});
type Citation = { id: string; heading: string; sourceUrl: string | null; status: Chunk['status']; lastVerified: string | null };
export type AskResult =
  | { status: 'ok'; mode: 'rag' | 'passage'; text: string; citations: Citation[]; keyword?: boolean }
  | { status: 'ok'; mode: 'none' }
  | { status: 'error'; reason: string };

/**
 * A passage shown without a key (AC-23): from a table, only the row(s) that best match the question, not the header or
 * every row; other lines (the source link, notes) stay. Text without a table, or with no matching row, is unchanged.
 */
export function focusPassage(text: string, question: string): string {
  const lines = text.split('\n');
  const isRow = (l: string) => /^\s*\|.*\|\s*$/.test(l);
  const isSep = (l: string) => /^\s*\|?[\s:|-]+\|?\s*$/.test(l) && l.includes('-');
  const rows = lines.map((l, i) => ({ l, i })).filter(({ l, i }) => isRow(l) && !isSep(l) && !(lines[i + 1] && isSep(lines[i + 1])));
  if (!rows.length) return text;
  const q = new Set(tokenize(question));
  const scored = rows.map((r) => ({ ...r, s: new Set(tokenize(r.l)).size ? [...new Set(tokenize(r.l))].filter((w) => q.has(w)).length : 0 }));
  const best = Math.max(...scored.map((r) => r.s));
  if (best === 0) return text;
  const keep = new Set(scored.filter((r) => r.s === best).map((r) => r.i));
  return lines.filter((l, i) => !isRow(l) || keep.has(i)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const cite = (c: Chunk): Citation => ({ id: c.id, heading: c.headingPath[c.headingPath.length - 1], sourceUrl: c.sourceUrl, status: c.status, lastVerified: c.lastVerified });

// Spec 019 AC-15: POST /api/saathi/ask. Nothing about the question or answer is logged, only error reasons.
export function ragRoutes(app: FastifyInstance) {
  // Warm the model in the background so the first question isn't slow (only if an index uses vectors).
  if (loadIndexes().some((l) => l.file.model !== 'none')) void loadModel();
  app.post('/api/saathi/ask', { bodyLimit: 16 * 1024 }, async (req, reply): Promise<AskResult> => {
    const p = Req.safeParse(req.body);
    if (!p.success) { reply.code(400); return { status: 'error', reason: 'bad_request' }; }
    const { question, lang, history, topic } = p.data;
    const idx = indexesFor(topic);
    const r = await retrieve(question, history.length ? history[history.length - 1].q : null, idx);
    if (!r.hits.length) return { status: 'ok', mode: 'none' };
    const chunks = r.hits.map((h) => h.chunk);
    const g = await generate(question, lang, history, chunks, guidanceText(idx), req.headers['x-anthropic-key']);
    if (g.status === 'ok' && g.answerable && g.answer.trim() && grounded(g.answer, g.citations, chunks)) {
      return { status: 'ok', mode: 'rag', text: g.answer.trim(), citations: chunks.filter((c) => g.citations.includes(c.id)).map(cite) };
    }
    if (g.status === 'error') req.log.warn({ reason: g.reason }, 'saathi rag answer failed');
    if (g.status === 'ok' && g.answerable) req.log.warn({ reason: 'ungrounded' }, 'saathi rag answer rejected');
    // AC-14: no key / failed / not answerable → the best section as written (the browser decides whether the rule engine does better).
    if (g.status === 'ok' && !g.answerable) return { status: 'ok', mode: 'none' };
    return { status: 'ok', mode: 'passage', text: focusPassage(chunks[0].text, question), citations: [cite(chunks[0])], keyword: r.keyword };
  });
}
