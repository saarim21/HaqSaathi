# HaqSaathi · हक़साथी

A voice-first helper for households in India, in Hindi or English. You can speak, type or tap, and it asks one question at a time. It does two things:

1. **Checks which government schemes you may get.**
2. **Prepares a new Bihar ration card application** as an unofficial draft.

> It never submits anything. It never asks for Aadhaar numbers, OTPs, passwords or bank details; it only tracks whether each document is ready. Rules decide every outcome, never the AI, and it never says "you are eligible".

## Run

```bash
docker compose up
```

Open **http://localhost:3000**. You don't need a `.env` file, API keys or any other step.

- **Voice:** tap the mic (Chrome or Edge), or type, or tap the answer buttons.
- **Guided demo:** a scripted conversation labelled "Simulated input". It works without a mic.
- **Easy mode:** the **A+** button in the top bar of either screen.

## What it does

### 1. "Check which schemes you may get"
- It asks 13 spoken or tapped questions: gender, age, state, category, work, BPL, income and more. A few follow-ups appear only when they matter.
- Each scheme is marked **likely**, **possibly (needs X)** or **probably not**, with its official source and the date it was checked. An unknown answer never counts as "no".
- It covers **31 schemes**: 20 central ones, plus state schemes for Bihar, Karnataka, Tamil Nadu, Delhi and Maharashtra. Other states see the central schemes with a "not covered yet" note.
- Tapping a result opens a popup that reads aloud: what you get, each condition checked against your answers, the documents to keep ready, and where to apply.

### 2. "Prepare a ration card" (Bihar)
- It collects:
  - district and rural/urban
  - household members, with names and ages
  - whether anyone is on another card
  - category
  - a document checklist
- Then it shows a review and an **unofficial preparation draft**.
- It detects "add a name to an existing card" and points to the official route.
- The chat only collects and guides. If you ask a question in it ("helpline kya hai", "status kaise dekhe"), it hands the question to **Saathi** and then asks its own question again.
- **"What happens next":** say "aage kya karna hai" at any time, or look at the end screen. It reads out the portal and RTPS route, the documents you still lack, the expected time and the helpline. Each item shows whether it is verified.
- **Hear summary:** a 10-line summary of the draft, read aloud. It contains no Aadhaar number or OTP.

### 3. Saathi, the question-answering mascot
- A pixel-art mascot floats on every screen. Tap it and ask by voice or typing, or tap a suggested question.
- It covers the **ration card** (helpline, who can help fill the form, how to apply, office hours, fees, what to bring, status, what to do if rejected) and **Ayushman Vay Vandana (70+)** (who can get it, benefit, documents, how to enrol, appointment, status, if the card is not made, helpline 14555).
- Every answer is a sourced KB fact with a verified / "needs official confirmation" label. Saathi never makes up an answer; unknown questions get "I don't know yet" and the helpline.
- Its mood shows what it's doing: idle, listening, thinking, speaking, confused, happy. Animation turns off with "reduce motion".

### Built for real speech, off-script
- **Hinglish in either script:** it understands Devanagari or Roman Hinglish, mixed with English in one sentence. That includes English words that Chrome writes in Devanagari ("डिस्ट्रिक्ट", "वाइफ").
- **Changing your mind:** fillers like "umm" and "matlab" are ignored. When you correct yourself mid-sentence, the last answer wins: "3… I mean 4", "female, no, male", "सौम्या सिंह अरे नहीं श्वेता सिंह".
- **Negation, pronouns and numbers:**
  - Negation: "not married".
  - Pronouns: "उनका नाम…" (his/her name) means the person being asked about; "my wife, she is 36" sets the wife's age.
  - Compound numbers: "thirty eight".
