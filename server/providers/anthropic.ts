// Optional Live-AI adapter. Claude only PROPOSES structured updates; the browser engine
// validates every proposal (Zod + KB) before anything changes. Claude never writes text the
// citizen sees, so it cannot introduce documents, fees, timelines or URLs.
// Never logs the utterance or the household summary.
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { config } from '../config.js';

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

export type ExtractResult =
  | { status: 'ok'; proposals: unknown[]; side: string | null }
  | { status: 'not_set' }
  | { status: 'error'; reason: string };

const SYSTEM = `You convert one utterance from a Bihar household (Hindi, Hinglish in Roman or Devanagari, or English) into structured updates for a ration-card PREPARATION form.
Always answer by calling the propose_updates tool exactly once. Never reply with prose.
Rules:
- Only propose what the person actually said in THIS utterance. If nothing is clear, call the tool with an empty actions list.
- Use ONLY ids from context.allowed (district ids, document ids, relations, side topics) and member ids from context.members. Never invent ids.
- To correct an existing member, use update_member or remove_member with that member's id. Add a member only if they are new.
- "do" means the number two only before a noun/relation or when answering a count question.
- Never record Aadhaar numbers, bank details, OTPs or phone numbers. Ignore them.
- side_question: set it when the person asks a question (e.g. how long it takes = "time", where to apply = "where", what documents = "documents"); otherwise null.`;

const ACTION_DOC = `Each action is one of:
{type:"set_intent", workflow:"new_ration_card"|"add_member"|"unsupported", confidence:0..1}
{type:"set_location", district?:<district id>, areaType?:"rural"|"urban"}
{type:"set_household_size", count:1..30}
{type:"add_member", relation:<relation>, name?:string, age?:0..120}
{type:"update_member", id:"m1", patch:{name?, age?, relation?}}
{type:"remove_member", id:"m2"}
{type:"set_category", value:"general"|"bc_ebc"|"sc"|"st"}
{type:"set_other_card", value:"yes"|"no"|"unknown"}
{type:"set_document_status", docId:<document id>, status:"available"|"missing"|"unconfirmed"}
{type:"change_language", language:"hi"|"en"}`;

const TOOL: Anthropic.Tool = {
  name: 'propose_updates',
  description: `Propose form updates parsed from the utterance. ${ACTION_DOC}`,
  input_schema: {
    type: 'object',
    properties: {
      actions: { type: 'array', maxItems: 12, items: { type: 'object', properties: { type: { type: 'string' } }, required: ['type'] } },
      side_question: { type: ['string', 'null'] },
    },
    required: ['actions', 'side_question'],
  },
};

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 10_000, maxRetries: 1 }));

export async function extract(req: ExtractRequest): Promise<ExtractResult> {
  if (config.keys.anthropic !== 'set') return { status: 'not_set' };
  try {
    const res = await getClient().messages.create({
      model: config.llmModel,
      max_tokens: 2000,
      output_config: { effort: 'low' },
      system: SYSTEM,
      tools: [TOOL],
      tool_choice: { type: 'auto' },
      messages: [{
        role: 'user',
        content: `Context (current form state, JSON):\n${JSON.stringify(req.context)}\n\nPending question id: ${req.pendingQuestion ?? 'none'}\nInterface language: ${req.language}\n\nUtterance:\n${req.text}`,
      }],
    });
    if (res.stop_reason === 'refusal') return { status: 'error', reason: 'refusal' };
    const call = res.content.find((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use' && b.name === 'propose_updates');
    if (!call) return { status: 'ok', proposals: [], side: null };
    const input = call.input as { actions?: unknown; side_question?: unknown };
    const proposals = Array.isArray(input.actions) ? input.actions.slice(0, 12) : [];
    const side = typeof input.side_question === 'string' ? input.side_question : null;
    return { status: 'ok', proposals, side };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) return { status: 'error', reason: 'auth' };
    if (err instanceof Anthropic.RateLimitError) return { status: 'error', reason: 'rate_limit' };
    if (err instanceof Anthropic.APIConnectionError) return { status: 'error', reason: 'network' };
    if (err instanceof Anthropic.APIError) return { status: 'error', reason: `api_${err.status ?? 'unknown'}` };
    return { status: 'error', reason: 'unknown' };
  }
}
