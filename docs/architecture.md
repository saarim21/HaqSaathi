# HaqSaathi — Architecture

> Generated on 2026-11-28 | Moment: **validate**: a solo, one-day hackathon build that judges will run with `docker compose up`, no API keys and no `.env` file.

## Summary

HaqSaathi is a single Docker container. A Node server serves a React + Vite app on port 3000. The whole conversation engine (state, intent and field extraction, Bihar rules, validation, entitlement maths, draft generation) is a **pure TypeScript module that runs in the browser**, so no-key mode and the guided demo need neither the server nor the internet. The server is only a thin, optional proxy. It holds provider keys (Anthropic, Sarvam, Wispr Flow) and reports which ones are configured. The LLM **proposes** structured field updates. The deterministic engine validates them and decides everything else.

## Inputs and assumptions

| Dimension | Value | Basis |
|---|---|---|
| project_moment | validate | "hackathon-ready prototype"; submission due 2026-11-29 |
| product_type | web, mobile-first | brief §3, §11 |
| team_size | 1 | stated: solo, built with Claude Code |
| user_scale | < 1k | judges and demo users |
| monthly_budget | free | must run with no keys; Live mode is pay-per-use and optional |
| needs_realtime | false | one user, turn-based push-to-talk |
| access_pattern | balanced, ephemeral | form filling; nothing persisted server-side |
| has_offline | partial | "inconsistent connectivity": engine and demo work offline; browser speech needs network |
| latency_critical | true (soft) | a spoken turn should get a reply in under ~2 s |
| compliance | data minimisation | no Aadhaar, OTPs, documents or bank details; no raw audio stored |
| ai_complexity | agentic, kept narrow | LLM uses one extraction tool; rules stay in code |

**Assumptions made because they weren't answered:**
1. No provider keys are guaranteed. Every adapter is optional. Build order: Anthropic → Sarvam → Wispr Flow.
2. The code is a fresh repo (`haqsaathi/`), with no reuse from Bolo Khata.
3. This document is handed to Claude Code, which builds from it.

## Alignment Score

```
📊 Architecture alignment for the validate moment (solo, 1 day)

  ✅ Single container (Node serves the SPA and /api)   fits team_size=1 and docker compose up
  ✅ Engine as a pure TS module in the browser         fits no-key mode and partial offline
  ✅ No database (in-memory + sessionStorage)          fits ephemeral sessions and privacy
  ✅ One LLM provider, official SDK, one tool           fits validate + agentic-narrow
  ✅ Web Speech API as the default voice layer          fits budget=free; honest fallbacks
  ⚠️  Wispr Flow adapter                               optional; build only if time remains
  ❌ Postgres / Redis / queues / vector DB              nothing to store, cache or retrieve
  ❌ Separate frontend and backend containers           judges must only ever see :3000

  Alignment: 100% of "Use Now" items tie to a dimension; 0 premature components
```

## Architecture Diagram (ASCII)

```
┌──────────────────────────── Browser (Android Chrome, mobile-first) ────────────────────────────┐
│                                                                                                │
│  ┌─────────── UI (React) ───────────┐        ┌──────────── Engine (pure TS, no I/O) ─────────┐ │
│  │ Home · Conversation · Household  │ input  │ normalise → extract (rules) ─┐                │ │
│  │ Documents · Review · Draft       │──────▶ │                              ▼                │ │
│  │ Mic state machine + Replay/Stop  │        │   merge proposals → Zod validate → reducer    │ │
│  │ "Simulated input" demo player    │ ◀───── │   rules (eligibility, docs, missing fields)   │ │
│  └──────┬──────────────────▲────────┘ next   │   next-question planner → response template  │ │
│         │                  │        action    │   entitlement calc · draft generator          │ │
│         │ audio/text       │ text             └──────────────▲────────────────────────────────┘ │
│  ┌──────▼──────────────────┴────────┐                       │ reads                            │
│  │ Voice layer (provider interface) │        ┌───────────────┴───────────────┐                  │
│  │ STT: WebSpeech | Sarvam | Wispr  │        │ Knowledge base (versioned TS) │                  │
│  │ TTS: speechSynthesis | Sarvam    │        │ Bihar new-RC schema, docs,    │                  │
│  └──────┬───────────────────────────┘        │ districts, sources, status    │                  │
│         │ only when a key is configured      └───────────────────────────────┘                  │
└─────────┼───────────────────────────────────────────────────────────────────────────────────────┘
          │ HTTPS same origin (/api/*)
┌─────────▼──────────── Node server :3000 (one container) ──────────────┐
│  GET  /            → built SPA (never a default page)                  │
│  GET  /api/health  → ok                                                │
│  GET  /api/config  → { llm:'set'|'not_set', stt:..., tts:... }          │
│  POST /api/extract → Anthropic tool call → proposals (JSON)            │──▶ Anthropic API (optional)
│  POST /api/stt     → Sarvam REST | Wispr REST                          │──▶ Sarvam / Wispr (optional)
│  POST /api/tts     → Sarvam TTS                                        │
│  Keys from env only · no logging of transcripts · no persistence       │
└────────────────────────────────────────────────────────────────────────┘
```

## Architecture Diagram (Mermaid)

