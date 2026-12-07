import type { GameState } from '/home/user/float/.bridgie/worktrees/founder/T27/src/sim/state.ts';
export function proto(state: GameState, W: number, opt: { batches: boolean; holds: boolean; assess: boolean; split: boolean }): GameState {
  const today = state.clock.day; const H = today - 1 - W;
  const settled = new Set(state.settlement.batches.flatMap((b) => b.paymentIds));
  const keep = new Set<string>([...state.disputes.items.map((c) => c.paymentId), ...state.disputes.scheduled.map((c) => c.paymentId), ...state.refunds.items.map((r) => r.paymentId), ...state.refunds.scheduled.map((r) => r.paymentId)]);
  const items = state.payments.items.filter((p) => !(p.decision !== null && p.decision.day <= H && !keep.has(p.id) && (p.status === 'declined' || settled.has(p.id))));
  const keptPay = new Set(items.map((p) => p.id));
  const holds = state.reserves.holds.filter((h) => !(opt.holds && h.releasedDay !== null && h.releasedDay <= H && !state.reserves.uses.some((u) => u.holdId === h.id)));
  const holdBatches = new Set<string>();
  const assessments = state.bank.assessments.filter((a, i, all) => !(opt.assess && i < all.length - 1 && a.topUp === 0 && a.day <= H));
  const batches = state.settlement.batches.filter((b) => !(opt.batches && b.day <= H && b.paidDay !== null && !b.paymentIds.some((id) => keptPay.has(id)) && !holdBatches.has(b.id) && !assessments.some((a) => a.batchId === b.id)));
  const next = { ...state, payments: { ...state.payments, items }, reserves: { ...state.reserves, holds }, bank: { ...state.bank, assessments }, settlement: { ...state.settlement, batches } };
  const refs = new Set<string>();
  const walk = (v: unknown) => { if (typeof v === 'string') refs.add(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk({ ...next, ledger: null });
  const groups = new Map<string, any>(); const postings: any[] = [];
  for (const p of state.ledger.postings) {
    if (p.day > H || refs.has(p.id)) { postings.push(p); continue; }
    const ms = [...new Set(p.lines.map((l) => l.account.startsWith('merchant:') ? l.account.split(':')[1] : '').filter(Boolean))].sort().join(',');
    const k = p.day + '|' + ms; let g = groups.get(k);
    if (!g) { g = { id: p.id, seq: p.seq, currency: 'GBP', day: p.day, minute: p.minute, memo: `Daily totals on day ${p.day} for Wrenfield Coffee House: detail folded once its chargeback windows closed`, sums: new Map() }; groups.set(k, g); postings.push(g); }
    g.id = p.id; g.seq = p.seq; g.minute = Math.max(g.minute, p.minute);
    for (const l of p.lines) { const key = opt.split ? l.account + (l.amount > 0 ? '+' : '-') : l.account; g.sums.set(key, (g.sums.get(key) ?? 0) + l.amount); }
  }
  for (const g of groups.values()) { g.lines = [...g.sums].filter(([, a]) => a !== 0).sort().map(([k, a]) => ({ account: k.replace(/[+-]$/, ''), amount: a })); delete g.sums; }
  return { ...next, ledger: { ...state.ledger, postings } };
}
