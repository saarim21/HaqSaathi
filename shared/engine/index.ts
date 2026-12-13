// Engine entry point: one pure function per turn. Same loop for live, no-key and demo modes.
import { documentById, factById } from '../kb';
import { Action, SideTopic, type SessionState, type Stage } from './state';
import { LLM_ACTION_TYPES } from './llm';
import { applyAction } from './reducer';
import { extractRules, type Extraction } from './extract';
import { cleanUtterance } from './utterance';
import { normaliseText } from './normalise';
import * as L from './lexicon';
import { nextQuestion, stageFor } from './planner';
import { detectIntent, detectScheme } from '../assistant/intents';
import { ackText, docGuide, docHelp, questionText, relationLabel, sideAnswer, strings, type Option } from './templates';

export * from './state';
export { buildDraft, draftToShortText, draftToText, type Draft } from './draft';
export { calcEntitlement } from './entitlement';
export { requiredDocIds, headOfHousehold, documentSummary, missingMemberFields } from './rules';
export { memberLabel, relationLabel, districtName, strings, type Option } from './templates';
export { normaliseText } from './normalise';
/** UI toggle for Easy mode; goes through the reducer like every state change. */
export const setEasy = (state: SessionState, on: boolean): SessionState => applyAction(state, { type: 'set_easy', on }).state;
export { cleanUtterance, MAX_UTTERANCE, type Cleaned } from './utterance';
export { llmRequest, LLM_ACTION_TYPES, type LlmRequest } from './llm';

export type InputSource = 'voice' | 'typed' | 'button' | 'demo';
export type TurnInput = { text: string; source: InputSource };
export type TurnContext = {
  now: number;
  /** Live mode: LLM proposals, validated here like everything else. */ proposals?: unknown[];
  /** Live mode: LLM's side-question classification (validated). */ side?: unknown;
  /** Live mode: with side 'doc_help', which document (validated against the KB). */ sideDoc?: unknown;
};

export type EngineResponse = {
  text: string;
  /** Spec 017: a factual question the chat hands to Saathi (the UI opens Saathi with it). */
  askSaathi?: string;
  questionId: string | null;
  options: Option[];
  /** KB fact ids referenced (UI shows them with verification chips). */
  facts: string[];
  stage: Stage;
  understood: boolean;
  attempts: number;
};

export type TurnResult = { state: SessionState; response: EngineResponse; extraction: Extraction; rejected: string[] };

/**
 * Merge Live-AI proposals with the rules (spec 015 AC-33): Claude leads. Valid proposals replace the rules'
 * data actions; rule-only bookkeeping (go back, confirm review) is kept. Invalid proposals are dropped.
 */
export function mergeProposals(rule: Action[], proposals: unknown[] = []): { actions: Action[]; llm: Action[] } {
  const llm: Action[] = [];
  for (const p of proposals) {
    const parsed = Action.safeParse(p);
    if (!parsed.success || !LLM_ACTION_TYPES.has(parsed.data.type)) continue;
    if (!llm.some((x) => JSON.stringify(x) === JSON.stringify(parsed.data))) llm.push(parsed.data);
  }
  if (!llm.length) return { actions: rule, llm };
  return { actions: [...rule.filter((a) => !LLM_ACTION_TYPES.has(a.type)), ...llm], llm };
}

export function startSession(state: SessionState): { state: SessionState; response: EngineResponse } {
  const S = strings(state.language);
  const q = nextQuestion(state);
  const qt = q ? questionText(q, state) : { text: '', options: [], facts: [] };
  const s: SessionState = { ...state, history: q ? [q] : [], pending: q ? { questionId: q, askedAtTurn: state.turn, attempts: 0 } : null, stage: stageFor(q) };
  return { state: s, response: { text: `${S.welcome} ${qt.text}`, questionId: q, options: qt.options, facts: qt.facts, stage: s.stage, understood: true, attempts: 0 } };
}

/** Side topics that are factual questions: answered by Saathi, not the chat (spec 017 AC-9). */
// 'documents' is answered in the chat (AC-30): "what documents will you take?" is about this app too.
const HANDOFF: SideTopic[] = ['time', 'where', 'entitlement', 'helpline', 'phh', 'annexure', 'antyodaya', 'head'];

const BOT_WORDS = new Set(['aap', 'ap', 'apko', 'aapko', 'tum', 'tumhe', 'you', 'your', 'app', 'bot', 'haqsaathi', 'आप', 'आपको', 'तुम', 'तुम्हें', 'ऐप', 'हक़साथी', 'हकसाथी'].map(normaliseText));
const ASK_WORDS = new Set(['kya', 'kaun', 'kaise', 'kyun', 'kitne', 'kitna', 'what', 'which', 'who', 'how', 'why', 'will', 'can', 'do', 'does', 'are', 'is', 'क्या', 'कौन', 'कैसे', 'क्यों', 'कितने', 'कितना'].map(normaliseText));
/** "aap ye kaise karte ho?", "can you …?": addressed to the bot and phrased as a question. */
export function looksLikeAppQuestion(text: string): boolean {
  const toks = normaliseText(text).split(' ');
  return toks.some((t) => BOT_WORDS.has(t) || L.YOUR.has(t)) && (text.trim().endsWith('?') || toks.some((t) => ASK_WORDS.has(t)));
}

