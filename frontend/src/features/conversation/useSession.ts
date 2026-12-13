import { resetReplyLang } from '@frontend/features/voice/replyLang';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchProposals } from './llmClient';
import { SessionState as SessionStateSchema, createSession, setEasy, dispatch, isUndo, llmRequest, startSession, undoResponse, type EngineResponse, type InputSource, type Language, type Mode, type SessionState } from '@shared/engine';

export type Message = { id: string; role: 'user' | 'bot'; text: string; source?: InputSource; facts?: string[]; simulated?: boolean; label?: string; shown?: string };

type Persisted = { state: SessionState; messages: Message[]; last: EngineResponse | null };
const KEY = 'haqsaathi.session.v1';

const load = (): Persisted | null => {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Persisted;
    // A saved session from an older build or edited by hand is discarded, never trusted (spec 015 AC-22).
    if (!SessionStateSchema.safeParse(p?.state).success || !Array.isArray(p.messages)) { sessionStorage.removeItem(KEY); return null; }
    return p;
  } catch { return null; }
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
  // States before each turn, so "undo" can restore the last one (kept in memory only, last 20).
  const undoStack = useRef<SessionState[]>([]);
  stateRef.current = state;

  useEffect(() => { save(state ? { state, messages, last } : null); }, [state, messages, last]);

  const start = useCallback((language: Language, mode: Mode, easy = false) => {
    const r = startSession(createSession({ sessionId: uid(), language, mode, now: Date.now(), easy }));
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
    if (source !== 'button' && isUndo(text) && undoStack.current.length) {
      const prev = undoStack.current.pop()!;
      const resp = undoResponse(prev);
      stateRef.current = prev; setState(prev); setLast(resp);
      setMessages((m) => [...m, { id: uid(), role: 'user', text, source }, { id: uid(), role: 'bot', text: resp.text, facts: resp.facts }]);
      return resp;
    }
    undoStack.current = [...undoStack.current.slice(-19), s];
    let llm: { proposals: unknown[]; side: unknown; sideDoc: unknown } | null = null;
    // Spec 015 AC-33: with a key, Claude reads every spoken or typed turn first; buttons are exact already.
    if (s.mode === 'live' && (source === 'voice' || source === 'typed') && text.trim() && !(s.pending === null && s.stage === 'complete')) {
      setThinking(true);
      llm = await fetchProposals(llmRequest(s, text));
      setThinking(false);
      s = stateRef.current;
      if (!s) return null;
    }
    const r = dispatch(s, { text, source }, { now: Date.now(), proposals: llm?.proposals, side: llm?.side, sideDoc: llm?.sideDoc });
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

  const reset = useCallback(() => { resetReplyLang(); undoStack.current = []; setState(null); setMessages([]); setLast(null); save(null); }, []);

  /** Easy mode toggled mid-session: through the reducer, takes effect from the next question. */
  const setEasyMode = useCallback((on: boolean) => {
    const s = stateRef.current;
    if (!s || !!s.easy === on) return;
    const next = setEasy(s, on);
    stateRef.current = next; setState(next);
  }, []);

  /** Show a bot reply in the spoken language (spec 018 AC-19); the original stays in text for the engine and Replay. */
  const setShown = useCallback((text: string, shown: string) => setMessages((ms) => {
    const i = ms.map((m) => m.role === 'bot' && m.text === text).lastIndexOf(true);
    return i < 0 ? ms : ms.map((m, k) => (k === i ? { ...m, shown } : m));
  }), []);

  return { state, messages, last, start, send, reset, thinking, setEasyMode, setShown };
}
