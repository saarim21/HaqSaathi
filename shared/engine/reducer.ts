import { Action, AGE_UNKNOWN, type Member, type Relation, type SessionState } from './state';
import { districtById, documentById } from '../kb';

export type ApplyResult = { state: SessionState; applied: Action | null; error: string | null };

const FEMALE: Relation[] = ['wife', 'daughter', 'mother', 'sister', 'daughter_in_law', 'mother_in_law', 'granddaughter', 'grandmother'];
const MALE: Relation[] = ['husband', 'son', 'father', 'brother', 'son_in_law', 'father_in_law', 'grandson', 'grandfather'];

export const genderFor = (r: Relation): Member['gender'] => (FEMALE.includes(r) ? 'female' : MALE.includes(r) ? 'male' : null);

/** Actions that change household data; they reopen the review. */
const DATA_ACTIONS = new Set<Action['type']>([
  'set_location', 'set_household_size', 'add_member', 'update_member', 'remove_member',
  'set_category', 'set_other_card', 'set_document_status', 'reopen_question',
]);

/**
 * Validate (Zod + KB) and apply one action. Pure: returns a new state.
 * Invalid proposals are rejected with a reason and never touch state.
 */
export function applyAction(state: SessionState, raw: unknown): ApplyResult {
  const parsed = Action.safeParse(raw);
  if (!parsed.success) return { state, applied: null, error: 'schema' };
  const a = parsed.data;
  const s: SessionState = structuredClone(state);
  const log = (field: string, from: unknown, to: unknown) => {
    if (from !== null && from !== undefined && from !== '' && String(from) !== String(to)) {
      s.corrections.push({ turn: s.turn, field, from: String(from), to: String(to) });
    }
  };
  const member = (id: string) => s.members.find((m) => m.id === id);

  switch (a.type) {
    case 'set_intent':
      s.workflow = a.workflow;
      s.intentConfidence = a.confidence;
      if (a.workflow === 'add_member' && !s.unresolved.some((d) => d.kind === 'add_member_flow')) {
        s.unresolved.push({ id: 'dep_add_member', kind: 'add_member_flow' });
      }
      break;
    case 'set_location':
      if (a.district !== undefined) {
        if (!districtById(a.district)) return { state, applied: null, error: 'unknown_district' };
        log('district', s.location.district, a.district);
        s.location.district = a.district;
      }
      if (a.areaType !== undefined) {
        log('areaType', s.location.areaType, a.areaType);
        s.location.areaType = a.areaType;
      }
      break;
    case 'set_household_size':
      log('householdSize', s.householdSize, a.count);
      s.householdSize = a.count;
      break;
    case 'add_member': {
      if (s.members.length >= 30) return { state, applied: null, error: 'too_many_members' };
      if (a.relation !== 'self' && !s.members.some((m) => m.relation === 'self')) {
        s.members.unshift(newMember(s, 'self'));
      }
      if (a.relation === 'self' && s.members.some((m) => m.relation === 'self')) {
        return { state, applied: null, error: 'duplicate_self' };
      }
      const m = newMember(s, a.relation);
      if (a.name !== undefined) m.name = a.name;
      if (a.age !== undefined) m.age = a.age;
      s.members.push(m);
      break;
    }
    case 'update_member': {
      const m = member(a.id);
      if (!m) return { state, applied: null, error: 'unknown_member' };
      if (a.patch.name !== undefined) { log(`${m.id}.name`, m.name, a.patch.name); m.name = a.patch.name; }
      if (a.patch.age !== undefined) {
        if (m.age !== AGE_UNKNOWN) log(`${m.id}.age`, m.age, a.patch.age);
        m.age = a.patch.age;
      }
      if (a.patch.relation !== undefined) {
        log(`${m.id}.relation`, m.relation, a.patch.relation);
        m.relation = a.patch.relation;
        m.gender = genderFor(a.patch.relation);
      }
      if (a.patch.onAnotherCard !== undefined) {
        m.onAnotherCard = a.patch.onAnotherCard;
        const depId = `dep_other_card_${m.id}`;
        s.unresolved = s.unresolved.filter((d) => d.id !== depId);
        if (a.patch.onAnotherCard === 'yes') s.unresolved.push({ id: depId, kind: 'name_on_other_card', memberId: m.id });
      }
      break;
    }
    case 'remove_member': {
      const m = member(a.id);
      if (!m) return { state, applied: null, error: 'unknown_member' };
      if (m.relation === 'self') return { state, applied: null, error: 'cannot_remove_self' };
      s.members = s.members.filter((x) => x.id !== a.id); // ids are never reused
      s.unresolved = s.unresolved.filter((d) => d.memberId !== a.id);
      s.corrections.push({ turn: s.turn, field: 'members', from: a.id, to: 'removed' });
      break;
    }
    case 'set_members_listed':
      if (!s.members.some((m) => m.relation === 'self')) s.members.unshift(newMember(s, 'self'));
      s.membersListed = true;
      break;
    case 'set_uncounted_groups':
      s.uncountedGroups = a.relations;
      break;
    case 'set_category':
      log('category', s.declared.category, a.value);
      s.declared.category = a.value;
      if (a.value === 'general') delete s.documents['caste_certificate'];
      break;
    case 'set_other_card':
      s.declared.otherCard = a.value;
      break;
    case 'set_other_card_who_asked':
      s.declared.otherCardWhoAsked = true;
      break;
    case 'set_document_status':
      if (!documentById(a.docId)) return { state, applied: null, error: 'unknown_document' };
      s.documents[a.docId] = a.status;
      break;
    case 'change_language':
      s.language = a.language;
      break;
    case 'set_easy':
      if (a.on) s.easy = true; else delete s.easy;
      break;
    case 'confirm_review':
      s.reviewConfirmed = true;
      break;
    case 'reopen_question': {
      const [q, arg] = a.questionId.split(':');
      const m = arg ? member(arg) : undefined;
      if (q === 'district') s.location.district = null;
      else if (q === 'area_type') s.location.areaType = null;
      else if (q === 'household_size') s.householdSize = null;
      else if (q === 'category') s.declared.category = null;
      else if (q === 'other_card') { s.declared.otherCard = null; s.declared.otherCardWhoAsked = false; }
      else if (q === 'other_card_who') s.declared.otherCardWhoAsked = false;
      else if (q === 'doc' && arg) delete s.documents[arg];
      else if (q === 'member_name' && m) m.name = null;
      else if (q === 'member_age' && m) m.age = null;
      else return { state, applied: null, error: 'not_reopenable' };
      break;
    }
  }
  if (DATA_ACTIONS.has(a.type)) s.reviewConfirmed = false;
  return { state: s, applied: a, error: null };
}

function newMember(s: SessionState, relation: Relation): Member {
  const id = `m${s.nextMemberSeq}`;
  s.nextMemberSeq += 1;
  return { id, relation, name: null, gender: genderFor(relation), age: null, onAnotherCard: 'unknown' };
}
