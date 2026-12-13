// Spec 015 AC-23: seeded stress test. Random off-script turns through both flows must never
// throw, never break state invariants, and never produce forbidden wording.
import { describe, expect, it } from 'vitest';
import { SessionState, buildDraft, createSession, dispatch, draftToShortText, startSession, type Language } from '@shared/engine';
import { DONT_KNOW, evaluateAll, extraAnswers, matchDetailed, nextField, parseSavedAnswers, questionFor, type Answers } from '@shared/eligibility';
import { explainScheme, explanationSpeech } from '@shared/eligibility/explain';

const FRAGMENTS = [
  'naya ration card', 'naam judwana hai', 'Gaya', 'Patna nahi Gaya', 'Motihari', 'gaon', 'shahar', 'town', 'village',
  '4 log', 'do', 'teen nahi chaar', '3, I mean 5', 'thirty two', 'चार लोग', 'पत्नी और दो बच्चे', 'patni aur bachche', 'maa', 'beta', 'beti',
  'Ramesh Kumar', 'Sunita', 'uski umar 34', 'she is 30', 'he is 12', 'wo 70 saal ki hain', 'mera naam Pooja hai', '38 saal',
  'haan', 'nahi', 'pata nahi', 'umm', 'accha', 'hmm', 'no wait', 'sorry', 'galti se', 'undo', 'wapas', 'pichla galat hai',
  'kitne din lagenge', 'kahan apply kare', 'documents kya chahiye', 'helpline', 'cricket score', 'bakwas', 'stupid app',
  'English mein bolo', 'hindi mein', 'mera aadhaar 1234 5678 9012', 'otp 4321', 'obc', 'sc', 'general', 'sab hai', 'photo nahi hai',
  'beta ko hata do', 'm2 hatao', 'ration card pehle se hai', '', '   ', '…', '?!', '0', '-5', '999', '१२३', 'female no male', 'not married',
  'I am a 45 year old widow from Bihar', 'farmer', 'student hoon', 'BPL card hai', 'income 5000', 'saadhe teen hazaar', 'repeat', 'back', 'start over',
];
const FORBIDDEN = [/you are eligible/i, /आप पात्र हैं/, /successfully submitted/i, /application (has been )?submitted/i, /reference (no|number)/i, /approved/i];

function rng(seed: number) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const pick = <T,>(r: () => number, xs: T[]) => xs[Math.floor(r() * xs.length)];
const utterance = (r: () => number) => Array.from({ length: 1 + Math.floor(r() * 3) }, () => pick(r, FRAGMENTS)).join(' ');

describe.each([1, 2, 3, 4, 5])('stress, seed %i', (seed) => {
  it('ration-card engine: 500 random turns', () => {
    const r = rng(seed);
    const lang: Language = seed % 2 ? 'hi' : 'en';
    let now = 1_700_000_000_000;
    let { state } = startSession(createSession({ sessionId: `fuzz${seed}`, language: lang, mode: 'nokey', now }));
    // ids are never reused: a member id we have not seen before must be higher than every id seen so far.
    let seen = new Set<string>(); let maxN = 0;
    for (let i = 0; i < 500; i++) {
      const text = utterance(r);
      const res = dispatch(state, { text, source: pick(r, ['typed', 'voice', 'button'] as const) }, { now: (now += 1000) });
      state = res.state;
      expect(SessionState.safeParse(state).success, `invalid state after "${text}"`).toBe(true);
      for (const m of state.members) {
        if (seen.has(m.id)) continue;
        const n = Number(m.id.slice(1));
        expect(n, `id ${m.id} reused after "${text}"`).toBeGreaterThan(maxN);
        maxN = n; seen.add(m.id);
      }
      for (const f of FORBIDDEN) expect(res.response.text, `"${text}"`).not.toMatch(f);
      expect(JSON.stringify(state)).not.toMatch(/1234\s?5678|4321/); // never store Aadhaar/OTP digits
      if (state.stage === 'complete') {
        const short = draftToShortText(buildDraft(state, now), lang);
        for (const f of FORBIDDEN) expect(short).not.toMatch(f);
        expect(short).not.toMatch(/\d{4}\s?\d{4}\s?\d{4}/);
      }
      if (state.stage === 'complete' || r() < 0.01) { ({ state } = startSession(createSession({ sessionId: `fuzz${seed}-${i}`, language: lang, mode: 'nokey', now }))); seen = new Set(); maxN = 0; }
    }
  });

  it('scheme check: 500 random answers', () => {
    const r = rng(seed * 7);
    let answers: Answers = {};
    for (let i = 0; i < 500; i++) {
      const field = nextField(answers);
      if (!field) { answers = {}; continue; }
      const text = utterance(r);
      const m = matchDetailed(field, text);
      const extra = extraAnswers(text, answers, field);
      if (m.kind === 'value') answers = { ...answers, ...extra, [field]: m.value };
      else if (m.kind === 'unsure') answers = { ...answers, ...extra, [field]: null };
      else if (m.kind === 'command' && m.command === 'restart') answers = {};
      expect(parseSavedAnswers(JSON.parse(JSON.stringify(answers))), `answers invalid after "${text}"`).not.toBeNull();
      expect(questionFor(field).text.en.length).toBeGreaterThan(0);
      for (const res of evaluateAll(answers)) {
        for (const lang of ['hi', 'en'] as const) {
          const speech = explanationSpeech(res.scheme.name[lang], explainScheme(res, answers, lang), lang, res.outcome);
          for (const f of FORBIDDEN) expect(speech).not.toMatch(f);
        }
      }
    }
    expect(DONT_KNOW.en).toBeTruthy();
  });
});
