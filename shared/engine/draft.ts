// Unofficial preparation draft. Never shows a submission, reference number or approval.
import { DOCUMENTS, NEW_RATION_CARD, factById, sourceById, type Fact } from '../kb';
import { AGE_UNKNOWN, type SessionState } from './state';
import { calcEntitlement } from './entitlement';
import { documentSummary, headOfHousehold } from './rules';
import { districtName, memberLabel, relationLabel, strings } from './templates';

export type DraftFact = { id: string; text: string; status: Fact['verification']['status']; sourceTitle?: string; sourceUrl?: string };

export type CompanionStep = {
  id: string;
  step: string;
  asks: string;
  status: Fact['verification']['status'];
  sourceTitle?: string;
  sourceUrl?: string;
  /** Answers from this session to use on that screen (copyable). */
  yours: Array<{ label: string; value: string; copy: boolean }>;
  /** Typed only on the government site. */
  portalOnly: string[];
};

export type Draft = {
  title: string;
  portalUrl: string;
  companion: CompanionStep[];
  disclaimer: string;
  generatedAt: number;
  location: { district: string; areaType: string };
  members: Array<{ id: string; label: string; relation: string; name: string; age: string; onAnotherCard: boolean; isHead: boolean }>;
  category: string;
  documents: Array<{ id: string; label: string; status: string; ready: boolean; partOfMergedPdf: boolean }>;
  mergedPdfNote: string;
  entitlement: { phhKg: number; aayKg: number; note: string };
  steps: string[];
  dependencies: string[];
  facts: DraftFact[];
  needsConfirmation: DraftFact[];
};

const fact = (id: string, lang: 'hi' | 'en'): DraftFact => {
  const f = factById(id);
  const src = f.verification.sourceId ? sourceById(f.verification.sourceId) : undefined;
  return { id, text: f.text[lang], status: f.verification.status, sourceTitle: src?.title, sourceUrl: src?.url };
};

const T = {
  hi: {
    title: 'राशन कार्ड आवेदन: तैयारी ड्राफ़्ट',
    disclaimer: 'अनौपचारिक तैयारी ड्राफ़्ट — कुछ भी जमा नहीं किया गया है। आवेदन आपको खुद rconline.bihar.gov.in या RTPS काउंटर पर करना होगा।',
    notGiven: '(नहीं बताया)', unknownAge: '(पता नहीं)',
    status: { available: 'तैयार', missing: 'नहीं है', unconfirmed: 'पक्का नहीं', needs_official_verification: 'अधिकारी से पूछें', not_asked: 'पूछा नहीं गया' } as Record<string, string>,
    merged: 'बैंक पासबुक, निवास प्रमाण और सभी सदस्यों का आधार: इन तीनों को स्व-सत्यापित करके एक ही PDF में जोड़कर अपलोड करना है।',
    entNote: 'सिर्फ़ अनुमान, अगर परिवार उस श्रेणी में मंज़ूर हो। श्रेणी अधिकारी तय करते हैं।',
    otherCard: (who: string) => `${who}: नाम किसी दूसरे राशन कार्ड पर हो सकता है। पहले वहाँ से हटवाना पड़ सकता है (अधिकारी से पुष्टि करें)।`,
    addMember: 'आप मौजूदा कार्ड में नाम जुड़वाना चाहते थे; इसकी पूरी तैयारी इस ऐप में नहीं है।',
    yourName: 'आपका नाम', district: 'ज़िला', area: 'क्षेत्र', head: 'मुखिया (NFSA)',
  },
  en: {
    title: 'Ration card application: preparation draft',
    disclaimer: 'Unofficial preparation draft — nothing has been submitted. You must apply yourself at rconline.bihar.gov.in or an RTPS counter.',
    notGiven: '(not given)', unknownAge: '(not known)',
    status: { available: 'Ready', missing: 'Missing', unconfirmed: 'Not sure', needs_official_verification: 'Ask the officer', not_asked: 'Not asked' } as Record<string, string>,
    merged: 'Bank passbook, residential proof and every member\'s Aadhaar must be self-attested and merged into ONE PDF for upload.',
    entNote: 'Illustrative only, if the household is approved in that category. The officer decides the category.',
    otherCard: (who: string) => `${who}: name may be on another ration card. It may need to be removed there first (confirm with the officer).`,
    addMember: 'You wanted to add a name to an existing card; full preparation for that is not in this app.',
    yourName: 'Your name', district: 'District', area: 'Area', head: 'Head of household (NFSA)',
  },
};

