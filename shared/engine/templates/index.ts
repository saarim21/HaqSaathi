// Words the citizen hears. Government facts come ONLY from KB facts (factById), never typed here.
import { NEW_RATION_CARD, districtById, documentById, factById } from '../../kb';
import { AGE_UNKNOWN, type Action, type Language, type Member, type Relation, type SessionState, type SideTopic } from '../state';
import { calcEntitlement } from '../entitlement';
import { documentSummary, requiredDocIds } from '../rules';
import { hi } from './hi';
import { en } from './en';

export type Option = { label: string; value: string };
export type Strings = typeof hi;

export const strings = (lang: Language): Strings => (lang === 'hi' ? hi : en);

export function relationLabel(r: Relation, lang: Language): string {
  return strings(lang).relations[r];
}

/** "Wife", "Child 2", or the member's name once known. */
export function memberLabel(m: Member, state: SessionState, lang: Language, preferName = true): string {
  if (preferName && m.name) return m.name;
  const S = strings(lang);
  if (m.relation === 'self') return S.you;
  const same = state.members.filter((x) => x.relation === m.relation);
  const base = relationLabel(m.relation, lang);
  return same.length > 1 ? `${base} ${same.indexOf(m) + 1}` : base;
}

export function districtName(id: string | null, lang: Language) {
  const d = id ? districtById(id) : undefined;
  return d ? (lang === 'hi' ? d.hi : d.en) : '';
}

/** Easy mode: end the question with how to answer it (spec 016 AC-6). */
export function questionText(q: string, state: SessionState): { text: string; options: Option[]; facts: string[] } {
  const r = baseQuestionText(q, state);
  if (!state.easy) return r;
  const S = strings(state.language);
  const yesNo = r.options.length >= 2 && r.options[0].value === 'haan' && r.options[1].value === 'nahi';
  const count = q === 'household_size' || q.startsWith('group_count:') || q.startsWith('member_age:');
  const hint = yesNo ? S.easy.yesNo : count ? S.easy.number : q === 'area_type' ? S.easy.area : q.startsWith('member_name:') ? S.easy.name : '';
  return hint ? { ...r, text: `${r.text} ${hint}` } : r;
}

