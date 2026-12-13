import { useEffect, useState } from 'react';
import { getAnthropicKey, onAnthropicKeyChange } from './byok';

export type ServerConfig = {
  llm: { provider: string; key: 'set' | 'not_set' | 'invalid_key'; adapterBuilt: boolean };
  speech: { provider: string; sarvam: 'set' | 'not_set' | 'invalid_key'; sarvamBuilt?: boolean; wispr: 'set' | 'not_set'; adaptersBuilt: boolean };
};

/** Fetch failure (server unreachable, offline) → no-key mode. Never blocks the app. */
export function useConfig() {
  const [config, setConfig] = useState<ServerConfig | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 3000);
    fetch('/api/config', { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((c) => setConfig(c))
      .catch(() => setConfig(null))
      .finally(() => { clearTimeout(t); setLoaded(true); });
    return () => { clearTimeout(t); ctl.abort(); };
  }, []);
  // Spec 020: the user's own key also enables Live AI (the server still decides per request).
  const [ownKey, setOwnKey] = useState(() => !!getAnthropicKey());
  useEffect(() => onAnthropicKeyChange(() => setOwnKey(!!getAnthropicKey())), []);
  const liveAvailable = !!config && config.llm.adapterBuilt && (config.llm.key === 'set' || ownKey);
  return { config, loaded, liveAvailable };
}
