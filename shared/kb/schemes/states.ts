// State schemes (spec 014 AC-15). Covered: Bihar, Karnataka, Tamil Nadu, Delhi, Maharashtra.
// Researched 2026-12-12 by web search. Most state criteria came from secondary sites, so they are unverified
// ("Needs official confirmation", capped at "possibly") unless an official source stated them.
import { r, t, unverified, verified, STUDENT } from './helpers';

export const STATE_SCHEMES = [
  // ---- Bihar ----
  {
    id: 'nfsa_bihar', state: 'BR', listBased: true,
    name: t('Ration card under NFSA (Bihar)', 'NFSA राशन कार्ड (बिहार)'),
    benefit: t('Subsidised foodgrains: 35 kg per AAY household or 5 kg per PHH person each month.', 'सस्ता अनाज: हर महीने AAY परिवार को 35 किलो या PHH में हर व्यक्ति को 5 किलो।'),
    applyUrl: 'https://rconline.bihar.gov.in/',
    requires: [r('rationCard', 'eq', 'none')],
    anyOf: [], excludes: [],
    // NFSA: each State/UT frames its own criteria; Bihar's are not sourced yet.
    extraNeed: t("Bihar's household criteria, checked at the RTPS counter or block office", 'बिहार के परिवार मानदंड, RTPS काउंटर या प्रखंड कार्यालय पर जाँच'),
    verification: unverified('nfsa_features', 'State sets PHH criteria; Bihar criteria not yet sourced.'),
  },
  {
    id: 'br_mvpy', state: 'BR',
    name: t('Mukhyamantri Vridhjan Pension (Bihar old-age pension)', 'मुख्यमंत्री वृद्धजन पेंशन योजना (बिहार)'),
    benefit: t('Monthly pension for Bihar residents aged 60 and above.', '60 साल और उससे ऊपर के बिहार निवासियों को मासिक पेंशन।'),
    applyUrl: 'https://sspmis.bihar.gov.in/',
    requires: [r('age', 'gte', 60)],
    anyOf: [], excludes: [],
    extraNeed: t('permanent residence in Bihar; not already getting another government pension', 'बिहार का स्थायी निवासी; पहले से कोई दूसरी सरकारी पेंशन न मिलती हो'),
    verification: unverified('mvpy_myscheme', 'Age 60+ widely reported; other-pension rule and current amount not confirmed officially.'),
  },
  {
    id: 'br_kanya_utthan', state: 'BR',
    name: t('Mukhyamantri Kanya Utthan Yojana (Bihar)', 'मुख्यमंत्री कन्या उत्थान योजना (बिहार)'),
    benefit: t('A one-time incentive for girls who pass class 12 or graduate.', 'कक्षा 12 पास करने या स्नातक होने पर लड़कियों को एकमुश्त प्रोत्साहन राशि।'),
    applyUrl: 'https://medhasoft.bihar.gov.in/',
    requires: [r('gender', 'eq', 'female')],
    anyOf: [], excludes: [],
    extraNeed: t('passing class 12 (unmarried) or graduating from a Bihar institution, in an open application window', 'कक्षा 12 पास (अविवाहित) या बिहार के संस्थान से स्नातक, आवेदन खुले होने पर'),
    verification: unverified('mkuy_myscheme', 'Amounts and the unmarried condition differ across sources.'),
  },
  {
    id: 'br_bscc', state: 'BR',
    name: t('Bihar Student Credit Card', 'बिहार स्टूडेंट क्रेडिट कार्ड'),
    benefit: t('Low-interest education loan up to ₹4 lakh for higher studies.', 'उच्च शिक्षा के लिए ₹4 लाख तक कम ब्याज़ का शिक्षा कर्ज़।'),
    applyUrl: 'https://www.7nishchay-yuvaupmission.bihar.gov.in/',
    requires: [r('student', 'eq', 'yes'), r('age', 'lte', 25)],
    anyOf: [], excludes: [],
    extraNeed: t('class 12 passed and admission to a higher-education course', 'कक्षा 12 पास और उच्च शिक्षा में दाख़िला'),
    verification: unverified('bscc_myscheme', 'Age limit reported as 25; lower bound and interest rates differ across sources.'),
  },
  // ---- Karnataka ----
  {
    id: 'ka_gruha_lakshmi', state: 'KA',
    name: t('Gruha Lakshmi (Karnataka)', 'गृह लक्ष्मी (कर्नाटक)'),
    benefit: t('₹2,000 a month to the woman head of the household.', 'घर की महिला मुखिया को ₹2,000 महीना।'),
    applyUrl: 'https://sevasindhugs.karnataka.gov.in/',
    requires: [r('gender', 'eq', 'female'), r('age', 'gte', 18)],
    anyOf: [], excludes: [],
    extraNeed: t('being named the head of the family on the ration card', 'राशन कार्ड पर परिवार की मुखिया के रूप में नाम'),
    verification: unverified('ka_sevasindhu', 'Exclusions (e.g. taxpayers) not confirmed in an official source.'),
  },
  {
    id: 'ka_yuva_nidhi', state: 'KA',
    name: t('Yuva Nidhi (Karnataka unemployment allowance)', 'युवा निधि (कर्नाटक बेरोज़गारी भत्ता)'),
    benefit: t('₹3,000 a month for unemployed graduates, ₹1,500 for diploma holders, for up to 2 years.', 'बेरोज़गार स्नातकों को ₹3,000 और डिप्लोमा वालों को ₹1,500 महीना, 2 साल तक।'),
    applyUrl: 'https://sevasindhugs.karnataka.gov.in/',
    requires: [r('employment', 'eq', 'unemployed')],
    anyOf: [], excludes: [STUDENT],
    extraNeed: t('a recent degree or diploma, Karnataka domicile, and not studying further', 'हाल की डिग्री या डिप्लोमा, कर्नाटक निवासी, और आगे पढ़ाई नहीं कर रहे'),
    verification: unverified('ka_sevasindhu', 'Passing-year window comes from the 2023 order; later windows not confirmed.'),
  },
  // ---- Tamil Nadu ----
  {
    id: 'tn_magalir_urimai', state: 'TN',
    name: t('Kalaignar Magalir Urimai Thogai (Tamil Nadu)', 'कलैञर मगलिर उरिमै तोगै (तमिलनाडु)'),
    benefit: t('₹1,000 a month to women heads of family.', 'परिवार की महिला मुखिया को ₹1,000 महीना।'),
    applyUrl: 'https://kmut.tn.gov.in/',
    requires: [r('gender', 'eq', 'female'), r('age', 'gte', 21), r('income', 'lte', 250_000)],
    anyOf: [], excludes: [],
    extraNeed: t('being the woman head of family (one per ration card); land and electricity limits apply', 'परिवार की महिला मुखिया होना (एक राशन कार्ड पर एक); ज़मीन और बिजली की सीमा लागू'),
    verification: unverified('tn_kmut', 'Criteria from news reports of the government order, not the portal.'),
  },
  {
    id: 'tn_pudhumai_penn', state: 'TN',
    name: t('Pudhumai Penn (Tamil Nadu)', 'पुदुमै पेण (तमिलनाडु)'),
    benefit: t('₹1,000 a month to girls who studied in government schools and go on to college.', 'सरकारी स्कूल से पढ़कर कॉलेज जाने वाली छात्राओं को ₹1,000 महीना।'),
    applyUrl: 'https://www.pudhumaipenn.tn.gov.in/',
    requires: [r('gender', 'eq', 'female'), r('student', 'eq', 'yes')],
    anyOf: [], excludes: [],
    extraNeed: t('schooling in a government school and now in higher education', 'सरकारी स्कूल में पढ़ाई और अब उच्च शिक्षा में'),
    verification: unverified('tn_pudhumaipenn', 'Only a summary found; detailed criteria not read.'),
  },
  // ---- Delhi ----
  {
    id: 'dl_old_age', state: 'DL',
    name: t('Old Age Assistance (Delhi)', 'वृद्धावस्था सहायता (दिल्ली)'),
    benefit: t('Monthly pension for older Delhi residents with low income.', 'कम आमदनी वाले बुज़ुर्ग दिल्ली निवासियों को मासिक पेंशन।'),
    applyUrl: 'https://edistrict.delhigovt.nic.in/',
    requires: [r('age', 'gte', 60), r('income', 'lte', 100_000)],
    anyOf: [], excludes: [],
    extraNeed: t('at least 5 years living in Delhi and no other government pension', 'दिल्ली में कम से कम 5 साल रहना और कोई दूसरी सरकारी पेंशन न हो'),
    verification: unverified('dl_oaa', 'Age 60 official; ₹1 lakh income cap from secondary sources.'),
  },
  // ---- Maharashtra ----
  {
    id: 'mh_ladki_bahin', state: 'MH',
    name: t('Mukhyamantri Majhi Ladki Bahin Yojana (Maharashtra)', 'मुख्यमंत्री माझी लाडकी बहीण योजना (महाराष्ट्र)'),
    benefit: t('₹1,500 a month to women aged 21 to 65 in lower-income families.', 'कम आमदनी वाले परिवारों की 21 से 65 साल की महिलाओं को ₹1,500 महीना।'),
    applyUrl: 'https://ladakibahin.maharashtra.gov.in/',
    requires: [r('gender', 'eq', 'female'), r('age', 'gte', 21), r('age', 'lte', 65), r('income', 'lte', 250_000)],
    anyOf: [], excludes: [],
    note: t('Not if anyone in the family pays income tax.', 'परिवार में कोई आयकर देता हो तो पात्र नहीं।'),
    verification: verified('mh_mmlby'),
  },
  {
    id: 'mh_sanjay_gandhi', state: 'MH',
    name: t('Sanjay Gandhi Niradhar Anudan Yojana (Maharashtra)', 'संजय गांधी निराधार अनुदान योजना (महाराष्ट्र)'),
    benefit: t('Monthly support for destitute people such as widows, divorced women and people with disabilities.', 'विधवा, तलाकशुदा महिलाओं और दिव्यांग जैसे निराधार लोगों को मासिक सहायता।'),
    applyUrl: 'https://aaplesarkar.mahaonline.gov.in/',
    requires: [r('age', 'lte', 65)],
    anyOf: [r('maritalStatus', 'in', ['widowed', 'divorced_separated']), r('disability', 'eq', 'yes')],
    excludes: [],
    extraNeed: t('long residence in Maharashtra and family income under the limit for your category', 'महाराष्ट्र में लंबे समय से निवास और आपकी श्रेणी के लिए तय सीमा से कम पारिवारिक आमदनी'),
    verification: unverified('mh_sgn', 'Income limit varies by category and was not confirmed.'),
  },
];
