import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchProposals } from './llmClient';
import { createSession, dispatch, llmRequest, needsLlm, startSession, type EngineResponse, type InputSource, type Language, type Mode, type SessionState } from '@shared/engine';

export type Message = { id: string; role: 'user' | 'bot'; text: string; source?: InputSource; facts?: string[]; simulated?: boolean; label?: string };

type Persisted = { state: SessionState; messages: Message[]; last: EngineResponse | null };
const KEY = 'haqsaathi.session.v1';

const load = (): Persisted | null => {
  try { const raw = sessionStorage.getItem(KEY); return raw ? (JSON.parse(raw) as Persisted) : null; } catch { return null; }
};
const save = (p: Persisted | null) => {
  try { if (p) sessionStorage.setItem(KEY, JSON.stringify(p)); else sessionStorage.removeItem(KEY); } catch { /* storage blocked */ }
};
const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export function useSession() {
  const restored = useRef(load());
  const [state, setState] = useState<SessionState | null>(restored.current?.state ?? null);
  const [messages, setMessages] = useState<Message[]>(restored.current?.messages ?? []);
  const [last, setLast] = useState<EngineResponse | null>(restored.current?.last ?? null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => { save(state ? { state, messages, last } : null); }, [state, messages, last]);

  const start = useCallback((language: Language, mode: Mode) => {
    const r = startSession(createSession({ sessionId: uid(), language, mode, now: Date.now() }));
    setState(r.state);
    setLast(r.response);
    setMessages([{ id: uid(), role: 'bot', text: r.response.text, facts: r.response.facts }]);
    return r.response;
  }, []);

  /** One turn. Every input (voice, typed, button, demo) goes through the same dispatch(). */
  /** Live mode: free text or voice the rules didn't understand is also sent to the LLM for proposals. */
  const [thinking, setThinking] = useState(false);
  const send = useCallback(async (text: string, source: InputSource, meta?: { label?: string; display?: string }): Promise<EngineResponse | null> => {
    let s = stateRef.current;
    if (!s || !text.trim()) return null;
    let llm: { proposals: unknown[]; side: unknown } | null = null;
    if (s.mode === 'live' && (source === 'voice' || source === 'typed') && needsLlm(s, text)) {
      setThinking(true);
      llm = await fetchProposals(llmRequest(s, text));
      setThinking(false);
      s = stateRef.current;
      if (!s) return null;
    }
    const r = dispatch(s, { text, source }, { now: Date.now(), proposals: llm?.proposals, side: llm?.side });
    stateRef.current = r.state;
    setState(r.state);
    setLast(r.response);
    setMessages((m) => [
      ...m,
      { id: uid(), role: 'user', text: meta?.display ?? text, source, simulated: source === 'demo', label: meta?.label },
      { id: uid(), role: 'bot', text: r.response.text, facts: r.response.facts },
    ]);
    return r.response;
  }, []);

  const reset = useCallback(() => { setState(null); setMessages([]); setLast(null); save(null); }, []);

  return { state, messages, last, start, send, reset, thinking };
}