```mermaid
flowchart LR
  subgraph Browser
    UI[React UI<br/>6 screens] -->|utterance| ENG
    DEMO[Guided demo player<br/>labelled simulated input] -->|utterance| ENG
    MIC[Voice layer<br/>WebSpeech default] -->|transcript| UI
    ENG[Engine: pure TS<br/>extract → validate → reduce → plan] -->|next action + text| UI
    UI -->|text| TTS[speechSynthesis / Sarvam TTS]
    KB[(Knowledge base<br/>versioned TS + sources)] --> ENG
    STATE[(Session state<br/>memory + sessionStorage)] <--> ENG
  end
  subgraph Server[Node :3000 single container]
    STATIC[Static SPA]
    CFG[/api/config/]
    EXT[/api/extract/]
    STT[/api/stt/]
  end
  ENG -.optional.-> EXT --> ANT[Anthropic]
  MIC -.optional.-> STT --> SAR[Sarvam / Wispr Flow]
  UI --> CFG
```

## Core design: who owns what

| Concern | Owner | Never |
|---|---|---|
| Understanding messy Hinglish | Rule-based extractor, plus the LLM in Live mode | The LLM writing state directly |
| Session state | Engine reducer (one `SessionState` object, Zod-typed) | Relying on LLM chat history |
| Eligibility, documents, required fields | Knowledge base + deterministic rules | LLM-generated requirements, fees, timelines |
| What to ask next | Planner function over state + KB | Hardcoded linear script |
| Words the citizen hears | Bilingual templates, filled with KB facts | Free-form LLM claims about government rules |
| Entitlement maths | `calcEntitlement()` | Estimates in prose |

**Turn loop** (identical in all three modes):

```
utterance (voice | typed | button | demo script)
  → normalise (Devanagari ↔ Roman Hinglish, number words, district aliases)
  → extractRules(utterance, state)          // always runs, no network
  → [Live] POST /api/extract → proposals    // merged; rule results win on conflict for critical fields
  → validate proposals (Zod + KB: district exists, age 0–120, relation known)
  → reducer applies → corrections recompute dependent fields
  → evaluate rules → plan next action (confirm | ask | answer side-question then resume | review)
  → render template in current language → speak
```

### SessionState (language-independent)

```ts
SessionState {
  sessionId, language: 'hi'|'en', mode: 'live'|'nokey'|'demo',
  workflow: 'new_ration_card'|'add_member'|'unsupported'|null, intentConfidence,
  stage: 'welcome'|'intent'|'jurisdiction'|'household'|'circumstances'|'eligibility'|'documents'|'review'|'complete',
  location: { state, district, areaType:'rural'|'urban'|null, block?, panchayatOrWard?, confirmed: Record<field,bool> },
  members: Member[]   // stable id 'm1'..; never reuse ids after removal
  declared: { existingCardMembership?, incomeCertificate?, category?, ... }  // user-declared, flagged as such
  documents: Record<docId, 'available'|'missing'|'unconfirmed'|'needs_official_verification'>,
  pending: { questionId, askedAt, attempts } | null,
  resumeStack: questionId[],          // for side-questions/interruptions
  unresolved: Dependency[],           // e.g. "name may be on parents' card"
  corrections: CorrectionLog[], sttFailures: number, sources: SourceRef[]
}
Member { id, label ('Wife', 'Child 1'), name?, relationToApplicant, gender?, age?, onAnotherCard?: 'yes'|'no'|'unknown', fieldStatus: Record<field,'confirmed'|'declared'|'missing'> }
```

## Use Now

### React 18 + TypeScript + Vite + Tailwind
- **Role:** Mobile-first SPA with six screens.
- **Why now:** The brief mandates it. A static build means one container and fast loads on cheap Android phones.
- **When to replace:** Only if HaqSaathi ships as a native app (offline STT on device). Not before 10k MAU.

### Engine as a pure TypeScript module (`shared/engine/`)
- **Role:** State, normalisation, extraction, rules, planner, templates, entitlement maths, draft. It does no I/O and has no React imports.
- **Why now:** `has_offline=partial` plus the no-key mode the judges will run. Running in the browser means no-key mode and the guided demo work even when `/api` is unreachable. Being pure makes the 30 evaluation scenarios plain Vitest tests.
- **When to replace:** Move it server-side when there's a real government integration or a need for server-held audit trails.

### Knowledge base as versioned TS data + Zod schema (`shared/kb/`)
- **Role:** Service definitions (`bihar.new_ration_card`, `bihar.add_member`), document catalogue, 38 Bihar districts with aliases, source URLs, `lastVerified`, and a `verificationStatus` of `verified|unverified|sample` on every rule and field.
- **Why now:** Brief §12 asks for services kept separate from logic. A typed file is reviewable in a PR and needs no DB.
- **When to replace:** Use a CMS or DB-backed rules store when there are 5+ states or non-engineers edit rules weekly.

### Zod
- **Role:** Validates `SessionState`, the KB schema, LLM tool output and API payloads.
- **Why now:** The single guard that stops the LLM from inventing outputs (brief §7, "deterministic code for validation").
- **When to replace:** Never at this stage.

### Node 22 + Fastify (`backend/`)
- **Role:** Serves `dist/` on `0.0.0.0:3000` with an SPA fallback, `/api/health`, `/api/config`, and the optional provider proxies.
- **Why now:** Keys must stay server-side (brief §13). One process means a single port for the judges.
- **When to replace:** Split services only when there's a second client (WhatsApp/IVR) or more than one engineer working on the backend.

