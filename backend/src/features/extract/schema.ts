// Request contract for POST /api/extract. Mirrors LlmRequest in shared/engine/llm.ts.
import { z } from 'zod';

export const ExtractRequest = z.object({
  text: z.string().min(1).max(500),
  language: z.enum(['hi', 'en']),
  pendingQuestion: z.string().max(60).nullable(),
  context: z.object({
    workflow: z.string().nullable(),
    district: z.string().nullable(),
    areaType: z.string().nullable(),
    householdSize: z.number().nullable(),
    members: z.array(z.object({ id: z.string(), relation: z.string(), name: z.string().nullable(), age: z.number().nullable() })).max(30),
    documents: z.record(z.string(), z.string()),
    allowed: z.object({ districts: z.array(z.string()).max(60), documents: z.array(z.string()).max(20), relations: z.array(z.string()).max(30), sideTopics: z.array(z.string()).max(20) }),
  }),
});
export type ExtractRequest = z.infer<typeof ExtractRequest>;
