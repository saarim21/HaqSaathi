import { describe, expect, it } from 'vitest';
import Fastify from 'fastify';
import { eligibilityMatchRoutes } from '../../backend/src/features/eligibility-match/route';
import { acceptValue } from '../../backend/src/features/eligibility-match/schema';

describe('POST /api/eligibility-match (spec 014 AC-9)', () => {
  it('returns not_set with no key', async () => {
    const app = Fastify();
    eligibilityMatchRoutes(app);
    const r = await app.inject({ method: 'POST', url: '/api/eligibility-match', payload: { field: 'hasLpg', text: 'gas hai', language: 'hi', allowed: ['yes', 'no'] } });
    expect(r.json()).toEqual({ status: 'not_set' });
  });
  it('accepts only an offered option', () => {
    expect(acceptValue('yes', ['yes', 'no'])).toBe('yes');
    expect(acceptValue('maybe', ['yes', 'no'])).toBeNull();
    expect(acceptValue(42, ['yes', 'no'])).toBeNull();
    expect(acceptValue(null, ['yes', 'no'])).toBeNull();
  });
});
