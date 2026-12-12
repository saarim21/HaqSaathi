# 009 · Guided demo

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
A scripted conversation that runs through the real engine, with no mic or network.

## User stories
- A judge can watch a full journey without speaking, key or internet.

## Acceptance criteria
- AC-1 Demo utterances go through the same `dispatch()` as live input.
- AC-2 Every demo utterance is labelled "Simulated input".
- AC-3 The mode badge reads "Guided demo (simulated)".
- AC-4 An eval scenario fails if the demo script drifts from the lexicon.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- frontend/src/features/demo/script.ts, frontend/src/App.tsx

## Tests
- Eval S30