function baseQuestionText(q: string, state: SessionState): { text: string; options: Option[]; facts: string[] } {
  const lang = state.language;
  const S = strings(lang);
  const yn = [{ label: S.yes, value: 'haan' }, { label: S.no, value: 'nahi' }];
  const ynu = [...yn, { label: S.notSure, value: 'pata nahi' }];
  const member = (id: string) => state.members.find((m) => m.id === id)!;

  if (q === 'intent') return { text: S.q.intent, options: [{ label: S.optNewCard, value: 'naya ration card banwana hai' }, { label: S.optAddMember, value: 'naam judwana hai' }], facts: [] };
  if (q === 'add_member_switch') return { text: S.q.addMemberSwitch, options: yn, facts: ['add_member_route', 'add_member_other_card'] };
  if (q === 'district') return { text: S.q.district, options: [], facts: [] };
  if (q === 'area_type') return { text: S.q.areaType, options: [{ label: S.rural, value: 'gaon' }, { label: S.urban, value: 'shahar' }], facts: ['rural_urban'] };
  if (q === 'household_size') return { text: S.q.householdSize, options: ['1', '2', '3', '4', '5', '6'].map((n) => ({ label: n, value: n })), facts: [] };
  if (q === 'members_list') return { text: S.q.membersList, options: [], facts: [] };
  if (q === 'members_more') return { text: S.q.membersMore, options: [{ label: S.noOneElse, value: 'nahi' }], facts: [] };
  if (q === 'members_mismatch') {
    const size = state.householdSize ?? 0;
    if (state.members.length > size) {
      // Too many on the list: name them and offer one remove button each (by stable id).
      const list = state.members.map((m) => memberLabel(m, state, lang)).join(', ');
      return {
        text: S.q.tooMany(size, state.members.length, list),
        options: [
          ...state.members.filter((m) => m.relation !== 'self').map((m) => ({ label: `${S.removeVerb}: ${memberLabel(m, state, lang)}`, value: `${m.id} ko hata do` })),
          { label: S.keepAll(state.members.length), value: String(state.members.length) },
        ],
        facts: [],
      };
    }
    return { text: S.q.membersMismatch(size, state.members.length), options: [{ label: String(state.members.length), value: String(state.members.length) }], facts: [] };
  }
  if (q.startsWith('group_count:')) {
    const r = q.split(':')[1] as Relation;
    return { text: S.q.groupCount(relationLabel(r, lang)), options: ['1', '2', '3', '4'].map((n) => ({ label: n, value: n })), facts: [] };
  }
  if (q.startsWith('member_name:')) {
    const m = member(q.split(':')[1]);
    return { text: m.relation === 'self' ? S.q.selfName : S.q.memberName(memberLabel(m, state, lang)), options: [{ label: S.skip, value: 'pata nahi' }], facts: m.relation === 'self' ? ['member_fields'] : [] };
  }
  if (q.startsWith('member_age:')) {
    const m = member(q.split(':')[1]);
    return { text: m.relation === 'self' ? S.q.selfAge : S.q.memberAge(memberLabel(m, state, lang)), options: [{ label: S.notSure, value: 'pata nahi' }], facts: [] };
  }
  if (q === 'other_card') return { text: S.q.otherCard, options: ynu, facts: [] };
  if (q === 'other_card_who') return { text: S.q.otherCardWho, options: [{ label: S.notSure, value: 'pata nahi' }], facts: [] };
  if (q === 'category') return { text: S.q.category, options: [{ label: S.cat.general, value: 'general' }, { label: S.cat.bc_ebc, value: 'obc' }, { label: S.cat.sc, value: 'sc' }, { label: S.cat.st, value: 'st' }], facts: [] };
  if (q.startsWith('doc:')) {
    const d = documentById(q.slice(4))!;
    return { text: S.q.doc(d.label[lang], d.hint[lang]), options: [...ynu, { label: S.allAvailable, value: 'sab hai' }], facts: [] };
  }
  if (q === 'review') return { text: S.q.review(reviewSummary(state)), options: [{ label: S.yesCorrect, value: 'haan sahi hai' }, { label: S.somethingWrong, value: 'galat hai' }], facts: ['head_of_household'] };
  return { text: S.complete, options: [], facts: [] };
}

export function reviewSummary(state: SessionState): string {
  const lang = state.language;
  const S = strings(lang);
  const people = state.members.map((m) => {
    const age = m.age === null || m.age === AGE_UNKNOWN ? '' : ` (${m.age})`;
    return m.relation === 'self' ? `${m.name || S.you}${age}` : `${relationLabel(m.relation, lang)}: ${m.name || '—'}${age}`;
  }).join(', ');
  const docs = documentSummary(state);
  return S.summaryLine({
    district: districtName(state.location.district, lang),
    area: state.location.areaType === 'rural' ? S.rural : S.urban,
    count: state.members.length,
    people,
    ready: docs.available.length,
    total: docs.required.length,
  });
}

/** Spec 004 AC-6..9: a "no" / "don't know" for a document gets guidance, not just the next question. */
export function docGuide(actions: Action[], state: SessionState, prevQ: string | null): { text: string; facts: string[] } | null {
  if (!prevQ?.startsWith('doc:') || state.workflow !== 'new_ration_card') return null;
  const S = strings(state.language);
  const lacking = actions.flatMap((a) => (a.type === 'set_document_status' && a.status !== 'available' ? [a] : []));
  if (!lacking.length) return null;
  const ids = new Set(lacking.map((a) => a.docId));
  if (ids.size > 1) return { text: S.docGuide.many(ids.size), facts: ['docs_required'] };
  const { docId, status } = lacking[0];
  const d = documentById(docId)!;
  const label = d.label[state.language];
  const getIt = status === 'missing' && d.getIt ? factById(d.getIt) : null;
  const end = state.language === 'hi' ? '।' : '.';
  const text = [status === 'missing' ? S.docGuide.missing(label) : S.docGuide.unsure(label),
    getIt ? getIt.text[state.language].replace(/[.।]?$/, end) : '', S.docGuide.onList].filter(Boolean).join(' ');
  return { text, facts: ['docs_required', ...(getIt ? [getIt.id] : [])] };
}