export function dispatch(state: SessionState, input: TurnInput, ctx: TurnContext): TurnResult {
  let s: SessionState = { ...state, turn: state.turn + 1, updatedAt: ctx.now };
  const prevQ = state.pending?.questionId ?? null;
  const prevWorkflow = state.workflow;
  const rules = extractRules(input.text, s);
  // Spec 015 AC-33: with a key, Claude's reading leads; the rules fill in only when Claude saw nothing.
  const merged = mergeProposals(rules.actions, ctx.proposals);
  const llmSideP = SideTopic.safeParse(ctx.side);
  const llmSide = llmSideP.success && llmSideP.data !== 'repeat' ? llmSideP.data : null;
  const llmLeads = merged.llm.length > 0 || !!llmSide;
  const SAFETY: SideTopic[] = ['privacy', 'repeat', 'recall']; // always answered from the rules
  const unsupported = merged.llm.some((a) => a.type === 'set_intent' && a.workflow === 'unsupported');
  const llmDoc = typeof ctx.sideDoc === 'string' && documentById(ctx.sideDoc) ? ctx.sideDoc : undefined;
  const ex: Extraction = !llmLeads ? rules : {
    ...rules,
    side: rules.side && SAFETY.includes(rules.side) ? rules.side : llmSide,
    sideDoc: llmSide === 'doc_help' ? llmDoc : rules.sideDoc,
    otherService: unsupported,
    notes: rules.notes.filter((n) => n !== 'capability' && n !== 'other_ration_service'),
  };
  const actions = llmLeads ? merged.actions.filter((a) => !(a.type === 'set_intent' && a.workflow === 'unsupported')) : rules.actions;
  const side = ex.side === 'doc_help' && !ex.sideDoc ? null : ex.side;
  // Spec 017: the chat only collects and guides; factual questions go to Saathi.
  const handoff = (!!side && HANDOFF.includes(side))
    || (!side && actions.length === 0 && !ex.greeting && !ex.affirm && !ex.deny && !ex.unsure && detectIntent(input.text) !== null
      && (!ex.otherService || detectScheme(input.text) === 'vayvandana'));

  // "Correcting" a name to what is already recorded means speech recognition keeps mishearing it:
  // say so and offer typing, instead of claiming a change (spec 015 AC-24).
  const same = actions.flatMap((a) => {
    if (a.type !== 'update_member' || !a.patch.name) return [];
    const m = state.members.find((x) => x.id === a.id);
    return m?.name && normaliseText(m.name) === normaliseText(a.patch.name) ? [m] : [];
  })[0];
  const sameName = same?.name ?? null;
  // ...and ask for that name again, so a typed name lands on the right question.
  if (same) actions.splice(0, actions.length, ...actions.filter((a) => !(a.type === 'update_member' && a.id === same.id)), { type: 'reopen_question', questionId: `member_name:${same.id}` });
  const applied: Action[] = [];
  const rejected: string[] = [];
  for (const a of actions) {
    const r = applyAction(s, a);
    if (r.error) rejected.push(r.error);
    else { s = r.state; applied.push(r.applied!); }
  }
  if (s.householdSize === 1 && !s.membersListed) {
    const r = applyAction(s, { type: 'set_members_listed' });
    s = r.state;
  }

  let q = nextQuestion(s);
  if (ex.notes.includes('mismatch_more') && q === 'members_mismatch') q = 'members_more';

  const S = strings(s.language);
  const parts: string[] = [];
  const facts = new Set<string>();
  if (ex.greeting) parts.push(S.greeting);
  const langChanged = applied.some((a) => a.type === 'change_language');
  if (langChanged) parts.push(S.languageChanged);

  if (s.workflow !== prevWorkflow && s.workflow === 'add_member') {
    parts.push(S.addMemberIntro, factById('add_member_route').text[s.language], factById('add_member_other_card').text[s.language]);
    facts.add('add_member_route'); facts.add('add_member_other_card');
  }
  if (ex.otherService && !handoff) parts.push(ex.notes.includes('other_ration_service') ? S.otherRationService : S.otherService);
  if (ex.notes.includes('capability')) parts.push(S.capability);
  if (s.workflow !== prevWorkflow && s.workflow === 'new_ration_card') parts.push(S.ackNewCard);
  if (ex.notes.includes('add_member_declined')) parts.push(S.addMemberDeclined);

  const ack = ackText(applied.filter((a) => a.type !== 'change_language' && !(sameName && a.type === 'reopen_question')), s, prevQ, ex.notes.includes('self_corrected'));
  if (same && sameName) parts.push(S.sameName(sameName, relationLabel(same.relation, s.language)));
  if (ack) parts.push(ack);
  const guide = docGuide(applied, s, prevQ);
  if (guide) { parts.push(guide.text); guide.facts.forEach((f) => facts.add(f)); }

  if (handoff) parts.push(S.askSaathi);
  else if (side && side !== 'repeat') {
    const ans = side === 'doc_help' && ex.sideDoc ? docHelp(ex.sideDoc, s) : sideAnswer(side, s);
    parts.push(ans.text);
    ans.facts.forEach((f) => facts.add(f));
  }
  const districtSet = applied.some((a) => a.type === 'set_location' && !!a.district);
  const districtMissing = !districtSet && (rejected.includes('unknown_district') || ex.notes.includes('district_not_found'));
  if (districtMissing) parts.push(S.unknownDistrict);
  if (ex.notes.includes('age_out_of_range')) parts.push(S.ageOutOfRange);

  const reviewDenied = prevQ === 'review' && ex.deny && applied.length === 0;
  if (reviewDenied) parts.push(S.reviewDenied);

  // Context (spec 015 AC-31): a question to the bot that isn't about this app gets the scope reply (what I can help with),
  // never a random answer and not "didn't understand". Nothing was extracted, so nothing is recorded.
  const askedBot = applied.length === 0 && !side && !handoff && !ex.otherService && looksLikeAppQuestion(input.text);
  if (askedBot) parts.push(S.app.outOfScope);
  const understood = askedBot || applied.length > 0 || !!side || handoff || reviewDenied || ex.greeting || ex.otherService || ex.notes.some((n) => n === 'add_member_declined' || n === 'mismatch_more' || n === 'capability');
  const prevAttempts = state.pending?.attempts ?? 0;
  const attempts = !understood && q === prevQ ? prevAttempts + 1 : 0;
  const saidWhy = districtMissing;
  if (!understood && !(q === null && prevQ === null)) {
    if (!saidWhy) parts.push(S.notUnderstood);
    if (attempts >= 2) parts.push(S.notUnderstoodAgain);
  }

  let options: Option[] = [];
  if (q) {
    const qt = questionText(q, s);
    // After a misheard name the message already says what to do; repeating the question reads like a new one.
    if (!reviewDenied && !ex.notes.includes('add_member_declined') && !sameName) parts.push(qt.text);
    options = qt.options;
    qt.facts.forEach((f) => facts.add(f));
  } else {
    parts.push(S.complete);
  }

  const at = q ? s.history.indexOf(q) : -1;
  const history = q ? (at >= 0 ? s.history.slice(0, at + 1) : [...s.history, q]) : s.history;
  s = { ...s, history, pending: q ? { questionId: q, askedAtTurn: s.turn, attempts } : null, stage: stageFor(q) };
  return {
    state: s,
    response: { text: parts.join(' '), questionId: q, options, facts: [...facts], stage: s.stage, understood, attempts, ...(handoff ? { askSaathi: input.text } : {}) },
    extraction: ex,
    rejected,
  };
}

