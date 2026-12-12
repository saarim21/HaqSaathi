// The questionnaire. One question per EligibilityField, asked in ORDER; every question can be skipped.
import type { Bilingual, EligibilityField } from '../kb/schema';

export type Option = { value: string; label: Bilingual };
export type Question = { field: EligibilityField; text: Bilingual; short: Bilingual; options: Option[] };

const yesNo: Option[] = [
  { value: 'yes', label: { en: 'Yes', hi: 'हाँ' } },
  { value: 'no', label: { en: 'No', hi: 'नहीं' } },
];

export const QUESTIONS: Question[] = [
  {
    field: 'rationCard',
    text: { en: 'Does your family already have a ration card? If yes, is it Antyodaya (AAY) or Priority Household (PHH)?', hi: 'क्या आपके परिवार के पास पहले से राशन कार्ड है? अगर है, तो अंत्योदय (AAY) या प्राथमिकता परिवार (PHH)?' },
    short: { en: 'your ration card', hi: 'आपका राशन कार्ड' },
    options: [
      { value: 'none', label: { en: 'No ration card', hi: 'राशन कार्ड नहीं है' } },
      { value: 'phh', label: { en: 'Yes, PHH (Priority)', hi: 'हाँ, PHH (प्राथमिकता)' } },
      { value: 'aay', label: { en: 'Yes, Antyodaya (AAY)', hi: 'हाँ, अंत्योदय (AAY)' } },
    ],
  },
  {
    field: 'adultWoman',
    text: { en: 'Is there a woman aged 18 or above in your household?', hi: 'क्या आपके घर में 18 साल या उससे बड़ी कोई महिला है?' },
    short: { en: 'an adult woman in the household', hi: 'घर में वयस्क महिला' },
    options: yesNo,
  },
  {
    field: 'hasLpg',
    text: { en: 'Does anyone in your household already have an LPG gas connection?', hi: 'क्या आपके घर में किसी के नाम पर पहले से LPG गैस कनेक्शन है?' },
    short: { en: 'an existing LPG connection', hi: 'पहले से LPG कनेक्शन' },
    options: yesNo,
  },
  {
    field: 'category',
    text: { en: 'Which category is your family: General, Backward or Extremely Backward Class, SC, or ST?', hi: 'आपका परिवार किस वर्ग में है: सामान्य, पिछड़ा या अति पिछड़ा, अनुसूचित जाति, या अनुसूचित जनजाति?' },
    short: { en: 'your category', hi: 'आपका वर्ग' },
    options: [
      { value: 'general', label: { en: 'General', hi: 'सामान्य' } },
      { value: 'bc_ebc', label: { en: 'BC / EBC', hi: 'पिछड़ा / अति पिछड़ा' } },
      { value: 'sc', label: { en: 'SC', hi: 'अनुसूचित जाति' } },
      { value: 'st', label: { en: 'ST', hi: 'अनुसूचित जनजाति' } },
    ],
  },
  {
    field: 'pmayg',
    text: { en: 'Has your family received a house under PM Awas Yojana (Gramin)?', hi: 'क्या आपके परिवार को प्रधानमंत्री आवास योजना (ग्रामीण) में घर मिला है?' },
    short: { en: 'PM Awas Yojana (Gramin)', hi: 'प्रधानमंत्री आवास योजना (ग्रामीण)' },
    options: yesNo,
  },
];

export const DONT_KNOW: Bilingual = { en: "Don't know / skip", hi: 'पता नहीं / छोड़ें' };
export const questionFor = (f: EligibilityField) => QUESTIONS.find((q) => q.field === f)!;