export function buildDraft(state: SessionState, now: number): Draft {
  const lang = state.language;
  const t = T[lang];
  const S = strings(lang);
  const head = headOfHousehold(state);
  const docs = documentSummary(state);
  const n = state.members.length;
  const factIds = ['registration_fields', 'login_sso', 'member_fields', 'offline_rtps', 'annexure', 'head_of_household', 'phh_criteria', 'processing_time', 'helpline', 'entitlement'];
  const facts = factIds.map((id) => fact(id, lang));
  const members = state.members.map((m) => ({
    m,
    name: m.name || t.notGiven,
    age: m.age === null || m.age === AGE_UNKNOWN ? t.unknownAge : String(m.age),
  }));
  const self = members.find((x) => x.m.relation === 'self');
  const areaText = state.location.areaType === 'rural' ? S.rural : state.location.areaType === 'urban' ? S.urban : t.notGiven;
  const districtText = districtName(state.location.district, lang) || t.notGiven;
  const yoursFor = (id: string): CompanionStep['yours'] => {
    switch (id) {
      case 'registration': return [
        { label: t.yourName, value: self?.name ?? t.notGiven, copy: !!self?.m.name },
        { label: t.district, value: districtText, copy: false },
      ];
      case 'applicant': return [
        { label: t.area, value: areaText, copy: false },
        ...(head ? [{ label: t.head, value: memberLabel(head, state, lang), copy: !!head.name }] : []),
      ];
      case 'members': return members.map((x) => ({ label: `${relationLabel(x.m.relation, lang)} · ${x.age}`, value: x.name, copy: !!x.m.name }));
      case 'upload': return DOCUMENTS.filter((d) => docs.required.includes(d.id)).map((d) => ({ label: d.label[lang], value: t.status[state.documents[d.id] ?? 'not_asked'], copy: false }));
      default: return [];
    }
  };
  const companion: CompanionStep[] = NEW_RATION_CARD.portalGuide.map((g, i) => {
    const src = g.verification.sourceId ? sourceById(g.verification.sourceId) : undefined;
    return {
      id: g.id, step: NEW_RATION_CARD.steps[i][lang], asks: g.asks[lang], status: g.verification.status,
      sourceTitle: src?.title, sourceUrl: src?.url, yours: yoursFor(g.id), portalOnly: g.portalOnly.map((p) => p[lang]),
    };
  });
  return {
    title: t.title,
    portalUrl: NEW_RATION_CARD.portalUrl,
    companion,
    disclaimer: t.disclaimer,
    generatedAt: now,
    location: {
      district: districtName(state.location.district, lang) || t.notGiven,
      areaType: state.location.areaType === 'rural' ? S.rural : state.location.areaType === 'urban' ? S.urban : t.notGiven,
    },
    members: state.members.map((m) => ({
      id: m.id,
      label: memberLabel(m, state, lang, false),
      relation: relationLabel(m.relation, lang),
      name: m.name || t.notGiven,
      age: m.age === null || m.age === AGE_UNKNOWN ? t.unknownAge : String(m.age),
      onAnotherCard: m.onAnotherCard === 'yes',
      isHead: head?.id === m.id,
    })),
    category: state.declared.category ? S.cat[state.declared.category] : t.notGiven,
    documents: DOCUMENTS.filter((d) => docs.required.includes(d.id)).map((d) => ({
      id: d.id, label: d.label[lang], status: t.status[state.documents[d.id] ?? 'not_asked'], ready: state.documents[d.id] === 'available', partOfMergedPdf: d.partOfMergedPdf,
    })),
    mergedPdfNote: t.merged,
    entitlement: { phhKg: calcEntitlement('PHH', n).kgPerMonth, aayKg: calcEntitlement('AAY', n).kgPerMonth, note: t.entNote },
    steps: NEW_RATION_CARD.steps.map((s) => s[lang]),
    dependencies: [
      ...state.members.filter((m) => m.onAnotherCard === 'yes').map((m) => t.otherCard(memberLabel(m, state, lang))),
      ...(state.unresolved.some((d) => d.kind === 'add_member_flow') ? [t.addMember] : []),
    ],
    facts: facts.filter((f) => f.status === 'verified'),
    needsConfirmation: facts.filter((f) => f.status !== 'verified'),
  };
}

