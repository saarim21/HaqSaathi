import { useState, type ReactNode } from 'react';
import type { Language } from '@shared/engine';
import { UI } from '@frontend/features/i18n/ui';
import type { ServerConfig } from '@frontend/features/config/useConfig';
import { Card } from '@frontend/components/ui';
import { clearAnthropicKey, clearSarvamKey, getAnthropicKey, getSarvamKey, setAnthropicKey, setSarvamKey } from '@frontend/features/config/byok';
import { llmRejected } from '@frontend/features/conversation/llmClient';
import { sarvamOff } from '@frontend/features/voice/sarvam';

const LANGS: Array<{ id: string; label: string; enabled: boolean }> = [
  { id: 'hi', label: 'हिंदी', enabled: true },
  { id: 'en', label: 'English', enabled: true },
  { id: 'kn', label: 'ಕನ್ನಡ', enabled: false },
  { id: 'ta', label: 'தமிழ்', enabled: false },
];

type Props = {
  lang: Language; setLang: (l: Language) => void;
  onSchemes: () => void; onStart: () => void; onDemo: () => void; onContinue?: () => void;
  config: ServerConfig | null; voiceSupported: boolean; themeButton: ReactNode;
};

export function Home({ lang, setLang, onSchemes, onStart, onDemo, onContinue, config, voiceSupported, themeButton }: Props) {
  const t = UI[lang];
  const keyLabel = (k: 'set' | 'not_set' | 'invalid_key' | undefined, built: boolean) => (k === 'invalid_key' ? t.keyRejected : k === 'set' ? (built ? t.available : t.keyUnused) : t.keyNotSet);
  return (
    <div className="pt-safe flex min-h-full flex-col px-4 pb-6 md:px-8">
      <header className="flex items-center justify-between py-4">
        <div className="flex items-center gap-2.5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-ink font-serif text-2xl text-cream">ह</div>
          <span className="font-serif text-2xl font-medium text-ink">HaqSaathi <span className="italic text-brand-600">हक़साथी</span></span>
        </div>
        {themeButton}
      </header>

      <main className="grid flex-1 gap-8 py-4 md:grid-cols-2 md:items-center md:gap-12 md:py-10">
        <section>
          <h1 className="font-serif text-5xl font-medium leading-tight text-ink md:text-7xl">
            HaqSaathi<span className="block italic text-brand-600">हक़साथी</span>
          </h1>
          <p className="mt-4 text-xl text-ink">{t.tagline}</p>
          <p className="mt-2 text-lg text-ink-soft">{t.intro}</p>
          <ol className="mt-6 space-y-3">
            {t.steps.map((s, i) => (
              <li key={i} className="flex items-center gap-3 text-lg text-ink">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-sand-400 text-xs font-semibold" aria-hidden>{i + 1}</span>{s}
              </li>
            ))}
          </ol>
        </section>

        <Card className="p-5 md:p-8">
          <h2 className="font-serif text-3xl font-medium text-ink md:text-4xl">{t.getStarted}</h2>
          <p className="mt-1 text-ink-soft">{t.chooseLangHint}</p>
          <p className="mb-2 mt-4 text-sm font-semibold text-ink-soft">{t.chooseLang}</p>
          <div className="grid grid-cols-2 gap-2">
            {LANGS.map((l) => (
              <button key={l.id} disabled={!l.enabled} onClick={() => setLang(l.id as Language)}
                className={`rounded-xl border px-2 py-3 font-medium ${lang === l.id ? 'border-ink bg-lilac text-ink' : 'border-sand-400 bg-paper'} disabled:cursor-not-allowed disabled:opacity-50`}>
                {l.label}{!l.enabled && <span className="block text-[10px] font-normal">{t.planned}</span>}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-ink-muted">{t.moreLangs}</p>

          <button onClick={onSchemes} className="mt-5 w-full rounded-2xl border border-ink bg-lilac px-4 py-4 text-left text-ink hover:bg-lilac-200 active:bg-lilac-200">
            <span className="block text-lg font-semibold">🎙 {t.schemesCta}</span>
            <span className="block text-sm text-ink-soft">{t.schemesCtaHint}</span>
          </button>

          <div className="mt-4 rounded-2xl border border-sand-400 p-4">
            <p className="mb-3 font-semibold text-ink">{t.rationCardCta}</p>
            <div className="flex flex-col gap-2">
              {onContinue && <button onClick={onContinue} className="rounded-xl border-2 border-ink py-3 font-semibold text-ink">{t.continue}</button>}
              <button onClick={onStart} className="rounded-xl border border-ink bg-paper py-3 font-semibold text-ink active:bg-lilac">{t.start}</button>
              <button onClick={onDemo} className="rounded-xl border border-sand-400 bg-sand py-3 font-semibold text-ink">▶ {t.demo}</button>
            </div>
          </div>

          <details className="group mt-5 border-t border-sand-400 pt-4 text-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-ink-soft [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${voiceSupported ? 'bg-brand-600' : 'bg-ink-muted'}`} aria-hidden />
                {t.browserVoice}: {voiceSupported ? t.available : t.unavailable}
              </span>
              <span className="flex items-center gap-1">{t.serviceStatus}<span className="transition-transform group-open:rotate-180" aria-hidden>⌄</span></span>
            </summary>
            <ul className="mt-3 space-y-1.5 text-ink-soft">
              <KeyRow lang={lang} label={t.llm} server={config?.llm.key} off={() => llmRejected} note={t.anthropicNote} placeholder={t.anthropicPlaceholder}
                store={{ get: getAnthropicKey, set: setAnthropicKey, clear: clearAnthropicKey }} />
              <KeyRow lang={lang} label={t.sarvam} server={config?.speech.sarvam} off={() => !!sarvamOff()} note={t.sarvamNote} placeholder={t.keyPlaceholder}
                store={{ get: getSarvamKey, set: setSarvamKey, clear: clearSarvamKey }} />
              <li className="flex justify-between gap-2"><span>{t.wispr}</span><span className="text-ink-muted">{keyLabel(config?.speech.wispr, !!config?.speech.adaptersBuilt)}</span></li>
            </ul>
          </details>
        </Card>
      </main>

      <footer className="flex flex-col gap-2 border-t border-sand-400 pt-4 text-xs leading-snug md:flex-row md:justify-center">
        {[['ⓘ', t.disclaimer, 'text-ink-soft'], ['🔒', t.privacy, 'text-ink']].map(([icon, text, color]) => (
          <p key={icon} className={`flex items-start gap-2 rounded-xl border border-sand-400 bg-paper/60 px-3 py-2 backdrop-blur-xl ${color}`}>
            <span aria-hidden>{icon}</span><span>{text}</span>
          </p>
        ))}
      </footer>
    </div>
  );
}

type KeyStore = { get: () => string | null; set: (v: string) => void; clear: () => void };
/** The user's own key (Sarvam: spec 018 AC-10; Anthropic: spec 020 AC-1). Saved on this device; sent only to this app's server. */
function KeyRow({ lang, label, server, off, note, placeholder, store }: { lang: Language; label: string; server: 'set' | 'not_set' | 'invalid_key' | undefined; off: () => boolean; note: string; placeholder: string; store: KeyStore }) {
  const t = UI[lang];
  const [mine, setMine] = useState(() => !!store.get());
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const status = off() || (!mine && server === 'invalid_key') ? t.sarvamOff : mine ? t.sarvamYourKey : server === 'set' ? t.sarvamServerKey : t.keyNotSet;
  const save = () => { if (!draft.trim()) return; store.set(draft); setMine(true); setDraft(''); setEditing(false); };
  const remove = () => { store.clear(); setMine(false); setEditing(false); };
  const link = 'text-xs font-semibold text-brand-700 underline';
  return (
    <li className="flex flex-col gap-2">
      <span className="flex justify-between gap-2">
        <span>{label}</span>
        <span className="flex items-center gap-3 text-ink-muted">
          {status}
          {!editing && <button onClick={() => setEditing(true)} className={link}>{mine ? t.changeKey : t.addKey}</button>}
          {mine && !editing && <button onClick={remove} className={link}>{t.removeKey}</button>}
        </span>
      </span>
      {editing && (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <input type="password" autoComplete="off" spellCheck={false} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} aria-label={placeholder}
            className="min-w-0 flex-1 rounded-lg border border-sand-400 bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-ink" />
          <button type="submit" className="rounded-lg bg-ink px-3 text-sm font-semibold text-cream">{t.saveKey}</button>
        </form>
      )}
      {(editing || mine) && <p className="text-xs text-ink-muted">{note}</p>}
    </li>
  );
}
