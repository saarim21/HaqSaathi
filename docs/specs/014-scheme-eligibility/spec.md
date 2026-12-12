# 014 · Scheme eligibility check

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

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

## v1 schemes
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
