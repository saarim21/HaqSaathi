# 015 · Robustness for live, off-script use

**Status:** in progress · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

> Note (spec 017): factual side questions (time, where, entitlement, documents, helpline, PHH, annexure, Antyodaya, head) are now handed to Saathi instead of answered in the chat. Off-topic, abuse, privacy, recall, repeat, help and undo stay in the chat.

## Goal
Mentors will use the app themselves, off-script, with real speech. Every messy-speech case below has a deterministic rule, a test or eval scenario that proves it, and a visible fallback. The LLM stays optional and only proposes.

## Acceptance criteria
### Utterance cleanup (shared, both flows)
- AC-1 Fillers (umm, uh, hmm, matlab, like, you know, basically, toh, arre, dekhiye, suniye …) are removed before matching. "accha / hmm / haan ji" count as yes only when they are the whole reply.
- AC-2 Self-corrections keep only what follows the last marker: "no wait", "sorry", "I mean", "nahi nahi", "galti se", "actually", "rather", "X no Y", "X nahi Y". "35, sorry 45" → 45; "female no male" → male.
- AC-3 Number words: Hindi 1–100 in both scripts and English compounds ("thirty two") become digits.
- AC-4 Rule-path input is capped at 500 characters.

### Ration-card conversation
- AC-5 he/she/wo/vo/uski/unka refer to the last-mentioned member, preferring a matching gender; "my wife… she is 32" sets her age.
- AC-6 Off-topic questions and abuse get one calm templated line, then the current question again.
- AC-7 "undo" reverses the last applied change.
- AC-8 A fact given for a different question than the one asked is still taken in.

### Scheme check voice
- AC-9 The option said last wins; a negated option is removed ("not married" → unmarried).
- AC-10 Two options said with no correction → "Did you mean X or Y?", nothing is recorded.
- AC-11 Voice commands: back, repeat, skip, start over (Hindi and English).
- AC-12 One sentence can answer several questions ("I'm a 45 year old widow from Bihar"), using strong signals only; the app reads back what it took.
- AC-13a A refusal ("I prefer not to answer", "नहीं बताना", "mat poocho") is checked before any field extraction and skips the current field like "pata nahi"; it is never parsed as data (no name "Answer"). Same in the scheme check.
- AC-13 Answers survive a page refresh (sessionStorage, validated on load).

### Speech capture
- AC-14 Listening waits through pauses: stops 1.8 s after the last word, 3 s if the last word is a filler or connector; 20 s cap.
- AC-15 Up to 3 recognition alternatives are tried; the first that matches wins.
- AC-16 Any answer (tap, type, mic) stops the question being read.
- AC-17 Hearing nothing gives one spoken re-prompt, then the tap/type banner. The mic never stays stuck in "processing" (10 s watchdog).
- AC-18 Offline shows "Voice needs internet; you can still tap or type".

### Live AI and safety net
- AC-19 Server LLM timeout (6 s, no retry) is shorter than the browser's (8 s). The extract tool is forced.
- AC-20 A rejected key is cached for 5 minutes; the badge shows the key was rejected and the app runs on rules.
- AC-21 `/api/*` is rate-limited per IP; a 429 falls back to rules.
- AC-22 A React error boundary shows "Something went wrong — Start again"; a corrupt saved session is discarded.

### Proof
- AC-23 Utterance table test, scheme-check voice eval, eval scenarios S45+, and a seeded stress test (nothing throws, state always valid, ids never reused, no forbidden wording). Results reported exactly as run.
