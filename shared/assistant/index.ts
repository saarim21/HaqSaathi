// Saathi Q&A (spec 017). Pure: no DOM, fetch or time. Answers are templates + KB facts only.
import { createSession, normaliseText, type Language, type SessionState } from '../engine';
import { sideAnswer } from '../engine/templates';
import { DISTRICT_PHRASES } from '../engine/lexicon';
import { DISTRICTS, districtById, factById, documentById, sourceById, type VerificationStatus } from '../kb';
import { FAQ, faqFor } from '../kb/faq';
import { DISTRICT_HQ } from '../kb/bihar/district-hq';
import { INDIA_CITIES } from '../kb/india-cities';

import { detectIntent, detectScheme, RATION_ONLY, type Intent, type Scheme } from './intents';
export { detectIntent, detectScheme, type Intent, type Scheme } from './intents';
const has = (norm: string, p: string) => ` ${norm} `.includes(` ${p} `);

export function districtInText(text: string): string | null {
  const norm = normaliseText(text);
  return DISTRICT_PHRASES.find(([p]) => has(norm, p))?.[1] ?? null;
}

/** Nearest district HQ by great-circle distance. Only used on-device; Saathi always says "probably". */
export function nearestDistrict(lat: number, lng: number): { district: string; km: number } {
  const R = 6371, rad = (d: number) => (d * Math.PI) / 180;
  let best = { district: DISTRICTS[0].id, km: Infinity };
  for (const [id, [la, ln]] of Object.entries(DISTRICT_HQ)) {
    const a = Math.sin(rad(la - lat) / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(la)) * Math.sin(rad(ln - lng) / 2) ** 2;
    const km = 2 * R * Math.asin(Math.sqrt(a));
    if (km < best.km) best = { district: id, km };
  }
  return best;
}

/** Every point in Bihar is well within this distance of some district HQ. */
export const OUTSIDE_BIHAR_KM = 75;

