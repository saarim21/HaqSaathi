// Spec 017: Saathi understands questions, picks the scheme, answers from the KB only. No location is used.
import { describe, expect, it } from 'vitest';
import { answerQuestion, detectIntent, detectScheme, SUGGESTED, type Intent, type Scheme } from '@shared/assistant';
import { FAQ, factById } from '@shared/kb';

const Q: Array<[string, Intent, Scheme | null]> = [
  ['helpline kya hai', 'helpline', null], ['हेल्पलाइन नंबर बताओ', 'helpline', null], ['whom can I contact', 'helpline', null],
  ['form bharne mein kaun madad karega', 'help_fill', null], ['फॉर्म भरने में कौन मदद करेगा', 'help_fill', null], ['csc wale bhar denge kya', 'help_fill', null],
  ['mere paas ka office kahan hai', 'nearest', null], ['nearest office', 'nearest', null], ['मेरे पास कौन सा ऑफिस है', 'nearest', null], ['सबसे नज़दीक केंद्र', 'nearest', null],
  ['status kaise dekhe', 'status', null], ['मेरे आवेदन का स्टेटस', 'status', null], ['how do I track my application', 'status', null],
  ['reject ho gaya to kya kare', 'rejected', null], ['आवेदन अस्वीकार हो गया', 'rejected', null], ['card nahi bana', 'rejected', null], ['how to appeal', 'rejected', null],
  ['kitni fees lagegi', 'fees', null], ['पैसा लगेगा क्या', 'fees', null], ['is it free', 'fees', null],
  ['office kitne baje khulta hai', 'office_hours', null], ['office timings', 'office_hours', null],
  ['kya lekar jaun', 'what_to_bring', null], ['क्या लेकर जाना है', 'what_to_bring', null], ['what should I bring', 'what_to_bring', null],
  ['mera ration app kya hai', 'mera_ration', 'ration'], ['मेरा राशन ऐप क्या है', 'mera_ration', 'ration'], ['what is the ration app', 'mera_ration', 'ration'],
  ['dusre rajya mein rashan milega', 'onorc', 'ration'], ['one nation one ration card kya hai', 'onorc', 'ration'], ['can I get ration in another state', 'onorc', 'ration'], ['किसी भी दुकान से राशन ले सकते हैं', 'onorc', 'ration'],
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
  it('"ask the helpline" always gives the number; "apply online" always gives the portal', () => {
    for (const scheme of ['ration', 'vayvandana'] as const) for (const lang of ['hi', 'en'] as const) for (const q of SUGGESTED[scheme][lang]) {
      const a = answerQuestion(q, { lang, scheme });
      if (/helpline|हेल्पलाइन/i.test(a.text)) expect(a.text, q).toMatch(/1800-3456-194|14555/);
      if (scheme === 'ration' && /online|ऑनलाइन/i.test(a.text)) expect(a.text.includes('rconline.bihar.gov.in') || a.actions.some((x) => x.type === 'open_url'), q).toBe(true);
    }
  });
  it('NFSA Mera Ration FAQ facts are verified and sourced (spec 017 AC-2a)', () => {
    const src = 'https://nfsa.gov.in/doc/FAQ_for_Mera_Ration_2.pdf';
    for (const [q, id] of [['mera ration app kya hai', 'r_mera_ration'], ['dusre rajya mein rashan milega', 'r_onorc'], ['kitna anaj milega', 'r_check_entitlement'], ['helpline kya hai', 'r_grievance']] as const) {
      const f = answerQuestion(q, { lang: 'hi', scheme: 'ration' }).facts.find((x) => x.id === id);
      expect(f, q).toMatchObject({ status: 'verified', sourceUrl: src });
    }
  });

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
  it('near me uses no location: KB office types, plus the district if said or known from the chat', () => {
    const none = answerQuestion('mere paas ka office', { lang: 'hi', scheme: 'ration' });
    expect(none.text).toContain('RTPS');
    expect(JSON.stringify(none.actions)).not.toMatch(/location|maps/);
    expect(answerQuestion('main Gaya mein hoon, paas ka office', { lang: 'en', scheme: 'ration' }).text).toContain('For Gaya district');
    expect(answerQuestion('nearest office', { lang: 'en', scheme: 'ration', district: 'patna' }).text).toContain('Patna');
    const vv = answerQuestion('paas ka aspatal', { lang: 'hi' });
    expect(vv.scheme).toBe('vayvandana');
    expect(vv.actions.some((x) => x.type === 'open_url' && x.url.includes('pmjay'))).toBe(true);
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
