// NFSA statutory figures (KB fact "entitlement", verified on nfsa.gov.in).
// AAY = 35 kg per household per month; PHH = 5 kg per person per month.
// Illustrative only: HaqSaathi does not decide categories or grant benefits.
export type RationCategory = 'AAY' | 'PHH';

export function calcEntitlement(category: RationCategory, memberCount: number): { kgPerMonth: number; basis: string } {
  const n = Math.max(0, Math.floor(memberCount));
  if (category === 'AAY') return { kgPerMonth: 35, basis: '35 kg per household per month' };
  return { kgPerMonth: 5 * n, basis: `5 kg × ${n} person(s) per month` };
}
