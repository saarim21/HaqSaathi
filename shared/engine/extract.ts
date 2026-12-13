// Rule-based Hinglish extractor: the primary NLU (ADR-004). No network, no I/O.
import { findNumbers, lex, normaliseText, titleCase, tokenize } from './normalise';
import * as L from './lexicon';
import { AGE_UNKNOWN, type Action, type Member, type Relation, type SessionState, type SideTopic } from './state';
import { requiredDocIds } from './rules';
import { cleanUtterance } from './utterance';

export type Extraction = {
  actions: Action[];
  side: SideTopic | null;
  affirm: boolean;
  deny: boolean;
  unsure: boolean;
  /** Notes for the response layer, e.g. 'age_out_of_range', 'add_member_declined'. */
  notes: string[];
  /** With side 'doc_help': which document. */
  sideDoc?: string;
  /** Utterance opens with a greeting ("hello", "namaste"). */
  greeting: boolean;
  /** User asked for a service other than ration cards (pension, gas, PAN…). */
  otherService: boolean;
};

type Hit<T> = { value: T; start: number; end: number };

/** Greedy, longest-first, non-overlapping phrase matching over tokens. */
function phraseHits<T>(toks: string[], phrases: Array<[string, T]>): Hit<T>[] {
  const used = new Array(toks.length).fill(false);
  const hits: Hit<T>[] = [];
  const sorted = [...phrases].sort((a, b) => b[0].split(' ').length - a[0].split(' ').length);
  for (const [phrase, value] of sorted) {
    const p = phrase.split(' ');
    for (let i = 0; i + p.length <= toks.length; i++) {
      if (used.slice(i, i + p.length).some(Boolean)) continue;
      if (p.every((w, k) => toks[i + k] === w)) {
        hits.push({ value, start: i, end: i + p.length - 1 });
        for (let k = i; k < i + p.length; k++) used[k] = true;
      }
    }
  }
  return hits.sort((a, b) => a.start - b.start);
}

const hasPhrase = (norm: string, phrase: string) => ` ${norm} `.includes(` ${phrase} `);
/** "Gaya nahi, Patna": a value immediately followed by a negation is being rejected. */
const ARTICLES = new Set(['a', 'an', 'the']);
/** Hindi "X nahi" negates the word before it; English "not X" negates the word after it (spec 015 AC-25). */
const negatedAfter = (toks: string[], end: number, start = end) => {
  const next = toks[end + 1] ?? '';
  if (L.NEGATE.has(next) && next !== 'not' && next !== 'no') return true; // English "no"/"not" never negate the word before
  const p1 = toks[start - 1] ?? '';
  return p1 === 'not' || (ARTICLES.has(p1) && toks[start - 2] === 'not');
};
const POSSESSIVE = lex(['my', 'our', 'his', 'her', 'their', 'mera', 'meri', 'mere', 'hamara', 'hamari', 'hamare', 'मेरा', 'मेरी', 'मेरे', 'हमारा', 'हमारी', 'हमारे']);
const ONLY = lex(['sirf', 'only', 'bas', 'keval', 'kewal', 'सिर्फ़', 'सिर्फ', 'बस', 'केवल']);
const I_AM = lex(['am', 'hoon', 'hun', 'hu', 'हूं', 'हूँ', 'हु']);
const SELF_SUBJECT = lex(['i', 'main', 'mai', 'मैं', 'में']);
const CHILD_RELS = new Set(['child', 'son', 'daughter']);

const AMBIGUOUS_DISTRICTS = new Set(['gaya', 'गया', 'ara', 'आरा', 'banka']);
const LOCATION_CUES = lex(['zila', 'jila', 'zilla', 'district', 'se', 'mein', 'me', 'जिला', 'जिले', 'से', 'में', 'ke', 'के', 'rehte', 'rahte', 'रहते', 'hoon', 'hun', 'हूं', 'ghar', 'घर']);
const VERB_BEFORE = lex(['ho', 'हो', 'chala', 'चला', 'chali', 'aa', 'आ', 'mar', 'beet', 'bit', 'kho']);
const SELF_CUES = lex(['mera', 'meri', 'mere', 'main', 'मेरा', 'मेरी', 'मेरे', 'मैं', 'my', 'i']);
const SPLITTERS = lex(['aur', 'and', 'और', 'tatha', 'तथा', 'phir']);
const FIRST = lex(['pehla', 'pehli', 'pahla', 'pahli', 'first', 'bada', 'badi', 'पहला', 'पहली', 'बड़ा', 'बड़ी', 'elder']);
const SECOND = lex(['dusra', 'dusri', 'doosra', 'doosri', 'second', 'chhota', 'chhoti', 'दूसरा', 'दूसरी', 'छोटा', 'छोटी', 'younger']);
/** Cues that a relation is an ADDITIONAL person, not a restatement of the family. */
const ADDITIVE = ['ek aur', 'aur ek', 'bhi', 'another', 'one more', 'also', 'एक और', 'और एक', 'भी', 'doosri', 'dusri', 'doosra', 'dusra', 'दूसरी', 'दूसरा'].map(normaliseText);
const IN_PROGRESS =['ban raha', 'ban rahi', 'apply kiya', 'apply kar diya', 'बन रहा', 'बन रही', 'aavedan kiya', 'in process'].map(normaliseText);

