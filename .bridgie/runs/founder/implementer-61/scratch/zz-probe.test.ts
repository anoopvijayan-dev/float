import { it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { compactState } from '../../src/save/compact.ts';
import { serialiseSave } from '../../src/save/serialise.ts';
import { longRunner, type LongPlay } from './compact.play.ts';
const sz = (v: unknown) => JSON.stringify(v)?.length ?? 0;
const T = PARAMS.merchants.types;
const three: Params = { ...PARAMS, merchants: { ...PARAMS.merchants, types: { ...T, subscriptions: { ...T.subscriptions, startingCount: 1 } } } };
const rich = (p: Params): Params => ({ ...p, money: { ...p.money, startingCashPence: 50_000_000 } });
const busy = (p: Params): Params => ({ ...rich(p), merchants: { ...p.merchants, leaveBelowSatisfaction: 0 } });
const CASES: [string, Params, LongPlay][] = [
  ['3m busy staffed judgement respond', busy(three), { hire: true, respond: true }],
  ['3m busy staffed rules respond', busy(three), { hire: true, rules: true, respond: true }],
  ['2m busy staffed rules', busy(PARAMS), { hire: true, rules: true }],
  ['2m busy staffed judgement', busy(PARAMS), { hire: true }],
  ['3m busy staffed rules', busy(three), { hire: true, rules: true }],
  ['3m busy staffed judgement', busy(three), { hire: true }],
  ['2m approveAll', PARAMS, { hire: false, approveAll: true }],
  ['3m sensible', three, { hire: false }],
  ['3m approveAll', three, { hire: false, approveAll: true }],
  ['3m rich staffed rules', rich(three), { hire: true, rules: true }],
  ['3m rich staffed judgement', rich(three), { hire: true }],
];
it('probe', () => {
  for (const [name, params, style] of CASES) for (const seed of (process.env.SEEDS ?? '1,2,3').split(',').map(Number)) {
    const s = longRunner(seed, params, style).until(181);
    const c = compactState(s, params);
    const raw = serialiseSave(s, { build: 'b', generation: 1 }, params);
    const parts = Object.entries(c).map(([k, v]) => [k, sz(v)] as const).filter(([, n]) => n > 4000).map(([k, n]) => `${k}=${Math.round(n / 1024)}K`).join(' ');
    console.log(`#${name} s${seed} d${s.clock.day} ${s.bank.runEnd?.cause ?? ''} size=${Math.round(raw.length / 1024)}K full=${Math.round(sz(s)/1024)}K ${parts} pay=${c.payments.items.length} cb=${c.disputes.items.length} post=${c.ledger.postings.length} bat=${c.settlement.batches.length} dec=${c.work.decisions.length} cmd=${c.appliedCommandIds.length}`);
  }
}, 900000);
