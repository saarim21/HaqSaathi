import { z } from 'zod';

export const Language = z.enum(['hi', 'en']);
export type Language = z.infer<typeof Language>;

export const Mode = z.enum(['live', 'nokey', 'demo']);
export type Mode = z.infer<typeof Mode>;

export const Workflow = z.enum(['new_ration_card', 'add_member', 'unsupported']);
export type Workflow = z.infer<typeof Workflow>;

export const Stage = z.enum(['welcome', 'intent', 'jurisdiction', 'household', 'circumstances', 'documents', 'review', 'complete']);
export type Stage = z.infer<typeof Stage>;

export const Relation = z.enum([
  'self', 'wife', 'husband', 'son', 'daughter', 'child', 'mother', 'father', 'brother', 'sister',
  'daughter_in_law', 'son_in_law', 'father_in_law', 'mother_in_law',
  'grandson', 'granddaughter', 'grandfather', 'grandmother', 'other',
]);
export type Relation = z.infer<typeof Relation>;

export const Category = z.enum(['general', 'bc_ebc', 'sc', 'st']);
export type Category = z.infer<typeof Category>;

export const DocStatus = z.enum(['available', 'missing', 'unconfirmed', 'needs_official_verification']);
export type DocStatus = z.infer<typeof DocStatus>;

export const YesNoUnknown = z.enum(['yes', 'no', 'unknown']);
export type YesNoUnknown = z.infer<typeof YesNoUnknown>;

/** AGE_UNKNOWN: the user said they don't know. null means "not asked yet". */
export const AGE_UNKNOWN = -1;

export const Member = z.object({
  id: z.string().regex(/^m\d+$/),
  relation: Relation,
  /** '' = user declined / didn't know; null = not asked yet. */
  name: z.string().max(60).nullable(),
  gender: z.enum(['female', 'male']).nullable(),
  age: z.number().int().min(AGE_UNKNOWN).max(120).nullable(),
  onAnotherCard: YesNoUnknown,
});
export type Member = z.infer<typeof Member>;

export const Dependency = z.object({
  id: z.string(),
  kind: z.enum(['name_on_other_card', 'add_member_flow', 'count_mismatch']),
  memberId: z.string().optional(),
});
export type Dependency = z.infer<typeof Dependency>;

export const Correction = z.object({ turn: z.number(), field: z.string(), from: z.string(), to: z.string() });
export type Correction = z.infer<typeof Correction>;

export const Pending = z.object({ questionId: z.string(), askedAtTurn: z.number(), attempts: z.number() });
export type Pending = z.infer<typeof Pending>;

export const SessionState = z.object({
  sessionId: z.string(),
  language: Language,
  /** Easy mode (spec 016 AC-6): questions end with a short "how to answer" hint. */
  easy: z.boolean().optional(),
  mode: Mode,
  workflow: Workflow.nullable(),
  intentConfidence: z.number().min(0).max(1),
  stage: Stage,
  location: z.object({
    state: z.literal('bihar'),
    district: z.string().nullable(),
    areaType: z.enum(['rural', 'urban']).nullable(),
  }),
  householdSize: z.number().int().min(1).max(30).nullable(),
  membersListed: z.boolean(),
  /** Relations mentioned as a plural without a number ("bachche"); count still needed. */
  uncountedGroups: z.array(Relation),
  members: z.array(Member),
  nextMemberSeq: z.number().int().min(1),
  declared: z.object({
    category: Category.nullable(),
    otherCard: YesNoUnknown.nullable(),
    otherCardWhoAsked: z.boolean(),
  }),
  documents: z.record(z.string(), DocStatus),
  pending: Pending.nullable(),
  /** Questions asked so far, as a stack: re-asking one truncates back to it ("go back" pops). */
  history: z.array(z.string()).default([]),
  unresolved: z.array(Dependency),
  corrections: z.array(Correction),
  reviewConfirmed: z.boolean(),
  turn: z.number().int(),
  startedAt: z.number(),
  updatedAt: z.number(),
});
export type SessionState = z.infer<typeof SessionState>;

export function createSession(opts: { sessionId: string; language: Language; mode: Mode; now: number; easy?: boolean }): SessionState {
  return SessionState.parse({
    sessionId: opts.sessionId,
    language: opts.language,
    ...(opts.easy ? { easy: true } : {}),
    mode: opts.mode,
    workflow: null,
    intentConfidence: 0,
    stage: 'welcome',
    location: { state: 'bihar', district: null, areaType: null },
    householdSize: null,
    membersListed: false,
    uncountedGroups: [],
    members: [],
    nextMemberSeq: 1,
    declared: { category: null, otherCard: null, otherCardWhoAsked: false },
    documents: {},
    pending: null,
    unresolved: [],
    corrections: [],
    reviewConfirmed: false,
    turn: 0,
    startedAt: opts.now,
    updatedAt: opts.now,
  });
}

// ---------------- Actions (the only way state changes) ----------------

const MemberPatch = z.object({
  // null clears the field so the planner asks for it again ("my name is wrong").
  name: z.string().max(60).nullable().optional(),
  age: z.number().int().min(AGE_UNKNOWN).max(120).nullable().optional(),
  relation: Relation.optional(),
  onAnotherCard: YesNoUnknown.optional(),
});

export const Action = z.discriminatedUnion('type', [
  z.object({ type: z.literal('set_intent'), workflow: Workflow, confidence: z.number().min(0).max(1) }),
  z.object({ type: z.literal('set_location'), district: z.string().optional(), areaType: z.enum(['rural', 'urban']).optional() }),
  z.object({ type: z.literal('set_easy'), on: z.boolean() }),
  z.object({ type: z.literal('set_household_size'), count: z.number().int().min(1).max(30) }),
  z.object({ type: z.literal('add_member'), relation: Relation, name: z.string().max(60).optional(), age: z.number().int().min(AGE_UNKNOWN).max(120).optional() }),
  z.object({ type: z.literal('update_member'), id: z.string(), patch: MemberPatch }),
  z.object({ type: z.literal('remove_member'), id: z.string() }),
  z.object({ type: z.literal('set_members_listed') }),
  z.object({ type: z.literal('set_uncounted_groups'), relations: z.array(Relation) }),
  z.object({ type: z.literal('set_category'), value: Category }),
  z.object({ type: z.literal('set_other_card'), value: YesNoUnknown }),
  z.object({ type: z.literal('set_other_card_who_asked') }),
  z.object({ type: z.literal('set_document_status'), docId: z.string(), status: DocStatus }),
  z.object({ type: z.literal('change_language'), language: Language }),
  z.object({ type: z.literal('confirm_review') }),
  /** Clear the answer to a question so the planner asks it again (corrections, "go back"). */
  z.object({ type: z.literal('reopen_question'), questionId: z.string() }),
]);
export type Action = z.infer<typeof Action>;

export const SideTopic = z.enum([
  'time', 'where', 'entitlement', 'documents', 'helpline', 'phh', 'annexure', 'antyodaya', 'head', 'privacy', 'repeat', 'help', 'offtopic', 'abuse', 'recall', 'next_steps',
  // Questions about the app itself (spec 015 AC-30): answered in the chat, then the same question again.
  'about', 'submit', 'data', 'progress',
  // "agar passbook nahi hai to kya karu": what to do without a document (AC-32).
  'doc_help',
  // More questions about the app (AC-34).
  'edit', 'result', 'app_cost', 'continue_later', 'voice_help', 'language',
]);
export type SideTopic = z.infer<typeof SideTopic>;
