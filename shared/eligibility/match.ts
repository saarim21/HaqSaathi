// Spoken or typed answer → closed value. Returns null for "don't know", undefined when nothing matched.
// Free text (job, income) is only turned into a closed value here; it is never stored.
import { z } from 'zod';
import { EligibilityField } from '../kb/schema';
import { findNumbers, normaliseText, tokenize } from '../engine/normalise';
import { isRefusal } from '../engine/extract';
import { AFFIRM, AGE_WORDS, CATEGORY_PHRASES, NEGATE, UNSURE_PHRASES } from '../engine/lexicon';
import { cleanUtterance } from '../engine/utterance';
import { STATES } from './states';
import type { Answers } from './evaluate';

const has = (text: string, phrase: string) => ` ${text} `.includes(` ${phrase} `);
const words = (list: string[]) => list.map(normaliseText);
type Groups = Array<[string[], string]>;
type Hit = { value: string; start: number; end: number; negated: boolean };

/**
 * Every option mentioned, in order, with negation (spec 015 AC-9). Longest phrase wins where phrases overlap.
 * A "no/nahi" between two options rejects the left one ("female no male", "Gaya nahi Patna");
 * before the first option it rejects that option ("not married"); after the last, the last ("married nahi").
 */
function hits(t: string, groups: Groups): Hit[] {
  const toks = t.split(' ');
  const used = new Array(toks.length).fill(false);
  const found: Hit[] = [];
  const all = groups.flatMap(([ps, value]) => ps.map((p) => ({ p: p.split(' '), value }))).sort((a, b) => b.p.length - a.p.length);
  for (const { p, value } of all) {
    for (let i = 0; i + p.length <= toks.length; i++) {
      if (used.slice(i, i + p.length).some(Boolean) || !p.every((w, k) => toks[i + k] === w)) continue;
      found.push({ value, start: i, end: i + p.length - 1, negated: false });
      for (let k = i; k < i + p.length; k++) used[k] = true;
    }
  }
  found.sort((a, b) => a.start - b.start);
  toks.forEach((tok, i) => {
    if (!NEGATE.has(tok) || used[i]) return;
    const left = [...found].reverse().find((h) => h.end < i);
    const right = found.find((h) => h.start > i);
    const target = left && right ? left : left ?? right;
    if (target) target.negated = true;
  });
  return found;
}

/** Negating one option of these implies its opposite. */
const OPPOSITE: Record<string, string> = { married: 'unmarried', unmarried: 'married', employed: 'unemployed', unemployed: 'employed', rural: 'urban', urban: 'rural' };

type Pick = { value?: string; ambiguous?: string[] };
function pickHit(t: string, groups: Groups): Pick {
  const hs = hits(t, groups);
  const kept = [...new Set(hs.filter((h) => !h.negated).map((h) => h.value))];
  if (kept.length === 1) return { value: kept[0] };
  if (kept.length > 1) return { ambiguous: kept };
  const neg = [...new Set(hs.map((h) => h.value))];
  if (neg.length === 1) {
    if (OPPOSITE[neg[0]]) return { value: OPPOSITE[neg[0]] };
    const others = groups.map(([, v]) => v).filter((v) => v !== neg[0]);
    if (others.length === 1) return { value: others[0] };
  }
  return {};
}
const group = (raw: Array<[string[], string]>): Array<[string[], string]> => raw.map(([ps, v]) => [words(ps), v]);

const AAY = words(['aay', 'antyodaya', 'antyoday', 'antodaya', 'अंत्योदय', 'अन्त्योदय', 'पीला', 'peela']);
const PHH = words(['phh', 'priority', 'prathmikta', 'pratham', 'प्राथमिकता', 'प्राथमिक', 'गुलाबी', 'gulabi']);
const NO_CARD = words(['koi card nahi', 'card nahi', 'nahi hai', 'nahi', 'no', 'none', 'nahin', 'नहीं', 'कोई नहीं', 'कार्ड नहीं']);

