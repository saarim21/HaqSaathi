// Optional Live-AI adapter. Claude only PROPOSES structured updates; the browser engine
// validates every proposal (Zod + KB) before anything changes. Claude never writes text the
// citizen sees, so it cannot introduce documents, fees, timelines or URLs.
// Never logs the utterance or the household summary.
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../../config.js';
import { markKeyInvalid } from '../../middleware/guard.js';
import { anthropicClient } from '../../middleware/anthropicKey.js';
import type { ExtractRequest } from './schema.js';

export type ExtractResult =
  | { status: 'ok'; proposals: unknown[]; side: string | null; sideDoc?: string | null }
  | { status: 'not_set' }
  | { status: 'invalid_key' }
  | { status: 'error'; reason: string };

const SYSTEM = `You convert one utterance from a Bihar household (Hindi, Hinglish in Roman or Devanagari, or English) into structured updates for a ration-card PREPARATION form.
Always answer by calling the propose_updates tool exactly once. Never reply with prose.
Rules:
- Only propose what the person actually said in THIS utterance. If nothing is clear, call the tool with an empty actions list.
- Use ONLY ids from context.allowed (district ids, document ids, relations, side topics) and member ids from context.members. Never invent ids.
- To correct an existing member, use update_member or remove_member with that member's id. Add a member only if they are new.
- "do" means the number two only before a noun/relation or when answering a count question.
- Never record Aadhaar numbers, bank details, OTPs or phone numbers. Ignore them.
- side_question: when the person asks something instead of (or as well as) answering, pick ONE topic id; otherwise null. Topics:
  time = how long the card takes; where = where/how to apply; entitlement = how much grain; documents = which documents are needed / which documents this app takes;
  doc_help = what to do if they DON'T HAVE a document (also set side_doc to that document id); helpline = complaint/helpline number; phh = who is eligible;
  annexure = what the annexure is; antyodaya = what AAY is; head = who is head of family; next_steps = what to do now/after this;
  about = what this app is / how it works / who are you / is it official / what services; submit = will you submit or fill the form for me;
  data = is my data safe / what happens to my information; privacy = do you need my Aadhaar number, OTP, password or bank details;
  progress = how many questions are left; edit = can I change an answer / I said something wrong earlier; result = what I get at the end;
  app_cost = is this app free; continue_later = can I stop and continue later / are answers saved; voice_help = how to speak, mic problems;
  language = which languages / can I talk in Hindi or English; help = a bare "help"; recall = what did I tell you (my name/age);
  abuse = insults; offtopic = ANYTHING not about this ration-card preparation or this app (weather, news, other government services, personal chat).
- A correction of an earlier answer ("not Gaya, Patna", "I said 40, I am 42") is an action (set_location / update_member), not a side question.`;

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
      side_doc: { type: ['string', 'null'] },
    },
    required: ['actions', 'side_question'],
  },
};

// Server timeout (6 s, no retry) is shorter than the browser's 8 s abort, so the browser always gets a reply.

export async function extract(req: ExtractRequest, userKey?: unknown): Promise<ExtractResult> {
  const k = anthropicClient(userKey, 6_000);
  if ('status' in k) return { status: k.status };
  try {
    const res = await k.client.messages.create({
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
    const input = call.input as { actions?: unknown; side_question?: unknown; side_doc?: unknown };
    const proposals = Array.isArray(input.actions) ? input.actions.slice(0, 12) : [];
    const side = typeof input.side_question === 'string' ? input.side_question : null;
    const sideDoc = typeof input.side_doc === 'string' ? input.side_doc : null;
    return { status: 'ok', proposals, side, sideDoc };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) { if (!k.userKey) markKeyInvalid(); return { status: 'invalid_key' }; } // a user's bad key never disables the server's
    if (err instanceof Anthropic.RateLimitError) return { status: 'error', reason: 'rate_limit' };
    if (err instanceof Anthropic.APIConnectionError) return { status: 'error', reason: 'network' };
    if (err instanceof Anthropic.APIError) return { status: 'error', reason: `api_${err.status ?? 'unknown'}` };
    return { status: 'error', reason: 'unknown' };
  }
}
