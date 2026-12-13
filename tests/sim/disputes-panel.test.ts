// The disputes panel's content (R27, R28, R30, R13): each chargeback's reason, original payment,
// approver, debit and evidence deadline, the evidence the merchant can supply with what each answers,
// the win chance before a fight, fights waiting and every outcome in words. The DOM is driven in
// disputes.e2e.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS, type DisputeParams, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { inSentence } from '../../src/sim/disputes.ts';
import type { Payment } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { disputesBacklogText } from '../../src/ui/desk.ts';
import { DISPUTE_HISTORY_SHOWN, deadlineText, disputesInputsChanged, disputesModel, winChanceText } from '../../src/ui/panels/disputes.ts';

const DAY_MS = PARAMS.clock.realMsPerBusinessDay;
const ALL = { proofOfDelivery: 10_000, productDescription: 10_000, transactionRecords: 10_000, refundRecords: 10_000, cardholderCorrespondence: 10_000 };
const NONE = { proofOfDelivery: 0, productDescription: 0, transactionRecords: 0, refundRecords: 0, cardholderCorrespondence: 0 };
function params(over: Partial<DisputeParams> = {}): Params {
  return { ...PARAMS, disputes: { ...PARAMS.disputes, fraudDelayDays: { min: 1, max: 1 }, fightResolveDays: { min: 2, max: 2 }, supplyBps: ALL, ...over } };
}
const P = params();

let n = 0;
function apply(s: GameState, command: Omit<Command, 'id'>, p: Params = P): GameState {
  const out = applyCommand(s, { id: `dp${++n}`, ...command } as Command, p);
  if (out.events.some((e) => e.type === 'commandRejected')) throw new Error(JSON.stringify(out.events));
  return out.state;
}
const toNextOpen = (s: GameState, p: Params = P) => tick(s, DAY_MS - s.clock.msIntoDay, p).state;

function game(): GameState {
  const base = createInitialState(1, P);
  return { ...base, payments: { ...base.payments, scheduled: [], nextSeq: 1 } };
}
function approved(s: GameState, amount: number, threeDs: Payment['signals']['threeDs'] = 'notAuthenticated', p: Params = P): GameState {
  const template = createInitialState(1, P).payments.scheduled[0];
  const id = `pay-d${s.payments.nextSeq}`;
  const payment: Payment = {
    ...template,
    id,
    merchantId: 'm2',
    status: 'pending',
    decision: null,
    capturePostingId: null,
    signals: { ...template.signals, amount, threeDs, cardLast4: '4242' },
    truth: { fraudulent: true, disputed: false },
  };
  // 2 hours into the day: 11:00.
  const at = { ...s, clock: { ...s.clock, msIntoDay: DAY_MS / 4 } };
  return apply({ ...at, payments: { ...at.payments, items: [...at.payments.items, payment], nextSeq: at.payments.nextSeq + 1 } }, { type: 'approvePayment', payload: { paymentId: id } }, p);
}

