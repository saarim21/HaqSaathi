// Spec 019 AC-7: BM25 keyword search with Hinglish/Devanagari → English synonyms. Pure.
import { expandSynonyms } from './lexicon.js';

const STOP = new Set(('a an the is are was were be to of in on for and or my me i you your it this that these those do does did can could ' +
  'how what when where which who why will would should have has had with from by at as not no if so please tell want need ' +
  'hai hain ho mera meri mere ka ki ke ko mein me se kya kaise to bhi aur ya hum main tha thi the na nahi ' +
  'है हैं हो मेरा मेरी मेरे का की के को में से क्या कैसे तो भी और या हम मैं था थी थे ना नहीं').split(' '));

/** Lower-cased Latin/Devanagari words, stopwords dropped, plural "s" trimmed, synonyms added. */
export function tokenize(text: string): string[] {
  const raw = text.toLowerCase().normalize('NFC').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  const words = raw.filter((w) => !STOP.has(w)).map((w) => (/^[a-z]{5,}s$/.test(w) && !w.endsWith('ss') ? w.slice(0, -1) : w));
  return expandSynonyms(words);
}

export type Bm25 = { search: (q: string) => { i: number; score: number }[] };

export function buildBm25(docs: string[], k1 = 1.2, b = 0.75): Bm25 {
  const tfs = docs.map((d) => { const m = new Map<string, number>(); for (const t of tokenize(d)) m.set(t, (m.get(t) ?? 0) + 1); return m; });
  const lens = tfs.map((m) => [...m.values()].reduce((a, x) => a + x, 0));
  const avg = lens.reduce((a, x) => a + x, 0) / Math.max(1, lens.length);
  const df = new Map<string, number>();
  for (const m of tfs) for (const t of m.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const N = docs.filter((d) => d.trim()).length; // skipped chunks (guidance, intro) are empty
  // A word in most sections ("ration", "card", "aadhaar" in their own guides) says nothing about which section:
  // it never makes a match on its own (spec 019 AC-22).
  const common = (t: string) => { const n = df.get(t) ?? 0; return N >= 2 && (n === N || (N >= 4 && n > N / 2)); };
  const idf = (t: string) => Math.log(1 + (N - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));
  return {
    search(q) {
      const terms = [...new Set(tokenize(q))];
      return tfs.map((tf, i) => {
        let score = 0;
        for (const t of terms) {
          const f = tf.get(t); if (!f || common(t)) continue;
          score += idf(t) * (f * (k1 + 1)) / (f + k1 * (1 - b + b * lens[i] / avg));
        }
        return { i, score };
      }).filter((x) => x.score > 0).sort((x, y) => y.score - x.score);
    },
  };
}

/** Reciprocal Rank Fusion: sum of 1/(k + rank) over every ranking a doc appears in. */
export function rrf(rankings: number[][], k = 60): { i: number; score: number }[] {
  const s = new Map<number, number>();
  for (const r of rankings) r.forEach((i, rank) => s.set(i, (s.get(i) ?? 0) + 1 / (k + rank + 1)));
  return [...s].map(([i, score]) => ({ i, score })).sort((a, b) => b.score - a.score);
}
