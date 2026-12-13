# 015 · Robustness for live, off-script use

**Status:** in progress · **Owner:** HaqSaathi · **Last reviewed:** 2026-12-12

> Note (spec 017): factual side questions (time, where, entitlement, documents, helpline, PHH, annexure, Antyodaya, head) are now handed to Saathi instead of answered in the chat. Off-topic, abuse, privacy, recall, repeat, help and undo stay in the chat.

## Goal
Mentors will use the app themselves, off-script, with real speech. Every messy-speech case below has a deterministic rule, a test or eval scenario that proves it, and a visible fallback. The LLM stays optional and only proposes.

## Acceptance criteria
### Utterance cleanup (shared, both flows)
- AC-1 Fillers (umm, uh, hmm, matlab, like, you know, basically, toh, arre, dekhiye, suniye …) are removed before matching. "accha / hmm / haan ji" count as yes only when they are the whole reply.
- AC-2 Self-corrections keep only what follows the last marker: "no wait", "sorry", "I mean", "nahi nahi", "galti se", "actually", "rather", "X no Y", "X nahi Y". "35, sorry 45" → 45; "female no male" → male.
- AC-3 Number words: Hindi 1–100 in both scripts and English compounds ("thirty two") become digits.
- AC-4 Rule-path input is capped at 500 characters.

### Ration-card conversation
- AC-5 he/she/wo/vo/uski/unka refer to the last-mentioned member, preferring a matching gender; "my wife… she is 32" sets her age.
- AC-6 Off-topic questions and abuse get one calm templated line, then the current question again.
- AC-7 "undo" reverses the last applied change.
- AC-8 A fact given for a different question than the one asked is still taken in.

### Scheme check voice
- AC-9 The option said last wins; a negated option is removed ("not married" → unmarried).
- AC-10 Two options said with no correction → "Did you mean X or Y?", nothing is recorded.
- AC-11 Voice commands: back, repeat, skip, start over (Hindi and English).
- AC-12 One sentence can answer several questions ("I'm a 45 year old widow from Bihar"), using strong signals only; the app reads back what it took.
- AC-13a A refusal ("I prefer not to answer", "नहीं बताना", "mat poocho") is checked before any field extraction and skips the current field like "pata nahi"; it is never parsed as data (no name "Answer"). Same in the scheme check.
- AC-13 Answers survive a page refresh (sessionStorage, validated on load).

### Speech capture
- AC-14 Listening stops by itself when the person stops speaking; nobody has to tap stop. It waits through pauses: 1.8 s after the last word while words are still coming, 3 s if the last word is a filler or connector ("aur…", "matlab…"); once the browser reports the end of speech or the words are final, 0.8 s (Easy mode 1.5 s). Repeated recogniser events with unchanged text don't extend the wait. 8 s with no speech, 20 s cap. (Sarvam: 1.8 s of measured silence.)
- AC-15 Up to 3 recognition alternatives are tried; the first that matches wins.
- AC-16 Any answer (tap, type, mic) stops the question being read.
- AC-17 Hearing nothing gives one spoken re-prompt, then the tap/type banner. The mic never stays stuck in "processing" (10 s watchdog).
- AC-18 Offline shows "Voice needs internet; you can still tap or type".

### Live AI and safety net
- AC-19 Server LLM timeout (6 s, no retry) is shorter than the browser's (8 s). The extract tool is forced.
- AC-20 A rejected key is cached for 5 minutes; the badge shows the key was rejected and the app runs on rules.
- AC-21 `/api/*` is rate-limited per IP; a 429 falls back to rules.
- AC-24 Stay on purpose: at the opening question, any request that isn't for a ration card ("mujhe ghar chahiye", "open a bank account") is refused politely and the ration card service is offered; a request to change an existing card (lost card, wrong name on card) gets its own refusal; "what can you do" explains the purpose. Mid-flow, requests for another service are refused and the current question is repeated; nothing is extracted from them.
- AC-30 Questions about the app itself, asked at any point, are answered in the chat and then the same question is asked again; nothing is extracted from them: how it works / who are you / is it official, will you submit or fill the form, is my data safe / what will you do with my information, how many questions are left, what documents will you take (the KB list, plus "I don't take documents, only check they're ready"), will you take an OTP or Aadhaar number. English "do" after a subject or verb ("will you do", "I do") is never the number two.
- AC-31 Context: a question addressed to the bot ("aap…", "you…" with a question word or "?") that is not about this app gets the scope reply ("I can only help with preparing your ration card application. You can ask me how this works, which documents you need, or whether your data is safe."), then the same question. Never a random answer; nothing is recorded. Works with no API key.
- AC-33 Live AI first: with an Anthropic key, every spoken or typed turn is read by Claude first. Claude's valid actions replace the rules' data actions and its side-question topic replaces the rules' topic; rule bookkeeping (go back, confirm review) and safety answers (OTP / Aadhaar number / bank details) stay. If Claude saw nothing, fails, times out or the key is rejected, the rules decide. Claude only classifies: every reply is still a template or KB text. Buttons never go to Claude.
- AC-34 Questions about the app, answered with no key in Hindi, Hinglish and English at any point, then the same question: what it is / how it works / services, will you submit, data safety, privacy (OTP, Aadhaar number, bank details), questions left, documents, what if I don't have a document, can I change an answer, what I get at the end, is it free, can I continue later, how to use the mic / can I type, which languages.
- AC-32 "What if I don't have <document>?" ("agar mere paas bank passbook nahi hai to kya karu", any stage) is answered from the KB: whether it is required and how to get it. Nothing is recorded. "Help" ("kya karu?") only matches short messages, so a full question isn't answered with usage tips; in Live AI mode such sentences go to the AI instead.
- AC-25 English and Hindi negation order: "X nahi" negates X (Hindi), "not X" negates X (English). "town not a village" is urban; "42 not 40" keeps 42; "Sunita nahi Sita" keeps Sita.
- AC-26 A correction of an earlier answer ("Patna district actually, not Gaya", "not Gaya, Patna") changes that answer only; its "no" is not taken as the answer to the current question.
- AC-27 A possessive between a number and a relation ("we are 5, my mother") is not a count of that relation.
- AC-28 At a name question, "I am 42" updates the applicant's age, and a reply about which children there are ("beta nahi hai, sirf ek beti hai") corrects the members list; neither is ever stored as a name.
- AC-29 A document status changed while another document is asked ("sorry, I do have the bank passbook") is acknowledged by name.
- AC-22 A React error boundary shows "Something went wrong — Start again"; a corrupt saved session is discarded.

### Proof
- AC-23 Utterance table test, scheme-check voice eval, eval scenarios S45+, and a seeded stress test (nothing throws, state always valid, ids never reused, no forbidden wording). Results reported exactly as run.
- AC-35 Any other service at the opening question (Aadhaar, PAN, passport, voter ID, pension…) gets "that service isn't available right now; only the ration card service is available", then the ration card question again with its two buttons.
