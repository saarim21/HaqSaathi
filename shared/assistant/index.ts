// Saathi Q&A (spec 017). Pure: no DOM, fetch or time. Answers are templates + KB facts only.
import { createSession, normaliseText, type Language, type SessionState } from '../engine';
import { sideAnswer } from '../engine/templates';
import { DISTRICT_PHRASES } from '../engine/lexicon';
import { districtById, factById, documentById, sourceById, type VerificationStatus } from '../kb';
import { FAQ, faqFor } from '../kb/faq';

import { detectIntent, detectScheme, RATION_ONLY, type Intent, type Scheme } from './intents';
export { detectIntent, detectScheme, type Intent, type Scheme } from './intents';
const has = (norm: string, p: string) => ` ${norm} `.includes(` ${p} `);

export function districtInText(text: string): string | null {
  const norm = normaliseText(text);
  return DISTRICT_PHRASES.find(([p]) => has(norm, p))?.[1] ?? null;
}

export type AnswerFact = { id: string; status: VerificationStatus; sourceTitle?: string; sourceUrl?: string };
export type AssistantAction =
  | { type: 'open_url'; url: string; label: string }
  | { type: 'pick_scheme'; scheme: Scheme; label: string };
export type Answer = { intent: Intent | null; scheme: Scheme | null; text: string; facts: AnswerFact[]; actions: AssistantAction[]; known: boolean };
export type AskContext = {
  lang: Language;
  /** Scheme implied by the screen (ration chat → ration). */
  scheme?: Scheme;
  /** District known from the ration chat. */
  district?: string | null;
  session?: SessionState;
};

const T = {
  hi: {
    whichScheme: 'यह सवाल राशन कार्ड के बारे में है या आयुष्मान वय वंदना (70+) के बारे में?',
    ration: 'राशन कार्ड', vv: 'आयुष्मान वय वंदना',
    unknown: 'माफ़ कीजिए, इसका जवाब मुझे अभी नहीं पता। नीचे दिए सवालों में से चुनें, या हेल्पलाइन पर पूछें।',
    inDistrict: (d: string) => `${d} ज़िले के लिए:`,
    bring: (list: string) => `ज़रूरी दस्तावेज़: ${list}।`,
    noVvFact: 'इसकी आधिकारिक जानकारी हमें नहीं मिली।',
    official: 'आधिकारिक साइट खोलें', hospitals: 'सूचीबद्ध अस्पताल खोजें',
  },
  en: {
    whichScheme: 'Is this about the ration card or Ayushman Vay Vandana (70+)?',
    ration: 'Ration card', vv: 'Ayushman Vay Vandana',
    unknown: "Sorry, I don't know that yet. Pick one of the questions below, or ask the helpline.",
    inDistrict: (d: string) => `For ${d} district:`,
    bring: (list: string) => `Documents needed: ${list}.`,
    noVvFact: 'We did not find official information on this.',
    official: 'Open official site', hospitals: 'Find empanelled hospitals',
  },
};

/** Suggested questions (spec 017 AC-11). Each must map to its intended intent; see tests. */
export const SUGGESTED: Record<Scheme, Record<Language, string[]>> = {
  ration: {
    hi: ['हेल्पलाइन नंबर क्या है?', 'फ़ॉर्म भरने में कौन मदद करेगा?', 'आवेदन कैसे करें?', 'क्या लेकर जाऊँ?', 'स्टेटस कैसे देखूँ?', 'रिजेक्ट हो जाए तो क्या करें?', 'कोई फ़ीस लगती है?', 'कितने बजे खुलता है?', 'मेरा राशन ऐप क्या है?', 'दूसरे राज्य में राशन मिलेगा?'],
    en: ['What is the helpline number?', 'Who can help me fill the form?', 'How do I apply?', 'What should I bring?', 'How do I check the status?', 'What if it is rejected?', 'Is there a fee?', 'What are the office timings?', 'What is the Mera Ration app?', 'Can I get ration in another state?'],
  },
  vayvandana: {
    hi: ['किसको मिलेगा?', 'क्या मिलेगा?', 'कार्ड कैसे बनेगा?', 'कौन से कागज़?', 'हेल्पलाइन नंबर?', 'अपॉइंटमेंट चाहिए?', 'स्टेटस कैसे देखें?', 'कार्ड नहीं बना तो?'],
    en: ['Who can get it?', 'What does it give?', 'How do I make the card?', 'Which documents?', 'Helpline number?', 'Need an appointment?', 'Check card status', 'Card not made?'],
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
const RATION_FAQ: Partial<Record<Intent, string>> = { nearest: 'nearest_office', status: 'status_check', rejected: 'rejected', help_fill: 'help_fill', fees: 'fees', office_hours: 'office_hours', visit: 'help_fill', mera_ration: 'mera_ration', onorc: 'onorc' };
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
  /** "Ask the helpline" / "apply online" never stand alone: add the number and the portal from the KB. Then join as sentences. */
  const finish = (): Answer => {
    const all = parts.join(' ');
    if (/helpline|हेल्पलाइन/i.test(all) && !/\d{4,}/.test(all)) {
      if (scheme === 'vayvandana') addFaq('vv_helpline');
      else { parts.push(factById('helpline').text[lang]); facts.push(kbFact('helpline')); }
    }
    if (scheme === 'ration' && /online|ऑनलाइन/i.test(all) && !actions.some((a) => a.type === 'open_url')) addFaq('apply_online');
    // A fact without an end stop ("…1800-3456-194") gets one before the next.
    const end = lang === 'hi' ? '।' : '.';
    const said = parts.map((p) => p.trim()).filter(Boolean).map((p, i, ps) => i < ps.length - 1 && !/[.।?!:]$/.test(p) ? p + end : p).join(' ');
    return { intent, scheme, text: said.replace(/\s+/g, ' '), facts, actions: dedupe(actions), known: true };
  };

  if (intent === 'nearest') {
    // No location is used (spec 017): name the district only if the user said it or the chat knows it.
    const did = districtInText(text) ?? ctx.district ?? null;
    const d = scheme === 'ration' && did ? districtById(did) : undefined;
    if (d) parts.push(L.inDistrict(lang === 'hi' ? d.hi : d.en));
    addFaq(scheme === 'ration' ? 'nearest_office' : 'vv_where');
    return finish();
  }

  if (scheme === 'ration') {
    if (intent === 'what_to_bring') {
      const list = ['family_photo', 'applicant_signature', 'bank_passbook', 'residence_proof', 'aadhaar_all', 'income_certificate', 'caste_certificate'].map((id) => documentById(id)!.label[lang]).join(', ');
      parts.push(L.bring(list)); addFaq('what_to_bring');
    } else if (RATION_FAQ[intent]) addFaq(RATION_FAQ[intent]!);
    else if (RATION_SIDE[intent]) {
      const a = sideAnswer(RATION_SIDE[intent]!, s);
      parts.push(a.text); a.facts.forEach((id) => facts.push(kbFact(id)));
      if (intent === 'benefit') addFaq('check_entitlement'); // NFSA FAQ: see it in Mera Ration
      if (intent === 'helpline') addFaq('grievance');
    }
  } else {
    const topic = VV_FAQ[intent];
    if (topic) addFaq(topic);
    else { parts.push(L.noVvFact); addFaq('vv_helpline'); }
  }
  return finish();
}

const dedupe = (a: AssistantAction[]) => a.filter((x, i) => a.findIndex((y) => JSON.stringify(y) === JSON.stringify(x)) === i);

