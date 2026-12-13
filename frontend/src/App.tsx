import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { bestAlternative, type InputSource, type Language, type Mode } from '@shared/engine';
import { useSession } from '@frontend/features/conversation/useSession';
import { useConfig } from '@frontend/features/config/useConfig';
import { UI } from '@frontend/features/i18n/ui';
import { ModeBadge } from '@frontend/components/ui';
import { micReducer } from '@frontend/features/voice/micMachine';
import { webSpeechSTT } from '@frontend/features/voice/webspeech';
import { activeSTT, sarvamUsable, setServerSarvam, translationNote } from '@frontend/features/voice/sarvam';
import { localise, noteDetected, replyTarget } from '@frontend/features/voice/replyLang';
import { playClip, holdSpeech, setEasySpeech, speak, stopSpeaking, stopSpeakingAndWait, ttsSupported, lastVoice, primeSpeech, type VoiceInfo } from '@frontend/features/voice/tts';
import { DEMO_SCRIPT } from '@frontend/features/demo/script';
import { Home } from '@frontend/features/home/Home';
import { Conversation } from '@frontend/features/conversation/Conversation';
import { Household } from '@frontend/features/household/Household';
import { Documents } from '@frontend/features/documents/Documents';
import { Review } from '@frontend/features/review/Review';
import { Complete } from '@frontend/features/complete/Complete';
import { SchemeCheck } from '@frontend/features/eligibility/SchemeCheck';
import { Saathi } from '@frontend/features/saathi/Saathi';

type Screen = 'home' | 'chat' | 'family' | 'docs' | 'review' | 'draft' | 'schemes';

const readPref = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const writePref = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

