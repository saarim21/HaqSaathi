import { SCHEMES } from '../kb/schemes';
import type { EligibilityField, SchemeDef } from '../kb/schema';
import { anyOfMet, applicableSchemes, evaluateScheme, type Answers } from './evaluate';
import { QUESTIONS } from './questions';

/** Fields that could still change a scheme's result. */
function openFields(s: SchemeDef, answers: Answers): EligibilityField[] {
  if (evaluateScheme(s, answers).outcome === 'unlikely') return [];
  const rules = [...s.requires, ...s.excludes, ...(anyOfMet(s, answers) === true ? [] : s.anyOf)];
  return rules.map((r) => r.field);
}

/** Next question to ask, or null when done. Core questions follow `askIf`; follow-ups only if they can change a result. */
export function nextField(answers: Answers, schemes: SchemeDef[] = SCHEMES): EligibilityField | null {
  const open = new Set(applicableSchemes(answers, schemes).flatMap((s) => openFields(s, answers)));
  return QUESTIONS.find((q) => !(q.field in answers) && (q.askIf ? q.askIf(answers) : true) && (q.core || open.has(q.field)))?.field ?? null;
}

/** Questions actually asked so far (for "Question n"). */
export const askedCount = (answers: Answers) => Object.keys(answers).length;
