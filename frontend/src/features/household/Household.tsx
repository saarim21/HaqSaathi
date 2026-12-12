import { AGE_UNKNOWN, headOfHousehold, memberLabel, relationLabel, type SessionState } from '@shared/engine';
import { UI } from '@frontend/features/i18n/ui';
import { Card, StatusChip } from '@frontend/components/ui';
import { factById } from '@shared/kb';

export function Household({ state, onSend }: { state: SessionState; onSend: (t: string) => void }) {
  const lang = state.language;
  const t = UI[lang];
  const head = headOfHousehold(state);
  return (
    <div className="space-y-3 px-4 py-4">
      {state.members.length === 0 && <Card className="text-ink-muted">{t.familyEmpty}</Card>}
      {state.members.map((m) => (
        <Card key={m.id} className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{memberLabel(m, state, lang, false)}{m.relation !== 'self' ? '' : ` · ${relationLabel('self', lang)}`}</p>
            <p className="text-lg font-semibold text-ink">{m.name || <span className="text-ink-muted">{t.notGiven}</span>}</p>
            <p className="text-sm text-ink-soft">{t.age}: {m.age === null || m.age === AGE_UNKNOWN ? '—' : m.age}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {head?.id === m.id && <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">★ {t.head}</span>}
              {m.onAnotherCard === 'yes' && <span className="rounded bg-saffron-100 px-1.5 py-0.5 text-[10px] font-semibold text-saffron-700">⚠ {t.otherCard}</span>}
            </div>
          </div>
          {m.relation !== 'self' && (
            <button onClick={() => onSend(lang === 'hi' ? `${m.name || relationLabel(m.relation, 'hi')} को हटा दो` : `remove ${m.name || relationLabel(m.relation, 'en')}`)}
              className="-mr-2 -mt-2 min-h-[44px] px-2 text-xs text-ink-muted underline">{t.remove}</button>
          )}
        </Card>
      ))}
      {head && (
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-ink-soft">
          <StatusChip status={factById('head_of_household').verification.status} lang={lang} /> {factById('head_of_household').text[lang]}
        </p>
      )}
      <p className="text-xs text-ink-muted">{t.familyHint}</p>
    </div>
  );
}
