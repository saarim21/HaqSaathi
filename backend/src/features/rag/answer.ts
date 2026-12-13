// Spec 019 AC-11, AC-12: Claude writes the answer ONLY from the retrieved chunks; the server checks it.
// Never logs the question, history or answer.
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { config } from '../../config.js';
import { markKeyInvalid } from '../../middleware/guard.js';
import { anthropicClient } from '../../middleware/anthropicKey.js';
import type { Chunk } from './chunk.js';

export type Turn = { q: string; a: string };
export type GenResult = { status: 'ok'; answerable: boolean; answer: string; citations: string[] } | { status: 'not_set' | 'invalid_key' } | { status: 'error'; reason: string };

const SYSTEM = `You are Saathi, a helper for people in Bihar with little time and little reading practice.
Answer the question using ONLY the numbered guide sections given. Always reply by calling the answer tool once.
Rules:
- If the sections don't answer the question, set answerable=false and leave answer empty. Never use outside knowledge.
- Never invent or change fees, dates, time limits, document names, phone numbers or website addresses: copy them exactly from the sections.
- Use the conversation so far to understand short follow-ups ("and for that?").
- Write in the requested language (hi = simple Hindi in Devanagari, en = simple English). Short sentences. Numbered steps when there are steps. At most 120 words.
- Never ask for or repeat an Aadhaar number, OTP, bank detail or application/reference number.
- If a section says a procedure needs official confirmation, say so plainly. Never promise approval, eligibility or a deadline.
- citations: the ids of the sections you used.`;

const TOOL: Anthropic.Tool = {
  name: 'answer',
  description: 'Give the answer to show and speak, and the ids of the guide sections it is based on.',
  input_schema: {
    type: 'object',
    properties: { answerable: { type: 'boolean' }, answer: { type: 'string' }, citations: { type: 'array', items: { type: 'string' }, maxItems: 6 } },
    required: ['answerable', 'answer', 'citations'],
  },
};
const Out = z.object({ answerable: z.boolean(), answer: z.string().max(2000), citations: z.array(z.string()).max(6) });


export async function generate(question: string, lang: 'hi' | 'en', history: Turn[], chunks: Chunk[], guidance = '', userKey?: unknown): Promise<GenResult> {
  const k = anthropicClient(userKey, 8_000);
  if ('status' in k) return { status: k.status };
  const sections = chunks.map((c) => `[${c.id}] ${c.headingPath.join(' > ')}\n${c.text}`).join('\n\n');
  const convo = history.map((t) => `User: ${t.q}\nSaathi: ${t.a}`).join('\n');
  try {
    const res = await k.client.messages.create({
      model: config.llmModel,
      max_tokens: 1500,
      output_config: { effort: 'low' },
      system: guidance ? `${SYSTEM}\n\nThe guide's own rules for helping people:\n${guidance}` : SYSTEM,
      tools: [TOOL],
      tool_choice: { type: 'auto' },
      messages: [{ role: 'user', content: `Guide sections:\n${sections}\n\nConversation so far:\n${convo || '(none)'}\n\nLanguage: ${lang}\nQuestion: ${question}` }],
    });
    if (res.stop_reason === 'refusal') return { status: 'error', reason: 'refusal' };
    const call = res.content.find((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use' && b.name === 'answer');
    const p = Out.safeParse(call?.input);
    if (!p.success) return { status: 'error', reason: 'bad_output' };
    return { status: 'ok', ...p.data };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) { if (!k.userKey) markKeyInvalid(); return { status: 'invalid_key' }; } // a user's bad key never disables the server's
    if (err instanceof Anthropic.RateLimitError) return { status: 'error', reason: 'rate_limit' };
    if (err instanceof Anthropic.APIConnectionTimeoutError) return { status: 'error', reason: 'timeout' };
    return { status: 'error', reason: 'api_error' };
  }
}

const digits = (s: string) => s.replace(/[\s-]/g, '');
/** AC-12: citations must be retrieved ids; every URL and 6+ digit number must appear in a cited section. */
export function grounded(answer: string, citations: string[], chunks: Chunk[]): boolean {
  const cited = chunks.filter((c) => citations.includes(c.id));
  if (!cited.length || cited.length !== new Set(citations).size) return false;
  const src = cited.map((c) => c.text).join('\n');
  const urls = answer.match(/(https?:\/\/|www\.)[^\s)]+|\b[a-z0-9-]+\.(gov|nic|org|com)\.?[a-z.]*[^\s),।]*/gi) ?? [];
  if (urls.some((u) => !src.toLowerCase().includes(u.replace(/[.,]$/, '').toLowerCase()))) return false;
  const nums = answer.match(/\d[\d\s-]{4,}\d/g)?.map(digits).filter((n) => n.length >= 6) ?? [];
  return nums.every((n) => digits(src).includes(n));
}
