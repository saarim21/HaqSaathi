import { describe, it, expect } from 'vitest';
import { DISTRICTS, DOCUMENTS, NEW_RATION_CARD, ADD_MEMBER_FACTS, SOURCES, sourceById } from '../../src/kb';

describe('knowledge base', () => {
  it('has 38 unique districts', () => {
    expect(DISTRICTS).toHaveLength(38);
    expect(new Set(DISTRICTS.map((d) => d.id)).size).toBe(38);
  });
  it('every fact and document has status, lastVerified and a resolvable source', () => {
    const items = [...NEW_RATION_CARD.facts, ...ADD_MEMBER_FACTS].map((f) => f.verification)
      .concat(DOCUMENTS.map((d) => d.verification), [NEW_RATION_CARD.stepsVerification]);
    for (const v of items) {
      expect(v.status).toMatch(/verified|unverified|sample/);
      expect(v.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (v.sourceId) expect(sourceById(v.sourceId)).toBeDefined();
    }
  });
  it('service documents exist in the catalogue', () => {
    for (const id of NEW_RATION_CARD.documents) expect(DOCUMENTS.find((d) => d.id === id)).toBeDefined();
  });
  it('portal guide has one verified-or-flagged entry per step', () => {
    expect(NEW_RATION_CARD.portalGuide).toHaveLength(NEW_RATION_CARD.steps.length);
    for (const g of NEW_RATION_CARD.portalGuide) expect(sourceById(g.verification.sourceId!)).toBeDefined();
  });
  it('sources are https', () => { for (const s of SOURCES) expect(s.url.startsWith('https://')).toBe(true); });
});
