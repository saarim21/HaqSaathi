// Spec 019 AC-6..9: load the prebuilt index, hybrid search (BM25 + vectors, RRF), follow-ups, confidence gate.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import type { Chunk } from './chunk.js';
import { buildBm25, rrf, tokenize, type Bm25 } from './bm25.js';
import { embed } from './embed.js';

export type IndexFile = { topic: string; docHash: string; model: string; chunks: (Chunk & { vector: number[] | null })[] };
export type Loaded = { file: IndexFile; bm25: Bm25; vectors: (Float32Array | null)[] };

export const KB_DIR = path.resolve(process.env.RAG_KB_DIR ?? 'shared/kb');
export const TOPICS = ['aadhaar', 'ration'] as const;
export type Topic = (typeof TOPICS)[number];
/** Calibrated on tests/eval/rag-questions.ts (e5 scores bunch up: unrelated ≈ 0.75–0.80, relevant ≈ 0.83+). */
export const MIN_COSINE = 0.83;
const TOP = 20, KEEP = 6;

export function prepare(file: IndexFile): Loaded {
  // Guidance chunks are instructions for Claude, and the intro above the first heading only describes the document:
  // neither is ever a search result.
  const skip = (c: Chunk) => !!c.guidance || c.headingPath.length < 2;
  return { file, bm25: buildBm25(file.chunks.map((c) => (skip(c) ? '' : c.indexText))), vectors: file.chunks.map((c) => (c.vector && !skip(c) ? Float32Array.from(c.vector) : null)) };
}

let cache: Loaded[] | null = null;
export function loadIndexes(): Loaded[] {
  if (cache) return cache;
  cache = TOPICS.map((t) => path.join(KB_DIR, t, 'index.json')).filter((p) => existsSync(p))
    .map((p) => prepare(JSON.parse(readFileSync(p, 'utf8')) as IndexFile));
  return cache;
}

/** Only one document's index: an Aadhaar question never gets a ration section, and the reverse. */
export const indexesFor = (topic: Topic) => loadIndexes().filter((l) => l.file.topic === topic);

/** The documents' guidance sections, for Claude's instructions. */
export const guidanceText = (idx: Loaded[] = loadIndexes()) =>
  idx.flatMap((l) => l.file.chunks.filter((c) => c.guidance).map((c) => c.text)).join('\n\n');

const POINTING = /\b(it|that|this|those|them|there|same|uska|uski|iska|iski|iske|uske|woh|wo|yeh|ye|vahi|wahi)\b|उस|इस|वही/i;
/** AC-8: a follow-up ("and the fee for that?") is searched together with the previous question. */
export const isFollowUp = (q: string) => tokenize(q).length <= 3 || POINTING.test(q);

export type Hit = { chunk: Chunk; score: number };
/** keyword: a word of the question (not one that is in every section) matched; false = matched on meaning only. */
export type Retrieval = { hits: Hit[]; confident: boolean; vectorUsed: boolean; keyword: boolean };

function cosine(a: Float32Array, b: number[]) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

export async function retrieve(question: string, previous: string | null, idx: Loaded[] = loadIndexes(),
  embedFn: typeof embed = embed): Promise<Retrieval> {
  const queries = previous && isFollowUp(question) ? [question, `${previous} ${question}`] : [question];
  const qv = await embedFn(queries, 'query');
  const all: Hit[] = [];
  let bm25Hit = false, bestCos = 0;
  for (const L of idx) {
    const rankings: number[][] = [];
    queries.forEach((q, qi) => {
      const b = L.bm25.search(q).slice(0, TOP);
      if (b.length) bm25Hit = true;
      rankings.push(b.map((x) => x.i));
      if (qv) {
        const v = L.vectors.map((vec, i) => ({ i, s: vec ? cosine(vec, qv[qi]) : -1 })).filter((x) => x.s > 0).sort((x, y) => y.s - x.s).slice(0, TOP);
        if (v.length) bestCos = Math.max(bestCos, v[0].s);
        rankings.push(v.map((x) => x.i));
      }
    });
    for (const r of rrf(rankings)) all.push({ chunk: L.file.chunks[r.i], score: r.score });
  }
  all.sort((a, b) => b.score - a.score);
  // AC-9: no keyword overlap and no close meaning → nothing, never a guess.
  const confident = bm25Hit || bestCos >= MIN_COSINE;
  return { hits: confident ? all.slice(0, KEEP).map(({ chunk, score }) => ({ chunk: strip(chunk), score })) : [], confident, vectorUsed: !!qv, keyword: bm25Hit };
}

const strip = (c: Chunk & { vector?: unknown }): Chunk => { const { vector: _v, ...rest } = c; return rest; };
