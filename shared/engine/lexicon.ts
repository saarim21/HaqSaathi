import { lex, normaliseText } from './normalise';
import type { Relation, SideTopic, Category } from './state';
import { DISTRICTS } from '../kb';

// ---- relations: token → relation (+ whether the token is plural) ----
type RelEntry = { relation: Relation; plural: boolean };
export const RELATION_TOKENS = new Map<string, RelEntry>();
const rel = (relation: Relation, singular: string[], plural: string[] = []) => {
  singular.forEach((w) => RELATION_TOKENS.set(normaliseText(w), { relation, plural: false }));
  plural.forEach((w) => RELATION_TOKENS.set(normaliseText(w), { relation, plural: true }));
};
rel('wife', ['patni', 'biwi', 'bibi', 'wife', 'gharwali', 'mehraru', 'पत्नी', 'बीवी', 'बीबी', 'घरवाली', 'मेहरारू', 'जोरू', 'dulhan', 'दुल्हन', 'वाइफ']);
rel('husband', ['pati', 'husband', 'gharwala', 'पति', 'घरवाला', 'हस्बैंड', 'हसबैंड']);
rel('son', ['beta', 'betaa', 'son', 'ladka', 'बेटा', 'लड़का', 'बबुआ', 'सन'], ['bete', 'sons', 'ladke', 'बेटे', 'लड़के']);
rel('daughter', ['beti', 'daughter', 'ladki', 'बेटी', 'लड़की', 'बिटिया', 'bitiya', 'डॉटर', 'डाटर'], ['betiyan', 'betiya', 'daughters', 'ladkiyan', 'बेटियां', 'बेटियाँ', 'लड़कियां']);
rel('child', ['bachcha', 'baccha', 'bachha', 'bacha', 'bachchi', 'bacchi', 'child', 'kid', 'baby', 'बच्चा', 'बच्ची', 'किड', 'चाइल्ड', 'बेबी'], ['bachche', 'bacche', 'bachhe', 'bache', 'bachchon', 'children', 'kids', 'किड्स', 'चिल्ड्रन', 'बच्चे', 'बच्चों']);
rel('mother', ['maa', 'mummy', 'mata', 'mataji', 'amma', 'mother', 'mom', 'माँ', 'मां', 'माता', 'मम्मी', 'अम्मा', 'माई', 'मदर', 'मॉम', 'मम्मा']);
rel('father', ['papa', 'pita', 'pitaji', 'babuji', 'bauji', 'father', 'dad', 'पिता', 'पिताजी', 'पापा', 'बाबूजी', 'बाउजी', 'फादर', 'डैड']);
rel('brother', ['bhai', 'bhaiya', 'brother', 'भाई', 'भैया']);
rel('sister', ['behan', 'bahan', 'didi', 'sister', 'बहन', 'दीदी']);
rel('daughter_in_law', ['bahu', 'बहू', 'putohu', 'पुतोहू']);
rel('son_in_law', ['damad', 'दामाद']);
rel('father_in_law', ['sasur', 'ससुर']);
rel('mother_in_law', ['saas', 'सास']);
rel('grandson', ['pota', 'nati', 'पोता', 'नाती']);
rel('granddaughter', ['poti', 'natin', 'पोती', 'नातिन']);
rel('grandfather', ['dada', 'nana', 'दादा', 'नाना']);
rel('grandmother', ['dadi', 'nani', 'दादी', 'नानी']);

/** Nouns after which "do" means two ("do bachche", "do log"). */
export const PEOPLE_NOUNS = lex(['log', 'logon', 'sadasya', 'member', 'members', 'jan', 'जन', 'लोग', 'लोगों', 'सदस्य', 'vyakti', 'व्यक्ति', 'people', 'persons']);
export const COUNTABLE_NEXT = new Set<string>([...RELATION_TOKENS.keys(), ...PEOPLE_NOUNS]);

