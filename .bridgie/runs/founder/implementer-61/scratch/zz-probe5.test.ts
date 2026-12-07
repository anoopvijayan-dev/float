import { it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { longRunner } from './compact.play.ts';
const rich: Params = { ...PARAMS, money: { ...PARAMS.money, startingCashPence: 50_000_000 } };
it('probe5', () => {
  const r = longRunner(1, rich, { hire: true, rules: true });
  for (const d of [10, 20, 30, 40, 60]) { const s = r.until(d); console.log('#', d, s.merchants.map((m) => `${m.id}:${m.status}:${m.satisfaction}`).join(' '), 'staff', s.staff.members.map((m) => m.role).join(','), 'q', s.payments.items.filter((p) => p.day === d - 1).map((p) => p.status + (p.decision?.by ?? '')).join(',')); }
}, 900000);
