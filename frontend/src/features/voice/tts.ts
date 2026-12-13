// speechSynthesis wrapper. Picks the most natural voice the device has for hi-IN / en-IN,
// checks silently that it can really speak Devanagari, and falls back step by step:
//   natural voice reading Devanagari → next voice → a Hindi voice reading Roman Hindi → nothing.
// Never speaks Hindi with a non-Hindi voice (it would read only punctuation).
import { speechText, splitForSpeech } from './speechText';
import { hasDevanagari, romanize } from './romanize';

export type SpeakResult = 'spoken' | 'no_voice' | 'unsupported' | 'cancelled';
export type VoiceInfo = { name: string; romanized: boolean } | null;

// iPhone/iPad (every browser there is WebKit): utterance.volume is ignored, so a "silent" probe
// would be heard, and speech only starts if the first speak() happens inside a tap.
const isIOS = () => typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
let primed = false;

/** Call synchronously from a tap handler. On iPhone this unlocks speech for later async replies. */
export function primeSpeech() {
  const s = synth();
  if (!s || primed || !isIOS()) return;
  primed = true;
  s.speak(new SpeechSynthesisUtterance(' '));
}

const synth = (): SpeechSynthesis | null => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

let voices: SpeechSynthesisVoice[] = [];
let ready: Promise<void> | null = null;
let generation = 0; // bumps on every cancel, so an old queue stops

/** Chrome fills getVoices() asynchronously; wait for it (max 2 s). */
function voicesReady(): Promise<void> {
  const s = synth();
  if (!s) return Promise.resolve();
  voices = s.getVoices();
  if (voices.length) return Promise.resolve();
  if (!ready) {
    ready = new Promise<void>((resolve) => {
      const done = () => { voices = s.getVoices(); if (voices.length) { s.removeEventListener?.('voiceschanged', done); resolve(); } };
      s.addEventListener?.('voiceschanged', done);
      const poll = setInterval(() => { done(); if (voices.length) clearInterval(poll); }, 100);
      setTimeout(() => { clearInterval(poll); voices = s.getVoices(); resolve(); }, 2000);
    });
  }
  return ready;
}
if (synth()) void voicesReady();

const norm = (l: string) => l.toLowerCase().replace('_', '-');

/** Candidate voices, best first. Hindi: Hindi voices only, natural (Google, Premium, Enhanced) first.
 *  English: Google voices first (en-IN, then en-GB, then others), then on-device en-IN. */
export function rankVoices(all: SpeechSynthesisVoice[], lang: 'hi' | 'en'): SpeechSynthesisVoice[] {
  const langRank = (v: SpeechSynthesisVoice) => {
    const l = norm(v.lang);
    if (lang === 'hi') return l.startsWith('hi') ? 0 : -1;
    return l === 'en-in' ? 0 : l === 'en-gb' ? 1 : l.startsWith('en') ? 2 : -1;
  };
  const quality = (v: SpeechSynthesisVoice) =>
    (/google/i.test(v.name) ? 30 : 0) + (/premium/i.test(v.name) ? 25 : 0) + (/enhanced|natural|neural/i.test(v.name) ? 20 : 0) + (v.localService ? 1 : 0);
  // English: a natural Google voice beats an on-device Indian-English one (user preference).
  const googleFirst = (v: SpeechSynthesisVoice) => (lang === 'en' && /google/i.test(v.name) ? 0 : 1);
  return all
    .filter((v) => langRank(v) >= 0)
    .sort((a, b) => googleFirst(a) - googleFirst(b) || langRank(a) - langRank(b) || quality(b) - quality(a));
}

// Some browser + OS pairs (Chrome on macOS with Lekha) drop Devanagari before it reaches the
// voice. No up-front probe (it delayed the first reply by ~2 s): the first long Devanagari
// sentence is timed instead. If it "finishes" in < 0.4 s it was not spoken; that voice is
// remembered as dropping and the next one is tried. Off on iPhone (the bug is desktop Chrome).
const dropsDevanagari = new Set<string>();
const DROP_MIN_CHARS = 15; // shorter chunks can legitimately take < 0.4 s
const DROP_MS = 400;

/** The voice used for the most recent reply (shown in the UI so problems are visible). */
export let lastVoice: VoiceInfo = null;

export function ttsSupported() { return synth() !== null; }

export async function hasVoiceFor(lang: 'hi' | 'en') {
  await voicesReady();
  return rankVoices(voices, lang).length > 0;
}

/** Easy mode (spec 016 AC-5): slower speech with a pause between sentences. */
let easySpeech = false;
export function setEasySpeech(on: boolean) { easySpeech = on; }

