// Spec 017: Saathi understands questions, picks the scheme, answers from the KB only, and uses location on-device.
import { describe, expect, it } from 'vitest';
import { answerQuestion, detectIntent, detectScheme, nearestDistrict, SUGGESTED, type Intent, type Scheme } from '@shared/assistant';
import { FAQ, factById } from '@shared/kb';
import { DISTRICT_HQ } from '@shared/kb/bihar/district-hq';

const Q: Array<[string, Intent, Scheme | null]> = [
  ['helpline kya hai', 'helpline', null], ['हेल्पलाइन नंबर बताओ', 'helpline', null], ['whom can I contact', 'helpline', null],
  ['form bharne mein kaun madad karega', 'help_fill', null], ['फॉर्म भरने में कौन मदद करेगा', 'help_fill', null], ['csc wale bhar denge kya', 'help_fill', null],
  ['mere paas ka office kahan hai', 'nearest', null], ['nearest office', 'nearest', null], ['मेरे पास कौन सा ऑफिस है', 'nearest', null], ['सबसे नज़दीक केंद्र', 'nearest', null],
  ['status kaise dekhe', 'status', null], ['मेरे आवेदन का स्टेटस', 'status', null], ['how do I track my application', 'status', null],
  ['reject ho gaya to kya kare', 'rejected', null], ['आवेदन अस्वीकार हो गया', 'rejected', null], ['card nahi bana', 'rejected', null], ['how to appeal', 'rejected', null],
  ['kitni fees lagegi', 'fees', null], ['पैसा लगेगा क्या', 'fees', null], ['is it free', 'fees', null],
  ['office kitne baje khulta hai', 'office_hours', null], ['office timings', 'office_hours', null],
  ['kya lekar jaun', 'what_to_bring', null], ['क्या लेकर जाना है', 'what_to_bring', null], ['what should I bring', 'what_to_bring', null],
  ['appointment lena padega kya', 'visit', null], ['अपॉइंटमेंट चाहिए?', 'visit', null],
  ['kaun se kagaz chahiye', 'documents', null], ['documents list', 'documents', null],
  ['ration card kitne din mein banega', 'time', 'ration'], ['राशन कार्ड कैसे बनेगा', 'how', 'ration'], ['ration card kaun banwa sakta hai', 'who', 'ration'],
  ['kitna anaj milega', 'benefit', null], ['annexure kya hai', 'annexure', null], ['mukhiya kaun hoga', 'head', null],
  ['ayushman card kaise banega', 'how', 'vayvandana'], ['70 saal walon ka health card kisko milega', 'who', 'vayvandana'],
  ['आयुष्मान कार्ड का स्टेटस', 'status', 'vayvandana'], ['बुज़ुर्गों का आयुष्मान कार्ड नहीं बना', 'rejected', 'vayvandana'],
  ['paas ka aspatal kahan hai', 'nearest', 'vayvandana'], ['vay vandana mein kya fayda hai', 'benefit', 'vayvandana'],
  ['ayushman ke liye kaun se kagaz', 'documents', 'vayvandana'], ['ayushman ka helpline number', 'helpline', 'vayvandana'],
];

describe('Saathi intents and scheme', () => {
  for (const [q, intent, scheme] of Q) it(`"${q}" → ${intent}${scheme ? ` / ${scheme}` : ''}`, () => {
    expect(detectIntent(q)).toBe(intent);
    if (scheme) expect(detectScheme(q)).toBe(scheme);
  });
  it('suggested chips map to an intent and their scheme', () => {
    for (const scheme of ['ration', 'vayvandana'] as const) for (const lang of ['hi', 'en'] as const) for (const q of SUGGESTED[scheme][lang]) {
      const a = answerQuestion(q, { lang, scheme });
      expect(a.known, q).toBe(true);
      expect(a.scheme, q).toBe(scheme);
      expect(a.text.length, q).toBeGreaterThan(10);
    }
  });
});

