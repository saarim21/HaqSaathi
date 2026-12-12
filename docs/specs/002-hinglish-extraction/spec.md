# 002 · Hinglish extraction (rules-first NLU)

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
Turn Devanagari, Roman Hinglish and English utterances into validated actions with no network.

## User stories
- Rule extraction always runs and is enough to complete the full journey without a key.
- Both scripts normalise to one token stream (Web Speech hi-IN returns Devanagari).

## Acceptance criteria
- AC-1 Nukta/chandrabindu are folded and Devanagari digits converted to ASCII.
- AC-2 "do" is the number two only before a noun/relation or when answering a count question ("naam add kar do" is not two).
- AC-3 District aliases resolve (Motihari → East Champaran); "gaya" as a verb does not change the district; negated names ("Gaya nahi, Patna") pick the non-negated district.
- AC-4 Name and age can arrive in one answer; unnumbered plurals are inferred from household size or trigger a count question.
- AC-5 Corrections target member ids, never array indexes; ids m1, m2… are never reused after removal.
- AC-6 Restating the family reconciles against existing members; no duplicate relations are created. Count mismatches ask who to add or remove and never loop.
- AC-7 Aadhaar-like numbers are refused and never stored.
- AC-8 New vocabulary is added as a lexicon entry plus an eval scenario, not a planner special case.

## Constraints
See "Agent Rules" in `CLAUDE.md` and `docs/architecture.md` (ADRs). Engine stays pure; the LLM never produces government facts.

## Code
- shared/engine/{normalise,lexicon,extract,reducer,state}.ts

## Tests
- tests/shared/engine/engine.test.ts (normalise, reducer, field correction, pronoun corrections)
- Eval S04–S17, S20, S24, S36–S43
