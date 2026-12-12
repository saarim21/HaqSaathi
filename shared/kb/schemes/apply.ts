// Documents to keep ready and how to apply, per scheme (spec 014 AC-21). Researched 2026-12-12 by web search.
// "verified" only where an official page (gov.in / nic.in / myScheme / PFRDA / PIB) listed the documents;
// everything else is unverified and shows "Needs official confirmation". The app never asks for or stores these documents.
import type { Bilingual } from '../schema';
import { t, unverified, verified } from './helpers';

const AADHAAR = t('Aadhaar card', 'आधार कार्ड');
const BANK = t('Bank passbook (account linked to Aadhaar)', 'बैंक पासबुक (आधार से जुड़ा खाता)');
const MOBILE = t('Mobile number linked to Aadhaar', 'आधार से जुड़ा मोबाइल नंबर');
const PHOTO = t('Passport-size photo', 'पासपोर्ट साइज़ फ़ोटो');
const RATION = t('Ration card', 'राशन कार्ड');
const BPL_PROOF = t('BPL card or BPL certificate', 'BPL कार्ड या BPL प्रमाण पत्र');
const AGE = t('Age proof (Aadhaar or birth certificate)', 'उम्र का प्रमाण (आधार या जन्म प्रमाण पत्र)');
const INCOME = t('Income certificate', 'आय प्रमाण पत्र');
const CASTE = t('Caste certificate', 'जाति प्रमाण पत्र');
const RESIDENCE = t('Residence / domicile certificate', 'निवास / डोमिसाइल प्रमाण पत्र');
const MARKSHEET = t('Last marksheet and admission or fee receipt', 'पिछली मार्कशीट और दाख़िला या फ़ीस रसीद');

const NSAP_HOW = t(
  'Get the form at your gram panchayat, block office or municipality and submit it there with the documents; some states also take it online on the state pension portal.',
  'फ़ॉर्म अपनी ग्राम पंचायत, ब्लॉक ऑफ़िस या नगर पालिका से लें और दस्तावेज़ों के साथ वहीं जमा करें; कुछ राज्यों में राज्य पेंशन पोर्टल पर ऑनलाइन भी होता है।',
);
const NSP_HOW = t(
  'Apply on the National Scholarship Portal (scholarships.gov.in) during the open window; your college verifies the application.',
  'खुली अवधि में नेशनल स्कॉलरशिप पोर्टल (scholarships.gov.in) पर आवेदन करें; आपका कॉलेज आवेदन की जाँच करता है।',
);
const NSP_DOCS = [AADHAAR, INCOME, CASTE, MARKSHEET, BANK];
const NSP_UNV = unverified('nsp_portal', 'Document list from secondary guides; each scholarship notification sets its own.');

type Apply = { documents: Bilingual[]; howToApply: Bilingual; docsVerification: { status: 'verified' | 'unverified'; sourceId: string; lastVerified: string; note?: string } };