export const AGE_WORDS = lex(['umar', 'umr', 'umra', 'age', 'saal', 'sal', 'years', 'year', 'yrs', 'varsh', 'baras', 'उम्र', 'उमर', 'साल', 'वर्ष', 'बरस', 'एज', 'ईयर', 'ईयर्स', 'इयर्स', 'इयर']);
/** "उनकी उम्र 25 है": refers to the member discussed just before the current question. */
/** Subject pronouns with a gender (spec 015 AC-5): "she is 32" → the last-mentioned woman. */
export const FEMALE_PRONOUNS = lex(['she', 'her', 'uski', 'उसकी']);
export const MALE_PRONOUNS = lex(['he', 'him', 'his', 'uska', 'उसका']);
export const SUBJECT_PRONOUNS = lex(['she', 'he', 'wo', 'vo', 'woh', 'voh', 've', 'they', 'वो', 'वह', 'वे']);
export const PRONOUNS = lex(['she', 'he', 'him', 'wo', 'vo', 'woh', 'voh', 'वो', 'वह', 'unki', 'unka', 'unke', 'uski', 'uska', 'uske', 'inki', 'inka', 'inke', 'उनकी', 'उनका', 'उनके', 'उसकी', 'उसका', 'उसके', 'इनकी', 'इनका', 'इनके', 'their', 'his', 'her']);
/** "mera naam kya hai?" asks what we recorded; these words are never a name or an answer. */
export const QUESTION_WORDS = lex(['kya', 'kyaa', 'क्या', 'what', 'whats', "what's", 'konsa', 'kaunsa', 'कौनसा', 'कौन']);
export const NAME_WORDS = lex(['naam', 'nam', 'name', 'नाम', 'नेम']);
/** "Go back" / "before that": reopen the previous question. */
export const BACK_PHRASES = ['before that', 'go back', 'previous question', 'last question', 'pichla', 'pichhla', 'pichla sawal', 'peeche', 'piche', 'pehle wala', 'pichhe', 'पिछला', 'पिछले', 'पीछे', 'undo'].map(normaliseText);
/** Words that name an answer the user wants to correct ("district galat hai"). */
export const FIELD_PHRASES: Array<[string, string]> = ([
  ['district', 'district'], ['zila', 'district'], ['jila', 'district'], ['zilla', 'district'], ['जिला', 'district'], ['ज़िला', 'district'], ['जिले', 'district'],
  ['area', 'area_type'], ['village', 'area_type'], ['city', 'area_type'], ['gaon', 'area_type'], ['shahar', 'area_type'], ['गाँव', 'area_type'], ['गांव', 'area_type'], ['शहर', 'area_type'], ['ilaka', 'area_type'],
  ['log', 'household_size'], ['people', 'household_size'], ['sadasya', 'household_size'], ['सदस्य', 'household_size'], ['लोग', 'household_size'], ['family size', 'household_size'],
  ['category', 'category'], ['varg', 'category'], ['caste', 'category'], ['jati', 'category'], ['वर्ग', 'category'], ['जाति', 'category'],
  ['other card', 'other_card'], ['another card', 'other_card'], ['dusre card', 'other_card'], ['purane card', 'other_card'], ['दूसरे कार्ड', 'other_card'], ['पुराने कार्ड', 'other_card'],
] as Array<[string, string]>).map(([p, q]) => [normaliseText(p), q]);
/** "kisi aur" / "koi aur" = "someone else": this "aur" does not split a sentence. */
export const OTHER_BEFORE = lex(['kisi', 'koi', 'किसी', 'कोई']);
/** "my name is wrong" with no new value: clear the field so it is asked again. */
export const FIX_WORDS = lex(['wrong', 'incorrect', 'mistake', 'galat', 'galti', 'गलत', 'गलती', 'change', 'badlo', 'badal', 'बदलो', 'बदल', 'sudhar', 'सुधार', 'fix']);

