import { it } from 'vitest';
import { PARAMS, type Params } from '../../../../../worktrees/founder/T27/src/params/params.ts';
import { serialiseSave } from '../../../../../worktrees/founder/T27/src/save/serialise.ts';
import { longRunner, type LongPlay } from '../../../../../worktrees/founder/T27/tests/save/compact.play.ts';
const T = PARAMS.merchants.types;
const THREE: Params = { ...PARAMS, merchants: { ...PARAMS.merchants, types: { ...T, subscriptions: { ...T.subscriptions, startingCount: 1 } } } };
const busy = (p: Params): Params => ({ ...p, money: { ...p.money, startingCashPence: 50_000_000 }, merchants: { ...p.merchants, leaveBelowSatisfaction: 0 } });
const CASES: [string, Params, LongPlay, number[]][] = [
  ['declining risky (compact.test.ts)', PARAMS, { hire: false }, [1, 2, 4, 6, 9, 10]],
  ['approving every payment', PARAMS, { hire: false, approveAll: true }, [1, 2, 3, 4, 5, 6]],
  ['analyst on rules', busy(PARAMS), { hire: true, rules: true }, [1, 2, 3, 4]],
  ['analyst on judgement', busy(PARAMS), { hire: true }, [1, 2, 3, 4]],
  ['analyst on rules, incidents answered', busy(PARAMS), { hire: true, rules: true, respond: true }, [1, 2, 3]],
  ['analyst on judgement, incidents answered', busy(PARAMS), { hire: true, respond: true }, [1, 2, 3]],
  ['3 merchants, declining risky', THREE, { hire: false }, [1, 2, 3, 4]],
  ['3 merchants, approving every payment', THREE, { hire: false, approveAll: true }, [1, 2, 3, 4]],
  ['3 merchants, analyst on rules (not asserted)', busy(THREE), { hire: true, rules: true }, [1, 2, 3, 4]],
  ['3 merchants, analyst on judgement (not asserted)', busy(THREE), { hire: true }, [1, 2, 3, 4]],
];
it('sizes', () => {
  for (const [name, params, style, seeds] of CASES) {
    const sizes = seeds.map((seed) => { const s = longRunner(seed, params, style).until(181); return new TextEncoder().encode(serialiseSave(s, { build: 'b', generation: 1 }, params)).length; });
    console.log(`# ${name}: day 181 save bytes ${sizes.join(', ')}; max ${Math.max(...sizes)} (${Math.round((Math.max(...sizes) / 524288) * 1000) / 10}% of 524,288)`);
  }
}, 900000);