export const APPLY: Record<string, Apply> = {
  pmuy: {
    documents: [AADHAAR, RATION, BANK, t('Proof of a poor household (SC/ST, AAY or PMAY-G card) or the 14-point declaration', 'गरीब परिवार का प्रमाण (SC/ST, AAY या PMAY-G कार्ड) या 14-बिंदु घोषणा')],
    howToApply: t('Apply online at pmuy.gov.in or at your nearest LPG distributor (Indane, HP or Bharat Gas).', 'pmuy.gov.in पर ऑनलाइन या अपने नज़दीकी LPG वितरक (इंडेन, HP या भारत गैस) पर आवेदन करें।'),
    docsVerification: unverified('pmuy_about', 'Document list not read on the portal.'),
  },
  nfsa: {
    documents: [AADHAAR, t('Aadhaar of every family member', 'परिवार के हर सदस्य का आधार'), INCOME, RESIDENCE, PHOTO],
    howToApply: t("Apply on your state's food and civil supplies portal or at the block / supply office.", 'अपने राज्य के खाद्य एवं आपूर्ति पोर्टल पर या ब्लॉक / आपूर्ति कार्यालय में आवेदन करें।'),
    docsVerification: unverified('nfsa_features', 'Each state sets its own document list.'),
  },
  ignoaps: { documents: [AADHAAR, AGE, BPL_PROOF, BANK, PHOTO], howToApply: NSAP_HOW, docsVerification: unverified('nsap_portal', 'Document list from state pension pages; varies by state.') },
  ignwps: {
    documents: [AADHAAR, t("Husband's death certificate", 'पति का मृत्यु प्रमाण पत्र'), AGE, BPL_PROOF, BANK, PHOTO],
    howToApply: NSAP_HOW,
    docsVerification: unverified('nsap_portal', 'Document list from state pension pages; varies by state.'),
  },
  igndps: {
    documents: [AADHAAR, t('Disability certificate or UDID card', 'दिव्यांगता प्रमाण पत्र या UDID कार्ड'), BPL_PROOF, BANK, PHOTO],
    howToApply: NSAP_HOW,
    docsVerification: unverified('nsap_portal', 'Document list from state pension pages; varies by state.'),
  },
  pmkisan: {
    documents: [AADHAAR, MOBILE, t('Land record in your name (khatauni / khasra / patta)', 'आपके नाम का ज़मीन का कागज़ (खतौनी / खसरा / पट्टा)'), BANK],
    howToApply: t('Register at pmkisan.gov.in under Farmers Corner → New Farmer Registration, or at a CSC. Complete e-KYC or the money will not come.', 'pmkisan.gov.in पर Farmers Corner → New Farmer Registration में या CSC पर पंजीकरण करें। e-KYC पूरा करें, नहीं तो पैसा नहीं आएगा।'),
    docsVerification: unverified('pmkisan_ekyc', 'e-KYC note confirms Aadhaar and mobile; land record list from secondary sources.'),
  },
  vayvandana: {
    documents: [AADHAAR, MOBILE],
    howToApply: t('Enrol yourself on the Ayushman app or beneficiary.nha.gov.in with Aadhaar e-KYC, or at an empanelled hospital or CSC.', 'आयुष्मान ऐप या beneficiary.nha.gov.in पर आधार e-KYC से ख़ुद नामांकन करें, या किसी सूचीबद्ध अस्पताल या CSC पर।'),
    docsVerification: unverified('vayvandana_pib', 'Steps from news guides; PIB confirms Aadhaar-based enrolment.'),
  },
  pmjay: {
    documents: [AADHAAR, t('Ration card or state family ID', 'राशन कार्ड या राज्य परिवार ID'), MOBILE],
    howToApply: t('Check your name on beneficiary.nha.gov.in or the Ayushman app; if listed, get the card made there, at a CSC or an empanelled hospital.', 'beneficiary.nha.gov.in या आयुष्मान ऐप पर अपना नाम देखें; नाम हो तो वहीं, CSC या सूचीबद्ध अस्पताल में कार्ड बनवाएँ।'),
    docsVerification: unverified('pmjay_portal', 'Document list from secondary sources; varies by state.'),
  },
  pmsym: {
    documents: [AADHAAR, t('Savings or Jan Dhan account with IFSC (passbook, cheque or statement)', 'IFSC के साथ बचत या जन धन खाता (पासबुक, चेक या स्टेटमेंट)'), t('Mobile number', 'मोबाइल नंबर')],
    howToApply: t('Visit a Common Service Centre (CSC): enrolment uses Aadhaar fingerprint, you pay the first contribution in cash, then it auto-debits monthly. You can also self-enrol at maandhan.in.', 'कॉमन सर्विस सेंटर (CSC) जाएँ: आधार अंगूठे से नामांकन, पहला अंशदान नकद, फिर हर महीने खाते से अपने-आप कटेगा। maandhan.in पर ख़ुद भी कर सकते हैं।'),
    docsVerification: verified('pmsym_enrol'),
  },
  apy: {
    documents: [AADHAAR, t('Savings account at a bank or post office', 'बैंक या डाकघर में बचत खाता'), t('Mobile number', 'मोबाइल नंबर')],
    howToApply: t('Fill the APY form at the bank or post office branch where you have your savings account, or through your bank\'s net banking.', 'जिस बैंक या डाकघर में बचत खाता है, वहाँ APY फ़ॉर्म भरें, या अपने बैंक की नेट बैंकिंग से।'),
    docsVerification: verified('apy_faq'),
  },
  pmvishwakarma: {
    documents: [AADHAAR, MOBILE, t('Bank account details', 'बैंक खाते का विवरण'), t("Ration card (or every family member's Aadhaar if you have none)", 'राशन कार्ड (न हो तो परिवार के हर सदस्य का आधार)')],
    howToApply: t('Register free at a Common Service Centre (CSC) with Aadhaar fingerprint; the gram panchayat or urban body then verifies your trade.', 'आधार अंगूठे से कॉमन सर्विस सेंटर (CSC) पर मुफ़्त पंजीकरण करें; फिर ग्राम पंचायत या नगर निकाय आपके काम की जाँच करता है।'),
    docsVerification: verified('pmv_myscheme'),
  },
  svanidhi: {
    documents: [t('Vending certificate, vendor ID, or recommendation letter from your town body', 'वेंडिंग प्रमाण पत्र, वेंडर ID, या नगर निकाय का सिफ़ारिश पत्र'), AADHAAR, MOBILE, BANK],
    howToApply: t('Apply at pmsvanidhi.mohua.gov.in, or get help at a CSC or from a bank agent; the bank sanctions the loan.', 'pmsvanidhi.mohua.gov.in पर आवेदन करें, या CSC या बैंक एजेंट से मदद लें; लोन बैंक मंज़ूर करता है।'),
    docsVerification: verified('svanidhi_faq'),
  },
  mudra: {
    documents: [t('ID proof (Aadhaar, voter ID, PAN or driving licence)', 'पहचान प्रमाण (आधार, वोटर ID, PAN या ड्राइविंग लाइसेंस)'), t('Address proof', 'पते का प्रमाण'), t('Proof of your business (licence or registration)', 'आपके काम / व्यवसाय का प्रमाण (लाइसेंस या पंजीकरण)'), PHOTO],
    howToApply: t('Apply at any bank, small finance bank or NBFC branch, or online on the JanSamarth portal.', 'किसी भी बैंक, स्मॉल फ़ाइनेंस बैंक या NBFC शाखा में, या JanSamarth पोर्टल पर ऑनलाइन आवेदन करें।'),
    docsVerification: verified('mudra_myscheme'),
  },
  standup: {
    documents: [t('ID and address proof', 'पहचान और पते का प्रमाण'), CASTE, t('Business plan / project report', 'बिज़नेस प्लान / प्रोजेक्ट रिपोर्ट'), t('Last 6 months bank statement', 'पिछले 6 महीने का बैंक स्टेटमेंट')],
    howToApply: t('Apply on standupmitra.in, directly at a bank branch, or through the Lead District Manager.', 'standupmitra.in पर, सीधे बैंक शाखा में, या लीड डिस्ट्रिक्ट मैनेजर के ज़रिए आवेदन करें।'),
    docsVerification: unverified('sui_myscheme', 'Document list from lender guides; banks set their own.'),
  },
  pms_sc: { documents: NSP_DOCS, howToApply: NSP_HOW, docsVerification: NSP_UNV },
  pms_st: { documents: NSP_DOCS, howToApply: NSP_HOW, docsVerification: NSP_UNV },
  pms_obc: { documents: NSP_DOCS, howToApply: NSP_HOW, docsVerification: NSP_UNV },
  pms_minority: { documents: [AADHAAR, INCOME, t('Minority community self-declaration', 'अल्पसंख्यक समुदाय की स्व-घोषणा'), MARKSHEET, BANK], howToApply: NSP_HOW, docsVerification: NSP_UNV },
  pmayg: {
    documents: [AADHAAR, BANK, t('Job card (MGNREGA), if you have one', 'जॉब कार्ड (मनरेगा), अगर है'), t('Mobile number', 'मोबाइल नंबर')],
    howToApply: t('Ask your gram panchayat secretary whether your family is on the Awaas+ list; if not, the survey can be done through the panchayat or the Awaas+ app.', 'अपने ग्राम पंचायत सचिव से पूछें कि आपका परिवार आवास+ सूची में है या नहीं; न हो तो सर्वे पंचायत या आवास+ ऐप से हो सकता है।'),
    docsVerification: unverified('pmayg_portal', 'Document list from secondary sources.'),
  },
  pmayu: {
    documents: [t('Aadhaar of every family member', 'परिवार के हर सदस्य का आधार'), INCOME, BANK, t('Caste certificate (if SC/ST/OBC)', 'जाति प्रमाण पत्र (अगर SC/ST/OBC)'), t('Land papers (only if building on your own plot)', 'ज़मीन के कागज़ (सिर्फ़ अपनी ज़मीन पर बनाने पर)')],
    howToApply: t('Apply online at pmay-urban.gov.in ("Apply for PMAY-U 2.0"), or at your municipality or a CSC.', 'pmay-urban.gov.in ("Apply for PMAY-U 2.0") पर ऑनलाइन, या अपनी नगर पालिका या CSC पर आवेदन करें।'),
    docsVerification: unverified('pmayu_mis', 'Document list from secondary sources.'),
  },
  nfsa_bihar: {
    documents: [t('Aadhaar of every family member', 'परिवार के हर सदस्य का आधार'), t('Family photo', 'परिवार की फ़ोटो'), BANK, t('Residence proof', 'निवास प्रमाण'), INCOME],
    howToApply: t('Apply on rconline.bihar.gov.in or at the RTPS counter of your block. Tap "Prepare ration card" below to get ready step by step.', 'rconline.bihar.gov.in पर या अपने ब्लॉक के RTPS काउंटर पर आवेदन करें। तैयारी के लिए नीचे "राशन कार्ड तैयार करें" दबाएँ।'),
    docsVerification: verified('rc_manual'),
  },
  br_mvpy: {
    documents: [AADHAAR, AGE, t('Voter ID', 'वोटर ID'), BANK, PHOTO],
    howToApply: t('Apply online on the SSPMIS portal or at the RTPS counter of your block or panchayat; keep the acknowledgement number.', 'SSPMIS पोर्टल पर ऑनलाइन या अपने ब्लॉक / पंचायत के RTPS काउंटर पर आवेदन करें; पावती नंबर संभाल कर रखें।'),
    docsVerification: unverified('mvpy_myscheme', 'Document list from secondary sources.'),
  },
  br_kanya_utthan: {
    documents: [t('Graduation marksheet or degree', 'स्नातक की मार्कशीट या डिग्री'), AADHAAR, t('Bank passbook (account in your name, linked to Aadhaar)', 'बैंक पासबुक (आपके नाम का, आधार से जुड़ा खाता)')],
    howToApply: t('Apply on the Medhasoft portal when the window opens after your result.', 'रिज़ल्ट के बाद खिड़की खुलने पर Medhasoft पोर्टल पर आवेदन करें।'),
    docsVerification: unverified('mkuy_myscheme', 'Document list from secondary sources.'),
  },
  br_bscc: {
    documents: [t('Aadhaar and PAN of you and a co-applicant (parent)', 'आपका और सह-आवेदक (माता-पिता) का आधार और PAN'), t('10th and 12th marksheets', '10वीं और 12वीं की मार्कशीट'), t('Admission letter and fee structure', 'दाख़िला पत्र और फ़ीस विवरण'), RESIDENCE],
    howToApply: t('Apply on the 7 Nishchay portal, then visit your district DRCC with original documents for verification.', '7 निश्चय पोर्टल पर आवेदन करें, फिर मूल दस्तावेज़ों के साथ अपने ज़िले के DRCC जाएँ।'),
    docsVerification: unverified('bscc_process', 'Process flow is official; document list from secondary sources.'),
  },
  ka_gruha_lakshmi: {
    documents: [AADHAAR, t('Ration card with your name as head of family', 'राशन कार्ड, जिसमें आप परिवार की मुखिया हों'), BANK, t("Husband's Aadhaar", 'पति का आधार')],
    howToApply: t('Apply on the Seva Sindhu portal or at a Grama One, Karnataka One or Bangalore One centre.', 'सेवा सिंधु पोर्टल पर या ग्राम वन, कर्नाटक वन या बेंगलुरु वन केंद्र पर आवेदन करें।'),
    docsVerification: unverified('ka_sevasindhu', 'Document list from secondary sources.'),
  },
  ka_yuva_nidhi: {
    documents: [AADHAAR, t('Degree or diploma certificate', 'डिग्री या डिप्लोमा प्रमाण पत्र'), RESIDENCE, BANK],
    howToApply: t('Apply on the Seva Sindhu portal (Yuva Nidhi link) and declare every month that you are still unemployed.', 'सेवा सिंधु पोर्टल (युवा निधि लिंक) पर आवेदन करें और हर महीने घोषित करें कि आप अभी भी बेरोज़गार हैं।'),
    docsVerification: unverified('ka_sevasindhu', 'Single secondary source found.'),
  },
  tn_magalir_urimai: {
    documents: [AADHAAR, t('Family (ration) card', 'परिवार (राशन) कार्ड'), BANK, MOBILE],
    howToApply: t('Apply at the registration camp at your ration shop or an e-Sevai centre when applications are open.', 'आवेदन खुलने पर अपनी राशन दुकान के पंजीकरण कैंप या ई-सेवई केंद्र पर आवेदन करें।'),
    docsVerification: unverified('tn_kmut', 'Document list from news reports.'),
  },
  tn_pudhumai_penn: {
    documents: [AADHAAR, t('School certificates showing classes 6–12 in a government school', 'कक्षा 6–12 सरकारी स्कूल में पढ़ने के प्रमाण पत्र'), t('College admission proof', 'कॉलेज दाख़िले का प्रमाण'), BANK],
    howToApply: t('Your college applies on the Pudhumai Penn portal; ask the college scholarship desk.', 'आपका कॉलेज पुदुमई पेण पोर्टल पर आवेदन करता है; कॉलेज के स्कॉलरशिप डेस्क से पूछें।'),
    docsVerification: unverified('tn_pudhumaipenn', 'Document list not confirmed.'),
  },
  dl_old_age: {
    documents: [AADHAAR, AGE, t('Delhi residence proof (5 years)', 'दिल्ली निवास प्रमाण (5 साल)'), INCOME, BANK, PHOTO],
    howToApply: t('Apply on the Delhi e-District portal (edistrict.delhigovt.nic.in).', 'दिल्ली ई-डिस्ट्रिक्ट पोर्टल (edistrict.delhigovt.nic.in) पर आवेदन करें।'),
    docsVerification: unverified('dl_oaa', 'Document list from secondary sources.'),
  },
  mh_ladki_bahin: {
    documents: [AADHAAR, t('Maharashtra domicile proof (or birth certificate / ration card)', 'महाराष्ट्र निवास प्रमाण (या जन्म प्रमाण पत्र / राशन कार्ड)'), t('Income certificate (not needed with a yellow or orange ration card)', 'आय प्रमाण पत्र (पीले या नारंगी राशन कार्ड पर ज़रूरी नहीं)'), BANK, PHOTO],
    howToApply: t('Apply on ladakibahin.maharashtra.gov.in, the Nari Shakti Doot app, or at the anganwadi / ward office.', 'ladakibahin.maharashtra.gov.in, नारी शक्ति दूत ऐप, या आंगनवाड़ी / वार्ड ऑफ़िस में आवेदन करें।'),
    docsVerification: unverified('mh_mmlby', 'Document list not re-read on the portal.'),
  },
  mh_sanjay_gandhi: {
    documents: [AADHAAR, AGE, INCOME, RESIDENCE, t("Widow: husband's death certificate; disability: disability certificate", 'विधवा: पति का मृत्यु प्रमाण पत्र; दिव्यांग: दिव्यांगता प्रमाण पत्र'), BANK],
    howToApply: t('Apply on the Aaple Sarkar portal or at the tehsil office (Sanjay Gandhi Niradhar branch).', 'आपले सरकार पोर्टल पर या तहसील ऑफ़िस (संजय गांधी निराधार शाखा) में आवेदन करें।'),
    docsVerification: unverified('mh_sgn', 'Document list from secondary sources.'),
  },
};
