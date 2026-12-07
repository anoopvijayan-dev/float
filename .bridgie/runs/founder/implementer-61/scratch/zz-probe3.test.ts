import { it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { compactState, foldThroughDay } from '../../src/save/compact.ts';
import { longRunner } from './compact.play.ts';
const T = PARAMS.merchants.types;
const three: Params = { ...PARAMS, merchants: { ...PARAMS.merchants, types: { ...T, subscriptions: { ...T.subscriptions, startingCount: 1 } } } };
it('probe3', () => {
  const s = longRunner(2, three, { hire: false, approveAll: true }).until(181);
  const c = compactState(s, three);
  const H = foldThroughDay(s, three);
  const kinds = new Map<string, number>();
  for (const p of c.ledger.postings) { const k = (p.day <= H ? 'OLD ' : 'new ') + (p.memo.includes('folded') ? 'folded' : p.memo.split(' ')[0]); kinds.set(k, (kinds.get(k) ?? 0) + JSON.stringify(p).length); }
  console.log([...kinds].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${Math.round(v / 1024)}K`).join('\n'));
  const L = (xs: any[], f: (x: any) => boolean) => Math.round(JSON.stringify(xs.filter(f)).length / 1024);
  console.log('payments old', L(c.payments.items as any, (p) => p.day <= H), 'new', L(c.payments.items as any, (p) => p.day > H));
  console.log('batches old', L(c.settlement.batches as any, (p) => p.day <= H), 'new', L(c.settlement.batches as any, (p) => p.day > H));
  console.log('holds old', L(c.reserves.holds as any, (p) => p.day <= H), 'new', L(c.reserves.holds as any, (p) => p.day > H), 'unreleased', L(c.reserves.holds as any, (p) => p.releasedDay === null), 'uses', L(c.reserves.uses as any, () => true));
  console.log('hold sample', JSON.stringify(c.reserves.holds[0]), JSON.stringify(c.reserves.uses[0]));
  console.log('merchants', JSON.stringify(c.merchants).length, 'reserve kinds', c.merchants.map((m) => JSON.stringify(m.reserve)));
}, 900000);
it('probe4', () => {
  const s = longRunner(2, three, { hire: false, approveAll: true }).until(181);
  const c = compactState(s, three);
  const H = foldThroughDay(s, three);
  const old = c.ledger.postings.filter((p) => p.day <= H);
  console.log('old postings', old.length, 'per day', (old.length / H).toFixed(2), 'bytes', JSON.stringify(old).length, 'new', c.ledger.postings.length - old.length, JSON.stringify(c.ledger.postings.filter((p) => p.day > H)).length);
  const byMemo = new Map<string, number>(); for (const p of old) { const k = p.memo.replace(/Day \d+ /, '').replace(/ for .*/, ''); byMemo.set(k, (byMemo.get(k) ?? 0) + 1); } console.log(byMemo);
  console.log(JSON.stringify(old.slice(40, 46)));
  const r = c.reserves; console.log('holds', r.holds.length, 'unreleased', r.holds.filter((h) => h.releasedDay === null).length, 'uses', r.uses.length, 'changes', JSON.stringify(r.changes).length);
  console.log('kinds', r.holds.filter((h) => h.releasedDay === null).map((h) => h.kind + h.merchantId + ':' + h.takenDay).join(' '));
  console.log('pay by status/day', c.payments.items.filter((p) => p.day <= H).length, 'recent', c.payments.items.filter((p) => p.day > H).length);
  console.log('batches old', c.settlement.batches.filter((b) => b.day <= H).length, JSON.stringify(c.settlement.batches.filter((b) => b.day <= H)).length, 'new', JSON.stringify(c.settlement.batches.filter((b) => b.day > H)).length);
  console.log('disputes items', c.disputes.items.length, JSON.stringify(c.disputes.items).length);
}, 900000);
