// Spec 016 AC-1: Hindi and English mixed inside one sentence.
import { describe, expect, it } from 'vitest';
import { converse } from '../../helpers/run';

const NEW_HI = 'naya ration card banwana hai';
type Row = [string, string[], (s: ReturnType<typeof converse>['state']) => unknown, unknown, ('hi' | 'en')?];
const rows: Row[] = [
  // district / area
  ['district Roman + Hindi', [NEW_HI, 'mera district Muzaffarpur hai'], (s) => s.location.district, 'muzaffarpur'],
  ['district Devanagari + Roman', [NEW_HI, 'मेरा district Patna है'], (s) => s.location.district, 'patna'],
  ['area: village mein', [NEW_HI, 'Gaya', 'village mein rehte hain'], (s) => s.location.areaType, 'rural'],
  ['area: हम city में', [NEW_HI, 'Gaya', 'हम city में रहते हैं'], (s) => s.location.areaType, 'urban'],
  ['area: we live in gaon', [ 'new ration card', 'Gaya', 'we live in gaon'], (s) => s.location.areaType, 'rural', 'en'],
  ['area: town side', [NEW_HI, 'Gaya', 'town side hai'], (s) => s.location.areaType, 'urban'],
  // household size
  ['size: we are five log', [NEW_HI, 'Gaya', 'gaon', 'we are five log'], (s) => s.householdSize, 5],
  ['size: हम 4 people हैं', [NEW_HI, 'Gaya', 'gaon', 'हम 4 people हैं'], (s) => s.householdSize, 4],
  ['size: total chaar members', [NEW_HI, 'Gaya', 'gaon', 'total chaar members'], (s) => s.householdSize, 4],
  ['size: family mein 3 log', [NEW_HI, 'Gaya', 'gaon', 'family mein 3 log hain'], (s) => s.householdSize, 3],
  ['size: four people hain', ['new ration card', 'Gaya', 'gaon', 'four people hain'], (s) => s.householdSize, 4, 'en'],
  // members
  ['members: my wife aur do bachche', [NEW_HI, 'Gaya', 'gaon', '4 log', 'my wife aur do bachche'], (s) => s.members.map((m) => m.relation).join(','), 'self,wife,child,child'],
  ['members: पत्नी and two kids', [NEW_HI, 'Gaya', 'gaon', '4 log', 'पत्नी and two kids'], (s) => s.members.map((m) => m.relation).join(','), 'self,wife,child,child'],
  ['members: wife and one beta', ['new ration card', 'Gaya', 'gaon', '3 people', 'wife and one beta'], (s) => s.members.map((m) => m.relation).join(','), 'self,wife,son', 'en'],
  ['members: mummy papa', [NEW_HI, 'Gaya', 'gaon', '3 log', 'mummy papa'], (s) => s.members.map((m) => m.relation).join(','), 'self,mother,father'],
  ['members: husband aur ek daughter', [NEW_HI, 'Gaya', 'gaon', '3 log', 'husband aur ek daughter'], (s) => s.members.map((m) => m.relation).join(','), 'self,husband,daughter'],
  // name and age
  ['name+age: my name is Ramesh, umar 38', [NEW_HI, 'Gaya', 'gaon', '1', 'my name is Ramesh Kumar, umar 38'], (s) => `${s.members[0].name}|${s.members[0].age}`, 'Ramesh Kumar|38'],
  ['age: 38 years hai', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38 years hai'], (s) => s.members[0].age, 38],
  ['age: thirty five saal', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', 'thirty five saal'], (s) => s.members[0].age, 35],
  ['age: उम्र forty', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', 'उम्र forty'], (s) => s.members[0].age, 40],
  // yes/no and category
  ['other card: no, kisi card par nahi', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'no, kisi card par nahi'], (s) => s.declared.otherCard, 'no'],
  ['other card: haan yes', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'haan yes'], (s) => s.declared.otherCard, 'yes'],
  ['category: OBC hain', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'OBC hain'], (s) => s.declared.category, 'bc_ebc'],
  ['category: general category', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'general category'], (s) => s.declared.category, 'general'],
  ['category: हम SC हैं', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'हम SC हैं'], (s) => s.declared.category, 'sc'],
  // documents
  ['docs: photo ready hai', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'obc', 'family photo ready hai'], (s) => s.documents.family_photo, 'available'],
  ['docs: passbook nahi hai', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'obc', 'bank passbook nahi hai'], (s) => s.documents.bank_passbook, 'missing'],
  ['docs: income certificate नहीं है', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'obc', 'income certificate नहीं है'], (s) => s.documents.income_certificate, 'missing'],
  // English words as Chrome hi-IN writes them: in Devanagari
  ['Devanagari English: डिस्ट्रिक्ट पटना', [NEW_HI, 'मेरा डिस्ट्रिक्ट पटना है'], (s) => s.location.district, 'patna'],
  ['Devanagari English: विलेज', [NEW_HI, 'Gaya', 'विलेज में रहते हैं'], (s) => s.location.areaType, 'rural'],
  ['Devanagari English: सिटी', [NEW_HI, 'Gaya', 'सिटी में'], (s) => s.location.areaType, 'urban'],
  ['Devanagari English: फैमिली में चार मेंबर', [NEW_HI, 'Gaya', 'gaon', 'फैमिली में चार मेंबर हैं'], (s) => s.householdSize, 4],
  ['Devanagari English: पांच पीपल', [NEW_HI, 'Gaya', 'gaon', 'हम पांच पीपल हैं'], (s) => s.householdSize, 5],
  ['Devanagari English: वाइफ और दो किड्स', [NEW_HI, 'Gaya', 'gaon', '4 log', 'वाइफ और दो किड्स'], (s) => s.members.map((m) => m.relation).join(','), 'self,wife,child,child'],
  ['Devanagari English: मदर फादर', [NEW_HI, 'Gaya', 'gaon', '3 log', 'मदर और फादर'], (s) => s.members.map((m) => m.relation).join(','), 'self,mother,father'],
  ['Devanagari English: हस्बैंड और सन', [NEW_HI, 'Gaya', 'gaon', '3 log', 'हस्बैंड और एक सन'], (s) => s.members.map((m) => m.relation).join(','), 'self,husband,son'],
  ['Devanagari English: डॉटर', [NEW_HI, 'Gaya', 'gaon', '2 log', 'एक डॉटर'], (s) => s.members.map((m) => m.relation).join(','), 'self,daughter'],
  ['Devanagari English: मेरा नेम रमेश, एज 38', [NEW_HI, 'Gaya', 'gaon', '1', 'मेरा नेम रमेश कुमार है, एज 38'], (s) => `${s.members[0].name}|${s.members[0].age}`, 'रमेश कुमार|38'],
  ['Devanagari English: 38 ईयर्स', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38 ईयर्स'], (s) => s.members[0].age, 38],
  ['Devanagari English: ओबीसी', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'ओबीसी'], (s) => s.declared.category, 'bc_ebc'],
  ['Devanagari English: जनरल', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'जनरल कैटेगरी'], (s) => s.declared.category, 'general'],
  ['Devanagari English: एससी', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'एससी'], (s) => s.declared.category, 'sc'],
  ['Devanagari English: यस / नो', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'नो'], (s) => s.declared.otherCard, 'no'],
  ['Devanagari English: फोटो रेडी है', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'obc', 'फैमिली फोटो रेडी है'], (s) => s.documents.family_photo, 'available'],
  ['Devanagari English: पासबुक नहीं है', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'obc', 'बैंक पासबुक नहीं है'], (s) => s.documents.bank_passbook, 'missing'],
  ['Devanagari English: इनकम सर्टिफिकेट', [NEW_HI, 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'obc', 'इनकम सर्टिफिकेट है'], (s) => s.documents.income_certificate, 'available'],
  ['Devanagari English: न्यू राशन कार्ड', ['न्यू राशन कार्ड बनवाना है'], (s) => s.workflow, 'new_ration_card'],
  // mixed word order
  ['my mother ki age 60 hai', [NEW_HI, 'Gaya', 'gaon', '2 log', 'maa', 'Ramesh', '38', 'Sita', 'my mother ki age 60 hai'], (s) => s.members[1].age, 60],
  ['beti ka name Pooja', [NEW_HI, 'Gaya', 'gaon', '2 log', 'beti', 'Ramesh', '38', 'beti ka name Pooja hai'], (s) => s.members[1].name, 'Pooja'],
  ['humare yahan paanch members', [NEW_HI, 'Gaya', 'gaon', 'humare yahan paanch members hain'], (s) => s.householdSize, 5],
  // language stays
  ['reply language stays Hindi for a mixed sentence', [NEW_HI, 'my district is Gaya'], (s) => s.language, 'hi'],
  ['reply language stays English for a mixed sentence', ['new ration card', 'mera district Gaya hai'], (s) => s.language, 'en', 'en'],
];

describe('code-switching (spec 016 AC-1, AC-3)', () => {
  it.each(rows)('%s', (_t, turns, get, want, lang) => {
    expect(get(converse(turns, lang ?? 'hi').state)).toEqual(want);
  });
});
