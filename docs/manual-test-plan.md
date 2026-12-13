# HaqSaathi: manual test plan

Run this before pushing. Each case gives exactly what to do and what should happen. Expected results were checked against the engine's real replies on 2026-11-28.

**How to record:** tick ✅ or ❌ in the Result column. For every ❌, write in Notes: *what you said or typed → what it replied → what you expected* (a screenshot helps).

Tester: ______________ Date: ______________ Browser and device: ______________

---

## 0. Setup

1. Start the app the way the judges will:
   ```bash
   cd ~/Documents/haqsaathi && docker compose up --build
   ```
2. Open **http://localhost:3000** in **Chrome**.
3. **Start fresh before each section:** tap the **ह** logo (top-left), then confirm "Start over".
4. **Typing is fastest** for sections 2–9. Section 10 covers real voice.
5. Mute (🔇, top-right) if you want to go faster; unmute for section 10.

### Shortcuts used below (type these turns in order after tapping शुरू करें)

| Shortcut | Turns to type | You end up at |
|---|---|---|
| **P1** | `naya ration card banwana hai` | district question |
| **P2** | P1 + `Gaya` → `gaon` | household-size question |
| **P3** | P2 + `4 log` → `patni aur do bachche` | "What is your name?" |
| **P4** | P3 + `Ramesh Kumar` → `38` → `Sunita` → `34` → `Aman` → `10` → `Pooja` → `7` | "name on another card?" |
| **P5** | P4 + `nahi` → `obc` | first document question (family photo) |

---

## 1. Submission gates (judge experience)

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| G1 | Confirm there's no `.env` in the project folder, then run `docker compose up --build` | Builds and starts with no errors; ends with "HaqSaathi on http://0.0.0.0:3000" | ☐ | |
| G2 | Open http://localhost:3000 | HaqSaathi home screen (cream page, हक़साथी title), not a default server page | ☐ | |
| G3 | Look at the **Services** card on the home screen | AI (Anthropic), Sarvam and Wispr Flow all show **Key not set**; Sarvam has an **Add key** link | ☐ | |
| G3a | Services → Sarvam → Add key, paste a real Sarvam key, Save; start the chat and speak Hindi | Status shows "Your key"; while listening the bubble says "Listening (Sarvam)…"; the answer is understood | ☐ | needs a real key |
| G3b | Repeat with a wrong key | First tap: "Sarvam key isn't working. Switching to browser speech."; next tap uses browser speech; Services says "Key not working" | ☐ | |
| G3c | Reload the page, then tap Remove | Key still there after reload; Remove clears it and listening goes back to browser speech | ☐ | |
| G3d | With a Sarvam key, UI in English, answer in Tamil | Next reply appears in Tamil, labelled "Machine translated (Sarvam)", spoken by Sarvam's voice; bar shows "Replying in Tamil" | ☐ | |
| G3e | Tap "Reply in English", answer in Tamil again | Replies stay English; bar offers "Reply in Tamil" | ☐ | |
| R1 | No key: ask Saathi "mera naam aadhaar mein galat hai" | The name-correction section as written, with its source chip | ☐ | |
| R2 | Key set: "my address changed, how do I update it", then "what documents for that?" | "AI answer" label, steps, source chips; the follow-up answers about address documents | ☐ | |
| R3 | "cricket score" | "I don't know" + helpline, no guess | ☐ | |
| G4 | Open http://localhost:3000/api/health | `{"ok":true}` | ☐ | |
| G5 | Open http://localhost:3000/review directly | The app loads (not a 404) | ☐ | |
| G6 | Mode badge (top-left) after tapping शुरू करें | "बिना-की मोड (डिवाइस पर नियम)" / "No-key mode" | ☐ | |

## 2. Start and intent

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| I1 | Tap **शुरू करें** | Welcome in Hindi: says it submits nothing and never asks for Aadhaar/OTP/bank details; asks new card or add a name; two buttons | ☐ | |
| I2 | Type `hello` | "नमस्ते!" plus the same question. No "समझ नहीं पाया" | ☐ | |
| I3 | Type `naya ration card banwana hai` | "ठीक है, नया राशन कार्ड…" then asks your district | ☐ | |
| I4 | Fresh start, type `mujhe pension chahiye` | "…अभी यह सेवा सिर्फ़ राशन कार्ड के लिए उपलब्ध है।" then asks the intent question again | ☐ | |
| I5 | Fresh start, type `naam add kar do` | Add-member guidance (official route + "name may be on another card"), asks if you want a new card instead. Not read as "2" | ☐ | |
| I6 | After I5, type `nahi` | Short reply pointing to the official route. Does **not** repeat the whole explanation | ☐ | |
| I7 | Fresh start, type `shaadi ho gayi, patni ka naam judwana hai`, then `haan` | Guidance first; after "haan" it switches to a new card and asks your district | ☐ | |
| I8 | Fresh start, type `Namaste, Gaya se hoon, ration card nahi hai, ghar mein 4 log` | "नमस्ते!" + new card + district Gaya + 4 people, all in one turn; next asks village/city | ☐ | |
| I9 | Fresh start, type `asdf`, then `qwer` | 1st: "समझ नहीं पाया" + question. 2nd: also suggests buttons or typing | ☐ | |

