import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import type { Language } from '@shared/engine';
import type { EligibilityField } from '@shared/kb';
import { shareText } from '@frontend/components/share';
import {
  DONT_KNOW, askedCount, resultsShareText, evaluateAll, extraAnswers, matchDetailed, nextField, parseSavedAnswers, questionFor, stateByCode, stateCovered,
  type Answers, type MatchResult, type Outcome, type Question, type SchemeResult,
} from '@shared/eligibility';
import { UI } from '@frontend/features/i18n/ui';
import { SchemeDetail } from './SchemeDetail';
import { MicButton } from '@frontend/features/voice/MicButton';
import type { MicState } from '@frontend/features/voice/micMachine';
import { fetchMatch } from './matchClient';

type Props = {
  lang: Language; mic: MicState; onMic: () => void; interim: string; voiceSupported: boolean; sttFailures: number;
  live: boolean; say: (text: string, lang: Language) => void;
  /** App's mic sends final transcripts here while this screen is open (best guess first, then alternatives). */
  voiceRef: MutableRefObject<((text: string | string[]) => void) | null>;
  onPrepareCard: () => void;
};

type Value = string | number | null;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
const SAVE_KEY = 'haqsaathi.schemes.v1';
function loadSaved(): { answers: Answers; history: EligibilityField[][] } {
  try {
    const raw = JSON.parse(sessionStorage.getItem(SAVE_KEY) ?? 'null');
    const answers = parseSavedAnswers(raw?.answers);
    const history = Array.isArray(raw?.history) && raw.history.every((h: unknown) => Array.isArray(h)) ? raw.history as EligibilityField[][] : [];
    if (answers) return { answers, history };
  } catch { /* corrupt: start fresh */ }
  return { answers: {}, history: [] };
}
/** A recorded answer in words, for read-backs and "did you mean". */
function answerLabel(f: EligibilityField, v: Answers[EligibilityField], lang: Language): string {
  if (v == null) return DONT_KNOW[lang];
  if (typeof v === 'number') return f === 'income' ? `₹${v.toLocaleString('en-IN')}` : String(v);
  if (f === 'state') return stateByCode(v)?.name[lang] ?? v;
  return questionFor(f).options.find((o) => o.value === v)?.label[lang] ?? v;
}
const btn = 'min-h-[48px] rounded-xl border border-ink bg-paper px-4 py-3 text-left font-medium text-ink active:bg-lilac';
const input = 'min-w-0 flex-1 rounded-xl border border-sand-400 bg-paper px-4 py-3 text-base text-ink outline-none focus:border-ink';

