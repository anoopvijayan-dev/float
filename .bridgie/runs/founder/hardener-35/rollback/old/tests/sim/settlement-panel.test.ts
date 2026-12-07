// The settlement panel's and merchants panel's content (R33, R35, R36, R13): what a run would settle
// and each fee in pounds and pence, payouts due, batches run, missed cutoffs with who and how much,
// and each merchant's reserve setting, holds and releases in words. The DOM is driven in settlement.e2e.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS, type ReserveSetting } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import type { Payment } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { settlementBacklogText } from '../../src/ui/desk.ts';
import { formatPercent } from '../../src/ui/format.ts';
import { HOLDS_SHOWN, merchantCards, merchantInputsChanged, reserveChoiceLabel, reserveSettingText } from '../../src/ui/panels/merchants.ts';
import { HISTORY_SHOWN, settlementInputsChanged, settlementModel } from '../../src/ui/panels/settlement.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;

let n = 0;
function apply(s: GameState, command: Omit<Command, 'id'>): GameState {
  const out = applyCommand(s, { id: `p${++n}`, ...command } as Command, P);
  if (out.events.some((e) => e.type === 'commandRejected')) throw new Error(JSON.stringify(out.events));
  return out.state;
}
const run = (s: GameState) => apply(s, { type: 'runSettlement', payload: {} });
const toNextOpen = (s: GameState) => tick(s, DAY_MS - s.clock.msIntoDay, P).state;

function game(reserves: Record<string, ReserveSetting> = {}): GameState {
  const base = createInitialState(1, P);
  return {
    ...base,
    merchants: base.merchants.map((m) => ({ ...m, reserve: reserves[m.id] ?? { kind: 'rolling', bps: 0 } })),
    payments: { ...base.payments, scheduled: [] },
  };
}
function capture(s: GameState, merchantId: string, amount: number): GameState {
  const template = createInitialState(1, P).payments.scheduled[0];
  const id = `pay-y${s.payments.nextSeq}`;
  const payment: Payment = { ...template, id, merchantId, status: 'pending', decision: null, capturePostingId: null, signals: { ...template.signals, amount } };
  return apply({ ...s, payments: { ...s.payments, items: [...s.payments.items, payment], nextSeq: s.payments.nextSeq + 1 } }, { type: 'approvePayment', payload: { paymentId: id } });
}

