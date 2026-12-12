import { District, Verification } from '../schema';

// 38 districts. Official bihar.gov.in failed a TLS check on 2026-11-28, so the list was
// checked against a secondary source; the count (38) is uncontroversial.
export const DISTRICTS_VERIFICATION = Verification.parse({
  status: 'verified', sourceId: 'wiki_districts', lastVerified: '2026-11-28',
  note: 'Checked against a secondary source; official site was unreachable.',
});

const d = (id: string, en: string, hi: string, aliases: string[] = []) => ({ id, en, hi, aliases });

export const DISTRICTS = District.array().length(38).parse([
  d('araria', 'Araria', 'अररिया'),
  d('arwal', 'Arwal', 'अरवल'),
  d('aurangabad', 'Aurangabad', 'औरंगाबाद'),
  d('banka', 'Banka', 'बांका', ['बाँका']),
  d('begusarai', 'Begusarai', 'बेगूसराय', ['begusaray', 'बेगुसराय']),
  d('bhagalpur', 'Bhagalpur', 'भागलपुर'),
  d('bhojpur', 'Bhojpur', 'भोजपुर', ['arrah', 'ara', 'आरा']),
  d('buxar', 'Buxar', 'बक्सर', ['baksar']),
  d('darbhanga', 'Darbhanga', 'दरभंगा'),
  d('east_champaran', 'East Champaran', 'पूर्वी चंपारण', ['purbi champaran', 'purvi champaran', 'motihari', 'मोतिहारी', 'पूर्वी चम्पारण']),
  d('gaya', 'Gaya', 'गया', ['gaya ji', 'गयाजी']),
  d('gopalganj', 'Gopalganj', 'गोपालगंज'),
  d('jamui', 'Jamui', 'जमुई'),
  d('jehanabad', 'Jehanabad', 'जहानाबाद', ['jahanabad']),
  d('kaimur', 'Kaimur', 'कैमूर', ['bhabua', 'भभुआ']),
  d('katihar', 'Katihar', 'कटिहार'),
  d('khagaria', 'Khagaria', 'खगड़िया', ['खगडिया']),
  d('kishanganj', 'Kishanganj', 'किशनगंज'),
  d('lakhisarai', 'Lakhisarai', 'लखीसराय'),
  d('madhepura', 'Madhepura', 'मधेपुरा'),
  d('madhubani', 'Madhubani', 'मधुबनी'),
  d('munger', 'Munger', 'मुंगेर', ['monghyr']),
  d('muzaffarpur', 'Muzaffarpur', 'मुजफ्फरपुर', ['muzafarpur', 'mujaffarpur', 'मुज़फ़्फ़रपुर', 'मुजफ़्फ़रपुर']),
  d('nalanda', 'Nalanda', 'नालंदा', ['bihar sharif', 'biharsharif', 'नालन्दा']),
  d('nawada', 'Nawada', 'नवादा'),
  d('patna', 'Patna', 'पटना'),
  d('purnia', 'Purnia', 'पूर्णिया', ['purnea', 'पूर्णियाँ', 'पुर्णिया']),
  d('rohtas', 'Rohtas', 'रोहतास', ['sasaram', 'सासाराम']),
  d('saharsa', 'Saharsa', 'सहरसा'),
  d('samastipur', 'Samastipur', 'समस्तीपुर'),
  d('saran', 'Saran', 'सारण', ['chhapra', 'chapra', 'छपरा']),
  d('sheikhpura', 'Sheikhpura', 'शेखपुरा'),
  d('sheohar', 'Sheohar', 'शिवहर'),
  d('sitamarhi', 'Sitamarhi', 'सीतामढ़ी', ['सीतामढी']),
  d('siwan', 'Siwan', 'सीवान', ['sivan', 'सिवान']),
  d('supaul', 'Supaul', 'सुपौल'),
  d('vaishali', 'Vaishali', 'वैशाली', ['hajipur', 'हाजीपुर']),
  d('west_champaran', 'West Champaran', 'पश्चिमी चंपारण', ['pashchim champaran', 'paschim champaran', 'bettiah', 'betiya', 'बेतिया', 'पश्चिमी चम्पारण']),
]);

export const districtById = (id: string) => DISTRICTS.find((x) => x.id === id);
