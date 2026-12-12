// Spoken or typed answer → closed value. Returns null for "don't know", undefined when nothing matched.
// Free text (job, income) is only turned into a closed value here; it is never stored.
import type { EligibilityField } from '../kb/schema';
import { findNumbers, normaliseText, tokenize } from '../engine/normalise';
import { AFFIRM, CATEGORY_PHRASES, NEGATE, UNSURE_PHRASES } from '../engine/lexicon';
import { STATES } from './states';

const has = (text: string, phrase: string) => ` ${text} `.includes(` ${phrase} `);
const words = (list: string[]) => list.map(normaliseText);
/** First [phrases, value] group with a phrase found in the text. */
const pick = (t: string, groups: Array<[string[], string]>) => groups.find(([ps]) => ps.some((p) => has(t, p)))?.[1];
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

export function matchAnswer(field: EligibilityField, input: string): string | number | null | undefined {
  const t = normaliseText(input);
  if (!t) return undefined;
  if (UNSURE_PHRASES.some((p) => has(t, p))) return null;
  const tokens = t.split(' ');

  switch (field) {
    case 'age': return parseAge(input);
    case 'income': return parseIncome(input);
    case 'gender': return pick(t, GENDER);
    case 'maritalStatus': return pick(t, MARITAL);
    case 'state': return pick(t, STATE_PHRASES);
    case 'area': return pick(t, AREA);
    case 'employment': return pick(t, EMPLOYMENT);
    case 'occupation': return pick(t, OCCUPATION_PHRASES);
    case 'category': {
      const extra = pick(t, CATEGORY_EXTRA);
      if (extra) return extra;
      const c = CATEGORY_PHRASES.find(([p]) => has(t, p))?.[1];
      return c === 'bc_ebc' ? 'obc' : c;
    }
    case 'rationCard':
      if (AAY.some((p) => has(t, p))) return 'aay';
      if (PHH.some((p) => has(t, p))) return 'phh';
      if (NO_CARD.some((p) => has(t, p))) return 'none';
      return undefined; // a bare "haan" doesn't say which card: ask again
    default:
      // Yes/no questions. Check "no" first: "nahi hai" contains the affirming "hai".
      if (tokens.some((w) => NEGATE.has(w))) return 'no';
      if (tokens.some((w) => AFFIRM.has(w))) return 'yes';
      return undefined;
  }
}