const haversine = (lat: number, lng: number, la: number, ln: number) => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(la - lat) / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(la)) * Math.sin(rad(ln - lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
};
type City = (typeof INDIA_CITIES)[number];
/** Nearest known Indian city (for national schemes outside Bihar). On-device only. */
export function nearestCity(lat: number, lng: number): { city: City; km: number } {
  let best = { city: INDIA_CITIES[0], km: Infinity };
  for (const c of INDIA_CITIES) { const km = haversine(lat, lng, c[5], c[6]); if (km < best.km) best = { city: c, km }; }
  return best;
}
export function cityInText(text: string): City | null {
  const norm = normaliseText(text);
  return INDIA_CITIES.find((c) => [c[1], c[2], ...(c[7] ?? [])].some((p) => has(norm, normaliseText(p)))) ?? null;
}
/** Close enough to call it "near <city>"; beyond this Saathi says "closest city I know". */
const NEAR_CITY_KM = 60;

export type AnswerFact = { id: string; status: VerificationStatus; sourceTitle?: string; sourceUrl?: string };
export type AssistantAction =
  | { type: 'use_location' }
  | { type: 'open_maps'; query: string; label: string }
  | { type: 'open_url'; url: string; label: string }
  | { type: 'pick_scheme'; scheme: Scheme; label: string };
export type Answer = { intent: Intent | null; scheme: Scheme | null; text: string; facts: AnswerFact[]; actions: AssistantAction[]; known: boolean };
export type AskContext = {
  lang: Language;
  /** Scheme implied by the screen (ration chat → ration). */
  scheme?: Scheme;
  /** District known from the ration chat. */
  district?: string | null;
  /** On-device location, if the user tapped "Use my location". Never stored. */
  coords?: { lat: number; lng: number } | null;
  session?: SessionState;
};

const T = {
  hi: {
    whichScheme: 'यह सवाल राशन कार्ड के बारे में है या आयुष्मान वय वंदना (70+) के बारे में?',
    ration: 'राशन कार्ड', vv: 'आयुष्मान वय वंदना',
    unknown: 'माफ़ कीजिए, इसका जवाब मुझे अभी नहीं पता। नीचे दिए सवालों में से चुनें, या हेल्पलाइन पर पूछें।',
    askLocation: 'आपके पास कौन सी जगह है, यह बताने के लिए "मेरी जगह इस्तेमाल करें" दबाएँ, या अपने ज़िले का नाम बोलें।',
    probably: (d: string, km: number) => `आप शायद ${d} ज़िले में हैं (ज़िला मुख्यालय से लगभग ${Math.round(km)} किमी)।`,
    inDistrict: (d: string) => `${d} ज़िले के लिए:`,
    outsideRation: 'आपकी जगह बिहार से बाहर लग रही है। राशन कार्ड बिहार के जिस ज़िले में आप रहते हैं, वहीं बनेगा; उस ज़िले का नाम बोलें तो मैं वहाँ का ऑफ़िस बताऊँगा।',
    nearCity: (c: string, s: string, km: number) => `आप ${c} (${s}) के पास हैं, लगभग ${Math.round(km)} किमी।`,
    closestCity: (c: string, s: string, km: number) => `मेरी सूची में आपके सबसे पास का शहर ${c} (${s}) है, लगभग ${Math.round(km)} किमी दूर।`,
    inCity: (c: string, s: string) => `${c} (${s}) के लिए:`,
    carry: (x: string) => `साथ ले जाएँ: ${x}`,
    vvAnywhere: 'आयुष्मान वय वंदना पूरे देश की योजना है, इसलिए आप यहीं के सूचीबद्ध अस्पताल या CSC में जा सकते हैं।',
    finder: (s: string) => `सूचीबद्ध अस्पताल खोजें (राज्य: ${s})`,
    mapsHint: 'पता देखने के लिए मैप खोलें; पता हमेशा वहीं पक्का करें।',
    bring: (list: string) => `ज़रूरी दस्तावेज़: ${list}।`,
    noVvFact: 'इसकी आधिकारिक जानकारी हमें नहीं मिली।',
    maps: (what: string) => `मैप में "${what}" खोजें`, official: 'आधिकारिक साइट खोलें', hospitals: 'सूचीबद्ध अस्पताल खोजें',
  },
  en: {
    whichScheme: 'Is this about the ration card or Ayushman Vay Vandana (70+)?',
    ration: 'Ration card', vv: 'Ayushman Vay Vandana',
    unknown: "Sorry, I don't know that yet. Pick one of the questions below, or ask the helpline.",
    askLocation: 'Tap "Use my location" so I can tell you which office is near you, or say your district.',
    probably: (d: string, km: number) => `You are probably in ${d} district (about ${Math.round(km)} km from the district HQ).`,
    inDistrict: (d: string) => `For ${d} district:`,
    outsideRation: 'Your location seems to be outside Bihar. A Bihar ration card is made in the Bihar district where you live; say that district and I will tell you the office there.',
    nearCity: (c: string, s: string, km: number) => `You are near ${c}, ${s} (about ${Math.round(km)} km).`,
    closestCity: (c: string, s: string, km: number) => `The closest city I know is ${c}, ${s}, about ${Math.round(km)} km away.`,
    inCity: (c: string, s: string) => `For ${c}, ${s}:`,
    carry: (x: string) => `Carry: ${x}`,
    vvAnywhere: 'Ayushman Vay Vandana is a national scheme, so you can go to an empanelled hospital or CSC right where you are.',
    finder: (s: string) => `Find empanelled hospitals (choose ${s})`,
    mapsHint: 'Open Maps to see addresses; always confirm the address there.',
    bring: (list: string) => `Documents needed: ${list}.`,
    noVvFact: 'We did not find official information on this.',
    maps: (what: string) => `Search "${what}" in Maps`, official: 'Open official site', hospitals: 'Find empanelled hospitals',
  },
};

/** Suggested questions (spec 017 AC-11). Each must map to its intended intent; see tests. */
export const SUGGESTED: Record<Scheme, Record<Language, string[]>> = {
  ration: {
    hi: ['हेल्पलाइन नंबर क्या है?', 'फ़ॉर्म भरने में कौन मदद करेगा?', 'मेरे पास कौन सा ऑफ़िस है?', 'क्या लेकर जाऊँ?', 'स्टेटस कैसे देखूँ?', 'रिजेक्ट हो जाए तो क्या करें?', 'कोई फ़ीस लगती है?', 'कितने बजे खुलता है?'],
    en: ['What is the helpline number?', 'Who can help me fill the form?', 'Which office is near me?', 'What should I bring?', 'How do I check the status?', 'What if it is rejected?', 'Is there a fee?', 'What are the office timings?'],
  },
  vayvandana: {
    hi: ['किसको मिलेगा?', 'क्या मिलेगा?', 'कार्ड कैसे बनेगा?', 'कौन से कागज़?', 'पास का अस्पताल?', 'अपॉइंटमेंट चाहिए?', 'स्टेटस कैसे देखें?', 'कार्ड नहीं बना तो?'],
    en: ['Who can get it?', 'What does it give?', 'How do I make the card?', 'Which documents?', 'Nearest hospital?', 'Need an appointment?', 'Check card status', 'Card not made?'],
  },
};

const kbFact = (id: string): AnswerFact => {
  const f = factById(id); const s = f.verification.sourceId ? sourceById(f.verification.sourceId) : undefined;
  return { id, status: f.verification.status, sourceTitle: s?.title, sourceUrl: s?.url };
};
const faqFact = (f: (typeof FAQ)[number]): AnswerFact => {
  const s = f.verification.sourceId ? sourceById(f.verification.sourceId) : undefined;
  return { id: f.id, status: f.verification.status, sourceTitle: s?.title, sourceUrl: f.url ?? s?.url };
};

/** Map an assistant intent to a ration FAQ topic, or to an existing chat side-answer (kept identical). */
const RATION_FAQ: Partial<Record<Intent, string>> = { nearest: 'nearest_office', status: 'status_check', rejected: 'rejected', help_fill: 'help_fill', fees: 'fees', office_hours: 'office_hours', visit: 'help_fill' };
const RATION_SIDE: Partial<Record<Intent, Parameters<typeof sideAnswer>[0]>> = { documents: 'documents', who: 'phh', benefit: 'entitlement', how: 'where', helpline: 'helpline', time: 'time', annexure: 'annexure', antyodaya: 'antyodaya', head: 'head', next_steps: 'next_steps' };
const VV_FAQ: Partial<Record<Intent, string>> = { who: 'vv_who', benefit: 'vv_benefit', documents: 'vv_documents', what_to_bring: 'vv_documents', how: 'vv_how', help_fill: 'vv_how', nearest: 'vv_where', visit: 'vv_visit', status: 'vv_status', rejected: 'vv_rejected', helpline: 'vv_helpline', fees: 'vv_fees' };

export function answerQuestion(text: string, ctx: AskContext): Answer {
  const { lang } = ctx; const L = T[lang];
  const session = ctx.session ?? createSession({ sessionId: 'saathi', language: lang, mode: 'nokey', now: 0 });
  const s = { ...session, language: lang };
  const intent = detectIntent(text);
  const scheme: Scheme | null = detectScheme(text) ?? (intent && RATION_ONLY.includes(intent) ? 'ration' : null) ?? ctx.scheme ?? null;

  const helplineFacts = (sc: Scheme | null) => sc === 'vayvandana' ? faqFor('vayvandana', 'vv_helpline') : [];
  if (!intent) {
    const hf = helplineFacts(scheme);
    const help = scheme === 'vayvandana' ? hf.map((f) => f.text[lang]).join(' ') : factById('helpline').text[lang];
    return { intent: null, scheme, text: `${L.unknown} ${help}`, facts: scheme === 'vayvandana' ? hf.map(faqFact) : [kbFact('helpline')], actions: [], known: false };
  }
  if (!scheme) {
    return { intent, scheme: null, text: L.whichScheme, facts: [], known: true,
      actions: [{ type: 'pick_scheme', scheme: 'ration', label: L.ration }, { type: 'pick_scheme', scheme: 'vayvandana', label: L.vv }] };
  }

  const parts: string[] = []; const facts: AnswerFact[] = []; const actions: AssistantAction[] = [];
  const addFaq = (topic: string) => faqFor(scheme, topic).forEach((f) => { parts.push(f.text[lang]); facts.push(faqFact(f)); if (f.url) actions.push({ type: 'open_url', url: f.url, label: L.official }); });

  if (intent === 'nearest') {
    const nearest = ctx.coords ? nearestDistrict(ctx.coords.lat, ctx.coords.lng) : null;
    // Further than this from every district HQ means the user is not in Bihar: never guess a district then.
    const outside = !!nearest && nearest.km > OUTSIDE_BIHAR_KM;
    const near = outside ? null : nearest;
    // Ayushman Vay Vandana is national: outside Bihar (by location or a named city), answer for that place.
    const namedCity = !ctx.coords ? cityInText(text) : null;
    if (scheme === 'vayvandana' && ((outside && ctx.coords) || namedCity)) {
      const nc = ctx.coords ? nearestCity(ctx.coords.lat, ctx.coords.lng) : { city: namedCity!, km: 0 };
      const [, en, hi, sEn, sHi] = nc.city;
      const city = lang === 'hi' ? hi : en, st = lang === 'hi' ? sHi : sEn;
      parts.push(ctx.coords ? (nc.km <= NEAR_CITY_KM ? L.nearCity(city, st, nc.km) : L.closestCity(city, st, nc.km)) : L.inCity(city, st));
      parts.push(L.vvAnywhere);
      addFaq('vv_where');
      faqFor('vayvandana', 'vv_documents').forEach((f) => { parts.push(L.carry(f.text[lang])); facts.push(faqFact(f)); });
      actions.length = 0; // the state-specific finder below replaces the generic link
      const at = ctx.coords && nc.km > NEAR_CITY_KM ? `near ${ctx.coords.lat.toFixed(3)},${ctx.coords.lng.toFixed(3)}` : ctx.coords ? `near ${ctx.coords.lat.toFixed(3)},${ctx.coords.lng.toFixed(3)} ${en}` : `${en} ${sEn}`;
      ['Ayushman hospital', 'CSC'].forEach((w) => actions.push({ type: 'open_maps', query: `${w} ${at}`, label: L.maps(w) }));
      actions.push({ type: 'open_url', url: 'https://hospitals.pmjay.gov.in/Search/', label: L.finder(st) });
      parts.push(L.mapsHint);
      return { intent, scheme, text: parts.join(' '), facts, actions: dedupe(actions), known: true };
    }
    if (outside && ctx.coords) {
      parts.push(L.outsideRation);
      actions.push({ type: 'open_maps', query: `CSC near ${ctx.coords.lat.toFixed(3)},${ctx.coords.lng.toFixed(3)}`, label: L.maps('CSC') });
      parts.push(L.mapsHint);
      return { intent, scheme, text: parts.join(' '), facts, actions: dedupe(actions), known: true };
    }
    const did = near?.district ?? districtInText(text) ?? ctx.district ?? null;
    const d = did ? districtById(did) : undefined;
    if (near && d) parts.push(L.probably(lang === 'hi' ? d.hi : d.en, near.km));
    else if (d) parts.push(L.inDistrict(lang === 'hi' ? d.hi : d.en));
    if (scheme === 'ration') addFaq('nearest_office'); else addFaq('vv_where');
    if (d) {
      const what = scheme === 'ration' ? ['RTPS counter', 'CSC'] : ['Ayushman hospital', 'CSC'];
      const where = ctx.coords ? `near ${ctx.coords.lat.toFixed(3)},${ctx.coords.lng.toFixed(3)}` : `${d.en} Bihar`;
      what.forEach((w) => actions.push({ type: 'open_maps', query: `${w} ${where}`, label: L.maps(w) }));
      parts.push(L.mapsHint);
    } else {
      parts.push(L.askLocation);
      actions.unshift({ type: 'use_location' });
    }
    return { intent, scheme, text: parts.join(' '), facts, actions: dedupe(actions), known: true };
  }

  if (scheme === 'ration') {
    if (intent === 'what_to_bring') {
      const list = ['family_photo', 'applicant_signature', 'bank_passbook', 'residence_proof', 'aadhaar_all', 'income_certificate', 'caste_certificate'].map((id) => documentById(id)!.label[lang]).join(', ');
      parts.push(L.bring(list)); addFaq('what_to_bring');
    } else if (RATION_FAQ[intent]) addFaq(RATION_FAQ[intent]!);
    else if (RATION_SIDE[intent]) {
      const a = sideAnswer(RATION_SIDE[intent]!, s);
      parts.push(a.text); a.facts.forEach((id) => facts.push(kbFact(id)));
    }
  } else {
    const topic = VV_FAQ[intent];
    if (topic) addFaq(topic);
    else { parts.push(L.noVvFact); addFaq('vv_helpline'); }
  }
  return { intent, scheme, text: parts.join(' ').replace(/\s+/g, ' ').trim(), facts, actions: dedupe(actions), known: true };
}

const dedupe = (a: AssistantAction[]) => a.filter((x, i) => a.findIndex((y) => JSON.stringify(y) === JSON.stringify(x)) === i);

/** Google Maps search URL; opening it shares the query (and coordinates, if any) with Google. */
export const mapsUrl = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
