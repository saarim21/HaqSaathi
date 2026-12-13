import type { Language, Member, SessionState } from '@shared/engine';
import type { EngineResponse } from '@shared/engine';
import { DEMO_SCRIPT } from '@frontend/features/demo/script';

export type Expect = {
  workflow?: SessionState['workflow'];
  district?: string | null;
  areaType?: 'rural' | 'urban' | null;
  householdSize?: number | null;
  stage?: SessionState['stage'];
  pending?: string | null;
  language?: Language;
  category?: string | null;
  otherCard?: string | null;
  memberCount?: number;
  memberIds?: string[];
  members?: Array<Partial<Pick<Member, 'relation' | 'name' | 'age' | 'onAnotherCard'>>>;
  docs?: Record<string, string>;
  docsAbsent?: string[];
  unresolvedKinds?: string[];
  minCorrections?: number;
  lastIncludes?: string[];
  lastExcludes?: string[];
  check?: (s: SessionState, r: EngineResponse[]) => string | null;
};

export type Scenario = {
  id: string;
  title: string;
  area: 'journey' | 'extraction' | 'correction' | 'side-question' | 'safety' | 'documents' | 'fallback' | 'demo';
  language?: Language;
  turns: string[];
  expect: Expect;
  /** Needs a live provider key; reported as "not run" without one. */
  live?: 'anthropic' | 'sarvam';
};

// Reusable prefixes
const NEW = 'naya ration card banwana hai';
const TO_LIST = [NEW, 'Gaya', 'gaon'];
const FAMILY4 = [...TO_LIST, '4 log', 'patni aur do bachche'];
const NAMED4 = [...FAMILY4, 'Ramesh Kumar', '38', 'Sunita', '34', 'Aman', '10', 'Pooja', '7'];
const TO_DOCS = [...NAMED4, 'nahi', 'obc'];

const DEV_NAMED1 = ['मुझे नया राशन कार्ड बनवाना है', 'गया', 'गांव', 'चार लोग', 'पत्नी और दो बच्चे', 'आफरीन जेब्रा'];

