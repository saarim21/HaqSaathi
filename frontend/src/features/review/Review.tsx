import { buildDraft, type SessionState } from '@shared/engine';
import { UI } from '@frontend/features/i18n/ui';
import { Card } from '@frontend/components/ui';

export function Review({ state, onConfirm, onViewDraft }: { state: SessionState; onConfirm: () => void; onViewDraft: () => void }) {
  const lang = state.language;
  const t = UI[lang];
  const d = buildDraft(state, state.updatedAt);
  const ready = state.pending?.questionId === 'review' || state.stage === 'complete';
  return (
    <div className="space-y-3 px-4 py-4">
      {!ready && <p className="rounded-xl bg-saffron-100 p-3 text-sm text-saffron-700">{t.reviewNotReady}</p>}
      <Card>
        <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1.5 text-sm">
          <dt className="text-ink-muted">{lang === 'hi' ? 'ज़िला' : 'District'}</dt><dd className="font-medium">{d.location.district}</dd>
          <dt className="text-ink-muted">{lang === 'hi' ? 'क्षेत्र' : 'Area'}</dt><dd className="font-medium">{d.location.areaType}</dd>
          <dt className="text-ink-muted">{lang === 'hi' ? 'वर्ग' : 'Category'}</dt><dd className="font-medium">{d.category}</dd>
          <dt className="text-ink-muted">{lang === 'hi' ? 'सदस्य' : 'Members'}</dt><dd className="font-medium">{d.members.length}</dd>
        </dl>
      </Card>
      <Card>
        <ul className="divide-y divide-sand-200 text-sm">
          {d.members.map((m) => <li key={m.id} className="flex justify-between py-1.5"><span>{m.relation}: <b>{m.name}</b></span><span className="text-ink-muted">{m.age}{m.isHead ? ' ★' : ''}</span></li>)}
        </ul>
      </Card>
      <Card>
        <ul className="space-y-1 text-sm">
          {d.documents.map((x) => <li key={x.id} className="flex justify-between gap-2"><span>{x.label}</span><span className="text-ink-muted">{x.status}</span></li>)}
        </ul>
      </Card>
      {state.stage === 'complete'
        ? <button onClick={onViewDraft} className="w-full rounded-2xl border border-ink bg-lilac text-ink hover:bg-lilac-200 active:bg-lilac-200 py-3.5 font-semibold">{t.viewDraft} →</button>
        : <button onClick={onConfirm} disabled={state.pending?.questionId !== 'review'} className="w-full rounded-2xl border border-ink bg-lilac text-ink hover:bg-lilac-200 active:bg-lilac-200 py-3.5 font-semibold disabled:opacity-40">✓ {t.confirm}</button>}
    </div>
  );
}
