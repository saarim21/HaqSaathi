// Rules decide. Each rule is true, false or unknown; unknown is never treated as false.
import { SCHEMES } from '../kb/schemes';
import type { Bilingual, EligibilityField, Rule, SchemeDef } from '../kb/schema';
import { QUESTIONS } from './questions';

/** Absent or null = unknown (not asked yet, or "don't know"). Age and income are numbers. */
export type Answers = Partial<Record<EligibilityField, string | number | null>>;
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
  switch (rule.op) {
    case 'eq': return v === rule.value;
    case 'in': return (rule.value as string[]).includes(v as string);
    case 'gte': return typeof v === 'number' ? v >= (rule.value as number) : 'unknown';
    case 'lte': return typeof v === 'number' ? v <= (rule.value as number) : 'unknown';
  }
}

/** For excludes and anyOf alternatives: a question skipped by its condition cannot make the rule hold
 * (not employed → not a government employee; marital status not asked → that alternative doesn't apply). */
export function skippedIsFalse(rule: Rule, answers: Answers): Tri {
  const q = QUESTIONS.find((x) => x.field === rule.field);
  if (answers[rule.field] == null && q?.askIf && !q.askIf(answers)) return false;
  return ruleResult(rule, answers);
}

export function anyOfMet(s: SchemeDef, answers: Answers): Tri {
  if (!s.anyOf.length) return true;
  const r = s.anyOf.map((x) => skippedIsFalse(x, answers));
  return r.includes(true) ? true : r.includes('unknown') ? 'unknown' : false;
}

export function evaluateScheme(s: SchemeDef, answers: Answers): SchemeResult {
  const failed = [...s.requires.filter((x) => ruleResult(x, answers) === false), ...s.excludes.filter((x) => skippedIsFalse(x, answers) === true)];
  if (failed.length) return { scheme: s, outcome: 'unlikely', fields: [...new Set(failed.map((x) => x.field))] };

  const unknown = [...s.requires.filter((x) => ruleResult(x, answers) === 'unknown'), ...s.excludes.filter((x) => skippedIsFalse(x, answers) === 'unknown')].map((x) => x.field);
  const any = anyOfMet(s, answers);
  if (any === 'unknown') unknown.push(...s.anyOf.filter((x) => skippedIsFalse(x, answers) === 'unknown').map((x) => x.field));
  // Unverified criteria or a government list: only an official check can say more than "possibly".
  const capped = s.verification.status !== 'verified' || s.listBased === true;

  if (!unknown.length && any === true && !capped) return { scheme: s, outcome: 'likely', fields: [] };
  // Not meeting any anyOf rule still leaves an official route open: "needs X", never "no".
  const extraNeed = any !== true || capped ? s.extraNeed : undefined;
  return { scheme: s, outcome: 'possibly', fields: [...new Set(unknown)], extraNeed };
}

/** Central schemes, plus state schemes for the chosen state only. */
export const applicableSchemes = (answers: Answers, schemes: SchemeDef[] = SCHEMES) =>
  schemes.filter((s) => (!s.state || s.state === answers.state) && !s.notInStates?.some((x) => x === answers.state));

export const evaluateAll = (answers: Answers, schemes: SchemeDef[] = SCHEMES) => applicableSchemes(answers, schemes).map((s) => evaluateScheme(s, answers));

/** False when no state was given or we have no state schemes for it (UI shows "not covered yet"). */
export const stateCovered = (answers: Answers, schemes: SchemeDef[] = SCHEMES) => typeof answers.state === 'string' && schemes.some((s) => s.state === answers.state);