// ---- yes / no / unsure ----
export const AFFIRM = lex(['haan', 'han', 'ha', 'haa', 'haanji', 'yes', 'yeah', 'yep', 'y', 'sahi', 'theek', 'thik', 'ok', 'okay', 'bilkul', 'correct', 'right', 'hai', 'hain', 'h', 'हां', 'हाँ', 'हा', 'जी', 'ji', 'सही', 'ठीक', 'बिल्कुल', 'है', 'हैं', 'hmm', 'achha', 'accha', 'अच्छा', 'यस', 'येस', 'ओके', 'राइट', 'करेक्ट']);
export const NEGATE = lex(['nahi', 'nahin', 'nai', 'nhi', 'na', 'no', 'nope', 'not', 'galat', 'wrong', 'नहीं', 'नही', 'ना', 'गलत', 'mat', 'मत', 'नो', 'नॉट', 'रॉन्ग']);
export const UNSURE_PHRASES = ['pata nahi', 'pata nahin', 'pta nahi', 'maloom nahi', 'malum nahi', 'nahi pata', 'nahi maloom', 'not sure', 'dont know', 'don t know', 'do not know', 'shayad', 'पता नहीं', 'नहीं पता', 'मालूम नहीं', 'शायद', 'yaad nahi', 'याद नहीं', 'skip', 'chhodo', 'छोड़ो'].map(normaliseText);
/** "I'd rather not say": a refusal skips the current field, exactly like "pata nahi". Never parsed for data. */
export const REFUSAL_PHRASES = ['prefer not', 'rather not', 'dont want to', 'don t want to', 'do not want to', 'not telling', 'wont tell', 'won t tell', 'will not tell', 'not comfortable', 'no comment', 'none of your business', 'private hai', 'its private', 'it s private', 'skip this', 'skip it',
  'nahi batana', 'nahin batana', 'batana nahi', 'batana nahin', 'nahi bataunga', 'nahi bataungi', 'nahi batayenge', 'nahi bataenge', 'nahi bolna', 'nahi kehna', 'nahi kahna', 'mat pucho', 'mat poocho', 'mat puchiye', 'nahi dena', 'nahi batani',
  'नहीं बताना', 'बताना नहीं', 'नहीं बताऊंगा', 'नहीं बताऊंगी', 'नहीं बताएंगे', 'नहीं बोलना', 'नहीं कहना', 'मत पूछो', 'मत पूछिए', 'नहीं बतानी', 'नहीं देना'].map(normaliseText);
export const ALL_WORDS = lex(['sab', 'sabhi', 'sare', 'saare', 'all', 'everything', 'सब', 'सभी', 'सारे']);

// ---- add / remove intents for members ----
export const ADD_WORDS = lex(['aur', 'bhi', 'add', 'jodo', 'jod', 'judwana', 'jodna', 'और', 'भी', 'जोड़ो', 'जोड़', 'another', 'also', 'more']);
export const REMOVE_WORDS = lex(['hata', 'hatao', 'hatado', 'remove', 'delete', 'nikalo', 'nikal', 'हटा', 'हटाओ', 'हटा दो', 'निकालो', 'hataiye', 'हटाइए']);

// ---- area ----
export const RURAL = lex(['gaon', 'gaanv', 'gav', 'gaav', 'gramin', 'grameen', 'rural', 'village', 'dehat', 'गांव', 'गाँव', 'ग्रामीण', 'देहात', 'panchayat', 'पंचायत', 'विलेज', 'रूरल']);
export const URBAN = lex(['shahar', 'sahar', 'shehar', 'shahri', 'urban', 'city', 'town', 'nagar', 'शहर', 'शहरी', 'नगर', 'ward', 'वार्ड', 'kasba', 'कस्बा', 'सिटी', 'टाउन', 'अर्बन']);

// ---- category ----
export const CATEGORY_PHRASES: Array<[string, Category]> = [
  ['anusuchit janjati', 'st'], ['अनुसूचित जनजाति', 'st'], ['janjati', 'st'], ['जनजाति', 'st'], ['adivasi', 'st'], ['आदिवासी', 'st'], ['st', 'st'], ['एसटी', 'st'], ['एस टी', 'st'],
  ['anusuchit jati', 'sc'], ['अनुसूचित जाति', 'sc'], ['dalit', 'sc'], ['दलित', 'sc'], ['sc', 'sc'], ['harijan', 'sc'], ['एससी', 'sc'], ['एस सी', 'sc'],
  ['ati pichhda', 'bc_ebc'], ['अति पिछड़ा', 'bc_ebc'], ['pichhda', 'bc_ebc'], ['pichda', 'bc_ebc'], ['पिछड़ा', 'bc_ebc'], ['obc', 'bc_ebc'], ['ebc', 'bc_ebc'], ['bc', 'bc_ebc'], ['ओबीसी', 'bc_ebc'], ['ईबीसी', 'bc_ebc'], ['बीसी', 'bc_ebc'], ['backward', 'bc_ebc'],
  ['general', 'general'], ['samanya', 'general'], ['सामान्य', 'general'], ['जनरल', 'general'], ['gen', 'general'], ['upper caste', 'general'],
].map(([p, c]) => [normaliseText(p), c as Category]);
export const CATEGORY_CUES = lex(['category', 'varg', 'jati', 'shreni', 'caste', 'वर्ग', 'जाति', 'श्रेणी', 'केटेगरी', 'कैटेगरी']);

// ---- documents ----
export const DOC_PHRASES: Array<[string, string]> = [
  ['photo', 'family_photo'], ['foto', 'family_photo'], ['tasveer', 'family_photo'], ['फोटो', 'family_photo'], ['फ़ोटो', 'family_photo'], ['तस्वीर', 'family_photo'],
  ['signature', 'applicant_signature'], ['sign', 'applicant_signature'], ['hastakshar', 'applicant_signature'], ['dastkhat', 'applicant_signature'], ['हस्ताक्षर', 'applicant_signature'], ['दस्तखत', 'applicant_signature'], ['साइन', 'applicant_signature'],
  ['passbook', 'bank_passbook'], ['bank', 'bank_passbook'], ['पासबुक', 'bank_passbook'], ['बैंक', 'bank_passbook'],
  ['niwas', 'residence_proof'], ['nivas', 'residence_proof'], ['residence', 'residence_proof'], ['residential', 'residence_proof'], ['address proof', 'residence_proof'], ['निवास', 'residence_proof'],
  ['aadhaar', 'aadhaar_all'], ['aadhar', 'aadhaar_all'], ['adhar', 'aadhaar_all'], ['आधार', 'aadhaar_all'],
  ['income', 'income_certificate'], ['aay praman', 'income_certificate'], ['aay', 'income_certificate'], ['आय', 'income_certificate'], ['inkam', 'income_certificate'], ['इनकम', 'income_certificate'],
  ['caste certificate', 'caste_certificate'], ['jati praman', 'caste_certificate'], ['जाति प्रमाण', 'caste_certificate'], ['caste', 'caste_certificate'],
].map(([p, d]) => [normaliseText(p), d]);

// ---- intents ----
export const RATION = lex(['ration', 'rashan', 'राशन', 'rasan']);
export const CARD = lex(['card', 'कार्ड']);
export const AADHAAR = lex(['aadhaar', 'aadhar', 'adhar', 'adhaar', 'aadhaar', 'आधार']);
export const NEW_CARD_CUES = lex(['naya', 'nayi', 'new', 'banwana', 'banvana', 'banana', 'banwani', 'banwa', 'bana', 'apply', 'chahiye', 'chahie', 'nahi', 'नया', 'नई', 'बनवाना', 'बनाना', 'बनवानी', 'चाहिए', 'नहीं', 'बनेगा', 'banega', 'banwaye', 'बनवाएं', 'बनवाना']);
export const ADD_MEMBER_PHRASES = ['naam judwana', 'naam jodna', 'naam jod', 'naam judwani', 'naam add', 'naam chadhana', 'naam chadhwana', 'add member', 'member add', 'new member', 'नाम जुड़वाना', 'नाम जोड़ना', 'नाम जोड़', 'नाम चढ़वाना', 'shaadi ho gayi', 'shadi ho gayi', 'shaadi hui', 'शादी हो गई', 'शादी हुई', 'bachcha hua', 'baccha hua', 'बच्चा हुआ', 'naam judwa', 'नाम जुड़वा'].map(normaliseText);
// Short answers to the intent question ("मौजूदा कार्ड", "naya"): echo the two options.
export const EXISTING_CARD_CUES = lex(['maujooda', 'maujuda', 'maujude', 'maujood', 'mojuda', 'mauzooda', 'मौजूदा', 'मौजूद', 'purana', 'purane', 'पुराना', 'पुराने', 'existing', 'current', 'already']);
export const NEW_WORDS = lex(['naya', 'nayi', 'new', 'नया', 'नई', 'नयी']);
// Other government services: HaqSaathi only handles ration cards for now.
export const OTHER_SERVICE_PHRASES = [
  'ticket', 'train', 'flight', 'recharge', 'टिकट', 'ट्रेन', 'रिचार्ज',
  'pension', 'पेंशन', 'gas connection', 'gas cylinder', 'gas', 'गैस', 'ujjwala', 'उज्ज्वला', 'bijli connection', 'bijli', 'बिजली', 'kisan', 'pm kisan', 'किसान',
  'scholarship', 'chhatravritti', 'छात्रवृत्ति', 'awas', 'awas yojana', 'आवास', 'ayushman', 'आयुष्मान', 'loan', 'लोन', 'naukri', 'job', 'नौकरी', 'mnrega', 'manrega', 'मनरेगा', 'job card',
  'pan card', 'पैन कार्ड', 'voter id', 'voter card', 'वोटर', 'passport', 'पासपोर्ट', 'driving licence', 'driving license', 'licence', 'birth certificate', 'janm praman', 'जन्म प्रमाण',
  'aadhaar update', 'aadhar update', 'aadhaar sudhar', 'aadhar sudhar', 'naya aadhaar', 'naya aadhar', 'aadhaar banwana', 'aadhar banwana', 'आधार अपडेट', 'आधार सुधार',
  'bank khata kholna', 'bank account kholna', 'khata kholna', 'खाता खोलना',
].map(normaliseText);
/** A request cue, so "bijli bill hai" (a residence proof) is not mistaken for a service request. */
/** Changes to an existing ration card that this app doesn't do (spec 015 AC-24). */
export const RATION_OTHER = lex(['kho', 'khoya', 'khoyi', 'khogaya', 'lost', 'galat', 'wrong', 'sudhar', 'sudharna', 'correction', 'correct', 'update', 'duplicate', 'transfer', 'cancel', 'surrender', 'renew', 'renewal', 'band', 'खो', 'खोया', 'गलत', 'सुधार', 'सुधारना', 'अपडेट', 'रद्द', 'बंद']);
export const CAPABILITY_PHRASES = ['what can you do', 'what do you do', 'who are you', 'what is this', 'kya kar sakte', 'kya karte ho', 'aap kya karte', 'aap kaun', 'tum kaun', 'kaun ho', 'आप क्या करते', 'आप कौन', 'क्या कर सकते'].map(normaliseText);
export const HELP_ONLY = new Set(['help', 'help me', 'please help', 'madad', 'madad karo', 'madad chahiye', 'help karo', 'help chahiye', 'मदद', 'मदद करो', 'मदद चाहिए'].map(normaliseText));
export const REQUEST_CUES = lex(['book', 'booking', 'dilao', 'dila', 'karo', 'karwa', 'दिलाओ', 'करो', 'chahiye', 'chahie', 'chahte', 'chahti', 'chahta', 'banwana', 'banwani', 'banana', 'apply', 'kaise', 'karna', 'karwana', 'madad', 'help', 'want', 'need', 'चाहिए', 'चाहते', 'चाहती', 'बनवाना', 'कैसे', 'करना', 'करवाना', 'मदद', 'लेना', 'lena', 'milega', 'मिलेगा']);
/** Greetings: only counted at the start of an utterance ("main hi hoon" is not a greeting). */
export const GREETING_PHRASES = ['hello', 'helo', 'hallo', 'hi', 'hii', 'hey', 'namaste', 'namaskar', 'namastey', 'pranam', 'parnam', 'salaam', 'salam', 'adaab', 'ram ram', 'jai ram ji ki', 'good morning', 'good afternoon', 'good evening', 'नमस्ते', 'नमस्कार', 'प्रणाम', 'सलाम', 'आदाब', 'राम राम', 'हेलो', 'हैलो', 'हाय'].map(normaliseText);

// ---- language ----
export const TO_ENGLISH = ['english mein', 'english me', 'in english', 'english please', 'speak english', 'english bolo', 'angrezi', 'अंग्रेजी', 'इंग्लिश में', 'switch to english'].map(normaliseText);
export const TO_HINDI = ['hindi mein', 'hindi me', 'in hindi', 'hindi please', 'speak hindi', 'hindi bolo', 'हिंदी में', 'हिन्दी में', 'switch to hindi', 'हिंदी'].map(normaliseText);

// ---- side questions (checked before answers) ----
export const SIDE_TOPICS: Array<[SideTopic, string[]]> = [
  ['privacy', ['otp', 'password', 'aadhaar number', 'aadhar number', 'आधार नंबर', 'account number', 'khata number', 'खाता नंबर', 'पासवर्ड']],
  ['time', ['kitna samay', 'kitna time', 'kitne din', 'kab tak', 'kab milega', 'kab banega', 'how long', 'how many days', 'कितना समय', 'कितने दिन', 'कब तक', 'कब मिलेगा', 'कब बनेगा', 'time lagega', 'samay lagega']],
  ['entitlement', ['kitna anaj', 'kitna rashan', 'kitna ration', 'kitna gehu', 'kitna chawal', 'kitna milega', 'kitna anaaj', 'how much grain', 'how much ration', 'कितना राशन', 'कितना अनाज', 'कितना मिलेगा', 'कितना गेहूं', 'कितना चावल']],
  ['documents', ['kaun se kagaz', 'kya kya chahiye', 'kaun kaun se kagaz', 'documents chahiye', 'kagaz chahiye', 'which documents', 'what documents', 'कौन से कागज', 'क्या क्या चाहिए', 'कागज चाहिए', 'कौन कौन से']],
  // "what now?" (spec 016 AC-8): checked before 'where' so "ab kya karna hai" isn't read as "where to apply".
  ['next_steps', ['aage kya', 'aage kya karna', 'ab kya karna', 'ab kya karu', 'ab kya karun', 'next step', 'next steps', 'what next', 'what now', 'what should i do now', 'what do i do now', 'iske baad kya', 'uske baad kya', 'आगे क्या', 'अब क्या करना', 'अब क्या करूं', 'इसके बाद क्या', 'उसके बाद क्या', 'नेक्स्ट स्टेप']],
  ['where', ['kahan se', 'kahan jama', 'kahan apply', 'kahan banega', 'kaise apply', 'kaise banega', 'kahan jana', 'where to apply', 'how to apply', 'where do i', 'कहां से', 'कहां जमा', 'कैसे बनेगा', 'कहां बनेगा', 'कहां जाना', 'कैसे अप्लाई']],
  ['helpline', ['helpline', 'help line', 'shikayat', 'complaint', 'हेल्पलाइन', 'शिकायत', 'phone number']],
  ['phh', ['phh', 'priority household', 'pratham', 'प्राथमिकता', 'eligible', 'eligibility', 'patrata', 'patr', 'पात्रता', 'योग्य', 'kaun ban sakta', 'कौन बनवा सकता']],
  ['annexure', ['annexure', 'anexure', 'अनुलग्नक', 'एनेक्सर']],
  ['antyodaya', ['antyodaya', 'अंत्योदय', 'aay card kya', 'aay kya hai']],
  ['head', ['mukhiya', 'मुखिया', 'head of family', 'head of household']],
  ['repeat', ['phir se bolo', 'fir se bolo', 'dobara', 'repeat', 'again', 'फिर से', 'दोबारा', 'kya bola', 'क्या बोला', 'samjha nahi', 'समझा नहीं', 'samajh nahi aaya']],
  ['help', ['madad', 'help', 'मदद', 'kya karu', 'क्या करूं', 'kya karna hai']],
  // Off-topic and abuse (spec 015 AC-6): one calm line, then the current question again.
  ['abuse', ['stupid', 'idiot', 'useless', 'bakwas', 'bakwaas', 'bewakoof', 'bevakoof', 'pagal', 'chup', 'shut up', 'nonsense', 'faltu', 'बकवास', 'बेवकूफ', 'पागल', 'चुप', 'फालतू', 'बेकार']],
  ['offtopic', ['weather', 'mausam', 'cricket', 'match score', 'joke', 'chutkula', 'movie', 'film', 'song', 'gaana', 'who are you', 'tum kaun', 'aap kaun', 'your name', 'tumhara naam', 'capital of', 'news', 'khabar', 'recipe', 'tell me a story', 'kahani', 'मौसम', 'क्रिकेट', 'चुटकुला', 'फिल्म', 'गाना', 'तुम कौन', 'आप कौन', 'खबर', 'कहानी']],
].map(([t, ps]) => [t as SideTopic, (ps as string[]).map(normaliseText)]);

