// Spec 019: Saathi asks the server's knowledge-document search (and Claude, when a key is set).
import type { Language } from '@shared/engine';
import type { Answer } from '@shared/assistant';
import { anthropicHeader } from '@frontend/features/config/byok';

export type Turn = { q: string; a: string };
type Citation = { id: string; heading: string; sourceUrl: string | null; status: 'verified' | 'unverified'; lastVerified: string | null };
export type RagReply = { mode: 'rag' | 'passage'; text: string; citations: Citation[]; keyword?: boolean } | { mode: 'none' };

/** Aadhaar questions go to the document even without a key: the rule engine knows nothing about Aadhaar. */
export const AADHAAR = /aadhaa?r|adhaa?r|आधार|uidai|\buid\b/i;

/** Tap-to-ask examples (spec 019 AC-19); each names Aadhaar, so it goes to the guide. */
export const AADHAAR_SUGGESTED: Record<Language, string[]> = {
  en: ['My name is wrong in Aadhaar', 'How do I change my Aadhaar address?', 'I lost my Aadhaar', 'What is the Aadhaar update fee?'],
  hi: ['आधार में नाम गलत है', 'आधार में पता कैसे बदलें?', 'मेरा आधार खो गया', 'आधार अपडेट की फीस कितनी है?'],
};

export type DocTopic = 'aadhaar' | 'ration';
export async function askDocs(question: string, lang: Language, history: Turn[], topic: DocTopic = 'aadhaar'): Promise<RagReply | null> {
  try {
    const r = await fetch('/api/saathi/ask', {
      method: 'POST', headers: { 'content-type': 'application/json', ...anthropicHeader() },
      body: JSON.stringify({ question: question.slice(0, 500), lang, history: history.slice(-3).map((t) => ({ q: t.q.slice(0, 500), a: t.a.slice(0, 1000) })), topic }),
      signal: AbortSignal.timeout(10_000),
    });
    const j = (await r.json()) as { status?: string } & Partial<RagReply>;
    return j.status === 'ok' && j.mode ? (j as RagReply) : null;
  } catch {
    return null;
  }
}

/** The guide is Markdown; show and speak it as plain text. Links stay as the source chips under the answer. */
export const plainText = (md: string) => md
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '$1') // [text](url) → text
  .replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1') // bold
  .replace(/^[ \t]*\|?[ \t]*-{3,}.*\n?/gm, '') // table separator rows
  .replace(/^[ \t]*\|(.+)\|[ \t]*$/gm, (_m, row: string) => row.split('|').map((c) => c.trim()).filter(Boolean).join(': ')) // table rows
  .replace(/^#+\s*/gm, '')
  .replace(/\n{3,}/g, '\n\n').trim();

export const toAnswer = (r: Extract<RagReply, { text: string }>): Answer => ({
  intent: null, scheme: null, text: plainText(r.text), known: true, actions: [],
  facts: r.citations.map((c) => ({ id: c.id, status: c.status, sourceTitle: c.heading, sourceUrl: c.sourceUrl ?? undefined })),
});