export function draftToText(d: Draft, lang: 'hi' | 'en'): string {
  const L = lang === 'hi'
    ? { loc: 'स्थान', mem: 'सदस्य', head: 'मुखिया', cat: 'वर्ग', docs: 'दस्तावेज़', ent: 'अनुमानित अनाज (प्रति माह)', steps: 'पोर्टल पर चरण', deps: 'ध्यान दें', facts: 'जानकारी', conf: 'अधिकारी से पुष्टि ज़रूरी', other: 'दूसरे कार्ड पर?' }
    : { loc: 'Location', mem: 'Members', head: 'head', cat: 'Category', docs: 'Documents', ent: 'Illustrative grain (per month)', steps: 'Portal steps', deps: 'Watch out', facts: 'Facts', conf: 'Needs official confirmation', other: 'on another card?' };
  const lines = [
    d.title, d.disclaimer, '',
    `${L.loc}: ${d.location.district}, ${d.location.areaType}`,
    `${L.cat}: ${d.category}`, '',
    `${L.mem}:`,
    ...d.members.map((m) => `- ${m.relation}: ${m.name}, ${m.age}${m.isHead ? ` [${L.head}]` : ''}${m.onAnotherCard ? ` [${L.other}]` : ''}`), '',
    `${L.docs}:`, ...d.documents.map((x) => `- ${x.label}: ${x.status}`), d.mergedPdfNote, '',
    `${L.ent}: PHH ${d.entitlement.phhKg} kg · AAY ${d.entitlement.aayKg} kg. ${d.entitlement.note}`, '',
    `${L.steps} (${d.portalUrl}):`, ...d.companion.map((c, i) => `${i + 1}. ${c.step}: ${c.asks}${c.yours.length ? ` → ${c.yours.map((y) => `${y.label}: ${y.value}`).join('; ')}` : ''}`),
    ...(d.dependencies.length ? ['', `${L.deps}:`, ...d.dependencies.map((x) => `- ${x}`)] : []),
    '', `${L.facts}:`, ...d.facts.map((f) => `- ${f.text}${f.sourceUrl ? ` (${f.sourceUrl})` : ''}`),
    '', `${L.conf}:`, ...d.needsConfirmation.map((f) => `- ${f.text}${f.sourceUrl ? ` (${f.sourceUrl})` : ''}`),
  ];
  return lines.join('\n');
}

/**
 * Short, shareable summary (spec 016 AC-11): about 10 lines to show at the CSC / RTPS counter or send to family.
 * Built only from the draft, which never holds Aadhaar, OTP, mobile or bank numbers.
 */
export function draftToShortText(d: Draft, lang: 'hi' | 'en'): string {
  const L = lang === 'hi'
    ? { place: 'स्थान', fam: 'परिवार', cat: 'वर्ग', ready: 'तैयार', todo: 'अभी तैयार करने हैं', next: 'आगे', apply: 'ऑनलाइन या RTPS काउंटर पर खुद आवेदन करें', by: 'हक़साथी से बना' }
    : { place: 'Place', fam: 'Family', cat: 'Category', ready: 'Ready', todo: 'Still to arrange', next: 'Next', apply: 'apply yourself online or at an RTPS counter', by: 'Made with HaqSaathi' };
  const ready = d.documents.filter((x) => x.ready).map((x) => x.label);
  const todo = d.documents.filter((x) => !x.ready).map((x) => x.label);
  const helpline = [...d.facts, ...d.needsConfirmation].find((f) => f.id === 'helpline');
  return [
    `*${d.title}*`,
    d.disclaimer,
    `${L.place}: ${d.location.district}, ${d.location.areaType}`,
    `${L.fam}: ${d.members.map((m) => `${m.relation} ${m.name} (${m.age})`).join(', ')}`,
    `${L.cat}: ${d.category}`,
    ...(ready.length ? [`✓ ${L.ready}: ${ready.join(', ')}`] : []),
    ...(todo.length ? [`✗ ${L.todo}: ${todo.join(', ')}`] : []),
    `${L.next}: ${d.portalUrl.replace(/^https:\/\//, '')} · ${L.apply}`,
    ...(helpline ? [helpline.text] : []),
    `— ${L.by}`,
  ].join('\n');
}
