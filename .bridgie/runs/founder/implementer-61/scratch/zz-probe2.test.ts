import { it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { compactState } from '../../src/save/compact.ts';
import { longRunner } from './compact.play.ts';
it('probe2', () => {
  const s = longRunner(2, PARAMS, { hire: false }).until(181);
  const c = compactState(s, PARAMS);
  const folded = c.ledger.postings.filter((p) => p.memo.includes('folded'));
  console.log('folded', folded.length, 'other', c.ledger.postings.length - folded.length);
  console.log(JSON.stringify(folded.slice(0, 3)));
  const kinds = new Map<string, number>();
  for (const p of c.ledger.postings.filter((p) => !p.memo.includes('folded'))) { const k = p.memo.split(' ').slice(0, 2).join(' '); kinds.set(k, (kinds.get(k) ?? 0) + JSON.stringify(p).length); }
  console.log([...kinds].sort((a, b) => b[1] - a[1]).slice(0, 15));
  console.log('ledger keys', Object.keys(c.ledger), JSON.stringify(c.ledger).length);
  console.log('payment', JSON.stringify(c.payments.items[0]));
  console.log('bank', Object.entries(c.bank).map(([k, v]) => k + '=' + JSON.stringify(v).length));
  console.log('review', JSON.stringify(c.bank.reviews[0]));
  console.log('reserves', Object.entries(c.reserves).map(([k, v]) => k + '=' + JSON.stringify(v).length));
  console.log('disputes', Object.entries(c.disputes).map(([k, v]) => k + '=' + JSON.stringify(v).length), JSON.stringify(c.disputes.items[0]));
  console.log('settlement', Object.entries(c.settlement).map(([k, v]) => k + '=' + JSON.stringify(v).length), JSON.stringify(c.settlement.batches[3]));
  console.log('payKept', c.payments.items.filter((p) => p.decision && p.decision.day < 160).length, Object.entries(c.payments).map(([k, v]) => k + '=' + JSON.stringify(v).length));
}, 600000);