/** Re-render the pending question (after a language switch from the UI, or "repeat"). */
/** Of the recogniser's guesses, the one the rules understand best (spec 015 AC-15). Ties keep the recogniser's order. */
export function bestAlternative(alts: string[], state: SessionState): string {
  const score = (t: string) => {
    const ex = extractRules(t, state);
    // A "new" name identical to the recorded one is the recogniser repeating its mistake: rank it last.
    const repeats = ex.actions.some((a) => a.type === 'update_member' && !!a.patch.name && normaliseText(state.members.find((m) => m.id === a.id)?.name ?? '') === normaliseText(a.patch.name));
    return repeats ? -1 : ex.actions.length * 2 + (ex.side ? 1 : 0) + (ex.affirm || ex.deny ? 1 : 0);
  };
  let best = alts[0] ?? ''; let top = -2;
  for (const a of alts) { const sc = score(a); if (sc > top) { top = sc; best = a; } }
  return best;
}

const UNDO_PHRASES = ['undo', 'undo that', 'wapas karo', 'wapas lo', 'pichla hatao', 'pichhla hatao', 'last wala hatao', 'ulta karo', 'वापस करो', 'वापस लो', 'पिछला हटाओ', 'अनडू'].map(normaliseText);
/** "undo" (spec 015 AC-7): the whole reply is an undo request. The caller restores the previous state. */
export function isUndo(text: string): boolean {
  const t = cleanUtterance(text).text;
  return UNDO_PHRASES.includes(t);
}
/** Response after an undo: say so, then ask the restored state's question again. */
export function undoResponse(prev: SessionState): EngineResponse {
  const r = repeatQuestion(prev);
  return { ...r, text: `${strings(prev.language).undone} ${r.text}` };
}

export function repeatQuestion(state: SessionState): EngineResponse {
  const q = state.pending?.questionId ?? nextQuestion(state);
  const qt = q ? questionText(q, state) : { text: strings(state.language).complete, options: [], facts: [] };
  return { text: qt.text, questionId: q, options: qt.options, facts: qt.facts, stage: state.stage, understood: true, attempts: state.pending?.attempts ?? 0 };
}
