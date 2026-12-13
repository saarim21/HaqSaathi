// Sarvam speech-to-text (spec 018): record one push-to-talk turn, stop on silence, send it to /api/stt.
// The audio lives only in memory for this turn; the key is sent only to our own server.
import type { STTHandlers, STTProvider } from './stt';
import { pickSTT } from './stt';
import { webSpeechSTT } from './webspeech';
import { silenceDelay, voiceDetector } from './endpointing';
import { getSarvamKey, onSarvamKeyChange } from '@frontend/features/config/byok';
import { UI } from '@frontend/features/i18n/ui';

const MAX_MS = 20_000; // Sarvam's sync limit is 30 s
const NO_SPEECH_MS = 6_000;
const UPLOAD_TIMEOUT_MS = 10_000; // longer than the server's 9 s, so the server always answers first
// Live preview (AC-23): the browser's recogniser shows what it hears while Sarvam records. Desktop only: on phones
// two listeners on one mic can starve the recording. shortcut: phones get no preview; a streaming STT would fix that.
const canPreview = () => typeof navigator !== 'undefined' && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && webSpeechSTT.supported();

// Session state: why Sarvam was turned off, and failures in a row (reset by a success or a new key).
let off: 'invalid_key' | 'no_credits' | null = null;
let failures = 0;
let serverKey = false;
onSarvamKeyChange(() => { off = null; failures = 0; });

/** App tells us whether the server has a usable SARVAM_API_KEY (from /api/config). */
export function setServerSarvam(status: 'set' | 'not_set' | 'invalid_key' | undefined) { serverKey = status === 'set'; }
export const sarvamOff = () => off;

const canRecord = () => typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
const mimeType = () => ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((m) => MediaRecorder.isTypeSupported?.(m)) ?? '';

export const sarvamUsable = () => pickSTT({ userKey: !!getSarvamKey(), serverKey, off: !!off, failures, canRecord: canRecord() }) === 'sarvam';
/** The engine for the next mic tap: Sarvam when usable, else the browser's Web Speech. */
export const activeSTT = (): STTProvider => (sarvamUsable() ? sarvamSTT : webSpeechSTT);

export const sarvamSTT: STTProvider = {
  id: 'sarvam',
  supported: canRecord,
  listen(lang, h: STTHandlers, opts) {
    const t = UI[lang];
    let stopped = false;
    let stream: MediaStream | null = null;
    let rec: MediaRecorder | null = null;
    let ctx: AudioContext | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    const chunks: Blob[] = [];
    let heard = false;
    let preview = '';
    let previewStop: (() => void) | null = null;

    const release = () => {
      clearInterval(timer);
      previewStop?.(); previewStop = null;
      stream?.getTracks().forEach((tr) => tr.stop());
      void ctx?.close().catch(() => {});
    };
    // Before recording starts, the async setup below sees `stopped` and ends the turn itself.
    const stop = () => { if (stopped) return; stopped = true; if (rec && rec.state !== 'inactive') rec.stop(); };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      } catch (e) {
        h.onError((e as Error)?.name === 'NotAllowedError' || (e as Error)?.name === 'SecurityError' ? 'permission_denied' : 'other');
        h.onEnd();
        return;
      }
      if (stopped) { release(); h.onEnd(); return; }
      const type = mimeType();
      rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => { release(); void finish(new Blob(chunks, { type: rec?.mimeType || type || 'audio/webm' })); };

      // Silence detection: RMS level over a short window. The noise floor is learned in the first ~300 ms.
      ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Float32Array(an.fftSize);
      // Silence detection (AC-22): adapts to steady background noise; waits longer after "aur…" in the preview.
      const vad = voiceDetector({ noSpeechMs: NO_SPEECH_MS, maxMs: MAX_MS });
      timer = setInterval(() => {
        an.getFloatTimeDomainData(buf);
        const rms = Math.sqrt(buf.reduce((s, x) => s + x * x, 0) / buf.length);
        if (vad.push(rms, Date.now(), silenceDelay(preview, opts?.easy))) stop();
        heard = vad.heard || !!preview;
      }, 100);

      rec.start();
      h.onStart();
      h.onInterim(t.sarvamListening);
      if (canPreview()) {
        // Shown only; Sarvam's transcript replaces it. When the browser hears the person stop, stop recording too.
        previewStop = webSpeechSTT.listen(lang, {
          onStart: () => {},
          onInterim: (x) => { if (!stopped && x.trim()) { preview = x; h.onInterim(x); } },
          onFinal: (x) => { if (!stopped && x.trim()) { preview = x; h.onInterim(x); } },
          onError: () => {},
          onEnd: () => { previewStop = null; if (preview) stop(); },
        }, opts).stop;
      }
    })();

    const finish = async (audio: Blob) => {
      if (!heard || !audio.size) { h.onError('no_speech'); h.onEnd(); return; }
      h.onInterim(preview ? `${preview} · ${t.sarvamWorking}` : t.sarvamWorking);
      const key = getSarvamKey();
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), UPLOAD_TIMEOUT_MS);
      try {
        const r = await fetch('/api/stt', {
          method: 'POST', body: audio, signal: ctl.signal,
          headers: { 'content-type': audio.type || 'audio/webm', 'x-lang': lang, ...(key ? { 'x-sarvam-key': key } : {}) },
        });
        const j = (await r.json().catch(() => ({}))) as { status?: string; transcript?: string; alternatives?: string[]; detected?: string | null; translated?: string | null };
        if (j.status === 'ok' && j.transcript) { failures = 0; h.onFinal(j.transcript, j.alternatives?.length ? j.alternatives : [j.transcript], { translated: j.translated, detected: j.detected }); }
        else if (j.status === 'ok') { failures = 0; h.onError('no_speech'); }
        else if (j.status === 'invalid_key' || j.status === 'no_credits') { off = j.status; h.onError('provider'); }
        else if (j.status === 'not_set') { serverKey = false; h.onError('provider'); }
        else { failures += 1; h.onError('network'); }
      } catch {
        failures += 1;
        h.onError('network');
      } finally {
        clearTimeout(to);
        h.onEnd();
      }
    };

    return { stop };
  },
};

// Display names for languages Sarvam may detect (spec 018 AC-17). Hindi/English are read natively: no note.
const LANG_NAMES: Record<string, { en: string; hi: string }> = {
  ta: { en: 'Tamil', hi: 'तमिल' }, te: { en: 'Telugu', hi: 'तेलुगु' }, kn: { en: 'Kannada', hi: 'कन्नड़' }, ml: { en: 'Malayalam', hi: 'मलयालम' },
  bn: { en: 'Bengali', hi: 'बांग्ला' }, mr: { en: 'Marathi', hi: 'मराठी' }, gu: { en: 'Gujarati', hi: 'गुजराती' }, pa: { en: 'Punjabi', hi: 'पंजाबी' },
  od: { en: 'Odia', hi: 'ओड़िया' }, ur: { en: 'Urdu', hi: 'उर्दू' }, as: { en: 'Assamese', hi: 'असमिया' },
};
/** "Translated from Tamil (Sarvam)" when the text used is Sarvam's English translation of another language, else null. */
export function translationNote(used: string, info: { translated?: string | null; detected?: string | null } | undefined, lang: 'hi' | 'en'): string | null {
  if (!info?.translated || used !== info.translated) return null;
  const code = (info.detected ?? '').split('-')[0].toLowerCase();
  if (!code || code === 'hi' || code === 'en') return null;
  const name = LANG_NAMES[code]?.[lang] ?? (lang === 'hi' ? 'दूसरी भाषा' : 'another language');
  return UI[lang].translatedFrom(name);
}
