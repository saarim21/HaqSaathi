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
- AC-5 No Aadhaar numbers, OTPs, bank details or document images are collected or stored; readiness only.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- shared/engine/rules.ts, shared/kb/documents.ts
- `frontend/src/features/documents/Documents.tsx`

## Tests
- tests/shared/engine/kb.test.ts
- Eval S25–S27, S35
