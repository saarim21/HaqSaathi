// Scheme eligibility rules (spec 014). Every scheme cites a source and a check date; parsed at load.
import { SchemeDef } from '../schema';
import { APPLY } from './apply';
import { CENTRAL } from './central';
import { STATE_SCHEMES } from './states';

export const SCHEMES = SchemeDef.array().parse([...CENTRAL, ...STATE_SCHEMES].map((s) => ({ ...s, ...APPLY[s.id] })));
