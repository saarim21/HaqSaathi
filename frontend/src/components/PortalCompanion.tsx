import { useState } from 'react';
import type { Draft, Language } from '@shared/engine';
import { UI } from '@frontend/features/i18n/ui';
import { StatusChip } from './ui';

function CopyButton({ text, lang }: { text: string; lang: Language }) {
  const t = UI[lang];
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* clipboard blocked */ }
  };
  return (
    <button onClick={copy} className="min-h-[44px] min-w-[52px] shrink-0 rounded-lg border border-sand-400 bg-paper px-3 py-2 text-xs font-semibold text-ink active:bg-lilac" aria-label={`${t.copyShort}: ${text}`}>
      {done ? `✓ ${t.copiedShort}` : t.copyShort}
    </button>
  );
}

export function OpenPortalButton({ url, lang }: { url: string; lang: Language }) {
  const t = UI[lang];
  return (
    <div className="print:hidden">
      <a href={url} target="_blank" rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-2xl border border-ink bg-lilac py-3.5 text-base font-semibold text-ink active:bg-lilac-200">
        {t.openPortal} <span aria-hidden>↗</span>
      </a>
      <p className="mt-1.5 text-center text-[11px] leading-snug text-ink-muted">{url.replace('https://', '')} · {t.openPortalNote}</p>
    </div>
  );
}

/** Side-by-side guide for the real portal: what each screen asks, and what to enter from this draft. */
export function PortalCompanion({ draft, lang }: { draft: Draft; lang: Language }) {
  const t = UI[lang];
  return (
    <div className="rounded-2xl border border-sand-400 bg-paper p-4">
      <h3 className="font-serif text-xl font-medium text-ink">{t.companion}</h3>
      <p className="mb-3 text-xs text-ink-muted">{t.companionIntro}</p>
      <ol className="space-y-2">
        {draft.companion.map((c, i) => (
          <li key={c.id}>
            <details open={i === 0} className="group rounded-xl border border-sand-400 bg-cream open:bg-paper">
              <summary className="flex min-h-[48px] cursor-pointer list-none items-center gap-2 px-3 py-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-cream">{i + 1}</span>
                <span className="flex-1 text-sm font-semibold text-ink">{c.step}</span>
                <span className="text-ink-muted transition group-open:rotate-90" aria-hidden>›</span>
              </summary>
              <div className="space-y-2.5 px-3 pb-3 text-sm">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{t.portalAsks}</p>
                  <p className="text-ink-soft">{c.asks}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <StatusChip status={c.status} lang={lang} />
                    {c.sourceUrl && <a href={c.sourceUrl} target="_blank" rel="noreferrer" className="inline-block py-1.5 text-ink-muted underline decoration-dotted">{t.source}: {c.sourceTitle}</a>}
                  </div>
                </div>
                {c.yours.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{t.fromDraft}</p>
                    <ul className="mt-1 divide-y divide-sand-200 rounded-lg border border-sand-200 bg-paper">
                      {c.yours.map((y) => (
                        <li key={y.label + y.value} className="flex items-center gap-2 px-2.5 py-1.5">
                          <span className="min-w-0 flex-1"><span className="block text-[11px] text-ink-muted">{y.label}</span><span className="font-medium text-ink">{y.value}</span></span>
                          {y.copy && <CopyButton text={y.value} lang={lang} />}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {c.portalOnly.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">🔒 {t.portalOnly}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {c.portalOnly.map((p) => <span key={p} className="rounded-full bg-sand px-2 py-0.5 text-[11px] text-ink-soft">{p}</span>)}
                    </div>
                  </div>
                )}
                {c.id === 'submit' && <p className="rounded-lg bg-saffron-100 px-2.5 py-2 text-xs text-saffron-700">{t.submitYourself}</p>}
              </div>
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