describe('settlement panel (R33, R35)', () => {
  it('shows each merchant’s line before the run, with the totals, and says the cutoff is coming', () => {
    let s = game({ m1: { kind: 'rolling', bps: 1_000 } });
    s = capture(capture(s, 'm1', 5_000), 'm1', 2_333);
    s = capture(s, 'm2', 18_000);
    const [cafe, shop] = s.merchants.map((m) => m.name);
    const model = settlementModel(s, P);
    expect(model.status).toBe('Not run today. Run it before the 17:00 cutoff, or today’s payouts are paid a business day late and the merchants waiting lose satisfaction.');
    expect(model.canRun).toBe(true);
    expect(model.waiting).toEqual([
      {
        merchant: cafe,
        fields: [
          { label: 'Captures', value: '2 payments, £73.33' },
          { label: 'Merchant service charge', value: '£1.10' },
          { label: 'Interchange and scheme fees', value: '£0.66' },
          { label: 'Your margin', value: '£0.44' },
          { label: 'Reserve hold', value: '£7.22' },
          { label: 'Net payout', value: '£65.01' },
        ],
      },
      {
        merchant: shop,
        fields: [
          { label: 'Captures', value: '1 payment, £180.00' },
          { label: 'Merchant service charge', value: '£4.32' },
          { label: 'Interchange and scheme fees', value: '£1.62' },
          { label: 'Your margin', value: '£2.70' },
          { label: 'Reserve hold', value: '£0.00' },
          { label: 'Net payout', value: '£175.68' },
        ],
      },
    ]);
    expect(model.totals).toBe('In all: £253.33 captured, £3.14 margin, £7.22 to reserves, £240.69 to pay out.');
    expect(model.due).toEqual([]);
    expect(model.batches).toEqual([]);
    expect(model.missed).toEqual([]);
    expect(settlementBacklogText(s)).toBe('Not run today; 3 captures waiting.');
  });

  it('after the run: says when it ran and when it pays, lists the payouts due and the batch', () => {
    let s = capture(game(), 'm1', 10_000);
    s = tick(s, 30_000, P).state;
    s = run(s);
    const cafe = s.merchants[0].name;
    const model = settlementModel(s, P);
    expect(model.status).toBe('Ran today at 11:00 (batch-1). Payouts are paid at 09:00 on Day 2. Payments captured from now go in the next business day’s batch.');
    expect(model.canRun).toBe(false);
    expect(model.waiting).toEqual([]);
    expect(model.totals).toBe('Nothing captured is waiting to settle.');
    expect(model.due).toEqual([`Day 2 · 09:00: £98.50 to ${cafe} (batch-1)`]);
    expect(model.batches).toEqual(['batch-1, Day 1 · 11:00: 1 capture, margin £0.60, reserve holds £0.00, payouts £98.50 to pay on Day 2.']);
    expect(settlementBacklogText(s)).toBe('Ran today.');
    expect(settlementBacklogText(capture(s, 'm1', 100))).toBe('Ran today; 1 capture for the next batch.');
    s = toNextOpen(s);
    const next = settlementModel(s, P);
    expect(next.due).toEqual([]);
    expect(next.batches).toEqual(['batch-1, Day 1 · 11:00: 1 capture, margin £0.60, reserve holds £0.00, payouts £98.50 paid on Day 2.']);
    expect(next.canRun).toBe(true);
    expect(settlementBacklogText(s)).toBe('Not run today; nothing waiting.');
  });

  it('names each merchant a missed cutoff delayed and by how much, newest first', () => {
    let s = capture(capture(game(), 'm1', 10_000), 'm2', 18_000);
    const [cafe, shop] = s.merchants.map((m) => m.name);
    s = toNextOpen(s);
    s = toNextOpen(capture(s, 'm1', 1_000));
    expect(settlementModel(s, P).missed).toEqual([
      `Day 2 cutoff missed: £284.03 of payouts a business day late (${cafe} £108.35, ${shop} £175.68). Each lost 10 satisfaction points.`,
      `Day 1 cutoff missed: £274.18 of payouts a business day late (${cafe} £98.50, ${shop} £175.68). Each lost 10 satisfaction points.`,
    ]);
  });

  it('lists only the latest batches and missed cutoffs', () => {
    let s = game();
    for (let i = 0; i < HISTORY_SHOWN + 2; i++) s = toNextOpen(run(capture(s, 'm1', 1_000)));
    for (let i = 0; i < HISTORY_SHOWN + 2; i++) s = toNextOpen(capture(s, 'm1', 1_000));
    const model = settlementModel(s, P);
    expect(model.batches).toHaveLength(HISTORY_SHOWN);
    expect(model.batches[0]).toMatch(/^batch-7, Day 7 /);
    expect(model.missed).toHaveLength(HISTORY_SHOWN);
    expect(model.missed[0]).toMatch(/^Day 14 cutoff missed/);
  });

  it('redraws when what it shows changes, not on every tick of the clock', () => {
    const s = capture(game(), 'm1', 1_000);
    expect(settlementInputsChanged(null, s)).toBe(true);
    expect(settlementInputsChanged(s, s)).toBe(false);
    expect(settlementInputsChanged(s, tick(s, 1_000, P).state)).toBe(false);
    expect(settlementInputsChanged(s, run(s))).toBe(true);
    expect(settlementInputsChanged(s, { ...s, clock: { ...s.clock, day: 2 } })).toBe(true);
    expect(settlementInputsChanged(s, { ...s, ledger: { ...s.ledger } })).toBe(true);
    expect(settlementInputsChanged(s, { ...s, merchants: [...s.merchants] })).toBe(true);
    expect(settlementInputsChanged(s, { ...s, payments: { ...s.payments } })).toBe(true);
  });
});

