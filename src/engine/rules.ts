// Deterministic rules over state + KB. No LLM involvement.
import { DOCUMENTS } from '../kb';
import { AGE_UNKNOWN, type Member, type SessionState } from './state';

export function requiredDocIds(state: SessionState): string[] {
  return DOCUMENTS.filter((d) => d.requiredWhen === 'always' || (d.requiredWhen === 'category_not_general' && state.declared.category !== 'general'))
    .filter((d) => !(d.requiredWhen === 'category_not_general' && state.declared.category === null))
    .map((d) => d.id);
}

/** NFSA: eldest woman aged 18+ is head of household (see KB fact head_of_household). */
export function headOfHousehold(state: SessionState): Member | null {
  const women = state.members.filter((m) => m.gender === 'female' && m.age !== null && m.age >= 18);
  if (!women.length) return null;
  return women.reduce((a, b) => ((b.age ?? 0) > (a.age ?? 0) ? b : a));
}

export function missingMemberFields(state: SessionState) {
  return state.members.flatMap((m) => [
    ...(m.name === null || m.name === '' ? [{ memberId: m.id, field: 'name' as const }] : []),
    ...(m.age === null || m.age === AGE_UNKNOWN ? [{ memberId: m.id, field: 'age' as const }] : []),
  ]);
}

export function documentSummary(state: SessionState) {
  const ids = requiredDocIds(state);
  const by = (s: string) => ids.filter((id) => state.documents[id] === s);
  return {
    required: ids,
    available: by('available'),
    missing: by('missing'),
    unconfirmed: ids.filter((id) => state.documents[id] === 'unconfirmed' || state.documents[id] === 'needs_official_verification'),
    notAsked: ids.filter((id) => !state.documents[id]),
  };
}
