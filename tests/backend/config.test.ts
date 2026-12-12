import { describe, expect, it } from 'vitest';
import { keyStatus, publicConfig } from '../../backend/src/config';

describe('backend config (spec 011-runtime-config)', () => {
  it('treats empty and placeholder keys as not_set', () => {
    for (const v of [undefined, '', '   ', 'your_anthropic_api_key_here', 'changeme']) {
      expect(keyStatus(v)).toBe('not_set');
    }
  });

  it('treats a real-looking key as set', () => {
    expect(keyStatus('sk-ant-abc123')).toBe('set');
  });

  it('publicConfig exposes status only, never key values', () => {
    const json = JSON.stringify(publicConfig());
    expect(json).not.toMatch(/sk-/);
    expect(publicConfig().llm.key).toMatch(/^(set|not_set)$/);
  });
});