export const isRefusal = (text: string) => { const n = normaliseText(text); return L.REFUSAL_PHRASES.some((p) => hasPhrase(n, p)); };

export function extractRules(text: string, state: SessionState): Extraction {
  // Refusal first, on the raw text (before self-correction cleanup reads "rather" as "I mean"):
  // "I prefer not to answer" must skip the field, never become the name "Answer".
  if (isRefusal(text)) return extractRules('pata nahi', state);
  // Fillers out, self-corrections applied, length capped (spec 015 AC-1/2/4).
  const cleaned = cleanUtterance(text);
  const toks = tokenize(cleaned.text);
  const norm = toks.join(' ');
  const out: Extraction = { actions: [], side: null, affirm: false, deny: false, unsure: false, notes: [], greeting: false, otherService: false };
  if (!toks.length) return out;
  // Refusal first, before any field extraction: "I prefer not to answer" must skip the field, never become the name "Answer".
  const pending = state.pending?.questionId ?? null;
  const pq = (prefix: string) => pending !== null && pending.startsWith(prefix);
  // Self-corrected mid-answer ("Saumya, arre nahi, Shweta"): the reply says what was kept.
  if (cleaned.corrected || (pq('member_name:') && toks.slice(1, -1).some((t) => L.NEGATE.has(t)))) out.notes.push('self_corrected');
  const push = (a: Action) => out.actions.push(a);

  // ---- greeting (start of utterance only) ----
  out.greeting = L.GREETING_PHRASES.some((p) => norm === p || norm.startsWith(`${p} `));

  // "agar mere paas passbook nahi hai to kya karu?": what to do without a document (AC-32). Checked first:
  // "aadhaar nahi hai" here is a document, not the Aadhaar service. Nothing is recorded.
  const askDoc = phraseHits(toks, L.DOC_PHRASES)[0];
  if (askDoc && toks.some((t) => L.NEGATE.has(t) || L.LACK.has(t)) && L.WHAT_IF_PHRASES.some((p) => hasPhrase(norm, p))) {
    out.side = 'doc_help'; out.sideDoc = askDoc.value; return out;
  }

  // ---- other services: only ration cards are supported ----
  // Spec 001 AC-6a: before a workflow is chosen, "aadhaar card banwana" is the Aadhaar service, not a ration card.
  const askedOther = L.OTHER_SERVICE_PHRASES.some((p) => hasPhrase(norm, p)) || ((!state.workflow || pq('intent')) && toks.some((t) => L.AADHAAR.has(t)));
  out.otherService = askedOther && !toks.some((t) => L.RATION.has(t)) && (pq('intent') || toks.some((t) => L.REQUEST_CUES.has(t)));
  if (out.otherService) return out; // never extract household data from a request for another service

  // ---- yes / no / unsure ----
  out.unsure = L.UNSURE_PHRASES.some((p) => hasPhrase(norm, p));
  // "galat" while correcting an earlier answer is not a "no" to the current question.
  const fixing = toks.some((t) => L.FIX_WORDS.has(t));
  out.deny = !out.unsure && !(fixing && pending !== 'review') && toks.some((t) => L.NEGATE.has(t));
  out.affirm = !out.unsure && !out.deny && !(fixing && pending !== 'review') && toks.some((t) => L.AFFIRM.has(t));

  // ---- language ----
  if (L.TO_ENGLISH.some((p) => hasPhrase(norm, p))) push({ type: 'change_language', language: 'en' });
  else if (L.TO_HINDI.some((p) => hasPhrase(norm, p)) && (toks.length <= 4 || state.language === 'en')) push({ type: 'change_language', language: 'hi' });

  // ---- side questions ----
  for (const [topic, phrases] of L.SIDE_TOPICS) {
    if (phrases.some((p) => hasPhrase(norm, p))) { out.side = topic; break; }
  }
  // "Help" is for short asks ("madad", "kya karu?"); a full sentence with "kya karu" is a real question.
  if (out.side === 'help' && toks.length > 4) out.side = null;
  // "कौनसे-कौनसे सर्विसेस प्रोवाइड करते हैं": any question about services offered (word-based, so new spellings work).
  if (!out.side && toks.some((t) => L.SERVICE_WORDS.has(t)) && toks.some((t) => L.SERVICE_ASK.has(t)) && !toks.some((t) => L.RATION.has(t))) out.side = 'about';
  // "mera naam kya hai?" / "what is my age?": read back what we recorded; never store "kya" as a name.
  if (!out.side && toks.some((t) => L.QUESTION_WORDS.has(t)) && toks.some((t) => L.NAME_WORDS.has(t) || L.AGE_WORDS.has(t))
    && !findNumbers(toks, { allowDo: false }).length && !toks.some((t) => L.FIX_WORDS.has(t) || L.YOUR.has(t))) out.side = 'recall';
  // Never extract data from these ("what will you do with my information" is not "2 people").
  if (out.side && ['privacy', 'repeat', 'recall', 'about', 'submit', 'data', 'progress', 'doc_help', 'edit', 'result', 'app_cost', 'continue_later', 'voice_help', 'language'].includes(out.side)) return out;

  // ---- intent ----
  const hasRation = toks.some((t) => L.RATION.has(t)) || (pq('intent') && toks.some((t) => L.CARD.has(t)));
  if (L.ADD_MEMBER_PHRASES.some((p) => hasPhrase(norm, p))) {
    if (state.workflow !== 'new_ration_card' || pq('intent')) push({ type: 'set_intent', workflow: 'add_member', confidence: 0.8 });
  } else if (hasRation && toks.some((t) => L.NEW_CARD_CUES.has(t))) {
    if (state.workflow !== 'new_ration_card') push({ type: 'set_intent', workflow: 'new_ration_card', confidence: 0.9 });
  }
  if (pq('intent') && !out.actions.some((a) => a.type === 'set_intent')) {
    if (toks.some((t) => L.EXISTING_CARD_CUES.has(t))) push({ type: 'set_intent', workflow: 'add_member', confidence: 0.7 });
    else if (toks.some((t) => L.NEW_WORDS.has(t))) push({ type: 'set_intent', workflow: 'new_ration_card', confidence: 0.7 });
  }
  // Stay on purpose (spec 015 AC-24): at the opening question anything that isn't a ration card request is refused.
  // A recognised side question ("aap kaun se document lete ho") is answered as that, not as a capability or refusal.
  if ((pq('intent') || !state.workflow) && !out.actions.some((a) => a.type === 'set_intent') && !out.greeting && !out.side && !out.actions.some((a) => a.type === 'change_language')) {
    if (hasRation && toks.some((t) => L.RATION_OTHER.has(t))) { out.otherService = true; out.notes.push('other_ration_service'); return out; }
    if (L.CAPABILITY_PHRASES.some((p) => hasPhrase(norm, p)) || L.HELP_ONLY.has(norm)) { out.notes.push('capability'); return out; }
    if (!hasRation && toks.some((t) => L.REQUEST_CUES.has(t))) { out.otherService = true; return out; }
  }
  if (pq('add_member_switch')) {
    if (out.affirm || hasRation) push({ type: 'set_intent', workflow: 'new_ration_card', confidence: 0.9 });
    else if (out.deny) out.notes.push('add_member_declined');
  }

  // ---- district ----
  const dHits = phraseHits(toks, L.DISTRICT_PHRASES).filter((h) => {
    const phrase = toks.slice(h.start, h.end + 1).join(' ');
    if (!AMBIGUOUS_DISTRICTS.has(phrase)) return true;
    if (VERB_BEFORE.has(toks[h.start - 1] ?? '')) return false;
    return pq('district') || LOCATION_CUES.has(toks[h.start - 1] ?? '') || LOCATION_CUES.has(toks[h.end + 1] ?? '');
  });
  const chosenDistrict = dHits.find((h) => !negatedAfter(toks, h.end, h.start));
  if (chosenDistrict) push({ type: 'set_location', district: chosenDistrict.value });
  else if (pq('district') && !out.side && !out.actions.some((a) => a.type === 'change_language') && !out.greeting) out.notes.push('district_not_found');

  // ---- area type ----
  const areaHits = toks
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => L.RURAL.has(t) || L.URBAN.has(t))
    .filter(({ i }) => !negatedAfter(toks, i));
  if (areaHits.length) push({ type: 'set_location', areaType: L.RURAL.has(areaHits[0].t) ? 'rural' : 'urban' });

  // ---- relations ----
  const relHits = toks
    .map((t, i) => ({ entry: L.RELATION_TOKENS.get(t), i }))
    .filter((h): h is { entry: { relation: Relation; plural: boolean }; i: number } => !!h.entry);
  const nums = findNumbers(toks, { countableNext: L.COUNTABLE_NEXT, allowDo: isCountQuestion(pending) });
  const numberBefore = (i: number) => nums.find((n) => n.index === i - 1 || (n.index === i - 2 && !L.RELATION_TOKENS.has(toks[i - 1]) && !POSSESSIVE.has(toks[i - 1])));
  const hasAgeWord = toks.some((t) => L.AGE_WORDS.has(t));
  const hasNameWord = toks.some((t) => L.NAME_WORDS.has(t));
  const removing = toks.some((t) => L.REMOVE_WORDS.has(t)) || hasPhrase(norm, normaliseText('hata do'));
  const adding = toks.some((t) => L.ADD_WORDS.has(t));

  const listingContext = ['household_size', 'members_list', 'members_more', 'members_mismatch'].some((q) => pending === q)
    || (state.workflow === 'new_ration_card' && !state.membersListed && !!state.householdSize)
    // At a name/age question, "beta nahi hai, sirf ek beti hai" is about who the children are, not a name (AC-28).
    || (pq('member_') && relHits.some((h) => CHILD_RELS.has(h.entry.relation)) && toks.some((t) => ONLY.has(t) || L.NEGATE.has(t)));

  // Household size: "5 log", "paanch sadasya" anywhere; plain number when asked.
  const sizeHit = nums.find((n) => L.PEOPLE_NOUNS.has(toks[n.index + 1] ?? ''))
    // ...but "two children" / "do bachche" counts a relation, not the whole family.
    ?? (pending === 'household_size' || pending === 'members_mismatch' ? nums.find((n) => !negatedAfter(toks, n.index) && !relHits.some((h) => numberBefore(h.i) === n)) : undefined);

  // "no daughter" / "koi beti nahi": for family words an English "no" before also negates.
  const relNegated = (i: number) => negatedAfter(toks, i) || toks[i - 1] === 'no';
  let listed = false;
  if (relHits.length && !removing && !hasAgeWord && !hasNameWord && listingContext) {
    listed = true;
    const uncounted: Relation[] = [];
    let added = 0;
    // Mentioned count per relation in this utterance.
    const mentioned = new Map<Relation, number>();
    for (const h of relHits) {
      if (h.entry.relation === 'self' || relNegated(h.i)) continue;
      const n = numberBefore(h.i);
      const count = n ? n.value : h.entry.plural ? 0 : 1;
      if (count === 0) { uncounted.push(h.entry.relation); continue; }
      mentioned.set(h.entry.relation, (mentioned.get(h.entry.relation) ?? 0) + Math.min(count, 15));
    }
    // A family that was already listed and is now restated ("हम और मेरी पत्नी") is a correction:
    // reconcile to the restated list instead of appending duplicates. "ek aur beti" stays additive.
    const restating = state.membersListed && !ADDITIVE.some((p) => hasPhrase(norm, p));
    const others = state.members.filter((m) => m.relation !== 'self');
    const have = (r: Relation) => others.filter((m) => m.relation === r || (r === 'child' && (m.relation === 'son' || m.relation === 'daughter')));
    // "sirf ek beti": a son/daughter named in a restatement first turns an unnamed-type "child" into that relation.
    const generic = others.filter((m) => m.relation === 'child');
    for (const [relation, count] of mentioned) {
      if (!restating || (relation !== 'son' && relation !== 'daughter')) continue;
      const need = Math.max(0, count - have(relation).length);
      for (const m of generic.splice(0, need)) { push({ type: 'update_member', id: m.id, patch: { relation } }); mentioned.set(relation, mentioned.get(relation)! - 1); }
    }
    for (const [relation, count] of mentioned) {
      const toAdd = restating ? Math.max(0, count - have(relation).length) : count;
      for (let k = 0; k < toAdd; k++) push({ type: 'add_member', relation });
      added += toAdd;
      if (restating && have(relation).length > count) {
        // Drop the extras, unnamed (most recently added) first.
        const extras = [...have(relation)].sort((a, b) => Number(a.name !== null) - Number(b.name !== null) || Number(b.id.slice(1)) - Number(a.id.slice(1)));
        for (const m of extras.slice(0, have(relation).length - count)) push({ type: 'remove_member', id: m.id });
      }
    }
    // "sirf ek beti" / "only two kids": the children are exactly those named; extra children go (unnamed first).
    if (restating && toks.some((t) => ONLY.has(t))) {
      const childCount = [...mentioned].reduce((a, [r, c]) => a + (CHILD_RELS.has(r) ? c : 0), 0)
        + [...out.actions].filter((a) => a.type === 'update_member' && a.patch.relation && CHILD_RELS.has(a.patch.relation)).length;
      if (childCount > 0) {
        const converted = new Set(out.actions.flatMap((a) => (a.type === 'update_member' && a.patch.relation ? [a.id] : [])));
        const kids = others.filter((m) => CHILD_RELS.has(m.relation))
          .sort((a, b) => Number(converted.has(b.id)) - Number(converted.has(a.id)) || Number(b.name !== null) - Number(a.name !== null) || Number(a.id.slice(1)) - Number(b.id.slice(1)));
        for (const m of kids.slice(childCount)) push({ type: 'remove_member', id: m.id });
      }
    }
    // Full restatement with a total ("दो ही लोग हैं हम और मेरी पत्नी"): people not mentioned are dropped.
    const statedTotal = sizeHit?.value;
    if (restating && statedTotal !== undefined && uncounted.length === 0) {
      const mentionedTotal = 1 + [...mentioned.values()].reduce((a, b) => a + b, 0);
      if (mentionedTotal === statedTotal) {
        for (const m of others) {
          const covered = [...mentioned.keys()].some((r) => r === m.relation || (r === 'child' && (m.relation === 'son' || m.relation === 'daughter')));
          if (!covered) push({ type: 'remove_member', id: m.id });
        }
      }
    }
    // One unnumbered plural ("bachche") + known household size: infer the count.
    const sizeKnown = sizeHit?.value ?? state.householdSize;
    const existing = state.members.filter((m) => m.relation !== 'self').length;
    if (uncounted.length === 1 && sizeKnown) {
      const inferred = sizeKnown - 1 - existing - added;
      if (inferred >= 1) {
        for (let k = 0; k < inferred; k++) push({ type: 'add_member', relation: uncounted[0] });
        uncounted.length = 0;
      }
    }
    if (uncounted.length) push({ type: 'set_uncounted_groups', relations: uncounted });
    push({ type: 'set_members_listed' });
    if (!sizeHit && !state.householdSize && pending === 'household_size') {
      push({ type: 'set_household_size', count: 1 + existing + added });
    }
  }
  if (sizeHit && sizeHit.value >= 1 && sizeHit.value <= 30) push({ type: 'set_household_size', count: sizeHit.value });
  else if (sizeHit) out.notes.push('size_out_of_range');

  if (!listed && pending === 'members_list' && !out.actions.some((a) => a.type === 'set_location' || a.type === 'set_category') && (out.deny || hasPhrase(norm, normaliseText('sirf main')) || hasPhrase(norm, normaliseText('akela')))) {
    push({ type: 'set_members_listed' }); // lives alone
  }

  // Count for an unnumbered group: "Kitne bachche?" → "teen"
  if (pq('group_count:')) {
    const relation = pending!.split(':')[1] as Relation;
    const n = nums.find((x) => !negatedAfter(toks, x.index));
    if (n && n.value >= 1 && n.value <= 15) {
      for (let k = 0; k < n.value; k++) push({ type: 'add_member', relation });
      push({ type: 'set_uncounted_groups', relations: state.uncountedGroups.filter((r) => r !== relation) });
    }
  }

  // Remove: "beti ko hata do", "Sunita ko hatao"
  if (removing && state.members.length) {
    const target = resolveMembers(toks, state.members, relHits.map((h) => h.i))[0];
    if (target && target.relation !== 'self') push({ type: 'remove_member', id: target.id });
  }

  // Add after listing: "ek aur bachcha hai", "maa bhi saath rehti hain"
  if (!listed && !removing && adding && relHits.length && !hasAgeWord && !hasNameWord && state.membersListed) {
    for (const h of relHits) {
      if (h.entry.relation === 'self' || relNegated(h.i)) continue;
      const n = numberBefore(h.i);
      const count = n ? Math.min(n.value, 10) : 1;
      for (let k = 0; k < count; k++) push({ type: 'add_member', relation: h.entry.relation });
    }
    if (state.householdSize) push({ type: 'set_household_size', count: Math.min(30, state.householdSize + relHits.length) });
  }

  if (pending === 'members_more' && !listed) {
    if (relHits.length && !removing) {
      for (const h of relHits) if (h.entry.relation !== 'self') push({ type: 'add_member', relation: h.entry.relation });
    } else if (out.deny || out.unsure) {
      push({ type: 'set_household_size', count: Math.max(1, state.members.length) });
    }
  }
  if (pending === 'members_mismatch' && !sizeHit && !listed && (out.deny || out.affirm)) {
    // "No" = the list is right; "Yes" = there are more people → ask who.
    if (out.deny) push({ type: 'set_household_size', count: Math.max(1, state.members.length) });
    else out.notes.push('mismatch_more');
  }

  // ---- member updates by reference: "patni ki umar 32", "beti ka naam Pooja" ----
  const updatedIds = new Set<string>();
  // "my wife… she is 32": a number after a relation or pronoun, with no people noun after it, is an age.
  const impliedAge = (seg: string[]) => {
    const ref = seg.findIndex((t) => L.RELATION_TOKENS.has(t) || L.PRONOUNS.has(t) || (SELF_SUBJECT.has(t) && seg.some((x) => I_AM.has(x))));
    return ref >= 0 && findNumbers(seg, {}).some((n) => n.index > ref && n.value >= 1 && n.value <= 115 && !L.COUNTABLE_NEXT.has(seg[n.index + 1] ?? ''));
  };
  if (!removing && (hasAgeWord || hasNameWord || (!isCountQuestion(pending) && splitSegments(toks).some(impliedAge)))) {
    for (const seg of splitSegments(toks)) {
      const segNums = findNumbers(seg, { allowDo: true, countableNext: L.COUNTABLE_NEXT });
      const segRelIdx = seg.map((t, i) => (L.RELATION_TOKENS.has(t) ? i : -1)).filter((i) => i >= 0);
      let target: Member | undefined = resolveMembers(seg, state.members, segRelIdx)[0];
      if (!target && seg.some((t) => SELF_CUES.has(t) || SELF_SUBJECT.has(t))) target = state.members.find((m) => m.relation === 'self');
      if (!target && seg.some((t) => L.PRONOUNS.has(t))) {
        // "unka naam X" while a name is asked = the person being asked about; "uski umar" = the one before.
        const asked = pq('member_name:') && seg.some((t) => L.NAME_WORDS.has(t)) ? state.members.find((m) => m.id === pending!.split(':')[1]) : undefined;
        target = asked ?? pronounTarget(state, seg);
      }
      if (!target && pq('member_') && seg.some((t) => L.FIX_WORDS.has(t))) target = state.members.find((m) => m.id === pending!.split(':')[1]);
      if (!target) continue;
      const patch: { age?: number | null; name?: string | null } = {};
      if (seg.some((t) => L.AGE_WORDS.has(t)) || impliedAge(seg)) {
        const n = segNums.find((x) => !negatedAfter(seg, x.index));
        if (n && n.value <= 120) patch.age = n.value;
        else if (n) out.notes.push('age_out_of_range');
      }
      const ni = seg.findIndex((t) => L.NAME_WORDS.has(t));
      if (ni >= 0) {
        const name = readName(seg.slice(ni + 1).filter((t) => !L.RELATION_TOKENS.has(t)));
        if (name) patch.name = name;
      }
      if (!Object.keys(patch).length && seg.some((t) => L.FIX_WORDS.has(t))) {
        if (ni >= 0) patch.name = null;
        else if (seg.some((t) => L.AGE_WORDS.has(t))) patch.age = null;
      }
      if (Object.keys(patch).length) {
        push({ type: 'update_member', id: target.id, patch });
        updatedIds.add(target.id);
      }
    }
  }

  // ---- pending member detail answers ----
  if (pq('member_name:') && !out.side && !listed) {
    const id = pending!.split(':')[1];
    if (!updatedIds.has(id) && !out.actions.some((a) => a.type === 'update_member' || a.type === 'set_location' || a.type === 'remove_member' || a.type === 'add_member' || a.type === 'change_language' || a.type === 'set_household_size')) {
      const selfIntro = SELF_SUBJECT.has(toks[0] ?? '') && I_AM.has(toks[1] ?? '') ? 2 : toks[0] === 'my' && toks[1] === 'name' && toks[2] === 'is' ? 3 : 0;
      const self = state.members.find((m) => m.relation === 'self');
      if (out.unsure) push({ type: 'update_member', id, patch: { name: '' } });
      else if (selfIntro && self && self.id !== id) {
        const name = readName(toks.slice(selfIntro));
        if (name) { push({ type: 'update_member', id: self.id, patch: { name } }); out.notes.push('self_named'); }
      } else {
        const candidate = toks.slice(selfIntro).filter((t) => !L.RELATION_TOKENS.has(t) && !L.AGE_WORDS.has(t) && !/^\d+$/.test(t) && !L.AFFIRM.has(t)); // readName drops "no" words and keeps what follows the last one
        const name = readName(candidate);
        const age = findNumbers(toks, { allowDo: false }).find((n) => n.value <= 120);
        if (name) push({ type: 'update_member', id, patch: age ? { name, age: age.value } : { name } });
      }
    }
  }
  if (pq('member_age:') && !out.side) {
    const id = pending!.split(':')[1];
    if (!updatedIds.has(id)) {
      const n = nums.find((x) => !negatedAfter(toks, x.index));
      if (out.unsure && !n) push({ type: 'update_member', id, patch: { age: AGE_UNKNOWN } });
      else if (n && n.value <= 120) push({ type: 'update_member', id, patch: { age: n.value } });
      else if (n) out.notes.push('age_out_of_range');
    }
  }

  // ---- category ----
  if (pending === 'category' || toks.some((t) => L.CATEGORY_CUES.has(t))) {
    const c = phraseHits(toks, L.CATEGORY_PHRASES).find((h) => !negatedAfter(toks, h.end, h.start));
    if (c && !(c.value === 'bc_ebc' && toks[c.start] === 'caste')) push({ type: 'set_category', value: c.value });
  }

  // ---- name already on another card ----
  const otherData = updatedIds.size > 0 || out.actions.some((a) => a.type === 'set_location' || a.type === 'remove_member' || a.type === 'add_member' || a.type === 'set_category');
  if ((pending === 'other_card' || pending === 'other_card_who') && !otherData) {
    const refs = resolveMembers(toks, state.members, relHits.map((h) => h.i), true);
    if (pending === 'other_card') {
      if (out.unsure) push({ type: 'set_other_card', value: 'unknown' });
      else if (out.deny && !refs.length) push({ type: 'set_other_card', value: 'no' });
      else if (out.affirm || refs.length) push({ type: 'set_other_card', value: 'yes' });
    } else if (refs.length || out.deny || out.unsure) {
      push({ type: 'set_other_card_who_asked' });
    }
    for (const m of refs) push({ type: 'update_member', id: m.id, patch: { onAnotherCard: 'yes' } });
  }

  // ---- documents (readiness only) ----
  if (state.workflow === 'new_ration_card') extractDocuments(toks, norm, state, out, otherData);

  // ---- corrections: "district galat hai", "before that", "that's wrong" → reopen a question ----
  const goBack = L.BACK_PHRASES.some((p) => hasPhrase(norm, p));
  if ((fixing || goBack) && pending !== 'review' && !out.side && !out.actions.some((a) => a.type !== 'change_language')) {
    const docHit = phraseHits(toks, L.DOC_PHRASES)[0];
    const field = dHits.length ? 'district'
      : docHit ? `doc:${docHit.value}`
      : phraseHits(toks, L.FIELD_PHRASES)[0]?.value ?? null;
    const prev = state.history.filter((q) => q !== pending).at(-1) ?? null;
    const target = field ?? prev;
    if (target && REOPENABLE.test(target)) push({ type: 'reopen_question', questionId: target });
  }

  // ---- review ----
  if (pending === 'review' && out.affirm && out.actions.length === 0 && !out.side) push({ type: 'confirm_review' });

  return out;
}

