// The 36 states and UTs: display names plus extra spoken forms (Roman Hindi, Devanagari, old names).
import type { Bilingual, StateCode } from '../kb/schema';

export type StateInfo = { code: StateCode; name: Bilingual; aliases: string[] };

const S = (code: StateCode, en: string, hi: string, aliases: string[] = []): StateInfo => ({ code, name: { en, hi }, aliases });

/** Bihar first (the app's home state), then alphabetical. */
export const STATES: StateInfo[] = [
  S('BR', 'Bihar', 'बिहार', ['bihar', 'behar']),
  S('AN', 'Andaman and Nicobar Islands', 'अंडमान और निकोबार द्वीप समूह', ['andaman', 'nicobar', 'अंडमान']),
  S('AP', 'Andhra Pradesh', 'आंध्र प्रदेश', ['andhra', 'आंध्र']),
  S('AR', 'Arunachal Pradesh', 'अरुणाचल प्रदेश', ['arunachal', 'अरुणाचल']),
  S('AS', 'Assam', 'असम', ['assam', 'asam']),
  S('CH', 'Chandigarh', 'चंडीगढ़', ['chandigarh', 'chandigad']),
  S('CG', 'Chhattisgarh', 'छत्तीसगढ़', ['chhattisgarh', 'chattisgarh', 'chhatisgarh']),
  S('DH', 'Dadra and Nagar Haveli and Daman and Diu', 'दादरा और नगर हवेली और दमन और दीव', ['dadra', 'nagar haveli', 'daman', 'diu', 'दादरा', 'दमन']),
  S('DL', 'Delhi', 'दिल्ली', ['delhi', 'dilli', 'new delhi', 'nai dilli']),
  S('GA', 'Goa', 'गोवा', ['goa', 'gova']),
  S('GJ', 'Gujarat', 'गुजरात', ['gujarat', 'gujrat']),
  S('HR', 'Haryana', 'हरियाणा', ['haryana', 'hariyana']),
  S('HP', 'Himachal Pradesh', 'हिमाचल प्रदेश', ['himachal', 'हिमाचल']),
  S('JK', 'Jammu and Kashmir', 'जम्मू और कश्मीर', ['jammu', 'kashmir', 'जम्मू', 'कश्मीर']),
  S('JH', 'Jharkhand', 'झारखंड', ['jharkhand', 'jharkhan']),
  S('KA', 'Karnataka', 'कर्नाटक', ['karnataka', 'karnatak', 'bangalore', 'bengaluru']),
  S('KL', 'Kerala', 'केरल', ['kerala', 'keral']),
  S('LA', 'Ladakh', 'लद्दाख', ['ladakh', 'ladakh']),
  S('LD', 'Lakshadweep', 'लक्षद्वीप', ['lakshadweep', 'lakshdweep']),
  S('MP', 'Madhya Pradesh', 'मध्य प्रदेश', ['madhya pradesh', 'mp', 'मध्यप्रदेश']),
  S('MH', 'Maharashtra', 'महाराष्ट्र', ['maharashtra', 'maharastra', 'mumbai', 'bombay', 'pune', 'मुंबई']),
  S('MN', 'Manipur', 'मणिपुर', ['manipur']),
  S('ML', 'Meghalaya', 'मेघालय', ['meghalaya']),
  S('MZ', 'Mizoram', 'मिज़ोरम', ['mizoram']),
  S('NL', 'Nagaland', 'नागालैंड', ['nagaland']),
  S('OD', 'Odisha', 'ओडिशा', ['odisha', 'orissa', 'उड़ीसा']),
  S('PY', 'Puducherry', 'पुडुचेरी', ['puducherry', 'pondicherry', 'पांडिचेरी']),
  S('PB', 'Punjab', 'पंजाब', ['punjab']),
  S('RJ', 'Rajasthan', 'राजस्थान', ['rajasthan', 'rajastan']),
  S('SK', 'Sikkim', 'सिक्किम', ['sikkim']),
  S('TN', 'Tamil Nadu', 'तमिलनाडु', ['tamil nadu', 'tamilnadu', 'chennai', 'madras', 'तमिल नाडु']),
  S('TS', 'Telangana', 'तेलंगाना', ['telangana', 'hyderabad']),
  S('TR', 'Tripura', 'त्रिपुरा', ['tripura']),
  S('UP', 'Uttar Pradesh', 'उत्तर प्रदेश', ['uttar pradesh', 'up', 'यूपी', 'उत्तरप्रदेश']),
  S('UK', 'Uttarakhand', 'उत्तराखंड', ['uttarakhand', 'uttaranchal']),
  S('WB', 'West Bengal', 'पश्चिम बंगाल', ['west bengal', 'bengal', 'bangal', 'kolkata', 'calcutta', 'बंगाल', 'कोलकाता']),
];

export const stateByCode = (c: string) => STATES.find((s) => s.code === c);
