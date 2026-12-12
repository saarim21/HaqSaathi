import { factById, sourceById } from '@shared/kb';
import type { Language, Mode } from '@shared/engine';
import { UI } from '@frontend/features/i18n/ui';

export function ModeBadge({ mode, lang }: { mode: Mode; lang: Language }) {
  const t = UI[lang];
  const map = {
    live: { text: t.modeLive, cls: 'border border-ink bg-lilac text-ink' },
    nokey: { text: t.modeNokey, cls: 'bg-brand-600 text-cream' },
    demo: { text: t.modeDemo, cls: 'bg-saffron-500 text-ink' },
  }[mode];
  return <span data-testid="mode-badge" className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${map.cls}`}>● {map.text}</span>;
}

export function StatusChip({ status, lang }: { status: 'verified' | 'unverified' | 'sample'; lang: Language }) {
  const t = UI[lang];
  if (status === 'verified') return <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">✓ {t.verified}</span>;
  return <span className="rounded bg-saffron-100 px-1.5 py-0.5 text-[10px] font-semibold text-saffron-700">⚠ {status === 'sample' ? `${t.sample} · ` : ''}{t.needsConfirm}</span>;
}

/** KB facts referenced by a bot message, with verification status and source link. */
export function FactChips({ ids, lang }: { ids: string[]; lang: Language }) {
  if (!ids.length) return null;
  return (
    <div className="mt-2 flex flex-col gap-1">
      {ids.map((id) => {
        let f;
        try { f = factById(id); } catch { return null; }
        const src = f.verification.sourceId ? sourceById(f.verification.sourceId) : undefined;
        return (
          <div key={id} className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-soft">
            <StatusChip status={f.verification.status} lang={lang} />
            {src && <a className="inline-block py-1.5 underline decoration-dotted" href={src.url} target="_blank" rel="noreferrer">{UI[lang].source}: {src.title}</a>}
          </div>
        );
      })}
    </div>
  );
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-sand-400 bg-paper/55 p-4 backdrop-blur-xl ${className}`}>{children}</div>;
}
