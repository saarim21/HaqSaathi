// Question intents and scheme words for Saathi (spec 017). Pure and import-light, so the chat engine
// can use it to hand questions over to Saathi without an import cycle.
import { normaliseText } from '../engine/normalise';
import { cleanUtterance } from '../engine/utterance';

export type Scheme = 'ration' | 'vayvandana';
export type Intent =
  | 'nearest' | 'status' | 'rejected' | 'help_fill' | 'fees' | 'office_hours' | 'what_to_bring' | 'visit'
  | 'documents' | 'mera_ration' | 'onorc' | 'who' | 'benefit' | 'how' | 'helpline' | 'time' | 'annexure' | 'antyodaya' | 'head' | 'next_steps';

/** Order matters: more specific intents first ("paas ka office" is nearest, not how). */
const INTENTS: Array<[Intent, string[]]> = [
  ['onorc', ['one nation', 'onorc', 'ek desh ek', 'kisi bhi dukan', 'kisi bhi rashan dukan', 'kisi bhi ration dukan', 'dusre rajya', 'doosre rajya', 'dusre state', 'doosre state', 'other state', 'another state', 'any ration shop', 'any shop', 'portability', 'एक देश एक', 'वन नेशन', 'किसी भी दुकान', 'किसी भी राशन दुकान', 'दूसरे राज्य', 'दूसरे स्टेट']],
  ['mera_ration', ['mera ration app', 'mera rashan app', 'mera ration 2', 'ration app', 'rashan app', 'mobile app', 'मेरा राशन ऐप', 'मेरा राशन एप', 'राशन ऐप', 'मोबाइल ऐप']],
  ['nearest', ['paas', 'pas mein', 'paas mein', 'nazdeek', 'najdik', 'nazdik', 'kareeb', 'karib', 'near me', 'nearby', 'nearest', 'closest', 'near my', 'mere area', 'mere ilake', 'mere jile', 'mere zile', 'kahan hai office', 'office kahan', 'kendra kahan', 'पास', 'नजदीक', 'नज़दीक', 'करीब', 'मेरे इलाके', 'ऑफिस कहां', 'ऑफ़िस कहाँ', 'केंद्र कहां', 'नियर']],
  ['status', ['status', 'stithi', 'sthiti', 'track', 'kahan tak', 'kya hua mere', 'aavedan ka kya', 'application ka kya', 'स्टेटस', 'स्थिति', 'कहां तक पहुंचा', 'ट्रैक']],
  ['rejected', ['reject', 'rejected', 'rijekt', 'asvikar', 'aswikar', 'radd', 'nahi bana', 'nahin bana', 'nahi banta', 'cancel ho', 'not made', 'not issued', 'not approved', 'appeal', 'apil', 'रिजेक्ट', 'अस्वीकार', 'रद्द', 'नहीं बना', 'अपील', 'खारिज', 'kharij']],
  ['help_fill', ['kaun madad', 'madad karega', 'madad kare', 'bharne mein', 'bharne me', 'form bhar', 'fill the form', 'fill form', 'help me fill', 'who can help', 'who will help', 'help filling', 'csc', 'cyber cafe', 'vasudha', 'फॉर्म भर', 'फ़ॉर्म भर', 'भरने में', 'कौन मदद', 'मदद करेगा', 'साइबर कैफे', 'वसुधा']],
  ['fees', ['fees', 'fee', 'fis', 'shulk', 'paisa lagega', 'paise lagenge', 'paisa lagta', 'kitna paisa', 'kitne paise', 'kharcha', 'cost', 'charge', 'muft', 'free hai', 'is it free', 'शुल्क', 'फीस', 'पैसा लगेगा', 'पैसे लगेंगे', 'कितने पैसे', 'खर्चा', 'मुफ्त', 'फ्री']],
  ['office_hours', ['office hours', 'timing', 'timings', 'kitne baje', 'kab khulta', 'kab khulega', 'kab band', 'opening time', 'open hours', 'what time', 'कितने बजे', 'कब खुलता', 'कब खुलेगा', 'कब बंद', 'टाइमिंग']],
  ['what_to_bring', ['kya lekar', 'kya le kar', 'lekar jana', 'le kar jana', 'le jaun', 'le jau', 'le jana', 'what to bring', 'what should i bring', 'what to carry', 'carry', 'क्या लेकर', 'लेकर जा', 'ले जाऊं', 'ले जाना', 'साथ ले']],
  ['visit', ['appointment', 'apointment', 'booking', 'book', 'slot', 'jana padega', 'jaana padega', 'khud jana', 'go in person', 'visit', 'अपॉइंटमेंट', 'बुकिंग', 'जाना पड़ेगा', 'जाना पडेगा', 'खुद जाना']],
  ['documents', ['kaun se kagaz', 'kya kya chahiye', 'kaun kaun se kagaz', 'documents', 'document', 'kagaz', 'kagzat', 'dastavej', 'dastavez', 'papers', 'which documents', 'what documents', 'कौन से कागज', 'क्या क्या चाहिए', 'कागज', 'दस्तावेज', 'डॉक्यूमेंट']],
  ['annexure', ['annexure', 'anexure', 'अनुलग्नक', 'एनेक्सर']],
  ['antyodaya', ['antyodaya', 'अंत्योदय']],
  ['head', ['mukhiya', 'मुखिया', 'head of family', 'head of household']],
  ['next_steps', ['aage kya', 'ab kya karna', 'ab kya karu', 'next step', 'what next', 'what now', 'iske baad kya', 'आगे क्या', 'अब क्या करना']],
  ['who', ['eligible', 'eligibility', 'patrata', 'kaun ban sakta', 'kaun banwa sakta', 'kisko milega', 'kise milega', 'kaun le sakta', 'kaun kaun', 'who can get', 'who is eligible', 'who can apply', 'phh', 'priority household', 'पात्रता', 'योग्य', 'कौन बनवा सकता', 'कौन ले सकता', 'किसको मिलेगा', 'किसे मिलेगा', 'कौन बन सकता']],
  ['benefit', ['kya milega', 'kya fayda', 'fayda', 'faida', 'labh', 'benefit', 'kitna anaj', 'kitna rashan', 'kitna ration', 'kitna milega', 'kitna gehu', 'kitna chawal', 'how much grain', 'how much ration', 'what do i get', 'what does', 'cover', 'लाभ', 'फायदा', 'क्या मिलेगा', 'कितना राशन', 'कितना अनाज', 'कितना मिलेगा']],
  ['time', ['kitna samay', 'kitna time', 'kitne din', 'kab tak', 'kab milega', 'kab banega', 'how long', 'how many days', 'कितना समय', 'कितने दिन', 'कब तक', 'कब मिलेगा', 'कब बनेगा']],
  ['how', ['kaise apply', 'kaise banega', 'kaise banwaye', 'kaise banwayen', 'kaise banaye', 'kaise bane', 'kahan apply', 'kahan se', 'kahan banega', 'kahan jana', 'how to apply', 'how do i apply', 'how to get', 'how to make', 'how do i make', 'how do i get', 'where to apply', 'enrol', 'enroll', 'register', 'registration', 'कैसे बनेगा', 'कैसे बनवाएं', 'कैसे बनाएं', 'कैसे अप्लाई', 'कहां से', 'कहां बनेगा', 'कहां जाना', 'आवेदन कैसे']],
  ['helpline', ['helpline', 'help line', 'shikayat', 'complaint', 'contact', 'sampark', 'kisse baat', 'kisko phone', 'call kare', 'phone number', 'toll free', 'हेल्पलाइन', 'शिकायत', 'संपर्क', 'टोल फ्री']],
].map(([i, ps]) => [i as Intent, (ps as string[]).map(normaliseText)]);

