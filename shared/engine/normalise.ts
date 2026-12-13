// Normalises Devanagari and Roman Hinglish into one lowercase token stream.
// Web Speech hi-IN returns Devanagari; typed input is often Roman Hinglish.

const DEV_DIGITS = '०१२३४५६७८९';

export function normaliseText(input: string): string {
  let t = input.normalize('NFD').replace(/़/g, '').normalize('NFC'); // drop nukta: ज़→ज, ड़→ड
  t = t.replace(/ँ/g, 'ं'); // chandrabindu → anusvara: माँ → मां
  t = t.replace(/[०-९]/g, (c) => String(DEV_DIGITS.indexOf(c)));
  t = t.toLowerCase();
  t = t.replace(/(\d)\s*(saal|sal|years?|yrs?|varsh|साल|वर्ष)/g, '$1 $2');
  t = t.replace(/[.,!?;:()"'“”‘’…।॥\-–—/\\_*#@&+=[\]{}<>|~`]/g, ' ');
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
// Hindi 21–100, both scripts (AC-3 of spec 015). Missing entries were the cause of "chhattis" being ignored.
addNums(21, ['ikkis', 'ekkis', 'इक्कीस']);
addNums(22, ['bais', 'baees', 'बाईस']);
addNums(23, ['teis', 'teees', 'तेईस']);
addNums(24, ['chaubis', 'chaubees', 'चौबीस']);
addNums(26, ['chhabbis', 'chabbis', 'छब्बीस']);
addNums(27, ['sattais', 'sataees', 'सत्ताईस']);
addNums(28, ['atthais', 'athais', 'अट्ठाईस']);
addNums(29, ['untis', 'untees', 'उनतीस']);
addNums(31, ['iktis', 'ikattis', 'इकतीस']);
addNums(33, ['taintis', 'tetis', 'तैंतीस']);
addNums(34, ['chautis', 'chontis', 'चौंतीस']);
addNums(36, ['chhattis', 'chattis', 'छत्तीस']);
addNums(37, ['saintis', 'sentis', 'सैंतीस']);
addNums(38, ['adtis', 'artis', 'अड़तीस']);
addNums(39, ['untalis', 'untaalis', 'उनतालीस']);
addNums(41, ['iktalis', 'iktaalis', 'इकतालीस']);
addNums(42, ['bayalis', 'bayaalis', 'बयालीस']);
addNums(43, ['taintalis', 'tetalis', 'तैंतालीस']);
addNums(44, ['chavalis', 'chauvalis', 'चवालीस']);
addNums(46, ['chhiyalis', 'chiyalis', 'छियालीस']);
addNums(47, ['saintalis', 'sentalis', 'सैंतालीस']);
addNums(48, ['adtalis', 'artalis', 'अड़तालीस']);
addNums(49, ['unchas', 'unchaas', 'उनचास']);
addNums(51, ['ikyavan', 'ikyawan', 'इक्यावन']);
addNums(52, ['bavan', 'baawan', 'बावन']);
addNums(53, ['tirpan', 'tirepan', 'तिरपन']);
addNums(54, ['chauvan', 'chauwan', 'चौवन']);
addNums(55, ['pachpan', 'pachapan', 'पचपन']);
addNums(56, ['chhappan', 'chappan', 'छप्पन']);
addNums(57, ['sattavan', 'sattawan', 'सत्तावन']);
addNums(58, ['atthavan', 'athawan', 'अट्ठावन']);
addNums(59, ['unsath', 'unsaath', 'उनसठ']);
addNums(61, ['iksath', 'iksaath', 'इकसठ']);
addNums(62, ['basath', 'baasath', 'बासठ']);
addNums(63, ['tirsath', 'tiresath', 'तिरसठ']);
addNums(64, ['chausath', 'chaunsath', 'चौंसठ']);
addNums(65, ['painsath', 'pensath', 'पैंसठ']);
addNums(66, ['chhiyasath', 'chiyasath', 'छियासठ']);
addNums(67, ['sadsath', 'sarsath', 'सड़सठ']);
addNums(68, ['adsath', 'arsath', 'अड़सठ']);
addNums(69, ['unhattar', 'unhatar', 'उनहत्तर']);
addNums(71, ['ikhattar', 'ikhatar', 'इकहत्तर']);
addNums(72, ['bahattar', 'bahatar', 'बहत्तर']);
addNums(73, ['tihattar', 'tihatar', 'तिहत्तर']);
addNums(74, ['chauhattar', 'chauhatar', 'चौहत्तर']);
addNums(75, ['pachhattar', 'pachattar', 'पचहत्तर']);
addNums(76, ['chhihattar', 'chihattar', 'छिहत्तर']);
addNums(77, ['satattar', 'sathattar', 'सतहत्तर']);
addNums(78, ['athattar', 'athhattar', 'अठहत्तर']);
addNums(79, ['unasi', 'unyasi', 'उन्यासी']);
addNums(81, ['ikyasi', 'ikiyasi', 'इक्यासी']);
addNums(82, ['bayasi', 'biyasi', 'बयासी']);
addNums(83, ['tirasi', 'tiraasi', 'तिरासी']);
addNums(84, ['chaurasi', 'chauraasi', 'चौरासी']);
addNums(85, ['pachasi', 'pachaasi', 'पचासी']);
addNums(86, ['chhiyasi', 'chiyasi', 'छियासी']);
addNums(87, ['sattasi', 'sataasi', 'सत्तासी']);
addNums(88, ['atthasi', 'athasi', 'अट्ठासी']);
addNums(89, ['navasi', 'nawasi', 'नवासी']);
addNums(91, ['ikyanve', 'ikyanbe', 'इक्यानवे']);
addNums(92, ['banve', 'baanve', 'बानवे']);
addNums(93, ['tiranve', 'tiraanve', 'तिरानवे']);
addNums(94, ['chauranve', 'chauraanve', 'चौरानवे']);
addNums(95, ['pachanve', 'pachaanve', 'पचानवे']);
addNums(96, ['chhiyanve', 'chiyanve', 'छियानवे']);
addNums(97, ['sattanve', 'sattaanve', 'सत्तानवे']);
addNums(98, ['atthanve', 'athaanve', 'अट्ठानवे']);
addNums(99, ['ninyanve', 'ninyaanve', 'निन्यानवे']);
addNums(100, ['sau', 'hundred', 'सौ']);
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

const DO_FORMS = new Set(['do']);
const EN_TENS = new Set(['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']);
const EN_UNITS = new Set(['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']); // "do" = two OR "give" ("naam add kar do")

export type NumberHit = { value: number; index: number; word: boolean };

/**
 * Finds numbers. "do" counts as 2 only if `allowDo` (answering a count question) or
 * it is directly followed by a token in `countableNext` (a noun or relation).
 */
/** "do you…", "do I…": a question verb, not two. */
const EN_DO_AFTER = new Set(['you', 'u', 'i', 'we', 'they', 'not']);
const EN_DO_BEFORE = new Set(['i', 'you', 'we', 'they', 'will', 'to', 'can', 'should', 'would', 'did', 'does', 'what', 'how', 'please', 'dont']);

export function findNumbers(tokens: string[], opts: { allowDo?: boolean; countableNext?: Set<string> } = {}): NumberHit[] {
  const hits: NumberHit[] = [];
  tokens.forEach((tok, i) => {
    if (/^\d{1,3}$/.test(tok)) { hits.push({ value: Number(tok), index: i, word: false }); return; }
    if (EN_UNITS.has(tok) && EN_TENS.has(tokens[i - 1])) return; // already counted in "thirty two"
    let v = NUMBER_WORDS[tok];
    if (v === undefined) return;
    if (EN_TENS.has(tok) && EN_UNITS.has(tokens[i + 1])) v += NUMBER_WORDS[tokens[i + 1]];
    if (DO_FORMS.has(tok)) {
      const next = tokens[i + 1];
      const prev = tokens[i - 1];
      const followedByCountable = !!next && !!opts.countableNext?.has(next);
      // Hindi "kar do", English "will you do" / "I do": a verb, not two.
      const verbContext = prev === 'kar' || prev === 'kr' || prev === 'de' || prev === 'bata' || prev === 'hata' || EN_DO_BEFORE.has(prev) || EN_DO_AFTER.has(next);
      if (!(followedByCountable || (opts.allowDo && !verbContext))) return;
    }
    hits.push({ value: v, index: i, word: true });
  });
  return hits;
}

export function titleCase(words: string[]): string {
  return words.map((w) => (/^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
}
