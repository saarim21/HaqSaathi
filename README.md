# HaqSaathi · हक़साथी

Voice-first ration card helper for Bihar households, in Hindi or English. You talk, type or tap; it asks one question at a time and builds an **unofficial preparation draft**.

> It never submits anything and never asks for Aadhaar numbers, OTPs, passwords or bank details. It only tracks whether each document is ready.

## Run

```bash
docker compose up
```

Open **http://localhost:3000**. No `.env` file, API keys or other steps needed.

- **Start**: tap the mic (Chrome/Edge), type, or tap the answer buttons.
- **Guided demo**: a scripted conversation, labelled "Simulated input". Works without a mic.

## What it does today

- **Checks which schemes you may get** (first card on Home): a few spoken or tapped questions, then "likely", "possibly, needs X" or "probably not" per scheme, each with its official source and check date. Rules decide, never the AI, and it never says "you are eligible". It asks 13 questions (gender, age, state, category, work, BPL, income and more), plus a few follow-ups only when they matter, and covers 20 central schemes and state schemes for Bihar, Karnataka, Tamil Nadu, Delhi and Maharashtra. Other states see central schemes with a "not covered yet" note. Results are simple cards; tapping one opens a popup that reads aloud, in Hindi or English, what you get, each condition checked against your answers, the documents to keep ready and where to apply.
- Prepares a **new ration card** application: district, rural/urban, household members (names and ages), whether anyone is on another card, category, document checklist, then a review and a draft.
- Detects **"add a name to an existing card"** and points to the official route.
- Answers side questions (for example "how much ration will I get?") using sourced facts only.
- Understands Hinglish in Devanagari or Roman script, plus corrections like "Patna nahi, Gaya", "mera naam galat hai" and "उनकी उम्र 25 है".
- **Holds up off-script:**
  - It ignores fillers ("umm", "matlab") and takes the last answer when you change your mind mid-sentence ("3… I mean 4", "female, no, male").
  - It reads negation ("not married"), pronouns ("she is 32") and compound numbers ("thirty eight").
  - Several answers in one sentence are all used.
  - Off-topic or abusive replies get one calm line, then the same question again.
  - Voice commands work: "go back", "repeat", "start over" and "undo".
  - Listening waits through pauses, and answers survive a refresh.
  - A seeded stress test sends 5,000 random turns through both flows. See [`docs/mentor-test.md`](docs/mentor-test.md) for things to try.
- **Voice-first extras:**
  - **Mixed Hindi and English** in one sentence works, including English words that Chrome writes in Devanagari ("डिस्ट्रिक्ट", "वाइफ").
  - **Easy mode (आसान मोड):** slower speech, more time to answer, bigger buttons, and a short "how to answer" hint after each question.
  - **"What happens next":** ask "aage kya karna hai", or see it on the end screen. It reads the portal and RTPS route, the documents you still lack, the time it takes and the helpline, all from verified KB facts. "Remind me" adds a calendar reminder.
  - **Share on WhatsApp:** a 10-line summary to show at the counter, which can also be read aloud. It contains no Aadhaar number or OTP.

## How it works

```
voice / typed / button → normalise → rule extractor → validated actions → reducer → planner → next question
```

- `shared/engine/`: pure TypeScript engine that runs in the browser. Works fully without a key.
- `shared/kb/`: Bihar facts. Each has a source and a verification status; unverified facts are labelled "Needs official confirmation".
- `shared/eligibility/`: scheme rules engine (likely / possibly / unlikely; unknown is never "no").
- `backend/`: Fastify (feature folders + middleware). Serves the app and `/api/*` on port 3000 and stores nothing about users.
- **Live AI** (optional): when `ANTHROPIC_API_KEY` is set, turns the rules don't understand go to Claude. Claude only *proposes* updates, which the engine validates before applying. All text the user sees still comes from templates and the knowledge base.

The current mode is always shown as a badge: No-key mode, Live AI or Guided demo.

## Environment variables

All optional. To set any, copy `.env.example` to `.env`. Empty values, and values starting with `your_`, count as "Key not set".

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Server port |
| `HOST` | `0.0.0.0` | Bind address |
| `LLM_PROVIDER` | `anthropic` | LLM adapter for Live AI |
| `LLM_MODEL` | `claude-haiku-5-5` | Model for Live AI |
| `ANTHROPIC_API_KEY` | empty | Turns on Live AI |
| `SPEECH_PROVIDER` | `browser` | Only `browser` (Web Speech) is implemented |
| `SARVAM_API_KEY` | empty | Read and reported only; no adapter yet |
| `WISPR_API_KEY` | empty | Read and reported only; no adapter yet |

## Sources

Facts come from the [RCMS Bihar user manual](https://rconline.bihar.gov.in/Content/UserManual.pdf), [NFSA](https://nfsa.gov.in/portal/Salient_Features_NFSA_AA) and [services.india.gov.in](https://services.india.gov.in/service/detail/apply-for-jan-vitran-ann-online-ration-card-bihar), last checked 2026-11-28. Each fact's status is in `shared/kb/`.
