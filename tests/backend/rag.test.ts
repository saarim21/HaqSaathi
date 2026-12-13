// Spec 019: chunking, BM25 + RRF, follow-ups, gate, grounding check, /api/saathi/ask. No network, no model.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import Fastify from 'fastify';
import { Writable } from 'node:stream';
import { chunkDoc } from '../../backend/src/features/rag/chunk';
import { buildBm25, rrf, tokenize } from '../../backend/src/features/rag/bm25';
import { grounded } from '../../backend/src/features/rag/answer';

const DOC = readFileSync(path.join(__dirname, 'fixtures/rag-doc.md'), 'utf8');
const chunks = chunkDoc(DOC);
const byHead = (h: string) => chunks.find((c) => c.headingPath.at(-1) === h)!;

describe('chunking (AC-1..5)', () => {
  it('one chunk per section, heading path kept, prefix only in the index text', () => {
    const c = byHead('Name is wrong');
    expect(c.headingPath).toEqual(['Aadhaar', 'Update', 'Name is wrong']);
    expect(c.text.startsWith('If your name')).toBe(true);
    expect(c.indexText.startsWith('Aadhaar > Update > Name is wrong:')).toBe(true);
    expect(c.id).toBe('update-name-is-wrong');
  });
  it('"Questions:" are searchable but not shown', () => {
    const c = byHead('Name is wrong');
    expect(c.indexText).toContain('naam galat hai');
    expect(c.text).not.toContain('naam galat hai');
    expect(c.text).not.toContain('Questions:');
  });
  it('numbered list stays whole', () => {
    expect(byHead('Name is wrong').text).toContain('1. Find a centre near you.\n2. Fill the correction form.\n3. Give your fingerprint.');
  });
  it('source / last verified: inherited, overridden per section, unverified without them', () => {
    expect(byHead('Name is wrong')).toMatchObject({ sourceUrl: 'https://uidai.gov.in/', status: 'verified', lastVerified: '2026-12-01' });
    const dob = chunks.find((c) => c.text.includes('Date of birth can be changed'))!;
    expect(dob.text).not.toContain('Source:');
    expect(chunkDoc('# T\n\n## A\n\n' + 'x '.repeat(300)).every((c) => c.status === 'unverified')).toBe(true);
  });
  it('AC-16/17: guidance sections are marked; inline link is the source when no Source: line', () => {
    const md = '---\ntitle: T\nlastVerified: 2026-12-13\nguidance: Rules\n---\n## Rules\n\nNever ask for numbers. ' + 'x '.repeat(80) + '\n\n## Fee\n\nIt costs a little; see [the page](https://uidai.gov.in/fees). ' + 'y '.repeat(80);
    const [rules, fee] = chunkDoc(md);
    expect(rules.guidance).toBe(true);
    expect(fee.guidance).toBeUndefined();
    expect(fee).toMatchObject({ sourceUrl: 'https://uidai.gov.in/fees', status: 'verified', lastVerified: '2026-12-13' });
  });
  it('short sections merge into the previous chunk under the same parent', () => {
    const cs = chunkDoc('# T\n\n## P\n\n### A\n\n' + 'a '.repeat(100) + '\n\n### B\n\nTiny.\n\n## Q\n\nOther parent.');
    expect(cs.map((c) => c.headingPath.at(-1))).toEqual(['A', 'Q']); // "Tiny." joins A; Q has a different parent
    expect(cs[0].text).toContain('**B**\nTiny.');
    expect(byHead('Address change').text).not.toContain('Name'); // a short real scenario keeps its own chunk
    expect(byHead('Date of birth').sourceUrl).toBe('https://uidai.gov.in/dob');
  });
  it('long sections split under ~1600 chars at paragraph boundaries, with overlap', () => {
    const paras = Array.from({ length: 12 }, (_, i) => `Paragraph ${i} ` + 'word '.repeat(30)).join('\n\n');
    const cs = chunkDoc(`# T\n\n## Long\n\n${paras}`);
    expect(cs.length).toBeGreaterThan(1);
    expect(cs.every((c) => c.text.length <= 1600)).toBe(true);
    expect(new Set(cs.map((c) => c.id)).size).toBe(cs.length);
    const lastOfFirst = cs[0].text.split('\n\n').at(-1)!;
    expect(cs[1].text.startsWith(lastOfFirst)).toBe(true);
  });
});

