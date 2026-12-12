import { useEffect, useState } from 'react';
import { buildDraft, draftToShortText, draftToText, type Language, type SessionState } from '@shared/engine';
import { nextSteps } from '@shared/engine/templates';
import { downloadIcs, reminderIcs } from './ics';
import { shareText } from '@frontend/components/share';
import { UI } from '@frontend/features/i18n/ui';
import { Card, FactChips, StatusChip } from '@frontend/components/ui';
import { OpenPortalButton, PortalCompanion } from '@frontend/components/PortalCompanion';

export function Complete({ state, onBack, say }: { state: SessionState; onBack: () => void; say: (text: string, lang: Language) => void }) {
  const lang = state.language;
  const t = UI[lang];
  const d = buildDraft(state, state.updatedAt);
  // Spoken "what happens next" (spec 016 AC-9): same KB text on screen and aloud, read once on arrival.
  const next = nextSteps(state);
  useEffect(() => { say(next.text, lang); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const remind = () => downloadIcs(reminderIcs({ now: Date.now(), title: t.reminderTitle, description: next.text }));
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(draftToText(d, lang)); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  };
  const H = (s: string) => <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-ink-muted">{s}</h3>;
  return (
    <div className="space-y-3 px-4 py-4 print:p-0">
      <div className="rounded-2xl border-2 border-dashed border-ink bg-lilac-200 p-4 text-center">
        <p className="text-xs font-bold uppercase tracking-wider text-flame">{lang === 'hi' ? 'अनौपचारिक' : 'Unofficial'}</p>
        <h2 className="font-serif text-2xl font-medium text-ink">{d.title}</h2>
        <p className="mt-1 text-sm font-semibold text-ink-soft" data-testid="disclaimer">{d.disclaimer}</p>
      </div>

      <Card className="border-brand-500 print:hidden">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold uppercase tracking-wide text-ink-muted">{t.whatNext}</h3>
          <button onClick={() => say(next.text, lang)} className="min-h-[36px] rounded-full border border-sand-400 bg-paper px-3 text-xs font-semibold text-ink">🔊 {t.replay}</button>
        </div>
        <p className="text-sm leading-relaxed text-ink">{next.text}</p>
        <FactChips ids={next.facts} lang={lang} />
        <button onClick={remind} className="mt-3 w-full rounded-xl border border-sand-400 py-3 text-sm font-semibold">📅 {t.remindMe}</button>
      </Card>

      <OpenPortalButton url={d.portalUrl} lang={lang} />

      <Card>
        {H(lang === 'hi' ? 'परिवार' : 'Household')}
        <p className="mb-2 text-sm text-ink-soft">{d.location.district} · {d.location.areaType} · {d.category}</p>
        <table className="w-full text-sm">
          <tbody>{d.members.map((m) => (
            <tr key={m.id} className="border-t border-sand-200">
              <td className="py-1.5 text-ink-muted">{m.relation}</td><td className="font-medium">{m.name}</td><td className="text-right">{m.age}</td>
              <td className="pl-2 text-right text-[10px]">{m.isHead && <span className="rounded bg-brand-100 px-1 text-brand-700">★ {t.head}</span>}{m.onAnotherCard && <span className="ml-1 rounded bg-saffron-100 px-1 text-saffron-700">⚠</span>}</td>
            </tr>))}
          </tbody>
        </table>
      </Card>

      <Card>
        {H(t.tabs.docs)}
        <ul className="space-y-1 text-sm">{d.documents.map((x) => <li key={x.id} className="flex justify-between gap-2"><span>{x.label}</span><b className="font-medium">{x.status}</b></li>)}</ul>
        <p className="mt-2 text-xs text-ink-muted">{d.mergedPdfNote}</p>
      </Card>

      <Card>
        {H(lang === 'hi' ? 'अनुमानित अनाज' : 'Illustrative entitlement')}
        <p className="text-sm">PHH: <b>{d.entitlement.phhKg} kg</b> / {lang === 'hi' ? 'माह' : 'month'} · AAY: <b>{d.entitlement.aayKg} kg</b> / {lang === 'hi' ? 'माह' : 'month'}</p>
        <p className="mt-1 text-xs text-ink-muted">{d.entitlement.note}</p>
      </Card>

      <PortalCompanion draft={d} lang={lang} />

      {d.dependencies.length > 0 && (
        <Card className="border-saffron-500">{H(lang === 'hi' ? 'ध्यान दें' : 'Watch out')}<ul className="list-disc space-y-1 pl-5 text-sm">{d.dependencies.map((x) => <li key={x}>{x}</li>)}</ul></Card>
      )}

      <Card>
        {H(lang === 'hi' ? 'जानकारी और स्रोत' : 'Facts and sources')}
        <ul className="space-y-2 text-sm">{[...d.facts, ...d.needsConfirmation].map((f) => (
          <li key={f.id}><StatusChip status={f.status} lang={lang} /> <span>{f.text}</span>{f.sourceUrl && <a href={f.sourceUrl} target="_blank" rel="noreferrer" className="ml-1 inline-block py-1.5 text-xs text-brand-700 underline">{t.source}</a>}</li>
        ))}</ul>
      </Card>

      {/* Share a short summary (spec 016 AC-12): WhatsApp / share sheet, or hear it read aloud. */}
      <div className="grid grid-cols-2 gap-2 print:hidden">
        <button onClick={() => void shareText(draftToShortText(d, lang))} className="rounded-xl border border-ink bg-lilac py-3 text-sm font-semibold text-ink">📤 {t.share}</button>
        <button onClick={() => say(draftToShortText(d, lang).replace(/\*/g, ''), lang)} className="rounded-xl border border-sand-400 py-3 text-sm font-semibold">🔊 {t.hearSummary}</button>
      </div>
      <p className="-mt-1 text-center text-xs text-ink-muted print:hidden">{t.shareSafe}</p>
      <div className="flex gap-2 print:hidden">
        <button onClick={copy} className="flex-1 rounded-xl border border-sand-400 py-3 text-sm font-semibold">{copied ? `✓ ${t.copied}` : t.copy}</button>
        <button onClick={() => window.print()} className="flex-1 rounded-xl border border-sand-400 py-3 text-sm font-semibold">{t.print}</button>
      </div>
      <button onClick={onBack} className="w-full py-3 text-sm text-ink-muted underline print:hidden">{t.backToChat}</button>
    </div>
  );
}
