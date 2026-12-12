import { Verification } from '../schema';

// Approximate district headquarters (lat, lng), used ONLY on the device to guess which district the user
// is in; Saathi always says "probably" and the user can correct it. Never sent anywhere.
export const DISTRICT_HQ_VERIFICATION = Verification.parse({
  status: 'unverified', sourceId: 'osm_district_hq', lastVerified: '2026-12-12', note: 'Approximate HQ coordinates; good enough to pick the nearest district, not for directions.',
});

export const DISTRICT_HQ: Record<string, [number, number]> = {
  araria: [26.15, 87.52], arwal: [25.25, 84.68], aurangabad: [24.75, 84.37], banka: [24.88, 86.92], begusarai: [25.42, 86.13],
  bhagalpur: [25.25, 86.98], bhojpur: [25.56, 84.66], buxar: [25.56, 83.98], darbhanga: [26.15, 85.9], east_champaran: [26.65, 84.92],
  gaya: [24.79, 85.0], gopalganj: [26.47, 84.44], jamui: [24.92, 86.22], jehanabad: [25.21, 84.99], kaimur: [25.04, 83.61],
  katihar: [25.54, 87.57], khagaria: [25.5, 86.48], kishanganj: [26.1, 87.95], lakhisarai: [25.17, 86.09], madhepura: [25.92, 86.79],
  madhubani: [26.35, 86.07], munger: [25.38, 86.47], muzaffarpur: [26.12, 85.39], nalanda: [25.2, 85.52], nawada: [24.88, 85.54],
  patna: [25.59, 85.14], purnia: [25.78, 87.47], rohtas: [24.95, 84.03], saharsa: [25.88, 86.6], samastipur: [25.86, 85.78],
  saran: [25.78, 84.73], sheikhpura: [25.14, 85.85], sheohar: [26.51, 85.29], sitamarhi: [26.59, 85.49], siwan: [26.22, 84.36],
  supaul: [26.12, 86.6], vaishali: [25.69, 85.21], west_champaran: [26.8, 84.5],
};
