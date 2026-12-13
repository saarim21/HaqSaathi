// Bring-your-own Sarvam key (spec 018 AC-2). Saved on this device until the user removes it.
// Sent only to this app's /api/stt (which forwards it to Sarvam); never to anyone else.
const KEY = 'hs.sarvamKey';
const listeners = new Set<() => void>();

export function getSarvamKey(): string | null {
  try { return localStorage.getItem(KEY)?.trim() || null; } catch { return null; }
}
export function setSarvamKey(value: string) {
  const v = value.trim();
  try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch { /* storage blocked */ }
  listeners.forEach((f) => f());
}
export const clearSarvamKey = () => setSarvamKey('');
/** Notified when the key changes (so a rejected key gets a fresh try after it is replaced). */
export function onSarvamKeyChange(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }
