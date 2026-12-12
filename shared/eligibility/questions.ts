// The questionnaire (spec 014 AC-12). Asked in ORDER; every question can be skipped (null = unknown).
// Core questions are always asked unless `askIf` says no; follow-ups only when they can change a result.
import type { Bilingual, EligibilityField } from '../kb/schema';
import type { Answers } from './evaluate';
import { SCHEMES } from '../kb/schemes';
import { STATES } from './states';

export type Option = { value: string; label: Bilingual };
export type QuestionKind = 'choice' | 'number' | 'state' | 'occupation';
export type Question = {
  field: EligibilityField; kind: QuestionKind; text: Bilingual; short: Bilingual; options: Option[];
  /** Core questions are asked even if no scheme currently depends on them. */
  core?: true;
  /** Asked only when this returns true. */
  askIf?: (a: Answers) => boolean;
  /** Number questions: accepted range. */
  min?: number; max?: number;
};

const o = (value: string, en: string, hi: string): Option => ({ value, label: { en, hi } });
const yesNo: Option[] = [o('yes', 'Yes', 'हाँ'), o('no', 'No', 'नहीं')];
const num = (v: Answers[EligibilityField]) => (typeof v === 'number' ? v : null);

export const OCCUPATIONS: Option[] = [
  o('farmer_own_land', 'Farmer (own land)', 'किसान (अपनी ज़मीन)'),
  o('farm_labourer', 'Farm labourer', 'खेत मज़दूर'),
  o('construction', 'Construction worker', 'निर्माण मज़दूर / राजमिस्त्री'),
  o('street_vendor', 'Street vendor', 'रेहड़ी / ठेला / फेरी वाला'),
  o('artisan', 'Artisan / craftsperson', 'कारीगर (बढ़ई, लोहार, बुनकर, दर्ज़ी…)'),
  o('domestic_worker', 'Domestic worker', 'घरेलू कामगार'),
  o('driver', 'Driver', 'ड्राइवर'),
  o('shop_business', 'Shop or small business', 'दुकान या छोटा कारोबार'),
  o('other', 'Other', 'अन्य'),
];

export const QUESTIONS: Question[] = [
  {
    field: 'gender', kind: 'choice', core: true,
    text: { en: 'Are you male, female or transgender?', hi: 'आप पुरुष हैं, महिला हैं या ट्रांसजेंडर?' },
    short: { en: 'your gender', hi: 'आपका लिंग' },
    options: [o('male', 'Male', 'पुरुष'), o('female', 'Female', 'महिला'), o('transgender', 'Transgender', 'ट्रांसजेंडर')],
  },
  {
    field: 'age', kind: 'number', core: true, min: 1, max: 115,
    text: { en: 'How old are you?', hi: 'आपकी उम्र कितनी है?' },
    short: { en: 'your age', hi: 'आपकी उम्र' },
    options: [],
  },
  {
    field: 'maritalStatus', kind: 'choice', core: true,
    // Only for women 18+ and men 21+ (legal marriage age); unknown age doesn't block the question.
    askIf: (a) => { const age = num(a.age); return (a.gender === 'female' && !(age !== null && age < 18)) || (a.gender === 'male' && !(age !== null && age < 21)); },
    text: { en: 'What is your marital status?', hi: 'आपकी वैवाहिक स्थिति क्या है?' },
    short: { en: 'your marital status', hi: 'आपकी वैवाहिक स्थिति' },
    options: [o('unmarried', 'Unmarried', 'अविवाहित'), o('married', 'Married', 'विवाहित'), o('widowed', 'Widowed', 'विधवा / विधुर'), o('divorced_separated', 'Divorced or separated', 'तलाकशुदा या अलग')],
  },
  {
    field: 'state', kind: 'state', core: true,
    text: { en: 'Which state or union territory do you live in?', hi: 'आप किस राज्य या केंद्र शासित प्रदेश में रहते हैं?' },
    short: { en: 'your state', hi: 'आपका राज्य' },
    // Only states we have schemes for; everyone else picks "Other" and gets central schemes plus the not-covered note.
    // Voice still understands all 36 names, so a spoken "Kerala" gets the note naming Kerala.
    options: [
      ...STATES.filter((s) => SCHEMES.some((x) => x.state === s.code)).map((s) => ({ value: s.code, label: s.name })),
      o('other', 'Other state / UT', 'अन्य राज्य / केंद्र शासित प्रदेश'),
    ],
  },
  {
    field: 'area', kind: 'choice', core: true,
    text: { en: 'Do you live in a village or a town or city?', hi: 'आप गाँव में रहते हैं या शहर में?' },
    short: { en: 'village or town', hi: 'गाँव या शहर' },
    options: [o('rural', 'Village (rural)', 'गाँव (ग्रामीण)'), o('urban', 'Town or city (urban)', 'शहर (शहरी)')],
  },
  {
    field: 'category', kind: 'choice', core: true,
    text: { en: 'Which category do you belong to: General, OBC, PVTG, SC, ST or DNT?', hi: 'आप किस वर्ग से हैं: सामान्य, OBC, PVTG, अनुसूचित जाति, अनुसूचित जनजाति या DNT?' },
    short: { en: 'your category', hi: 'आपका वर्ग' },
    options: [
      o('general', 'General', 'सामान्य'), o('obc', 'OBC (BC / EBC)', 'OBC (पिछड़ा / अति पिछड़ा)'),
      o('sc', 'SC', 'अनुसूचित जाति (SC)'), o('st', 'ST', 'अनुसूचित जनजाति (ST)'),
      o('pvtg', 'PVTG', 'विशेष रूप से कमज़ोर जनजाति (PVTG)'), o('dnt', 'DNT (denotified / nomadic)', 'विमुक्त / घुमंतू जनजाति (DNT)'),
    ],
  },
  {
    field: 'disability', kind: 'choice', core: true,
    text: { en: 'Do you have a disability?', hi: 'क्या आप दिव्यांग हैं?' },
    short: { en: 'disability', hi: 'दिव्यांगता' },
    options: yesNo,
  },
  {
    field: 'minority', kind: 'choice', core: true,
    text: { en: 'Do you belong to a minority community (Muslim, Christian, Sikh, Buddhist, Jain or Parsi)?', hi: 'क्या आप अल्पसंख्यक समुदाय (मुस्लिम, ईसाई, सिख, बौद्ध, जैन या पारसी) से हैं?' },
    short: { en: 'minority community', hi: 'अल्पसंख्यक समुदाय' },
    options: yesNo,
  },
  {
    field: 'student', kind: 'choice', core: true,
    text: { en: 'Are you a student?', hi: 'क्या आप छात्र या छात्रा हैं?' },
    short: { en: 'whether you are a student', hi: 'क्या आप पढ़ाई कर रहे हैं' },
    options: yesNo,
  },
  {
    field: 'employment', kind: 'choice', core: true,
    askIf: (a) => a.student !== 'yes',
    text: { en: 'Are you employed, unemployed, or self-employed?', hi: 'आप नौकरी करते हैं, बेरोज़गार हैं, या अपना काम करते हैं?' },
    short: { en: 'your work status', hi: 'आपका रोज़गार' },
    options: [o('employed', 'Employed', 'नौकरी करते हैं'), o('unemployed', 'Unemployed', 'बेरोज़गार'), o('self_employed', 'Self-employed / own business', 'अपना काम / कारोबार')],
  },
  {
    field: 'govtEmployee', kind: 'choice', core: true,
    askIf: (a) => a.employment === 'employed',
    text: { en: 'Are you a government employee?', hi: 'क्या आप सरकारी कर्मचारी हैं?' },
    short: { en: 'government job', hi: 'सरकारी नौकरी' },
    options: yesNo,
  },
  {
    field: 'occupation', kind: 'occupation', core: true,
    askIf: (a) => a.employment === 'employed' || a.employment === 'self_employed',
    text: { en: 'What work do you do? Tell me in your own words, or pick one.', hi: 'आप क्या काम करते हैं? अपने शब्दों में बताइए, या कोई एक चुनिए।' },
    short: { en: 'your work', hi: 'आपका काम' },
    options: OCCUPATIONS,
  },
  {
    field: 'bpl', kind: 'choice', core: true,
    text: { en: 'Is your family in the BPL (below poverty line) category?', hi: 'क्या आपका परिवार BPL (गरीबी रेखा से नीचे) श्रेणी में है?' },
    short: { en: 'BPL status', hi: 'BPL श्रेणी' },
    options: yesNo,
  },
  {
    field: 'income', kind: 'number', core: true, min: 0, max: 100_000_000,
    askIf: (a) => a.bpl === 'yes',
    text: { en: "What is your family's total income in a year, roughly? You can say it per month too.", hi: 'आपके परिवार की साल भर की कुल आमदनी लगभग कितनी है? महीने की भी बता सकते हैं।' },
    short: { en: 'family income', hi: 'परिवार की आमदनी' },
    options: [],
  },
  // Follow-ups: only when they can still change a result.
  {
    field: 'rationCard', kind: 'choice',
    text: { en: 'Does your family already have a ration card? If yes, is it Antyodaya (AAY) or Priority Household (PHH)?', hi: 'क्या आपके परिवार के पास पहले से राशन कार्ड है? अगर है, तो अंत्योदय (AAY) या प्राथमिकता परिवार (PHH)?' },
    short: { en: 'your ration card', hi: 'आपका राशन कार्ड' },
    options: [o('none', 'No ration card', 'राशन कार्ड नहीं है'), o('phh', 'Yes, PHH (Priority)', 'हाँ, PHH (प्राथमिकता)'), o('aay', 'Yes, Antyodaya (AAY)', 'हाँ, अंत्योदय (AAY)')],
  },
  {
    field: 'hasLpg', kind: 'choice',
    text: { en: 'Does anyone in your household already have an LPG gas connection?', hi: 'क्या आपके घर में किसी के नाम पर पहले से LPG गैस कनेक्शन है?' },
    short: { en: 'an existing LPG connection', hi: 'पहले से LPG कनेक्शन' },
    options: yesNo,
  },
  {
    field: 'pmayg', kind: 'choice',
    text: { en: 'Has your family received a house under PM Awas Yojana (Gramin)?', hi: 'क्या आपके परिवार को प्रधानमंत्री आवास योजना (ग्रामीण) में घर मिला है?' },
    short: { en: 'PM Awas Yojana (Gramin)', hi: 'प्रधानमंत्री आवास योजना (ग्रामीण)' },
    options: yesNo,
  },
];

export const DONT_KNOW: Bilingual = { en: "Don't know / skip", hi: 'पता नहीं / छोड़ें' };
export const questionFor = (f: EligibilityField) => QUESTIONS.find((q) => q.field === f)!;
