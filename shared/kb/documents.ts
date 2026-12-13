import { DocumentDef } from './schema';

const V = { status: 'verified', sourceId: 'rc_manual', lastVerified: '2026-11-28' } as const;

// From the RCMS user manual: family photo, applicant signature, ONE merged self-attested PDF
// (bank passbook front page + residential proof + every member's Aadhaar), income certificate,
// caste certificate only if not general category. HaqSaathi tracks readiness only, never content.
export const DOCUMENTS = DocumentDef.array().parse([
  { id: 'family_photo', label: { hi: 'परिवार की फ़ोटो', en: 'Family photo' }, hint: { hi: 'पूरे परिवार की एक फ़ोटो', en: 'One photo of the whole family' }, requiredWhen: 'always', partOfMergedPdf: false, verification: V },
  { id: 'applicant_signature', label: { hi: 'आवेदक का हस्ताक्षर', en: "Applicant's signature" }, hint: { hi: 'हस्ताक्षर की स्कैन या फ़ोटो', en: 'A scan or photo of the signature' }, requiredWhen: 'always', partOfMergedPdf: false, verification: V },
  { id: 'bank_passbook', getIt: 'get_bank_account', label: { hi: 'बैंक पासबुक का पहला पन्ना', en: 'Bank passbook front page' }, hint: { hi: 'स्व-सत्यापित, एक PDF में जोड़ना है', en: 'Self-attested; goes into the one merged PDF' }, requiredWhen: 'always', partOfMergedPdf: true, verification: V },
  { id: 'residence_proof', getIt: 'get_certificate_rtps', label: { hi: 'निवास प्रमाण', en: 'Residential proof' }, hint: { hi: 'स्व-सत्यापित, एक PDF में जोड़ना है', en: 'Self-attested; goes into the one merged PDF' }, requiredWhen: 'always', partOfMergedPdf: true, verification: V },
  { id: 'aadhaar_all', getIt: 'get_aadhaar', label: { hi: 'हर सदस्य का आधार', en: "Every member's Aadhaar" }, hint: { hi: 'सभी सदस्यों का, एक PDF में जोड़ना है', en: 'For every member; goes into the one merged PDF' }, requiredWhen: 'always', partOfMergedPdf: true, verification: V },
  { id: 'income_certificate', getIt: 'get_certificate_rtps', label: { hi: 'आय प्रमाण पत्र', en: 'Income certificate' }, hint: { hi: 'RTPS से बनता है', en: 'Usually issued through RTPS' }, requiredWhen: 'always', partOfMergedPdf: false, verification: { ...V, note: 'Required per manual; the "issued through RTPS" hint is not from the manual.' } },
  { id: 'caste_certificate', getIt: 'get_certificate_rtps', label: { hi: 'जाति प्रमाण पत्र', en: 'Caste certificate' }, hint: { hi: 'सिर्फ़ अगर आप सामान्य वर्ग से नहीं हैं', en: 'Only if you are not in the general category' }, requiredWhen: 'category_not_general', partOfMergedPdf: false, verification: V },
]);

export const documentById = (id: string) => DOCUMENTS.find((x) => x.id === id);
