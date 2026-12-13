// Saathi: the question-answering mascot (spec 017). Answers come from shared/assistant (KB facts only).
import { useEffect, useRef, useState } from 'react';
import type { Language, SessionState } from '@shared/engine';
import { answerQuestion, SUGGESTED, type Answer, type Scheme } from '@shared/assistant';
import { StatusChip } from '@frontend/components/ui';
import { UI } from '@frontend/features/i18n/ui';
import { activeSTT } from '@frontend/features/voice/sarvam';
import { speak, playClip, stopSpeaking, stopSpeakingAndWait, holdSpeech } from '@frontend/features/voice/tts';
import { localise, noteDetected, replyTarget } from '@frontend/features/voice/replyLang';
import { SaathiSprite, type SaathiMood } from './SaathiSprite';
import { AADHAAR, AADHAAR_SUGGESTED, askDocs, toAnswer, type DocTopic, type Turn } from './rag';

type Props = {
  lang: Language;
  /** Scheme implied by the screen; the user can switch inside the panel. */
  scheme: Scheme;
  session?: SessionState | null;
  muted: boolean;
  easy: boolean;
  voiceSupported: boolean;
  /** A question handed over by the chat; a new `n` opens the panel and answers it. */
  ask?: { text: string; n: number } | null;
  /** Stop the main mic and voice before Saathi listens or speaks (one mic at a time). */
  onActivate: () => void;
  /** Tailwind position classes for the floating button, so it never covers the main mic. */
  position: string;
  /** An Anthropic key is set: every question goes to the knowledge-document search + Claude first (spec 019). */
  ragLive?: boolean;
};

