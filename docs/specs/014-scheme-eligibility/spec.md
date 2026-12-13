# 014 · Scheme eligibility check

**Status:** v3 implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
A short, voice-first questionnaire that tells a household which schemes they are *likely* or *possibly* eligible for, using sourced rules, never a model's opinion.

## User stories
- I hear each question in Hindi or English and answer by speaking or tapping an option.
- I can say "pata nahi" or tap "Don't know" and still get a useful answer.
- I see which schemes I may get, why, where the rule comes from, and where to apply.

## Acceptance criteria
- AC-1 Eligibility is structured rules per scheme: `{field, op, value}` in `requires` (all must hold), `anyOf` (one must hold) and `excludes`, plus `sourceId` and `lastVerified`. Rules decide; the optional model only maps a spoken answer to one of the offered options.
- AC-2 Fields are a closed list (`EligibilityField` Zod enum). A rule naming any other field fails to parse, so the build/tests fail.
- AC-3 Results say "Likely eligible", "Possibly eligible, needs X" or "Probably not, from your answers". No string ever says "you are eligible"; only an official process confirms.
- AC-4 Unknown is not no. A skipped field makes a rule `unknown`, giving "possibly, depends on X", never "not eligible".
- AC-5 A scheme whose criteria are not verified (`status` ≠ `verified`) can at best be "possibly" and always shows "Needs official confirmation".
- AC-6 Every question is read aloud, has tappable options, and a "Don't know" option. Voice answers in Devanagari, Roman Hinglish and English map to the same option.
- AC-7 Questions that cannot change any result are skipped.
- AC-8 Every result shows the status chip, source link, last-verified date and the official apply link.
- AC-9 Works with zero keys and no network after load. With a key, an unmatched voice answer may be sent to `/api/eligibility-match`; the reply is accepted only if it is one of the offered options (checked on server and browser).
- AC-10 Answers live in memory only: not stored, not logged on the server. No Aadhaar, income proof or documents are asked for.
- AC-11 If the ration card result is likely or possible, a button starts the ration-card preparation flow.

### v2 (13-question set)
- AC-12 Questions, in order: gender · age (1–115) · marital status (only female ≥18 or male ≥21) · state (only covered states are listed, plus "Other state / UT"; voice understands all 36) · urban/rural · category (General/OBC/PVTG/SC/ST/DNT) · disability · minority · student · employment (only if not a student) · government employee (only if employed) · job (only if employed or self-employed) · BPL · family annual income (only if BPL). Follow-ups `rationCard`, `hasLpg`, `pmayg` are asked only when they can change a result.
- AC-13 Age and income are numbers. Age outside 1–115 is rejected and re-asked. Income may be spoken ("dedh lakh", "15 hazaar mahina" → ×12).
- AC-14 The job is free text or a tap; it maps to a closed occupation list. Free text (job, income) is turned into a closed value in memory and never stored or logged.
- AC-15 State schemes appear only for the chosen state. Covered: Bihar, Karnataka, Tamil Nadu, Delhi, Maharashtra. Any other or skipped state shows "State schemes for X are not covered yet".
- AC-16 Schemes that depend on a government list (`listBased`, e.g. PM-JAY, NFSA) are never above "possibly".
- AC-17 Results are about the person answering; a `note` line states conditions not asked (e.g. "Not for income-tax payers").

### v3 (simple cards, spoken explanation)
- AC-18 Result cards show only the scheme name and a one-line description, grouped as Likely / Possibly / Probably not.
- AC-19 Tapping a card opens a dialog that speaks the explanation in the current language. Closing it stops speech; Replay and Stop are shown.
- AC-20 The explanation lists every rule as a plain sentence marked met / not met / not answered, with the person's answer. Unanswered rules say "if yes…, if no…".
- AC-21 The explanation lists documents to keep ready and how and where to apply, from the KB with a source; unverified items say "Needs official confirmation".
- AC-22 The explanation is built from KB rules by templates, never by the AI; the forbidden-wording test covers it.

### v4 (voice robustness, see spec 015)
- AC-23 Corrections and last-said option win ("female… no male" → male); negated options are removed ("not married" → unmarried).
- AC-24 Two options with no correction ask "Did you mean X or Y?" and record nothing.
- AC-25 Voice commands back / repeat / skip / start over work in Hindi and English.
- AC-26 One sentence can fill several questions from strong signals; answers persist across refresh.
- AC-27 The scheme popup speaks only: the scheme name; then likely → documents + how to apply; possibly → "You may be eligible. It depends on: …" (only the unanswered or official checks), then documents + how to apply; unlikely → only the reason. The screen still shows everything.
- AC-28 The Bihar ration card popup (not unlikely) has a "Get help preparing your ration card →" button that opens the ration card preparation flow.
- AC-29 A scheme's state only decides whether it is listed (`state`, `notInStates`); it is never shown or spoken as a condition. Bihar users see only the Bihar ration card; other states see the national one.

## Schemes
v2 adds ~18 central and 2–3 state schemes per covered state, researched by web search at build time; each is verified (official page read) or labelled "Needs official confirmation". Full list: `shared/kb/schemes/`. As built: 31 schemes, 13 verified (PM Ujjwala, the three NSAP pensions, PM-KISAN, Vay Vandana, PM-SYM, APY, PM Vishwakarma, PM SVANidhi, Stand-Up India, PMAY-U 2.0, Ladki Bahin); the others are unverified.

### v1 schemes
| Scheme | Status | Why |
|---|---|---|
| PM Ujjwala Yojana | verified | Criteria read on pmuy.gov.in/about.html (2026-12-12) |
| NFSA ration card (Bihar) | unverified | NFSA says each state frames its own criteria; Bihar's are not yet sourced |

PM-KISAN, PM-JAY, Bihar old-age pension and Kanya Utthan are deferred until their official criteria can be read (sites failed on 2026-12-12).

## Constraints
Same as the engine: `shared/eligibility/` is pure TS. Government facts come only from `shared/kb/schemes.ts`.

## Code
- `shared/kb/schemes.ts`, `shared/kb/schema.ts` (EligibilityField, Rule, SchemeDef)
- `shared/eligibility/` (questions, evaluate, next, match)
- `frontend/src/features/eligibility/`
- `backend/src/features/eligibility-match/`

## Tests
- `tests/shared/eligibility/eligibility.test.ts`
- `tests/backend/eligibility-match.test.ts`