// Order matters inside each list: more specific phrases first.
const GENDER = group([
  [['transgender', 'trans', 'kinnar', 'third gender', 'hijra', 'किन्नर', 'ट्रांसजेंडर', 'तृतीय लिंग'], 'transgender'],
  [['female', 'woman', 'mahila', 'aurat', 'stri', 'ladki', 'lady', 'महिला', 'औरत', 'स्त्री', 'लड़की'], 'female'],
  [['male', 'man', 'purush', 'aadmi', 'mard', 'ladka', 'पुरुष', 'आदमी', 'मर्द', 'लड़का'], 'male'],
]);
const MARITAL = group([
  [['widow', 'widowed', 'widower', 'vidhwa', 'vidhva', 'vidhur', 'विधवा', 'विधुर', 'pati nahi rahe', 'patni nahi rahi', 'guzar gaye'], 'widowed'],
  [['divorce', 'divorced', 'separated', 'talak', 'talaq', 'alag', 'तलाक', 'तलाकशुदा', 'अलग'], 'divorced_separated'],
  [['unmarried', 'single', 'kunwara', 'kunwari', 'kuwara', 'shadi nahi', 'shaadi nahi', 'अविवाहित', 'कुंवारा', 'कुंवारी', 'शादी नहीं'], 'unmarried'],
  [['married', 'shadishuda', 'shaadishuda', 'shadi', 'shaadi', 'vivahit', 'विवाहित', 'शादीशुदा', 'शादी'], 'married'],
]);
const AREA = group([
  [['gaon', 'gaav', 'gav', 'gaanv', 'village', 'rural', 'gramin', 'dehat', 'गांव', 'गाँव', 'ग्रामीण', 'देहात'], 'rural'],
  [['shahar', 'sheher', 'city', 'town', 'urban', 'nagar', 'shahri', 'शहर', 'शहरी', 'नगर', 'कस्बा', 'kasba'], 'urban'],
]);
// PVTG and DNT before the shared caste lexicon ("janjati" alone means ST).
const CATEGORY_EXTRA = group([
  [['pvtg', 'aadim janjati', 'adim janjati', 'vishesh roop se kamzor', 'आदिम जनजाति', 'विशेष रूप से कमजोर जनजाति'], 'pvtg'],
  [['dnt', 'vimukt', 'ghumantu', 'denotified', 'nomadic', 'banjara', 'विमुक्त', 'घुमंतू', 'बंजारा'], 'dnt'],
]);
const EMPLOYMENT = group([
  [['unemployed', 'berozgar', 'berojgar', 'no job', 'kaam nahi', 'naukri nahi', 'bekaar', 'बेरोजगार', 'काम नहीं', 'नौकरी नहीं'], 'unemployed'],
  [['self employed', 'self-employed', 'apna kaam', 'khud ka kaam', 'apna business', 'business', 'vyapar', 'dukaan', 'dukan', 'swarozgar', 'अपना काम', 'खुद का काम', 'व्यापार', 'दुकान', 'स्वरोजगार', 'कारोबार'], 'self_employed'],
  [['employed', 'naukri', 'job', 'service', 'kaam karta', 'kaam karti', 'नौकरी', 'काम करता', 'काम करती'], 'employed'],
]);
export const OCCUPATION_PHRASES = group([
  [['khet mazdoor', 'khet majdoor', 'farm labour', 'farm labourer', 'agricultural labour', 'kheti mazdoori', 'dusre ke khet', 'खेत मजदूर', 'खेतिहर मजदूर'], 'farm_labourer'],
  [['kisan', 'kisaan', 'farmer', 'kheti', 'kheti badi', 'farming', 'apni zameen', 'apna khet', 'किसान', 'खेती', 'अपनी जमीन', 'अपना खेत'], 'farmer_own_land'],
  [['rajmistri', 'raj mistri', 'mistri', 'construction', 'building', 'mason', 'beldar', 'imarat', 'राजमिस्त्री', 'मिस्त्री', 'बेलदार', 'निर्माण'], 'construction'],
  [['thela', 'thele', 'vegetable cart', 'cart', 'vendor', 'rehdi', 'redi', 'pheri', 'feri', 'street vendor', 'hawker', 'sabzi bechta', 'sabji bechta', 'ठेला', 'रेहड़ी', 'रेहडी', 'फेरी', 'फेरीवाला'], 'street_vendor'],
  [['karigar', 'artisan', 'craft', 'badhai', 'carpenter', 'lohar', 'blacksmith', 'bunkar', 'weaver', 'darzi', 'tailor', 'kumhar', 'potter', 'sunar', 'goldsmith', 'mochi', 'cobbler', 'nai', 'barber', 'dhobi', 'टोकरी', 'कारीगर', 'बढ़ई', 'बढई', 'लोहार', 'बुनकर', 'दर्जी', 'कुम्हार', 'सुनार', 'मोची', 'नाई', 'धोबी'], 'artisan'],
  [['kaamwali', 'kaam wali', 'maid', 'domestic', 'gharelu', 'ghar ka kaam', 'jhadu pocha', 'bai', 'घरेलू', 'कामवाली', 'झाड़ू पोछा'], 'domestic_worker'],
  [['driver', 'chalak', 'auto', 'rickshaw', 'taxi', 'truck', 'ड्राइवर', 'चालक', 'रिक्शा', 'ऑटो'], 'driver'],
  [['dukaan', 'dukan', 'shop', 'kirana', 'business', 'vyapar', 'दुकान', 'किराना', 'व्यापार', 'कारोबार'], 'shop_business'],
]);
const STATE_PHRASES: Array<[string[], string]> = STATES.map((s) => [words([s.name.en, s.name.hi, ...s.aliases]), s.code]);