describe('disputes panel (R27, R28, R30)', () => {
  it('shows nothing to answer before any chargeback', () => {
    const s = game();
    expect(disputesModel(s, P)).toEqual({ open: [], fighting: [], resolved: [], prearb: [], prearbFighting: [], prearbResolved: [] });
    expect(disputesBacklogText(s, P)).toBe('Nothing waiting.');
  });

  it('shows the reason, original payment, approver, debit, deadline and who holds it', () => {
    const s = toNextOpen(approved(game(), 18_000, 'authenticated'));
    const shop = s.merchants.find((m) => m.id === 'm2')!.name;
    const [row] = disputesModel(s, P).open;
    expect(row.chargebackId).toBe('cb-1');
    expect(row.title).toBe(`£180.00 at ${shop}: Fraud: the cardholder says they did not make it`);
    expect(row.fields).toEqual([
      { label: 'Reason', value: 'Fraud: the cardholder says they did not make it' },
      { label: 'Original payment', value: `pay-d1: £180.00 at ${shop}, card •••• 4242, approved Day 1 · 11:00` },
      { label: 'Approved by', value: 'You' },
      { label: 'Debited', value: `£200.00 from cash on Day 2 · 09:00: the £180.00 disputed and a £20.00 fee. A win returns the amount, not the fee. If it is lost, both are recovered from ${shop}’s unsettled funds first, then its reserve, and only the rest from your cash.` },
      { label: 'Evidence deadline', value: 'Day 5 · 17:00 (in 3 business days). Unanswered by then, it is lost by default.' },
      { label: 'Held by', value: 'You' },
    ]);
    expect(row.evidence).toEqual([
      { kind: 'threeDsResult', label: '3-D Secure authentication result', answers: '+100.00% win chance against fraud: the cardholder says they did not make it' },
      { kind: 'proofOfDelivery', label: 'Proof of delivery or collection', answers: '+15.00% win chance against fraud: the cardholder says they did not make it' },
      { kind: 'productDescription', label: 'Product description and terms shown at checkout', answers: '+0.00% win chance against fraud: the cardholder says they did not make it' },
      { kind: 'transactionRecords', label: 'Records showing separate transactions', answers: '+5.00% win chance against fraud: the cardholder says they did not make it' },
      { kind: 'refundRecords', label: 'Refund and returns records', answers: '+0.00% win chance against fraud: the cardholder says they did not make it' },
      { kind: 'cardholderCorrespondence', label: 'Correspondence with the cardholder', answers: '+15.00% win chance against fraud: the cardholder says they did not make it' },
    ]);
    expect(row.noEvidence).toBe('');
    expect(disputesBacklogText(s, P)).toBe('1 to answer; first deadline Day 5 · 17:00.');
  });

  it('counts the deadline down, singular on the last day before it, and says today on the day', () => {
    let s = toNextOpen(approved(game(), 500));
    const c = s.disputes.items[0];
    expect(deadlineText(c, 2, P)).toBe('Day 5 · 17:00 (in 3 business days). Unanswered by then, it is lost by default.');
    expect(deadlineText(c, 4, P)).toBe('Day 5 · 17:00 (in 1 business day). Unanswered by then, it is lost by default.');
    expect(deadlineText(c, 5, P)).toBe('Day 5 · 17:00 (today). Unanswered by then, it is lost by default.');
    s = toNextOpen(toNextOpen(toNextOpen(s)));
    expect(s.clock.day).toBe(5);
    expect(disputesModel(s, P).open[0].fields[4].value).toBe('Day 5 · 17:00 (today). Unanswered by then, it is lost by default.');
  });

  it('says when the merchant can supply nothing, so it can only be accepted', () => {
    const p = params({ supplyBps: NONE });
    const s = toNextOpen(approved(game(), 500, 'notAuthenticated', p), p);
    const [row] = disputesModel(s, p).open;
    expect(row.evidence).toEqual([]);
    expect(row.noEvidence).toBe(`${s.merchants[1].name} can supply no evidence for this one, so it can only be accepted.`);
  });

  it('gives the win chance for the evidence chosen, and the base chance with none', () => {
    const c = { reason: 'goodsNotReceived' as const };
    expect(winChanceText(c, [], P)).toBe('Choose evidence to fight. With none, a fight would win 10.00% of the time.');
    expect(winChanceText(c, ['proofOfDelivery'], P)).toBe('Win chance 70.00% with the evidence chosen.');
    expect(winChanceText(c, ['proofOfDelivery', 'cardholderCorrespondence'], P)).toBe('Win chance 90.00% with the evidence chosen.');
    expect(winChanceText({ reason: 'fraud' }, ['threeDsResult', 'proofOfDelivery'], P)).toBe('Win chance 100.00% with the evidence chosen.');
  });

  it('lists a fight waiting for its result, then the outcome: won with the fee kept', () => {
    let s = toNextOpen(approved(game(), 18_000, 'authenticated'));
    s = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['threeDsResult', 'cardholderCorrespondence'] } });
    const shop = s.merchants[1].name;
    let model = disputesModel(s, P);
    expect(model.open).toEqual([]);
    expect(model.fighting).toEqual([
      'cb-1, £180.00 (Fraud: the cardholder says they did not make it): fought with 3-D Secure authentication result, correspondence with the cardholder; win chance 100.00%; result on Day 4 · 09:00.',
    ]);
    expect(model.resolved).toEqual([]);
    s = toNextOpen(toNextOpen(s));
    model = disputesModel(s, P);
    expect(model.fighting).toEqual([]);
    expect(model.resolved).toEqual([`cb-1, £180.00 at ${shop} (Fraud: the cardholder says they did not make it): won on Day 4 · 09:00. £180.00 returned; the £20.00 fee is not.`]);
  });

  it('says a lost fight, an accepted chargeback and one lost by default with who held it, newest first', () => {
    const lose = params({ baseWinBps: { ...PARAMS.disputes.baseWinBps, fraud: 0 }, answerBps: { ...PARAMS.disputes.answerBps, fraud: { ...PARAMS.disputes.answerBps.fraud, proofOfDelivery: 0 } } });
    let s = approved(approved(approved(game(), 100, 'notAuthenticated', lose), 200, 'notAuthenticated', lose), 300, 'notAuthenticated', lose);
    s = toNextOpen(s, lose);
    s = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['proofOfDelivery'] } }, lose);
    s = apply(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-2' } }, lose);
    for (let i = 0; i < 4; i++) s = toNextOpen(s, lose);
    const shop = s.merchants[1].name;
    expect(disputesModel(s, lose).resolved).toEqual([
      `cb-3, £3.00 at ${shop} (Fraud: the cardholder says they did not make it): lost by default: deadline missed, held by you, at Day 5 · 17:00. £23.00 lost: £0.00 recovered from ${shop}’s unsettled funds, £0.00 from its reserve, £23.00 from your cash.`,
      `cb-2, £2.00 at ${shop} (Fraud: the cardholder says they did not make it): accepted by you on Day 2 · 09:00. £22.00 lost: £5.86 recovered from ${shop}’s unsettled funds, £0.00 from its reserve, £16.14 from your cash.`,
      `cb-1, £1.00 at ${shop} (Fraud: the cardholder says they did not make it): fight lost on Day 4 · 09:00. £21.00 lost: £0.00 recovered from ${shop}’s unsettled funds, £0.00 from its reserve, £21.00 from your cash.`,
    ]);
  });

  it('lists only the newest outcomes', () => {
    let s = game();
    for (let i = 0; i < DISPUTE_HISTORY_SHOWN + 2; i++) s = approved(s, 100 + i);
    s = toNextOpen(s);
    for (const c of s.disputes.items) s = apply(s, { type: 'acceptChargeback', payload: { chargebackId: c.id } });
    const resolved = disputesModel(s, P).resolved;
    expect(resolved).toHaveLength(DISPUTE_HISTORY_SHOWN);
    expect(resolved[0]).toMatch(/^cb-7, /);
    expect(resolved.at(-1)).toMatch(/^cb-3, /);
  });

  it('shows the earliest deadline in the backlog', () => {
    let s = toNextOpen(approved(game(), 100));
    s = toNextOpen(approved(s, 200));
    expect(s.disputes.items.map((c) => c.deadlineDay)).toEqual([5, 6]);
    expect(disputesBacklogText(s, P)).toBe('2 to answer; first deadline Day 5 · 17:00.');
  });

  it('redraws only when disputes, merchants or the day change', () => {
    const s = toNextOpen(approved(game(), 100));
    expect(disputesInputsChanged(null, s)).toBe(true);
    expect(disputesInputsChanged(s, s)).toBe(false);
    expect(disputesInputsChanged(s, tick(s, 1_000, P).state)).toBe(false);
    expect(disputesInputsChanged(s, { ...s, disputes: { ...s.disputes } })).toBe(true);
    expect(disputesInputsChanged(s, { ...s, merchants: [...s.merchants] })).toBe(true);
    expect(disputesInputsChanged(s, { ...s, clock: { ...s.clock, day: s.clock.day + 1 } })).toBe(true);
  });
});

describe('labels inside a sentence', () => {
  it('lower the first letter only', () => {
    expect(inSentence('3-D Secure authentication result')).toBe('3-D Secure authentication result');
    expect(inSentence('Goods not received')).toBe('goods not received');
    expect(inSentence('')).toBe('');
  });
});
