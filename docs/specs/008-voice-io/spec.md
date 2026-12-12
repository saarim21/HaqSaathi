# 008 · Voice input and output

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
Push-to-talk speech with a visible state machine and a typing fallback.

## User stories
- A user taps the mic, speaks Hindi, and hears the reply; if voice fails, typing and buttons still work.

## Acceptance criteria
- AC-1 Mic states: idle → requesting_permission → listening → processing → speaking → idle, plus error_permission_denied / error_network / error_no_speech / error_unsupported.
- AC-2 Tapping the mic cancels TTS first (barge-in).
- AC-3 After 2 consecutive STT failures, or on permission-denied / unsupported / network errors, the typing box and answer buttons are shown.
- AC-4 Hindi text is spoken by a hi-IN voice; Roman Hinglish is romanised/prepared before speech (speechText, romanize).
- AC-5 Raw audio and transcripts are never stored or logged on the server.
- AC-6 Web Speech is the default; Sarvam / Wispr adapters are not built yet (`adaptersBuilt: false`).

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- `frontend/src/features/voice/*`

## Tests
- tests/frontend/voice/romanize.test.ts, speech.test.ts
