// Plain-language explanation of one scheme result (spec 014 AC-20…AC-22). Built from KB rules by templates only:
// no AI text, and never "you are eligible" — only the official process confirms.
import type { EligibilityField, Rule } from '../kb/schema';
import { sourceById } from '../kb/sources';
import { questionFor } from './questions';
import { ruleResult, skippedIsFalse, type Answers, type SchemeResult } from './evaluate';
import { stateByCode } from './states';

type Lang = 'hi' | 'en';
export type CheckState = 'met' | 'unmet' | 'unknown';
export type Check = { text: string; state: CheckState; yourAnswer?: string };
export type Explanation = {
  outcomeLine: string;
  gives: string;
  checks: Check[];
  /** At least one of these must hold (empty = no such condition). */
  anyOf: Check[];
  extraNeed?: string;
  note?: string;
  documents: string[];
  docsUnverified: boolean;
  howToApply: string;
  docsSource?: { title: string; url: string };
};

/** Yes/no fields read better as a sentence than "your X: yes". [holds, doesn't hold] */
const YES_NO: Partial<Record<EligibilityField, Record<Lang, [string, string]>>> = {
  disability: { en: ['You have a disability', 'You do not have a disability'], hi: ['आप दिव्यांग हैं', 'आप दिव्यांग नहीं हैं'] },
  minority: { en: ['You belong to a minority community', 'You do not belong to a minority community'], hi: ['आप अल्पसंख्यक समुदाय से हैं', 'आप अल्पसंख्यक समुदाय से नहीं हैं'] },
  student: { en: ['You are a student', 'You are not a student'], hi: ['आप छात्र हैं', 'आप छात्र नहीं हैं'] },
  govtEmployee: { en: ['You are a government employee', 'You are not a government employee'], hi: ['आप सरकारी कर्मचारी हैं', 'आप सरकारी कर्मचारी नहीं हैं'] },
  bpl: { en: ['Your family is BPL (below poverty line)', 'Your family is not BPL'], hi: ['आपका परिवार BPL (ग़रीबी रेखा से नीचे) है', 'आपका परिवार BPL नहीं है'] },
  hasLpg: { en: ['Your household already has an LPG connection', 'Your household has no LPG connection yet'], hi: ['आपके घर में पहले से LPG कनेक्शन है', 'आपके घर में अभी LPG कनेक्शन नहीं है'] },
  pmayg: { en: ['Your family got a house under PM Awas Yojana (Gramin)', 'Your family has not got a PM Awas Yojana (Gramin) house'], hi: ['आपके परिवार को प्रधानमंत्री आवास योजना (ग्रामीण) में घर मिला है', 'आपके परिवार को प्रधानमंत्री आवास योजना (ग्रामीण) में घर नहीं मिला'] },
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const or = (xs: string[], lang: Lang) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${lang === 'hi' ? 'या' : 'or'} ${xs[xs.length - 1]}`);

export function rupees(n: number, lang: Lang) {
  if (n >= 100_000) return `₹${+(n / 100_000).toFixed(2)} ${lang === 'hi' ? 'लाख' : 'lakh'}`;
  return `₹${n.toLocaleString('en-IN')}`;
}

function label(field: EligibilityField, value: string, lang: Lang) {
  if (field === 'state') return stateByCode(value)?.name[lang] ?? value;
  // Option labels like "Yes, Antyodaya (AAY)" answer a question; in a sentence the "Yes," is noise.
  return (questionFor(field)?.options.find((o) => o.value === value)?.label[lang] ?? value).replace(/^(Yes|हाँ), /, '');
}

/** A rule as a sentence that is true when the rule holds; `negate` for excludes ("You are not…"). */
export function describeRule(rule: Rule, lang: Lang, negate = false): string {
  const hi = lang === 'hi';
  if (typeof rule.value === 'number') {
    const n = rule.value; const up = (rule.op === 'gte') !== negate;
    if (rule.field === 'age') return hi ? `आपकी उम्र ${n} साल या ${up ? 'उससे ज़्यादा' : 'उससे कम'} है` : `You are ${n} ${up ? 'or older' : 'or younger'}`;
    const amt = rupees(n, lang);
    return hi ? `परिवार की सालाना आमदनी ${amt} ${up ? 'या ज़्यादा' : 'तक'} है` : `Family income is ${up ? 'at least' : 'up to'} ${amt} a year`;
  }
  const yn = YES_NO[rule.field];
  if (yn && rule.op === 'eq' && (rule.value === 'yes' || rule.value === 'no')) return yn[lang][(rule.value === 'yes') !== negate ? 0 : 1];
  const values = (Array.isArray(rule.value) ? rule.value : [rule.value]).map((v) => label(rule.field, v, lang));
  if (rule.field === 'area') return hi ? `आप ${or(values, lang)} में ${negate ? 'नहीं ' : ''}रहते हैं` : `You ${negate ? 'do not ' : ''}live in a ${or(values, lang).toLowerCase()}`;
  const short = questionFor(rule.field)?.short[lang] ?? rule.field;
  if (hi) return `${short}: ${or(values, lang)}${negate ? ' नहीं' : ''}`;
  return `${cap(short)} is ${negate ? 'not ' : ''}${or(values, lang)}`;
}

function yourAnswer(field: EligibilityField, answers: Answers, lang: Lang): string | undefined {
  const v = answers[field];
  if (v == null) return undefined;
  if (typeof v === 'number') return field === 'income' ? rupees(v, lang) : String(v);
  return label(field, v, lang);
}

const tri = (t: boolean | 'unknown', invert = false): CheckState => (t === 'unknown' ? 'unknown' : t !== invert ? 'met' : 'unmet');

const TEXT = {
  likely: { en: 'From your answers, you are likely eligible. Only the official office can confirm it.', hi: 'आपके जवाबों के हिसाब से आप शायद पात्र हैं। पक्का सिर्फ़ सरकारी दफ़्तर बता सकता है।' },
  possibly: { en: 'You may be eligible. It depends on:', hi: 'आप पात्र हो सकते हैं। यह इन बातों पर निर्भर है:' },
  unlikely: { en: 'From your answers, this is probably not for you, because:', hi: 'आपके जवाबों के हिसाब से यह शायद आपके लिए नहीं है, क्योंकि:' },
  official: { en: 'the official list or check', hi: 'सरकारी सूची या जाँच' },
  unknownHint: { en: "You didn't answer this. If it is true for you, this condition is met; if not, this scheme is not for you.", hi: 'आपने इसका जवाब नहीं दिया। अगर यह आप पर लागू है तो यह शर्त पूरी है; नहीं तो यह योजना आपके लिए नहीं है।' },
};
export const UNKNOWN_HINT = TEXT.unknownHint;

export function explainScheme(result: SchemeResult, answers: Answers, lang: Lang): Explanation {
  const s = result.scheme;
  const checks: Check[] = [
    ...s.requires.map((r) => ({ text: describeRule(r, lang), state: tri(ruleResult(r, answers)), yourAnswer: yourAnswer(r.field, answers, lang) })),
    ...s.excludes.map((r) => ({ text: describeRule(r, lang, true), state: tri(skippedIsFalse(r, answers), true), yourAnswer: yourAnswer(r.field, answers, lang) })),
  ];
  const anyOf = s.anyOf.map((r) => ({ text: describeRule(r, lang), state: tri(skippedIsFalse(r, answers)), yourAnswer: yourAnswer(r.field, answers, lang) }));
  const extraNeed = result.extraNeed?.[lang];

  let outcomeLine: string;
  if (result.outcome === 'likely') outcomeLine = TEXT.likely[lang];
  else if (result.outcome === 'unlikely') outcomeLine = `${TEXT.unlikely[lang]} ${checks.filter((c) => c.state === 'unmet').map((c) => c.text).join('; ') || anyOf.map((c) => c.text).join('; ')}.`;
  else {
    const open = checks.filter((c) => c.state === 'unknown').map((c) => c.text);
    // "at least one of" stays one item; once any alternative is met the rest no longer matter.
    if (!anyOf.some((c) => c.state === 'met')) {
      const alt = anyOf.filter((c) => c.state === 'unknown').map((c) => c.text);
      if (alt.length) open.push(or(alt, lang));
    }
    if (extraNeed) open.push(extraNeed);
    if (!open.length) open.push(TEXT.official[lang]);
    outcomeLine = `${TEXT.possibly[lang]} ${open.join('; ')}.`;
  }
  const src = sourceById(s.docsVerification.sourceId);
  return {
    outcomeLine, gives: s.benefit[lang], checks, anyOf, extraNeed, note: s.note?.[lang],
    documents: s.documents.map((d) => d[lang]), docsUnverified: s.docsVerification.status !== 'verified',
    howToApply: s.howToApply[lang], docsSource: src && { title: src.title, url: src.url },
  };
}

/** One flowing script for text-to-speech: outcome, benefit, conditions, documents, where to apply. */
export function explanationSpeech(name: string, e: Explanation, lang: Lang): string {
  const hi = lang === 'hi';
  const end = (x: string) => (/[.।?!]$/.test(x) ? x : `${x}.`);
  const parts = [`${name}.`, e.outcomeLine, end(e.gives)];
  const conds = e.checks.map((c) => c.text);
  if (e.anyOf.length) conds.push((hi ? 'और इनमें से कम से कम एक: ' : 'and at least one of: ') + or(e.anyOf.map((c) => c.text), lang));
  if (conds.length) parts.push(`${hi ? 'यह आपको मिल सकता है अगर' : 'You can get this if'}: ${conds.join('; ')}.`);
  if (e.note) parts.push(end(e.note));
  parts.push(`${hi ? 'ये दस्तावेज़ तैयार रखें' : 'Documents to keep ready'}: ${e.documents.join(', ')}.`);
  if (e.docsUnverified) parts.push(hi ? 'यह सूची सरकारी पुष्टि माँगती है।' : 'This list needs official confirmation.');
  parts.push(`${hi ? 'आवेदन कैसे करें' : 'How to apply'}: ${end(e.howToApply)}`);
  return parts.join(' ');
}

/** Shareable results (spec 016 AC-13): names only, grouped; never says "eligible". */
export function resultsShareText(results: SchemeResult[], lang: Lang): string {
  const L = lang === 'hi'
    ? { title: '*योजनाएँ जो शायद मिल सकती हैं*', likely: 'संभावना अच्छी', possibly: 'शायद, कुछ बातें पक्की करनी हैं', note: 'यह गारंटी नहीं है। आवेदन से पहले आधिकारिक साइट पर शर्तें ज़रूर देखें।', by: '— हक़साथी से बना' }
    : { title: '*Schemes you may get*', likely: 'Likely', possibly: 'Possibly, a few things to confirm', note: 'This is not a guarantee. Check the conditions on the official site before applying.', by: '— Made with HaqSaathi' };
  const names = (o: SchemeResult['outcome']) => results.filter((r) => r.outcome === o).map((r) => r.scheme.name[lang]);
  const likely = names('likely'); const possibly = names('possibly');
  return [L.title, ...(likely.length ? [`✓ ${L.likely}: ${likely.join(', ')}`] : []), ...(possibly.length ? [`? ${L.possibly}: ${possibly.join(', ')}`] : []), L.note, L.by].join('\n');
}
