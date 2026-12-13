# HaqSaathi · हक़साथी

A voice-first, one-stop helper for government services in India, in Hindi or English. You can speak, type or tap, and it asks one question at a time. Today it does three things:

1. **Checks which government schemes you may get.**
2. **Prepares a new Bihar ration card application** as an unofficial draft.
3. **Answers questions** about the ration card, Ayushman Vay Vandana (70+) and Aadhaar through **Saathi**, the mascot.

Other services (PAN, passport, voter ID, pension…) get a clear "not available right now; only the ration card service is available".

> It never submits anything. It never asks for Aadhaar numbers, OTPs, passwords or bank details; it only tracks whether each document is ready. Rules decide every outcome, never the AI, and it never says "you are eligible".

## Run

```bash
docker compose up
```

Open **http://localhost:3000**. You don't need a `.env` file, API keys or any other step.

- **Voice:** tap the mic (Chrome or Edge), or type, or tap the answer buttons.
- **Guided demo:** a scripted conversation labelled "Simulated input". It works without a mic.
- **Easy mode:** the **A+** button in the top bar of either screen.

## Walkthrough: meet Sunita

Sunita Devi lives in a village in Gaya district, Bihar, with her husband, two children and her mother-in-law. She reads a little Hindi, uses an Android phone, and would rather talk than type. She opens HaqSaathi, picks **हिंदी**, and sees three choices.

### Choice 1: "Which schemes could I get?"
Sunita taps **देखें कौन-सी योजनाएँ मिल सकती हैं** (Check which schemes you may get).
1. HaqSaathi asks one short question at a time, by voice: gender, age, state, category, work, BPL card, income, and a few follow-ups only when they matter. She answers in her own words ("मैं 38 साल की हूँ, बिहार से") or taps a button. "I don't know" is a fine answer.
2. She gets a list of schemes marked **likely**, **possibly (needs X)** or **probably not**. Each shows its official source and when it was checked. Nothing says "you are eligible": only the official process can confirm that.
3. She taps a scheme. A popup explains what she would get, each condition checked against her answers, and the documents to keep ready. Read aloud, it stays short: what's still missing, then documents and how to apply.
4. On the Bihar ration card result she taps **Get help preparing your ration card**, which takes her straight to choice 2.

