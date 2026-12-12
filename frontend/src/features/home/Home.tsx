import type { ReactNode } from 'react';
import type { Language } from '@shared/engine';
import { UI } from '@frontend/features/i18n/ui';
import type { ServerConfig } from '@frontend/features/config/useConfig';
import { Card } from '@frontend/components/ui';

const LANGS: Array<{ id: string; label: string; enabled: boolean }> = [
  { id: 'hi', label: 'हिंदी', enabled: true },
  { id: 'en', label: 'English', enabled: true },
  { id: 'kn', label: 'ಕನ್ನಡ', enabled: false },
  { id: 'ta', label: 'தமிழ்', enabled: false },
];

type Props = {
  lang: Language; setLang: (l: Language) => void;
  onStart: () => void; onDemo: () => void; onContinue?: () => void;
  config: ServerConfig | null; voiceSupported: boolean; themeButton: ReactNode;
};

export function Home({ lang, setLang, onStart, onDemo, onContinue, config, voiceSupported, themeButton }: Props) {
  const t = UI[lang];
  const keyLabel = (k: 'set' | 'not_set' | undefined, built: boolean) => (k === 'set' ? (built ? t.available : t.keyUnused) : t.keyNotSet);
  const langButtons = (cols: string, pad: string) => (
    <div className={`grid gap-2 ${cols}`}>
      {LANGS.map((l) => (
        <button key={l.id} disabled={!l.enabled} onClick={() => setLang(l.id as Language)}
          className={`rounded-xl border px-2 font-medium ${pad} ${lang === l.id ? 'border-ink bg-lilac text-ink' : 'border-sand-400 bg-paper'} disabled:cursor-not-allowed disabled:opacity-50`}>
          {l.label}{!l.enabled && <span className="block text-[10px] font-normal">{t.planned}</span>}
        </button>
      ))}
    </div>
  );
  const actions = (
    <div className="flex flex-col gap-3">
      {onContinue && <button onClick={onContinue} className="rounded-2xl border-2 border-ink py-3.5 text-lg font-semibold text-ink">{t.continue}</button>}
      <button onClick={onStart} className="rounded-2xl border border-ink bg-lilac text-ink hover:bg-lilac-200 active:bg-lilac-200 py-4 text-lg font-semibold">🎙 {t.start}</button>
      <button onClick={onDemo} className="rounded-2xl border border-sand-400 bg-sand py-3.5 font-semibold text-ink">▶ {t.demo}</button>
    </div>
  );
  const keyRows = (
    <>
      <li className="flex justify-between gap-2"><span>{t.llm}</span><span className="text-ink-muted">{keyLabel(config?.llm.key, !!config?.llm.adapterBuilt)}</span></li>
      <li className="flex justify-between gap-2"><span>{t.sarvam}</span><span className="text-ink-muted">{keyLabel(config?.speech.sarvam, !!config?.speech.adaptersBuilt)}</span></li>
      <li className="flex justify-between gap-2"><span>{t.wispr}</span><span className="text-ink-muted">{keyLabel(config?.speech.wispr, !!config?.speech.adaptersBuilt)}</span></li>
    </>
  );

  return (
    <>
      {/* Mobile: original single-column layout. */}
      <div className="relative mx-auto flex max-w-md flex-col gap-5 px-4 pb-10 pt-8 md:hidden">
        <div className="pt-safe absolute right-3 top-3">{themeButton}</div>
        <header className="text-center">
          <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-2xl bg-ink font-serif text-4xl text-cream">ह</div>
          <h1 className="font-serif text-4xl font-medium text-ink">HaqSaathi <span className="italic text-brand-600">हक़साथी</span></h1>
          <p className="mt-1 text-ink-soft">{t.tagline}</p>
        </header>
        <Card>
          <p className="mb-2 text-sm font-semibold text-ink-soft">{t.chooseLang}</p>
          {langButtons('grid-cols-2', 'py-2.5 text-sm')}
        </Card>
        {actions}
        <Card className="text-sm">
          <p className="mb-2 font-semibold text-ink-soft">{t.keys}</p>
          <ul className="space-y-1.5 text-ink-soft">
            <li className="flex justify-between gap-2"><span>{t.browserVoice}</span><span className={voiceSupported ? 'text-brand-700' : 'text-ink-muted'}>{voiceSupported ? t.available : t.unavailable}</span></li>
            {keyRows}
          </ul>
        </Card>
        <p className="text-center text-xs leading-relaxed text-ink-muted">{t.disclaimer} {t.privacy}</p>
      </div>

      {/* Tablet and desktop: two columns. */}
      <div className="pt-safe hidden min-h-full flex-col px-8 pb-6 md:flex">
        <header className="flex items-center justify-between py-4">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-ink font-serif text-2xl text-cream">ह</div>
            <span className="font-serif text-2xl font-medium text-ink">HaqSaathi <span className="italic text-brand-600">हक़साथी</span></span>
          </div>
          {themeButton}
        </header>

        <main className="grid flex-1 grid-cols-2 items-center gap-12 py-10">
          <section>
            <h1 className="font-serif text-7xl font-medium leading-tight text-ink">
              HaqSaathi<span className="block italic text-brand-600">हक़साथी</span>
            </h1>
            <p className="mt-4 text-xl text-ink">{t.tagline}</p>
            <p className="mt-2 text-lg text-ink-soft">{t.intro}</p>
            <ol className="mt-6 space-y-3">
              {t.steps.map((s, i) => (
                <li key={i} className="flex items-center gap-3 text-lg text-ink">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-sand-400 text-sm font-semibold">{i + 1}</span>{s}
                </li>
              ))}
            </ol>
          </section>

          <Card className="p-8">
            <h2 className="font-serif text-4xl font-medium text-ink">{t.getStarted}</h2>
            <p className="mt-1 text-ink-soft">{t.chooseLangHint}</p>
            <p className="mb-2 mt-4 text-sm font-semibold text-ink-soft">{t.chooseLang}</p>
            {langButtons('grid-cols-2', 'py-3')}
            <p className="mt-2 text-sm text-ink-muted">{t.moreLangs}</p>
            <div className="mt-5">{actions}</div>

            <details className="group mt-5 border-t border-sand-400 pt-4 text-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-ink-soft [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${voiceSupported ? 'bg-brand-600' : 'bg-ink-muted'}`} aria-hidden />
                  {t.browserVoice}: {voiceSupported ? t.available : t.unavailable}
                </span>
                <span className="flex items-center gap-1">{t.serviceStatus}<span className="transition-transform group-open:rotate-180" aria-hidden>⌄</span></span>
              </summary>
              <ul className="mt-3 space-y-1.5 text-ink-soft">{keyRows}</ul>
            </details>
          </Card>
        </main>

        <footer className="border-t border-sand-400 pt-4 text-center text-xs leading-relaxed text-ink-muted">
          {t.disclaimer}<br />{t.privacy}
        </footer>
      </div>
    </>
  );
}