// ---- numbers ----
const DEV = '०१२३४५६७८९';
const INCOME_UNITS: Array<[string[], number]> = [
  [['crore', 'karod', 'करोड़', 'करोड'], 10_000_000],
  [['lakh', 'lac', 'lakhs', 'laakh', 'लाख'], 100_000],
  [['hazaar', 'hazar', 'hajar', 'thousand', 'k', 'हज़ार', 'हजार'], 1_000],
];
const FRACTIONS: Record<string, number> = { dedh: 1.5, dedhh: 1.5, 'डेढ़': 1.5, 'डेढ': 1.5, dhai: 2.5, dhaai: 2.5, 'ढाई': 2.5, sava: 1.25, 'सवा': 1.25, aadha: 0.5, 'आधा': 0.5 };
const MONTHLY = words(['mahina', 'mahine', 'mahinā', 'month', 'monthly', 'per month', 'mahavar', 'महीना', 'महीने', 'मासिक']);

/** Age 1–115 from "35", "पैंतीस साल", "35 saal". */
export function parseAge(input: string): number | undefined {
  const hit = findNumbers(tokenize(input), { allowDo: true })[0];
  return hit && hit.value >= 1 && hit.value <= 115 ? hit.value : undefined;
}

/** Yearly family income in rupees from "1,20,000", "dedh lakh", "15 hazaar mahina" (×12), "2.5 लाख". */
export function parseIncome(input: string): number | undefined {
  // Digits first, on the raw text: normaliseText would drop the commas and decimal point.
  const raw = input.replace(/[०-९]/g, (c) => String(DEV.indexOf(c))).toLowerCase().replace(/(\d),(?=\d)/g, '$1');
  const t = normaliseText(input);
  const toks = t.split(' ');
  let base: number | undefined;
  const digits = raw.match(/\d+(?:\.\d+)?/);
  if (digits) base = Number(digits[0]);
  else {
    const frac = toks.map((w) => FRACTIONS[w]).find((v) => v !== undefined);
    base = frac ?? findNumbers(toks, { allowDo: true })[0]?.value;
  }
  if (base === undefined) return undefined;
  const unit = INCOME_UNITS.find(([us]) => us.some((u) => toks.includes(normaliseText(u)) || new RegExp(`\\d\\s*${u}\\b`).test(raw)))?.[1] ?? 1;
  let yearly = base * unit;
  if (MONTHLY.some((m) => has(t, m))) yearly *= 12;
  return Number.isFinite(yearly) ? Math.round(yearly) : undefined;
}

export type Command = 'back' | 'repeat' | 'restart';
export type MatchResult =
  | { kind: 'value'; value: string | number }
  | { kind: 'unsure' }
  | { kind: 'ambiguous'; options: string[] }
  | { kind: 'command'; command: Command }
  | { kind: 'none' };

/** Voice commands (spec 015 AC-11), only in short replies so "I came back from Delhi" is not "back". Restart first. */
const COMMANDS: Array<[Command, string[]]> = [
  ['restart', words(['start over', 'start again', 'restart', 'shuru se', 'phir se shuru', 'fir se shuru', 'shuru karo', 'शुरू से', 'फिर से शुरू'])],
  ['back', words(['go back', 'back', 'previous', 'pichla', 'pichhla', 'pichla sawal', 'peeche', 'piche', 'पिछला', 'पीछे', 'pichhe'])],
  ['repeat', words(['repeat', 'again', 'dobara', 'phir se', 'fir se', 'phir se bolo', 'fir se bolo', 'kya bola', 'samjha nahi', 'samajh nahi aaya', 'dubara', 'दोबारा', 'फिर से', 'क्या बोला', 'समझा नहीं', 'pardon'])],
];
export function command(t: string): Command | undefined {
  if (t.split(' ').length > 5) return undefined;
  return COMMANDS.find(([, ps]) => ps.some((p) => has(t, p)))?.[0];
}

const CATEGORY_GROUPS: Groups = [...CATEGORY_EXTRA, ...CATEGORY_PHRASES.map(([p, c]): [string[], string] => [[p], c === 'bc_ebc' ? 'obc' : c])];
const CHOICE: Partial<Record<EligibilityField, Groups>> = {
  gender: GENDER, maritalStatus: MARITAL, state: STATE_PHRASES, area: AREA, employment: EMPLOYMENT, occupation: OCCUPATION_PHRASES, category: CATEGORY_GROUPS,
};

