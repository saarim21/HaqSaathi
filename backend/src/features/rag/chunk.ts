import { createHash } from 'node:crypto';

// Spec 019 AC-1..5: structure-aware chunking of a knowledge document (Markdown). Pure.
export type Chunk = {
  id: string;
  headingPath: string[];
  /** Shown to the user / given to Claude. */
  text: string;
  /** Searched: heading path + text + "Questions:" paraphrases. */
  indexText: string;
  sourceUrl: string | null;
  status: 'verified' | 'unverified';
  lastVerified: string | null;
  /** Instructions for the assistant (frontmatter `guidance:`), not an answer: never searched, given to Claude. */
  guidance?: true;
};

const MAX_CHARS = 1600; // ~400 tokens, under e5's 512-token limit
const MIN_CHARS = 120; // ~30 tokens: only fragments merge; a short scenario keeps its own chunk (heading prefix gives context)
const OVERLAP_CHARS = 200; // repeat the last paragraph if it is at most ~50 tokens

type Section = { path: string[]; level: number; body: string[]; questions: string[]; source?: string; verified?: string; unverified?: true };

const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60);

function frontmatter(md: string): { meta: Record<string, string>; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(md);
  if (!m) return { meta: {}, body: md };
  const meta: Record<string, string> = {};
  for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  return { meta, body: md.slice(m[0].length) };
}

function sections(body: string, title: string): Section[] {
  const out: Section[] = [];
  let path: string[] = [title];
  let cur: Section = { path, level: 1, body: [], questions: [] };
  let inQuestions = false;
  for (const line of body.split('\n')) {
    const h = /^(#{1,3})\s+(.+?)\s*$/.exec(line);
    if (h) {
      out.push(cur);
      const level = h[1].length;
      path = level === 1 ? [h[2]] : [...path.slice(0, level - 1), h[2]];
      cur = { path, level, body: [], questions: [] };
      inQuestions = false;
      continue;
    }
    const src = /^\s*Source:\s*(\S+)/i.exec(line);
    if (src) { cur.source = src[1]; continue; }
    const ver = /^\s*Last verified:\s*(\d{4}-\d{2}-\d{2})/i.exec(line);
    if (ver) { cur.verified = ver[1]; continue; }
    // "Status: unverified": the section itself says it needs official confirmation, whatever its links.
    if (/^\s*Status:\s*unverified\s*$/i.test(line)) { cur.unverified = true; continue; }
    if (/^\s*Questions:\s*$/i.test(line)) { inQuestions = true; continue; }
    if (inQuestions) {
      const q = /^\s*[-*]\s+(.+)/.exec(line);
      if (q) { cur.questions.push(q[1].trim()); continue; }
      if (!line.trim()) continue;
      inQuestions = false;
    }
    cur.body.push(line);
  }
  out.push(cur);
  return out.filter((s) => s.body.join('').trim() || s.questions.length);
}

/** Paragraphs and whole lists (a list is never split, AC-3). */
function blocks(lines: string[]): string[] {
  const out: string[] = [];
  let buf: string[] = [];
  const isItem = (l: string) => /^\s*([-*]|\d+[.)])\s+/.test(l);
  const flush = () => { const t = buf.join('\n').trim(); if (t) out.push(t); buf = []; };
  for (const l of lines) {
    if (!l.trim()) {
      // A blank line inside a list (between items) does not end it.
      if (buf.length && isItem(buf[buf.length - 1])) continue;
      flush(); continue;
    }
    if (buf.length && isItem(buf[buf.length - 1]) !== isItem(l) && !/^\s{2,}/.test(l)) flush();
    buf.push(l);
  }
  flush();
  return out;
}

function pack(bs: string[]): string[] {
  const parts: string[][] = [];
  let cur: string[] = [];
  const len = (xs: string[]) => xs.join('\n\n').length;
  for (const b of bs) {
    if (cur.length && len([...cur, b]) > MAX_CHARS) {
      parts.push(cur);
      const last = cur[cur.length - 1];
      cur = last.length <= OVERLAP_CHARS ? [last] : [];
    }
    cur.push(b);
  }
  if (cur.length) parts.push(cur);
  return parts.map((p) => p.join('\n\n'));
}

export function chunkDoc(md: string): Chunk[] {
  const { meta, body } = frontmatter(md);
  const title = meta.title || 'Document';
  const secs = sections(body, title);
  const chunks: Chunk[] = [];
  const ids = new Set<string>();
  const guide = new Set((meta.guidance ?? '').split(';').map((x) => x.trim().toLowerCase()).filter(Boolean));
  const uniq = (id: string) => { let x = id || 'section', n = 2; while (ids.has(x)) x = `${id}-${n++}`; ids.add(x); return x; };

  for (const s of secs) {
    const sourceUrl = s.source ?? meta.sourceUrl ?? null;
    const lastVerified = s.verified ?? meta.lastVerified ?? null;
    const text = s.body.join('\n').trim();
    const parent = s.path.slice(0, -1).join(' > ');
    const prev = chunks[chunks.length - 1];
    // A short section joins the previous chunk under the same parent (AC-4), if both are from the same source.
    if (prev && text.length < MIN_CHARS && prev.headingPath.slice(0, -1).join(' > ') === parent && prev.sourceUrl === sourceUrl
        && prev.text.length + text.length < MAX_CHARS) {
      const add = `**${s.path[s.path.length - 1]}**\n${text}`;
      prev.text = `${prev.text}\n\n${add}`.trim();
      prev.indexText = `${prev.indexText}\n${s.path[s.path.length - 1]}\n${text}${s.questions.length ? `\n${s.questions.join('\n')}` : ''}`;
      continue;
    }
    const parts = text ? pack(blocks(s.body)) : [''];
    parts.forEach((p, i) => {
      // No "Source:" line: the first inline link in the chunk is its source.
      const sourceUrl = s.source ?? /\]\((https?:\/\/[^)\s]+)\)/.exec(p)?.[1] ?? meta.sourceUrl ?? null;
      chunks.push({
        id: uniq(slug(s.path.slice(1).join(' ') || s.path[0]) + (parts.length > 1 ? `-${i + 1}` : '')),
        headingPath: s.path,
        text: p,
        indexText: `${s.path.join(' > ')}: ${p}${s.questions.length ? `\n${s.questions.join('\n')}` : ''}`,
        sourceUrl,
        status: sourceUrl && lastVerified && !s.unverified ? 'verified' : 'unverified',
        lastVerified,
        ...(guide.has((s.path[1] ?? '').toLowerCase()) ? { guidance: true as const } : {}),
      });
    });
  }
  return chunks.filter((c) => c.text || c.indexText.trim());
}

export const docHash = (md: string) => createHash('sha256').update(md).digest('hex').slice(0, 16);
