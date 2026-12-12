// Normalises Devanagari and Roman Hinglish into one lowercase token stream.
// Web Speech hi-IN returns Devanagari; typed input is often Roman Hinglish.

const DEV_DIGITS = '०१२३४५६७८९';

export function normaliseText(input: string): string {
  let t = input.normalize('NFD').replace(/़/g, '').normalize('NFC'); // drop nukta: ज़→ज, ड़→ड
  t = t.replace(/ँ/g, 'ं'); // chandrabindu → anusvara: माँ → मां
  t = t.replace(/[०-९]/g, (c) => String(DEV_DIGITS.indexOf(c)));
  t = t.toLowerCase();
  t = t.replace(/(\d)\s*(saal|sal|years?|yrs?|varsh|साल|वर्ष)/g, '$1 $2');
  t = t.replace(/[.,!?;:()"'“”‘’।॥\-–—/\\_*#@&+=[\]{}<>|~`]/g, ' ');
  return t.replace(/\s+/g, ' ').trim();
}

export function tokenize(input: string): string[] {
  const t = normaliseText(input);
  return t ? t.split(' ') : [];
}

/** Normalise a lexicon (so lexicon entries match however the input was spelled). */
export function lex(words: string[]): Set<string> {
  return new Set(words.map(normaliseText));
}

// ---- numbers ----
const NUMBER_WORDS: Record<string, number> = {};
const addNums = (value: number, words: string[]) => words.forEach((w) => (NUMBER_WORDS[normaliseText(w)] = value));
addNums(0, ['zero', 'shunya', 'शून्य']);
addNums(1, ['ek', 'one', 'एक', 'akela', 'akeli', 'अकेला', 'अकेली']);
addNums(2, ['do', 'two', 'दो', 'dono', 'दोनों']);
addNums(3, ['teen', 'tin', 'three', 'तीन']);
addNums(4, ['char', 'chaar', 'four', 'चार']);
addNums(5, ['paanch', 'panch', 'pach', 'five', 'पांच', 'पाँच']);
addNums(6, ['chhah', 'chhe', 'chhai', 'chah', 'six', 'छह', 'छः', 'छे', 'छै']);
addNums(7, ['saat', 'seven', 'सात']);
addNums(8, ['aath', 'eight', 'आठ']);
addNums(9, ['nau', 'nine', 'नौ']);
addNums(10, ['das', 'ten', 'दस']);
addNums(11, ['gyarah', 'gyara', 'eleven', 'ग्यारह']);
addNums(12, ['barah', 'bara', 'twelve', 'बारह']);
addNums(13, ['terah', 'thirteen', 'तेरह']);
addNums(14, ['chaudah', 'fourteen', 'चौदह']);
addNums(15, ['pandrah', 'fifteen', 'पंद्रह', 'पन्द्रह']);
addNums(16, ['solah', 'sixteen', 'सोलह']);
addNums(17, ['satrah', 'seventeen', 'सत्रह']);
addNums(18, ['atharah', 'athara', 'eighteen', 'अठारह']);
addNums(19, ['unnis', 'nineteen', 'उन्नीस']);
addNums(20, ['bees', 'twenty', 'बीस']);
addNums(25, ['pachchis', 'pachees', 'pachis', 'पच्चीस']);
addNums(30, ['tees', 'thirty', 'तीस']);
addNums(32, ['battis', 'battees', 'बत्तीस']);
addNums(35, ['paintis', 'pentis', 'पैंतीस']);
addNums(40, ['chalis', 'chaalis', 'forty', 'चालीस']);
addNums(45, ['paintalis', 'पैंतालीस']);
addNums(50, ['pachas', 'pachaas', 'fifty', 'पचास']);
addNums(60, ['sixty', 'साठ']); // "saath" also means "with": Roman form deliberately omitted
addNums(70, ['sattar', 'seventy', 'सत्तर']);
addNums(80, ['assi', 'eighty', 'अस्सी']);
addNums(90, ['nabbe', 'ninety', 'नब्बे']);

const DO_FORMS = new Set(['do']); // "do" = two OR "give" ("naam add kar do")

export type NumberHit = { value: number; index: number; word: boolean };

/**
 * Finds numbers. "do" counts as 2 only if `allowDo` (answering a count question) or
 * it is directly followed by a token in `countableNext` (a noun or relation).
 */
export function findNumbers(tokens: string[], opts: { allowDo?: boolean; countableNext?: Set<string> } = {}): NumberHit[] {
  const hits: NumberHit[] = [];
  tokens.forEach((tok, i) => {
    if (/^\d{1,3}$/.test(tok)) { hits.push({ value: Number(tok), index: i, word: false }); return; }
    const v = NUMBER_WORDS[tok];
    if (v === undefined) return;
    if (DO_FORMS.has(tok)) {
      const next = tokens[i + 1];
      const prev = tokens[i - 1];
      const followedByCountable = !!next && !!opts.countableNext?.has(next);
      const verbContext = prev === 'kar' || prev === 'kr' || prev === 'de' || prev === 'bata' || prev === 'hata';
      if (!(followedByCountable || (opts.allowDo && !verbContext))) return;
    }
    hits.push({ value: v, index: i, word: true });
  });
  return hits;
}

export function titleCase(words: string[]): string {
  return words.map((w) => (/^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
}
