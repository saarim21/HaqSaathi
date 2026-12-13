# 020 — Bring your own Anthropic key

Status: accepted (user request 2026-12-13). Mirrors the Sarvam key (spec 018).

## Why
Judges run the app with no `.env`. Live AI (understanding messy answers, the scheme-check matcher, Saathi's Aadhaar answers) needs an Anthropic key. A user should be able to paste their own key in the app instead of restarting the container with `ANTHROPIC_API_KEY`.

## Acceptance criteria
- AC-1 Home → Service status → "AI understanding (Anthropic)" has Add key / Change / Remove, like Sarvam. The status reads "Your key", "Server key", "Key not working" or "Key not set".
- AC-2 The key is saved only on this device (`localStorage`, `hs.anthropicKey`) and sent only to this app's own `/api/extract`, `/api/eligibility-match` and `/api/saathi/ask` in an `x-anthropic-key` header.
- AC-3 Server key order: the user's key (header; empty or placeholder values ignored) → `ANTHROPIC_API_KEY` → "Key not set". The server never stores or logs the key or the request body.
- AC-4 A rejected user key returns `invalid_key` and does not mark the server's own key as invalid. The app goes back to No-key mode for the page session until the key is changed.
- AC-5 With a user key the next new session starts in Live AI mode (mode badge "Live AI"), the scheme check uses the AI matcher, and Saathi uses Claude for Aadhaar answers. An open session keeps its mode.
- AC-6 No new environment variables. The app still boots and works with zero keys.

## Not in scope
Choosing the model from the UI; per-user usage limits beyond the existing rate limit.
