import { z } from 'zod';

export const VerificationStatus = z.enum(['verified', 'unverified', 'sample']);
export type VerificationStatus = z.infer<typeof VerificationStatus>;

export const Verification = z.object({
  status: VerificationStatus,
  sourceId: z.string().optional(),
  lastVerified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().optional(),
});
export type Verification = z.infer<typeof Verification>;

export const Bilingual = z.object({ hi: z.string().min(1), en: z.string().min(1) });
export type Bilingual = z.infer<typeof Bilingual>;

export const Source = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string().url(),
  kind: z.enum(['official', 'news', 'secondary']),
  checked: z.string(),
});
export type Source = z.infer<typeof Source>;

export const DocumentDef = z.object({
  id: z.string(),
  label: Bilingual,
  hint: Bilingual,
  /** Only required when this declared condition holds (e.g. category is not general). */
  requiredWhen: z.enum(['always', 'category_not_general']),
  /** Part of the single merged self-attested PDF upload on the portal. */
  partOfMergedPdf: z.boolean(),
  /** Fact id: how to get this document if the user doesn't have it (spec 004 AC-6). */
  getIt: z.string().optional(),
  verification: Verification,
});
export type DocumentDef = z.infer<typeof DocumentDef>;

export const District = z.object({
  id: z.string(),
  en: z.string(),
  hi: z.string(),
  aliases: z.array(z.string()),
});
export type District = z.infer<typeof District>;

export const Fact = z.object({ id: z.string(), text: Bilingual, verification: Verification });
export type Fact = z.infer<typeof Fact>;

/** One Saathi answer fact (spec 017): which scheme and topic it answers, plus an optional official link. */
export const FaqScheme = z.enum(['ration', 'vayvandana']);
export type FaqScheme = z.infer<typeof FaqScheme>;
export const FaqFact = Fact.extend({ scheme: FaqScheme, topic: z.string(), url: z.string().url().optional() });
export type FaqFact = z.infer<typeof FaqFact>;

/** What one portal screen asks for (shown in the portal companion). */
export const PortalStepGuide = z.object({
  id: z.string(),
  asks: Bilingual,
  /** Fields that must be typed only on the government site, never in HaqSaathi. */
  portalOnly: z.array(Bilingual),
  verification: Verification,
});
export type PortalStepGuide = z.infer<typeof PortalStepGuide>;

export const ServiceDef = z.object({
  id: z.string(),
  title: Bilingual,
  portalUrl: z.string().url(),
  steps: z.array(Bilingual).min(1),
  stepsVerification: Verification,
  /** One guide per entry in `steps`, same order. */
  portalGuide: z.array(PortalStepGuide),
  documents: z.array(z.string()),
  facts: z.array(Fact),
});
export type ServiceDef = z.infer<typeof ServiceDef>;

// ---- scheme eligibility (spec 014) ----
/** 28 states + 8 UTs. */
export const STATE_CODES = [
  'AP', 'AR', 'AS', 'BR', 'CG', 'GA', 'GJ', 'HR', 'HP', 'JH', 'KA', 'KL', 'MP', 'MH', 'MN', 'ML', 'MZ', 'NL', 'OD', 'PB', 'RJ', 'SK', 'TN', 'TS', 'TR', 'UP', 'UK', 'WB',
  'AN', 'CH', 'DH', 'DL', 'JK', 'LA', 'LD', 'PY',
] as const;
export const StateCode = z.enum(STATE_CODES);
export type StateCode = z.infer<typeof StateCode>;

/** Closed list: a rule can only test a field the questionnaire actually asks. */
export const EligibilityField = z.enum([
  'gender', 'age', 'maritalStatus', 'state', 'area', 'category', 'disability', 'minority', 'student',
  'employment', 'govtEmployee', 'occupation', 'bpl', 'income',
  'rationCard', 'hasLpg', 'pmayg',
]);
export type EligibilityField = z.infer<typeof EligibilityField>;

export const Rule = z.object({
  field: EligibilityField,
  op: z.enum(['eq', 'in', 'gte', 'lte']),
  value: z.union([z.string(), z.number(), z.array(z.string()).min(1)]),
}).strict().refine((r) => ((r.op === 'gte' || r.op === 'lte') ? typeof r.value === 'number' : r.op === 'in' ? Array.isArray(r.value) : typeof r.value === 'string'), { message: 'op and value type do not match' });
export type Rule = z.infer<typeof Rule>;

export const SchemeDef = z.object({
  id: z.string(),
  name: Bilingual,
  benefit: Bilingual,
  applyUrl: z.string().url(),
  /** State scheme: only shown when the person chose this state. Absent = central. */
  state: StateCode.optional(),
  /** Central scheme hidden in these states because the state has its own entry (spec 014 AC-29). Not a condition. */
  notInStates: z.array(StateCode).optional(),
  /** All must hold. */
  requires: z.array(Rule),
  /** At least one must hold (empty = no such condition). */
  anyOf: z.array(Rule),
  /** Shown as "needs X" when no anyOf rule is met, when criteria are unverified, or for list-based schemes. */
  extraNeed: Bilingual.optional(),
  /** None may hold. */
  excludes: z.array(Rule),
  /** Eligibility depends on a government list (SECC, state list): never above "possibly". */
  listBased: z.literal(true).optional(),
  /** Always shown: conditions the questionnaire deliberately does not ask (e.g. income-tax payers). */
  note: Bilingual.optional(),
  /** Documents to keep ready (the app never asks for or stores them). */
  documents: z.array(Bilingual).min(1),
  /** Where and how to apply, in one or two sentences. */
  howToApply: Bilingual,
  /** Source of the documents list and application route (often a different page from the criteria). */
  docsVerification: Verification.extend({ sourceId: z.string() }),
  verification: Verification.extend({ sourceId: z.string() }),
}).strict();
export type SchemeDef = z.infer<typeof SchemeDef>;