### Anthropic SDK (`@anthropic-ai/sdk`): optional Live mode
- **Role:** One endpoint, `/api/extract`. It sends the utterance, the current pending question and a compact state summary. It forces a single tool, `propose_updates`, whose JSON schema mirrors the reducer's action types. It also returns `intent` and an optional `side_question` classification.
- **Why now:** Handles phrasing the rule extractor misses. One provider, one tool, no framework.
- **Model:** `LLM_MODEL` env, default `claude-haiku-5-5` for turn latency. Check current pricing and set a spend limit on the key.
- **When to replace:** Add a second provider only if Anthropic's Hindi extraction accuracy on the eval set is below 90%.

### Web Speech API (SpeechRecognition + speechSynthesis): default voice
- **Role:** No-key STT (`hi-IN`, `en-IN`) and TTS.
- **Why now:** `budget=free` and it needs no key. **Honest limits to surface in the UI:** Chrome's recognition is server-based (needs internet, not offline); Firefox has no SpeechRecognition; available voices vary by device.
- **When to replace:** Sarvam becomes the default when a key is set and its accuracy beats WebSpeech on the eval utterances.

### Sarvam AI REST STT + TTS: optional
- **Role:** Better Indian-language recognition and voices via `/api/stt` and `/api/tts`.
- **Why now:** The REST endpoint handles audio under 30 s synchronously, which fits push-to-talk turns. Streaming isn't needed.
- **When to replace:** Switch to the realtime WebSocket only if turn latency exceeds 2.5 s at p50.

### Wispr Flow REST STT: optional, built last (time-box 1 hour)
- **Role:** A third `STTProvider`, behind the same interface.
- **Why now:** Wispr Flow publishes an official developer API (keys from platform.wisprflow.ai, REST and WebSocket). The brief asks to integrate it only if documented, and it is. **Gotcha:** browsers record `.webm`, and Flow expects base64 `.wav`, so decode to 16-bit PCM WAV in the browser before upload.
- **When to replace:** Drop it if it isn't working by hour 10 of the build. Say so in the README; never fake it.

### Vitest
- **Role:** Engine unit tests and the 30-scenario evaluation suite (table-driven fixtures). `npm run eval` writes `docs/eval-report.md` with real pass/fail results. Live-provider tests are marked `not run` when keys are absent.
- **Why now:** The brief requires real, reported results.

### Docker (multi-stage `node:22-alpine`) + Compose
- **Role:** `docker compose up` builds and serves on host port 3000.
- **Why now:** A hard submission requirement.

## Add Later

- **Playwright smoke test**: add once P0 passes manual QA, and only if more than 1 hour remains before submission. Not now because the Vitest eval covers the logic; manual mobile QA covers the UI. Effort: low.
- **P1 "add member" full journey**: add when all 30 P0 eval scenarios pass. Before then, implement **intent recognition plus honest guidance** only (detect marriage or newborn, flag the "name may be on another card" dependency, link the official correction/member-addition route). Effort: medium.
- **Tamil / Kannada / Telugu / Malayalam**: add when each has (a) verified STT on the target device, (b) translated templates reviewed by a native speaker. Until then, show them in the selector as **"Planned"**, disabled. Effort: medium per language.
- **Sarvam realtime streaming STT**: add when p50 turn latency with REST exceeds 2.5 s. Effort: medium.
- **PWA service worker (cache app shell)**: add when field testing shows reloads failing on 2G/flaky networks. Effort: low.
- **Server-side event log for metrics**: add when real pilot users exist (more than 20 sessions/day). For now, product metrics are computed client-side for the dev-only `/eval` page. Effort: low.

## Don't Use Now

- **Any database (Postgres, SQLite, Supabase)**: sessions are temporary by design (brief §13), and persisting citizen data adds privacy risk with zero demo value. *Instead:* in-memory state, mirrored to `sessionStorage` (try/catch) and cleared by the Reset button. *Reconsider when:* users need to resume across devices or days.
- **Redis / message queues**: there's nothing to cache or process asynchronously. One user, one turn at a time. *Reconsider when:* more than 50 concurrent Live sessions hit provider rate limits.
- **LangChain / agent frameworks / multi-agent setups**: one tool call per turn doesn't need orchestration, and frameworks hide the prompt you'll need to debug at 2 a.m. *Instead:* the official SDK with a forced tool. *Reconsider when:* more than 3 services need different tool sets.
- **Vector DB / RAG**: the knowledge base is a few hundred lines of verified, structured rules. Retrieval would *add* hallucination risk. *Instead:* direct lookup by `serviceId` and `docId`. *Reconsider when:* the KB covers 20+ services with long policy text.
- **Separate frontend and backend containers / Nginx**: an extra port and networking just create judge-facing failure modes. *Instead:* Fastify serves `dist/`. *Reconsider when:* the backend needs independent scaling.
- **Next.js / SSR**: the brief specifies Vite, and SSR brings no benefit to a single-user, client-side engine. *Reconsider when:* SEO-indexed public content pages are needed.
- **Auth / login**: there are no accounts; it's anonymous and temporary. *Reconsider when:* assisted mode (CSC operators) needs per-operator history.
- **Streaming WebSocket STT, VAD, continuous listening**: push-to-talk is more reliable in noisy households and easier to get right in a day. *Reconsider when:* user tests show tap-to-talk is a barrier.

## Architecture Decision Records

