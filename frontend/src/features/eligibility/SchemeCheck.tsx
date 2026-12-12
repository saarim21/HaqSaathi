import { useEffect, useMemo, useState, type MutableRefObject } from 'react';
import type { Language } from '@shared/engine';
import { sourceById } from '@shared/kb';
import { DONT_KNOW, evaluateAll, matchAnswer, nextField, questionFor, type Answers, type Outcome, type SchemeResult } from '@shared/eligibility';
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

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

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

  const answer = (value: string | number | null) => field && setAnswers((a) => ({ ...a, [field]: value }));
  const back = () => setAnswers((a) => { const k = Object.keys(a); const c = { ...a }; delete c[k[k.length - 1] as keyof Answers]; return c; });

  voiceRef.current = async (text: string) => {
    if (!q) return;
    const v = matchAnswer(q.field, text);
    if (v !== undefined) return answer(v);
    const allowed = q.options.map((o) => o.value);
    const ai = live ? await fetchMatch(q.field, text, lang, allowed) : null;
    if (ai) return answer(ai);
    say(t.noMatch, lang);
  };

  const showFallback = sttFailures >= 2 || mic === 'error_permission_denied' || mic === 'error_unsupported' || mic === 'error_network';

  if (!q) return <Results lang={lang} results={results} onBack={back} onRestart={() => setAnswers({})} onPrepareCard={onPrepareCard} />;

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-5">
      <p className="text-sm font-semibold text-ink-muted">{fill(t.questionN, { n: Object.keys(answers).length + 1 })}</p>
      <h2 className="font-serif text-2xl font-medium leading-snug text-ink" aria-live="polite">{q.text[lang]}</h2>
      <div className="flex flex-col gap-2">
        {q.options.map((o) => (
          <button key={o.value} onClick={() => answer(o.value)} className="min-h-[48px] rounded-xl border border-ink bg-paper px-4 py-3 text-left font-medium text-ink active:bg-lilac">{o.label[lang]}</button>
        ))}
        <button onClick={() => answer(null)} className="min-h-[48px] rounded-xl border border-sand-400 bg-sand px-4 py-3 text-left font-medium text-ink-soft">{DONT_KNOW[lang]}</button>
      </div>
      {interim && <p className="rounded-xl bg-sand px-3 py-2 italic text-ink-soft">{interim}…</p>}
      {showFallback && <p className="rounded-lg bg-saffron-100 px-3 py-2 text-xs text-saffron-700">{mic.startsWith('error_') ? t.mic[mic] : t.voiceFallback}</p>}
      <div className="mt-auto flex items-center justify-between gap-3 pt-2">
        <button onClick={back} disabled={!Object.keys(answers).length} className="min-h-[44px] rounded-lg border border-sand-400 px-3 text-sm font-semibold disabled:opacity-40">← {t.back}</button>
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

function Results({ lang, results, onBack, onRestart, onPrepareCard }: { lang: Language; results: SchemeResult[]; onBack: () => void; onRestart: () => void; onPrepareCard: () => void }) {
  const t = UI[lang];
  const groups: Array<[Outcome, string]> = [['likely', t.likely], ['possibly', t.possibly], ['unlikely', t.unlikely]];
  const showCard = results.some((r) => r.scheme.id === 'nfsa_bihar' && r.outcome !== 'unlikely');
  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-5">
      <h2 className="font-serif text-2xl font-medium text-ink">{t.schemesTitle}</h2>
      {groups.map(([o, label]) => {
        const list = results.filter((r) => r.outcome === o);
        if (!list.length) return null;
        return (
          <section key={o} className="flex flex-col gap-2">
            <h3 className={`text-sm font-semibold ${o === 'likely' ? 'text-brand-700' : o === 'possibly' ? 'text-saffron-700' : 'text-ink-muted'}`}>{label}</h3>
            {list.map((r) => <ResultCard key={r.scheme.id} lang={lang} r={r} />)}
          </section>
        );
      })}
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
  return (
    <Card className="text-sm">
      <p className="font-semibold text-ink">{r.scheme.name[lang]}</p>
      <p className="mt-1 text-ink-soft">{r.scheme.benefit[lang]}</p>
      {r.outcome === 'possibly' && needs.length > 0 && <p className="mt-2 text-ink">{t.dependsOn}: {needs.join(', ')}</p>}
      {r.outcome === 'unlikely' && <p className="mt-2 text-ink-soft">{t.becauseOf}: {fieldNames.join(', ')}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-soft">
        <StatusChip status={v.status} lang={lang} />
        {src && <a className="py-1 underline decoration-dotted" href={src.url} target="_blank" rel="noreferrer">{t.source}: {src.title}</a>}
        <span>{t.checkedOn} {v.lastVerified}</span>
        <a className="py-1 font-semibold underline" href={r.scheme.applyUrl} target="_blank" rel="noreferrer">{t.officialSite} ↗</a>
      </div>
    </Card>
  );
}
