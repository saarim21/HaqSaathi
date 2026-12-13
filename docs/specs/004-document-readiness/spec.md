# 004 · Document readiness

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
Track whether each required document is ready. Never collect the document itself.

## User stories
- The household says which documents they have; the app shows what is still missing.

## Acceptance criteria
- AC-1 Required documents come from the KB via rules (e.g. caste certificate only when category is not general).
- AC-2 Statuses are available / missing / unconfirmed / needs_official_verification; "pata nahi" is unconfirmed, not missing.
- AC-3 "sab hai, photo nahi hai" sets all documents except the photo.
- AC-4 Mentioning a utility bill as residence proof is not read as a service request.
- AC-6 Answering "no" to the current document question: the reply says that document is required for the application (RCMS manual), adds how to get it when the KB has that guidance (shown with its verification status), says it is on the to-do list, then asks the next question.
- AC-7 Answering "don't know": the reply explains what the document is, says it is required so please check at home, marks it unconfirmed (on the to-do list), then asks the next question.
- AC-8 No alternative document is ever suggested unless the KB has a sourced one. None are recorded (the RCMS manual was unreachable on 2026-12-13); "how to get it" guidance is unverified and labelled "Needs official confirmation".
- AC-9 "Nothing" / "kuch nahi" for several documents at once gives one line: they are all required and on the to-do list.
- AC-5 No Aadhaar numbers, OTPs, bank details or document images are collected or stored; readiness only.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- shared/engine/rules.ts, shared/kb/documents.ts
- `frontend/src/features/documents/Documents.tsx`

## Tests
- tests/shared/engine/kb.test.ts
- Eval S25–S27, S35
