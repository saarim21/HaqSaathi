import type { Language } from '@shared/engine';
import { UI } from '@frontend/features/i18n/ui';
import type { ServerConfig } from '@frontend/features/config/useConfig';
import { Card } from '@frontend/components/ui';

const LANGS: Array<{ id: string; label: string; enabled: boolean }> = [
  { id: 'hi', label: 'हिंदी', enabled: true },
  { id: 'en', label: 'English', enabled: true },
  { id: 'ta', label: 'தமிழ்', enabled: false },
  { id: 'kn', label: 'ಕನ್ನಡ', enabled: false },
  { id: 'te', label: 'తెలుగు', enabled: false },
  { id: 'ml', label: 'മലയാളം', enabled: false },
];

type Props = {
  lang: Language; setLang: (l: Language) => void;
  onStart: () => void; onDemo: () => void; onContinue?: () => void;
  config: ServerConfig | null; voiceSupported: boolean;
};

export function Home({ lang, setLang, onStart, onDemo, onContinue, config, voiceSupported }: Props) {
  const t = UI[lang];
  const keyLabel = (k: 'set' | 'not_set' | undefined, built: boolean) => (k === 'set' ? (built ? t.available : t.keyUnused) : t.keyNotSet);
  return (
    <div className="flex flex-col gap-5 px-4 pb-10 pt-8">
      <header className="text-center">
        <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-2xl bg-ink font-serif text-4xl text-cream">ह</div>
        <h1 className="font-serif text-4xl font-medium text-ink">HaqSaathi <span className="italic text-brand-600">हक़साथी</span></h1>
        <p className="mt-1 text-ink-soft">{t.tagline}</p>
      </header>

      <Card>
        <p className="mb-2 text-sm font-semibold text-ink-soft">{t.chooseLang}</p>
        <div className="grid grid-cols-3 gap-2">
          {LANGS.map((l) => (
            <button key={l.id} disabled={!l.enabled} onClick={() => setLang(l.id as Language)}
              className={`rounded-xl border px-2 py-2.5 text-sm font-medium ${lang === l.id ? 'border-ink bg-lilac text-ink' : 'border-sand-400 bg-paper'} disabled:cursor-not-allowed disabled:opacity-50`}>
              {l.label}{!l.enabled && <span className="block text-[10px] font-normal">{t.planned}</span>}
            </button>
          ))}
        </div>
      </Card>

      <div className="flex flex-col gap-3">
        {onContinue && <button onClick={onContinue} className="rounded-2xl border-2 border-ink py-3.5 text-lg font-semibold text-ink">{t.continue}</button>}
        <button onClick={onStart} className="rounded-2xl border border-ink bg-lilac text-ink hover:bg-lilac-200 active:bg-lilac-200 py-4 text-lg font-semibold">🎙 {t.start}</button>
        <button onClick={onDemo} className="rounded-2xl border border-sand-400 bg-sand py-3.5 font-semibold text-ink">▶ {t.demo}</button>
      </div>

      <Card className="text-sm">
        <p className="mb-2 font-semibold text-ink-soft">{t.keys}</p>
        <ul className="space-y-1.5 text-ink-soft">
          <li className="flex justify-between gap-2"><span>{t.browserVoice}</span><span className={voiceSupported ? 'text-brand-700' : 'text-ink-muted'}>{voiceSupported ? t.available : t.unavailable}</span></li>
          <li className="flex justify-between gap-2"><span>{t.llm}</span><span className="text-ink-muted">{keyLabel(config?.llm.key, !!config?.llm.adapterBuilt)}</span></li>
          <li className="flex justify-between gap-2"><span>{t.sarvam}</span><span className="text-ink-muted">{keyLabel(config?.speech.sarvam, !!config?.speech.adaptersBuilt)}</span></li>
          <li className="flex justify-between gap-2"><span>{t.wispr}</span><span className="text-ink-muted">{keyLabel(config?.speech.wispr, !!config?.speech.adaptersBuilt)}</span></li>
        </ul>
      </Card>

      <p className="text-center text-xs leading-relaxed text-ink-muted">
        {lang === 'hi'
          ? 'यह एक अनौपचारिक तैयारी सहायक है, सरकारी सेवा नहीं। कुछ भी जमा नहीं होता। ' + t.privacy
          : 'An unofficial preparation helper, not a government service. Nothing is submitted. ' + t.privacy}
      </p>
    </div>
  );
}