function speakChunks(s: SpeechSynthesis, voice: SpeechSynthesisVoice, chunks: string[], lang: 'hi' | 'en', myGen: number, checkDrop = false): Promise<'ok' | 'error' | 'cancelled' | 'dropped'> {
  return (async () => {
    for (const chunk of chunks) {
      if (myGen !== generation) return 'cancelled';
      const timed = checkDrop && !isIOS() && hasDevanagari(chunk) && chunk.length >= DROP_MIN_CHARS;
      const t0 = Date.now();
      const r = await new Promise<'ok' | 'error'>((resolve) => {
        const u = new SpeechSynthesisUtterance(chunk);
        u.voice = voice;
        u.lang = voice.lang;
        u.rate = easySpeech ? 0.8 : lang === 'hi' ? 0.95 : 1;
        u.onend = () => resolve('ok');
        u.onerror = (e) => resolve(e.error === 'interrupted' || e.error === 'canceled' ? 'ok' : 'error');
        s.speak(u);
      });
      if (r === 'error') return 'error';
      if (timed) {
        if (myGen === generation && Date.now() - t0 < DROP_MS) return 'dropped';
        checkDrop = false; // one real sentence spoken: this voice reads Devanagari
      }
      if (easySpeech) await new Promise((res) => setTimeout(res, 300)); // a breath between sentences
    }
    return myGen === generation ? 'ok' : 'cancelled';
  })();
}

/** Speak text sentence by sentence; resolves when finished, cancelled, or impossible. */
export async function speak(text: string, lang: 'hi' | 'en'): Promise<SpeakResult> {
  const s = synth();
  if (!s) return 'unsupported';
  if (held) return 'cancelled';
  s.cancel();
  const myGen = ++generation;
  await voicesReady();
  if (myGen !== generation) return 'cancelled';
  const candidates = rankVoices(voices, lang);
  if (!candidates.length) return 'no_voice';

  const clean = speechText(text, lang);
  const needsDevanagari = hasDevanagari(clean);
  let romanFallback: SpeechSynthesisVoice | null = null;

  for (const voice of candidates) {
    if (needsDevanagari && dropsDevanagari.has(voice.name)) { romanFallback ??= voice; continue; }
    lastVoice = { name: voice.name, romanized: false };
    const r = await speakChunks(s, voice, splitForSpeech(clean), lang, myGen, needsDevanagari);
    if (r === 'cancelled') return 'cancelled';
    if (r === 'dropped') { dropsDevanagari.add(voice.name); romanFallback ??= voice; continue; }
    if (r === 'ok') return 'spoken';
    // voice failed mid-way (e.g. online voice lost network): try the next one
  }
  if (romanFallback) {
    lastVoice = { name: romanFallback.name, romanized: true };
    const r = await speakChunks(s, romanFallback, splitForSpeech(romanize(clean)), lang, myGen);
    return r === 'cancelled' ? 'cancelled' : r === 'ok' ? 'spoken' : 'no_voice';
  }
  return 'no_voice';
}

export function stopSpeaking() {
  generation += 1;
  synth()?.cancel();
  if (clip) { clip.pause(); endClip?.(); }
}

// Sarvam's voice for replies in another language (spec 018 AC-19): an mp3 clip, stopped like speech.
let clip: HTMLAudioElement | null = null;
let endClip: (() => void) | null = null;
export function playClip(b64: string): Promise<SpeakResult> {
  if (held) return Promise.resolve('cancelled');
  stopSpeaking();
  const a = new Audio(`data:audio/mpeg;base64,${b64}`);
  clip = a;
  return new Promise((res) => {
    let settled = false;
    const done = (r: SpeakResult) => { if (settled) return; settled = true; if (clip === a) { clip = null; endClip = null; } res(r); };
    endClip = () => done('cancelled');
    a.onended = () => done('spoken');
    a.onerror = () => done('no_voice');
    a.play().catch(() => done('no_voice'));
  });
}

// While the mic is open nothing may start speaking, or the recogniser hears us (barge-in, spec 015 AC-16).
let held = false;
export function holdSpeech(on: boolean) { held = on; if (on) stopSpeaking(); }

/** Stop speaking and resolve once the speaker is actually quiet, so the mic doesn't record our own voice. */
export async function stopSpeakingAndWait(maxMs = 600) {
  const s = synth();
  const wasClip = !!clip;
  const wasSpeaking = !!s && (s.speaking || s.pending);
  stopSpeaking();
  if (wasClip && !wasSpeaking) { await new Promise((r) => setTimeout(r, 150)); return; }
  if (!s || !wasSpeaking) return;
  const t0 = Date.now();
  while (s.speaking && Date.now() - t0 < maxMs) await new Promise((r) => setTimeout(r, 50));
  await new Promise((r) => setTimeout(r, 250)); // the audio output keeps playing briefly after cancel()
}
