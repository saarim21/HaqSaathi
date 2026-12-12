# Spec 017: Saathi, the question-answering mascot

Status: done (2026-12-12). Real mic is a manual check. Location (GPS, Maps) was removed on 2026-12-12. The ration-card chat only collects and guides; Saathi answers questions.

## Knowledge
- AC-1 Every Saathi answer is built from templates plus KB facts. Each fact has status, sourceId and lastVerified; unverified facts show "Needs official confirmation". No AI-written answers.
- AC-2 Ration-card topics: helpline, who helps fill the form, office hours, fees, what to bring, status check, rejected, nearest office, plus the earlier side topics (time, where, entitlement, documents, PHH, annexure, Antyodaya, head of family, next steps).
- AC-2a From the NFSA "FAQ for Mera Ration 2.0 App" (official, read 2026-12-12): Mera Ration app (what, who, features), One Nation One Ration Card (any ration shop in the country), checking monthly entitlement in the app (added to the entitlement answer), filing and tracking a grievance in the app (added to the helpline answer). Only what the PDF says; no helpline number from it.
- AC-3 Ayushman Vay Vandana topics: who can get it, benefit, documents, how to enrol, where (hospital / CSC), visiting in person, status, rejected, helpline, fees.
- AC-4 No office addresses or timings that are not on an official page.
- AC-4a An answer that says "ask the helpline" includes the number (1800-3456-194 ration, 14555 Ayushman); a ration answer that says "apply online" includes rconline.bihar.gov.in and an "Open official site" button. Both come from the KB.

## Understanding
- AC-5 Questions in Hindi, Roman Hinglish, English and Devanagari-written English map to the right topic and scheme. Scheme comes from words ("ayushman", "70 saal", "बुज़ुर्ग"), else the screen; if still unclear Saathi asks which.
- AC-6 Unknown questions get "I don't know that yet", the relevant helpline and suggested questions.

## Near me (no location, no suggested chip)
- AC-7 No suggested question mentions "near me". Typed "near me" questions get the office type from the KB (block RTPS counter / CSC; empanelled-hospital finder for Ayushman). No location is read.
- AC-8 If the user names a Bihar district, or the chat already knows it, the answer says "For <district> district".

## Chat hand-off
- AC-9 In the ration-card chat, a question is not answered there: one line hands it to Saathi, Saathi opens with the answer, and the chat re-asks its question. Privacy warning, repeat, recall, off-topic/abuse, undo and help stay in the chat.

## Mascot
- AC-10 Saathi floats on every screen without covering the mic. States: idle, listening, thinking, speaking, confused, happy. Reduced motion turns animation off.
- AC-11 Saathi has its own mic and voice reply, never at the same time as the main mic; suggested-question chips per scheme.