function extractDocuments(toks: string[], norm: string, state: SessionState, out: Extraction, otherData: boolean) {
  const pending = state.pending?.questionId ?? '';
  const required = requiredDocIds(state);
  const docHits = phraseHits(toks, L.DOC_PHRASES).filter((h) => required.includes(h.value) || h.value === 'caste_certificate');
  const statusFor = (h: Hit<string>): 'available' | 'missing' | 'unconfirmed' => {
    const after = toks.slice(h.end + 1, h.end + 4);
    const nextHit = docHits.find((x) => x.start > h.end);
    const span = nextHit ? toks.slice(h.end + 1, nextHit.start) : after;
    if (IN_PROGRESS.some((p) => hasPhrase(span.join(' '), p))) return 'unconfirmed';
    if (span.some((t) => L.NEGATE.has(t))) return 'missing';
    // English puts it before: "I don't have the passbook", "no passbook", "without a passbook".
    const at = (docHits.find((x) => x.value === h.value) ?? h).start; // "bank passbook": from the document's first word
    const before = toks.slice(Math.max(0, at - 4), at);
    if (before.some((t) => L.LACK.has(t)) || ['no', 'not'].includes(toks[at - 1] ?? '') || (['a', 'an', 'the', 'any'].includes(toks[at - 1] ?? '') && ['no', 'not'].includes(toks[at - 2] ?? ''))) return 'missing';
    return 'available';
  };
  const set = (docId: string, status: 'available' | 'missing' | 'unconfirmed') =>
    out.actions.push({ type: 'set_document_status', docId, status });

  if (pending.startsWith('doc:')) {
    const current = pending.slice(4);
    const all = toks.some((t) => L.ALL_WORDS.has(t));
    if (all && !hasPhrase(norm, normaliseText('sab nahi')) && !hasPhrase(norm, normaliseText('kuch nahi'))) {
      for (const d of required) if (!state.documents[d]) set(d, 'available');
    }
    if (hasPhrase(norm, normaliseText('kuch nahi')) || hasPhrase(norm, normaliseText('koi nahi')) || hasPhrase(norm, normaliseText('nothing'))) {
      for (const d of required) if (!state.documents[d]) set(d, 'missing');
    }
    for (const h of docHits) set(h.value, statusFor(h));
    if (!all && !docHits.length && !otherData) {
      if (IN_PROGRESS.some((p) => hasPhrase(norm, p)) || out.unsure) set(current, 'unconfirmed');
      else if (out.deny) set(current, 'missing');
      else if (out.affirm) set(current, 'available');
    }
    return;
  }
  // Outside the documents step: only explicit "<doc> hai / nahi hai".
  for (const h of docHits) {
    const after = toks.slice(h.end + 1, h.end + 4);
    if (after.some((t) => L.NEGATE.has(t) || t === 'hai' || t === 'है' || t === 'hain')) set(h.value, statusFor(h));
  }
}

