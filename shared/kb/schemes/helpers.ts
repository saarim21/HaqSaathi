// Small builders so scheme entries stay readable. Everything is still Zod-parsed in index.ts.
import type { Bilingual, EligibilityField, Rule } from '../schema';

export const r = (field: EligibilityField, op: Rule['op'], value: Rule['value']): Rule => ({ field, op, value } as Rule);
export const t = (en: string, hi: string): Bilingual => ({ en, hi });
/** Criteria read in an official source (gov.in / nic.in / myScheme / PIB / Parliament). */
export const verified = (sourceId: string) => ({ status: 'verified' as const, sourceId, lastVerified: '2026-12-12' });
/** Official page named, but criteria not confirmed there: shows "Needs official confirmation", capped at "possibly". */
export const unverified = (sourceId: string, note: string) => ({ status: 'unverified' as const, sourceId, lastVerified: '2026-12-12', note });

export const NOT_TAXPAYER = t('Not for income-tax payers.', 'आयकर देने वालों के लिए नहीं।');
export const NOT_GOVT = r('govtEmployee', 'eq', 'yes');
