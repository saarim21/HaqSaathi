// When to stop listening, and which transcripts to try (spec 015 AC-14/AC-15). Pure so it can be tested.

/** A trailing filler or connector means the person is still thinking: wait longer before stopping. */
const HOLD = new Set(['aur', 'and', 'umm', 'um', 'uh', 'hmm', 'matlab', 'toh', 'to', 'ki', 'ke', 'ka', 'phir', 'so', 'but', 'lekin', 'par', 'या', 'और', 'तो', 'मतलब', 'कि', 'के', 'का', 'फिर', 'लेकिन', 'पर', 'or', 'ya']);
export const SILENCE_MS = 1800;
export const HOLD_MS = 3000;
/** Easy mode (spec 016 AC-5): more patience for slower speakers. */
export const EASY_SILENCE_MS = 3000;
export const EASY_HOLD_MS = 4500;

export function silenceDelay(text: string, easy = false): number {
  const last = text.trim().toLowerCase().split(/\s+/).pop() ?? '';
  const hold = HOLD.has(last.replace(/[.,!?।]/g, ''));
  return easy ? (hold ? EASY_HOLD_MS : EASY_SILENCE_MS) : hold ? HOLD_MS : SILENCE_MS;
}

type Result = ArrayLike<{ transcript: string }>;
/** Best guess first, then variants that swap in the recogniser's other guesses for the last segment. */
export function alternatives(finals: Result[]): string[] {
  if (!finals.length) return [];
  const head = finals.slice(0, -1).map((r) => r[0]?.transcript ?? '').join(' ');
  const last = finals[finals.length - 1];
  const out: string[] = [];
  for (let k = 0; k < last.length; k++) {
    const s = `${head} ${last[k].transcript}`.replace(/\s+/g, ' ').trim();
    if (s && !out.includes(s)) out.push(s);
  }
  return out;
}
