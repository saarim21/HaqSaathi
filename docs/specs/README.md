# Feature specs

Spec-driven rule: **write or update the spec first, then the code, then the tests.** One folder per feature, one `spec.md` each. Acceptance criteria (`AC-n`) are the contract; tests and eval scenarios link back to them. Specs describe what already ships; where a spec and `docs/architecture.md` disagree, fix both in the same commit.

| # | Feature | Where it lives |
|---|---|---|
| [001](001-conversation-intake/spec.md) | Conversation intake | shared/engine + frontend/features/conversation |
| [002](002-hinglish-extraction/spec.md) | Hinglish extraction (rules-first NLU) | shared/engine |
| [003](003-household-members/spec.md) | Household members | shared/engine + frontend/features/household |
| [004](004-document-readiness/spec.md) | Document readiness | shared/engine + frontend/features/documents |
| [005](005-review-and-draft/spec.md) | Review and unofficial draft | shared/engine/draft + frontend/features/review,complete |
| [006](006-entitlement/spec.md) | Entitlement estimate | shared/engine/entitlement |
| [007](007-knowledge-base/spec.md) | Knowledge base | shared/kb |
| [008](008-voice-io/spec.md) | Voice input and output | frontend/features/voice |
| [009](009-guided-demo/spec.md) | Guided demo | frontend/features/demo |
| [010](010-live-ai-extract/spec.md) | Live AI extraction (optional) | backend/features/extract + shared/engine/llm |
| [011](011-runtime-config/spec.md) | Runtime config and mode badge | backend/config + frontend/features/config |
| [012](012-docker-startup/spec.md) | Docker startup (submission gates) | Dockerfile, compose, backend/middleware |
| [013](013-home-screen/spec.md) | Home screen | frontend/features/home |
| [014](014-scheme-eligibility/spec.md) | Scheme eligibility check | shared/eligibility + frontend/features/eligibility + backend/features/eligibility-match |

Start a new feature from [`_template.md`](_template.md): copy it to `NNN-name/spec.md`.
