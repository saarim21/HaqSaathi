import { Verification } from './schema';

// Approximate city centres across India, used ONLY on the device to say which city the user is near
// for national schemes (Ayushman Vay Vandana). Saathi says "near"/"closest city I know"; never sent anywhere.
export const INDIA_CITIES_VERIFICATION = Verification.parse({
  status: 'unverified', sourceId: 'osm_district_hq', lastVerified: '2026-12-12', note: 'Approximate city coordinates; for naming the nearest city only.',
});

type C = [id: string, en: string, hi: string, stateEn: string, stateHi: string, lat: number, lng: number, aliases?: string[]];
const KA = ['Karnataka', 'कर्नाटक'] as const, TN = ['Tamil Nadu', 'तमिलनाडु'] as const, TG = ['Telangana', 'तेलंगाना'] as const, AP = ['Andhra Pradesh', 'आंध्र प्रदेश'] as const;
const KL = ['Kerala', 'केरल'] as const, MH = ['Maharashtra', 'महाराष्ट्र'] as const, GJ = ['Gujarat', 'गुजरात'] as const, RJ = ['Rajasthan', 'राजस्थान'] as const;
const UP = ['Uttar Pradesh', 'उत्तर प्रदेश'] as const, MP = ['Madhya Pradesh', 'मध्य प्रदेश'] as const, WB = ['West Bengal', 'पश्चिम बंगाल'] as const, JH = ['Jharkhand', 'झारखंड'] as const;
const OD = ['Odisha', 'ओडिशा'] as const, PB = ['Punjab', 'पंजाब'] as const, HR = ['Haryana', 'हरियाणा'] as const;
const c = (id: string, en: string, hi: string, s: readonly [string, string], lat: number, lng: number, aliases: string[] = []): C => [id, en, hi, s[0], s[1], lat, lng, aliases];