describe('Saathi answers', () => {
  it('asks which scheme when the screen gives none', () => {
    const a = answerQuestion('status kaise dekhe', { lang: 'hi' });
    expect(a.actions.map((x) => x.type)).toEqual(['pick_scheme', 'pick_scheme']);
    expect(answerQuestion('status kaise dekhe', { lang: 'hi', scheme: 'ration' }).text).toContain('RTPS');
  });
  it('answers only with KB fact text (or templates) and every fact carries a status', () => {
    const faqTexts = FAQ.flatMap((f) => [f.text.hi, f.text.en]);
    for (const q of ['status kaise dekhe', 'reject ho gaya', 'fees', 'office timings', 'form bharne mein kaun madad karega']) {
      const a = answerQuestion(q, { lang: 'en', scheme: 'ration' });
      expect(a.facts.length).toBeGreaterThan(0);
      for (const f of a.facts) expect(['verified', 'unverified', 'sample']).toContain(f.status);
      expect(faqTexts.some((t) => a.text.includes(t))).toBe(true);
    }
  });
  it('helpline answer is the KB helpline fact', () => {
    expect(answerQuestion('helpline', { lang: 'hi', scheme: 'ration' }).text).toContain(factById('helpline').text.hi);
    expect(answerQuestion('ayushman helpline', { lang: 'en' }).text).toContain('14555');
  });
  it('unknown questions fall back to the helpline', () => {
    const a = answerQuestion('mujhe gaana sunao', { lang: 'hi', scheme: 'ration' });
    expect(a.known).toBe(false);
    expect(a.text).toContain(factById('helpline').text.hi);
  });
  it('near me without location asks for it; with a district or coordinates it names it and offers Maps', () => {
    const none = answerQuestion('mere paas ka office', { lang: 'hi', scheme: 'ration' });
    expect(none.actions[0]).toEqual({ type: 'use_location' });
    const said = answerQuestion('main Gaya mein hoon, paas ka office', { lang: 'en', scheme: 'ration' });
    expect(said.text).toContain('Gaya');
    expect(said.actions.some((x) => x.type === 'open_maps' && x.query.includes('Gaya'))).toBe(true);
    const [la, ln] = DISTRICT_HQ.patna;
    const gps = answerQuestion('nearest office', { lang: 'en', scheme: 'ration', coords: { lat: la + 0.02, lng: ln - 0.01 } });
    expect(gps.text).toMatch(/probably in Patna/);
    const vv = answerQuestion('paas ka aspatal', { lang: 'hi', district: 'gaya' });
    expect(vv.scheme).toBe('vayvandana');
    expect(vv.actions.some((x) => x.type === 'open_url' && x.url.includes('pmjay'))).toBe(true);
  });
  it('outside Bihar (Bangalore) never guesses a Bihar district', () => {
    const blr = { lat: 13.07, lng: 77.73 };
    const vv = answerQuestion('nearest hospital', { lang: 'en', scheme: 'vayvandana', coords: blr });
    expect(vv.text).toMatch(/near Bengaluru, Karnataka/);
    expect(vv.text).not.toMatch(/probably in|Kaimur/);
    expect(vv.actions.some((x) => x.type === 'open_url' && x.label.includes('Karnataka'))).toBe(true);
    expect(answerQuestion('main bangalore mein hoon, paas ka aspatal', { lang: 'hi' }).text).toContain('बेंगलुरु');
    expect(vv.actions.some((x) => x.type === 'open_maps' && x.query.includes('13.070,77.730'))).toBe(true);
    const r = answerQuestion('paas ka office', { lang: 'hi', scheme: 'ration', coords: blr });
    expect(r.text).toContain('बिहार से बाहर');
    expect(r.text).not.toMatch(/शायद/);
  });
  it('every point near a Bihar district HQ is inside the threshold', () => {
    for (const [la, ln] of Object.values(DISTRICT_HQ)) expect(nearestDistrict(la + 0.3, ln + 0.3).km).toBeLessThan(75);
  });
  it('never says submitted, approved or eligible-for-sure', () => {
    for (const scheme of ['ration', 'vayvandana'] as const) for (const lang of ['hi', 'en'] as const) for (const q of SUGGESTED[scheme][lang]) {
      expect(answerQuestion(q, { lang, scheme }).text).not.toMatch(/submitted successfully|approved|you are eligible|जमा हो गया|स्वीकृत/i);
    }
  });
  it('never throws on random fragments', () => {
    const words = ['kya', 'paas', 'ayushman', 'status', '70', 'राशन', 'नहीं', 'fees', 'Gaya', '', '???', 'office', 'हेल्पलाइन'];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 300; i++) {
      const q = Array.from({ length: 1 + Math.floor(rnd() * 6) }, () => words[Math.floor(rnd() * words.length)]).join(' ');
      expect(() => answerQuestion(q, { lang: rnd() > 0.5 ? 'hi' : 'en' })).not.toThrow();
    }
  });
});

describe('nearestDistrict', () => {
  it('picks the district whose HQ is closest', () => {
    for (const id of ['gaya', 'patna', 'purnia', 'west_champaran']) {
      const [la, ln] = DISTRICT_HQ[id];
      expect(nearestDistrict(la, ln).district).toBe(id);
    }
    expect(Object.keys(DISTRICT_HQ)).toHaveLength(38);
  });
});