### Choice 2: "Help me prepare a ration card"
Sunita taps **शुरू करें** (Start).
1. HaqSaathi asks: new ration card, or add a name to an existing card? She says "नया राशन कार्ड चाहिए". (Had she asked for a PAN card, it would say that service isn't available yet.)
2. It asks her district and whether she lives in a village or a town, then about her family: how many people, who they are, names and ages. She can say it all at once ("मैं, पति, दो बच्चे और सास") add details in any order ("सास की उम्र 62 है"), and correct herself naturally ("नहीं नहीं, मेरी उम्र 40 है").
3. It asks about her category and whether anyone is on another card, then goes through the documents. She only says whether each one is ready; it never asks for an Aadhaar number, OTP or bank details.
4. Mid-way she asks, "आप मेरी जानकारी का क्या करोगे?" (what will you do with my information?). It answers that her answers stay in this browser, then asks its question again. If she asks something unrelated, it politely says what it can help with.
5. At the end she checks everything on the review screen and gets an **unofficial preparation draft**, a checklist of missing documents, and **what to do next**: the official portal or RTPS counter, the expected time and the helpline. The screen says clearly that nothing was submitted.

### Choice 3: "Ask Saathi anything"
The little pixel mascot floats on every screen. Sunita taps it whenever she has a question.
1. Saathi has three tabs: **Aadhaar** (first), **Ration card** and **Ayushman Vay Vandana (70+)**. She can type, speak, or tap a suggested question.
2. On the **Aadhaar** tab she asks "मेरे आधार में नाम गलत है" (my name is wrong in Aadhaar). Saathi searches the Aadhaar guide and shows the matching section with its source. On the **Ration card** tab she asks "दूसरे राज्य में राशन ले सकते हैं?" (can I get ration in another state?) and gets the One Nation One Ration Card answer from the ration guide.
3. With an Anthropic key added (Home → Service status), Saathi asks Claude to write a short answer in her language from those guide sections only, labelled "AI answer" with the sources underneath. Without a key, she sees the guide's own words.
4. Every answer shows **verified** or **needs official confirmation**. When the guides don't cover a question, Saathi uses the app's checked facts or says it doesn't know yet and gives the helpline. It never makes up an answer.

## What it does

### 1. "Check which schemes you may get"
- It asks 13 spoken or tapped questions: gender, age, state, category, work, BPL, income and more. A few follow-ups appear only when they matter.
- Each scheme is marked **likely**, **possibly (needs X)** or **probably not**, with its official source and the date it was checked. An unknown answer never counts as "no".
- It covers **31 schemes**: 20 central ones, plus state schemes for Bihar, Karnataka, Tamil Nadu, Delhi and Maharashtra. Other states see the central schemes with a "not covered yet" note. State-limited schemes are checked against your state (the central ration card scheme points Bihar residents to the Bihar card, not "eligible twice").
- Tapping a result opens a popup showing what you get, each condition checked against your answers, the documents to keep ready, and where to apply. Read aloud, it keeps it short: what's still missing (for "possibly"), then documents and how to apply.
- The Bihar ration card popup has a **"Get help preparing your ration card"** button that opens the ration card flow.

### 2. "Prepare a ration card" (Bihar)
- The chat opens with "What would you like to do: get a new ration card, or add someone's name to an existing card?" (with buttons). Any other service gets "not available right now; only the ration card service is available", then the same question.
- It collects:
  - district and rural/urban
  - household members, with names and ages
  - whether anyone is on another card
  - category
  - a document checklist
- Then it shows a review and an **unofficial preparation draft**.
- It detects "add a name to an existing card" and points to the official route.
- The chat only collects and guides. If you ask a question in it ("helpline kya hai", "status kaise dekhe"), it hands the question to **Saathi** and then asks its own question again.
- **Questions about the app, answered mid-flow with no key** (Hindi, Hinglish, English), then the same question again, with nothing recorded:
  - what the app is / how it works / which services; will you submit for me; is my data safe / how will you use it
  - do you need my OTP, Aadhaar number or bank details (never)
  - which documents do you take (none; it only tracks readiness), how many questions are left
  - can I change an answer, what do I get at the end, is it free, can I continue later, how do I use the mic / can I type, which languages
  - **"What if I don't have <document>?"** explains whether it's required and how to get it.
- **Stays on topic:** a question to the bot that isn't about this app ("aap khana kha liye?") gets "I can only help with preparing your ration card application. You can ask me…", never a random answer.
- **"What happens next":** say "aage kya karna hai" at any time, or look at the end screen. It reads out the portal and RTPS route, the documents you still lack, the expected time and the helpline. Each item shows whether it is verified.
- **Hear summary:** a 10-line summary of the draft, read aloud. It contains no Aadhaar number or OTP.

### 3. Saathi, the question-answering mascot
- A pixel-art mascot floats on every screen. Tap it and ask by voice or typing, or tap a suggested question. It has its own Hindi / English switch.
- Three tabs: **Aadhaar** (first), **Ration card**, **Ayushman Vay Vandana (70+)**. On the Aadhaar tab every question goes to the Aadhaar guide (see "Saathi knowledge documents" below), even without the word "Aadhaar".
- Ration card tab questions always search the ration guide, key or not (see below): Claude's answer with a key, the matching table row without one. It also covers the **ration card** (helpline, who can help fill the form, how to apply, office hours, fees, what to bring, status, what to do if rejected) and **Ayushman Vay Vandana (70+)** (who can get it, benefit, documents, how to enrol, appointment, status, if the card is not made, helpline 14555).
- Ration and pension answers are sourced KB facts with a verified / "needs official confirmation" label; unknown questions get "I don't know yet" and the helpline. Aadhaar answers come from the Aadhaar guide: the matching section as plain text without a key, or a short "AI answer" written by Claude from cited sections with a key.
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
  - The mic stops by itself when you stop speaking (no stop tap needed): about 0.8 s after the browser reports the end of speech (1.5 s in Easy mode), 1.8 s while words are still coming, or 3 s after "aur… / and…".
  - With Sarvam, it also stops by itself: silence detection adapts to steady background noise (fan, TV), and on desktop Chrome/Edge you see a live preview of your words while Sarvam records; Sarvam's transcript replaces it.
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
  - When an Anthropic key is available, Claude reads every spoken or typed turn first (spec 015 AC-33); buttons stay rule-only. Claude's valid reading wins over the rules; if Claude sees nothing, fails or times out, the rules decide. Claude only *proposes* updates and picks a question topic, and the engine validates both before applying anything. All text the user sees still comes from templates and the knowledge base. Safety answers (OTP, Aadhaar number, bank details) always come from the rules.
  - The server gives up after 6 s, before the browser's 8 s limit.
  - A rejected key shows "Key rejected" under Service status, and the rules take over.
  - The AI routes are rate-limited per IP.

The current mode is always shown as a badge: No-key mode, Live AI or Guided demo.

**Your own Anthropic key (spec 020):** no `.env` needed. Home → Service status → AI understanding (Anthropic) → Add key. Key order: the key added in the app → the server's `ANTHROPIC_API_KEY` → No-key mode. The key is saved only on that device (`localStorage`) and sent only to this app's `/api/extract`, `/api/eligibility-match` and `/api/saathi/ask`, which pass it to Anthropic. The server never stores or logs it. A rejected key turns Live AI off for that page session (until the key is changed) without affecting the server's key. The next new session starts in Live AI.

## Tests

```bash
npm test
```

- **672 tests pass (2 skipped)**, covering:
  - engine and voice matching, mic auto-stop (Web Speech, and Sarvam silence detection with fan/TV noise)
  - code-switching (52 mixed-language sentences)
  - the scheme rules
  - Live AI precedence (Claude's reading wins; rules when Claude sees nothing), with stubbed Claude replies
  - backend guards, bring-your-own-key routes, RAG chunking and retrieval
- **Evaluation scenarios:** 133 rule-engine scenarios, written to [`docs/eval-report.md`](docs/eval-report.md). All 133 pass. The 2 Live-AI scenarios are reported as "not run" without keys.
- **RAG retrieval eval:** 42 Aadhaar questions (skipped if the local embedding model isn't downloaded).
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
| `ANTHROPIC_API_KEY` | empty | Turns on Live AI (a user can also add their own key in the app) |
| `SPEECH_PROVIDER` | `browser` | Reported only; the engine is chosen by key (see below) |
| `SARVAM_API_KEY` | empty | Server default for Sarvam speech-to-text; users can also add their own key in the app |
| `WISPR_API_KEY` | empty | Read and reported only; no adapter yet |

### Sarvam speech-to-text (bring your own key)

Listening uses the browser's Web Speech by default. With a Sarvam key, it uses [Sarvam](https://docs.sarvam.ai) speech-to-text (`saaras:v4`) instead, which is built for Indian languages. Order: a key the user adds in the app (Home → Services → Sarvam → Add key) → the server's `SARVAM_API_KEY` → Web Speech. A user's key is saved only on their device (`localStorage`) and sent only to this app's `/api/stt`, which passes it to Sarvam; the server never stores or logs the key, the audio or the transcript. If the key is rejected or out of credits, or Sarvam fails twice in a row, the app goes back to Web Speech for the session. Replies are still spoken by the phone's own voice.

**Any Indian language:** with a Sarvam key, each answer is sent to Sarvam twice in parallel: once translated to English with the spoken language auto-detected (`mode=translate`), and once transcribed in the language you chose (the fallback). If you spoke Hindi or English the transcript comes first; for any other language (Tamil, Telugu, …) the English translation comes first, and the chat keeps whichever it understands best. When a translation is used, your message shows "Translated from Tamil (Sarvam)". Two calls per answer means roughly double the Sarvam cost (about ₹0.08 for a 5-second answer).

**Replies in your language:** the first time Sarvam hears Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil or Telugu, replies switch to that language and stay there: each reply is machine-translated by Sarvam (`mayura:v1`) and spoken with Sarvam's voice (`bulbul:v3`), labelled "Machine translated (Sarvam)". A bar above the input lets you switch back to Hindi/English (or forward again). Buttons and screens stay in Hindi/English. If translation fails, the original reply is shown and spoken as before. This adds a translate and a voice call per reply on your key. See `docs/specs/018-sarvam-byok/spec.md`.

## Saathi knowledge documents (RAG, spec 019)
Saathi answers from two knowledge documents, each with its own index: Aadhaar (`shared/kb/aadhaar/aadhaar.md`) and the ration card (`shared/kb/ration/ration.md`: NFSA entitlement, eligibility, household head, Mera Ration app, using a card in another state, complaints, and the Bihar procedure gap, which is labelled "Needs official confirmation"). Each tab searches only its own document.
- **Search** runs in the server with no key: BM25 keyword search (with Hinglish/Devanagari synonyms) plus a local multilingual embedding model (`multilingual-e5-small`, baked into the image), fused with Reciprocal Rank Fusion. No vector database: the index is a JSON file built by `npm run rag:build` and committed.
- **With `ANTHROPIC_API_KEY`**, Claude writes the answer from the top 6 sections only, in Hindi or English, labelled "AI answer" with its sources. The server rejects an answer that cites sections it wasn't given, or contains a link or a long number (6+ digits) not in those sections.
- **Without a key**, Aadhaar questions show the best-matching section as written, with its source. Ration questions also search the ration guide and show the matching section; a verified rule-engine fact wins over a section that matched on meaning only or needs official confirmation. Pension (Vay Vandana) questions use the rule engine. **With a key**, a ration question the guide doesn't cover falls back to the rule engine's answer.
- **Retrieval eval** (`tests/backend/rag-eval.test.ts`): 42 questions in English, Hinglish and Devanagari; currently 42/42 find the right section in the top 3 and 41/42 rank it first. Ration: 24 questions, 23/24 in the top 3, 22/24 first. Each guide's "Guidance rules" (and similar) sections are instructions for Claude, not search results; neither is the intro above the first heading. A word found in every section ("ration", "card") never matches on its own. Without a key, a table passage shows only the matching row and its source.
- No new environment variables. The Docker image uses Debian slim (the model needs glibc) and is about 780 MB.

## Sources

Ration-card facts come from the [RCMS Bihar user manual](https://rconline.bihar.gov.in/Content/UserManual.pdf), [NFSA](https://nfsa.gov.in/portal/Salient_Features_NFSA_AA) and [services.india.gov.in](https://services.india.gov.in/service/detail/apply-for-jan-vitran-ann-online-ration-card-bihar). Scheme rules come from each scheme's official site. Every item's source, status and check date is in `shared/kb/`.
