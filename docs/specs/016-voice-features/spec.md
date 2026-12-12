# Spec 016: voice-first features

Status: done (2026-12-12). Real-mic and Android share checks are manual. · Builds on spec 015 (robustness).

## A. Code-switching inside a sentence
- AC-1 Mixed Hindi/English utterances (Roman Hinglish + English, Devanagari + Roman English words, English + Hindi words) extract the same actions as single-language ones. Proven by `tests/shared/engine/codeswitch.test.ts` and eval scenarios.
- AC-2 Fixes are lexicon entries, not planner branches.
- AC-3 A mixed sentence never changes the reply language; only an explicit request ("English mein bolo") does.

## B. Easy mode (आसान मोड)
- AC-4 One toggle on Home and in the top bar; persisted locally; `data-easy` on `<html>`.
- AC-5 Speech rate 0.8 with a short pause between sentences; listening waits 3 s of silence (4.5 s after a connector); 20 s cap unchanged.
- AC-6 Yes/no and count questions end with a short spoken hint ("हाँ या नहीं बोलिए", "सिर्फ़ संख्या बोलिए"). Template text only, no facts.
- AC-7 Bigger text and buttons, one option per row, larger mic. CSS only.

## C. What happens next
- AC-8 "aage kya karna hai / what next" answers from the KB: portal and offline route, documents still missing for this household, processing time, helpline. Fact ids returned so verification labels show. Then the current question again.
- AC-9 The Complete screen shows and reads the same text once, with replay.
- AC-10 "Remind me" downloads an .ics (3 days ahead) with missing documents, portal URL and helpline. No names, ages or any personal data.

## D. Shareable summary
- AC-11 `draftToShortText` (~10 lines): disclaimer, location, members, category, documents ready/missing, next step, helpline. Never contains Aadhaar/OTP/mobile numbers.
- AC-12 Share uses the system share sheet, else `wa.me/?text=` with no phone number. "Hear summary" reads it aloud. A note says it contains no Aadhaar or OTP.
- AC-13 Scheme-check results can be shared as "Likely / Possibly" text with "not a guarantee"; never "eligible".