const REOPENABLE = /^(district|area_type|household_size|category|other_card|other_card_who|doc:.+|member_name:m\d+|member_age:m\d+)$/;

/** Member the user last talked about: same one while their age is asked, else the one before the current question. */
function previousMember(state: SessionState): Member | undefined {
  const [q, id] = (state.pending?.questionId ?? '').split(':');
  if (q === 'member_age') return state.members.find((m) => m.id === id);
  const i = q === 'member_name' ? state.members.findIndex((m) => m.id === id) : state.members.length;
  return i > 0 ? state.members[i - 1] : undefined;
}

const FEMALE_RELATIONS = new Set<Relation>(['wife', 'daughter', 'mother', 'sister', 'daughter_in_law', 'mother_in_law', 'granddaughter', 'grandmother']);
/** Who "she/he/wo" means: the member being asked about, else the last one discussed, matching the pronoun's gender. */
function pronounTarget(state: SessionState, seg: string[]): Member | undefined {
  const g = seg.some((t) => L.FEMALE_PRONOUNS.has(t)) ? 'f' : seg.some((t) => L.MALE_PRONOUNS.has(t)) ? 'm' : null;
  const fits = (m: Member) => m.relation !== 'self' && (g === null || m.relation === 'child' || (g === 'f') === FEMALE_RELATIONS.has(m.relation));
  const prev = previousMember(state);
  if (prev && fits(prev)) return prev;
  const until = prev ? state.members.indexOf(prev) : state.members.length;
  return [...state.members.slice(0, until)].reverse().find(fits);
}

