# 013 · Home screen

**Status:** implemented · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

## Goal
A first screen that explains HaqSaathi in three steps and gets the household started, without wasted space on any screen size.

## User stories
- On a phone I see the same content as on a laptop, stacked, with no sideways scrolling.
- On a laptop I see the intro on the left and the start card on the right.
- When I tap a language, everything on the page switches to it.

## Acceptance criteria
- AC-1 One responsive layout. At ≥768px: two columns (intro and steps left; start card right). Below 768px the same content stacks (intro and steps, then the start card) with no horizontal scroll.
- AC-2 Every visible string comes from `UI[lang]`; switching language re-renders the whole page.
- AC-3 Languages: हिंदी and English are enabled. ಕನ್ನಡ and தமிழ் are shown disabled, labelled "Planned".
- AC-4 Service status (AI, Sarvam, Wispr) is collapsed by default under a "Service status" toggle and shows "Key not set" when a key is unset. Browser voice availability is visible without expanding.
- AC-5 The disclaimer (unofficial, nothing submitted) and the privacy line are always visible.
- AC-6 Start, Watch guided demo, Continue (when a session exists) and the theme toggle behave as before.
- AC-7 The start card offers two choices, in this order: "Check which schemes you may get" (spec 014), then "Prepare a ration card" (Start + guided demo).

## Constraints
No government facts on this screen. Mode logic is unchanged (see 011-runtime-config).

## Code
- `frontend/src/features/home/Home.tsx`
- `frontend/src/features/i18n/ui.ts`
- `frontend/src/App.tsx` (home branch)

## Tests
- Manual: check at 375px, 768px and 1280px, toggle the language, expand Service status.
