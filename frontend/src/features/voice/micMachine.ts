// Push-to-talk mic state machine (ADR-007).
export type MicState =
  | 'idle' | 'requesting_permission' | 'listening' | 'processing' | 'speaking'
  | 'error_permission_denied' | 'error_network' | 'error_no_speech' | 'error_unsupported' | 'error_provider';

export type MicEvent =
  | { type: 'TAP' } | { type: 'STARTED' } | { type: 'FINAL' } | { type: 'PROCESSED'; willSpeak: boolean }
  | { type: 'SPOKEN' } | { type: 'ERROR'; error: 'permission_denied' | 'network' | 'no_speech' | 'unsupported' | 'provider' | 'other' | 'aborted' }
  | { type: 'END' } | { type: 'RESET' };

export function micReducer(s: MicState, e: MicEvent): MicState {
  switch (e.type) {
    case 'TAP':
      if (s === 'listening' || s === 'requesting_permission') return 'processing'; // second tap = stop
      return 'requesting_permission'; // from idle, speaking (barge-in) or any error
    case 'STARTED': return s === 'requesting_permission' ? 'listening' : s;
    case 'FINAL': return 'processing';
    case 'PROCESSED': return e.willSpeak ? 'speaking' : 'idle';
    case 'SPOKEN': return s === 'speaking' ? 'idle' : s;
    case 'ERROR':
      if (e.error === 'permission_denied') return 'error_permission_denied';
      if (e.error === 'network') return 'error_network';
      if (e.error === 'no_speech') return 'error_no_speech';
      if (e.error === 'unsupported') return 'error_unsupported';
      if (e.error === 'provider') return 'error_provider';
      if (e.error === 'aborted') return 'idle';
      return 'error_no_speech';
    case 'END': return s === 'listening' || s === 'requesting_permission' ? 'idle' : s;
    case 'RESET': return 'idle';
  }
}

export const isMicError = (s: MicState) => s.startsWith('error_');
