// Calls the optional /api/eligibility-match proxy. Any failure → null, and the screen re-asks.
import type { EligibilityField } from '@shared/kb';
import type { Language } from '@shared/engine';
import { llmRejected, markLlmRejected } from '../conversation/llmClient';
import { anthropicHeader } from '@frontend/features/config/byok';

export async function fetchMatch(field: EligibilityField, text: string, language: Language, allowed: string[], timeoutMs = 8000): Promise<string | null> {
  if (llmRejected) return null;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch('/api/eligibility-match', { method: 'POST', headers: { 'content-type': 'application/json', ...anthropicHeader() }, body: JSON.stringify({ field, text, language, allowed }), signal: ctl.signal });
    if (!r.ok) return null;
    const j = (await r.json()) as { status?: string; value?: unknown };
    if (j.status === 'invalid_key') markLlmRejected();
    // Re-check in the browser too: only an offered option is ever applied.
    return j.status === 'ok' && typeof j.value === 'string' && allowed.includes(j.value) ? j.value : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}
