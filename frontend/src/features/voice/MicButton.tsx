import type { MicState } from './micMachine';

export function MicButton({ state, onTap, label, disabled }: { state: MicState; onTap: () => void; label: string; disabled?: boolean }) {
  const listening = state === 'listening';
  const busy = state === 'processing' || state === 'requesting_permission';
  const err = state.startsWith('error_');
  return (
    <button
      type="button"
      onClick={onTap}
      disabled={disabled}
      aria-label={label}
      aria-pressed={listening}
      data-mic
      className={`relative grid h-16 w-16 shrink-0 place-items-center rounded-full text-cream transition active:scale-95 disabled:opacity-40
        ${listening ? 'bg-flame' : err ? 'bg-ink-muted' : state === 'speaking' ? 'bg-brand-600' : 'bg-ink'}`}
    >
      {listening && <span className="absolute inset-0 animate-ping rounded-full bg-flame/40" />}
      {busy ? (
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-cream border-t-transparent" />
      ) : listening ? (
        <span className="h-5 w-5 rounded-sm bg-paper" />
      ) : (
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>
      )}
    </button>
  );
}
