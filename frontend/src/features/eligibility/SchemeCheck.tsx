import { useEffect, useMemo, useState, type MutableRefObject } from 'react';
import type { Language } from '@shared/engine';
import { sourceById } from '@shared/kb';
import {
  DONT_KNOW, askedCount, evaluateAll, matchAnswer, nextField, questionFor, stateByCode, stateCovered,
  type Answers, type Outcome, type Question, type SchemeResult,
} from '@shared/eligibility';
import { UI } from '@frontend/features/i18n/ui';
import { Card, StatusChip } from '@frontend/components/ui';
import { MicButton } from '@frontend/features/voice/MicButton';
import type { MicState } from '@frontend/features/voice/micMachine';
import { fetchMatch } from './matchClient';

type Props = {
  lang: Language; mic: MicState; onMic: () => void; interim: string; voiceSupported: boolean; sttFailures: number;
  live: boolean; say: (text: string, lang: Language) => void;
  /** App's mic sends final transcripts here while this screen is open. */
  voiceRef: MutableRefObject<((text: string) => void) | null>;
  onPrepareCard: () => void;
};

type Value = string | number | null;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
const btn = 'min-h-[48px] rounded-xl border border-ink bg-paper px-4 py-3 text-left font-medium text-ink active:bg-lilac';
const input = 'min-w-0 flex-1 rounded-xl border border-sand-400 bg-paper px-4 py-3 text-base text-ink outline-none focus:border-ink';

