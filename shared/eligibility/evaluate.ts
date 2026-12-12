// Rules decide. Each rule is true, false or unknown; unknown is never treated as false.
import { SCHEMES } from '../kb/schemes';
import type { Bilingual, EligibilityField, Rule, SchemeDef } from '../kb/schema';

/** Absent or null = unknown (not asked yet, or "don't know"). */
export type Answers = Partial<Record<EligibilityField, string | null>>;
export type Tri = boolean | 'unknown';
export type Outcome = 'likely' | 'possibly' | 'unlikely';
export type SchemeResult = {
  scheme: SchemeDef;
  outcome: Outcome;
  /** unlikely: the answers that ruled it out. possibly: the answers still missing. */
  fields: EligibilityField[];
  extraNeed?: Bilingual;
};

export function ruleResult(rule: Rule, answers: Answers): Tri {
  const v = answers[rule.field];
  if (v == null) return 'unknown';
  return Array.isArray(rule.value) ? rule.value.includes(v) : rule.value === v;
}

export function anyOfMet(s: SchemeDef, answers: Answers): Tri {
  if (!s.anyOf.length) return true;
  const r = s.anyOf.map((x) => ruleResult(x, answers));
  return r.includes(true) ? true : r.includes('unknown') ? 'unknown' : false;
}

export function evaluateScheme(s: SchemeDef, answers: Answers): SchemeResult {
  const failed = [...s.requires.filter((x) => ruleResult(x, answers) === false), ...s.excludes.filter((x) => ruleResult(x, answers) === true)];
  if (failed.length) return { scheme: s, outcome: 'unlikely', fields: failed.map((x) => x.field) };

  const unknown = [...s.requires, ...s.excludes].filter((x) => ruleResult(x, answers) === 'unknown').map((x) => x.field);
  const any = anyOfMet(s, answers);
  if (any === 'unknown') unknown.push(...s.anyOf.filter((x) => ruleResult(x, answers) === 'unknown').map((x) => x.field));
  const verified = s.verification.status === 'verified';

  if (!unknown.length && any === true && verified) return { scheme: s, outcome: 'likely', fields: [] };
  // Not meeting any anyOf rule, or unverified criteria, still leaves an official route open: "needs X", never "no".
  const extraNeed = any !== true || !verified ? s.extraNeed : undefined;
  return { scheme: s, outcome: 'possibly', fields: [...new Set(unknown)], extraNeed };
}

export const evaluateAll = (answers: Answers, schemes: SchemeDef[] = SCHEMES) => schemes.map((s) => evaluateScheme(s, answers));
