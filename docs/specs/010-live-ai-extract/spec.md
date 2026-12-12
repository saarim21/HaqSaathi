# 010 · Live AI extraction (optional)

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
With a key, unclear turns go to Claude, which only proposes updates.

## User stories
- With an Anthropic key set, unusual phrasings still work; without one nothing breaks.

## Acceptance criteria
- AC-1 `POST /api/extract` returns `{status:"not_set"}` when the provider/key is unset or a placeholder.
- AC-2 The LLM is called only when the rules understood nothing.
- AC-3 Claude must call `propose_updates` once; output is a proposal, never applied unvalidated.
- AC-4 Every proposal is checked with Zod + KB: invented ids, bad shapes and forbidden actions are rejected.
- AC-5 Rule results win on critical fields.
- AC-6 The request is a compact context only: no session id, timestamps or history; body limit 32 KB.
- AC-7 Request bodies and utterances are never logged on the server.
- AC-8 The LLM never writes user-facing text; side questions are answered from the KB.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- backend/src/features/extract/{route,schema,provider}.ts, backend/src/middleware/logging.ts
- shared/engine/llm.ts, frontend/src/features/conversation/llmClient.ts

## Tests
- tests/shared/engine/llm.test.ts
- Eval L01 (live; "not run" without a key)