export function Saathi({ lang: appLang, scheme: screenScheme, session, muted, easy, voiceSupported, ask, onActivate, position, ragLive = false }: Props) {
  // Saathi has its own Hindi / English switch; it follows the app until the user changes it.
  const [lang, setLang] = useState<Language>(appLang);
  useEffect(() => { setLang(appLang); }, [appLang]);
  const t = UI[lang];
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [scheme, setScheme] = useState<Scheme>(screenScheme);
  // Aadhaar tab (spec 019 AC-19): every question goes to the Aadhaar guide, even without the word "Aadhaar".
  const [aadhaarTab, setAadhaarTab] = useState(false);
  const [mood, setMood] = useState<SaathiMood>('idle');
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [ai, setAi] = useState(false); // answer written by Claude from the document (labelled, spec 019 AC-13)
  const history = useRef<Turn[]>([]);
  const askSeq = useRef(0);
  const [typed, setTyped] = useState('');
  const [interim, setInterim] = useState('');
  const listenRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => { if (!open) { setScheme(screenScheme); setAadhaarTab(false); } }, [screenScheme, open]);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal(); else if (!open && d.open) d.close();
  }, [open]);

  const [shown, setShown] = useState<string | null>(null); // the answer in the spoken language (spec 018 AC-19)
  const talk = async (text: string) => {
    const to = replyTarget();
    const x = to ? await localise(text, lang, to, !muted) : null;
    if (x) setShown(x.text);
    if (muted) { setMood('happy'); return; }
    setMood('speaking');
    if (x?.audio) await playClip(x.audio); else await speak(text, lang);
    setMood((m) => (m === 'speaking' ? 'happy' : m));
  };

  const ask_ = (text: string, opts: { scheme?: Scheme; aadhaar?: boolean } = {}) => {
    const clean = text.trim(); if (!clean) return;
    onActivate(); stopSpeaking();
    setQ(clean); setMood('thinking'); setShown(null);
    const rule = answerQuestion(clean, { lang, scheme: opts.scheme ?? scheme, district: session?.location.district ?? null, session: session ?? undefined });
    const show = (a: typeof rule, isAi: boolean) => {
      if (a.scheme) { setScheme(a.scheme); setAadhaarTab(false); }
      setAnswer(a); setAi(isAi);
      history.current = [...history.current.slice(-2), { q: clean, a: a.text }];
      setTimeout(() => { if (!a.known) setMood('confused'); void talk(a.text).then(() => { if (!a.known) setMood('confused'); }); }, 350);
    };
    // Spec 019 AC-14/AC-20: Aadhaar and ration questions always search their guide, key or not. With a key, Claude
    // answers from it; without, the matching section is shown. For ration, a verified rule-engine answer still wins over
    // a section that matched on meaning only or needs official confirmation. Ayushman Vay Vandana has no guide: rules only.
    // A short follow-up to an Aadhaar question ("aur fees?") is still about Aadhaar.
    const aadhaar = (opts.aadhaar ?? aadhaarTab) || AADHAAR.test(clean) || (!rule.known && AADHAAR.test(history.current.at(-1)?.q ?? ''));
    const topic: DocTopic | null = aadhaar ? 'aadhaar' : (opts.scheme ?? scheme) === 'ration' && rule.scheme !== 'vayvandana' ? 'ration' : null;
    if (!topic) { show(rule, false); return; }
    const mine = ++askSeq.current;
    void askDocs(clean, lang, history.current, topic).then((r) => {
      if (mine !== askSeq.current) return; // a newer question was asked meanwhile
      if (r?.mode === 'rag') show(toAnswer(r), true);
      else if (r?.mode === 'passage' && (topic === 'aadhaar' || !rule.known || (r.keyword && r.citations[0]?.status === 'verified'))) show(toAnswer(r), false);
      else show(rule, false);
    });
  };

  // A question handed over by the chat (spec 017 AC-9).
  useEffect(() => {
    if (!ask) return;
    setOpen(true);
    setAadhaarTab(false);
    ask_(ask.text, { scheme: 'ration', aadhaar: false });
  }, [ask?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => { listenRef.current?.stop(); stopSpeaking(); holdSpeech(false); setOpen(false); setMood('idle'); };

  const listen = async () => {
    if (mood === 'listening') { listenRef.current?.stop(); return; }
    onActivate();
    holdSpeech(true);
    await stopSpeakingAndWait();
    setMood('listening');
    listenRef.current = activeSTT().listen(lang, {
      onStart: () => setMood('listening'),
      onInterim: (x) => setInterim(x),
      onFinal: (x, _alts, info) => { holdSpeech(false); setInterim(''); noteDetected(info?.detected); ask_(x); },
      onError: () => { holdSpeech(false); setInterim(''); setMood('idle'); },
      onEnd: () => { holdSpeech(false); setMood((m) => (m === 'listening' ? 'idle' : m)); },
    }, { easy });
  };

  const chip = 'rounded-full border border-sand-400 px-3 py-2 text-left text-sm';
  return (
    <>
      <div className={`fixed z-30 print:hidden ${position}`}>
        <button onClick={() => { setOpen(true); setMood('happy'); }} aria-label={t.saathi.open} title={t.saathi.open}
          style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
          {!open && (
            <span className="saathi-bubble relative max-w-[9rem] rounded-2xl rounded-br-sm text-left border border-sand-400 bg-paper px-3 py-1.5 text-xs font-semibold text-ink shadow-lg">
              {t.saathi.bubble}
            </span>
          )}
          <SaathiSprite mood={open ? 'happy' : 'idle'} className="h-[100px] w-[100px] drop-shadow-[0_4px_8px_rgb(0_0_0_/_0.35)]" />
        </button>
      </div>
      <dialog ref={ref} onClose={close} onClick={(e) => e.target === ref.current && close()} aria-labelledby="saathi-title"
        className="m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-3xl bg-paper p-0 text-ink backdrop:bg-ink/40 sm:m-auto sm:max-w-lg sm:rounded-3xl">
        {open && (
          <div className="flex flex-col gap-3 p-5 text-sm">
            <div className="flex items-start gap-3">
              <SaathiSprite mood={mood} className="h-24 w-24 shrink-0" />
              <div className="min-w-0 flex-1">
                <h2 id="saathi-title" className="font-serif text-xl font-medium">{t.saathi.title}</h2>
                <p className="text-ink-soft">{t.saathi.hint}</p>
              </div>
              <button onClick={() => { stopSpeaking(); setLang(lang === 'hi' ? 'en' : 'hi'); setAnswer(null); }}
                aria-label={lang === 'hi' ? 'English' : 'हिंदी'} className="min-h-[44px] min-w-[44px] rounded-full border border-sand-400 px-2 text-xs font-semibold">{lang === 'hi' ? 'EN' : 'हिं'}</button>
              <button onClick={close} aria-label={t.close} className="min-h-[44px] min-w-[44px] rounded-full border border-sand-400 text-lg">✕</button>
            </div>

            <div role="tablist" className="grid grid-cols-3 gap-2">
              {(['aadhaar', 'ration', 'vayvandana'] as const).map((s) => {
                const on = s === 'aadhaar' ? aadhaarTab : !aadhaarTab && scheme === s;
                return (
                  <button key={s} role="tab" aria-selected={on} onClick={() => { if (s === 'aadhaar') setAadhaarTab(true); else { setAadhaarTab(false); setScheme(s); } setAnswer(null); }}
                    className={`min-h-[44px] rounded-xl border px-2 text-sm font-semibold ${on ? 'border-ink bg-lilac text-ink' : 'border-sand-400'}`}>
                    {s === 'aadhaar' ? t.saathi.aadhaar : s === 'ration' ? t.saathi.ration : t.saathi.vv}
                  </button>
                );
              })}
            </div>

            {answer && (
              <div className="rounded-2xl border border-sand-400 p-3" aria-live="polite">
                <p className="text-xs font-semibold text-ink-muted">“{q}”</p>
                {ai && <p className="mt-1 text-[11px] font-semibold text-ink-muted">✨ {t.saathi.aiAnswer}</p>}
                <p className="mt-1 whitespace-pre-line break-words text-base leading-relaxed">{shown ?? answer.text}</p>
                {shown && <p className="mt-1 text-[11px] opacity-70">🌐 {t.machineTranslated}</p>}
                {answer.facts.length > 0 && (
                  <div className="mt-2 flex flex-col gap-1">
                    {answer.facts.map((f) => (
                      <div key={f.id} className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-soft">
                        <StatusChip status={f.status} lang={lang} />
                        {f.sourceUrl && <a className="inline-block py-1.5 underline decoration-dotted" href={f.sourceUrl} target="_blank" rel="noreferrer">{t.source}{f.sourceTitle ? `: ${f.sourceTitle}` : ''}</a>}
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  {answer.actions.map((a, i) => {
                    if (a.type === 'pick_scheme') return <button key={i} onClick={() => ask_(q, { scheme: a.scheme })} className="min-h-[44px] rounded-lg border border-sand-400 px-3 font-semibold">{a.label}</button>;
                    return <a key={i} href={a.url} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center rounded-lg border border-sand-400 px-3 font-semibold">↗ {a.label}</a>;
                  })}
                  <button onClick={() => void talk(answer.text)} className="min-h-[44px] rounded-lg border border-sand-400 px-3 font-semibold">🔊 {t.replay}</button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {(aadhaarTab ? AADHAAR_SUGGESTED[lang] : SUGGESTED[scheme][lang]).map((s) => <button key={s} onClick={() => ask_(s)} className={chip}>{s}</button>)}
            </div>

            {interim && <p className="text-sm italic text-ink-soft">{interim}…</p>}
            <form onSubmit={(e) => { e.preventDefault(); ask_(typed); setTyped(''); }} className="flex min-w-0 items-center gap-2">
              <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t.saathi.placeholder} aria-label={t.saathi.placeholder}
                className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-sand-400 bg-transparent px-3 text-base" />
              {voiceSupported && (
                <button type="button" onClick={() => void listen()} aria-label={t.saathi.speak}
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border text-lg ${mood === 'listening' ? 'border-ink bg-lilac' : 'border-sand-400'}`}>🎤</button>
              )}
              <button type="submit" className="min-h-[48px] shrink-0 rounded-xl border border-ink px-3 font-semibold">{t.saathi.ask}</button>
            </form>
            <p className="text-[11px] leading-relaxed text-ink-muted">{t.saathi.footer}</p>
          </div>
        )}
      </dialog>
    </>
  );
}