### ADR-001: Single container, Node serves both SPA and API on :3000
- **Choice:** One Dockerfile (multi-stage: build Vite + compile server → slim runtime). Compose maps `3000:3000`, binds `0.0.0.0`, healthchecks `/api/health`.
- **Why:** The judges' only instruction is `docker compose up` → `localhost:3000`. One process removes CORS, proxy and startup-order bugs.
- **Tradeoff:** The frontend and API can't scale independently (irrelevant at under 1k users).
- **Revisit when:** A second client channel (IVR/WhatsApp) consumes the API.

### ADR-002: Engine runs in the browser as a pure TS module
- **Choice:** `shared/engine/*` has no DOM, React or network imports. The UI dispatches utterances and renders the returned `{state, action, response}`.
- **Why:** No-key mode and the guided demo must work with no key and possibly no internet. Pure functions make all 30 scenarios unit-testable in milliseconds.
- **Tradeoff:** Rules ship to the client (fine: they're public government rules). There's no server-side audit trail.
- **Revisit when:** A real government API integration exists.

### ADR-003: The LLM proposes, the engine disposes
- **Choice:** In Live mode, Claude receives the utterance, the pending question, a compact state and the allowed action schema. It must call `propose_updates` (`set_location`, `add_member`, `update_member`, `remove_member`, `set_declared`, `set_document_status`, `set_intent`, `side_question`, `change_language`). Every proposal is Zod-validated and KB-validated before the reducer applies it. Rule extraction always runs too. Since spec 015 AC-33, every spoken or typed turn goes to Claude and Claude's validated reading wins (actions and question topic); the rules decide when Claude proposes nothing, fails or times out, and the rules' safety answers (privacy, repeat, recall) always stand.
- **Why:** Meets brief §7 ("deterministic code for validation and calculations") and makes hallucinated requirements structurally impossible: the LLM never writes user-facing government facts.
- **Tradeoff:** Responses are templated, so they're less fluid than free LLM text.
- **Revisit when:** Templates test as robotic with real users. Then allow the LLM to *rephrase* a filled template, with a check that no new numbers or URLs were introduced.

### ADR-004: Rule-based Hinglish extractor is the primary NLU, not a fallback
- **Choice:** Lexicons and regex over normalised text: number words (ek, do, teen … das; एक, दो …), relations (patni/wife/biwi, maa/mummy, beta, beti, bachche, pati, sasur, bahu…), district names plus aliases (Gaya, Patna, Muzaffarpur, including Devanagari), intent phrases ("ration card nahi hai", "naam judwana", "shaadi ho gayi"), correction patterns ("X nahi, Y", "galat", "hata do", "ek aur"), and side-question triggers ("kitna samay", "kya hota hai", "kahan se banega").
- **Why:** No-key mode must complete the full P0 journey. Web Speech `hi-IN` returns **Devanagari**, typed input is often **Roman Hinglish**, so both scripts must normalise to one token stream.
- **Tradeoff:** Coverage is limited to the phrasings in the lexicon. Unmatched input gets a clarifying question plus answer buttons.
- **Revisit when:** Eval shows under 85% extraction on held-out phrasings.
- **Known trap:** "do" means *two* or *give* ("naam add kar do"). Treat it as a number only when followed by a noun or relation, or when answering a count question.

### ADR-005: Knowledge base carries verification status on every item
- **Choice:** Every field, rule, document and stat has `{ status: 'verified'|'unverified'|'sample', sourceUrl?, lastVerified }`. The UI shows unverified items with a "Needs official confirmation" chip, and the draft lists them in a separate section.
- **Why:** The brief forbids invented requirements, while some Bihar criteria aren't fully published in accessible form.
- **Tradeoff:** The UI is a little noisier.
- **Revisit when:** The official criteria circular is sourced and verified.

### ADR-006: Three modes, one engine
- **Choice:** `mode` is derived at startup from `/api/config` (fetch failure → `nokey`). Guided demo = an array of `{utterance, label}` fed through the *same* `dispatch()` with a visible "Simulated input: not live speech" badge. Mode badge always visible: "Live AI", "No-key mode (on-device rules)", "Guided demo (simulated)".
- **Why:** Brief §10. The demo must exercise the real state, validation and draft code.
- **Tradeoff:** The demo script must be kept in sync with the lexicon (an eval test guards this).
- **Revisit when:** Never. This is the honesty contract.

### ADR-007: Push-to-talk with explicit stop/barge-in
- **Choice:** Tap mic → TTS is cancelled (`speechSynthesis.cancel()` or audio pause) → listen → auto-stop on end-of-speech or a second tap. Mic state machine: `idle → requesting_permission → listening → processing → speaking → idle`, plus `error_permission_denied`, `error_network`, `error_no_speech`. After 2 consecutive STT failures, show the typing box and answer buttons.
- **Why:** Noisy surroundings and cheap phones. Brief §8 visible states and fallback rule.
- **Tradeoff:** Not hands-free.
- **Revisit when:** User testing.

### ADR-008: Hindi responses in Devanagari, plus English; input accepts all three
- **Choice:** Templates exist for `hi` (Devanagari: displayed and spoken by `hi-IN` TTS) and `en`. Input accepts Devanagari, Roman Hinglish and English. Language switching only changes `state.language`; the next render uses the other template set. A Romanised subtitle under Hindi text is optional if time permits.
- **Why:** `hi-IN` voices mispronounce Roman Hinglish. State stays language-independent (brief §7).
- **Tradeoff:** Two template sets to maintain.

### ADR-009: Entitlement shown as illustrative, per current NFSA law
- **Choice:** `calcEntitlement(category, memberCount)`: AAY = 35 kg/household/month; PHH = 5 kg/person/month. Labelled "Illustrative, if the household is approved in this category. HaqSaathi does not grant benefits."
- **Why:** These are the current statutory figures (nfsa.gov.in). A 2026 draft amendment proposes AAY at 7 kg/person capped at 35 kg, but it's a draft, so show a one-line note and don't use it. Sources disagree on how long foodgrains stay free (Dec 2028 vs 2029), so **don't display an end date**.
- **Revisit when:** The NFS (Amendment) Bill 2026 is enacted.

### ADR-010: Build on the organisers' Docker Compose template; submission rules are hard gates
- **Choice:** The organisers require "a public repo built on the Docker Compose template". If the template provides a repo, **fork or clone it first** and lay the project structure on top of it. Keep its compose service name, file locations and any README sections it requires. Where the template conflicts with this doc on *structure* (file paths, service name, base image), **the template wins**. Where it conflicts on *behaviour* (port 3000, no-key boot, no `env_file`), keep the behaviour and adapt the template minimally. The organisers' gates, checked before every commit to `main`:
  1. Repo is **public** (the user does this on GitHub; Claude Code cannot confirm it).
  2. `docker-compose.yml` is at the repo root; `docker compose up` works on a clean clone **with no extra steps** (no `npm install`, no `cp .env.example .env`, no build script).
  3. `ports: - 3000:3000`; that port shows the HaqSaathi home screen, never a default server page or a 404.
  4. Home screen loads with **zero keys**; key-dependent features show "Key not set".
  5. `.env.example` lists every env var with placeholders; the app starts with **no `.env` file**.
  6. README has an **Environment variables / API keys** table listing every variable, whether it's required (none are), its default, and what it unlocks.
- **Why:** Failing any gate means "your build cannot move ahead", regardless of product quality.
- **Tradeoff:** The template may bring conventions you'd otherwise skip.
- **Revisit when:** Never before submission.

### ADR-011: No fixed template. Our own Dockerfile + docker-compose.yml (supersedes ADR-010's template clause)
- **Choice:** The organisers confirmed there is no required template; Docker's official Compose getting-started guide is the reference. Use the Dockerfile and compose contract in this doc as written. Name the file **`docker-compose.yml`** at the repo root (the name the organisers use), even though Docker's guide uses `compose.yaml`. ADR-010's six submission gates and env var table still apply in full.
- **Why:** It removes a dependency on an external starter, and the structure in this doc is already compose-guide-shaped (one `build: .` service with `ports`).
- **Tradeoff:** None.
- **Revisit when:** The organisers publish a template.

### ADR-012: Feature-based layout with shared/, frontend/, backend/ and per-feature specs
- **Choice:** Engine and KB move to `shared/`; the SPA to `frontend/src/{components,features}`; the server to `backend/src/{middleware,features}`; each feature gets `docs/specs/NNN-name/spec.md` with acceptance criteria. Still one package.json, one container, same build outputs (`dist/`, `server-dist/index.js`).
- **Why:** Clear ownership per feature, enforceable engine purity, and specs that tests and reviews can point at.
- **Tradeoff:** Import aliases (`@shared`, `@frontend`) to keep in sync across tsconfig, vite and vitest.
- **Revisit when:** The backend needs to import `shared/` (adjust `rootDir`), or a second deployable appears.

### ADR-013: Scheme eligibility is decided by rules; the LLM only maps an answer to an option
- **Choice:** Each scheme in `shared/kb/schemes/` (central.ts, states.ts) is `requires` / `anyOf` / `excludes` rules over a closed `EligibilityField` enum, plus `sourceId` and `lastVerified`. `shared/eligibility/evaluate.ts` returns likely / possibly / unlikely with tri-state rules (unknown is never no). Unverified schemes cap at "possibly". With a key, `/api/eligibility-match` may map a free-form answer to one of the offered options (structured output; accepted only if in the allowed list, checked on server and browser).
- **Why:** The household must never be told "you are eligible" by a model; only sourced rules and an official process decide.
- **Tradeoff:** Only schemes whose criteria could be read on an official page ship (v1: PM Ujjwala verified, NFSA Bihar unverified). PM-KISAN, PM-JAY, Bihar pension and Kanya Utthan wait for readable sources.
- **Revisit when:** More official criteria are sourced, or a new field is needed (add to the enum and a question in the same commit).
- **v2 addendum (2026-12-12):** 13-question set with `askIf` conditions; numeric `gte`/`lte` rules for age and income; `state` on state schemes (only shown for the chosen state; uncovered states get a banner); `listBased` schemes (government list or an unasked condition such as "no pucca house") never go above "possibly"; `note` states conditions we deliberately don't ask. An exclusion or anyOf alternative on a question skipped by its condition counts as not holding, so results never say "depends on" a question that is never asked. Income is the exception by design: asked only when BPL, so it stays unknown otherwise. 31 schemes, researched by web search at build time; 13 verified from official sources, the rest labelled "Needs official confirmation".

**README env var table (must match `.env.example` and `docker-compose.yml` exactly):**

| Variable | Required | Default | Unlocks |
|---|---|---|---|
| `PORT` | No | `3000` | Server port inside the container |
| `HOST` | No | `0.0.0.0` | Bind address |
| `LLM_PROVIDER` | No | `anthropic` | Which LLM adapter Live mode uses |
| `LLM_MODEL` | No | `claude-haiku-5-5` | Model for Live-mode extraction |
| `ANTHROPIC_API_KEY` | No | empty → "Key not set" | Live AI mode (LLM extraction) |
| `SPEECH_PROVIDER` | No | `browser` | `browser` / `sarvam` / `wispr` |
| `SARVAM_API_KEY` | No | empty → "Key not set" | Sarvam speech-to-text and text-to-speech |
| `WISPR_API_KEY` | No | empty → "Key not set" | Wispr Flow speech-to-text |

Remove any row whose feature didn't get built. The README must list only variables the code actually reads.

## Knowledge base: what's verified today

| Item | Status | Source (checked 2026-11-28) |
|---|---|---|
| New-card application route: rconline.bihar.gov.in, six steps (Registration → Login → Applicant details → Member details → Upload self-attested docs → Final submission) | verified | https://rconline.bihar.gov.in/Content/UserManual.pdf |
| Portal login redirects to Meri Pehchaan / Jan Parichay SSO | verified | https://rconline.bihar.gov.in/Content/SplitUserManual.pdf |
| Offline route: RTPS counter | verified (central portal) | https://services.india.gov.in/service/detail/apply-for-jan-vitran-ann-online-ration-card-bihar |
| Registration fields: name (English and Hindi), mobile, OTP, Aadhaar, district, PIN, password; dashboard rural/urban choice | verified | UserManual.pdf |
| Member fields: Aadhaar plus name matching Aadhaar; other fields not listed | partially verified | UserManual.pdf (mark the rest `unverified`) |
| Documents: family photo; applicant signature; one merged self-attested PDF of bank passbook front page + residential proof + every member's Aadhaar; income certificate; caste certificate (only if not general category) | verified | UserManual.pdf |
| Final step: Annexure Yes/No + declaration | verified (meaning of the Annexure not stated → `unverified`) | UserManual.pdf |
| Entitlements: AAY 35 kg/household; PHH 5 kg/person | verified | https://nfsa.gov.in/portal/Salient_Features_NFSA_AA |
| Bihar helpline 1800-3456-194 | verified | https://www.nfsa.gov.in/State/BR |
| Head of household = eldest woman 18+ (NFSA s.13) | **unverified**: confirm in the Act text on nfsa.gov.in before using | secondary source only |
| Bihar PHH inclusion/exclusion criteria | **unverified**: time-box 30 min on the Food & Consumer Protection Dept site (`state.bihar.gov.in/fcp` → Acts/Orders). If not found, mark all criteria `sample` and phrase them as questions "the officer may consider" | — |
| Processing time | **unverified**: the CM *announced* issuance "within 30 days" (news, 12 Nov 2026). Present it only as "announced by the CM", never as a guarantee | https://www.newkerala.com/news/a/bihar-deliver-pds-rations-doorsteps-people-above-75-893.htm |
| Bihar district list (38) | verify against bihar.gov.in during build | — |

**Stats for the README (label each by source type):**
- Bihar on the NFSA portal: 1,79,07,319 ration cards (AAY 22,93,357; PHH 1,56,13,962). The portal doesn't show a date. https://www.nfsa.gov.in/State/BR
- The Bihar CM said 2.09 crore cards covering ~8.46 crore people (news report, 12 Nov 2026). This conflicts with the portal figure, so present both with dates.
- National: 2.3 crore AAY and 18.3 crore PHH households as of Jan 2026 (PRS DFG analysis 2026-27). https://prsindia.org/budgets/parliament/demand-for-grants-2026-27-analysis-food-and-public-distribution
- Bihar new applications: ~13.94 lakh received, ~7.41 lakh cards issued (Prabhat Khabar; date unclear, so mark "news report").

**Privacy rule for documents:** HaqSaathi tracks only *readiness* (`available/missing/...`). It never asks for or stores Aadhaar numbers, OTPs, bank details or images. The demo uses obviously synthetic names ("Demo: Ramesh Kumar").

## Project structure

```
haqsaathi/
├─ Dockerfile · docker-compose.yml · .dockerignore · .env.example · .gitignore
├─ README.md · CLAUDE.md · package.json · vite.config.ts · vitest.config.ts · tsconfig.json · tailwind/postcss config
├─ docs/ architecture.md · eval-report.md (generated) · manual-test-plan.md · preview.html
│  └─ specs/ README.md · _template.md · NNN-feature/spec.md   (spec first, then code, then tests)
├─ shared/                       pure TS, no React/DOM/fetch/Date.now; imported as @shared/*
│  ├─ engine/ state · reducer · normalise · extract · lexicon · planner · rules · entitlement · draft · llm · index (dispatch) · templates/{hi,en,index}
│  ├─ kb/ schema · sources · documents · schemes · index · bihar/{new-ration-card,add-member,districts}
│  └─ eligibility/ questions · states · evaluate · next · match   (scheme check: rules decide)
├─ frontend/                     Vite root; imported as @frontend/*
│  ├─ index.html
│  └─ src/ main.tsx · App.tsx · index.css
│     ├─ components/ ui.tsx · PortalCompanion.tsx            (cross-feature only)
│     └─ features/ home · eligibility (scheme check) · conversation (useSession, llmClient) · household · documents · review · complete
│                  voice (mic machine, Web Speech, TTS, romanize) · demo · config · i18n
├─ backend/                      Node 22 + Fastify, compiled to server-dist/
│  └─ src/ index.ts (bootstrap) · config.ts
│     ├─ middleware/ logging.ts · static-spa.ts
│     └─ features/ health · config · extract · eligibility-match (route, schema, provider)
└─ tests/ shared/engine · frontend/voice · backend · eval (scenarios.ts, run.test.ts) · helpers/run.ts
```

Dependency direction: `frontend → shared`, `tests → anything`, `backend` is independent (it must not import `frontend`; if it later imports `shared`, change the backend `rootDir`). `shared` imports nothing from `frontend` or `backend`.

## One-day build order (with cut lines)

| # | Block | Est. | Done when |
|---|---|---|---|
| 0 | Scaffold Vite+TS+Tailwind, Fastify serving `dist/`, Dockerfile, compose. **Push to the public repo, fresh-clone it into a new folder, and run `docker compose up` there.** | 1 h | A fresh clone with no `.env` shows the HaqSaathi placeholder screen at localhost:3000 |
| 1 | KB files from the table above + Zod schemas; 30-min check for Bihar criteria and districts | 1 h | KB compiles; every item has a status |
| 2 | Engine: state, normalise, extract, reducer, planner, templates (hi/en), entitlement, draft | 3.5 h | P0 scenario passes as a Vitest test via typed input |
| 3 | UI screens + mic state machine + Web Speech + typing/buttons fallback + mode badge | 2.5 h | Full P0 by voice on Android Chrome; mic-denied path works |
| 4 | Guided demo script (13 beats from brief §18) through `dispatch()` | 0.75 h | Demo runs with mic blocked and wifi off |
| 5 | 30 eval scenarios + `npm run eval` → `docs/eval-report.md` | 1.25 h | Report shows real pass/fail; live tests show "not run" |
| ✂ | **Cut line: everything above is the submission.** | | |
| 6 | Anthropic `/api/extract` + "Key not set" UI | 1 h | Live mode toggles on with a key, nokey without |
| 7 | Sarvam STT/TTS adapter | 0.75 h | |
| 8 | P1 intent + guidance; Wispr adapter (1 h time-box) | 1.5 h | |
| 9 | README (incl. env var table), clean-startup checklist (brief §17), restart test, secret scan (`git log -p \| grep -iE "sk-\|api_key="`), **final fresh-clone test of the public URL from a logged-out browser** | 1 h | Every ADR-010 gate ticked with real results |

Total ≈ 14.5 h. If behind schedule at hour 8, skip 7–8 and go straight to 9.

## Cost Estimate
- **Monthly now:** $0. It runs locally in Docker; no hosting is required for judging. Live mode spends tokens only when a key is set; a demo session is a few thousand tokens. Set a spend limit on the Anthropic and Sarvam keys anyway.
- **Monthly at next stage** (public pilot, ~1k sessions/month): ~$5–7 container hosting (Railway/Render/Fly) plus usage-based LLM and STT. Estimate from your own measured tokens per session × current provider pricing; don't use guessed figures.

### Cost Traps
- Running the LLM on *every* turn including button taps: call `/api/extract` only for free-text or voice turns the rule extractor didn't fully resolve.
- Sending full conversation history to the LLM: send the compact state summary and the pending question, which keeps tokens per turn roughly flat.
- Sarvam/Wispr per-minute billing on long recordings: cap recordings at 20 s client-side.
- Leaving a real key in `.env` while recording the demo video or pushing: `.env` is git-ignored and Docker-ignored.

## Docker contract (exact)

```yaml
# docker-compose.yml
services:
  app:
    build: .
    ports: ["3000:3000"]
    environment:
      PORT: "3000"
      HOST: "0.0.0.0"
      LLM_PROVIDER: ${LLM_PROVIDER:-anthropic}
      LLM_MODEL: ${LLM_MODEL:-claude-haiku-5-5}
      ANTHROPIC_API_KEY: ${ANTHROPIC_API_KEY:-}
      SPEECH_PROVIDER: ${SPEECH_PROVIDER:-browser}
      SARVAM_API_KEY: ${SARVAM_API_KEY:-}
      WISPR_API_KEY: ${WISPR_API_KEY:-}
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:3000/api/health"]
      interval: 10s
      retries: 5
    restart: unless-stopped
# NO env_file key: a missing .env must never be fatal.
```
A key counts as unconfigured if it's empty or matches `/^(your|xxx|changeme|sk-\.\.\.)/i`.

**`.env.example` (committed; every variable the code reads, with placeholders only):**
```
PORT=3000
HOST=0.0.0.0
LLM_PROVIDER=anthropic
LLM_MODEL=claude-haiku-5-5
ANTHROPIC_API_KEY=your_anthropic_api_key_here
SPEECH_PROVIDER=browser
SARVAM_API_KEY=your_sarvam_api_key_here
WISPR_API_KEY=your_wispr_api_key_here
```
**`.gitignore` / `.dockerignore` must include:** `.env`, `.env.*`, `!.env.example`, `node_modules`, `dist`. Never commit real keys. If one is ever committed, rotate it immediately; deleting it in a later commit doesn't remove it from git history.

## Agent Rules
- DO NOT add infrastructure that isn't solving a problem you have today.
- DO NOT add a database, Redis, queue, vector DB, LangChain, or a second container.
- KEEP `shared/engine/` pure: no React, DOM, `fetch`, `window` or `Date.now()` inside it (inject time and ids).
- ALL state changes go through the reducer as typed actions validated with Zod. The LLM output is a *proposal*, never applied unvalidated.
- NEVER let the LLM produce user-facing government facts (documents, eligibility, fees, timelines, URLs). These come only from `shared/kb/` with their `status` and `sourceUrl`.
- NEVER add a KB item without `status` and `lastVerified`. Unverified items must render with a "Needs official confirmation" label.
- NEVER collect or store Aadhaar numbers, OTPs, bank details, document images, or raw audio. Track document *readiness* only.
- NEVER log transcripts or member details on the server.
- NEVER display a submission success, reference number, or approval. The final screen says "Unofficial preparation draft — nothing has been submitted."
- ALWAYS keep the app bootable with zero env vars. Provider code must check its key and return `{status:'not_set'}` rather than throwing.
- ALWAYS show the current mode badge. The guided demo must label every utterance "Simulated input".
- ALWAYS run `npm test` after engine changes and `docker compose up --build` after Docker or server changes.
- PREFER adding a lexicon entry and an eval scenario over adding special-case branches in the planner.
- KEEP member ids stable (`m1`, `m2`, …). Never reuse an id after removal. Corrections target ids, never array indexes.
- REPORT eval results exactly as run. Live-provider scenarios without keys are `not run`, not `passed`.

## Changelog
| Date | Reason | Changes |
|------|--------|---------|
| 2026-11-28 | Initial generation | — |
| 2026-11-28 | Official submission rules received from organisers | Added ADR-010 (Docker Compose template + 6 submission gates) and the README env var table; build blocks 0 and 9 now include fresh-clone tests |
| 2026-11-28 | Organisers confirmed there is no fixed template | Added ADR-011: our own Dockerfile + `docker-compose.yml`, following Docker's Compose getting-started guide; removed the template step from block 0 |
| 2026-12-12 | Repo restructure | Added ADR-012: shared/, frontend/, backend/ feature layout and docs/specs; project structure tree rewritten; no behaviour change |
| 2026-12-12 | Scheme eligibility check | Added ADR-013, `shared/eligibility/`, `shared/kb/schemes.ts`, `/api/eligibility-match`; Home offers scheme check first |
| 2026-12-12 | Scheme check v2 | 13 questions, 31 schemes (20 central + 5 states), numeric rules, state coverage, listBased; ADR-013 addendum |
| 2026-12-12 | Robustness (spec 015) | `shared/engine/utterance.ts` (fillers, self-corrections, length cap), pronouns and implied ages, off-topic and abuse side topics, undo, scheme-check matcher (negation, ambiguity, commands, multi-answer, persistence), continuous listening with a silence timer and recognition alternatives, error boundary, server guards (6 s timeout, rejected-key cache, per-IP rate limit, health `llm` status), fuzz test, `docs/mentor-test.md`. Forced `tool_choice` was not adopted because current models reject it; proposals are still validated |
| 2026-12-12 | Voice-first features (spec 016) | Code-switching lexicon (incl. Devanagari-written English) with a 52-row table test; Easy mode (`set_easy` action, slower TTS, longer endpointing, answer hints, `[data-easy]` CSS); `next_steps` side topic from KB facts + end-screen card (a calendar reminder was built, then removed at the user's request); `draftToShortText` and scheme `resultsShareText` shared via the share sheet or wa.me. No new env vars, server routes or dependencies |
| 2026-12-12 | Saathi assistant (spec 017) | `shared/assistant/` (intents, scheme detection, KB-only answers); `shared/kb/faq.ts` (ration + Ayushman Vay Vandana facts with status); chat hands factual questions to Saathi (`askSaathi`); pixel mascot with mood states; WhatsApp share removed; no new env vars or routes |
| 2026-12-12 | Saathi: location removed | No geolocation, Maps links or coordinate tables; near-me answers use KB office types and a said/known district |
| 2026-12-12 | Saathi: NFSA Mera Ration FAQ | 4 verified facts from the official NFSA PDF (Mera Ration app, One Nation One Ration Card, entitlement in app, grievance in app); intents `mera_ration`, `onorc`; 2 new chips; refusal phrases skip a field (spec 015 AC-13a) |
| 2026-12-13 | Sarvam speech-to-text, bring your own key (spec 018) | `POST /api/stt` proxies audio to Sarvam `saaras:v4` (key: user's `x-sarvam-key` → `SARVAM_API_KEY`); `frontend/src/features/voice/sarvam.ts` records with MediaRecorder, stops on silence; Web Speech stays the fallback; key in `localStorage`; nothing stored or logged; no new env vars |
| 2026-12-13 | Sarvam: any Indian language (spec 018 AC-14..18) | `/api/stt` runs `mode=translate` (auto-detect → English) and chosen-language `transcribe` in parallel; order by detected language; chat picks via `bestAlternative`; "Translated from X" note; a number before a relation ("two children") no longer sets the family total |
| 2026-12-13 | Sarvam: reply in the spoken language (spec 018 AC-18..22) | `POST /api/voice-reply` (translate `mayura:v1` → TTS `bulbul:v3` mp3); sticky per session with a manual switch bar; bubbles show only the translation, labelled; any failure falls back to the original reply and the phone voice |
| 2026-12-13 | Saathi RAG over knowledge documents (spec 019) | Hybrid BM25 + local e5 embeddings (RRF) over an in-memory JSON index, no vector DB; Claude writes answers only from cited sections (server checks citations, links, long numbers); no-key fallback = rule engine / verbatim section; Docker base alpine → bookworm-slim (onnxruntime needs glibc), image 310 → ~780 MB; CLAUDE.md fact rule amended for this case |

---
To update, run `/planfirst` again.
