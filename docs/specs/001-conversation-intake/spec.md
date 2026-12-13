# 001 · Conversation intake

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
Guide a household through one question at a time, from welcome to a complete draft.

## User stories
- A household answers by voice, typing or buttons; the assistant asks the next question from state, never from a fixed script.
- The user can interrupt with a side question, then the flow resumes where it left off.
- The user can switch language (hi/en) at any point without losing answers.

## Acceptance criteria
- AC-1 Stages run welcome → intent → jurisdiction → household → circumstances → eligibility → documents → review → complete.
- AC-2 The next question is chosen by the planner from SessionState + KB (ADR-003, ADR-004).
- AC-3 A side question is answered from the KB only, then the flow resumes at the pending question.
- AC-4 Two unclear answers in a row show answer buttons and the typing box.
- AC-5 A greeting alone gets a greeting reply, not "did not understand"; "hi" inside a sentence is not a greeting.
- AC-6 Another government service (e.g. PAN card) gets a refusal; flow and data are unchanged. The reply says the service isn't available and offers the ration card service.
- AC-6a Before a workflow is chosen, any mention of Aadhaar without "ration" ("aadhaar card banwana hai", "I want to make aadhar card") is another service, never a new ration card. Later in the flow, Aadhaar mentions (documents, members) are unaffected.
- AC-7 Language change only switches `state.language`; the next render uses the other template set (ADR-008).
- AC-8 Add-member intent gets guidance, then offers a switch to the new-card flow; declining gives a short reply.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- shared/engine/planner.ts, templates/{en,hi,index}.ts, index.ts (dispatch)
- frontend/src/features/conversation/, features/home/, features/i18n/ui.ts

## Tests
- tests/shared/engine/engine.test.ts (P0 journey, short intent answers)
- Eval S01–S03, S18, S19, S21–S23, S28, S29, S31–S34, S44