- **Several answers at once:** "I'm a 45 year old widow from Bihar" fills in four answers.
- **Corrections are confirmed aloud,** e.g. "नाम बदलकर X कर दिया" (name changed to X). "मेरा नाम क्या है?" (what's my name?) reads back what was recorded.
- **Misheard names:** if the voice keeps writing a name wrongly (पद्म → पदम), the app says so and asks you to type it.
- **Off-topic or abusive replies** get one calm line, then the same question again.
- **Voice commands:** "go back", "repeat", "start over" and "undo".
- **Listening:**
  - It waits through pauses: 1.8 s of silence, or 3 s after "aur… / and…".
  - It tries Chrome's top 3 guesses of what you said.
  - Tapping the mic while the app is talking stops it, and the app's own voice isn't recorded.
- **Easy mode (आसान मोड):** slower speech, more time to answer, bigger buttons, and a short "how to answer" hint after each question.
- **Safety net:**
  - Answers survive a refresh.
  - A crash shows a calm "Start again" screen.
  - The mic can't get stuck on "processing".

See [`docs/mentor-test.md`](docs/mentor-test.md) for off-script things to try, and the test that proves each one.

## How it works

```
voice / typed / button → clean utterance → normalise → rule extractor → validated actions → reducer → planner → next question
```

- `shared/engine/`:
  - A pure TypeScript engine that runs in the browser. It works fully without a key.
  - Every state change is a Zod-validated action through the reducer.
- `shared/kb/`:
  - Bihar ration-card facts and scheme rules. Each item has a source, a verification status and a `lastVerified` date.
  - Unverified items are labelled "Needs official confirmation".
- `shared/eligibility/`: the scheme rules engine (likely / possibly / unlikely) and its voice answer matcher.
- `backend/`:
  - Fastify. It serves the app and `/api/*` on port 3000 and stores nothing about users.
  - `/api/health` reports `llm: set | not_set | invalid_key`.
- **Live AI (optional):**
  - When `ANTHROPIC_API_KEY` is set, turns the rules don't understand go to Claude. Claude only *proposes* updates, and the engine validates them before applying anything. All text the user sees still comes from templates and the knowledge base.
  - The server gives up after 6 s, before the browser's 8 s limit.
  - A rejected key shows "Key rejected" under Service status, and the rules take over.
  - The AI routes are rate-limited per IP.

The current mode is always shown as a badge: No-key mode, Live AI or Guided demo.

## Tests

```bash
npm test
```

- **About 415 unit tests**, covering:
  - engine and voice matching
  - code-switching (52 mixed-language sentences)
  - the scheme rules
  - backend guards
- **Evaluation scenarios:** 68 rule-engine scenarios, written to [`docs/eval-report.md`](docs/eval-report.md). All 68 pass. The 2 Live-AI scenarios are reported as "not run" without keys.
- **Seeded stress test:** 5,000 random off-script turns through both flows. Nothing may crash, state must always pass validation, member ids are never reused, no ID numbers are stored, and no "eligible / submitted / approved" wording appears.
- **Not automated:** real microphone input and real phones are checked by hand.

## Environment variables

All optional. To set any, copy `.env.example` to `.env`. Empty values, and values starting with `your_`, count as "Key not set".

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Server port |
| `HOST` | `0.0.0.0` | Bind address |
| `LLM_PROVIDER` | `anthropic` | LLM adapter for Live AI |
| `LLM_MODEL` | `claude-haiku-5-5` | Model for Live AI |
| `ANTHROPIC_API_KEY` | empty | Turns on Live AI |
| `SPEECH_PROVIDER` | `browser` | Reported only; the engine is chosen by key (see below) |
| `SARVAM_API_KEY` | empty | Server default for Sarvam speech-to-text; users can also add their own key in the app |
| `WISPR_API_KEY` | empty | Read and reported only; no adapter yet |

### Sarvam speech-to-text (bring your own key)

Listening uses the browser's Web Speech by default. With a Sarvam key, it uses [Sarvam](https://docs.sarvam.ai) speech-to-text (`saaras:v4`) instead, which is built for Indian languages. Order: a key the user adds in the app (Home → Services → Sarvam → Add key) → the server's `SARVAM_API_KEY` → Web Speech. A user's key is saved only on their device (`localStorage`) and sent only to this app's `/api/stt`, which passes it to Sarvam; the server never stores or logs the key, the audio or the transcript. If the key is rejected or out of credits, or Sarvam fails twice in a row, the app goes back to Web Speech for the session. Replies are still spoken by the phone's own voice.

**Any Indian language:** with a Sarvam key, each answer is sent to Sarvam twice in parallel: once translated to English with the spoken language auto-detected (`mode=translate`), and once transcribed in the language you chose (the fallback). If you spoke Hindi or English the transcript comes first; for any other language (Tamil, Telugu, …) the English translation comes first, and the chat keeps whichever it understands best. When a translation is used, your message shows "Translated from Tamil (Sarvam)". Two calls per answer means roughly double the Sarvam cost (about ₹0.08 for a 5-second answer).

**Replies in your language:** the first time Sarvam hears Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil or Telugu, replies switch to that language and stay there: each reply is machine-translated by Sarvam (`mayura:v1`) and spoken with Sarvam's voice (`bulbul:v3`), labelled "Machine translated (Sarvam)". A bar above the input lets you switch back to Hindi/English (or forward again). Buttons and screens stay in Hindi/English. If translation fails, the original reply is shown and spoken as before. This adds a translate and a voice call per reply on your key. See `docs/specs/018-sarvam-byok/spec.md`.

## Sources

Ration-card facts come from the [RCMS Bihar user manual](https://rconline.bihar.gov.in/Content/UserManual.pdf), [NFSA](https://nfsa.gov.in/portal/Salient_Features_NFSA_AA) and [services.india.gov.in](https://services.india.gov.in/service/detail/apply-for-jan-vitran-ann-online-ration-card-bihar). Scheme rules come from each scheme's official site. Every item's source, status and check date is in `shared/kb/`.
