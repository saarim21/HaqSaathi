import { afterAll, describe, it, expect } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { answerQuestion, type Intent, type Scheme } from '@shared/assistant';
import { converse } from '../helpers/run';
import { SCENARIOS, type Expect } from './scenarios';
import type { EngineResponse, SessionState } from '@shared/engine';

type Result = { id: string; title: string; area: string; status: 'pass' | 'fail' | 'not run'; detail: string };
const results: Result[] = [];

function check(e: Expect, s: SessionState, r: EngineResponse[]): string[] {
  const errs: string[] = [];
  const eq = (label: string, got: unknown, want: unknown) => { if (want !== undefined && JSON.stringify(got) !== JSON.stringify(want)) errs.push(`${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  eq('workflow', s.workflow, e.workflow);
  eq('district', s.location.district, e.district);
  eq('areaType', s.location.areaType, e.areaType);
  eq('householdSize', s.householdSize, e.householdSize);
  eq('stage', s.stage, e.stage);
  if (e.pending !== undefined) eq('pending', s.pending?.questionId ?? null, e.pending);
  eq('language', s.language, e.language);
  eq('category', s.declared.category, e.category);
  eq('otherCard', s.declared.otherCard, e.otherCard);
  eq('memberCount', s.members.length, e.memberCount);
  eq('memberIds', s.members.map((m) => m.id), e.memberIds);
  e.members?.forEach((want, i) => {
    const got = s.members[i];
    if (!got) { errs.push(`member[${i}] missing`); return; }
    for (const [k, v] of Object.entries(want)) eq(`member[${i}].${k}`, (got as Record<string, unknown>)[k], v);
  });
  for (const [k, v] of Object.entries(e.docs ?? {})) eq(`doc ${k}`, s.documents[k], v);
  for (const k of e.docsAbsent ?? []) if (s.documents[k]) errs.push(`doc ${k} should not be required/set`);
  for (const k of e.unresolvedKinds ?? []) if (!s.unresolved.some((d) => d.kind === k)) errs.push(`missing dependency ${k}`);
  if (e.minCorrections !== undefined && s.corrections.length < e.minCorrections) errs.push(`corrections ${s.corrections.length} < ${e.minCorrections}`);
  const last = r[r.length - 1].text;
  for (const x of e.lastIncludes ?? []) if (!last.includes(x)) errs.push(`last response lacks "${x}"`);
  for (const x of e.lastExcludes ?? []) if (last.includes(x)) errs.push(`last response contains "${x}"`);
  const c = e.check?.(s, r);
  if (c) errs.push(c);
  return errs;
}

const keys = { anthropic: false, sarvam: false }; // eval runs offline with no keys: live-provider scenarios are reported "not run"

describe('evaluation scenarios', () => {
  for (const sc of SCENARIOS) {
    if (sc.live && !keys[sc.live]) {
      it.skip(`${sc.id} ${sc.title} (needs ${sc.live} key)`, () => {});
      results.push({ id: sc.id, title: sc.title, area: sc.area, status: 'not run', detail: `needs ${sc.live} key / adapter` });
      continue;
    }
    it(`${sc.id} ${sc.title}`, () => {
      const { state, responses } = converse(sc.turns, sc.language ?? 'hi');
      const errs = check(sc.expect, state, responses);
      results.push({ id: sc.id, title: sc.title, area: sc.area, status: errs.length ? 'fail' : 'pass', detail: errs.join('; ') });
      expect(errs).toEqual([]);
    });
  }
});

// Saathi Q&A (spec 017): free questions → expected intent and scheme, answered from the KB.
const SAATHI: Array<[string, 'hi' | 'en', Scheme | undefined, Intent | null, Scheme | null]> = [
  ['helpline number kya hai', 'hi', 'ration', 'helpline', 'ration'],
  ['form bharne mein kaun madad karega', 'hi', 'ration', 'help_fill', 'ration'],
  ['मेरे पास कौन सा ऑफिस है', 'hi', 'ration', 'nearest', 'ration'],
  ['office kitne baje khulta hai', 'hi', 'ration', 'office_hours', 'ration'],
  ['kya koi fees lagti hai', 'hi', 'ration', 'fees', 'ration'],
  ['kya lekar jaun', 'hi', 'ration', 'what_to_bring', 'ration'],
  ['application ka status kaise dekhe', 'hi', 'ration', 'status', 'ration'],
  ['reject ho gaya to kya kare', 'hi', 'ration', 'rejected', 'ration'],
  ['mera ration app kya hai', 'hi', undefined, 'mera_ration', 'ration'],
  ['Can I get my ration in another state?', 'en', undefined, 'onorc', 'ration'],
  ['ayushman card kaise banega', 'hi', undefined, 'how', 'vayvandana'],
  ['70 saal walon ka health card kisko milega', 'hi', undefined, 'who', 'vayvandana'],
  ['paas ka aspatal kahan hai', 'hi', undefined, 'nearest', 'vayvandana'],
  ['Do I need an appointment for Ayushman?', 'en', undefined, 'visit', 'vayvandana'],
  ['How do I check my Ayushman card status?', 'en', undefined, 'status', 'vayvandana'],
  ['What if the Ayushman card is not made?', 'en', undefined, 'rejected', 'vayvandana'],
  ['status kaise dekhe', 'hi', undefined, 'status', null],
  ['tell me a joke', 'en', 'ration', null, 'ration'],
];
const saathiRows: string[] = [];
let saathiPass = 0;
describe('Saathi Q&A scenarios', () => {
  SAATHI.forEach(([q, lang, scheme, intent, wantScheme], i) => it(`Q${i + 1} ${q}`, () => {
    const a = answerQuestion(q, { lang, scheme });
    const ok = a.intent === intent && a.scheme === wantScheme && (a.known ? a.text.length > 0 : true);
    if (ok) saathiPass++;
    saathiRows.push(`| Q${i + 1} | ${q} | ${intent ?? 'unknown → helpline'} / ${wantScheme ?? 'asks which'} | ${ok ? '✅ pass' : `❌ fail (${a.intent}/${a.scheme})`} |`);
    expect(ok).toBe(true);
  }));
});

afterAll(() => {
  const ran = results.filter((r) => r.status !== 'not run');
  const pass = ran.filter((r) => r.status === 'pass').length;
  const order = (id: string) => SCENARIOS.findIndex((s) => s.id === id);
  const rows = [...results].sort((a, b) => order(a.id) - order(b.id))
    .map((r) => `| ${r.id} | ${r.area} | ${r.title} | ${r.status === 'pass' ? '✅ pass' : r.status === 'fail' ? '❌ fail' : '⏸ not run'} | ${r.detail.replace(/\|/g, '\\|') || ''} |`);
  const md = [
    '# HaqSaathi evaluation report',
    '',
    `Generated by \`npm run eval\` on ${new Date().toISOString().slice(0, 10)}. Results are exactly as run; nothing is hand-edited.`,
    '',
    `**Rule engine (no-key mode): ${pass}/${ran.length} passed.** Live-provider scenarios without keys: ${results.length - ran.length} not run.`,
    '',
    'Each scenario feeds typed or simulated utterances through the same `dispatch()` the app uses, then checks the resulting state and the last response.',
    '',
    '| ID | Area | Scenario | Result | Detail |',
    '|---|---|---|---|---|',
    ...rows,
    '',
    `## Saathi Q&A (spec 017): ${saathiPass}/${SAATHI.length} passed`,
    '',
    'Free questions sent to `answerQuestion()`; checks the understood intent and scheme. Answers are KB facts only.',
    '',
    '| ID | Question | Expected intent / scheme | Result |',
    '|---|---|---|---|',
    ...saathiRows,
    '',
  ].join('\n');
  mkdirSync('docs', { recursive: true });
  writeFileSync('docs/eval-report.md', md);
});
