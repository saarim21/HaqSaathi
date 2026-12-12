import { Fact } from '../schema';

const D = '2026-11-28';

// P1: only intent recognition + honest guidance. The full journey is not built.
export const ADD_MEMBER_FACTS = Fact.array().parse([
  { id: 'add_member_route', text: { hi: 'मौजूदा कार्ड में नाम जोड़ने के लिए RCMS पोर्टल (rconline.bihar.gov.in) या RTPS काउंटर पर पूछें।', en: 'To add a name to an existing card, check the RCMS portal (rconline.bihar.gov.in) or ask at an RTPS counter.' }, verification: { status: 'unverified', sourceId: 'rc_manual', lastVerified: D, note: 'Member-addition route not documented in the manual we checked.' } },
  { id: 'add_member_other_card', text: { hi: 'अगर नाम पहले से किसी और कार्ड (जैसे माता-पिता के) पर है, तो पहले वहाँ से हटवाना पड़ सकता है।', en: "If the name is already on another card (e.g. the parents'), it may first need to be removed from that card." }, verification: { status: 'unverified', lastVerified: D } },
]);