describe('merchants panel (R36)', () => {
  it('says each reserve setting in words, with its terms', () => {
    expect(reserveSettingText({ kind: 'rolling', bps: 1_000 }, P)).toBe('Rolling: holds 10.00% of each payout for 9 business days, then releases it.');
    expect(reserveSettingText({ kind: 'rolling', bps: 0 }, P)).toBe('No reserve: nothing is held from its payouts.');
    expect(reserveSettingText({ kind: 'fixed', targetPence: 25_000 }, P)).toBe('Fixed: holds 20.00% of each payout until £250.00 is held, released 12 business days after the merchant leaves.');
    expect(P.reserves.choices.map(reserveChoiceLabel)).toEqual([
      'No reserve',
      'Rolling 5.00%',
      'Rolling 10.00%',
      'Rolling 20.00%',
      'Fixed, up to £250.00',
      'Fixed, up to £1,000.00',
      'Fixed, up to £5,000.00',
    ]);
    expect(formatPercent(5)).toBe('0.05%');
    expect(formatPercent(12_345)).toBe('123.45%');
    expect(() => formatPercent(-1)).toThrow(RangeError);
    expect(() => formatPercent(1.5)).toThrow(RangeError);
  });

  it('shows each merchant with its reserve held and each hold as it is taken and released', () => {
    let s = game({ m1: { kind: 'rolling', bps: 1_000 }, m2: { kind: 'fixed', targetPence: 25_000 } });
    s = toNextOpen(run(capture(capture(s, 'm1', 10_000), 'm2', 18_000)));
    const [cafe, shop] = s.merchants.map((m) => m.name);
    let cards = merchantCards(s, P);
    expect(cards[0]).toEqual({
      merchantId: 'm1',
      title: cafe,
      fields: [
        { label: 'Type', value: 'Café, low risk' },
        { label: 'Status', value: 'Taking payments' },
        { label: 'Satisfaction', value: '80 of 100 (leaves below 30)' },
        { label: 'Reserve', value: 'Rolling: holds 10.00% of each payout for 9 business days, then releases it.' },
        { label: 'Reserve held', value: '£9.85' },
      ],
      holds: ['£9.85 held on Day 1 (batch-1): to be released on Day 10.'],
      choices: P.reserves.choices.map((c, i) => ({ label: reserveChoiceLabel(c), current: i === 2 })),
      changes: 0,
      canChange: true,
    });
    // £180.00 less £4.32 is £175.68; 20% is £35.14.
    expect(cards[1].title).toBe(shop);
    expect(cards[1].fields[4]).toEqual({ label: 'Reserve held', value: '£35.14' });
    expect(cards[1].holds).toEqual(['£35.14 held on Day 1 (batch-1): kept until the merchant leaves, then 12 business days.']);
    expect(cards[1].choices.findIndex((c) => c.current)).toBe(4);
    while (s.clock.day < 10) s = toNextOpen(s);
    s = { ...s, merchants: s.merchants.map((m) => (m.id === 'm2' ? { ...m, status: 'left' as const, leftDay: 10 } : m)) };
    cards = merchantCards(s, P);
    expect(cards[0].holds).toEqual(['£9.85 held on Day 1 (batch-1): released to the merchant on Day 10.']);
    expect(cards[0].fields[4]).toEqual({ label: 'Reserve held', value: '£0.00' });
    expect(cards[1].fields[1]).toEqual({ label: 'Status', value: 'Left on Day 10: its satisfaction fell below 30.' });
    expect(cards[1].holds).toEqual(['£35.14 held on Day 1 (batch-1): to be released on Day 22.']);
    expect(cards[1].canChange).toBe(false);
  });

  it('counts changes, marks no choice for a setting off the menu, and lists only the latest holds', () => {
    let s = game({ m1: { kind: 'rolling', bps: 1_000 } });
    s = apply(s, { type: 'setReserve', payload: { merchantId: 'm1', reserve: { kind: 'rolling', bps: 1_234 } } });
    let card = merchantCards(s, P)[0];
    expect(card.changes).toBe(1);
    expect(card.choices.some((c) => c.current)).toBe(false);
    for (let i = 0; i < HOLDS_SHOWN + 2; i++) s = toNextOpen(run(capture(s, 'm1', 10_000)));
    card = merchantCards(s, P)[0];
    expect(card.holds).toHaveLength(HOLDS_SHOWN);
    expect(card.holds[0]).toMatch(/^£12\.15 held on Day 8 \(batch-8\)/);
  });

  it('redraws when merchants, reserves or the ledger change', () => {
    const s = game();
    expect(merchantInputsChanged(null, s)).toBe(true);
    expect(merchantInputsChanged(s, s)).toBe(false);
    expect(merchantInputsChanged(s, tick(s, 1_000, P).state)).toBe(false);
    expect(merchantInputsChanged(s, { ...s, reserves: { ...s.reserves } })).toBe(true);
    expect(merchantInputsChanged(s, { ...s, ledger: { ...s.ledger } })).toBe(true);
    expect(merchantInputsChanged(s, { ...s, merchants: [...s.merchants] })).toBe(true);
  });
});