// ---- districts: phrase → id (longest phrases first) ----
export const DISTRICT_PHRASES: Array<[string, string]> = DISTRICTS
  .flatMap((d) => [d.en, d.hi, ...d.aliases].map((p) => [normaliseText(p), d.id] as [string, string]))
  .sort((a, b) => b[0].length - a[0].length);

/** Fillers removed when reading a spoken name. */
export const NAME_FILLERS = lex([
  'mera', 'meri', 'mere', 'hamara', 'hamari', 'uska', 'uski', 'unka', 'unki', 'iska', 'iski', 'inka', 'aapka', 'my', 'his', 'her', 'their', 'is', 'name', 'naam', 'nam',
  'hai', 'he', 'h', 'hain', 'ji', 'jee', 'ka', 'ki', 'ke', 'the', 'was', 'its', 'it', 's', 'to', 'toh', 'wo', 'woh', 'vo', 'unhe', 'kehte', 'bolte', 'hum', 'main', 'mai',
  'मेरा', 'मेरी', 'मेरे', 'हमारा', 'उसका', 'उसकी', 'उनका', 'उनकी', 'इसका', 'नाम', 'है', 'हैं', 'जी', 'का', 'की', 'के', 'तो', 'वो', 'मैं', 'हम', 'और', 'aur', 'and',
]);
