import { FaqFact } from './schema';

// Facts Saathi may say (spec 017). Every item has a source and a status; "unverified" ones are shown
// with "Needs official confirmation". Nothing here was written by an AI at runtime.
const D = '2026-12-12';
const v = (sourceId: string, note?: string) => ({ status: 'verified' as const, sourceId, lastVerified: D, ...(note ? { note } : {}) });
const u = (sourceId: string, note: string) => ({ status: 'unverified' as const, sourceId, lastVerified: D, note });

export const FAQ = FaqFact.array().parse([
  // ---- ration card ----
  { id: 'r_help_fill', scheme: 'ration', topic: 'help_fill',
    text: { hi: 'फ़ॉर्म आप ख़ुद ऑनलाइन भर सकते हैं, या ब्लॉक ऑफ़िस के RTPS काउंटर (नागरिक सुविधा केंद्र) पर मदद ले सकते हैं। CSC (कॉमन सर्विस सेंटर) से भी ऑनलाइन आवेदन होता है।', en: 'You can fill the form online yourself, or get help at the RTPS counter (Citizen Facilitation Centre) at your block office. Common Service Centres (CSC) can also apply online for you.' },
    verification: u('bihar_serviceplus_manual', 'Official manual lists RTPS counter/CFC and CSC; manual not opened during check.') },
  { id: 'r_apply_online', scheme: 'ration', topic: 'apply_online',
    text: { hi: 'ऑनलाइन आवेदन की वेबसाइट: rconline.bihar.gov.in', en: 'Apply online at: rconline.bihar.gov.in' },
    url: 'https://rconline.bihar.gov.in', verification: v('rc_manual') },
  { id: 'r_fees', scheme: 'ration', topic: 'fees',
    text: { hi: 'ख़ुद ऑनलाइन आवेदन करने पर कोई सरकारी फ़ीस नहीं बताई गई है। CSC थोड़ा सेवा शुल्क ले सकता है, पहले पूछ लें। कार्ड दिलाने के नाम पर पैसे माँगने वाले एजेंट से बचें।', en: 'No government fee is listed for applying online yourself. A CSC may charge a small service fee, so ask first. Avoid agents who ask for money to "get" you a card.' },
    verification: u('india_services', 'No official fee schedule found; guides say self-application is free.') },
  { id: 'r_office_hours', scheme: 'ration', topic: 'office_hours',
    text: { hi: 'ब्लॉक RTPS काउंटर का समय हमें किसी आधिकारिक पेज पर नहीं मिला। जाने से पहले हेल्पलाइन पर या ब्लॉक ऑफ़िस से पूछ लें। ऑनलाइन आवेदन कभी भी कर सकते हैं।', en: "We could not find the block RTPS counter's hours on an official page. Ask the helpline or the block office before going. You can apply online at any time." },
    verification: u('rc_manual', 'Hours not published on pages we could open.') },
  { id: 'r_bring_originals', scheme: 'ration', topic: 'what_to_bring',
    text: { hi: 'ऑनलाइन फ़ॉर्म में ये दस्तावेज़ अपलोड होते हैं। काउंटर पर जाएँ तो इनकी कॉपी और असली दोनों साथ रखें।', en: 'These documents are uploaded in the online form. If you go to a counter, carry copies and the originals.' },
    verification: u('rc_manual', 'Upload list verified (RCMS manual); carrying originals is common practice, not stated.') },
  { id: 'r_status', scheme: 'ration', topic: 'status_check',
    text: { hi: 'आवेदन के बाद मिला RTPS नंबर संभालकर रखें। स्टेटस RCMS के "आवेदन स्थिति" पेज पर ज़िला, अनुमंडल और RTPS नंबर डालकर देख सकते हैं।', en: 'Keep the RTPS number you get after applying. You can check the status on the RCMS "application status" page by entering your district, subdivision and RTPS number.' },
    url: 'https://rcms.bihar.gov.in/RCIssueSystem/AwedanStatus.aspx',
    verification: u('rcms_status', 'Steps from guides; the official status page did not load during check.') },
  { id: 'r_rejected', scheme: 'ration', topic: 'rejected',
    text: { hi: 'आवेदन अस्वीकार हो, देर हो या आप संतुष्ट न हों तो RTPS अपील पोर्टल पर ऑनलाइन प्रथम अपील, और फिर द्वितीय अपील कर सकते हैं। तय समय में काम न हो तो सिस्टम ख़ुद अपील दर्ज करता है। अपील की स्थिति भी वहीं देख सकते हैं।', en: 'If your application is rejected, delayed or you are not satisfied, you can file a first appeal, then a second appeal, online on the RTPS Appeal portal. If the work is not done in time, the system files an appeal automatically. You can track the appeal there too.' },
    url: 'https://rtpsappeal.bihar.gov.in', verification: v('rtps_appeal') },
  { id: 'r_nearest', scheme: 'ration', topic: 'nearest_office',
    text: { hi: 'राशन कार्ड के लिए अपने ब्लॉक ऑफ़िस का RTPS काउंटर या पास का CSC सबसे नज़दीकी जगह है।', en: 'For a ration card, the nearest place is the RTPS counter at your block office or a nearby CSC.' },
    verification: u('bihar_serviceplus_manual', 'Office types from the official manual (not opened); no office addresses are listed here.') },
  // From the NFSA "FAQ for Mera Ration 2.0 App" (PDF read in full, 6 questions).
  { id: 'r_mera_ration', scheme: 'ration', topic: 'mera_ration',
    text: { hi: '"मेरा राशन" ऐप भारत सरकार के NIC का ऐप है, NFSA राशन कार्ड वालों के लिए। इसमें आप अपने राशन कार्ड की जानकारी, हर महीने कितना अनाज मिलेगा, पिछली राशन लेन-देन, और पास की राशन दुकान (FPS) देख सकते हैं।', en: 'The Mera Ration app is made by NIC, Government of India, for NFSA ration card holders. In it you can see your ration card details, your monthly grain entitlement, your past ration transactions, and nearby ration shops (Fair Price Shops).' },
    verification: v('nfsa_mera_ration_faq') },
  { id: 'r_onorc', scheme: 'ration', topic: 'onorc',
    text: { hi: '"एक देश एक राशन कार्ड" (ONORC) में आप अपने इसी NFSA राशन कार्ड से देश की किसी भी राशन दुकान (FPS) से अपना अनाज ले सकते हैं।', en: 'Under One Nation One Ration Card (ONORC), you can collect your grain from any ration shop (Fair Price Shop) in the country with your existing NFSA ration card.' },
    verification: v('nfsa_mera_ration_faq') },
  { id: 'r_check_entitlement', scheme: 'ration', topic: 'check_entitlement',
    text: { hi: 'कार्ड बनने के बाद, हर महीने कितना और कौन सा अनाज मिलेगा, यह "मेरा राशन" ऐप के डैशबोर्ड पर दिखता है।', en: 'Once you have the card, the Mera Ration app dashboard shows how much and which grain you get each month.' },
    verification: v('nfsa_mera_ration_faq') },
  { id: 'r_grievance', scheme: 'ration', topic: 'grievance',
    text: { hi: 'राशन से जुड़ी शिकायत "मेरा राशन" ऐप में भी दर्ज कर सकते हैं और उसकी स्थिति वहीं देख सकते हैं।', en: 'You can also file a ration complaint in the Mera Ration app and track it there.' },
    verification: v('nfsa_mera_ration_faq') },
  // ---- Ayushman Vay Vandana (70+) ----
  { id: 'vv_who', scheme: 'vayvandana', topic: 'vv_who',
    text: { hi: '70 साल या उससे ज़्यादा उम्र का हर व्यक्ति, आमदनी चाहे जो हो। उम्र आधार में दर्ज उम्र से मानी जाती है।', en: 'Everyone aged 70 or above, whatever their income. Age is taken from Aadhaar.' },
    verification: v('vayvandana_pib') },
  { id: 'vv_benefit', scheme: 'vayvandana', topic: 'vv_benefit',
    text: { hi: 'साल में ₹5 लाख तक मुफ़्त अस्पताल इलाज, सूचीबद्ध (empanelled) अस्पतालों में।', en: 'Free hospital treatment up to ₹5 lakh a year at empanelled hospitals.' },
    verification: v('vayvandana_pib') },
  { id: 'vv_documents', scheme: 'vayvandana', topic: 'vv_documents',
    text: { hi: 'आधार (e-KYC होता है) और मोबाइल नंबर।', en: 'Aadhaar (e-KYC is done) and a mobile number.' },
    verification: v('vayvandana_pib', 'Aadhaar e-KYC per PIB; mobile login per NHA portal.') },
  { id: 'vv_how', scheme: 'vayvandana', topic: 'vv_how',
    text: { hi: 'आयुष्मान ऐप से ख़ुद कार्ड बना सकते हैं, या beneficiary.nha.gov.in पर मोबाइल नंबर से लॉगिन करके। मदद चाहिए तो पास के CSC या सूचीबद्ध अस्पताल में जाएँ।', en: 'You can make the card yourself on the Ayushman app, or by logging in with your mobile number on beneficiary.nha.gov.in. For help, go to a nearby CSC or empanelled hospital.' },
    url: 'https://beneficiary.nha.gov.in/', verification: v('nha_beneficiary', 'App and portal on NHA page; CSC/hospital help per PIB.') },
  { id: 'vv_where', scheme: 'vayvandana', topic: 'vv_where',
    text: { hi: 'पास के सूचीबद्ध अस्पताल NHA पोर्टल के "सूचीबद्ध अस्पताल खोजें" से मिलते हैं।', en: 'Find nearby empanelled hospitals with "Find Empanelled Hospital" on the NHA portal.' },
    url: 'https://hospitals.pmjay.gov.in/Search/', verification: v('nha_beneficiary') },
  { id: 'vv_visit', scheme: 'vayvandana', topic: 'vv_visit',
    text: { hi: 'हमें किसी आधिकारिक पेज पर अपॉइंटमेंट की व्यवस्था नहीं मिली। CSC या अस्पताल सीधे जा सकते हैं; आधार और मोबाइल साथ रखें, OTP उसी मोबाइल पर आएगा।', en: 'We found no appointment system on an official page. You can go straight to a CSC or hospital; carry Aadhaar and the mobile phone, as the OTP comes to it.' },
    verification: u('nha_beneficiary', 'No appointment system found; OTP-on-mobile inferred from mobile login.') },
  { id: 'vv_status', scheme: 'vayvandana', topic: 'vv_status',
    text: { hi: 'कार्ड का स्टेटस beneficiary.nha.gov.in पर "Check Status" से देख सकते हैं।', en: 'Check your card status with "Check Status" on beneficiary.nha.gov.in.' },
    url: 'https://beneficiary.nha.gov.in/', verification: v('nha_beneficiary') },
  { id: 'vv_rejected', scheme: 'vayvandana', topic: 'vv_rejected',
    text: { hi: 'कार्ड न बने तो पहले आधार की उम्र और e-KYC देखें: पोर्टल पर "Redo e-KYC" और "Link Aadhaar" की सुविधा है। फिर भी दिक्कत हो तो 14555 पर फ़ोन करें।', en: 'If the card is not made, first check the age on Aadhaar and the e-KYC: the portal has "Redo e-KYC" and "Link Aadhaar". If it still fails, call 14555.' },
    url: 'https://beneficiary.nha.gov.in/', verification: v('nha_beneficiary') },
  { id: 'vv_helpline', scheme: 'vayvandana', topic: 'vv_helpline',
    text: { hi: 'आयुष्मान टोल-फ़्री कॉल सेंटर: 14555', en: 'Ayushman toll-free call centre: 14555' },
    verification: v('nha_beneficiary') },
  { id: 'vv_fees', scheme: 'vayvandana', topic: 'vv_fees',
    text: { hi: 'कार्ड बनवाने की कोई सरकारी फ़ीस हमें नहीं मिली; CSC सेवा शुल्क ले सकता है, पहले पूछ लें।', en: 'We found no government fee for making the card; a CSC may charge a service fee, so ask first.' },
    verification: u('vayvandana_pib', 'No fee stated on pages opened.') },
]);

export const faqFor = (scheme: 'ration' | 'vayvandana', topic: string) => FAQ.filter((f) => f.scheme === scheme && f.topic === topic);
export const faqById = (id: string) => FAQ.find((f) => f.id === id);
