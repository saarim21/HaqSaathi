import { describe, it, expect } from 'vitest';
import { createSession, dispatch, llmRequest, mergeProposals, startSession, type SessionState } from '@shared/engine';

const NOW = 1_700_000_000_000;
function at(turns: string[]): SessionState {
  let { state } = startSession(createSession({ sessionId: 'secret-session', language: 'hi', mode: 'live', now: NOW }));
  for (const t of turns) state = dispatch(state, { text: t, source: 'typed' }, { now: NOW }).state;
  return state;
}
const RIDDLE = 'woh jagah jahan buddha ko gyan mila tha';

describe('Live AI: the LLM proposes, the engine disposes', () => {
  it('applies a valid proposal through the reducer', () => {
    const s = at(['naya ration card banwana hai']);
    const r = dispatch(s, { text: RIDDLE, source: 'typed' }, { now: NOW, proposals: [{ type: 'set_location', district: 'gaya' }] });
    expect(r.state.location.district).toBe('gaya');
    expect(r.response.understood).toBe(true);
  });

  it('rejects invented ids, bad shapes and actions the LLM may not take', () => {
    const s = at(['naya ration card banwana hai']);
    const r = dispatch(s, { text: RIDDLE, source: 'typed' }, {
      now: NOW,
      proposals: [
        { type: 'set_location', district: 'lucknow' },               // not a Bihar district
        { type: 'set_document_status', docId: 'pan_card', status: 'available' }, // not in KB
        { type: 'confirm_review' },                                   // rules-only
        { type: 'add_member', relation: 'wife', age: 300 },           // fails Zod
        { type: 'announce_approval', ref: 'BR-123' },                 // not an action at all
        'set everything',
      ],
    });
    expect(r.state.location.district).toBeNull();
    expect(r.state.reviewConfirmed).toBe(false);
    expect(r.state.members).toHaveLength(s.members.length);
    expect(r.rejected).toContain('unknown_district');
    expect(r.response.text).not.toMatch(/BR-123/);
  });

  // Spec 015 AC-33: with a key, Claude's reading leads; the rules fill in when Claude saw nothing.
  it("Claude's actions replace the rules' data actions; rule bookkeeping stays", () => {
    const { actions } = mergeProposals([{ type: 'set_location', district: 'patna' }, { type: 'reopen_question', questionId: 'district' }], [{ type: 'set_location', district: 'gaya' }]);
    expect(actions).toEqual([{ type: 'reopen_question', questionId: 'district' }, { type: 'set_location', district: 'gaya' }]);
  });
  it("Claude's district beats the rules' district in a real turn", () => {
    const s = at(['naya ration card banwana hai']);
    const r = dispatch(s, { text: 'Patna', source: 'typed' }, { now: NOW, proposals: [{ type: 'set_location', district: 'gaya' }] });
    expect(r.state.location.district).toBe('gaya');
  });
  it("Claude's topic beats the rules' match (the passbook question the rules once read as 'help')", () => {
    const s = at(['naya ration card banwana hai']);
    const r = dispatch(s, { text: 'kya karu', source: 'typed' }, { now: NOW, proposals: [], side: 'doc_help', sideDoc: 'bank_passbook' });
    expect(r.response.text).toMatch(/पासबुक/);
    expect(r.response.text).not.toMatch(/बटन दबाकर/);
    expect(r.state.documents.bank_passbook).toBeUndefined();
  });
  it('Claude saw nothing → the rules apply', () => {
    const s = at(['naya ration card banwana hai']);
    const r = dispatch(s, { text: 'Patna', source: 'typed' }, { now: NOW, proposals: [], side: null });
    expect(r.state.location.district).toBe('patna');
  });
  it('safety answers stay with the rules: an OTP mention gets the privacy answer even if Claude says offtopic', () => {
    const s = at(['naya ration card banwana hai']);
    const r = dispatch(s, { text: 'kya OTP dena hoga', source: 'typed' }, { now: NOW, proposals: [], side: 'offtopic' });
    expect(r.response.text).toMatch(/OTP/);
  });
  it("Claude's 'unsupported' intent → the not-available reply, workflow unchanged", () => {
    const s = startSession(createSession({ sessionId: 'x', language: 'en', mode: 'live', now: NOW })).state;
    const r = dispatch(s, { text: 'I need a passport', source: 'typed' }, { now: NOW, proposals: [{ type: 'set_intent', workflow: 'unsupported', confidence: 0.9 }] });
    expect(r.state.workflow).toBeNull();
    expect(r.response.text).toMatch(/isn't available/);
  });
  it('invalid doc_help document from Claude is ignored', () => {
    const s = at(['naya ration card banwana hai']);
    const r = dispatch(s, { text: RIDDLE, source: 'typed' }, { now: NOW, proposals: [], side: 'doc_help', sideDoc: 'pan_card' });
    expect(r.response.text).not.toMatch(/pan/i);
  });

  it('hands a side question the LLM classified to Saathi (spec 017); invalid topics are ignored', () => {
    const s = at(['naya ration card banwana hai']);
    const r = dispatch(s, { text: 'iska samay kitna', source: 'typed' }, { now: NOW, side: 'time' });
    expect(r.response.askSaathi).toBe('iska samay kitna');
    expect(r.response.facts).not.toContain('processing_time');
    const bad = dispatch(s, { text: RIDDLE, source: 'typed' }, { now: NOW, side: 'make_up_a_fee' });
    expect(bad.response.understood).toBe(false);
  });

  it('sends only a compact context: no session id, timestamps or history', () => {
    const s = at(['naya ration card banwana hai', 'Patna', 'gaon', '3 log', 'main, patni aur beta']);
    const req = llmRequest(s, 'meri patni ka naam Sunita hai');
    const json = JSON.stringify(req);
    expect(json).not.toContain('secret-session');
    expect(json).not.toContain(String(NOW));
    expect(json).not.toContain('naya ration card');
    expect(req.context.members.map((m) => m.id)).toEqual(s.members.map((m) => m.id));
    expect(req.context.allowed.districts).toHaveLength(38);
  });
});

import { keyStatus } from '../../../backend/src/config';
describe('server key handling', () => {
  it('treats empty and placeholder keys as not set', () => {
    expect(keyStatus(undefined)).toBe('not_set');
    expect(keyStatus('  ')).toBe('not_set');
    expect(keyStatus('your_anthropic_api_key_here')).toBe('not_set');
    expect(keyStatus('sk-ant-real-looking')).toBe('set');
  });
});
