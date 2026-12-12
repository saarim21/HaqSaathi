// Request contract for POST /api/eligibility-match (spec 014 AC-9).
import { z } from 'zod';

export const MatchRequest = z.object({
  field: z.string().max(40),
  text: z.string().min(1).max(200),
  language: z.enum(['hi', 'en']),
  allowed: z.array(z.string().min(1).max(40)).min(1).max(10),
}).strict();
export type MatchRequest = z.infer<typeof MatchRequest>;

export type MatchResult =
  | { status: 'ok'; value: string | null }
  | { status: 'not_set' }
  | { status: 'invalid_key' }
  | { status: 'error'; reason: string };

/** The model may only pick one of the options the browser offered; anything else is "no match". */
export const acceptValue = (v: unknown, allowed: string[]): string | null => (typeof v === 'string' && allowed.includes(v) ? v : null);
