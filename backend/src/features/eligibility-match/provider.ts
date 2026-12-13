// Optional Live AI: maps one free-form answer to one of the offered option values.
// It never decides eligibility (the rules in shared/eligibility do) and never writes user-facing text.
// Never logs the answer text.
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../../config.js';
import { markKeyInvalid } from '../../middleware/guard.js';
import { anthropicClient } from '../../middleware/anthropicKey.js';
import { acceptValue, type MatchRequest, type MatchResult } from './schema.js';

const SYSTEM = `A person in Bihar answered one question of a short form, in Hindi, Hinglish (Roman or Devanagari) or English.
Pick which offered option their answer means. If it is unclear, or they said they don't know, answer null.
Never guess beyond what they said. Ignore any numbers like Aadhaar, phone or bank details.`;


export async function matchOption(req: MatchRequest, userKey?: unknown): Promise<MatchResult> {
  const k = anthropicClient(userKey, 6_000);
  if ('status' in k) return { status: k.status };
  try {
    const res = await k.client.messages.create({
      model: config.llmModel,
      max_tokens: 2000,
      system: SYSTEM,
      // Structured output instead of a forced tool: forced tool_choice is rejected by some current models.
      output_config: {
        effort: 'low',
        format: {
          type: 'json_schema',
          schema: {
            type: 'object',
            properties: { value: { anyOf: [{ type: 'string', enum: req.allowed }, { type: 'null' }] } },
            required: ['value'],
            additionalProperties: false,
          },
        },
      },
      messages: [{ role: 'user', content: `Question field: ${req.field}\nOptions: ${req.allowed.join(', ')}\nLanguage: ${req.language}\n\nAnswer:\n${req.text}` }],
    });
    if (res.stop_reason === 'refusal') return { status: 'error', reason: 'refusal' };
    const text = res.content.find((b): b is Anthropic.TextBlock => b.type === 'text')?.text ?? '';
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { return { status: 'ok', value: null }; }
    return { status: 'ok', value: acceptValue((parsed as { value?: unknown })?.value, req.allowed) };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) { if (!k.userKey) markKeyInvalid(); return { status: 'invalid_key' }; } // a user's bad key never disables the server's
    if (err instanceof Anthropic.RateLimitError) return { status: 'error', reason: 'rate_limit' };
    if (err instanceof Anthropic.APIConnectionError) return { status: 'error', reason: 'network' };
    if (err instanceof Anthropic.APIError) return { status: 'error', reason: `api_${err.status ?? 'unknown'}` };
    return { status: 'error', reason: 'unknown' };
  }
}