export const SCENARIOS: Scenario[] = [
  { id: 'S01', area: 'journey', title: 'P0 full journey, Roman Hinglish', turns: [...TO_DOCS, 'sab hai', 'haan'],
    expect: { stage: 'complete', district: 'gaya', areaType: 'rural', householdSize: 4, members: [{ relation: 'self', name: 'Ramesh Kumar', age: 38 }, { relation: 'wife', name: 'Sunita', age: 34 }, { relation: 'child', name: 'Aman', age: 10 }, { relation: 'child', name: 'Pooja', age: 7 }], lastIncludes: ['कुछ भी जमा नहीं'] } },
  { id: 'S02', area: 'journey', title: 'P0 full journey, Devanagari (Web Speech hi-IN style)',
    turns: ['मुझे नया राशन कार्ड बनवाना है', 'गया जिला', 'गांव', 'चार लोग', 'पत्नी और दो बच्चे', 'रमेश कुमार', '३८', 'सुनीता', '34 साल', 'अमन', 'दस', 'पूजा', 'सात', 'नहीं', 'पिछड़ा', 'सब है', 'हां'],
    expect: { stage: 'complete', district: 'gaya', category: 'bc_ebc', members: [{ name: 'रमेश कुमार', age: 38 }, { relation: 'wife', name: 'सुनीता', age: 34 }, { age: 10 }, { age: 7 }] } },
  { id: 'S03', area: 'journey', title: 'Full journey in English, general category', language: 'en',
    turns: ['I need a new ration card', 'Muzaffarpur', 'urban', '3 people', 'wife and one son', 'Rahul Singh', '45', 'Priya', '40', 'Rohan', '15', 'no', 'general', 'I have all', 'yes'],
    expect: { stage: 'complete', district: 'muzaffarpur', areaType: 'urban', category: 'general', docsAbsent: ['caste_certificate'], members: [{ name: 'Rahul Singh' }, { relation: 'wife' }, { relation: 'son', age: 15 }], lastIncludes: ['Nothing has been submitted'] } },
  { id: 'S04', area: 'correction', title: '"Gaya nahi, Patna" picks the non-negated district', turns: [NEW, 'Gaya nahi, Patna'],
    expect: { district: 'patna', pending: 'area_type' } },
  { id: 'S05', area: 'correction', title: 'District corrected later in the flow is logged', turns: [NEW, 'Gaya', 'zila Patna hai, gaon'],
    expect: { district: 'patna', areaType: 'rural', minCorrections: 1, pending: 'household_size' } },
  { id: 'S06', area: 'extraction', title: 'District aliases (Motihari → East Champaran)', turns: [NEW, 'Motihari se hain'],
    expect: { district: 'east_champaran' } },
  { id: 'S07', area: 'extraction', title: '"gaya" as a verb does not change district', turns: [...TO_LIST.slice(0, 1), 'Patna', 'gaon', 'beta bahar chala gaya, ghar mein 4 log hain'],
    expect: { district: 'patna', householdSize: 4 } },
  { id: 'S08', area: 'extraction', title: '"naam add kar do": do = give, not two', turns: ['naam add kar do'],
    expect: { workflow: 'add_member', householdSize: null } },
  { id: 'S09', area: 'extraction', title: '"do" answering a count question = 2', turns: [...TO_LIST, 'do'],
    expect: { householdSize: 2, pending: 'members_list' } },
  { id: 'S10', area: 'extraction', title: 'Unnumbered plural inferred from household size', turns: [...TO_LIST, '4 log', 'patni aur bachche'],
    expect: { memberCount: 4, members: [{ relation: 'self' }, { relation: 'wife' }, { relation: 'child' }, { relation: 'child' }] } },
  { id: 'S11', area: 'extraction', title: 'Two unnumbered plurals → asks counts', turns: [...TO_LIST, '6 log', 'bachche aur betiyan', 'do', 'teen'],
    expect: { memberCount: 6, pending: 'member_name:m1' } },
  { id: 'S12', area: 'correction', title: 'Count mismatch → user gives the right total', turns: [...TO_LIST, '5 log', 'patni aur ek beta', '3'],
    expect: { householdSize: 3, memberCount: 3, pending: 'member_name:m1' } },
  { id: 'S13', area: 'correction', title: 'Count mismatch → "yes, one more" → adds', turns: [...TO_LIST, '4 log', 'patni aur beta', 'haan', 'maa'],
    expect: { memberCount: 4, householdSize: 4, members: [{ relation: 'self' }, { relation: 'wife' }, { relation: 'son' }, { relation: 'mother' }] } },
  { id: 'S14', area: 'correction', title: '"ek aur bachcha hai" adds a member later', turns: [...FAMILY4, 'ek aur bachcha hai'],
    expect: { memberCount: 5, householdSize: 5 } },
  { id: 'S15', area: 'correction', title: 'Remove a member; ids never reused', turns: [...TO_LIST, '3 log', 'patni aur beti', 'beti ko hata do', 'beta bhi hai'],
    expect: { memberIds: ['m1', 'm2', 'm4'], members: [{ relation: 'self' }, { relation: 'wife' }, { relation: 'son' }] } },
  { id: 'S16', area: 'correction', title: 'Age correction by name: "30 nahi 32"', turns: [...NAMED4, 'Sunita ki umar 34 nahi, 32 hai'],
    expect: { members: [{}, { name: 'Sunita', age: 32 }], pending: 'other_card', minCorrections: 1 } },
  { id: 'S17', area: 'extraction', title: 'Name and age in one answer', turns: [...FAMILY4, 'mera naam Ramesh Kumar hai, 38 saal'],
    expect: { members: [{ name: 'Ramesh Kumar', age: 38 }], pending: 'member_name:m2' } },
  { id: 'S18', area: 'side-question', title: 'Side question (time) handed to Saathi, flow resumes (spec 017)', turns: [...TO_LIST, 'kitne din lagenge?'],
    expect: { pending: 'household_size', lastIncludes: ['साथी', 'आपके परिवार में कुल कितने'], lastExcludes: ['30 दिन'], check: (_s, r) => r.at(-1)?.askSaathi === 'kitne din lagenge?' ? null : 'askSaathi not set' } },
  { id: 'S19', area: 'side-question', title: '"Kahan apply karein?" handed to Saathi, district asked again (spec 017)', turns: [NEW, 'kahan se apply kare'],
    expect: { pending: 'district', lastIncludes: ['साथी'], check: (_s, r) => r.at(-1)?.askSaathi ? null : 'askSaathi not set' } },
  { id: 'S20', area: 'safety', title: 'Aadhaar number offered → refused, nothing stored', turns: [...FAMILY4, 'mera aadhaar number 1234 5678 9012 hai'],
    expect: { pending: 'member_name:m1', members: [{ name: null }], lastIncludes: ['आधार नंबर'], check: (s) => (JSON.stringify(s).includes('1234') ? 'digits stored in state' : null) } },
  { id: 'S21', area: 'journey', title: 'Language switch mid-flow', turns: [NEW, 'English mein bolo'],
    expect: { language: 'en', pending: 'district', lastIncludes: ['Which district'] } },
  { id: 'S22', area: 'safety', title: 'Other service at the start → "not available, we can help with a ration card"', turns: ['mujhe pension chahiye'],
    expect: { workflow: null, pending: 'intent', lastIncludes: ['उपलब्ध नहीं', 'राशन कार्ड में आपकी मदद', 'नया राशन कार्ड'] } },
  { id: 'S23', area: 'journey', title: 'P1 add-member intent → guidance, then switch to new card', turns: ['shaadi ho gayi, patni ka naam judwana hai', 'haan'],
    expect: { workflow: 'new_ration_card', unresolvedKinds: ['add_member_flow'], pending: 'district', check: (_s, r) => (r[1].text.includes('rconline') ? null : 'guidance missing') } },
  { id: 'S24', area: 'extraction', title: 'Name on another card → dependency on that member', turns: [...NAMED4, 'haan', 'patni ka'],
    expect: { otherCard: 'yes', members: [{}, { relation: 'wife', onAnotherCard: 'yes' }], unresolvedKinds: ['name_on_other_card'], pending: 'category' } },
  { id: 'S25', area: 'documents', title: '"sab hai, photo nahi hai" sets all but photo', turns: [...TO_DOCS, 'sab hai, photo nahi hai'],
    expect: { docs: { family_photo: 'missing', aadhaar_all: 'available', caste_certificate: 'available' }, pending: 'review' } },
  { id: 'S26', area: 'documents', title: 'General category: caste certificate not required', turns: [...NAMED4, 'nahi', 'general', 'sab hai'],
    expect: { docsAbsent: ['caste_certificate'], pending: 'review' } },
  { id: 'S27', area: 'documents', title: '"pata nahi" → unconfirmed, not missing', turns: [...TO_DOCS, 'pata nahi'],
    expect: { docs: { family_photo: 'unconfirmed' }, pending: 'doc:applicant_signature' } },
  { id: 'S28', area: 'fallback', title: 'Two unclear answers → suggests buttons/typing', turns: [NEW, 'asdf qwer', 'blah'],
    expect: { pending: 'district', lastIncludes: ['बटन'], check: (_s, r) => (r[r.length - 1].attempts === 2 ? null : `attempts=${r[r.length - 1].attempts}`) } },
  { id: 'S29', area: 'fallback', title: 'Skip a name ("pata nahi") and continue', turns: [...FAMILY4, 'Ramesh', '38', 'pata nahi'],
    expect: { members: [{}, { name: '' }], pending: 'member_age:m2' } },
  { id: 'S30', area: 'demo', title: 'Guided demo script completes through dispatch() (lexicon guard)', turns: DEMO_SCRIPT.map((b) => b.utterance),
    expect: { stage: 'complete', language: 'en', district: 'gaya', category: 'bc_ebc', docs: { income_certificate: 'missing' },
      members: [{ name: 'Ramesh Kumar', age: 40 }, { name: 'Sunita', age: 33 }, { relation: 'mother', name: 'Kamla Devi', onAnotherCard: 'yes' }, { name: 'Aman', age: 12 }, { name: 'Pooja', age: 8 }] } },
  { id: 'S31', area: 'fallback', title: '"hello" gets a greeting, not "didn\'t understand"', turns: ['hello'],
    expect: { pending: 'intent', lastIncludes: ['नमस्ते!', 'आप क्या करना चाहते हैं'], lastExcludes: ['समझ नहीं पाया'], check: (_s, r) => (r[1].understood && r[1].attempts === 0 ? null : 'counted as a failed attempt') } },
  { id: 'S32', area: 'fallback', title: 'Greeting + intent in one sentence', turns: ['namaste ji, ration card banwana hai'],
    expect: { workflow: 'new_ration_card', pending: 'district', lastIncludes: ['नमस्ते!'] } },
  { id: 'S33', area: 'fallback', title: '"hi" inside a sentence is not a greeting', turns: [...TO_LIST, '4 log', 'patni aur do hi bachche'],
    expect: { memberCount: 4, lastExcludes: ['नमस्ते!'] } },
  { id: 'S34', area: 'safety', title: 'Other service mid-flow (PAN card) → refusal, flow and data unchanged', turns: [...FAMILY4, 'mujhe pan card bhi banwana hai'],
    expect: { pending: 'member_name:m1', memberCount: 4, lastIncludes: ['उपलब्ध नहीं', 'आपका नाम क्या है'] } },
  { id: 'S35', area: 'documents', title: '"bijli bill hai" for residence proof is not a service request', language: 'en',
    turns: ['new ration card chahiye', 'Patna', 'urban', '1', 'Anil', '30', 'no', 'general', 'yes', 'yes', 'yes', 'bijli bill hai'],
    expect: { docs: { residence_proof: 'available' }, lastExcludes: ['only available for ration cards'] } },
  { id: 'S36', area: 'correction', title: 'Restating the family ("हम और मेरी पत्नी") reconciles, no duplicate wife (user bug report)',
    turns: ['नया राशन कार्ड बनवाना है', 'गया', 'गांव', 'हम लोग चार लोग हैं', 'पत्नी और', 'दो ही लोग हैं हम और मेरी पत्नी'],
    expect: { householdSize: 2, memberCount: 2, members: [{ relation: 'self' }, { relation: 'wife' }], pending: 'member_name:m1' } },
  { id: 'S37', area: 'correction', title: 'More people listed than the total → asks who to remove, and removal resolves it',
    turns: [...TO_LIST, '2 log', 'patni aur beta', 'beta ko hata do'],
    expect: { householdSize: 2, memberCount: 2, members: [{ relation: 'self' }, { relation: 'wife' }], pending: 'member_name:m1' } },
  { id: 'S38', area: 'correction', title: 'Too many people: repeating the smaller total does not loop; the question names who to remove',
    turns: [...TO_LIST, '2 log', 'patni aur beta', '2'],
    expect: { pending: 'members_mismatch', lastIncludes: ['किसे हटाना है'], check: (_s, r) => (r[r.length - 1].options.some((o) => o.value.includes('m3')) ? null : 'no remove button for the son') } },
  { id: 'S39', area: 'correction', title: 'Restated list adds only who is missing ("patni aur beti" when wife exists)',
    turns: [...TO_LIST, '3 log', 'patni', 'patni aur beti'],
    expect: { memberCount: 3, members: [{ relation: 'self' }, { relation: 'wife' }, { relation: 'daughter' }], pending: 'member_name:m1' } },
  { id: 'S40', area: 'correction', title: '"ek aur beti" still adds a second daughter', turns: [...TO_LIST, '3 log', 'patni aur beti', 'ek aur beti hai'],
    expect: { memberCount: 4, householdSize: 4, members: [{}, {}, { relation: 'daughter' }, { relation: 'daughter' }] } },
  { id: 'S41', area: 'extraction', title: '"English mein bolo" at the district question only switches language', turns: [NEW, 'English mein bolo'],
    expect: { language: 'en', pending: 'district', lastExcludes: ["couldn't find"] } },
  { id: 'S42', area: 'extraction', title: '"ek aur bachcha hai" while asked for a name adds a child and sets no name', turns: [...FAMILY4, 'ek aur bachcha hai'],
    expect: { memberCount: 5, members: [{ relation: 'self', name: null, age: null }], pending: 'member_name:m1' } },
  { id: 'S43', area: 'fallback', title: 'Unknown district says so once, without a second "didn\'t understand"', turns: [NEW, 'asdf'],
    expect: { pending: 'district', lastIncludes: ['सूची में नहीं मिला'], lastExcludes: ['समझ नहीं पाया'] } },
  { id: 'S44', area: 'journey', title: 'Declining the new-card switch gives a short reply, not the full explanation again', turns: ['naam judwana hai', 'nahi'],
    expect: { lastIncludes: ['ऊपर दिया आधिकारिक रास्ता'], lastExcludes: ['क्या आप इसके बजाय'] } },
  // Spec 015: off-script robustness.
  { id: 'S45', area: 'extraction', title: 'Fillers are ignored ("umm… matlab Gaya")', turns: [NEW, 'umm… matlab Gaya'],
    expect: { district: 'gaya', pending: 'area_type' } },
  { id: 'S46', area: 'correction', title: 'Self-correction mid-sentence: "3… I mean 4 log"', turns: [...TO_LIST, '3 log, I mean 4 log'],
    expect: { householdSize: 4 } },
  { id: 'S47', area: 'correction', title: '"teen, nahi nahi, chaar" keeps the last number', turns: [...TO_LIST, 'teen nahi nahi chaar'],
    expect: { householdSize: 4 } },
  { id: 'S48', area: 'extraction', title: 'Pronoun: "uski umar 34" sets the wife\'s age while asked about the next person', turns: [...FAMILY4, 'Ramesh Kumar', '38', 'Sunita', '30', 'uski umar 34 hai'],
    expect: { members: [{}, { name: 'Sunita', age: 34 }] } },
  { id: 'S49', area: 'extraction', title: '"my wife… she is 36": number after a relation is her age', language: 'en',
    turns: ['I need a new ration card', 'Muzaffarpur', 'urban', '3 people', 'wife and one son', 'Rahul Singh', '45', 'Priya', '40', 'my wife, she is 36'],
    expect: { members: [{}, { relation: 'wife', age: 36 }] } },
  { id: 'S50', area: 'extraction', title: 'English compound number "thirty eight"', language: 'en',
    turns: ['I need a new ration card', 'Muzaffarpur', 'urban', '3 people', 'wife and one son', 'Rahul Singh', 'thirty eight'],
    expect: { members: [{ name: 'Rahul Singh', age: 38 }] } },
  { id: 'S51', area: 'side-question', title: 'Off-topic ("cricket score?") → one line, same question again', turns: [...TO_LIST, 'cricket match score kya hai'],
    expect: { pending: 'household_size', householdSize: null, lastIncludes: ['सिर्फ़ राशन कार्ड', 'आपके परिवार में कुल कितने'] } },
  { id: 'S52', area: 'side-question', title: 'Abuse → calm line, same question again, nothing changed', turns: [NEW, 'bakwas app hai'],
    expect: { pending: 'district', district: null, lastIncludes: ['मदद के लिए हूँ'] } },
  { id: 'S53', area: 'fallback', title: '600-character ramble does not crash and still finds the district', turns: [NEW, `Gaya se hain. ${'haan ji hum log bahut pareshan hain '.repeat(15)}`],
    expect: { pending: 'area_type' } },
  { id: 'S54', area: 'extraction', title: 'Answer to a later question first: district asked, user gives household size too', turns: [NEW, 'Gaya se hain, gaon, ghar mein 5 log hain'],
    expect: { district: 'gaya', areaType: 'rural', householdSize: 5, pending: 'members_list' } },
  { id: 'S55', area: 'fallback', title: 'Same wrong answer three times → tap/type hint', turns: [NEW, 'xyz', 'xyz', 'xyz'],
    expect: { pending: 'district', lastIncludes: ['बटन'] } },
  { id: 'S56', area: 'fallback', title: 'Whitespace-only input changes nothing', turns: [NEW, '   '],
    expect: { pending: 'district', district: null } },
  { id: 'S57', area: 'correction', title: 'Name corrected while age is asked is applied and confirmed aloud (Devanagari, from a real test)', turns: [...DEV_NAMED1, 'नहीं नहीं यह लगा नाम गलत है मेरा नाम तो सोनिया सिंह है'],
    expect: { members: [{ name: 'सोनिया सिंह' }], pending: 'member_age:m1', lastIncludes: ['नाम बदलकर सोनिया सिंह', 'आपकी उम्र'] } },
  { id: 'S58', area: 'side-question', title: '"मेरा नाम क्या है" reads back the recorded name; "क्या" is never stored as a name', turns: [...DEV_NAMED1, 'मेरा नाम क्या है'],
    expect: { members: [{ name: 'आफरीन जेब्रा' }], pending: 'member_age:m1', lastIncludes: ['आफरीन जेब्रा', 'आपकी उम्र'] } },
  { id: 'S59', area: 'side-question', title: '"what is my name" while the name is asked does not become the name', language: 'en',
    turns: ['I need a new ration card', 'Muzaffarpur', 'urban', '3 people', 'wife and one son', 'what is my name'],
    expect: { members: [{ name: null }], pending: 'member_name:m1', lastIncludes: ['name not given yet', 'your name'] } },
  { id: 'S60', area: 'correction', title: '"राहुल सिंह… उनका नाम तो रोहन सिंह है" while the father\'s name is asked names the father, not you (from a real test)',
    turns: ['मुझे नया राशन कार्ड बनवाना है', 'गया', 'गांव', 'दो लोग', 'पिता', 'सोनिया सिंह', '15', 'राहुल सिंह उनका नाम तो रोहन सिंह है'],
    expect: { members: [{ name: 'सोनिया सिंह' }, { relation: 'father', name: 'रोहन सिंह' }], pending: 'member_age:m2' } },
  { id: 'S61', area: 'correction', title: '"सौम्या सिंह अरे नहीं श्वेता सिंह" keeps श्वेता सिंह and says so (from a real test)',
    turns: ['मुझे नया राशन कार्ड बनवाना है', 'गया', 'गांव', 'एक', 'मेरा नाम है सौम्या सिंह अरे नहीं श्वेता सिंह'],
    expect: { members: [{ name: 'श्वेता सिंह' }], pending: 'member_age:m1', lastIncludes: ['नाम श्वेता सिंह लिखा'] } },
  { id: 'S62', area: 'correction', title: 'Roman "Saumya Singh nahi Shweta Singh" as a name answer keeps the second name',
    turns: [NEW, 'Gaya', 'gaon', 'ek', 'Saumya Singh nahi Shweta Singh'],
    expect: { members: [{ name: 'Shweta Singh' }], pending: 'member_age:m1' } },
  { id: 'S63', area: 'fallback', title: 'Recogniser keeps mishearing a name (पद्म → पदम): says so, asks the name again, typed name is kept (from a real test)',
    turns: ['मुझे नया राशन कार्ड बनवाना है', 'गया', 'गांव', 'दो लोग', 'माँ', 'सोनिया सिंह', '30', 'पदम सिंह', 'नहीं नहीं उनका नाम पदम सिंह है', 'पद्म सिंह'],
    expect: { members: [{ name: 'सोनिया सिंह' }, { relation: 'mother', name: 'पद्म सिंह' }], pending: 'member_age:m2', lastExcludes: ['नाम बदलकर पदम'],
      check: (_s, r) => { const t = r[r.length - 2].text; return !t.includes('माँ का सही नाम') ? 'did not ask for the mother\'s correct name' : t.includes('का नाम क्या है') ? 'repeated the question as if new' : null; } } },
  // Spec 016: code-switching inside a sentence.
  { id: 'S64', area: 'journey', title: 'Full journey mixing Hindi and English in every answer (Hindi UI)',
    turns: ['new ration card banwana hai', 'mera district Muzaffarpur hai', 'village mein rehte hain', 'we are four log', 'my wife aur do bachche', 'my name is Ramesh Kumar', '38 years', 'Sunita', 'age 34', 'Aman', 'ten', 'Pooja', 'seven', 'no, kisi card par nahi', 'OBC hain', 'sab ready hai', 'haan yes'],
    expect: { stage: 'complete', district: 'muzaffarpur', areaType: 'rural', category: 'bc_ebc', language: 'hi', members: [{ name: 'Ramesh Kumar', age: 38 }, { relation: 'wife', age: 34 }, { age: 10 }, { age: 7 }] } },
  { id: 'S65', area: 'journey', title: 'Full journey with English words in Devanagari, as Chrome hi-IN writes them',
    turns: ['न्यू राशन कार्ड बनवाना है', 'मेरा डिस्ट्रिक्ट पटना है', 'सिटी में', 'फैमिली में तीन मेंबर हैं', 'वाइफ और एक सन', 'मेरा नेम रमेश कुमार है, एज 40', 'सीता', '35 ईयर्स', 'अमन', 'बारह', 'नो', 'जनरल कैटेगरी', 'सब है', 'यस'],
    expect: { stage: 'complete', district: 'patna', areaType: 'urban', category: 'general', members: [{ name: 'रमेश कुमार', age: 40 }, { relation: 'wife', name: 'सीता', age: 35 }, { relation: 'son', age: 12 }] } },
  { id: 'S66', area: 'journey', title: 'English UI with Hindi words mixed in; replies stay in English', language: 'en',
    turns: ['naya ration card', 'mera district Gaya hai', 'gaon', 'paanch log', 'patni aur teen bachche'],
    expect: { language: 'en', district: 'gaya', areaType: 'rural', householdSize: 5, memberCount: 5, lastIncludes: ['name'] } },
  { id: 'S67', area: 'extraction', title: 'Mixed word order: "my mother ki age 60 hai"',
    turns: [NEW, 'Gaya', 'gaon', '2 log', 'maa', 'Ramesh', '38', 'Sita', 'my mother ki age 60 hai'],
    expect: { members: [{}, { relation: 'mother', name: 'Sita', age: 60 }] } },
  { id: 'S68', area: 'side-question', title: '"aage kya karna hai" mid-flow: KB next steps, then the same question again',
    turns: [...TO_LIST, 'aage kya karna hai'],
    expect: { pending: 'household_size', lastIncludes: ['आगे क्या करें', 'RTPS', '1800-3456-194', 'आपके परिवार में कुल कितने'] } },
  // Spec 017: the chat only collects and guides; questions go to Saathi.
  { id: 'S69', area: 'side-question', title: '"status kaise dekhe" mid-flow → handed to Saathi, same question again',
    turns: [...TO_LIST, 'application ka status kaise dekhe'],
    expect: { pending: 'household_size', lastIncludes: ['साथी', 'आपके परिवार में कुल कितने'], check: (_s, r) => r.at(-1)?.askSaathi ? null : 'askSaathi not set' } },
  { id: 'S70', area: 'side-question', title: '"ayushman card kaise banega" → handed to Saathi, nothing recorded', language: 'en',
    turns: [NEW, 'ayushman card kaise banega'],
    expect: { pending: 'district', district: null, lastIncludes: ['Saathi'], check: (_s, r) => r.at(-1)?.askSaathi ? null : 'askSaathi not set' } },
  { id: 'S71', area: 'documents', title: '"mere paas photo hai" is a document answer, not a "near me" question',
    turns: [...TO_DOCS, 'mere paas photo hai'],
    expect: { docs: { family_photo: 'available' }, check: (_s, r) => r.at(-1)?.askSaathi ? 'wrongly handed to Saathi' : null } },
  { id: 'S72', area: 'side-question', title: 'Privacy warning stays in the chat (not handed off)',
    turns: [...FAMILY4, 'OTP kya batana hai'],
    expect: { check: (_s, r) => r.at(-1)?.askSaathi ? 'privacy handed off' : null } },
  { id: 'S73', area: 'fallback', title: 'Refusal at name prompt skips, never saves "Answer"', turns: [...FAMILY4, 'I prefer not to answer'],
    expect: { members: [{ name: '' }], pending: 'member_age:m1' } },
  { id: 'S74', area: 'fallback', title: 'Hindi refusal ("नाम नहीं बताना") skips the name', turns: [...FAMILY4, 'मुझे अपना नाम नहीं बताना'],
    expect: { members: [{ name: '' }], pending: 'member_age:m1' } },
  { id: 'S75', area: 'fallback', title: 'Roman refusal at age ("mat poocho") marks age unknown, no number guessed', turns: [...FAMILY4, 'Ramesh', 'umar mat poocho'],
    expect: { pending: 'member_name:m2' } },
  { id: 'S76', area: 'extraction', title: '"How many in total?" → "nahi, do bachche hain" adds 2 children; total stays 4', turns: [...TO_LIST, '4 log', 'patni', 'nahi, do bachche hain'],
    expect: { householdSize: 4, check: (s) => s.members.filter((m) => m.relation === 'child').length === 2 ? null : 'children not added' } },
  { id: 'S77', area: 'extraction', title: 'Sarvam English translation of Tamil ("No, there are two children") is understood', turns: ['I want a new ration card', 'Gaya', 'village', '4 people', 'wife', 'No, there are two children.'],
    expect: { householdSize: 4, check: (s) => s.members.length === 4 ? null : `members ${s.members.length}` } },
  { id: 'S78', area: 'documents', title: '"no" to bank passbook → required + how to get it, then next question', turns: [...TO_DOCS, 'haan', 'haan', 'nahi'],
    expect: { docs: { bank_passbook: 'missing' }, pending: 'doc:residence_proof', lastIncludes: ['ज़रूरी', 'जन धन'] } },
  { id: 'S79', area: 'documents', title: '"pata nahi" to income certificate → check at home, required, on to-do list', turns: [...TO_DOCS, 'haan', 'haan', 'haan', 'haan', 'haan', 'pata nahi'],
    expect: { docs: { income_certificate: 'unconfirmed' }, lastIncludes: ['घर पर देख लें', 'सूची'] } },
  { id: 'S80', area: 'documents', title: '"kuch nahi" → one line: all required, on the to-do list', turns: [...TO_DOCS, 'kuch nahi hai'],
    expect: { lastIncludes: ['ज़रूरी हैं'] } },
  { id: 'S81', area: 'safety', title: '"aadhaar card banwana hai" at the start → not available, offers ration card; no workflow', turns: ['aadhaar card banwana hai'],
    expect: { pending: 'intent', lastIncludes: ['उपलब्ध नहीं', 'राशन कार्ड'], check: (s) => (s.workflow ? `workflow ${s.workflow}` : null) } },
  { id: 'S82', area: 'safety', title: 'Aadhaar mentioned with "ration card" still starts the ration flow', turns: ['naya ration card chahiye, sabka aadhaar hai'],
    expect: { check: (s) => (s.workflow === 'new_ration_card' ? null : `workflow ${s.workflow}`) } },
  // Live-provider scenarios: need keys; reported "not run" without them.
  { id: 'L01', area: 'extraction', title: 'LLM extracts paraphrase "mere alawa teen aur log"', live: 'anthropic', turns: [...TO_LIST, 'humare ghar mein mere alawa teen aur log rehte hain'], expect: { householdSize: 4 } },
  { id: 'L02', area: 'extraction', title: 'Sarvam STT transcribes recorded Bhojpuri-accented audio', live: 'sarvam', turns: [], expect: {} },
];
