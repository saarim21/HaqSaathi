# 011 · Runtime config and mode badge

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
The app reports which services have keys and always shows its mode.

## User stories
- A user can tell whether they are in Live AI, No-key or Guided demo mode.

## Acceptance criteria
- AC-1 Empty or `your_…`/`changeme` values count as "Key not set".
- AC-2 `GET /api/config` returns status only, never key values.
- AC-3 If `/api/config` fails the app falls back to No-key mode.
- AC-4 The mode badge is always visible: Live AI / No-key mode / Guided demo.
- AC-5 Key-dependent features show "Key not set" instead of throwing.
- AC-6 README env table, `.env.example` and docker-compose `environment:` are kept in sync.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- backend/src/config.ts, backend/src/features/config/route.ts
- frontend/src/features/config/useConfig.ts, frontend/src/components/ui.tsx (ModeBadge)

## Tests
- tests/backend/config.test.ts
- tests/shared/engine/llm.test.ts (key handling)