export function SchemeCheck({ lang, mic, onMic, interim, voiceSupported, sttFailures, live, say, voiceRef, onPrepareCard }: Props) {
  const t = UI[lang];
  const [saved] = useState(loadSaved);
  const [answers, setAnswers] = useState<Answers>(saved.answers);
  // Fields set per step, so "back" undoes a whole multi-answer reply at once.
  const [history, setHistory] = useState<EligibilityField[][]>(saved.history);
  const [ambiguous, setAmbiguous] = useState<string[] | null>(null);
  const prefix = useRef('');
  const field = nextField(answers);
  const q = field ? questionFor(field) : null;
  const results = useMemo(() => evaluateAll(answers), [answers]);

  // Answers survive a refresh (spec 015 AC-13); nothing but closed values is stored.
  useEffect(() => { try { sessionStorage.setItem(SAVE_KEY, JSON.stringify({ answers, history })); } catch { /* storage full or blocked */ } }, [answers, history]);

  // Read each question (or the results summary) aloud, and again after a language switch.
  useEffect(() => {
    const p = prefix.current; prefix.current = '';
    if (q) say(`${p}${q.text[lang]}`, lang);
    else {
      const n = (o: Outcome) => results.filter((r) => r.outcome === o).length;
      say(`${p}${fill(t.resultsSummary, { l: n('likely'), p: n('possibly') })}`, lang);
    }
  }, [field, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const record = (set: Answers) => {
    const keys = Object.keys(set) as EligibilityField[];
    if (!keys.length) return;
    setAmbiguous(null);
    setAnswers((a) => ({ ...a, ...set }));
    setHistory((h) => [...h, keys]);
  };
  const answer = (value: Value) => field && record({ [field]: value });
  const back = () => {
    setAmbiguous(null);
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setAnswers((a) => { const c = { ...a }; last.forEach((k) => delete c[k]); return c; });
  };
  const restart = () => { setAmbiguous(null); setHistory([]); setAnswers({}); };
  const readBack = (set: Answers) => fill(t.gotIt, { x: Object.entries(set).map(([f, v]) => answerLabel(f as EligibilityField, v, lang)).join(', ') });

  // Free text (voice or typed) → closed value. The text itself is never kept.
  const answerText = async (input: string | string[]) => {
    if (!q) return;
    const alts = (Array.isArray(input) ? input : [input]).filter((x) => x.trim());
    if (!alts.length) return;
    // Recognition alternatives (spec 015 AC-15): the first one that means something wins.
    let r: MatchResult = { kind: 'none' }; let heard = alts[0];
    for (const a of alts) { const m = matchDetailed(q.field, a); if (m.kind !== 'none') { r = m; heard = a; break; } }
    if (r.kind === 'command') {
      if (r.command === 'back') back(); else if (r.command === 'restart') restart(); else say(q.text[lang], lang);
      return;
    }
    const extra = extraAnswers(heard, answers, q.field);
    const hasExtra = Object.keys(extra).length > 0;
    if (r.kind === 'value' || r.kind === 'unsure') {
      if (hasExtra) prefix.current = `${readBack(extra)} `;
      return record({ ...extra, [q.field]: r.kind === 'value' ? r.value : null });
    }
    if (r.kind === 'ambiguous') {
      if (hasExtra) record(extra);
      setAmbiguous(r.options);
      const [a, b] = r.options.map((o) => answerLabel(q.field, o, lang));
      return say(fill(t.didYouMean, { a, b }), lang);
    }
    // Didn't answer this question, but clearly answered others: keep those and ask this one again.
    if (hasExtra) { record(extra); return say(`${readBack(extra)} ${q.text[lang]}`, lang); }
    // Live AI may only pick one of the offered options; number questions just ask again.
    const allowed = q.options.map((o) => o.value);
    const ai = live && allowed.length ? await fetchMatch(q.field, heard, lang, allowed) : null;
    if (ai) return answer(ai);
    say(q.kind === 'number' ? t.badNumber : t.noMatch, lang);
  };
  voiceRef.current = answerText;

  const showFallback = sttFailures >= 2 || mic === 'error_permission_denied' || mic === 'error_unsupported' || mic === 'error_network';

  if (!q) return <Results lang={lang} say={say} answers={answers} results={results} onBack={back} onRestart={restart} onPrepareCard={onPrepareCard} />;

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-5 md:px-8 md:py-7">
      <p className="text-sm font-semibold text-ink-muted">{fill(t.questionN, { n: askedCount(answers) + 1 })}</p>
      <h2 className="font-serif text-2xl font-medium leading-snug text-ink" aria-live="polite">{q.text[lang]}</h2>
      {ambiguous && <p role="status" className="rounded-lg bg-saffron-100 px-3 py-2 text-sm text-saffron-700">{fill(t.didYouMean, { a: answerLabel(q.field, ambiguous[0], lang), b: answerLabel(q.field, ambiguous[1], lang) })}</p>}
      <Answer key={q.field} q={q} lang={lang} onAnswer={answer} onText={answerText} highlight={ambiguous} />
      <button onClick={() => answer(null)} className="min-h-[48px] rounded-xl border border-sand-400 bg-sand px-4 py-3 text-left font-medium text-ink-soft">{DONT_KNOW[lang]}</button>
      {interim && <p className="rounded-xl bg-sand px-3 py-2 italic text-ink-soft">{interim}…</p>}
      {showFallback && <p className="rounded-lg bg-saffron-100 px-3 py-2 text-xs text-saffron-700">{mic.startsWith('error_') ? t.mic[mic] : t.voiceFallback}</p>}
      <div className="mt-auto flex items-center justify-between gap-3 pt-2">
        <button onClick={back} disabled={!history.length} className="min-h-[44px] rounded-lg border border-sand-400 px-3 text-sm font-semibold disabled:opacity-40">← {t.back}</button>
        {voiceSupported && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-ink-muted">{t.mic[mic].split('.')[0]}</span>
            <MicButton state={mic} onTap={onMic} label={t.mic[mic]} />
          </div>
        )}
      </div>
    </div>
  );
}

/** The answer controls for one question, by kind. */
function Answer({ q, lang, onAnswer, onText, highlight }: { q: Question; lang: Language; onAnswer: (v: Value) => void; onText: (text: string) => void; highlight: string[] | null }) {
  const t = UI[lang];
  const [text, setText] = useState('');
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (text.trim()) onText(text.trim()); };

  if (q.kind === 'number') {
    return (
      <form onSubmit={submit} className="flex flex-col gap-2">
        <div className="flex gap-2">
          <input autoFocus inputMode={q.field === 'age' ? 'numeric' : 'text'} value={text} onChange={(e) => setText(e.target.value)}
            aria-label={q.short[lang]} placeholder={q.field === 'age' ? t.ageHint : t.incomeHint} className={input} />
          <button type="submit" className="rounded-xl bg-ink px-5 font-semibold text-cream">{t.ok}</button>
        </div>
        {q.field === 'income' && <p className="text-xs text-ink-muted">{t.incomeNote}</p>}
      </form>
    );
  }
  if (q.kind === 'state') {
    return (
      <select defaultValue="" onChange={(e) => e.target.value && onAnswer(e.target.value)} aria-label={q.short[lang]} className="min-h-[48px] w-full rounded-xl border border-sand-400 bg-paper px-4 py-3 text-base text-ink outline-none focus:border-ink">
        <option value="" disabled>{t.chooseState}</option>
        {q.options.map((o) => <option key={o.value} value={o.value}>{o.label[lang]}</option>)}
      </select>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {q.kind === 'occupation' && (
        <form onSubmit={submit} className="mb-1 flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} aria-label={q.short[lang]} placeholder={t.jobHint} className={input} />
          <button type="submit" className="rounded-xl bg-ink px-5 font-semibold text-cream">{t.ok}</button>
        </form>
      )}
      <div className={q.options.length > 4 ? 'grid gap-2 sm:grid-cols-2 md:grid-cols-3' : 'grid gap-2 md:grid-flow-col md:auto-cols-fr'}>
        {q.options.map((o) => <button key={o.value} onClick={() => onAnswer(o.value)} className={`${btn} ${highlight?.includes(o.value) ? 'ring-2 ring-saffron-500' : ''}`}>{o.label[lang]}</button>)}
      </div>
    </div>
  );
}

