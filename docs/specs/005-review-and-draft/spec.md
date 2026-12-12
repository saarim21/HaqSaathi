# 005 · Review and unofficial draft

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
Show a review, then an unofficial preparation draft and a portal companion. Nothing is submitted.

## User stories
- Before finishing, the household can review every answer and correct it.
- At the end they get a draft plus a step-by-step companion for the official portal.

## Acceptance criteria
- AC-1 The final screen states the draft is unofficial and that nothing was submitted.
- AC-2 No success, reference number or approval is ever displayed; the draft disclaimer reads "Unofficial preparation draft — nothing has been submitted."
- AC-3 The draft marks the head of household and lists unverified items in a separate section.
- AC-4 The portal companion has six steps, shows household answers, and contains no secrets.
- AC-5 Corrections ("district galat hai", "varg galat hai") reopen only that field; other answers are kept.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- `shared/engine/draft.ts`
- frontend/src/features/review/Review.tsx, features/complete/Complete.tsx, components/PortalCompanion.tsx

## Tests
- tests/shared/engine/engine.test.ts (P0 draft, portal companion, field correction)
- Eval S05
