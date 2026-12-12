# 003 · Household members

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
Collect who is in the household, with stable ids and per-member status.

## User stories
- The household lists members by relation, with optional name and age.
- A member can be corrected or removed by id.

## Acceptance criteria
- AC-1 Members carry stable ids (m1, m2…); a removed id is never reused.
- AC-2 Age is 0–120; unknown district is rejected by the reducer.
- AC-3 "Name on another card" creates an unresolved dependency on that member.
- AC-4 A skipped name ("pata nahi") continues the flow; the field stays missing.
- AC-5 The head of household is the eldest woman aged 18+ (`headOfHousehold`); the rule is unverified in the KB until the NFSA text is confirmed.
- AC-6 The Household screen shows members with status chips and KB-sourced facts only.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- shared/engine/{state,reducer,rules}.ts
- `frontend/src/features/household/Household.tsx`

## Tests
- tests/shared/engine/engine.test.ts (reducer, P0 draft head-of-household)
- Eval S15, S16, S24, S29, S37–S40
