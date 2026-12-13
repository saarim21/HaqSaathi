// Spec 018: engine choice, key store, provider error state.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pickSTT } from '@frontend/features/voice/stt';
import { micReducer } from '@frontend/features/voice/micMachine';
import { clearSarvamKey, getSarvamKey, onSarvamKeyChange, setSarvamKey } from '@frontend/features/config/byok';

describe('pickSTT (spec 018 AC-1, AC-7, AC-8)', () => {
  const base = { userKey: false, serverKey: false, off: false, failures: 0, canRecord: true };
  it.each([
    [{}, 'webspeech'],                                   // no key anywhere: unchanged app
    [{ userKey: true }, 'sarvam'],
    [{ serverKey: true }, 'sarvam'],
    [{ userKey: true, off: true }, 'webspeech'],         // key rejected / no credits this session
    [{ userKey: true, failures: 1 }, 'sarvam'],
    [{ userKey: true, failures: 2 }, 'webspeech'],       // 2 failures in a row
    [{ userKey: true, canRecord: false }, 'webspeech'],  // browser can't record audio
  ])('%j → %s', (o, want) => expect(pickSTT({ ...base, ...o })).toBe(want));
});

describe('Sarvam key store (spec 018 AC-2)', () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) });
  });
  afterEach(() => vi.unstubAllGlobals());
  it('saves trimmed, empty means none, remove clears', () => {
    expect(getSarvamKey()).toBeNull();
    setSarvamKey('  sk_abc  ');
    expect(getSarvamKey()).toBe('sk_abc');
    setSarvamKey('   ');
    expect(getSarvamKey()).toBeNull();
    setSarvamKey('sk_abc'); clearSarvamKey();
    expect(getSarvamKey()).toBeNull();
  });
  it('notifies listeners so a replaced key gets a fresh try', () => {
    const f = vi.fn(); const off = onSarvamKeyChange(f);
    setSarvamKey('sk_new'); off(); setSarvamKey('sk_other');
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('blocked storage never throws', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } });
    expect(getSarvamKey()).toBeNull();
    expect(() => setSarvamKey('x')).not.toThrow();
  });
});

describe('mic state', () => {
  it('a provider failure shows its own error, and the next tap starts again', () => {
    expect(micReducer('listening', { type: 'ERROR', error: 'provider' })).toBe('error_provider');
    expect(micReducer('error_provider', { type: 'TAP' })).toBe('requesting_permission');
  });
});

describe('translation note (spec 018 AC-17)', async () => {
  const { translationNote } = await import('@frontend/features/voice/sarvam');
  const info = { translated: 'No, there are two children.', detected: 'ta-IN' };
  it('says which language was translated, in the UI language', () => {
    expect(translationNote('No, there are two children.', info, 'en')).toBe('Translated from Tamil (Sarvam)');
    expect(translationNote('No, there are two children.', info, 'hi')).toBe('तमिल से अनुवाद (Sarvam)');
  });
  it('no note when the native text was used, or the speech was Hindi/English, or nothing was translated', () => {
    expect(translationNote('Illa, 2 pasanga irukkunga.', info, 'en')).toBeNull();
    expect(translationNote('My name is Ramesh', { translated: 'My name is Ramesh', detected: 'hi-IN' }, 'en')).toBeNull();
    expect(translationNote('x', undefined, 'en')).toBeNull();
  });
  it('unknown language code → "another language"', () => {
    expect(translationNote('ok', { translated: 'ok', detected: 'sat-IN' }, 'en')).toBe('Translated from another language (Sarvam)');
  });
});

describe('reply language (spec 018 AC-18, AC-20)', async () => {
  const R = await import('@frontend/features/voice/replyLang');
  it('first non-Hindi/English detection switches; Hindi/English/unsupported do not', () => {
    R.resetReplyLang();
    R.noteDetected('hi-IN'); R.noteDetected('en-IN'); R.noteDetected('ur-IN'); R.noteDetected(null);
    R.noteDetected('ta-IN');
    R.noteDetected('en-IN'); // sticky: an English answer does not switch back
    expect(R.replyState()).toEqual({ code: 'ta-IN', active: true, manual: false });
  });
  it('manual override stops auto-switching; switching on again works', () => {
    R.resetReplyLang(); R.noteDetected('ta-IN');
    R.setReplyActive(false); R.noteDetected('ta-IN'); R.noteDetected('te-IN');
    expect(R.replyState()).toEqual({ code: 'ta-IN', active: false, manual: true });
    R.setReplyActive(true);
    expect(R.replyState().active).toBe(true);
    R.resetReplyLang();
    expect(R.replyState()).toEqual({ code: null, active: false, manual: false });
  });
});
