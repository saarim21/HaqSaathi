// Spec 016 AC-8: "what next" lists only documents the user lacks, plus KB route, time and helpline.
import { describe, expect, it } from 'vitest';
import { nextSteps } from '@shared/engine/templates';
import { converse } from '../../helpers/run';

const B = ['naya ration card banwana hai', 'Gaya', 'gaon', '1', 'Ramesh', '38', 'nahi', 'obc'];
describe('next steps', () => {
  it('mid-flow: no document listed as missing before it was asked', () => {
    const r = nextSteps(converse(B).state);
    expect(r.text).not.toContain('तैयार करने हैं');
    expect(r.facts).toEqual(expect.arrayContaining(['helpline', 'offline_rtps', 'processing_time']));
    expect(r.text).toContain('rconline.bihar.gov.in');
  });
  it('lists exactly the documents said to be missing', () => {
    const r = nextSteps(converse([...B, 'photo hai', 'signature nahi hai', 'passbook nahi hai']).state);
    expect(r.text).toMatch(/तैयार करने हैं: [^।]*हस्ताक्षर[^।]*पासबुक/);
    expect(r.text).not.toMatch(/तैयार करने हैं: [^।]*फ़ोटो/);
  });
  it('all documents ready', () => {
    const { state } = converse([...B, 'sab hai']);
    expect(nextSteps(state).text).toContain('सारे दस्तावेज़ तैयार');
  });
});