describe('BM25 + synonyms + RRF (AC-7)', () => {
  const bm = buildBm25(chunks.map((c) => c.indexText));
  const top = (q: string) => chunks[bm.search(q)[0]?.i]?.headingPath.at(-1);
  it('Hinglish and Devanagari reach the English section', () => {
    expect(top('mera naam galat chhap gaya')).toBe('Name is wrong');
    expect(top('आधार में पता कैसे बदलें')).toBe('Address change');
    expect(top('janm tithi badalni hai')).toBe('Date of birth');
  });
  it('stopwords alone match nothing', () => {
    expect(bm.search('how do I do it')).toEqual([]);
    expect(tokenize('Mera address hai')).toContain('address');
  });
  it('RRF rewards agreement between rankings', () => {
    expect(rrf([[1, 2, 3], [2, 1, 3], [2, 3]]).map((x) => x.i)).toEqual([2, 3, 1]); // 3 is in all three rankings
  });
});

describe('grounding check (AC-12)', () => {
  const ids = [byHead('Name is wrong').id];
  it('accepts numbers and URLs present in the cited section', () => {
    expect(grounded('Fee is 50 rupees. Call 1947.', ids, chunks)).toBe(true);
    expect(grounded('Update it on myaadhaar.uidai.gov.in.', [byHead('Address change').id], chunks)).toBe(true);
  });
  it('rejects invented numbers, URLs, or citations that were not retrieved', () => {
    expect(grounded('Call 1800-300-1947', ids, chunks)).toBe(false);
    expect(grounded('Go to www.fake-aadhaar.com', ids, chunks)).toBe(false);
    expect(grounded('ok', ['made-up-id'], chunks)).toBe(false);
    expect(grounded('ok', [], chunks)).toBe(false);
  });
});

describe('retrieve (AC-8, AC-9) and /api/saathi/ask (AC-11..15)', () => {
  let R: typeof import('../../backend/src/features/rag/retrieve');
  let A: typeof import('../../backend/src/features/rag/answer');
  let app: ReturnType<typeof Fastify>; let logs = '';
  beforeAll(async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'rag-'));
    mkdirSync(path.join(dir, 'aadhaar'));
    writeFileSync(path.join(dir, 'aadhaar', 'index.json'), JSON.stringify({ topic: 'aadhaar', docHash: 'x', model: 'none', chunks: chunks.map((c) => ({ ...c, vector: null })) }));
    process.env.RAG_KB_DIR = dir;
    vi.doMock('../../backend/src/features/rag/embed', () => ({ embed: async () => null, loadModel: async () => null, MODEL_ID: 'test', MODEL_DIR: dir }));
    R = await import('../../backend/src/features/rag/retrieve');
    A = await import('../../backend/src/features/rag/answer');
    const { ragRoutes } = await import('../../backend/src/features/rag/route');
    const stream = new Writable({ write(c, _e, cb) { logs += c.toString(); cb(); } });
    app = Fastify({ logger: { level: 'info', stream }, disableRequestLogging: true });
    ragRoutes(app);
  });
  afterEach(() => { vi.restoreAllMocks(); logs = ''; });

  it('follow-up is searched with the previous question', async () => {
    expect(R.isFollowUp('and the fee for that?')).toBe(true);
    expect(R.isFollowUp('how do I change my address on aadhaar')).toBe(false);
    const r = await R.retrieve('what about the fee for that', 'mera naam galat hai');
    expect(r.hits[0].chunk.headingPath.at(-1)).toBe('Name is wrong');
    expect(r.vectorUsed).toBe(false);
  });
  it('off-topic question → no hits (gate)', async () => {
    expect((await R.retrieve('cricket score today', null)).hits).toEqual([]);
  });

  const ask = (body: object) => app.inject({ method: 'POST', url: '/api/saathi/ask', payload: body });
  it('no key → best section verbatim with its source', async () => {
    const r = (await ask({ question: 'naam galat hai', lang: 'hi' })).json();
    expect(r).toMatchObject({ status: 'ok', mode: 'passage', citations: [{ id: 'update-name-is-wrong', status: 'verified', sourceUrl: 'https://uidai.gov.in/' }] });
    expect(r.text).toContain('enrolment centre');
  });
  it('nothing matched → mode none', async () => {
    expect((await ask({ question: 'cricket score', lang: 'en' })).json()).toEqual({ status: 'ok', mode: 'none' });
  });
  it('grounded Claude answer → rag with citations', async () => {
    vi.spyOn(A, 'generate').mockResolvedValue({ status: 'ok', answerable: true, answer: 'Go to a centre. Fee 50 rupees.', citations: ['update-name-is-wrong'] });
    expect((await ask({ question: 'my name is wrong', lang: 'en' })).json()).toMatchObject({ mode: 'rag', text: 'Go to a centre. Fee 50 rupees.', citations: [{ id: 'update-name-is-wrong' }] });
  });
  it('ungrounded Claude answer → verbatim passage instead', async () => {
    vi.spyOn(A, 'generate').mockResolvedValue({ status: 'ok', answerable: true, answer: 'Call 1800-123-4567', citations: ['update-name-is-wrong'] });
    expect((await ask({ question: 'my name is wrong', lang: 'en' })).json()).toMatchObject({ mode: 'passage' });
  });
  it('Claude says not answerable → mode none (rule engine decides)', async () => {
    vi.spyOn(A, 'generate').mockResolvedValue({ status: 'ok', answerable: false, answer: '', citations: [] });
    expect((await ask({ question: 'my name is wrong', lang: 'en' })).json()).toEqual({ status: 'ok', mode: 'none' });
  });
  it('bad input → 400; question never logged', async () => {
    expect((await ask({ question: '', lang: 'en' })).statusCode).toBe(400);
    expect((await ask({ question: 'x', lang: 'ta' })).statusCode).toBe(400);
    vi.spyOn(A, 'generate').mockResolvedValue({ status: 'error', reason: 'timeout' });
    await ask({ question: 'secret question about my name being wrong', lang: 'en' });
    expect(logs).toContain('timeout');
    expect(logs).not.toContain('secret question');
  });
});

