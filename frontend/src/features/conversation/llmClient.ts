// Calls the optional /api/extract proxy. Any failure → null, and the turn runs on rules alone.
import type { LlmRequest } from '@shared/engine';

export type LlmReply = { proposals: unknown[]; side: unknown };

/** Set once the server says the key was rejected: no more Live-AI calls this page session. */
export let llmRejected = false;
export const markLlmRejected = () => { llmRejected = true; };

export async function fetchProposals(req: LlmRequest, timeoutMs = 8000): Promise<LlmReply | null> {
  if (llmRejected) return null;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch('/api/extract', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(req), signal: ctl.signal });
    if (!r.ok) return null;
    const j = (await r.json()) as { status?: string; proposals?: unknown; side?: unknown };
    if (j.status === 'invalid_key') markLlmRejected();
    if (j.status !== 'ok' || !Array.isArray(j.proposals)) return null;
    return { proposals: j.proposals, side: j.side ?? null };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}
