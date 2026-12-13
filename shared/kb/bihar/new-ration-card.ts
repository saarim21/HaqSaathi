import { ServiceDef, Fact } from '../schema';
import { ADD_MEMBER_FACTS } from './add-member';

const D = '2026-11-28';

export const NEW_RATION_CARD = ServiceDef.parse({
  id: 'bihar.new_ration_card',
  title: { hi: 'नया राशन कार्ड (बिहार)', en: 'New ration card (Bihar)' },
  portalUrl: 'https://rconline.bihar.gov.in',
  steps: [
    { hi: 'पंजीकरण (Registration)', en: 'Registration' },
    { hi: 'लॉगिन (Meri Pehchaan / Jan Parichay से)', en: 'Login (via Meri Pehchaan / Jan Parichay)' },
    { hi: 'आवेदक का विवरण', en: 'Applicant details' },
    { hi: 'सदस्यों का विवरण', en: 'Member details' },
    { hi: 'स्व-सत्यापित दस्तावेज़ अपलोड', en: 'Upload self-attested documents' },
    { hi: 'अंतिम सबमिशन', en: 'Final submission' },
  ],
  stepsVerification: { status: 'verified', sourceId: 'rc_manual', lastVerified: D },
  portalGuide: [
    { id: 'registration',
      asks: { hi: 'नाम (अंग्रेज़ी और हिंदी में), मोबाइल नंबर, OTP, आधार, ज़िला, पिन कोड और पासवर्ड।', en: 'Name (in English and Hindi), mobile number, OTP, Aadhaar, district, PIN code and a password.' },
      portalOnly: [{ hi: 'मोबाइल', en: 'Mobile' }, { hi: 'OTP', en: 'OTP' }, { hi: 'आधार नंबर', en: 'Aadhaar number' }, { hi: 'पिन कोड', en: 'PIN code' }, { hi: 'पासवर्ड', en: 'Password' }],
      verification: { status: 'verified', sourceId: 'rc_manual', lastVerified: D } },
    { id: 'login',
      asks: { hi: 'लॉगिन Meri Pehchaan / Jan Parichay से होता है।', en: 'Login goes through Meri Pehchaan / Jan Parichay.' },
      portalOnly: [{ hi: 'लॉगिन विवरण और OTP', en: 'Login details and OTP' }],
      verification: { status: 'verified', sourceId: 'rc_split_manual', lastVerified: D } },
    { id: 'applicant',
      asks: { hi: 'डैशबोर्ड पर ग्रामीण या शहरी चुनें, फिर आवेदक का विवरण भरें। बाकी फ़ील्ड मैनुअल में नहीं लिखे हैं।', en: 'Choose rural or urban on the dashboard, then fill the applicant details. The manual does not list the other fields.' },
      portalOnly: [],
      verification: { status: 'unverified', sourceId: 'rc_manual', lastVerified: D, note: 'Rural/urban choice verified; other applicant fields not listed in the manual.' } },
    { id: 'members',
      asks: { hi: 'हर सदस्य का आधार, और नाम ठीक वैसा जैसा आधार पर है। बाकी फ़ील्ड मैनुअल में नहीं लिखे हैं।', en: "Each member's Aadhaar, and the name exactly as on Aadhaar. The manual does not list the other fields." },
      portalOnly: [{ hi: 'हर सदस्य का आधार नंबर', en: "Each member's Aadhaar number" }],
      verification: { status: 'verified', sourceId: 'rc_manual', lastVerified: D, note: 'Aadhaar + name verified; other member fields not listed.' } },
    { id: 'upload',
      asks: { hi: 'परिवार की फ़ोटो, आवेदक का हस्ताक्षर, एक जुड़ी हुई स्व-सत्यापित PDF (बैंक पासबुक + निवास प्रमाण + सभी का आधार), आय प्रमाण पत्र, और जाति प्रमाण पत्र (अगर सामान्य वर्ग नहीं)।', en: "Family photo, applicant's signature, ONE merged self-attested PDF (bank passbook + residential proof + everyone's Aadhaar), income certificate, and caste certificate (if not general category)." },
      portalOnly: [{ hi: 'असली दस्तावेज़ की फ़ाइलें', en: 'The actual document files' }],
      verification: { status: 'verified', sourceId: 'rc_manual', lastVerified: D } },
    { id: 'submit',
      asks: { hi: 'Annexure (हाँ/नहीं) और घोषणा, फिर अंतिम सबमिट। Annexure का मतलब मैनुअल में नहीं लिखा है।', en: 'Annexure (Yes/No) and a declaration, then final submit. The manual does not explain the Annexure.' },
      portalOnly: [],
      verification: { status: 'unverified', sourceId: 'rc_manual', lastVerified: D, note: 'Step verified; meaning of Annexure not stated.' } },
  ],
  documents: ['family_photo', 'applicant_signature', 'bank_passbook', 'residence_proof', 'aadhaar_all', 'income_certificate', 'caste_certificate'],
  facts: [
    { id: 'login_sso', text: { hi: 'पोर्टल पर लॉगिन Meri Pehchaan / Jan Parichay से होता है।', en: 'Portal login goes through Meri Pehchaan / Jan Parichay.' }, verification: { status: 'verified', sourceId: 'rc_split_manual', lastVerified: D } },
    { id: 'offline_rtps', text: { hi: 'ऑनलाइन न हो सके तो RTPS काउंटर पर भी आवेदन कर सकते हैं।', en: 'You can also apply offline at an RTPS counter.' }, verification: { status: 'verified', sourceId: 'india_services', lastVerified: D } },
    { id: 'registration_fields', text: { hi: 'पंजीकरण में नाम (अंग्रेज़ी और हिंदी), मोबाइल, OTP, आधार, ज़िला, पिन कोड और पासवर्ड लगता है। ये आप सिर्फ़ सरकारी पोर्टल पर डालें, HaqSaathi में नहीं।', en: 'Registration asks for name (English and Hindi), mobile, OTP, Aadhaar, district, PIN code and a password. Enter these only on the government portal, never in HaqSaathi.' }, verification: { status: 'verified', sourceId: 'rc_manual', lastVerified: D } },
    { id: 'rural_urban', text: { hi: 'डैशबोर्ड पर ग्रामीण या शहरी चुनना होता है।', en: 'The dashboard asks you to choose rural or urban.' }, verification: { status: 'verified', sourceId: 'rc_manual', lastVerified: D } },
    { id: 'member_fields', text: { hi: 'हर सदस्य का आधार और आधार के अनुसार नाम लगता है।', en: "Each member needs Aadhaar, with the name exactly as on Aadhaar." }, verification: { status: 'verified', sourceId: 'rc_manual', lastVerified: D, note: 'Other member fields are not listed in the manual.' } },
    { id: 'annexure', text: { hi: 'आख़िरी चरण में Annexure (हाँ/नहीं) और घोषणा भरनी होती है। Annexure का मतलब मैनुअल में नहीं लिखा है।', en: 'The final step asks an Annexure Yes/No question and a declaration. The manual does not explain what the Annexure means.' }, verification: { status: 'unverified', sourceId: 'rc_manual', lastVerified: D, note: 'Step verified; meaning of Annexure not stated.' } },
    { id: 'docs_required', text: { hi: 'नए राशन कार्ड के आवेदन में ये सभी दस्तावेज़ लगते हैं।', en: 'A new ration card application needs all of these documents.' }, verification: { status: 'verified', sourceId: 'rc_manual', lastVerified: D } },
    { id: 'get_bank_account', text: { hi: 'बैंक खाता नहीं है तो पास की बैंक शाखा में आधार के साथ साधारण बचत (जन धन) खाता खुलवा सकते हैं, फिर उसकी पासबुक लगाएँ।', en: 'If you have no bank account, you can open a basic savings (Jan Dhan) account at a nearby bank branch with your Aadhaar, then use its passbook.' }, verification: { status: 'unverified', lastVerified: D, note: 'General banking guidance, not from the ration card manual.' } },
    { id: 'get_certificate_rtps', text: { hi: 'आय, जाति और निवास प्रमाण पत्र बिहार RTPS से बनते हैं: serviceonline.bihar.gov.in पर ऑनलाइन, या ब्लॉक ऑफ़िस के RTPS काउंटर पर।', en: 'Income, caste and residence certificates are issued through Bihar RTPS: online at serviceonline.bihar.gov.in, or at the RTPS counter in your block office.' }, verification: { status: 'unverified', sourceId: 'bihar_serviceplus_manual', lastVerified: D, note: 'Manual not opened during check.' } },
    { id: 'get_aadhaar', text: { hi: 'जिस सदस्य का आधार नहीं है, वह पास के आधार नामांकन केंद्र पर आधार बनवा सकता है।', en: 'A member without Aadhaar can enrol at a nearby Aadhaar enrolment centre.' }, verification: { status: 'unverified', lastVerified: D, note: 'UIDAI guidance not re-checked for this app.' } },
    { id: 'helpline', text: { hi: 'बिहार खाद्य हेल्पलाइन: 1800-3456-194', en: 'Bihar food helpline: 1800-3456-194' }, verification: { status: 'verified', sourceId: 'nfsa_bihar', lastVerified: D } },
    { id: 'processing_time', text: { hi: 'मुख्यमंत्री ने 30 दिन में कार्ड देने की घोषणा की है (समाचार, 12 नवंबर 2026)। यह गारंटी नहीं है।', en: 'The Chief Minister announced cards would be issued within 30 days (news report, 12 Nov 2026). This is not a guarantee.' }, verification: { status: 'unverified', sourceId: 'news_cm_30days', lastVerified: D } },
    { id: 'head_of_household', text: { hi: 'कानून के अनुसार 18 साल या उससे बड़ी सबसे बड़ी महिला राशन कार्ड पर परिवार की मुखिया होती है।', en: 'Under the NFSA, the eldest woman aged 18 or above is the head of household on the ration card.' }, verification: { status: 'verified', sourceId: 'nfsa_act', lastVerified: D, note: 'Rule confirmed on nfsa.gov.in; section number not confirmed.' } },
    { id: 'phh_criteria', text: { hi: 'बिहार में PHH (प्राथमिकता परिवार) के मानदंड हमें आधिकारिक रूप से नहीं मिले। अधिकारी आय, ज़मीन, सरकारी नौकरी, पक्का घर जैसी बातें देख सकते हैं।', en: 'We could not source Bihar\'s official PHH (priority household) criteria. The officer may consider things like income, land, a government job or a pucca house.' }, verification: { status: 'sample', sourceId: 'fcp_bihar', lastVerified: D, note: 'Official criteria not found within the time-box; examples only.' } },
    { id: 'entitlement', text: { hi: 'NFSA के अनुसार: अंत्योदय (AAY) परिवार को 35 किलो प्रति माह, प्राथमिकता परिवार (PHH) को 5 किलो प्रति व्यक्ति प्रति माह।', en: 'Under the NFSA: Antyodaya (AAY) households get 35 kg per month; priority households (PHH) get 5 kg per person per month.' }, verification: { status: 'verified', sourceId: 'nfsa_features', lastVerified: D } },
  ],
});

export const factById = (id: string): Fact => {
  const f = NEW_RATION_CARD.facts.find((x) => x.id === id) ?? ADD_MEMBER_FACTS.find((x) => x.id === id);
  if (!f) throw new Error(`Unknown KB fact ${id}`);
  return f;
};

