// Spoken or typed answer → option value. Returns null for "don't know", undefined when nothing matched.
import type { EligibilityField } from '../kb/schema';
import { normaliseText } from '../engine/normalise';
import { AFFIRM, CATEGORY_PHRASES, NEGATE, UNSURE_PHRASES } from '../engine/lexicon';

const has = (text: string, phrase: string) => ` ${text} `.includes(` ${phrase} `);
const words = (list: string[]) => list.map(normaliseText);

const AAY = words(['aay', 'antyodaya', 'antyoday', 'antodaya', 'अंत्योदय', 'अन्त्योदय', 'पीला', 'peela']);
const PHH = words(['phh', 'priority', 'prathmikta', 'pratham', 'प्राथमिकता', 'प्राथमिक', 'गुलाबी', 'gulabi']);
const NO_CARD = words(['koi card nahi', 'card nahi', 'nahi hai', 'nahi', 'no', 'none', 'nahin', 'नहीं', 'कोई नहीं', 'कार्ड नहीं']);

export function matchAnswer(field: EligibilityField, input: string): string | null | undefined {
  const t = normaliseText(input);
  if (!t) return undefined;
  if (UNSURE_PHRASES.some((p) => has(t, p))) return null;
  const tokens = t.split(' ');

  if (field === 'category') return CATEGORY_PHRASES.find(([p]) => has(t, p))?.[1];
  if (field === 'rationCard') {
    if (AAY.some((p) => has(t, p))) return 'aay';
    if (PHH.some((p) => has(t, p))) return 'phh';
    if (NO_CARD.some((p) => has(t, p))) return 'none';
    return undefined; // a bare "haan" doesn't say which card: ask again
  }
  // Yes/no questions. Check "no" first: "nahi hai" contains the affirming "hai".
  if (tokens.some((w) => NEGATE.has(w))) return 'no';
  if (tokens.some((w) => AFFIRM.has(w))) return 'yes';
  return undefined;
}
