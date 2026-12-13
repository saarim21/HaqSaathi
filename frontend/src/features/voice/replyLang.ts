// Reply in the language the user spoke (spec 018 AC-18..21). Sticky once detected; the user can switch it off/on.
import { useSyncExternalStore } from 'react';
import { getSarvamKey } from '@frontend/features/config/byok';
import { sarvamUsable } from './sarvam';

/** Sarvam can translate into and speak these (besides Hindi/English). */
export const REPLY_LANGS = ['bn-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN'];

type State = { code: string | null; active: boolean; manual: boolean };
let st: State = { code: null, active: false, manual: false };
const listeners = new Set<() => void>();
const set = (next: State) => { st = next; listeners.forEach((f) => f()); };

/** A Sarvam turn reported the spoken language. The first non-Hindi/English one switches replies, unless the user chose. */
export function noteDetected(detected: string | null | undefined) {
  const code = REPLY_LANGS.find((c) => c.split('-')[0] === (detected ?? '').split('-')[0].toLowerCase());
  if (!code || st.manual) return;
  if (!st.active || st.code !== code) set({ code, active: true, manual: false });
}
/** Manual override (AC-20): after this, detection no longer switches the reply language. */
export function setReplyActive(active: boolean) { if (st.code) set({ ...st, active, manual: true }); }
export function resetReplyLang() { set({ code: null, active: false, manual: false }); }
/** The language replies should be translated into right now, or null for the chosen Hindi/English. */
export function replyTarget(): string | null { return st.active && st.code && sarvamUsable() ? st.code : null; }

export const replyState = () => st;
export function useReplyLang() {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, replyState);
}

// Repeats (Replay, the same question again) reuse the result instead of paying Sarvam twice.
const cache = new Map<string, { text: string; audio: string | null }>();

/** Translate (and voice) a reply. null → show and speak the original (AC-21). */
export async function localise(text: string, from: 'hi' | 'en', to: string, speak: boolean): Promise<{ text: string; audio: string | null } | null> {
  const id = `${to}|${speak}|${text}`;
  const hit = cache.get(id) ?? (speak ? null : cache.get(`${to}|true|${text}`));
  if (hit) return hit;
  try {
    const key = getSarvamKey();
    const r = await fetch('/api/voice-reply', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(key ? { 'x-sarvam-key': key } : {}) },
      body: JSON.stringify({ text: text.slice(0, 1000), from, to, speak }),
      signal: AbortSignal.timeout(12_000),
    });
    const j = (await r.json()) as { status?: string; text?: string; audio?: string | null };
    if (j.status !== 'ok' || !j.text) return null;
    const out = { text: j.text, audio: j.audio ?? null };
    if (cache.size > 50) cache.delete(cache.keys().next().value!);
    cache.set(id, out);
    return out;
  } catch {
    return null;
  }
}

const NAMES: Record<string, { en: string; hi: string }> = {
  bn: { en: 'Bengali', hi: 'बांग्ला' }, gu: { en: 'Gujarati', hi: 'गुजराती' }, kn: { en: 'Kannada', hi: 'कन्नड़' }, ml: { en: 'Malayalam', hi: 'मलयालम' },
  mr: { en: 'Marathi', hi: 'मराठी' }, od: { en: 'Odia', hi: 'ओड़िया' }, pa: { en: 'Punjabi', hi: 'पंजाबी' }, ta: { en: 'Tamil', hi: 'तमिल' }, te: { en: 'Telugu', hi: 'तेलुगु' },
};
export const langName = (code: string, ui: 'hi' | 'en') => NAMES[code.split('-')[0]]?.[ui] ?? code;
