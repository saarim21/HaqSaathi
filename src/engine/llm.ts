// Live AI support (pure). Builds the compact context sent to /api/extract and decides when a
// turn needs it. The LLM's answer comes back into dispatch() as proposals, validated there.
import { DISTRICTS } from '../kb/bihar/districts';
import { DOCUMENTS } from '../kb/documents';
import { Relation, SideTopic, type SessionState } from './state';
import { extractRules } from './extract';

/** Action types the LLM may propose. confirm_review and bookkeeping actions stay rules-only. */
export const LLM_ACTION_TYPES = new Set([
  'set_intent', 'set_location', 'set_household_size', 'add_member', 'update_member', 'remove_member',
  'set_category', 'set_other_card', 'set_document_status', 'change_language',
]);

export type LlmRequest = {
  text: string;
  language: SessionState['language'];
  pendingQuestion: string | null;
  context: {
    workflow: string | null; district: string | null; areaType: string | null; householdSize: number | null;
    members: { id: string; relation: string; name: string | null; age: number | null }[];
    documents: Record<string, string>;
    allowed: { districts: string[]; documents: string[]; relations: string[]; sideTopics: string[] };
  };
};

/** Only what the model needs: no session id, no timestamps, no transcript history. */
export function llmRequest(state: SessionState, text: string): LlmRequest {
  return {
    text: text.slice(0, 500),
    language: state.language,
    pendingQuestion: state.pending?.questionId ?? null,
    context: {
      workflow: state.workflow,
      district: state.location.district,
      areaType: state.location.areaType,
      householdSize: state.householdSize,
      members: state.members.map((m) => ({ id: m.id, relation: m.relation, name: m.name, age: m.age })),
      documents: state.documents,
      allowed: {
        districts: DISTRICTS.map((d) => d.id),
        documents: DOCUMENTS.map((d) => d.id),
        relations: Relation.options,
        sideTopics: SideTopic.options.filter((t) => t !== 'repeat'),
      },
    },
  };
}

/** Ask the LLM only when the rule extractor understood nothing (keeps cost and latency low). */
export function needsLlm(state: SessionState, text: string): boolean {
  if (!text.trim() || state.pending === null && state.stage === 'complete') return false;
  const ex = extractRules(text, { ...state, turn: state.turn + 1 });
  return ex.actions.length === 0 && !ex.side && !ex.greeting && !ex.otherService && !ex.affirm && !ex.deny && !ex.unsure && ex.notes.every((n) => n === 'district_not_found');
}
