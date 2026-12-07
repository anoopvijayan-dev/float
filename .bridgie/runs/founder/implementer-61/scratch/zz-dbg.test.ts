import { it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { compactState } from '../../src/save/compact.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { longRunner } from './compact.play.ts';
it('dbg', () => {
  const style = { hire: true } as const;
  const whole = longRunner(2, PARAMS, style).until(70);
  const resumed = longRunner(2, PARAMS, style);
  for (const stop of [16, 23, 31, 47, 60]) {
    resumed.until(stop);
    const read = readSave(serialiseSave(resumed.state, { build: 'b', generation: 1 }));
    if (!read.ok) throw new Error('x');
    resumed.state = read.state;
  }
  const end = resumed.until(70);
  const a = compactState(end, PARAMS), b = compactState(whole, PARAMS);
  for (const id of ['p120', 'p124']) console.log('#', id, 'whole-raw', JSON.stringify(whole.ledger.postings.find((p) => p.id === id)), '\n#  cont', JSON.stringify(a.ledger.postings.find((p) => p.id === id)), '\n#  wholeC', JSON.stringify(b.ledger.postings.find((p) => p.id === id)));
  console.log('#', JSON.stringify(whole.settlement.batches.filter((x) => x.merchants.some((l) => ['p120','p124'].includes(l.payoutPostingId ?? '')))));
  console.log('#', JSON.stringify(end.settlement.batches.slice(0, 4)));
}, 600000);