/** Short acknowledgement for applied actions, so the user hears what was understood. */
/** "What if I don't have X?" (AC-32): required or not, and how to get it, from the KB. Records nothing. */
export function docHelp(docId: string, state: SessionState): { text: string; facts: string[] } {
  const S = strings(state.language);
  const d = documentById(docId)!;
  const label = d.label[state.language];
  const getIt = d.getIt ? factById(d.getIt) : null;
  const end = state.language === 'hi' ? '।' : '.';
  const first = d.requiredWhen === 'always' ? S.docGuide.missing(label) : `${label}: ${d.hint[state.language]}${end}`;
  return { text: [first, getIt ? getIt.text[state.language].replace(/[.।]?$/, end) : ''].filter(Boolean).join(' '), facts: ['docs_required', ...(getIt ? [getIt.id] : [])] };
}

export function ackText(actions: Action[], state: SessionState, prevQ: string | null = null, selfCorrected = false): string {
  const lang = state.language;
  const S = strings(lang);
  const parts: string[] = [];
  for (const a of actions) {
    if (a.type === 'set_location' && a.district) parts.push(S.ack.district(districtName(a.district, lang)));
    if (a.type === 'set_location' && a.areaType) parts.push(a.areaType === 'rural' ? S.ack.rural : S.ack.urban);
    if (a.type === 'set_household_size') parts.push(S.ack.size(a.count));
    if (a.type === 'remove_member') parts.push(S.ack.removed);
    if (a.type === 'reopen_question' || (a.type === 'update_member' && (a.patch.name === null || a.patch.age === null))) parts.push(S.ack.reopened);
    if (a.type === 'set_category') parts.push(S.ack.category(S.cat[a.value]));
    // A name given while another question was asked is a correction: say what changed, or it looks ignored.
    if (a.type === 'update_member' && a.patch.name && (selfCorrected || prevQ !== `member_name:${a.id}`)) {
      const m = state.members.find((x) => x.id === a.id);
      if (m) parts.push((prevQ === `member_name:${a.id}` ? S.ack.nameKept : S.ack.name)(memberLabel(m, state, lang, false), a.patch.name));
    }
    if (a.type === 'update_member' && typeof a.patch.age === 'number' && a.patch.age !== AGE_UNKNOWN && a.patch.name === undefined) {
      const m = state.members.find((x) => x.id === a.id);
      if (m) parts.push(S.ack.age(memberLabel(m, state, lang), a.patch.age));
    }
  }
  const added = actions.filter((a) => a.type === 'add_member');
  if (added.length) parts.push(S.ack.added(added.map((a) => relationLabel((a as { relation: Relation }).relation, lang)).join(', ')));
  const docs = new Set(actions.flatMap((a) => (a.type === 'set_document_status' ? [a.docId] : []))).size;
  if (docs > 1) parts.push(S.ack.docs(docs));
  // AC-29: a document changed while another one is asked ("sorry, I do have the passbook") is named.
  const single = docs === 1 ? actions.find((a): a is Extract<Action, { type: 'set_document_status' }> => a.type === 'set_document_status') : undefined;
  if (single && prevQ !== `doc:${single.docId}` && (single.status === 'available' || !prevQ?.startsWith('doc:'))) {
    parts.push(S.ack.doc(documentById(single.docId)!.label[lang], single.status));
  }
  if (actions.some((a) => a.type === 'confirm_review')) return '';
  return parts.length ? parts.join(lang === 'hi' ? '। ' : '. ') + (lang === 'hi' ? '।' : '.') : '';
}

