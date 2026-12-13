// Scheme detail popup (spec 014 AC-19…AC-21): opens on a card tap and reads the explanation aloud.
// Every sentence comes from explainScheme (KB rules + templates), never from the AI.
import { useEffect, useMemo, useRef } from 'react';
import type { Language } from '@shared/engine';
import { sourceById } from '@shared/kb';
import { explainScheme, explanationSpeech, stateByCode, UNKNOWN_HINT, type Answers, type Check, type SchemeResult } from '@shared/eligibility';
import { UI } from '@frontend/features/i18n/ui';
import { StatusChip } from '@frontend/components/ui';
import { stopSpeaking } from '@frontend/features/voice/tts';

type Props = { lang: Language; r: SchemeResult; answers: Answers; say: (text: string, lang: Language) => void; onClose: () => void; onPrepareCard?: () => void };

const MARK = { met: ['✓', 'text-brand-700'], unmet: ['✗', 'text-danger-700'], unknown: ['?', 'text-saffron-700'] } as const;
const h = 'text-xs font-semibold uppercase tracking-wide text-ink-muted';

export function SchemeDetail({ lang, r, answers, say, onClose, onPrepareCard }: Props) {
  const t = UI[lang];
  const ref = useRef<HTMLDialogElement>(null);
  const e = useMemo(() => explainScheme(r, answers, lang), [r, answers, lang]);
  const name = r.scheme.name[lang];
  const speech = explanationSpeech(name, e, lang, r.outcome);
  const v = r.scheme.verification;
  const src = sourceById(v.sourceId);
  const st = r.scheme.state ? stateByCode(r.scheme.state) : undefined;

  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); return () => stopSpeaking(); }, []);
  // Speak on open and again after a language switch.
  useEffect(() => { stopSpeaking(); say(speech, lang); }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => { stopSpeaking(); onClose(); };
  const Row = ({ c }: { c: Check }) => (
    <li className="flex gap-2">
      <span aria-hidden className={`w-4 shrink-0 font-bold ${MARK[c.state][1]}`}>{MARK[c.state][0]}</span>
      <span>
        {c.text}
        <span className="block text-xs text-ink-muted">
          {c.state === 'unknown' ? UNKNOWN_HINT[lang] : c.yourAnswer && `${t.youSaid}: ${c.yourAnswer}`}
        </span>
      </span>
    </li>
  );

  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(ev) => ev.target === ref.current && close()}
      aria-labelledby="scheme-detail-title"
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none rounded-t-3xl bg-paper p-0 text-ink backdrop:bg-ink/40 sm:m-auto sm:max-w-lg sm:rounded-3xl md:max-w-4xl"
    >
      <div className="flex flex-col gap-4 p-5 text-sm md:p-8">
        <div className="flex items-start justify-between gap-3">
          <h2 id="scheme-detail-title" className="font-serif text-xl font-medium leading-snug">
            {name}{st && <span className="ml-2 align-middle rounded bg-sand px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-soft">{st.name[lang]}</span>}
          </h2>
          <button onClick={close} aria-label={t.close} className="min-h-[44px] min-w-[44px] rounded-full border border-sand-400 text-lg">✕</button>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { stopSpeaking(); say(speech, lang); }} className="min-h-[44px] rounded-lg border border-ink px-3 font-semibold">🔊 {t.replay}</button>
          <button onClick={() => stopSpeaking()} className="min-h-[44px] rounded-lg border border-sand-400 px-3 font-semibold">■ {t.stop}</button>
        </div>
        <p className={`rounded-lg px-3 py-2 font-medium ${r.outcome === 'likely' ? 'bg-brand-100 text-brand-700' : r.outcome === 'possibly' ? 'bg-saffron-100 text-saffron-700' : 'bg-sand text-ink-soft'}`}>{e.outcomeLine}</p>
        <section><h3 className={h}>{t.youGet}</h3><p className="mt-1">{e.gives}</p></section>
        {(e.checks.length > 0 || e.anyOf.length > 0) && (
          <section>
            <h3 className={h}>{t.canGetIf}</h3>
            <ul className="mt-2 flex flex-col gap-2">{e.checks.map((c, i) => <Row key={i} c={c} />)}</ul>
            {e.anyOf.length > 0 && <>
              <p className="mt-3 font-medium">{t.oneOf}:</p>
              <ul className="mt-2 flex flex-col gap-2">{e.anyOf.map((c, i) => <Row key={i} c={c} />)}</ul>
            </>}
          </section>
        )}
        {e.extraNeed && <section><h3 className={h}>{t.alsoNeed}</h3><p className="mt-1">{e.extraNeed}</p></section>}
        {e.note && <p className="text-ink-soft">ⓘ {e.note}</p>}
        <div className="grid gap-4 md:grid-cols-2 md:gap-8">
        <section>
          <h3 className={h}>{t.docsToKeep}</h3>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">{e.documents.map((d) => <li key={d}>{d}</li>)}</ul>
          {e.docsUnverified && <p className="mt-2"><StatusChip status="unverified" lang={lang} /></p>}
        </section>
        <section>
          <h3 className={h}>{t.howApply}</h3>
          <p className="mt-1">{e.howToApply}</p>
          <a href={r.scheme.applyUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-[44px] items-center rounded-xl border border-ink bg-lilac px-4 font-semibold">{t.officialSite} ↗</a>
        </section>
        </div>
        {onPrepareCard && r.scheme.id === 'nfsa_bihar' && r.outcome !== 'unlikely' && (
          <button onClick={() => { close(); onPrepareCard(); }} className="rounded-2xl bg-ink py-3.5 font-semibold text-cream">{t.prepareCard} →</button>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-sand-400 pt-3 text-[11px] text-ink-soft">
          <StatusChip status={v.status} lang={lang} />
          {src && <a className="py-1 underline decoration-dotted" href={src.url} target="_blank" rel="noreferrer">{t.source}: {src.title}</a>}
          {e.docsSource && <a className="py-1 underline decoration-dotted" href={e.docsSource.url} target="_blank" rel="noreferrer">{t.docsToKeep}: {e.docsSource.title}</a>}
          <span>{t.checkedOn} {v.lastVerified}</span>
        </div>
        <p className="text-xs text-ink-muted">{t.onlyOfficial}</p>
      </div>
    </dialog>
  );
}
