# HaqSaathi

Voice-first assistant that helps Bihar households prepare (not submit) a new ration card application. Solo one-day hackathon build. Judges run `docker compose up` with no keys and no `.env`, then open http://localhost:3000.

## How to work (read first)
1. Read this file and `docs/architecture.md` fully before writing any code.
2. Build block by block, top to bottom, following the "One-day build order" table in `docs/architecture.md`.
3. Block 0 first: `docker compose up` must serve a placeholder HaqSaathi screen on localhost:3000 from a fresh clone with no `.env`. Show the user it works before moving on.
4. After each block, run the tests, then tell the user in a few lines what works, what doesn't, and what's next. Then continue.
5. Stop at the cut line and ask the user before starting blocks 6–9.
6. Commit after each working block with a clear message. Never commit real API keys.

## Submission gates (organisers' rules — failing any one blocks the entry)
1. `docker-compose.yml` at the repo root, following Docker's official Compose getting-started guide (no fixed template; see ADR-011).
2. Public GitHub repo (the user sets visibility; never claim it's public without checking).
3. `docker compose up` on a fresh clone starts the app with NO extra steps (no npm install, no copying .env).
4. `ports: - 3000:3000`; that port shows the HaqSaathi home screen, never a default server page.
5. Starts and shows the main screen with zero API keys; key features show "Key not set".
6. `.env.example` with placeholders for every env var; app starts with no `.env` file.
7. README lists every environment variable / API key (table in docs/architecture.md, ADR-010), and only the ones the code reads.

Before each push to main, verify gates 3–6 from a fresh clone in a new folder with no `.env`.

Build in the order given in `docs/architecture.md` → "One-day build order". Everything above the cut line is the submission. Don't start blocks below it until the blocks above work end to end in Docker.

<!-- planfirst:start -->
## Architecture Reference
Full spec: `./docs/architecture.md`. Read it before adding any infrastructure.

### Stack (moment: validate)
- Frontend: React 18 + TypeScript + Vite + Tailwind (mobile-first SPA)
- Engine: pure TS module `shared/engine/` running in the browser (state, extraction, rules, planner, templates, entitlement, draft)
- Knowledge base: versioned TS data in `shared/kb/` with Zod schema and per-item verification status
- Server: `backend/` Node 22 + Fastify, serves `dist/` and `/api/*` on 0.0.0.0:3000 (single container)
- LLM (optional): Anthropic SDK, single forced tool `propose_updates`, model from `LLM_MODEL` (default claude-haiku-5-5)
- Speech: Web Speech API default; optional Sarvam REST STT/TTS; optional Wispr Flow REST STT (WAV base64)
- Validation: Zod · Tests: Vitest (+ 30-scenario eval writing `docs/eval-report.md`)
- Deploy: multi-stage Dockerfile + docker-compose.yml, port 3000:3000, no env_file

### Layout
`shared/` (engine, kb; pure TS) · `frontend/src/{components,features}` · `backend/src/{middleware,features}` · `tests/` · `docs/specs/NNN-feature/spec.md`. Aliases: `@shared/*`, `@frontend/*`.

### Agent Rules
- SPEC FIRST: write or update `docs/specs/NNN-feature/spec.md` (acceptance criteria) before changing a feature, then code, then tests. Put new frontend code under `frontend/src/features/<feature>/`, new routes under `backend/src/features/<feature>/`.
- DO NOT add infrastructure that isn't solving a problem you have today.
- DO NOT add a database, Redis, queue, vector DB, LangChain, or a second container.
- KEEP `shared/engine/` pure: no React, DOM, fetch, window or Date.now() inside it (inject time and ids).
- ALL state changes go through the reducer as typed actions validated with Zod. LLM output is a proposal, never applied unvalidated.
- NEVER let the LLM produce user-facing government facts (documents, eligibility, fees, timelines, URLs). They come only from `shared/kb/` with status and sourceUrl.
  - Exception (spec 019, user decision 2026-12-13): Saathi RAG answers may be written by Claude ONLY from retrieved, cited `shared/kb/` chunks; every URL and long number must appear in a cited chunk (checked on the server); the answer is labelled "AI answer" and shows its sources.
- NEVER add a KB item without `status` and `lastVerified`. Unverified items render with a "Needs official confirmation" label.
- NEVER collect or store Aadhaar numbers, OTPs, bank details, document images, or raw audio. Track document readiness only.
- NEVER log transcripts or member details on the server.
- NEVER display a submission success, reference number, or approval. The final screen states it is an unofficial preparation draft and nothing was submitted.
- ALWAYS keep the app bootable with zero env vars. Providers return `{status:'not_set'}` instead of throwing. Treat empty or placeholder keys as unset.
- ALWAYS show the current mode badge (Live AI / No-key mode / Guided demo). Label every demo utterance "Simulated input".
- ALWAYS normalise both Devanagari and Roman Hinglish input (Web Speech hi-IN returns Devanagari). Treat "do" as the number two only when followed by a noun or relation, or when answering a count question.
- ALWAYS run `npm test` after engine changes and `docker compose up --build` after Docker or server changes.
- PREFER adding a lexicon entry and an eval scenario over special-case branches in the planner.
- KEEP member ids stable (m1, m2, …); never reuse an id after removal; corrections target ids, not array indexes.
- KEEP README env var table, `.env.example`, and docker-compose.yml `environment:` in sync. Adding or removing a variable means updating all three in the same commit.
- NEVER commit real API keys. `.gitignore` and `.dockerignore` must list `.env` and `.env.*` but keep `!.env.example`. `.env.example` uses placeholders like `ANTHROPIC_API_KEY=your_anthropic_api_key_here`, and the server treats any value starting with `your_` (or empty) as "Key not set". Run a secret scan before every push.
- NEVER add an `env_file:` key to docker-compose.yml or any startup step outside `docker compose up`.
- REPORT eval results exactly as run. Live-provider scenarios without keys are "not run", not "passed".
<!-- planfirst:end -->
