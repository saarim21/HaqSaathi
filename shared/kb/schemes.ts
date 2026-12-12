// Scheme eligibility rules (spec 014). Every scheme cites a source and a check date.
// Only criteria read on the official page go in; anything else stays out or is flagged unverified.
import { SchemeDef } from './schema';

export const SCHEMES = SchemeDef.array().parse([
  {
    id: 'pmuy',
    name: { en: 'PM Ujjwala Yojana (LPG connection)', hi: 'प्रधानमंत्री उज्ज्वला योजना (LPG कनेक्शन)' },
    benefit: { en: 'LPG cooking gas connection in the name of an adult woman of the household.', hi: 'घर की किसी वयस्क महिला के नाम पर LPG रसोई गैस कनेक्शन।' },
    applyUrl: 'https://pmuy.gov.in/',
    // pmuy.gov.in/about.html: "Applicant must have attained 18 years of age"; "Adult woman";
    // "There should not be any other LPG connections in the same household."
    requires: [
      { field: 'gender', op: 'eq', value: 'female' },
      { field: 'age', op: 'gte', value: 18 },
      { field: 'hasLpg', op: 'eq', value: 'no' },
    ],
    // Eligible categories on the page include SC, ST, PMAY (Gramin) and AAY households,
    // or any "Poor Household as per 14-point declaration".
    anyOf: [
      { field: 'category', op: 'in', value: ['sc', 'st', 'pvtg'] },
      { field: 'rationCard', op: 'eq', value: 'aay' },
      { field: 'pmayg', op: 'eq', value: 'yes' },
    ],
    extraNeed: { en: 'a poor-household declaration (14-point) at the gas agency', hi: 'गैस एजेंसी पर गरीब परिवार की घोषणा (14-बिंदु)' },
    excludes: [],
    note: { en: 'The connection is in a woman\'s name: if you are not an adult woman, an adult woman in your household may apply.', hi: 'कनेक्शन महिला के नाम पर होता है: अगर आप वयस्क महिला नहीं हैं, तो आपके घर की कोई वयस्क महिला आवेदन कर सकती है।' },
    verification: { status: 'verified', sourceId: 'pmuy_about', lastVerified: '2026-12-12' },
  },
  {
    id: 'nfsa_bihar',
    state: 'BR',
    listBased: true,
    name: { en: 'Ration card under NFSA (Bihar)', hi: 'NFSA राशन कार्ड (बिहार)' },
    benefit: { en: 'Subsidised foodgrains: 35 kg per AAY household or 5 kg per PHH person each month.', hi: 'सस्ता अनाज: हर महीने AAY परिवार को 35 किलो या PHH में हर व्यक्ति को 5 किलो।' },
    applyUrl: 'https://rconline.bihar.gov.in/',
    requires: [{ field: 'rationCard', op: 'eq', value: 'none' }],
    anyOf: [],
    // NFSA: each State/UT frames its own criteria; Bihar's are not sourced yet, so this stays unverified.
    extraNeed: { en: "Bihar's household criteria, checked at the RTPS counter or block office", hi: 'बिहार के परिवार मानदंड, RTPS काउंटर या प्रखंड कार्यालय पर जाँच' },
    excludes: [],
    verification: { status: 'unverified', sourceId: 'nfsa_features', lastVerified: '2026-12-12', note: 'State sets PHH criteria; Bihar criteria not yet sourced.' },
  },
]);
