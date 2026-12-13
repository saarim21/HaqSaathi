// Cleans a spoken reply before any matching (spec 015 AC-1, AC-2, AC-4). Pure, shared by both flows.
// Real speech has fillers ("umm", "matlab") and self-corrections ("35, sorry 45"); rules should see what was meant.
import { findNumbers, lex, normaliseText } from './normalise';

export const MAX_UTTERANCE = 500;

/** Removed anywhere unless they are the whole reply. */
const FILLERS = lex([
  'umm', 'um', 'uh', 'uhh', 'uhm', 'hmm', 'hmmm', 'er', 'erm', 'ah', 'arre', 'arey', 'are yaar', 'yaar', 'basically', 'like', 'dekhiye', 'dekho', 'suniye', 'suno',
  'toh', 'to', 'well', 'so', 'okay so', 'acha to', 'अरे', 'यार', 'देखिए', 'देखो', 'सुनिए', 'सुनो', 'तो', 'उम्म', 'हम्म',
].filter((w) => !w.includes(' ')));
const FILLER_PHRASES = ['you know', 'what to say', 'kya bolu', 'kya kahu', 'kya bolte hain', 'क्या बोलूं', 'क्या कहूं'].map(normaliseText);
/** "arre nahi" / "oh no" mid-sentence is a self-correction, not a filler plus a "no": map it to a marker before fillers go. */
const EXCLAIM_NO = ['arre nahi', 'arey nahi', 'are nahi', 'arre nahin', 'oh no', 'oh nahi', 'अरे नहीं', 'अरे नही', 'ओह नहीं'].map(normaliseText);
/** On their own these mean "yes" (handled downstream); inside a longer reply they are fillers. */
const SOFT_YES = lex(['hmm', 'accha', 'achha', 'acha', 'haan ji', 'अच्छा', 'हम्म']);
const SOFT_YES_INLINE = lex(['accha', 'achha', 'acha', 'अच्छा']);

/** A correction marker: what follows replaces what came before. Multi-word first. */
const MARKERS = [
  'no wait', 'nahi nahi', 'nahin nahin', 'no no', 'sorry', 'i mean', 'i meant', 'my mistake', 'galti se', 'galti ho gayi', 'matlab', 'actually', 'rather', 'correction',
  'wait', 'ruko', 'balki', 'not that', 'नहीं नहीं', 'सॉरी', 'माफ़ कीजिए', 'माफ कीजिए', 'मतलब', 'गलती से', 'रुको', 'बल्कि',
].map(normaliseText).sort((a, b) => b.split(' ').length - a.split(' ').length);

/** Trailing words dropped from the part being corrected ("ram hai, sorry shyam" → replace "ram"). */
const TRAIL = lex(['hai', 'hain', 'h', 'he', 'hu', 'hoon', 'hun', 'is', 'tha', 'thi', 'mein', 'me', 'se', 'ka', 'ki', 'ke', 'ji', 'the', 'a', 'है', 'हैं', 'हूं', 'था', 'थी', 'में', 'से', 'का', 'की', 'के', 'जी']);

export type Cleaned = { text: string; corrected: boolean; fillersRemoved: number };

/** Find the last correction marker with real content on both sides (longest marker wins at each position). */
function lastMarker(toks: string[]): { at: number; len: number } | null {
  let found: { at: number; len: number } | null = null;
  for (let i = 1; i < toks.length; i++) {
    const m = MARKERS.find((mk) => { const p = mk.split(' '); return i + p.length < toks.length && p.every((w, k) => toks[i + k] === w); });
    if (m) { found = { at: i, len: m.split(' ').length }; i += found.len - 1; }
  }
  return found;
}

const isNum = (t: string) => findNumbers([t], { allowDo: true }).length > 0;

/** Merge "before <marker> after": a short fix replaces the matching part of `before`, a long one replaces all of it. */
function applyCorrection(before: string[], after: string[]): string[] {
  // "Patna, actually not Gaya": the part after retracts an alternative; what came before stands (spec 015 AC-26).
  if (after[0] === 'not' && before.length) return before;
  if (after.length >= 3 && !isNum(after[0])) return after;
  if (isNum(after[0])) {
    const i = before.map(isNum).lastIndexOf(true);
    if (i < 0) return after;
    return after.length > 1 ? [...before.slice(0, i), ...after] : [...before.slice(0, i), ...after, ...before.slice(i + 1)];
  }
  const b = [...before];
  while (b.length && TRAIL.has(b[b.length - 1])) b.pop();
  if (!b.length) return after;
  return [...b.slice(0, Math.max(0, b.length - after.length)), ...after];
}

export function cleanUtterance(raw: string): Cleaned {
  let norm = normaliseText(raw.slice(0, MAX_UTTERANCE));
  for (const p of EXCLAIM_NO) norm = ` ${norm} `.split(` ${p} `).join(' no no ').trim();
  for (const p of FILLER_PHRASES) norm = ` ${norm} `.split(` ${p} `).join(' ').trim();
  let toks = norm ? norm.split(' ') : [];
  if (toks.length && toks.every((t) => SOFT_YES.has(t) || FILLERS.has(t))) return { text: toks.filter((t) => SOFT_YES.has(t)).join(' ') || norm, corrected: false, fillersRemoved: 0 };

  const kept = toks.filter((t) => !FILLERS.has(t) && !SOFT_YES_INLINE.has(t));
  const fillersRemoved = toks.length - kept.length;
  toks = kept;

  let corrected = false;
  // Leading markers ("actually, I am 45") are just fillers.
  while (toks.length > 1 && MARKERS.includes(toks[0])) toks = toks.slice(1);
  for (let m = lastMarker(toks); m; m = lastMarker(toks)) {
    toks = applyCorrection(toks.slice(0, m.at), toks.slice(m.at + m.len));
    corrected = true;
  }
  return { text: toks.join(' '), corrected, fillersRemoved };
}
