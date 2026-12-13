# 019 Saathi RAG: answers from a knowledge document (Aadhaar first)

Saathi answers questions phrased any way (voice, Hinglish, Devanagari, follow-ups) by retrieving passages from a knowledge document and, when an Anthropic key is set, letting Claude write the answer from those passages only.

## Knowledge document
- AC-1 The document is Markdown in `shared/kb/<topic>/<topic>.md` with frontmatter `title`, `sourceUrl`, `lastVerified`. A section may override with `Source:` / `Last verified:` lines. A section without a source is `unverified` and shows "Needs official confirmation".
- AC-2 A section may list `Questions:` (one per line, `- `). They are indexed for search only, never shown.

## Chunking
- AC-3 Split on `##` / `###` headings: one section = one chunk unless it exceeds ~400 tokens (~1600 chars); then split at paragraph / list boundaries, never inside a numbered list, repeating the last paragraph (≤ ~50 tokens) at the start of the next part.
- AC-4 Fragments under ~30 tokens (~120 chars) merge into the previous chunk under the same parent heading and source; a short real scenario keeps its own chunk.
- AC-5 Each chunk is indexed (BM25 and embedding) with its heading path as a prefix ("Aadhaar > Update > Name"); the displayed text has no prefix. Ids are stable slugs of the heading path plus part number.

## Index and retrieval
- AC-6 `npm run rag:build` writes `shared/kb/<topic>/index.json` (chunks, 384-dim vectors, document hash). A test fails when the document changed and the index was not rebuilt.
- AC-7 Retrieval = BM25 (k1 1.2, b 0.75; Hinglish/Devanagari → English synonyms from the topic lexicon) top 20 + vector cosine (multilingual-e5-small, local, no key) top 20, fused with Reciprocal Rank Fusion (k = 60); top 6 go on.
- AC-8 Follow-ups: a short question or one with a pointing word ("it", "that", "uska", "iske liye") is also searched together with the previous question; both rankings are fused.
- AC-9 Gate: no BM25 match and best cosine below the calibrated threshold → "not in my guide" (+ helpline), never a guess.
- AC-10 The embedding model loads lazily from the image; if it can't, retrieval is BM25-only (logged once). The app boots with zero env vars.

## Answers
- AC-11 Key set: Claude (`LLM_MODEL`) gets the top 6 chunks (numbered with ids), the last 3 Saathi turns and the question; it must call the `answer` tool `{answerable, answer, citations}`. It answers only from the chunks, in the interface language (hi/en), in short steps when useful.
- AC-12 The server rejects an answer whose citations aren't retrieved ids, or which contains a URL or a 6+ digit number not present in a cited chunk; then the best chunk is shown verbatim instead.
- AC-13 The bubble is labelled "AI answer from the Aadhaar guide" with chips for each cited section (source link, verification status).
- AC-14 No key, timeout (8 s), error or `answerable: false`: ration / pension questions use today's rule engine (spec 017); an Aadhaar question shows the best chunk verbatim with its source; nothing matched → "not in my guide".
- AC-15 `POST /api/saathi/ask` `{question ≤ 500, lang, history ≤ 3 × {q, a ≤ 1000}}` is rate-limited like the other LLM routes; questions, history and answers are never logged.
- AC-16 Frontmatter `guidance: <heading>; <heading>` marks sections that are instructions for the assistant (how to ask, what never to collect). They are never search results; they are added to Claude's instructions.
- AC-17 A section with no `Source:` line takes its first inline Markdown link as its source; with the document's `lastVerified` it is `verified`.
- AC-18 Retrieval eval (`tests/backend/rag-eval.test.ts`, real index and local model): 42 questions in English, Hinglish and Devanagari, each with its expected section. At least 95% have it in the top 3 and 90% first. Off-topic questions without the word Aadhaar never show an Aadhaar passage (no key: the passage is only for Aadhaar questions and their follow-ups).
- AC-19 Saathi's tabs are Aadhaar (first), Ration card, Ayushman Vay Vandana. The Aadhaar tab shows tap-to-ask Aadhaar examples (name wrong, change address, lost Aadhaar, update fee) and sends every question to the Aadhaar guide, even without the word "Aadhaar". Answers about a scheme switch back to that scheme's tab.
- AC-20 A second document, the ration card guide (`shared/kb/ration/ration.md`), has its own index. `/api/saathi/ask` takes `topic: 'aadhaar' | 'ration'` (default aadhaar) and searches only that document. On the Ration card tab every question searches the ration guide, key or not (like Aadhaar). With a key, Claude answers from it; if the guide doesn't cover the question, the rule engine's KB answer is shown. Without a key, the matching section is shown, except that a verified rule-engine answer wins over a section that matched on meaning only or is unverified. Ayushman Vay Vandana has no document and stays rules-only.
- AC-22 A word that appears in every section of a guide ("ration", "card") never makes a keyword match on its own.
- AC-23 A passage shown without a key shows only the table row(s) matching the question (plus the source link), not the whole table.
- AC-21 A section with a `Status: unverified` line is labelled "Needs official confirmation" even if it has a link (the Bihar procedure gap). The text above a document's first heading is never a search result. Ration retrieval eval: 24 questions (English, Hinglish, Devanagari), ≥95% in the top 3, ≥85% first; off-topic and Aadhaar questions match nothing in the ration guide.

## Not in scope
A vector database server, LangChain, rerankers, Aadhaar workflow screens, storing Aadhaar numbers.
