import { createSession, dispatch, startSession, type Language, type SessionState, type EngineResponse } from '../../src/engine';

export function converse(turns: string[], language: Language = 'hi') {
  let now = 1_700_000_000_000;
  let { state, response } = startSession(createSession({ sessionId: 'test', language, mode: 'nokey', now }));
  const responses: EngineResponse[] = [response];
  for (const text of turns) {
    now += 1000;
    const r = dispatch(state, { text, source: 'typed' }, { now });
    state = r.state;
    responses.push(r.response);
  }
  return { state: state as SessionState, responses, last: responses[responses.length - 1] };
}
