import { PARAMS } from '../../../../worktrees/founder/T29/src/params/params.ts';
import { serialiseSave } from '../../../../worktrees/founder/T29/src/save/serialise.ts';
import { tick } from '../../../../worktrees/founder/T29/src/sim/core.ts';
import { createInitialState } from '../../../../worktrees/founder/T29/src/sim/state.ts';
const s0 = createInitialState(5, PARAMS);
const day1 = serialiseSave(s0, { build: 'new', generation: 1 }, PARAMS);
const day2 = serialiseSave(tick(s0, PARAMS.clock.realMsPerBusinessDay, PARAMS).state, { build: 'new', generation: 2 }, PARAMS);
process.stdout.write(JSON.stringify({ day1, day2 }));