/** "What happens next" (spec 016 AC-8): portal and offline route, this household's missing documents, time, helpline. Every fact is from the KB. */
export function nextSteps(state: SessionState): { text: string; facts: string[] } {
  const lang = state.language;
  const S = strings(lang);
  const f = (id: string) => factById(id).text[lang];
  const req = requiredDocIds(state);
  // Only what the user said they lack (or isn't sure of); documents not asked about yet aren't "missing".
  const missing = req.filter((id) => state.documents[id] === 'missing' || state.documents[id] === 'unconfirmed').map((id) => documentById(id)!.label[lang]);
  const allAnswered = req.length > 0 && req.every((id) => state.documents[id]);
  const docs = state.workflow !== 'new_ration_card' ? '' : missing.length ? S.next.missing(missing.join(', ')) : allAnswered ? S.next.allReady : '';
  const end = (t: string) => (/[.।!?]$/.test(t.trim()) ? t : `${t}${lang === 'hi' ? '।' : '.'}`);
  const text = [S.next.intro, `${S.portalIntro} ${NEW_RATION_CARD.portalUrl.replace(/^https:\/\//, '')}. ${f('login_sso')} ${f('offline_rtps')}`, docs, end(f('processing_time')), end(f('helpline'))].filter(Boolean).join(' ');
  return { text, facts: ['login_sso', 'offline_rtps', 'processing_time', 'helpline'] };
}

/** Side-question answers; every factual sentence is a KB fact. */
export function sideAnswer(topic: SideTopic, state: SessionState): { text: string; facts: string[] } {
  const lang = state.language;
  const S = strings(lang);
  const f = (id: string) => factById(id).text[lang];
  switch (topic) {
    case 'time': return { text: f('processing_time'), facts: ['processing_time'] };
    case 'where': return { text: `${S.portalIntro} rconline.bihar.gov.in. ${f('offline_rtps')}`, facts: ['login_sso', 'offline_rtps'] };
    case 'helpline': return { text: f('helpline'), facts: ['helpline'] };
    case 'phh': return { text: f('phh_criteria'), facts: ['phh_criteria'] };
    case 'annexure': return { text: f('annexure'), facts: ['annexure'] };
    case 'head': return { text: f('head_of_household'), facts: ['head_of_household'] };
    case 'privacy': return { text: S.privacy, facts: ['registration_fields'] };
    case 'antyodaya':
    case 'entitlement': {
      const n = Math.max(state.members.length, state.householdSize ?? 0);
      const phh = calcEntitlement('PHH', n);
      return { text: `${f('entitlement')} ${n ? S.entitlementForYou(n, phh.kgPerMonth) : ''} ${S.illustrative}`.trim(), facts: ['entitlement'] };
    }
    case 'documents': {
      const list = ['family_photo', 'applicant_signature', 'bank_passbook', 'residence_proof', 'aadhaar_all', 'income_certificate', 'caste_certificate']
        .map((id) => documentById(id)!.label[lang]).join(', ');
      return { text: S.docsList(list), facts: [] };
    }
    case 'help': return { text: S.help, facts: [] };
    case 'next_steps': return nextSteps(state);
    case 'recall': {
      const list = state.members.map((m) => S.recallItem(memberLabel(m, state, lang, false), m.name || S.notYet, m.age === null || m.age === AGE_UNKNOWN ? null : m.age));
      return { text: list.length ? S.recall(list.join(lang === 'hi' ? '; ' : '; ')) : S.recallNone, facts: [] };
    }
    case 'about': return { text: S.app.about, facts: [] };
    case 'submit': return { text: S.app.submit, facts: [] };
    case 'data': return { text: `${S.app.data} ${S.privacy}`, facts: [] };
    case 'progress': {
      const order = ['intent', 'jurisdiction', 'household', 'circumstances', 'documents', 'review'] as const;
      const i = Math.max(order.indexOf(state.stage as (typeof order)[number]), 0);
      return { text: S.app.progress(S.app.stages[order[i]], order.slice(i + 1).map((st) => S.app.stages[st])), facts: [] };
    }
    case 'edit': return { text: S.app.edit, facts: [] };
    case 'result': return { text: S.app.result, facts: [] };
    case 'app_cost': return { text: S.app.cost, facts: [] };
    case 'continue_later': return { text: S.app.later, facts: [] };
    case 'voice_help': return { text: S.app.voice, facts: [] };
    case 'language': return { text: S.app.language, facts: [] };
    case 'doc_help': return { text: '', facts: [] }; // answered by docHelp() with the document
    case 'offtopic': return { text: S.offTopic, facts: [] };
    case 'abuse': return { text: S.abuse, facts: [] };
    case 'repeat': return { text: '', facts: [] };
  }
}
