# 006 · Entitlement estimate

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
Show an illustrative ration entitlement from current NFSA figures (ADR-009).

## User stories
- The household sees roughly how much ration the category could receive, clearly labelled illustrative.

## Acceptance criteria
- AC-1 AAY = 35 kg per household per month; PHH = 5 kg per person per month.
- AC-2 Always labelled: "Illustrative, if the household is approved in this category. HaqSaathi does not grant benefits."
- AC-3 No end date for free foodgrains is displayed (sources disagree).
- AC-4 The 2026 draft amendment is not used for the calculation.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- `shared/engine/entitlement.ts`

## Tests
- tests/shared/engine/engine.test.ts (entitlement)
