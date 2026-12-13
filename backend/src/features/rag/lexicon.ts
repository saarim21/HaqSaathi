// How people actually say it (Hinglish, Devanagari, common spellings) → the English words the document uses.
// Prefer adding an entry here over special cases elsewhere (CLAUDE.md).
const SYN: Record<string, string[]> = {
  aadhar: ['aadhaar'], adhar: ['aadhaar'], adhaar: ['aadhaar'], aadhaar: ['aadhaar'], आधार: ['aadhaar'], uid: ['aadhaar'],
  naam: ['name'], नाम: ['name'], spelling: ['name', 'correction', 'ordinary'],
  pata: ['address'], पता: ['address'], ghar: ['address'], address: ['address'], addres: ['address'],
  galat: ['wrong', 'incorrect', 'correction'], गलत: ['wrong', 'incorrect', 'correction'], wrong: ['incorrect', 'correction'], mistake: ['wrong', 'correction'], galti: ['wrong', 'correction'], गलती: ['wrong', 'correction'],
  badalna: ['change', 'update'], badal: ['change', 'update'], badlo: ['change', 'update'], badalni: ['change', 'update'], बदल: ['change', 'update'], बदलना: ['change', 'update'], बदलें: ['change', 'update'], बदलवाना: ['change', 'update'], badalwana: ['change', 'update'], badle: ['change', 'update'], change: ['update'], update: ['change'],
  sudhar: ['correction', 'update'], sudharna: ['correction', 'update'], सुधार: ['correction', 'update'], theek: ['correction'], thik: ['correction'], ठीक: ['correction'], correct: ['correction'],
  born: ['birth'], birthday: ['birth', 'date'], janm: ['birth'], janam: ['birth'], जन्म: ['birth'], tithi: ['date'], तिथि: ['date'], umar: ['age', 'birth'], उम्र: ['age', 'birth'],
  जन्मतिथि: ['birth', 'date'], janmtithi: ['birth', 'date'], dob: ['birth', 'date'],
  purana: ['old'], पुराना: ['old'], band: ['unavailable', 'old'], बंद: ['unavailable', 'old'], naya: ['new'], नया: ['new'],
  ling: ['gender'], लिंग: ['gender'],
  mobile: ['mobile', 'phone'], मोबाइल: ['mobile', 'phone'], phone: ['mobile'], number: ['number'], link: ['link'], jodna: ['link'], जोड़ना: ['link'],
  photo: ['photo', 'photograph'], फोटो: ['photo'], tasveer: ['photo'],
  ungli: ['fingerprint', 'biometric'], fingerprint: ['biometric'], aankh: ['iris', 'biometric'], biometric: ['biometric'],
  kendra: ['centre', 'center'], केंद्र: ['centre', 'center'], center: ['centre'], centre: ['center'], office: ['centre'],
  shulk: ['fee', 'charges'], फीस: ['fee', 'charges'], fee: ['charges'], शुल्क: ['fee', 'charge'], paisa: ['fee'], paise: ['fee'], cost: ['fee', 'charges'], charge: ['fee', 'charges'], fees: ['fee', 'charges'],
  kho: ['lost', 'retrieval', 'recovery'], khoya: ['lost', 'retrieval', 'recovery'], khoyi: ['lost', 'retrieval', 'recovery'], खो: ['lost', 'retrieval', 'recovery'], lost: ['retrieval', 'recovery'], gum: ['lost', 'retrieval'],
  bacche: ['child', 'children'], baccha: ['child'], bachcha: ['child'], बच्चे: ['child'], बच्चा: ['child'], baal: ['child'],
  dastavez: ['document', 'proof'], dastavej: ['document', 'proof'], kagaz: ['document', 'proof'], kagzat: ['document', 'proof'], दस्तावेज: ['document', 'proof'], कागज: ['document', 'proof'], proof: ['document'], document: ['proof'],
  kab: ['time', 'days'], din: ['days'], दिन: ['days'], samay: ['time'], समय: ['time'],
  kahan: ['where', 'centre'], कहाँ: ['where', 'centre'], kahaan: ['where', 'centre'],
  online: ['online', 'portal'], ऑनलाइन: ['online', 'portal'], website: ['online', 'portal'], app: ['online', 'maadhaar'],
  download: ['download', 'eaadhaar'], print: ['download'],
  father: ['family', 'head'], mother: ['family', 'head'], papa: ['family', 'head'], pita: ['family', 'head'], पिता: ['family', 'head'], maa: ['family', 'head'], माँ: ['family', 'head'], husband: ['family', 'head'], pati: ['family', 'head'], पति: ['family', 'head'], parivar: ['family'], परिवार: ['family'],
  shaadi: ['marriage', 'married', 'surname'], शादी: ['marriage', 'married', 'surname'], vivah: ['marriage', 'married'], married: ['marriage'], talaq: ['divorce'], तलाक: ['divorce'],
  reject: ['rejected'], rijekt: ['rejected'], रिजेक्ट: ['rejected'], अस्वीकार: ['rejected'], radd: ['rejected'], रद्द: ['rejected'],
  // Ration card (spec 019 AC-20)
  ration: ['ration', 'nfsa'], राशन: ['ration', 'nfsa'], rashan: ['ration'], anaj: ['grain', 'entitlement'], anaaj: ['grain', 'entitlement'], अनाज: ['grain', 'entitlement'], gehu: ['grain'], गेहूं: ['grain'], chawal: ['grain'], चावल: ['grain'], kg: ['kg', 'entitlement'], kilo: ['kg', 'entitlement'], किलो: ['kg', 'entitlement'], quantity: ['quantity', 'entitlement'], matra: ['quantity', 'entitlement'], मात्रा: ['quantity', 'entitlement'],
  mukhiya: ['head', 'household'], मुखिया: ['head', 'household'], head: ['head', 'household'],
  eligible: ['eligibility', 'criteria'], eligibility: ['criteria'], patr: ['eligibility'], पात्र: ['eligibility'], yogya: ['eligibility'],
  rajya: ['state'], राज्य: ['state'], dusre: ['another', 'onorc'], दूसरे: ['another', 'onorc'], other: ['another'], portability: ['onorc', 'another'], onorc: ['onorc'], migrate: ['another', 'onorc'], bahar: ['another', 'onorc'],
  shikayat: ['complaint', 'grievances'], शिकायत: ['complaint', 'grievances'], complaint: ['grievances'], grievance: ['complaint'],
  dukan: ['shops', 'fair'], दुकान: ['shops', 'fair'], dealer: ['shops', 'fair'], shop: ['shops'], kotedar: ['shops', 'fair'], डीलर: ['shops', 'fair'],
  aay: ['aay'], antyodaya: ['aay'], phh: ['phh'],
  split: ['split', 'household'], alag: ['split'], अलग: ['split'], bihar: ['bihar'], बिहार: ['bihar'],
  pending: ['pending', 'status'], atka: ['pending', 'status'], अटका: ['pending', 'status'],
};

export function expandSynonyms(words: string[]): string[] {
  const out = [...words];
  for (const w of words) for (const s of SYN[w] ?? []) if (s !== w) out.push(s);
  return out;
}