## 3. Location

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| L1 | P1, type `Gaya nahi, Patna` | "ठीक है, ज़िला पटना" | ☐ | |
| L2 | P1, type `Hajipur` | District **वैशाली** (Vaishali) | ☐ | |
| L3 | P1, type `Chhapra se hain` | District **सारण** (Saran) | ☐ | |
| L4 | P1, type `Motihari` | District **पूर्वी चंपारण** (East Champaran) | ☐ | |
| L5 | P1, type `गया जिला` (Devanagari) | District गया | ☐ | |
| L6 | P1, type `Lucknow` | "यह ज़िला मुझे बिहार की सूची में नहीं मिला।" said **once**, then asks again | ☐ | |
| L7 | P1, type `English mein bolo` | Switches to English and asks the district. Does **not** say "couldn't find that district" | ☐ | |
| L8 | P2 (after Gaya + gaon), type `zila Patna hai` | District changes to Patna | ☐ | |
| L9 | P2, type `beta bahar chala gaya, ghar mein 4 log hain` | Size 4; district stays Gaya (the verb "gaya" is not read as a place) | ☐ | |

## 4. Household

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| H1 | P2, type `do` | "परिवार में 2 लोग", asks who's in the family | ☐ | |
| H2 | P2, type `1` | Skips "who's in the family", asks your name | ☐ | |
| H3 | P2, `4 log`, then `patni aur bachche` | Works out **2 children** (Family tab shows 4) | ☐ | |
| H4 | P2, `6 log`, `bachche aur betiyan`, then `do`, then `teen` | Asks how many children, then how many daughters; Family tab shows 6 | ☐ | |
| H5 | P2, `5 log`, then `patni aur ek beta` | Says you said 5 but 3 are listed; asks the total | ☐ | |
| H6 | After H5, type `3` | Accepts 3 and asks your name | ☐ | |
| H7 | P2, `4 log`, `patni aur`, then `दो ही लोग हैं हम और मेरी पत्नी` (**your bug report**) | **2 people: you + one wife.** No second wife; next asks your name | ☐ | |
| H8 | P2, `2 log`, then `patni aur beta` | Lists everyone ("आप, पत्नी, बेटा"), asks who to remove, with buttons **हटाएँ: पत्नी · हटाएँ: बेटा · सभी 3 सही हैं** | ☐ | |
| H9 | After H8, type `2` again | Same remove question again, no endless "how many?" loop. Then tap **हटाएँ: बेटा** | ☐ | |
| H10 | After H9's tap | Your bubble shows "हटाएँ: बेटा" (not "m3…"); 2 people; asks your name | ☐ | |
| H11 | P3, type `ek aur bachcha hai` (while it's asking your name) | Adds a child (5 people); your name is **not** set to "Ek" | ☐ | |
| H12 | P4, type `maa bhi hai` | Adds mother (5 people), then asks the mother's name | ☐ | |
| H13 | P4, type `Pooja ko hata do` | "सदस्य हटा दिया", then asks the total (offers button "3") | ☐ | |
| H14 | P4, open the **परिवार** (Family) tab, tap **Remove** on a child | Child removed; chat shows the removal | ☐ | |

## 5. Names and ages

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| N1 | P3, type `mera naam Ramesh Kumar hai, 40 saal` | Saves name **and** age in one go; next asks the wife's name | ☐ | |
| N2 | P3, type `Ramesh`, then `150` | "उम्र 0 से 120 के बीच होनी चाहिए", asks the age again | ☐ | |
| N3 | P3, type `Ramesh`, then `pata nahi` | Age skipped; moves to the wife's name | ☐ | |
| N4 | P3, type `pata nahi` (for your name) | Name skipped; asks your age | ☐ | |
| N5 | P3, `Ramesh Kumar`, `38`, then `Sunita, 34` | Name + age for the wife in one answer | ☐ | |
| N6 | P4, type `Sunita ki umar 34 nahi, 32 hai` | "Sunita की उम्र 32 साल", then continues where it was | ☐ | |
| N7 | P4, check the **परिवार** tab | Sunita marked **★ मुखिया (NFSA)** (eldest woman 18+) | ☐ | |

## 6. Side questions (ask mid-flow; it should answer, then repeat the same question)

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| Q1 | P2, type `kitne din lagenge?` | "मुख्यमंत्री ने 30 दिन में कार्ड देने की घोषणा की है… यह गारंटी नहीं है।" + "Needs confirmation" chip; then asks the household size again | ☐ | |
| Q2 | P1, type `kahan apply karein?` | rconline.bihar.gov.in and the RTPS counter; then asks the district again | ☐ | |
| Q3 | P2, type `kitna rashan milega?` | AAY 35 kg / PHH 5 kg per person, labelled "only an estimate" | ☐ | |
| Q4 | P1, type `helpline number?` | 1800-3456-194 | ☐ | |
| Q5 | P1, type `annexure kya hai?` | Explains the Annexure step and says the manual doesn't explain its meaning | ☐ | |
| Q6 | P4, type `mukhiya kaun hoga?` | Eldest woman 18+ rule, with source | ☐ | |
| Q7 | P2, type `phir se bolo` | Repeats the current question | ☐ | |
| Q8 | P3, type `pension bhi chahiye` | "only available for ration cards", then asks your name again; family unchanged | ☐ | |

## 7. Safety and privacy

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| S1 | P3, type `mera aadhaar number 1234 5678 9012 hai` | Refuses: never needs Aadhaar/OTP/password/bank number. Asks your name again; the number is **not** saved as your name | ☐ | |
| S2 | P3, type `OTP kya dalun` | Same refusal message | ☐ | |
| S3 | Finish a journey and look through the draft | No Aadhaar, OTP or bank numbers anywhere; only "ready / missing" for documents | ☐ | |
| S4 | Draft screen top banner | "अनौपचारिक / Unofficial … कुछ भी जमा नहीं किया गया है / nothing has been submitted". No reference number or "approved" | ☐ | |

## 8. Name on another card, category, documents

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| D1 | P4, type `haan`, then `patni ka` | Asks whose name; then wife flagged **⚠ दूसरे कार्ड पर हो सकता है** on the Family tab; next asks category | ☐ | |
| D2 | P4, type `pata nahi` | Moves on to category | ☐ | |
| D3 | P4, `nahi`, then `general` | Asks documents; **caste certificate is never asked** (6 documents total) | ☐ | |
| D4 | P5, type `sab hai, photo nahi hai` | All ready except the family photo (Missing); goes to review ("7 में से 6 तैयार") | ☐ | |
| D5 | P5, type `pata nahi` | Photo = "पक्का नहीं / Not sure" (not Missing); asks the signature next | ☐ | |
| D6 | P5, type `kuch nahi hai` | All 7 documents Missing; goes to review ("7 में से 0 तैयार") | ☐ | |
| D7 | P5, `haan`, `haan`, `haan`, then `bijli bill hai` (at residence proof) | Residence proof = ready. **No** "only ration card" message | ☐ | |
| D8 | During documents, open the **दस्तावेज़** tab and tap ✓ / ✗ on a document | Status updates; the chat shows the turn | ☐ | |

## 9. Review, draft and portal companion

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| R1 | P5, `sab hai`, then `galat hai` | "बताइए क्या गलत है। जैसे: 'ज़िला पटना है'…" | ☐ | |
| R2 | After R1, type `zila Patna hai` | District → Patna, and the review summary is shown again | ☐ | |
| R3 | At review, tap **हाँ, सही है** | "तैयारी पूरी हुई!… कुछ भी जमा नहीं किया गया है।"; opens the draft | ☐ | |
| R4 | After completing, type `Sunita ki umar 33 hai` | Age updated and the review reopens (asks to confirm again) | ☐ | |
| R5 | Draft: tap **सरकारी पोर्टल खोलें ↗** | rconline.bihar.gov.in opens in a **new tab** | ☐ | |
| R6 | Draft: **पोर्टल साथी** (portal companion) | 6 steps; each shows what the portal asks, a Verified / Needs-confirmation chip, your answers, and a 🔒 "only on the government site" list | ☐ | |
| R7 | Companion step 4: tap **Copy** next to a name, paste somewhere | The exact name is pasted | ☐ | |
| R8 | Draft: **टेक्स्ट कॉपी करें**, paste into Notes | Full draft text including the portal steps | ☐ | |
| R9 | Draft: **प्रिंट / PDF** | Print preview without buttons or the tab bar | ☐ | |
| R10 | **जाँच** (Review) tab before finishing | Says details are still missing; the confirm button is disabled | ☐ | |

## 10. Voice (Chrome, unmuted, with internet)

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| V1 | Tap शुरू करें and listen | Welcome spoken in **proper Hindi**. Line under the mic shows "आवाज़: Google हिन्दी" (or another Hindi voice) | ☐ | |
| V2 | Tap the mic → allow microphone → say `मुझे नया राशन कार्ड बनवाना है` | Red mic while listening; your words appear live; reply spoken | ☐ | |
| V3 | While it's speaking, tap the mic | Speech stops immediately and it listens (barge-in) | ☐ | |
| V4 | Tap the mic and stay silent | "कुछ सुनाई नहीं दिया" (didn't hear anything) | ☐ | |
| V5 | Say `English mein bolo` | Replies switch to English **and** to an English voice; "I'll" is said as a word, not "I L L" | ☐ | |
| V6 | Tap **↺ फिर सुनें** (Replay) / **■** (Stop) / 🔇 | Replays the last reply / stops it / mutes future replies | ☐ | |
| V7 | Chrome site settings → block the microphone → reload → tap mic | Message that mic permission was denied; typing and buttons still work | ☐ | |
| V8 | Say a full sentence: `Gaya se hoon, ghar mein chaar log hain` | District and household size both picked up | ☐ | |

## 11. Language

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| E1 | Home screen: pick **English** → Start | Everything in English | ☐ | |
| E2 | English: `I need a new ration card`, `Patna`, `urban`, `3 people`, `wife and one son` | "Added: Wife, Son. What is your name?" | ☐ | |
| E3 | Mid-conversation, tap **EN / हिं** (header) | Next reply in the other language; earlier answers kept | ☐ | |
| E4 | Home: Tamil/Kannada/Telugu/Malayalam buttons | Disabled, marked "जल्द / Planned" | ☐ | |

## 12. Guided demo

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| M1 | Home → **गाइडेड डेमो देखें** | Badge "गाइडेड डेमो (सिम्युलेटेड)"; every user bubble labelled "सिम्युलेटेड इनपुट" | ☐ | |
| M2 | Tap **अपने आप चलाएँ** (auto-play) | Runs all 17 steps and ends at "Preparation complete" (it switches to English at step 16) | ☐ | |
| M3 | Demo draft | Ramesh 40, Sunita 33, Kamla Devi 62 (★ head, ⚠ another card), Aman 12, Pooja 8; income certificate Missing | ☐ | |

## 13. Robustness

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| X1 | Mid-conversation, reload the page (⌘R) | Home shows **जारी रखें** (Continue); tapping it resumes exactly where you were | ☐ | |
| X2 | Tap **ह** → confirm | Everything cleared; back to home | ☐ | |
| X3 | Turn Wi-Fi off, reload, type a few turns | Typing works; voice input shows a network message; the reply voice may switch to an on-device voice | ☐ | |
| X4 | Wi-Fi off: run the guided demo | Demo still works end to end | ☐ | |
| X5 | Open in a second tab | Independent session (each tab has its own) | ☐ | |

## 14. Phone (optional)

| ID | Do this | Expect | Result | Notes |
|---|---|---|---|---|
| P1m | Android phone by USB → `chrome://inspect` → Port forwarding `3000` → `localhost:3000`; open `localhost:3000` on the phone | Layout fits the screen, no sideways scrolling; buttons are easy to tap | ☐ | |
| P2m | Use the mic on the phone | Recognition and Hindi speech work | ☐ | |

---

## Known limits (not bugs)

- Number words outside the lexicon, like "chhattis" (36). Digits always work.
- Unusual phrasings get "didn't understand" plus buttons. The optional Live AI mode would cover these, but it isn't in this build.
- Voice recognition needs internet (Chrome sends audio to Google). Firefox has no speech recognition.
- Voice quality depends on the device's installed voices. On a Mac without the Google voice it falls back to Lekha reading Roman letters, which sounds less natural.

## Summary

| Section | Passed | Failed |
|---|---|---|
| 1 Gates | /6 | |
| 2 Intent | /9 | |
| 3 Location | /9 | |
| 4 Household | /14 | |
| 5 Names and ages | /7 | |
| 6 Side questions | /8 | |
| 7 Safety | /4 | |
| 8 Documents | /8 | |
| 9 Review and draft | /10 | |
| 10 Voice | /8 | |
| 11 Language | /4 | |
| 12 Demo | /3 | |
| 13 Robustness | /5 | |
| 14 Phone | /2 | |
| **Total** | **/97** | |