/** Full match result: value, don't know, "did you mean X or Y", a command, or nothing. */
export function matchDetailed(field: EligibilityField, input: string): MatchResult {
  if (isRefusal(input)) return { kind: 'unsure' }; // before cleanup, see extractRules
  const c = cleanUtterance(input);
  const t = c.text;
  if (!t) return { kind: 'none' };
  const cmd = command(t);
  if (cmd) return { kind: 'command', command: cmd };
  if (UNSURE_PHRASES.some((p) => has(t, p))) return { kind: 'unsure' };
  const val = (v: string | number | undefined): MatchResult => (v === undefined ? { kind: 'none' } : { kind: 'value', value: v });

  if (field === 'age') return val(parseAge(t));
  // Income keeps the raw text (commas, decimals) unless the person corrected themselves.
  if (field === 'income') return val(parseIncome(c.corrected ? t : input));
  const groups = CHOICE[field];
  if (groups) {
    const p = pickHit(t, groups);
    return p.ambiguous ? { kind: 'ambiguous', options: p.ambiguous } : val(p.value);
  }
  if (field === 'rationCard') {
    if (AAY.some((p) => has(t, p))) return val('aay');
    if (PHH.some((p) => has(t, p))) return val('phh');
    if (NO_CARD.some((p) => has(t, p))) return val('none');
    return { kind: 'none' }; // a bare "haan" doesn't say which card: ask again
  }
  // Yes/no questions. Check "no" first: "nahi hai" contains the affirming "hai".
  const tokens = t.split(' ');
  if (tokens.some((w) => NEGATE.has(w))) return val('no');
  if (tokens.some((w) => AFFIRM.has(w))) return val('yes');
  return { kind: 'none' };
}

/** Backwards-compatible: value, null for "don't know", undefined for anything else. */
export function matchAnswer(field: EligibilityField, input: string): string | number | null | undefined {
  const r = matchDetailed(field, input);
  return r.kind === 'value' ? r.value : r.kind === 'unsure' ? null : undefined;
}

// ---- several answers in one sentence (spec 015 AC-12): strong signals only ----
const GENDER_FROM_MARITAL = group([[['widow', 'vidhwa', 'vidhva', 'विधवा'], 'female'], [['widower', 'vidhur', 'विधुर'], 'male']]);
const WEAK_MARITAL = new Set(words(['shadi', 'shaadi', 'शादी', 'alag', 'अलग']));
const BPL_YES = words(['bpl', 'bpl card', 'garibi rekha', 'गरीबी रेखा', 'बीपीएल']);
const STUDENT_YES = words(['student', 'chhatra', 'chhatra hoon', 'padhai karta', 'padhai karti', 'padh raha', 'padh rahi', 'college mein', 'school mein', 'छात्र', 'छात्रा', 'पढ़ाई करता', 'पढ़ाई करती']);

/** Other unanswered questions this reply clearly answers too. Never overrides an existing answer, never guesses. */
export function extraAnswers(input: string, answers: Answers, current: EligibilityField): Answers {
  const t = cleanUtterance(input).text;
  const toks = t.split(' ');
  const out: Answers = {};
  const open = (f: EligibilityField) => f !== current && answers[f] === undefined;
  const one = (g: Groups) => { const p = pickHit(t, g); return p.value; };

  if (open('age')) {
    const n = findNumbers(toks, {}).find((h) => AGE_WORDS.has(toks[h.index + 1] ?? '') || AGE_WORDS.has(toks[h.index - 1] ?? ''));
    if (n && n.value >= 1 && n.value <= 115) out.age = n.value;
  }
  if (open('maritalStatus')) {
    const strong = hits(t, MARITAL).filter((h) => !h.negated && !WEAK_MARITAL.has(toks.slice(h.start, h.end + 1).join(' ')));
    const vals = [...new Set(strong.map((h) => h.value))];
    if (vals.length === 1) out.maritalStatus = vals[0];
  }
  if (open('gender')) {
    const g = one(GENDER) ?? one(GENDER_FROM_MARITAL);
    if (g) out.gender = g;
  }
  for (const [f, g] of [['state', STATE_PHRASES], ['area', AREA], ['category', CATEGORY_GROUPS]] as const) {
    if (open(f)) { const v = one(g); if (v) out[f] = v; }
  }
  const negated = toks.some((w) => NEGATE.has(w));
  if (open('bpl') && !negated && BPL_YES.some((p) => has(t, p))) out.bpl = 'yes';
  if (open('student') && !negated && STUDENT_YES.some((p) => has(t, p))) out.student = 'yes';
  return out;
}

/** Saved answers (spec 015 AC-13): only known fields with string/number/null values survive. */
const AnswersSchema = z.object(Object.fromEntries(EligibilityField.options.map((f) => [f, z.union([z.string().max(40), z.number().finite(), z.null()]).optional()]))).strict();
export function parseSavedAnswers(raw: unknown): Answers | null {
  const r = AnswersSchema.safeParse(raw);
  return r.success ? (r.data as Answers) : null;
}