describe('committed index is up to date (AC-6)', async () => {
  const { existsSync } = await import('node:fs');
  const { docHash } = await import('../../backend/src/features/rag/chunk');
  const doc = path.resolve('shared/kb/aadhaar/aadhaar.md');
  it.skipIf(!existsSync(doc))('index.json matches aadhaar.md (run npm run rag:build)', () => {
    const idx = JSON.parse(readFileSync(path.resolve('shared/kb/aadhaar/index.json'), 'utf8'));
    expect(idx.docHash).toBe(docHash(readFileSync(doc, 'utf8')));
    expect(idx.model).not.toBe('none');
  });
});

describe('ration guide (spec 019 AC-21)', () => {
  it('"Status: unverified" marks a linked section unverified; the intro is never a search result', async () => {
    const md = '---\ntitle: T\nlastVerified: 2026-12-13\n---\n# T\n\nIntro text about this document only, long enough to be its own chunk in the index here.\n\n## Ref\n\n### Bihar\n\nStatus: unverified\n\nApply on [RC Online](https://rconline.bihar.gov.in/) for a new ration card; steps need official confirmation.\n\n### NFSA\n\n35 kg per AAY household. [NFSA](https://nfsa.gov.in/x).\n';
    const cs = chunkDoc(md);
    expect(cs.find((c) => c.id.includes('bihar'))?.status).toBe('unverified');
    expect(cs.find((c) => c.id.includes('nfsa'))?.status).toBe('verified');
    const { prepare } = await import('../../backend/src/features/rag/retrieve');
    const L = prepare({ topic: 'ration', docHash: 'x', model: 'none', chunks: cs.map((c) => ({ ...c, vector: null })) });
    const hits = L.bm25.search('document intro text').map((h) => cs[h.i].headingPath.length);
    expect(hits.every((n) => n >= 2)).toBe(true);
  });
});

describe('focusPassage (spec 019 AC-23)', () => {
  const t = '| Intent | Supported response and boundary |\n| --- | --- |\n| Grain entitlement | NFSA specifies 35 kg monthly per AAY household. |\n| Household head | The eldest woman aged at least 18 is household head. |\n\n[Official NFSA features](https://nfsa.gov.in/x).';
  it('keeps only the matching row and the source line', async () => {
    const { focusPassage } = await import('../../backend/src/features/rag/route');
    const out = focusPassage(t, 'mukhiya kaun banega');
    expect(out).toContain('Household head'); expect(out).not.toContain('Grain'); expect(out).not.toContain('Intent'); expect(out).toContain('nfsa.gov.in');
  });
  it('no matching row or no table → unchanged', async () => {
    const { focusPassage } = await import('../../backend/src/features/rag/route');
    expect(focusPassage(t, 'xyz')).toBe(t);
    expect(focusPassage('plain text', 'kitna anaj')).toBe('plain text');
  });
});
