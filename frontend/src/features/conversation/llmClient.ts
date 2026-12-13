// Calls the optional /api/extract proxy. Any failure → null, and the turn runs on rules alone.
import type { LlmRequest } from '@shared/engine';
import { anthropicHeader, onAnthropicKeyChange } from '@frontend/features/config/byok';

export type LlmReply = { proposals: unknown[]; side: unknown; sideDoc: unknown };

/** Set once the server says the key was rejected: no more Live-AI calls this page session. */
export let llmRejected = false;
export const markLlmRejected = () => { llmRejected = true; };
// A new or removed key gets a fresh try (spec 020 AC-4).
onAnthropicKeyChange(() => { llmRejected = false; });

export async function fetchProposals(req: LlmRequest, timeoutMs = 8000): Promise<LlmReply | null> {
  if (llmRejected) return null;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch('/api/extract', { method: 'POST', headers: { 'content-type': 'application/json', ...anthropicHeader() }, body: JSON.stringify(req), signal: ctl.signal });
    if (!r.ok) return null;
    const j = (await r.json()) as { status?: string; proposals?: unknown; side?: unknown; sideDoc?: unknown };
    if (j.status === 'invalid_key') markLlmRejected();
    if (j.status !== 'ok' || !Array.isArray(j.proposals)) return null;
    return { proposals: j.proposals, side: j.side ?? null, sideDoc: j.sideDoc ?? null };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}
