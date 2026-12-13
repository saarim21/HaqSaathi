// Spec 019: guide passages are shown and spoken as plain text.
import { describe, expect, it } from 'vitest';
import { plainText } from '@frontend/features/saathi/rag';

describe('plainText', () => {
  it('drops Markdown bold, links and table syntax, keeps the words', () => {
    const md = '**Lost Aadhaar:** ask first. [Official retrieval](https://myaadhaar.uidai.gov.in/retrieve-eid-uid).\n\n| Situation | Route |\n| --- | --- |\n| Old mobile unavailable | Visit an authorised centre. |';
    expect(plainText(md)).toBe('Lost Aadhaar: ask first. Official retrieval.\n\nSituation: Route\nOld mobile unavailable: Visit an authorised centre.');
  });
});
