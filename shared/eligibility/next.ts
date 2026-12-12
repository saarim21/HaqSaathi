import { SCHEMES } from '../kb/schemes';
import type { EligibilityField, SchemeDef } from '../kb/schema';
import { anyOfMet, evaluateScheme, type Answers } from './evaluate';
import { QUESTIONS } from './questions';

/** Fields that could still change a scheme's result. */
function openFields(s: SchemeDef, answers: Answers): EligibilityField[] {
  if (evaluateScheme(s, answers).outcome === 'unlikely') return [];
  const rules = [...s.requires, ...s.excludes, ...(anyOfMet(s, answers) === true ? [] : s.anyOf)];
  return rules.map((r) => r.field);
}

/** Next unanswered question that can still change some result, or null when done. */
export function nextField(answers: Answers, schemes: SchemeDef[] = SCHEMES): EligibilityField | null {
  const open = new Set(schemes.flatMap((s) => openFields(s, answers)));
  return QUESTIONS.find((q) => !(q.field in answers) && open.has(q.field))?.field ?? null;
}
