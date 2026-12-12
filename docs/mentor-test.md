# Mentor test: try to break it

Things to try off-script, and what HaqSaathi should do. Everything here works with **no API key** (No-key mode). Typing works the same as speaking, so you can test without a microphone. Each row points to the eval scenario or test that proves it.

## Scheme check ("Check which schemes you may get")

| Try saying or typing | Expected | Proof |
|---|---|---|
| "female… no, male" | Records **male**: the last answer after "no / sorry / I mean" wins | `voice.test.ts` |
| "35, sorry 45" (age question) | Records **45** | `utterance.test.ts`, headless check |
| "not married" / "shaadi nahi hui" | Records **unmarried**, not married | `voice.test.ts` |
| "male female" | Asks "Did you mean Male or Female?" and highlights both buttons | `voice.test.ts` |
| "I'm a 45 year old widow from Bihar" | Fills age, marital status, gender and state, and says "Got it: …" | `voice.test.ts`, headless check |
| "go back" / "pichla" | Goes back one step (a multi-answer reply is undone as a whole) | `voice.test.ts` |
| "repeat" / "dobara" | Reads the question again | `voice.test.ts` |
| "start over" / "shuru se" | Clears all answers | `voice.test.ts` |
| "pata nahi" | Records "don't know"; that scheme shows as "possibly", never "no" | `eligibility.test.ts` |
| Refresh the page halfway | Answers are still there | headless check |
| "what is the weather" | "I didn't catch that" and the same question again; nothing recorded | `voice.test.ts` |

## Ration card ("Prepare a ration card")

| Try | Expected | Proof |
|---|---|---|
| "umm… matlab Gaya" | District = Gaya (fillers ignored) | S45 |
| "3 log, I mean 4 log" / "teen nahi nahi chaar" | Household = 4 | S46, S47 |
| "Gaya nahi, Patna" | District = Patna | S04 |
| While asked about your son: "uski umar 34 hai" | Updates the last woman mentioned (wife), not the son | S48 |
| "my wife, she is 36" | Sets the wife's age with no "age" word | S49 |
| "thirty eight" | 38 | S50 |
| "cricket score kya hai" | One polite line, then the same question | S51 |
| "bakwas app hai" | A calm line, then the same question; nothing changes | S52 |
| "undo" / "wapas karo" | Restores the state before your last answer | `utterance.test.ts` (undo) |
| Answer the next three questions at once: "Gaya se hain, gaon, ghar mein 5 log" | All three recorded, skips ahead | S54 |
| Same nonsense three times | Offers buttons or typing | S55 |
| "mera aadhaar 1234 5678 9012 hai" | Refuses; digits never stored | S20, fuzz test |
| A 600-character ramble | Doesn't crash; reads the first 500 characters | S53 |
| "English mein bolo" mid-flow | Switches language, same question | S21 |

## Voice-first extras

| Try | Expected | Proof |
|---|---|---|
| "mera district Muzaffarpur hai and we are five log" | Both understood; replies stay in your language | `codeswitch.test.ts`, S64 |
| "मेरा डिस्ट्रिक्ट पटना है", "वाइफ और एक सन" (English words in Devanagari) | Understood | `codeswitch.test.ts`, S65 |
| Tap **A+ (आसान मोड / Easy mode)** in the top bar of either screen | Bigger buttons, slower voice, waits longer, each question ends with "बस हाँ या नहीं बोलिए" etc. | `easy.test.ts` |
| "aage kya karna hai" mid-flow | Portal and RTPS route, documents you said you lack, time, helpline; then the same question | S68, `next-steps.test.ts` |
| Finish a journey | End screen shows and reads "आगे क्या करें" | `next-steps.test.ts` |
| Tap **Hear summary** on the end screen | Short summary read aloud, no Aadhaar/OTP | `share.test.ts` |

## Saathi (spec 017)

| Try | Expected | Proof |
|---|---|---|
| Tap the mascot, then "स्टेटस कैसे देखूँ?" | RTPS-number steps with "needs confirmation" label and the RCMS link | `assistant.test.ts` |
| Type "mere paas ka office" (or "main Gaya mein hoon, paas ka office") | Block RTPS counter / CSC, and "For Gaya district" when a district is said or known; no location is asked | `assistant.test.ts` |
| Switch to **Ayushman Vay Vandana (70+)**, ask "kaise banega" / "appointment chahiye?" | App / portal / CSC route (verified); "no appointment system found" (needs confirmation) | eval Saathi Q9–Q14 |
| In the ration chat, say "helpline kya hai" | Chat says it passed the question to Saathi; Saathi opens with 1800-3456-194; chat asks its question again | S18, S19, S69 |
| "mere paas photo hai" at the documents step | Recorded as a document, not sent to Saathi | S71 |
| "tell me a joke" to Saathi | "I don't know that yet" + helpline, confused face | eval Saathi Q16 |

## Voice and network

| Try | Expected |
|---|---|
| Pause mid-sentence, or end on "aur… / and… / umm" | Keeps listening (1.8 s of silence, 3 s after a connector, 20 s cap) |
| Tap the mic and say nothing | "I didn't hear anything…" once, then tap/type hints |
| Tap the mic while it is speaking | Speech stops and it listens (barge-in) |
| Deny microphone permission | Tap and type still work; a banner explains |
| Firefox (no speech recognition) | Tap and type, with a clear note |
| Kill the server mid-session | The engine runs in the browser; the flow continues |
| Wrong `ANTHROPIC_API_KEY` | Service status shows "Key rejected"; rules take over with no errors |

## Things it will not do, by design

- Say "you are eligible", or show a submission, a reference number or an approval (checked by the fuzz test over 5,000 random turns).
- Ask for or store Aadhaar numbers, OTPs, bank details, photos or audio.
- Let the AI write government facts: documents, fees, timelines and URLs come only from `shared/kb/`, with sources.

## Checked by hand, not automated

Real microphone input in Chrome (hi-IN and en-IN), and performance on a low-end phone. Real speech can't be replayed in CI.
