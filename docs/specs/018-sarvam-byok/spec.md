# 018 Sarvam speech-to-text with bring-your-own-key

Status: in progress (2026-12-13)

Better Hindi/Hinglish recognition when a Sarvam key is available; the browser's Web Speech stays the fallback.
Speech-to-text only: replies keep using the phone's own voice.

## Key
- AC-1 Key order: the user's own key (pasted in the app) → server `SARVAM_API_KEY` → browser Web Speech. Empty or placeholder keys (`your_…`) count as not set.
- AC-2 The user's key is saved in this browser (`localStorage`) until they tap Remove. It is sent only to this app's `/api/stt`, which forwards it to Sarvam. The server never stores or logs it.
- AC-3 No new env vars. With no key anywhere the app is exactly as before (zero-key boot unchanged).

## Listening
- AC-4 With Sarvam, a mic tap records audio and stops on silence (1.8 s, 3 s in Easy mode), on a second tap, or at 20 s (Sarvam's limit is 30 s). No speech within 6 s → "didn't hear anything".
- AC-5 The transcript goes through the same flows as Web Speech: chat `dispatch()`, scheme-check matcher, Saathi.
- AC-6 Audio passes through server memory only. It is never stored or logged; neither is the transcript.

## Fallback
- AC-7 Sarvam rejects the key (403) or credits are used up (402): Sarvam is off for this page session, the Services card says so, and the next tap uses Web Speech.
- AC-8 Network error, 5xx, 429 or a 9 s timeout: the usual mic error shows. After 2 Sarvam failures in a row, Web Speech is used for the rest of the session.
- AC-9 A server key the API rejected is not retried for 5 minutes (same guard as the LLM). A user key is never cached on the server.

## UI
- AC-10 Home → Services → Sarvam row shows "Your key" / "Server key" / "Key not set" / "Key rejected", with Add key (password field), Save and Remove, and a note that the key is saved on this device and voice is sent to Sarvam to turn it into text, not stored.
- AC-11 While Sarvam is listening, the mic label says "Listening (Sarvam)".

## Server
- AC-12 `POST /api/stt` (audio body, ≤ 2 MB, rate-limited like the LLM routes) returns `{status:'ok', transcript}` | `not_set` | `invalid_key` | `no_credits` | `{status:'error', reason}`.

## Any Indian language (auto-detect + translate)
- AC-14 With Sarvam, each turn makes two parallel calls on the same audio: `mode=translate` with `language_code=unknown` (English text + detected language), and `mode=transcribe` in the chosen language (today's path, the fallback).
- AC-15 Order: detected Hindi/English/unknown → [chosen-language text, English translation]; any other language → [translation, chosen-language text]. The chat keeps whichever the rules understand best (`bestAlternative`); the scheme check takes the first that matches; Saathi takes the first.
- AC-16 If one call fails the other is used; both failing reports the more serious error (key rejected / no credits first).
- AC-17 When translated text is used for another language, the user's bubble says "Translated from <language> (Sarvam)".
- AC-18 Reply in the spoken language. The first time Sarvam detects a language other than Hindi/English (Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu), replies switch to it and stay there (sticky).
- AC-19 Each chat reply and each Saathi answer is translated by Sarvam (`POST /translate`, `mayura:v1`, from the engine's Hindi/English text) and spoken with Sarvam's voice (`POST /text-to-speech`, `bulbul:v3`, mp3). The bubble shows only the translation, labelled "Machine translated (Sarvam)".
- AC-20 Manual override: while replies are translated, a bar above the input says "Replying in Tamil" with a button to switch back to the chosen language; once switched back, auto-detection no longer switches it, and the bar offers "Reply in Tamil" to switch again.
- AC-21 If translation or the voice fails (no key, key rejected, no credits, timeout), the original Hindi/English reply is shown and spoken by the phone, as before. Buttons, chips, screens and the scheme check stay in the chosen language.
- AC-22 `POST /api/voice-reply` `{text ≤ 1000 chars, from: 'hi'|'en', to: <code>, speak: boolean}` → `{status:'ok', text, audio: base64 mp3 | null}` | `not_set` | `invalid_key` | `no_credits` | `{status:'error', reason}`; same key order and rate limit as `/api/stt`; the text is never logged.

## Tests
- AC-13 Backend: key order, placeholder header, status mapping, env-key cache, rate limit, body limit, nothing sensitive logged. Frontend: engine choice truth table, key store. Live Sarvam audio (eval L02) stays "not run" without a key.
- AC-22 Sarvam recording stops by itself when the person stops talking: silence detection learns the background level continuously (a low percentile of the last ~3 s), so steady fan/TV/traffic noise doesn't keep it listening. It waits ~1.8 s of silence (3 s in Easy mode, longer after "aur…/and…"); no speech in 6 s → "didn't hear"; hard cap 20 s. Tapping still stops it.
- AC-23 While Sarvam records, the browser's recogniser (desktop Chrome/Edge) shows a live preview of what it hears; Sarvam's transcript replaces it when ready ("<preview> · Writing it down (Sarvam)…" while uploading). When the preview hears the end of speech, recording stops too. Phones get no preview (two listeners on one mic can break the recording); they still auto-stop by silence.