export const INDIA_CITIES: C[] = [
  c('bengaluru', 'Bengaluru', 'बेंगलुरु', KA, 12.97, 77.59, ['bangalore', 'banglore', 'बैंगलोर', 'बंगलौर', 'बेंगलुरू']), c('mysuru', 'Mysuru', 'मैसूर', KA, 12.3, 76.64, ['mysore']),
  c('hubballi', 'Hubballi', 'हुबली', KA, 15.36, 75.12, ['hubli', 'dharwad']), c('mangaluru', 'Mangaluru', 'मंगलुरु', KA, 12.91, 74.86, ['mangalore']), c('belagavi', 'Belagavi', 'बेलगावी', KA, 15.85, 74.5, ['belgaum']),
  c('kalaburagi', 'Kalaburagi', 'कलबुर्गी', KA, 17.33, 76.83, ['gulbarga']),
  c('chennai', 'Chennai', 'चेन्नई', TN, 13.08, 80.27, ['madras']), c('coimbatore', 'Coimbatore', 'कोयंबटूर', TN, 11.02, 76.96), c('madurai', 'Madurai', 'मदुरै', TN, 9.93, 78.12),
  c('tiruchirappalli', 'Tiruchirappalli', 'तिरुचिरापल्ली', TN, 10.79, 78.7, ['trichy']), c('salem', 'Salem', 'सेलम', TN, 11.66, 78.15),
  c('hyderabad', 'Hyderabad', 'हैदराबाद', TG, 17.39, 78.49, ['secunderabad']), c('warangal', 'Warangal', 'वारंगल', TG, 17.97, 79.59),
  c('visakhapatnam', 'Visakhapatnam', 'विशाखापत्तनम', AP, 17.69, 83.22, ['vizag']), c('vijayawada', 'Vijayawada', 'विजयवाड़ा', AP, 16.51, 80.65), c('tirupati', 'Tirupati', 'तिरुपति', AP, 13.63, 79.42),
  c('kurnool', 'Kurnool', 'कुरनूल', AP, 15.83, 78.04),
  c('kochi', 'Kochi', 'कोच्चि', KL, 9.93, 76.27, ['cochin', 'ernakulam']), c('thiruvananthapuram', 'Thiruvananthapuram', 'तिरुवनंतपुरम', KL, 8.52, 76.94, ['trivandrum']), c('kozhikode', 'Kozhikode', 'कोझिकोड', KL, 11.26, 75.78, ['calicut']),
  c('mumbai', 'Mumbai', 'मुंबई', MH, 19.08, 72.88, ['bombay', 'thane', 'navi mumbai']), c('pune', 'Pune', 'पुणे', MH, 18.52, 73.86), c('nagpur', 'Nagpur', 'नागपुर', MH, 21.15, 79.09),
  c('nashik', 'Nashik', 'नासिक', MH, 20.0, 73.79), c('sambhajinagar', 'Chhatrapati Sambhajinagar', 'छत्रपति संभाजीनगर', MH, 19.88, 75.34, ['aurangabad maharashtra']), c('solapur', 'Solapur', 'सोलापुर', MH, 17.66, 75.91),
  c('ahmedabad', 'Ahmedabad', 'अहमदाबाद', GJ, 23.02, 72.57), c('surat', 'Surat', 'सूरत', GJ, 21.17, 72.83), c('vadodara', 'Vadodara', 'वडोदरा', GJ, 22.31, 73.18, ['baroda']), c('rajkot', 'Rajkot', 'राजकोट', GJ, 22.3, 70.8),
  c('jaipur', 'Jaipur', 'जयपुर', RJ, 26.91, 75.79), c('jodhpur', 'Jodhpur', 'जोधपुर', RJ, 26.24, 73.02), c('udaipur', 'Udaipur', 'उदयपुर', RJ, 24.59, 73.71), c('kota', 'Kota', 'कोटा', RJ, 25.21, 75.86),
  c('bikaner', 'Bikaner', 'बीकानेर', RJ, 28.02, 73.31),
  c('delhi', 'Delhi', 'दिल्ली', ['Delhi', 'दिल्ली'], 28.61, 77.21, ['new delhi', 'नई दिल्ली']), c('gurugram', 'Gurugram', 'गुरुग्राम', HR, 28.46, 77.03, ['gurgaon']), c('faridabad', 'Faridabad', 'फरीदाबाद', HR, 28.41, 77.32),
  c('hisar', 'Hisar', 'हिसार', HR, 29.15, 75.72), c('chandigarh', 'Chandigarh', 'चंडीगढ़', ['Chandigarh', 'चंडीगढ़'], 30.73, 76.78),
  c('ludhiana', 'Ludhiana', 'लुधियाना', PB, 30.9, 75.86), c('amritsar', 'Amritsar', 'अमृतसर', PB, 31.63, 74.87),
  c('lucknow', 'Lucknow', 'लखनऊ', UP, 26.85, 80.95), c('kanpur', 'Kanpur', 'कानपुर', UP, 26.45, 80.33), c('varanasi', 'Varanasi', 'वाराणसी', UP, 25.32, 82.97, ['banaras', 'kashi']),
  c('prayagraj', 'Prayagraj', 'प्रयागराज', UP, 25.44, 81.85, ['allahabad']), c('agra', 'Agra', 'आगरा', UP, 27.18, 78.01), c('noida', 'Noida', 'नोएडा', UP, 28.54, 77.39, ['ghaziabad']),
  c('gorakhpur', 'Gorakhpur', 'गोरखपुर', UP, 26.76, 83.37), c('meerut', 'Meerut', 'मेरठ', UP, 28.98, 77.71), c('bareilly', 'Bareilly', 'बरेली', UP, 28.37, 79.43),
  c('bhopal', 'Bhopal', 'भोपाल', MP, 23.26, 77.41), c('indore', 'Indore', 'इंदौर', MP, 22.72, 75.86), c('jabalpur', 'Jabalpur', 'जबलपुर', MP, 23.18, 79.99), c('gwalior', 'Gwalior', 'ग्वालियर', MP, 26.22, 78.18),
  c('raipur', 'Raipur', 'रायपुर', ['Chhattisgarh', 'छत्तीसगढ़'], 21.25, 81.63), c('bilaspur', 'Bilaspur', 'बिलासपुर', ['Chhattisgarh', 'छत्तीसगढ़'], 22.08, 82.15),
  c('kolkata', 'Kolkata', 'कोलकाता', WB, 22.57, 88.36, ['calcutta', 'howrah']), c('siliguri', 'Siliguri', 'सिलीगुड़ी', WB, 26.73, 88.4), c('asansol', 'Asansol', 'आसनसोल', WB, 23.68, 86.98),
  c('bhubaneswar', 'Bhubaneswar', 'भुवनेश्वर', OD, 20.3, 85.82, ['cuttack']), c('sambalpur', 'Sambalpur', 'संबलपुर', OD, 21.47, 83.97),
  c('ranchi', 'Ranchi', 'रांची', JH, 23.34, 85.31), c('jamshedpur', 'Jamshedpur', 'जमशेदपुर', JH, 22.8, 86.2), c('dhanbad', 'Dhanbad', 'धनबाद', JH, 23.8, 86.43),
  c('guwahati', 'Guwahati', 'गुवाहाटी', ['Assam', 'असम'], 26.14, 91.74), c('dehradun', 'Dehradun', 'देहरादून', ['Uttarakhand', 'उत्तराखंड'], 30.32, 78.03),
  c('shimla', 'Shimla', 'शिमला', ['Himachal Pradesh', 'हिमाचल प्रदेश'], 31.1, 77.17), c('srinagar', 'Srinagar', 'श्रीनगर', ['Jammu and Kashmir', 'जम्मू और कश्मीर'], 34.08, 74.8),
  c('jammu', 'Jammu', 'जम्मू', ['Jammu and Kashmir', 'जम्मू और कश्मीर'], 32.73, 74.86), c('panaji', 'Panaji', 'पणजी', ['Goa', 'गोवा'], 15.49, 73.83, ['goa']),
  c('puducherry', 'Puducherry', 'पुडुचेरी', ['Puducherry', 'पुडुचेरी'], 11.94, 79.81, ['pondicherry']),
  c('shillong', 'Shillong', 'शिलांग', ['Meghalaya', 'मेघालय'], 25.58, 91.89), c('imphal', 'Imphal', 'इंफाल', ['Manipur', 'मणिपुर'], 24.82, 93.94),
  c('agartala', 'Agartala', 'अगरतला', ['Tripura', 'त्रिपुरा'], 23.83, 91.29), c('gangtok', 'Gangtok', 'गंगटोक', ['Sikkim', 'सिक्किम'], 27.33, 88.61),
];