function Results({ lang, say, answers, results, onBack, onRestart, onPrepareCard }: { lang: Language; say: Props['say']; answers: Answers; results: SchemeResult[]; onBack: () => void; onRestart: () => void; onPrepareCard: () => void }) {
  const t = UI[lang];
  const showCard = results.some((r) => r.scheme.id === 'nfsa_bihar' && r.outcome !== 'unlikely');
  const st = typeof answers.state === 'string' ? stateByCode(answers.state) : undefined;
  const list = (o: Outcome) => results.filter((r) => r.outcome === o);
  const unlikely = list('unlikely');
  const [open, setOpen] = useState<SchemeResult | null>(null);
  const card = (r: SchemeResult) => <ResultCard key={r.scheme.id} lang={lang} r={r} onOpen={() => setOpen(r)} />;
  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-5 md:px-8 md:py-7">
      <h2 className="font-serif text-2xl font-medium text-ink">{t.schemesTitle}</h2>
      {!stateCovered(answers) && (
        <p className="rounded-lg bg-saffron-100 px-3 py-2 text-sm text-saffron-700">
          {st ? fill(t.stateNotCovered, { s: st.name[lang] }) : t.stateUnknown}
        </p>
      )}
      {(['likely', 'possibly'] as const).map((o) => list(o).length > 0 && (
        <section key={o} className="grid gap-2 md:grid-cols-2">
          <h3 className={`text-sm font-semibold md:col-span-2 ${o === 'likely' ? 'text-brand-700' : 'text-saffron-700'}`}>{o === 'likely' ? t.likely : t.possibly} ({list(o).length})</h3>
          {list(o).map(card)}
        </section>
      ))}
      {unlikely.length > 0 && (
        <details className="flex flex-col gap-2">
          <summary className="cursor-pointer py-2 text-sm font-semibold text-ink-muted">{t.unlikely} ({unlikely.length})</summary>
          <div className="mt-2 grid gap-2 md:grid-cols-2">{unlikely.map(card)}</div>
        </details>
      )}
      {showCard && <button onClick={onPrepareCard} className="rounded-2xl border border-ink bg-lilac py-3.5 font-semibold text-ink">{t.prepareCard} →</button>}
      <p className="text-xs leading-relaxed text-ink-muted">{t.onlyOfficial}</p>
      <div className="flex flex-wrap gap-2">
        <button onClick={onBack} className="min-h-[44px] rounded-lg border border-sand-400 px-3 text-sm font-semibold">← {t.back}</button>
        <button onClick={onRestart} className="min-h-[44px] rounded-lg border border-sand-400 px-3 text-sm font-semibold">↺ {t.startAgain}</button>
        <button onClick={() => void shareText(resultsShareText(results, lang))} className="min-h-[44px] rounded-lg border border-sand-400 px-3 text-sm font-semibold">📤 {t.share}</button>
      </div>
      {open && <SchemeDetail lang={lang} r={open} answers={answers} say={say} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** Simple card (AC-18): name and one line; everything else is in the popup. */
function ResultCard({ lang, r, onOpen }: { lang: Language; r: SchemeResult; onOpen: () => void }) {
  const st = r.scheme.state ? stateByCode(r.scheme.state) : undefined;
  return (
    <button onClick={onOpen} className="flex w-full items-center gap-3 rounded-2xl border border-sand-400 bg-paper p-4 text-left text-sm active:bg-lilac">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{r.scheme.name[lang]}{st && <span className="ml-2 rounded bg-sand px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-soft">{st.name[lang]}</span>}</span>
        <span className="mt-1 block text-ink-soft">{r.scheme.benefit[lang]}</span>
      </span>
      <span aria-hidden className="text-lg text-ink-muted">›</span>
      <span className="sr-only">{UI[lang].tapForDetails}</span>
    </button>
  );
}
