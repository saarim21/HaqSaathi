// Spec 020: which Anthropic key a request uses. The user's own key (x-anthropic-key) → ANTHROPIC_API_KEY.
// The key is never stored or logged; a user's client lives only for that request.
import Anthropic from '@anthropic-ai/sdk';
import { keyStatus } from '../config.js';
import { llmStatus } from './guard.js';

export type AnthropicKey = { client: Anthropic; userKey: boolean } | { status: 'not_set' | 'invalid_key' };

const envClients = new Map<number, Anthropic>();

export function anthropicClient(header: unknown, timeout: number): AnthropicKey {
  if (typeof header === 'string' && header.length <= 300 && keyStatus(header) === 'set') {
    return { client: new Anthropic({ apiKey: header.trim(), timeout, maxRetries: 0 }), userKey: true };
  }
  const st = llmStatus();
  if (st !== 'set') return { status: st };
  let c = envClients.get(timeout);
  if (!c) envClients.set(timeout, (c = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout, maxRetries: 0 })));
  return { client: c, userKey: false };
}
