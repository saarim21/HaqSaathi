import { documentSummary, type SessionState } from '@shared/engine';
import { DOCUMENTS } from '@shared/kb';
import { UI } from '@frontend/features/i18n/ui';
import { Card, StatusChip } from '@frontend/components/ui';

const PILL: Record<string, string> = {
  available: 'bg-brand-100 text-brand-700', missing: 'bg-danger-100 text-danger-700', unconfirmed: 'bg-saffron-100 text-saffron-700', needs_official_verification: 'bg-saffron-100 text-saffron-700',
};

export function Documents({ state, onSend }: { state: SessionState; onSend: (t: string) => void }) {
  const lang = state.language;
  const t = UI[lang];
  const sum = documentSummary(state);
  const docs = DOCUMENTS.filter((d) => sum.required.includes(d.id));
  const statusText = (s?: string) => (s === 'available' ? t.have : s === 'missing' ? t.dontHave : s ? UI[lang].needsConfirm : t.notAsked);
  // Buttons send short phrases through the normal engine path ("<doc> hai" / "<doc> nahi hai").
  const phrase = (id: string) => ({ family_photo: 'photo', applicant_signature: 'signature', bank_passbook: 'passbook', residence_proof: 'niwas praman', aadhaar_all: 'aadhaar', income_certificate: 'income certificate', caste_certificate: 'caste certificate' } as Record<string, string>)[id];
  return (
    <div className="space-y-3 px-4 py-4">
      <p className="text-xs text-ink-muted">{t.docsIntro}</p>
      {docs.map((d) => {
        const s = state.documents[d.id];
        return (
          <Card key={d.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-ink">{d.label[lang]}</p>
                <p className="text-xs text-ink-muted">{d.hint[lang]}</p>
                <div className="mt-1"><StatusChip status={d.verification.status} lang={lang} /></div>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${s ? PILL[s] : 'bg-sand-200 text-ink-muted'}`}>{statusText(s)}</span>
            </div>
            {state.workflow === 'new_ration_card' && (
              <div className="mt-3 flex gap-2">
                <button onClick={() => onSend(`${phrase(d.id)} hai`)} className="min-h-[44px] flex-1 rounded-lg border border-sand-400 py-2.5 text-sm">✓ {t.have}</button>
                <button onClick={() => onSend(`${phrase(d.id)} nahi hai`)} className="min-h-[44px] flex-1 rounded-lg border border-sand-400 py-2.5 text-sm">✗ {t.dontHave}</button>
              </div>
            )}
          </Card>
        );
      })}
      <p className="rounded-xl bg-sand-200 p-3 text-xs text-ink-soft">{lang === 'hi' ? 'बैंक पासबुक, निवास प्रमाण और सभी सदस्यों का आधार: तीनों को स्व-सत्यापित करके एक ही PDF में जोड़ना है।' : "Bank passbook, residential proof and every member's Aadhaar go into ONE self-attested merged PDF."}</p>
    </div>
  );
}