function isCountQuestion(pending: string | null) {
  return pending === 'household_size' || pending === 'members_mismatch' || (pending ?? '').startsWith('group_count:') || (pending ?? '').startsWith('member_age:');
}

function splitSegments(toks: string[]): string[][] {
  const segs: string[][] = [[]];
  for (const [i, t] of toks.entries()) {
    if (SPLITTERS.has(t) && !L.OTHER_BEFORE.has(toks[i - 1] ?? '')) segs.push([]);
    else segs[segs.length - 1].push(t);
  }
  return segs.filter((s) => s.length);
}

/** Members referred to by name or relation (with "pehla/dusra" ordinals). */
function resolveMembers(toks: string[], members: Member[], relIdx: number[], all = false): Member[] {
  const found: Member[] = [];
  // Buttons refer to members by stable id ("m3 ko hata do").
  for (const t of toks) { const m = /^m\d+$/.test(t) ? members.find((x) => x.id === t) : undefined; if (m) found.push(m); }
  for (const m of members) {
    if (!m.name) continue;
    const nameToks = m.name.split(' ').map(normaliseText);
    if (nameToks.length && toks.includes(nameToks[0])) found.push(m);
  }
  for (const i of relIdx) {
    const rel = L.RELATION_TOKENS.get(toks[i])!.relation;
    const same = members.filter((m) => m.relation === rel || (rel === 'child' && (m.relation === 'son' || m.relation === 'daughter')));
    if (!same.length) continue;
    if (all && L.RELATION_TOKENS.get(toks[i])!.plural) { found.push(...same); continue; }
    const near = toks.slice(Math.max(0, i - 2), i + 2);
    const pick = near.some((t) => SECOND.has(t)) ? same[1] ?? same[0] : near.some((t) => FIRST.has(t)) ? same[0] : same[0];
    found.push(pick);
  }
  return [...new Map(found.map((m) => [m.id, m])).values()];
}

function readName(tokens: string[]): string | null {
  // "Saumya nahi, Shweta": the name after the last "no" wins.
  const lastNo = tokens.map((t, i) => (L.NEGATE.has(t) ? i : -1)).filter((i) => i >= 0 && i < tokens.length - 1).pop();
  if (lastNo !== undefined && lastNo > 0) tokens = tokens.slice(lastNo + 1);
  const words = tokens.filter((t) => !L.NAME_FILLERS.has(t) && !L.QUESTION_WORDS.has(t) && !L.AGE_WORDS.has(t) && !L.NEGATE.has(t) && findNumbers([t], { allowDo: true }).length === 0 && /^[a-z\u0900-\u097F]+$/.test(t));
  if (tokens.some((t) => L.CARD.has(t) || L.RATION.has(t))) return null; // "naam purane card par hai" is not a name
  if (words.length < 1 || words.length > 4) return null;
  if (words.every((w) => w.length < 2)) return null;
  return titleCase(words);
}
