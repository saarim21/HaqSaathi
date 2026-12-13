import { useEffect, useRef, useState } from 'react';
import type { EngineResponse, Language } from '@shared/engine';
import type { Message } from './useSession';
import { UI } from '@frontend/features/i18n/ui';
import { FactChips } from '@frontend/components/ui';
import { MicButton } from '@frontend/features/voice/MicButton';
import type { MicState } from '@frontend/features/voice/micMachine';
import type { VoiceInfo } from '@frontend/features/voice/tts';
import { langName, setReplyActive, useReplyLang } from '@frontend/features/voice/replyLang';
import { sarvamUsable } from '@frontend/features/voice/sarvam';

type Props = {
  lang: Language; messages: Message[]; last: EngineResponse | null;
  mic: MicState; interim: string; onMic: () => void; voiceSupported: boolean; sttFailures: number; noVoice: Language | null; voiceInfo: VoiceInfo;
  onSend: (text: string, source: 'typed' | 'button', display?: string) => void;
  onReplay: () => void; onStopSpeaking: () => void; speaking: boolean; thinking?: boolean;
  demo?: { onNext: () => void; auto: boolean; toggleAuto: () => void; done: boolean; step: number; total: number };
};

export function Conversation({ lang, messages, last, mic, interim, onMic, voiceSupported, sttFailures, noVoice, voiceInfo, onSend, onReplay, onStopSpeaking, speaking, thinking, demo }: Props) {
  const t = UI[lang];
  const reply = useReplyLang();
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages.length, interim]);
  const showFallback = sttFailures >= 2 || mic === 'error_permission_denied' || mic === 'error_unsupported' || mic === 'error_network';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed shadow-none ${m.role === 'user' ? 'rounded-br-md bg-ink text-cream' : 'rounded-bl-md border border-sand-400 bg-paper text-ink'}`}>
              {m.simulated && <div className="mb-1 inline-block rounded bg-paper/25 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">🎬 {t.simulated}</div>}
              {m.role === 'user' && m.source === 'voice' && <span className="mr-1 opacity-70">🎙</span>}
              {m.shown ?? m.text}
              {m.role === 'bot' && m.shown && <div className="mt-1 text-[11px] opacity-70">🌐 {t.machineTranslated}</div>}
              {!m.simulated && m.label && <div className="mt-1 text-[11px] opacity-70">🌐 {m.label}</div>}
              {m.role === 'bot' && m.facts && <FactChips ids={m.facts} lang={lang} />}
            </div>
          </div>
        ))}
        {thinking && <div className="flex justify-start"><div className="rounded-2xl rounded-bl-md border border-sand-400 bg-lilac px-3.5 py-2.5 text-sm text-ink-soft" data-testid="thinking">{t.thinking}</div></div>}
        {interim && <div className="flex justify-end"><div className="max-w-[85%] rounded-2xl rounded-br-md bg-sand px-3.5 py-2.5 italic text-ink-soft">{interim}…</div></div>}
        <div ref={endRef} />
      </div>

      <div className="border-t border-sand-400 bg-paper px-3 pb-3 pt-2">
        {demo ? (
          <div className="flex items-center gap-2 py-1">
            <span className="flex-1 text-xs font-semibold text-ink-soft">🎬 {t.simulated} · {demo.step}/{demo.total}</span>
            {demo.done ? <span className="text-sm font-semibold text-brand-600">{t.demoDone}</span> : (
              <>
                <button onClick={demo.toggleAuto} className="min-h-[44px] rounded-xl border border-sand-400 px-3 py-2 text-sm">{demo.auto ? `⏸ ${t.demoPause}` : `⏵ ${t.demoAuto}`}</button>
                <button onClick={demo.onNext} disabled={demo.auto} className="min-h-[44px] rounded-xl border border-ink bg-lilac px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">{t.demoNext} →</button>
              </>
            )}
          </div>
        ) : (
          <>
            {last && last.options.length > 0 && (
              <div data-options className="mb-2 flex gap-2 overflow-x-auto pb-1">
                {last.options.map((o) => (
                  <button key={o.label} onClick={() => onSend(o.value, 'button', o.label)} className="min-h-[44px] shrink-0 rounded-full border border-ink bg-paper px-3.5 py-2 text-sm font-medium text-ink active:bg-lilac">{o.label}</button>
                ))}
              </div>
            )}
            {noVoice && <p className="mb-2 rounded-lg bg-saffron-100 px-3 py-2 text-xs text-saffron-700">{noVoice === 'hi' ? t.noHindiVoice : t.noEnglishVoice}</p>}
            {showFallback && <p className="mb-2 rounded-lg bg-saffron-100 px-3 py-2 text-xs text-saffron-700">{mic.startsWith('error_') ? t.mic[mic] : t.voiceFallback}</p>}
            {/* Spec 018 AC-20: which language replies are in, with a manual switch. */}
            {reply.code && sarvamUsable() && (
              <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-lilac px-3 py-1.5 text-xs text-ink">
                <span>🌐 {reply.active ? t.replyingIn(langName(reply.code, lang)) : t.replyingIn(lang === 'hi' ? 'हिंदी' : 'English')}</span>
                <button onClick={() => setReplyActive(!reply.active)} className="min-h-[32px] rounded-full border border-ink bg-paper px-3 font-semibold">
                  {reply.active ? t.replyIn(lang === 'hi' ? 'हिंदी' : 'English') : t.replyIn(langName(reply.code, lang))}
                </button>
              </div>
            )}
            {/* Status and playback controls sit above the input so they never crowd the mic. */}
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-xs text-ink-muted">{voiceSupported ? t.mic[mic].split('.')[0] : t.mic.error_unsupported}{voiceInfo && <span data-secondary className="ml-1">· {t.voiceLabel}: {voiceInfo.name}{voiceInfo.romanized ? ` (${t.romanNote})` : ''}</span>}</span>
              <span className="flex shrink-0 gap-2">
                <button onClick={onReplay} className="min-h-[36px] rounded-full border border-sand-400 bg-paper px-3 text-xs font-semibold text-ink">🔊 {t.replay}</button>
                {speaking && <button onClick={onStopSpeaking} className="min-h-[36px] rounded-full border border-ink bg-paper px-3 text-xs font-semibold text-ink">■ {t.stop}</button>}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <form className="flex min-w-0 flex-1 items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onSend(text.trim(), 'typed'); setText(''); } }}>
                <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.typeHere} aria-label={t.typeHere}
                  className="min-w-0 flex-1 rounded-full border border-sand-400 px-4 py-3 text-base outline-none focus:border-ink bg-paper" />
                <button type="submit" className="rounded-full bg-ink px-4 py-3 text-sm font-semibold text-cream">{t.send}</button>
              </form>
              {voiceSupported && <MicButton state={mic} onTap={onMic} label={t.mic[mic]} />}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