const VV_WORDS = ['ayushman', 'aayushman', 'vay vandana', 'vaya vandana', 'vayvandana', 'health card', 'health insurance', 'hospital', 'aspatal', 'ilaj', 'ilaaj', '70 saal', '70 sal', '70 years', '70 year', 'sattar', 'buzurg', 'bujurg', 'senior citizen', 'old age', 'budhe', 'pmjay', 'pm jay', '5 lakh', 'आयुष्मान', 'वय वंदना', 'अस्पताल', 'इलाज', 'सत्तर', 'बुजुर्ग', 'बूढ़े', 'बूढे', 'हेल्थ कार्ड', 'हॉस्पिटल'].map(normaliseText);
const RATION_WORDS = ['ration', 'rashan', 'raashan', 'anaj', 'anaaj', 'pds', 'jan vitran', 'राशन', 'अनाज', 'जन वितरण'].map(normaliseText);
/** Intents that only make sense for the ration card. */
export const RATION_ONLY: Intent[] = ['mera_ration', 'onorc', 'annexure', 'antyodaya', 'head', 'next_steps', 'time'];

const has = (norm: string, p: string) => ` ${norm} `.includes(` ${p} `);

export function detectIntent(text: string): Intent | null {
  const norm = normaliseText(cleanUtterance(text).text);
  for (const [i, ps] of INTENTS) if (ps.some((p) => has(norm, p))) return i;
  return null;
}

export function detectScheme(text: string): Scheme | null {
  const norm = normaliseText(text);
  if (VV_WORDS.some((p) => has(norm, p))) return 'vayvandana';
  if (RATION_WORDS.some((p) => has(norm, p))) return 'ration';
  return null;
}

