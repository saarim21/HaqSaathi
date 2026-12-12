# Spec 017: Saathi, the question-answering mascot

Status: done (2026-12-12). Real mic, phone location prompt and Maps on Android are manual checks. The ration-card chat only collects and guides; Saathi answers questions.

## Knowledge
- AC-1 Every Saathi answer is built from templates plus KB facts. Each fact has status, sourceId and lastVerified; unverified facts show "Needs official confirmation". No AI-written answers.
- AC-2 Ration-card topics: helpline, who helps fill the form, office hours, fees, what to bring, status check, rejected, nearest office, plus the earlier side topics (time, where, entitlement, documents, PHH, annexure, Antyodaya, head of family, next steps).
- AC-3 Ayushman Vay Vandana topics: who can get it, benefit, documents, how to enrol, where (hospital / CSC), visiting in person, status, rejected, helpline, fees.
- AC-4 No office addresses or timings that are not on an official page.

## Understanding
- AC-5 Questions in Hindi, Roman Hinglish, English and Devanagari-written English map to the right topic and scheme. Scheme comes from words ("ayushman", "70 saal", "बुज़ुर्ग"), else the screen; if still unclear Saathi asks which.
- AC-6 Unknown questions get "I don't know that yet", the relevant helpline and suggested questions.

## Location
- AC-7 "Near me" questions ask for location (button) or a district. Location is read only after a tap, kept in memory, never stored or sent to our server.
- AC-8 With location, the nearest district (by district HQ) is named with the right office type; "Open in Maps" and official locators are offered, with a note that Maps receives the location.

## Chat hand-off
- AC-9 In the ration-card chat, a question is not answered there: one line hands it to Saathi, Saathi opens with the answer, and the chat re-asks its question. Privacy warning, repeat, recall, off-topic/abuse, undo and help stay in the chat.

## Mascot
- AC-10 Saathi floats on every screen without covering the mic. States: idle, listening, thinking, speaking, confused, happy. Reduced motion turns animation off.
- AC-11 Saathi has its own mic and voice reply, never at the same time as the main mic; suggested-question chips per scheme.
