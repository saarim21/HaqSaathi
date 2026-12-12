# 007 · Knowledge base

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
All government facts live in versioned, sourced, status-tagged TypeScript data.

## User stories
- Every document, fact and criterion shown to a citizen is traceable to a source and a verification status.

## Acceptance criteria
- AC-1 Every KB item has `status` and `lastVerified`; items without them fail the build/tests.
- AC-2 Every `sourceUrl` resolves to an entry in `sources.ts` and is https.
- AC-3 Unverified items render with "Needs official confirmation".
- AC-4 The LLM never produces documents, eligibility, fees, timelines or URLs.
- AC-5 The district list has 38 unique entries.
- AC-6 The portal guide has one verified-or-flagged entry per step.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- shared/kb/{schema,sources,documents,index}.ts, shared/kb/bihar/*

## Tests
- tests/shared/engine/kb.test.ts
