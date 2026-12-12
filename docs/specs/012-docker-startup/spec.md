# 012 · Docker startup (submission gates)

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
`docker compose up` on a fresh clone shows the HaqSaathi home screen with zero setup.

## User stories
- A judge clones the repo, runs one command, and opens localhost:3000.

## Acceptance criteria
- AC-1 `docker-compose.yml` is at the repo root with `ports: - 3000:3000` and no `env_file`.
- AC-2 No extra steps: no npm install, no .env copy.
- AC-3 http://localhost:3000 shows the HaqSaathi home screen, never a default server page.
- AC-4 The app starts with zero API keys; key features show "Key not set".
- AC-5 `.env.example` lists every env var with placeholders; the app starts without `.env`.
- AC-6 README lists every env var the code reads, and only those.
- AC-7 `GET /api/health` returns `{"ok":true}`; unknown `/api/*` → 404 JSON; unknown page → index.html (SPA).
- AC-8 `.env` and `.env.*` are git- and docker-ignored; `!.env.example` is kept.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- Dockerfile, docker-compose.yml, .dockerignore, .env.example
- backend/src/middleware/static-spa.ts, backend/src/features/health/route.ts

## Tests
- Manual: docs/manual-test-plan.md; fresh-clone check before each push to main