export function SchemeCheck({ lang, mic, onMic, interim, voiceSupported, sttFailures, live, say, voiceRef, onPrepareCard }: Props) {
  const t = UI[lang];
  const [answers, setAnswers] = useState<Answers>({});
  const field = nextField(answers);
  const q = field ? questionFor(field) : null;
  const results = useMemo(() => evaluateAll(answers), [answers]);

  // Read each question (or the results summary) aloud, and again after a language switch.
  useEffect(() => {
    if (q) say(q.text[lang], lang);
    else {
      const n = (o: Outcome) => results.filter((r) => r.outcome === o).length;
      say(fill(t.resultsSummary, { l: n('likely'), p: n('possibly') }), lang);
    }
  }, [field, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = (value: Value) => field && setAnswers((a) => ({ ...a, [field]: value }));
  const back = () => setAnswers((a) => { const k = Object.keys(a); const c = { ...a }; delete c[k[k.length - 1] as keyof Answers]; return c; });

  // Free text (voice or typed) → closed value. The text itself is never kept.
  const answerText = async (text: string) => {
    if (!q) return;
    const v = matchAnswer(q.field, text);
    if (v !== undefined) return answer(v);
    // Live AI may only pick one of the offered options; number questions just ask again.
    const allowed = q.options.map((o) => o.value);
    const ai = live && allowed.length ? await fetchMatch(q.field, text, lang, allowed) : null;
    if (ai) return answer(ai);
    say(q.kind === 'number' ? t.badNumber : t.noMatch, lang);
  };
  voiceRef.current = answerText;

  const showFallback = sttFailures >= 2 || mic === 'error_permission_denied' || mic === 'error_unsupported' || mic === 'error_network';

  if (!q) return <Results lang={lang} answers={answers} results={results} onBack={back} onRestart={() => setAnswers({})} onPrepareCard={onPrepareCard} />;

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-5">
      <p className="text-sm font-semibold text-ink-muted">{fill(t.questionN, { n: askedCount(answers) + 1 })}</p>
      <h2 className="font-serif text-2xl font-medium leading-snug text-ink" aria-live="polite">{q.text[lang]}</h2>
      <Answer key={q.field} q={q} lang={lang} onAnswer={answer} onText={answerText} />
      <button onClick={() => answer(null)} className="min-h-[48px] rounded-xl border border-sand-400 bg-sand px-4 py-3 text-left font-medium text-ink-soft">{DONT_KNOW[lang]}</button>
      {interim && <p className="rounded-xl bg-sand px-3 py-2 italic text-ink-soft">{interim}…</p>}
      {showFallback && <p className="rounded-lg bg-saffron-100 px-3 py-2 text-xs text-saffron-700">{mic.startsWith('error_') ? t.mic[mic] : t.voiceFallback}</p>}
      <div className="mt-auto flex items-center justify-between gap-3 pt-2">
        <button onClick={back} disabled={!askedCount(answers)} className="min-h-[44px] rounded-lg border border-sand-400 px-3 text-sm font-semibold disabled:opacity-40">← {t.back}</button>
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
function Answer({ q, lang, onAnswer, onText }: { q: Question; lang: Language; onAnswer: (v: Value) => void; onText: (text: string) => void }) {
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
      <div className={q.options.length > 4 ? 'grid gap-2 sm:grid-cols-2' : 'flex flex-col gap-2'}>
        {q.options.map((o) => <button key={o.value} onClick={() => onAnswer(o.value)} className={btn}>{o.label[lang]}</button>)}
      </div>
    </div>
  );
}

function Results({ lang, answers, results, onBack, onRestart, onPrepareCard }: { lang: Language; answers: Answers; results: SchemeResult[]; onBack: () => void; onRestart: () => void; onPrepareCard: () => void }) {
  const t = UI[lang];
  const showCard = results.some((r) => r.scheme.id === 'nfsa_bihar' && r.outcome !== 'unlikely');
  const st = typeof answers.state === 'string' ? stateByCode(answers.state) : undefined;
  const list = (o: Outcome) => results.filter((r) => r.outcome === o);
  const unlikely = list('unlikely');
  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-5">
      <h2 className="font-serif text-2xl font-medium text-ink">{t.schemesTitle}</h2>
      {!stateCovered(answers) && (
        <p className="rounded-lg bg-saffron-100 px-3 py-2 text-sm text-saffron-700">
          {st ? fill(t.stateNotCovered, { s: st.name[lang] }) : t.stateUnknown}
        </p>
      )}
      {(['likely', 'possibly'] as const).map((o) => list(o).length > 0 && (
        <section key={o} className="flex flex-col gap-2">
          <h3 className={`text-sm font-semibold ${o === 'likely' ? 'text-brand-700' : 'text-saffron-700'}`}>{o === 'likely' ? t.likely : t.possibly} ({list(o).length})</h3>
          {list(o).map((r) => <ResultCard key={r.scheme.id} lang={lang} r={r} />)}
        </section>
      ))}
      {unlikely.length > 0 && (
        <details className="flex flex-col gap-2">
          <summary className="cursor-pointer py-2 text-sm font-semibold text-ink-muted">{t.unlikely} ({unlikely.length})</summary>
          <div className="mt-2 flex flex-col gap-2">{unlikely.map((r) => <ResultCard key={r.scheme.id} lang={lang} r={r} />)}</div>
        </details>
      )}
      {showCard && <button onClick={onPrepareCard} className="rounded-2xl border border-ink bg-lilac py-3.5 font-semibold text-ink">{t.prepareCard} →</button>}
      <p className="text-xs leading-relaxed text-ink-muted">{t.onlyOfficial}</p>
      <div className="flex gap-2">
        <button onClick={onBack} className="min-h-[44px] rounded-lg border border-sand-400 px-3 text-sm font-semibold">← {t.back}</button>
        <button onClick={onRestart} className="min-h-[44px] rounded-lg border border-sand-400 px-3 text-sm font-semibold">↺ {t.startAgain}</button>
      </div>
    </div>
  );
}

function ResultCard({ lang, r }: { lang: Language; r: SchemeResult }) {
  const t = UI[lang];
  const v = r.scheme.verification;
  const src = sourceById(v.sourceId);
  const fieldNames = r.fields.map((f) => questionFor(f).short[lang]);
  const needs = [...fieldNames, ...(r.extraNeed ? [r.extraNeed[lang]] : [])];
  const st = r.scheme.state ? stateByCode(r.scheme.state) : undefined;
  return (
    <Card className="text-sm">
      <p className="font-semibold text-ink">{r.scheme.name[lang]}{st && <span className="ml-2 rounded bg-sand px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-soft">{st.name[lang]}</span>}</p>
      <p className="mt-1 text-ink-soft">{r.scheme.benefit[lang]}</p>
      {r.outcome === 'possibly' && needs.length > 0 && <p className="mt-2 text-ink">{t.dependsOn}: {needs.join('; ')}</p>}
      {r.outcome === 'unlikely' && <p className="mt-2 text-ink-soft">{t.becauseOf}: {fieldNames.join(', ')}</p>}
      {r.scheme.note && <p className="mt-2 text-xs text-ink-soft">ⓘ {r.scheme.note[lang]}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-soft">
        <StatusChip status={v.status} lang={lang} />
        {src && <a className="py-1 underline decoration-dotted" href={src.url} target="_blank" rel="noreferrer">{t.source}: {src.title}</a>}
        <span>{t.checkedOn} {v.lastVerified}</span>
        <a className="py-1 font-semibold underline" href={r.scheme.applyUrl} target="_blank" rel="noreferrer">{t.officialSite} ↗</a>
      </div>
    </Card>
  );
}