export default function App() {
  const { state, messages, last, start, send, reset, thinking, setEasyMode, setShown } = useSession();
  const { config, liveAvailable } = useConfig();
  const [homeLang, setHomeLang] = useState<Language>(() => readPref('hs.lang', 'hi'));
  const [screen, setScreen] = useState<Screen>('home');
  const [muted, setMuted] = useState<boolean>(() => readPref('hs.muted', false));
  const [easy, setEasy] = useState<boolean>(() => readPref('hs.easy', false));
  const [dark, setDark] = useState<boolean>(() => readPref('hs.dark', typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches));
  const [mic, micDispatch] = useReducer(micReducer, 'idle');
  const [interim, setInterim] = useState('');
  const [sttFailures, setSttFailures] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [noVoice, setNoVoice] = useState<Language | null>(null);
  const [voiceInfo, setVoiceInfo] = useState<VoiceInfo>(null);
  const [demoStep, setDemoStep] = useState(0);
  const [demoAuto, setDemoAuto] = useState(false);
  const listenRef = useRef<{ stop: () => void } | null>(null);
  const [saathiAsk, setSaathiAsk] = useState<{ text: string; n: number } | null>(null);
  const schemeVoiceRef = useRef<((text: string | string[]) => void) | null>(null);
  const noSpeechPrompted = useRef(false);
  // Spec 018: Sarvam (user's or server's key) when usable, else the browser's Web Speech.
  setServerSarvam(config?.speech.sarvam);
  const voiceSupported = webSpeechSTT.supported() || sarvamUsable();

  const lang: Language = screen === 'schemes' ? homeLang : state?.language ?? homeLang;
  const mode: Mode = screen !== 'schemes' && state ? state.mode : liveAvailable ? 'live' : 'nokey';
  const t = UI[lang];

  useEffect(() => { writePref('hs.lang', homeLang); }, [homeLang]);
  useEffect(() => { writePref('hs.muted', muted); }, [muted]);
  // Easy mode (spec 016): slower voice, more patient listening, bigger UI, answer hints.
  useEffect(() => {
    writePref('hs.easy', easy);
    if (easy) document.documentElement.dataset.easy = '1'; else delete document.documentElement.dataset.easy;
    setEasySpeech(easy);
    setEasyMode(easy);
  }, [easy, setEasyMode]);
  useEffect(() => {
    writePref('hs.dark', dark);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#14140F' : '#FFFFEB');
  }, [dark]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  // iPhone Safari doesn't shrink 100dvh for the on-screen keyboard; follow the visual viewport instead.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const fit = () => {
      document.documentElement.style.setProperty('--app-h', `${vv.height}px`);
      // Only while typing (keyboard open): on a normal scroll the toolbar/bounce also moves offsetTop, and resetting it fought the user's scroll.
      const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
      if (typing && vv.offsetTop > 0) window.scrollTo(0, 0);
    };
    fit();
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); };
  }, []);

  const say = useCallback(async (text: string, l: Language) => {
    if (muted || !ttsSupported()) { micDispatch({ type: 'PROCESSED', willSpeak: false }); return; }
    micDispatch({ type: 'PROCESSED', willSpeak: true });
    setSpeaking(true);
    const result = await speak(text, l);
    setSpeaking(false);
    if (result === 'no_voice') setNoVoice(l);
    else if (result === 'spoken') { setNoVoice(null); setVoiceInfo(lastVoice); }
    micDispatch({ type: 'SPOKEN' });
  }, [muted]);

  /** A reply: in the language the user spoke if Sarvam detected one (spec 018 AC-19), else as before. */
  const sayReply = useCallback(async (text: string, l: Language) => {
    const to = replyTarget();
    const x = to ? await localise(text, l, to, !muted) : null;
    if (!x) return say(text, l); // no translation: the original, spoken by the phone (AC-21)
    setShown(text, x.text);
    if (muted) { micDispatch({ type: 'PROCESSED', willSpeak: false }); return; }
    if (!x.audio) return say(text, l);
    micDispatch({ type: 'PROCESSED', willSpeak: true });
    setSpeaking(true);
    await playClip(x.audio);
    setSpeaking(false);
    micDispatch({ type: 'SPOKEN' });
  }, [muted, say, setShown]);

  // Watchdog: "processing" never lasts more than 10 s, whatever went wrong upstream.
  useEffect(() => {
    if (mic !== 'processing') return;
    const id = setTimeout(() => micDispatch({ type: 'RESET' }), 10_000);
    return () => clearTimeout(id);
  }, [mic]);

  const handleSend = useCallback(async (text: string, source: InputSource, label?: string, display?: string) => {
    if (!muted) primeSpeech(); // must run inside the tap on iPhone
    stopSpeaking();
    const r = await send(text, source, { label, display });
    if (!r) { micDispatch({ type: 'PROCESSED', willSpeak: false }); return; } // never leave the mic stuck in "processing"
    // Spec 017: a factual question goes to Saathi, which speaks its own answer; the chat stays quiet.
    if (r.askSaathi) { micDispatch({ type: 'PROCESSED', willSpeak: false }); setSaathiAsk((p) => ({ text: r.askSaathi!, n: (p?.n ?? 0) + 1 })); return; }
    {
      // Language may have just changed; speak in the response's language.
      const nextLang: Language = /[ऀ-ॿ]/.test(r.text) ? 'hi' : 'en';
      void sayReply(r.text, nextLang);
      if (r.stage === 'complete' && source !== 'demo') setTimeout(() => setScreen('draft'), 1200);
    }
  }, [send, sayReply, muted]);

  const tapRef = useRef(0);
  const onMic = useCallback(async () => {
    if (mic === 'listening' || mic === 'requesting_permission') {
      tapRef.current += 1; // cancels a start still waiting for the speaker to go quiet
      holdSpeech(false);
      micDispatch({ type: mic === 'requesting_permission' ? 'RESET' : 'TAP' }); // not listening yet: nothing to process
      listenRef.current?.stop();
      return;
    }
    // Barge-in: silence the bot first and wait until it is really quiet, or the mic records its voice.
    holdSpeech(true);
    setSpeaking(false);
    micDispatch({ type: 'TAP' });
    const myTap = ++tapRef.current;
    await stopSpeakingAndWait();
    if (myTap !== tapRef.current) return;
    listenRef.current = activeSTT().listen(lang, {
      onStart: () => micDispatch({ type: 'STARTED' }),
      onInterim: (x) => setInterim(x),
      onFinal: (x, alts, info) => {
        holdSpeech(false);
        noteDetected(info?.detected);
        setInterim(''); setSttFailures(0); noSpeechPrompted.current = false; micDispatch({ type: 'FINAL' });
        if (screen === 'schemes') schemeVoiceRef.current?.(alts?.length ? alts : x);
        else {
          const used = alts && alts.length > 1 && state ? bestAlternative(alts, state) : x;
          handleSend(used, 'voice', translationNote(used, info, lang) ?? undefined);
        }
      },
      onError: (e) => {
        holdSpeech(false);
        setInterim(''); if (e !== 'aborted') setSttFailures((n) => n + 1); micDispatch({ type: 'ERROR', error: e });
        // Heard nothing: say so once (spec 015 AC-17); after that the tap/type banner takes over.
        if (e === 'no_speech' && !noSpeechPrompted.current) { noSpeechPrompted.current = true; void say(t.noSpeech, lang); }
      },
      onEnd: () => { holdSpeech(false); micDispatch({ type: 'END' }); },
    }, { easy });
  }, [mic, lang, handleSend, screen, state, say, t, easy]);

  const beginSession = (m: Mode) => {
    if (!muted) primeSpeech(); // unlocks speech on iPhone: must run inside the tap
    const r = start(homeLang, m, easy);
    setScreen('chat');
    setDemoStep(0);
    setDemoAuto(false);
    setSttFailures(0);
    micDispatch({ type: 'RESET' });
    void say(r.text, homeLang);
  };

  const demoNext = useCallback(() => {
    if (!state || state.mode !== 'demo' || demoStep >= DEMO_SCRIPT.length) return;
    const beat = DEMO_SCRIPT[demoStep];
    setDemoStep((n) => n + 1);
    handleSend(beat.utterance, 'demo', beat.label[state.language]);
  }, [state, demoStep, handleSend]);

  useEffect(() => {
    if (!demoAuto || speaking || demoStep >= DEMO_SCRIPT.length) return;
    const id = setTimeout(demoNext, 1600);
    return () => clearTimeout(id);
  }, [demoAuto, speaking, demoStep, demoNext]);

  // Back to the home screen. Keeps the session, so Home shows "Continue".
  const goHome = () => {
    stopSpeaking();
    setSpeaking(false);
    listenRef.current?.stop();
    setDemoAuto(false);
    micDispatch({ type: 'RESET' });
    setScreen('home');
  };
  // Starting a new session from Home replaces the current one, so confirm first.
  const confirmNew = (m: Mode) => {
    if (state) { if (!window.confirm(t.resetConfirm)) return; reset(); }
    beginSession(m);
  };

  const themeButton = (
    <button onClick={() => setDark(!dark)} className="grid h-11 w-11 place-items-center rounded-lg border border-sand-400 text-sm" aria-label={dark ? t.lightMode : t.darkMode} title={dark ? t.lightMode : t.darkMode}>{dark ? '☀️' : '🌙'}</button>
  );

  const homeButton = (
    <button onClick={goHome} className="flex h-11 min-w-0 items-center gap-1.5 rounded-lg border border-sand-400 px-2.5 text-xs font-semibold text-ink" aria-label={t.home} title={t.home}>
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h5v-6h4v6h5V9.5" /></svg>
      <span className="truncate">{t.home}</span>
    </button>
  );
  const easyButton = (
    <button onClick={() => setEasy(!easy)} aria-pressed={easy} className={`flex h-11 min-w-11 items-center justify-center rounded-lg border px-2.5 text-sm font-bold ${easy ? 'border-ink bg-lilac text-ink' : 'border-sand-400'}`} aria-label={t.easyMode} title={t.easyHint}>A+<span className="ml-1 hidden text-xs sm:inline">{t.easyMode}</span></button>
  );
  const muteButton = (
    <button onClick={() => { if (!muted) stopSpeaking(); setMuted(!muted); }} className="grid h-11 w-11 place-items-center rounded-lg border border-sand-400 text-sm" aria-label={muted ? t.unmute : t.mute}>{muted ? '🔇' : '🔊'}</button>
  );
  const openSchemes = () => {
    if (!muted) primeSpeech(); // must run inside the tap on iPhone
    setSttFailures(0);
    micDispatch({ type: 'RESET' });
    setScreen('schemes');
  };

  // Saathi floats on every screen (spec 017 AC-10); placed above the input row so it never covers the main mic.
  const saathi = (
    <Saathi lang={lang} scheme="ration" session={state} muted={muted} easy={easy} voiceSupported={voiceSupported} ask={saathiAsk}
      ragLive={liveAvailable}
      position={screen === 'home' || !state ? 'bottom-5 right-5' : 'saathi-compact top-[4.5rem] right-2 md:top-[9rem] md:right-4 xl:top-auto xl:bottom-8 xl:right-8'}
      onActivate={() => { tapRef.current += 1; listenRef.current?.stop(); stopSpeaking(); setSpeaking(false); setDemoAuto(false); micDispatch({ type: 'RESET' }); }} />
  );

  if (screen === 'schemes') {
    return (
      // Phone: full-height column. Desktop: one landscape glass panel centred on the page instead of a narrow strip.
      <div className="h-app md:grid md:place-items-center md:p-8">
      <div className="mx-auto flex h-full max-w-md flex-col md:h-auto md:max-h-full md:w-full md:max-w-4xl md:overflow-hidden md:rounded-3xl md:border md:border-sand-400 md:bg-paper/45 md:shadow-2xl md:backdrop-blur-xl">
        <header className="pt-safe border-b border-sand-400 bg-paper px-3 pb-1.5 pt-1.5 md:bg-transparent md:px-6 md:py-3">
          <div className="flex items-center gap-2">
            {homeButton}
            <div className="flex-1" />
            <button onClick={() => { stopSpeaking(); setHomeLang(lang === 'hi' ? 'en' : 'hi'); }} className="grid h-11 min-w-11 place-items-center rounded-lg border border-sand-400 px-2 text-xs font-semibold">{lang === 'hi' ? 'EN' : 'हिं'}</button>
            {easyButton}
            {muteButton}
            {themeButton}
          </div>
          <div className="mt-1.5"><ModeBadge mode={mode} lang={lang} /></div>
        </header>
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-safe">
          <SchemeCheck lang={lang} mic={mic} onMic={onMic} interim={interim} voiceSupported={voiceSupported} sttFailures={sttFailures}
            live={liveAvailable} say={(x, l) => void say(x, l)} voiceRef={schemeVoiceRef}
            onPrepareCard={() => { stopSpeaking(); confirmNew(liveAvailable ? 'live' : 'nokey'); }} />
        </main>
      </div>
      {saathi}
      </div>
    );
  }

  if (!state || screen === 'home') {
    return (
      <div className="mx-auto min-h-full max-w-6xl">
        <Home themeButton={themeButton} onSchemes={openSchemes} lang={homeLang} setLang={setHomeLang} config={config} voiceSupported={voiceSupported}
          onStart={() => confirmNew(liveAvailable ? 'live' : 'nokey')} onDemo={() => confirmNew('demo')}
          onContinue={state && messages.some((m) => m.role === 'user') ? () => { setDemoStep(messages.filter((m) => m.simulated).length); setScreen('chat'); } : undefined} />
        {saathi}
      </div>
    );
  }

  const tabs: Array<[Screen, string]> = [['chat', t.tabs.chat], ['family', t.tabs.family], ['docs', t.tabs.docs], ['review', t.tabs.review]];
  const lastBot = [...messages].reverse().find((m) => m.role === 'bot');

  return (
    // Desktop: same centred glass panel as the scheme check; chat keeps a fixed height so the thread can scroll.
    <div className="h-app md:grid md:place-items-center md:p-8 print:h-auto print:block print:p-0">
    <div className="mx-auto flex h-full max-w-md flex-col md:max-h-[880px] md:w-full md:max-w-4xl md:overflow-hidden md:rounded-3xl md:border md:border-sand-400 md:bg-paper/45 md:shadow-2xl md:backdrop-blur-xl print:max-h-none print:overflow-visible print:border-0 print:shadow-none">
      <header className="pt-safe border-b border-sand-400 bg-paper px-3 pb-1.5 pt-1.5 md:bg-transparent md:px-6 md:py-3 print:hidden">
        <div className="flex items-center gap-2">
        {homeButton}
        <div className="flex-1" />
        <button onClick={() => handleSend(lang === 'hi' ? 'english mein' : 'hindi mein', 'button')} className="grid h-11 min-w-11 place-items-center rounded-lg border border-sand-400 px-2 text-xs font-semibold">{lang === 'hi' ? 'EN' : 'हिं'}</button>
        {easyButton}
        {muteButton}
        {themeButton}
        </div>
        <div className="mt-1.5"><ModeBadge mode={mode} lang={lang} /></div>
      </header>

      {state.stage === 'complete' && screen !== 'draft' && (
        <button onClick={() => setScreen('draft')} className="border-b border-ink bg-lilac py-3 text-sm font-semibold text-ink print:hidden">{t.viewDraft} →</button>
      )}

      <main className={`flex min-h-0 flex-1 flex-col overflow-y-auto ${screen === 'draft' ? 'pb-safe' : ''}`}>
        {screen === 'chat' && (
          <Conversation lang={lang} messages={messages} last={last} mic={mic} interim={interim} onMic={onMic}
            voiceSupported={voiceSupported} sttFailures={sttFailures} noVoice={noVoice} voiceInfo={voiceInfo}
            onSend={(x, s, d) => handleSend(x, s, undefined, d)}
            onReplay={() => lastBot && void sayReply(lastBot.text, /[ऀ-ॿ]/.test(lastBot.text) ? 'hi' : 'en')} onStopSpeaking={() => { stopSpeaking(); setSpeaking(false); micDispatch({ type: 'SPOKEN' }); }} speaking={speaking} thinking={thinking}
            demo={state.mode === 'demo' ? { onNext: demoNext, auto: demoAuto, toggleAuto: () => setDemoAuto(!demoAuto), done: demoStep >= DEMO_SCRIPT.length, step: demoStep, total: DEMO_SCRIPT.length } : undefined} />
        )}
        {screen === 'family' && <Household state={state} onSend={(x) => handleSend(x, 'button')} />}
        {screen === 'docs' && <Documents state={state} onSend={(x) => handleSend(x, 'button')} />}
        {screen === 'review' && <Review state={state} onConfirm={() => handleSend('haan sahi hai', 'button')} onViewDraft={() => setScreen('draft')} />}
        {screen === 'draft' && <Complete state={state} onBack={() => setScreen('chat')} say={(x, l) => { void say(x, l); }} />}
      </main>

      {screen !== 'draft' && (
        <nav className="pb-safe grid grid-cols-4 border-t border-sand-400 bg-paper print:hidden">
          {tabs.map(([id, label]) => (
            <button key={id} onClick={() => setScreen(id)} className={`min-h-[48px] py-2.5 text-xs font-semibold ${screen === id ? 'text-ink' : 'text-ink-muted'}`}>
              <span className={`mx-auto mb-0.5 block h-1 w-6 rounded-full ${screen === id ? 'bg-ink' : 'bg-transparent'}`} />
              {label}{id === 'family' && state.members.length ? ` (${state.members.length})` : ''}
            </button>
          ))}
        </nav>
      )}
    </div>
    {saathi}
    </div>
  );
}
