import type { SessionState, Stage } from './state';
import { requiredDocIds } from './rules';

/** Next question for the current state, or null when the journey is complete. */
export function nextQuestion(state: SessionState): string | null {
  if (state.workflow === null || state.workflow === 'unsupported') return 'intent';
  if (state.workflow === 'add_member') return 'add_member_switch';
  if (!state.location.district) return 'district';
  if (!state.location.areaType) return 'area_type';
  if (!state.householdSize) return 'household_size';
  if (!state.membersListed) return 'members_list';
  if (state.uncountedGroups.length) return `group_count:${state.uncountedGroups[0]}`;
  if (state.members.length < state.householdSize) return state.pending?.questionId === 'members_more' ? 'members_more' : 'members_mismatch';
  if (state.members.length > state.householdSize) return 'members_mismatch';
  for (const m of state.members) {
    if (m.name === null) return `member_name:${m.id}`;
    if (m.age === null) return `member_age:${m.id}`;
  }
  if (state.declared.otherCard === null) return 'other_card';
  if (state.declared.otherCard === 'yes' && !state.declared.otherCardWhoAsked && !state.members.some((m) => m.onAnotherCard === 'yes')) return 'other_card_who';
  if (state.declared.category === null) return 'category';
  for (const d of requiredDocIds(state)) if (!state.documents[d]) return `doc:${d}`;
  if (!state.reviewConfirmed) return 'review';
  return null;
}

export function stageFor(q: string | null): Stage {
  if (q === null) return 'complete';
  if (q === 'intent' || q === 'add_member_switch') return 'intent';
  if (q === 'district' || q === 'area_type') return 'jurisdiction';
  if (q === 'household_size' || q.startsWith('members_') || q.startsWith('group_count:') || q.startsWith('member_')) return 'household';
  if (q === 'other_card' || q === 'other_card_who' || q === 'category') return 'circumstances';
  if (q.startsWith('doc:')) return 'documents';
  return 'review';
}
