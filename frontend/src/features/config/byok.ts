// Bring-your-own keys: Sarvam (spec 018 AC-2) and Anthropic (spec 020). Saved on this device until the user
// removes them. Each is sent only to this app's own server routes, which pass it to that provider; never to anyone else.
function keyStore(storageKey: string) {
  const listeners = new Set<() => void>();
  const get = (): string | null => { try { return localStorage.getItem(storageKey)?.trim() || null; } catch { return null; } };
  const set = (value: string) => {
    const v = value.trim();
    try { if (v) localStorage.setItem(storageKey, v); else localStorage.removeItem(storageKey); } catch { /* storage blocked */ }
    listeners.forEach((f) => f());
  };
  /** Notified when the key changes (so a rejected key gets a fresh try after it is replaced). */
  const onChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
  return { get, set, clear: () => set(''), onChange };
}

const sarvam = keyStore('hs.sarvamKey');
export const getSarvamKey = sarvam.get, setSarvamKey = sarvam.set, clearSarvamKey = sarvam.clear, onSarvamKeyChange = sarvam.onChange;

const anthropic = keyStore('hs.anthropicKey');
export const getAnthropicKey = anthropic.get, setAnthropicKey = anthropic.set, clearAnthropicKey = anthropic.clear, onAnthropicKeyChange = anthropic.onChange;
/** Header for /api/extract, /api/eligibility-match and /api/saathi/ask (spec 020 AC-2). */
export const anthropicHeader = (): Record<string, string> => { const k = anthropic.get(); return k ? { 'x-anthropic-key': k } : {}; };
