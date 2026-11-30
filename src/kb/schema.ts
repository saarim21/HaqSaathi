import { z } from 'zod';

export const VerificationStatus = z.enum(['verified', 'unverified', 'sample']);
export type VerificationStatus = z.infer<typeof VerificationStatus>;

export const Verification = z.object({
  status: VerificationStatus,
  sourceId: z.string().optional(),
  lastVerified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().optional(),
});
export type Verification = z.infer<typeof Verification>;

export const Bilingual = z.object({ hi: z.string().min(1), en: z.string().min(1) });
export type Bilingual = z.infer<typeof Bilingual>;

export const Source = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string().url(),
  kind: z.enum(['official', 'news', 'secondary']),
  checked: z.string(),
});
export type Source = z.infer<typeof Source>;

export const DocumentDef = z.object({
  id: z.string(),
  label: Bilingual,
  hint: Bilingual,
  /** Only required when this declared condition holds (e.g. category is not general). */
  requiredWhen: z.enum(['always', 'category_not_general']),
  /** Part of the single merged self-attested PDF upload on the portal. */
  partOfMergedPdf: z.boolean(),
  verification: Verification,
});
export type DocumentDef = z.infer<typeof DocumentDef>;

export const District = z.object({
  id: z.string(),
  en: z.string(),
  hi: z.string(),
  aliases: z.array(z.string()),
});
export type District = z.infer<typeof District>;

export const Fact = z.object({ id: z.string(), text: Bilingual, verification: Verification });
export type Fact = z.infer<typeof Fact>;

/** What one portal screen asks for (shown in the portal companion). */
export const PortalStepGuide = z.object({
  id: z.string(),
  asks: Bilingual,
  /** Fields that must be typed only on the government site, never in HaqSaathi. */
  portalOnly: z.array(Bilingual),
  verification: Verification,
});
export type PortalStepGuide = z.infer<typeof PortalStepGuide>;

export const ServiceDef = z.object({
  id: z.string(),
  title: Bilingual,
  portalUrl: z.string().url(),
  steps: z.array(Bilingual).min(1),
  stepsVerification: Verification,
  /** One guide per entry in `steps`, same order. */
  portalGuide: z.array(PortalStepGuide),
  documents: z.array(z.string()),
  facts: z.array(Fact),
});
export type ServiceDef = z.infer<typeof ServiceDef>;
