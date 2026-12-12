// Saathi: the question-answering mascot (spec 017). Answers come from shared/assistant (KB facts only).
// Location is read only after a tap, kept in this component's memory, and never stored or sent to our server.
import { useEffect, useRef, useState } from 'react';
import type { Language, SessionState } from '@shared/engine';
import { answerQuestion, detectIntent, mapsUrl, SUGGESTED, type Answer, type Scheme } from '@shared/assistant';
import { StatusChip } from '@frontend/components/ui';
import { UI } from '@frontend/features/i18n/ui';
import { webSpeechSTT } from '@frontend/features/voice/webspeech';
import { speak, stopSpeaking, stopSpeakingAndWait, holdSpeech } from '@frontend/features/voice/tts';
import { SaathiSprite, type SaathiMood } from './SaathiSprite';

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
};

export function Saathi({ lang: appLang, scheme: screenScheme, session, muted, easy, voiceSupported, ask, onActivate, position }: Props) {
  // Saathi has its own Hindi / English switch; it follows the app until the user changes it.
  const [lang, setLang] = useState<Language>(appLang);
  useEffect(() => { setLang(appLang); }, [appLang]);
  const t = UI[lang];
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [scheme, setScheme] = useState<Scheme>(screenScheme);
  const [mood, setMood] = useState<SaathiMood>('idle');
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [note, setNote] = useState('');
  const [typed, setTyped] = useState('');
  const [interim, setInterim] = useState('');
  const listenRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => { if (!open) setScheme(screenScheme); }, [screenScheme, open]);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal(); else if (!open && d.open) d.close();
  }, [open]);

  const talk = async (text: string) => {
    if (muted) { setMood('happy'); return; }
    setMood('speaking');
    await speak(text, lang);
    setMood((m) => (m === 'speaking' ? 'happy' : m));
  };

  const ask_ = (text: string, opts: { scheme?: Scheme; coords?: { lat: number; lng: number } | null } = {}) => {
    const clean = text.trim(); if (!clean) return;
    onActivate(); stopSpeaking();
    setQ(clean); setNote(''); setMood('thinking');
    const a = answerQuestion(clean, { lang, scheme: opts.scheme ?? scheme, district: session?.location.district ?? null, coords: opts.coords !== undefined ? opts.coords : coords, session: session ?? undefined });
    if (a.scheme) setScheme(a.scheme);
    setAnswer(a);
    setTimeout(() => { if (!a.known) setMood('confused'); void talk(a.text).then(() => { if (!a.known) setMood('confused'); }); }, 350);
  };

  // A question handed over by the chat (spec 017 AC-9).
  useEffect(() => {
    if (!ask) return;
    setOpen(true);
    ask_(ask.text, { scheme: 'ration' });
  }, [ask?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => { listenRef.current?.stop(); stopSpeaking(); holdSpeech(false); setOpen(false); setMood('idle'); };

  const listen = async () => {
    if (mood === 'listening') { listenRef.current?.stop(); return; }
    onActivate();
    holdSpeech(true);
    await stopSpeakingAndWait();
    setMood('listening');
    listenRef.current = webSpeechSTT.listen(lang, {
      onStart: () => setMood('listening'),
      onInterim: (x) => setInterim(x),
      onFinal: (x) => { holdSpeech(false); setInterim(''); ask_(x); },
      onError: () => { holdSpeech(false); setInterim(''); setMood('idle'); },
      onEnd: () => { holdSpeech(false); setMood((m) => (m === 'listening' ? 'idle' : m)); },
    }, { easy });
  };

  const useLocation = () => {
    if (!('geolocation' in navigator)) { setNote(t.saathi.locDenied); return; }
    setNote(t.saathi.locating);
    navigator.geolocation.getCurrentPosition(
      (p) => { const c = { lat: p.coords.latitude, lng: p.coords.longitude }; setCoords(c); setNote(''); ask_(q || SUGGESTED[scheme][lang].find((s) => detectIntent(s) === 'nearest') || '', { coords: c }); },
      () => setNote(t.saathi.locDenied),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  };

  const chip = 'rounded-full border border-sand-400 px-3 py-2 text-left text-sm';
  return (
    <>
      <div className={`fixed z-30 print:hidden ${position}`}>
        <button onClick={() => { setOpen(true); setMood('happy'); }} aria-label={t.saathi.open} title={t.saathi.open}
          style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: 4 }}>
          {!open && (
            <span className="saathi-bubble relative mt-1 whitespace-nowrap rounded-2xl rounded-br-sm border border-sand-400 bg-paper px-3 py-1.5 text-xs font-semibold text-ink shadow-lg">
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
              <button onClick={() => { stopSpeaking(); setLang(lang === 'hi' ? 'en' : 'hi'); setAnswer(null); setNote(''); }}
                aria-label={lang === 'hi' ? 'English' : 'हिंदी'} className="min-h-[44px] min-w-[44px] rounded-full border border-sand-400 px-2 text-xs font-semibold">{lang === 'hi' ? 'EN' : 'हिं'}</button>
              <button onClick={close} aria-label={t.close} className="min-h-[44px] min-w-[44px] rounded-full border border-sand-400 text-lg">✕</button>
            </div>

            <div role="tablist" className="grid grid-cols-2 gap-2">
              {(['ration', 'vayvandana'] as const).map((s) => (
                <button key={s} role="tab" aria-selected={scheme === s} onClick={() => { setScheme(s); setAnswer(null); }}
                  className={`min-h-[44px] rounded-xl border px-2 text-sm font-semibold ${scheme === s ? 'border-ink bg-lilac text-ink' : 'border-sand-400'}`}>
                  {s === 'ration' ? t.saathi.ration : t.saathi.vv}
                </button>
              ))}
            </div>

            {answer && (
              <div className="rounded-2xl border border-sand-400 p-3" aria-live="polite">
                <p className="text-xs font-semibold text-ink-muted">“{q}”</p>
                <p className="mt-1 text-base leading-relaxed">{answer.text}</p>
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
                    if (a.type === 'use_location') return <button key={i} onClick={useLocation} className="min-h-[44px] rounded-lg border border-ink bg-lilac px-3 font-semibold text-ink">📍 {t.saathi.useLocation}</button>;
                    if (a.type === 'pick_scheme') return <button key={i} onClick={() => ask_(q, { scheme: a.scheme })} className="min-h-[44px] rounded-lg border border-sand-400 px-3 font-semibold">{a.label}</button>;
                    const href = a.type === 'open_maps' ? mapsUrl(a.query) : a.url;
                    return <a key={i} href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center rounded-lg border border-sand-400 px-3 font-semibold">{a.type === 'open_maps' ? '🗺️' : '↗'} {a.label}</a>;
                  })}
                  <button onClick={() => void talk(answer.text)} className="min-h-[44px] rounded-lg border border-sand-400 px-3 font-semibold">🔊 {t.replay}</button>
                </div>
                {answer.actions.some((a) => a.type === 'open_maps') && <p className="mt-1 text-[11px] text-ink-muted">{t.saathi.mapsNote}</p>}
              </div>
            )}
            {note && <p className="text-xs text-ink-soft">{note}</p>}

            <div className="flex flex-wrap gap-2">
              {SUGGESTED[scheme][lang].map((s) => <button key={s} onClick={() => ask_(s)} className={chip}>{s}</button>)}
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
