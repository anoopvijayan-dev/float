// Pre-arbitration (R29, R30, R31, R81): a won fight contested again at the parameter rate opens a
// case with its own deadline and a larger fee at stake; the player or a disputes analyst accepts it
// (the amount again, no fee) or fights it once more (a loss costs the amount and the fee), and that
// outcome is final. Unanswered at its deadline it is lost by default, named against who held it.
// What a lost case costs is recovered by the waterfall. Switched off by build flag, no case opens and
// any open are withdrawn.
import { describe, expect, it } from 'vitest';
import { PARAMS, type DisputeParams, type Params, type PrearbParams, type WorkParams } from '../../src/params/params.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { chargebackDone, compactState } from '../../src/save/compact.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { LOST_BY_DEFAULT_TEXT, type Chargeback } from '../../src/sim/disputes.ts';
import { paymentTrails, moneyCauses } from '../../src/sim/explain.ts';
import { balance, merchantAccount, trialBalance } from '../../src/sim/ledger.ts';
import type { Payment, ThreeDsResult } from '../../src/sim/payments.ts';
import {
  contestWins,
  prearbError,
  prearbOf,
  prearbParamsErrors,
  prearbQueue,
  prearbWinBps,
  prearbWorthFighting,
  setPrearbEnabled,
  type PrearbCase,
} from '../../src/sim/prearb.ts';
import { merchantsWithOpenChargebacks } from '../../src/sim/reserves.ts';
import { unsettledFunds } from '../../src/sim/settlement.ts';
import type { StaffMember } from '../../src/sim/staff/hiring.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { DISPUTES_WORK, prearbSignals } from '../../src/sim/staff/stations/disputes.ts';
import { noteIncidents } from '../../src/sim/staff/incidents.ts';
import { openEscalations, setRules } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { lossesByReason } from '../../src/sim/story.ts';
import { disputesBacklogText } from '../../src/ui/desk.ts';
import { feedEntries } from '../../src/ui/feed.ts';
import { costText } from '../../src/ui/incident.ts';
import { lineText, paymentView } from '../../src/ui/panels/ledger.ts';
import { disputesModel } from '../../src/ui/panels/disputes.ts';
import { stationsBacklog } from '../../src/ui/stations.ts';
import { member } from './bank.fixtures.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;
const CB_FEE = P.payments.chargebackFeePence;
const ALL_SUPPLIED = { proofOfDelivery: 10_000, productDescription: 10_000, transactionRecords: 10_000, refundRecords: 10_000, cardholderCorrespondence: 10_000 };

function params(disputes: Partial<DisputeParams>, prearb: Partial<PrearbParams>, work: Partial<WorkParams> = {}): Params {
  return { ...P, disputes: { ...P.disputes, ...disputes }, prearb: { ...P.prearb, ...prearb }, work: { ...P.work, ...work } };
}

/** Fraud arrives 2 business days after approval, a fight and a case fight resolve in 2, every fight won is contested, staff never slip. */
const FIXED_DISPUTES: Partial<DisputeParams> = { fraudDelayDays: { min: 2, max: 2 }, nonFraudDelayDays: { min: 3, max: 3 }, fightResolveDays: { min: 2, max: 2 }, supplyBps: ALL_SUPPLIED };
const EXACT: Partial<WorkParams> = { slipBaseBps: 0, slipPerSkillBps: 0, judgementBaseBps: 0, judgementPerSkillBps: 0 };
const CONTESTED = params(FIXED_DISPUTES, { contestBps: 10_000, resolveDays: { min: 2, max: 2 } }, EXACT);
/** A case fight always won, or always lost. */
const CASE_WON = params(FIXED_DISPUTES, { contestBps: 10_000, resolveDays: { min: 2, max: 2 }, winShareBps: 10_000 }, EXACT);
const CASE_LOST = params(FIXED_DISPUTES, { contestBps: 10_000, resolveDays: { min: 2, max: 2 }, winShareBps: 0 }, EXACT);
const NEVER = params(FIXED_DISPUTES, { contestBps: 0 }, EXACT);

let ids = 0;
function command(s: GameState, type: Command['type'], payload: unknown, p: Params): { state: GameState; events: readonly SimEvent[] } {
  return applyCommand(s, { id: `pa${++ids}`, type, payload } as Command, p);
}
function apply(s: GameState, type: Command['type'], payload: unknown, p: Params): { state: GameState; events: readonly SimEvent[] } {
  const out = command(s, type, payload, p);
  const rejected = out.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(`rejected: ${JSON.stringify(rejected)}`);
  return out;
}
function rejection(s: GameState, type: Command['type'], payload: unknown, p: Params): string {
  const out = command(s, type, payload, p);
  expect(out.state).toBe(s);
  const e = out.events.find((x) => x.type === 'commandRejected');
  if (e === undefined || e.type !== 'commandRejected') throw new Error('not rejected');
  return e.reason;
}
const ofType = <T extends SimEvent['type']>(events: readonly SimEvent[], type: T) => events.filter((e): e is Extract<SimEvent, { type: T }> => e.type === type);

/** A game on day 1 with pre-arbitration on (or off) and nothing scheduled, so only the payments a test adds are in play. */
function game(preArbitration = true, seed = 1): GameState {
  const base = createInitialState(seed, P, { preArbitration });
  return { ...base, payments: { ...base.payments, scheduled: [], nextSeq: 1 } };
}

/** Approves a payment the test makes, with its hidden truth, and returns its id. */
function approved(s: GameState, p: Params, t: { amount?: number; fraudulent?: boolean; disputed?: boolean; threeDs?: ThreeDsResult } = {}): { state: GameState; id: string } {
  const template = createInitialState(1, P).payments.scheduled[0];
  const id = `pay-t${s.payments.nextSeq}`;
  const payment: Payment = {
    ...template,
    id,
    merchantId: 'm2',
    status: 'pending',
    decision: null,
    capturePostingId: null,
    signals: { ...template.signals, amount: t.amount ?? 18_000, threeDs: t.threeDs ?? 'authenticated' },
    truth: { fraudulent: t.fraudulent ?? true, disputed: t.disputed ?? false },
  };
  const added = { ...s, payments: { ...s.payments, items: [...s.payments.items, payment], nextSeq: s.payments.nextSeq + 1 } };
  return { state: apply(added, 'approvePayment', { paymentId: id }, p).state, id };
}

/** Plays on to the open (09:00) of business day `day`, collecting every event on the way. */
function toOpen(s: GameState, day: number, p: Params, events: SimEvent[] = []): GameState {
  let current = s;
  while (current.clock.day < day) {
    const out = tick(current, DAY_MS - current.clock.msIntoDay, p);
    events.push(...out.events);
    current = out.state;
  }
  return current;
}

/** Plays on to just before the cutoff of the current day. */
const toJustBeforeCutoff = (s: GameState, p: Params, events: SimEvent[] = []): GameState => {
  const out = tick(s, DAY_MS - s.clock.msIntoDay - 1, p);
  events.push(...out.events);
  return out.state;
};

const cb = (s: GameState): Chargeback => {
  expect(s.disputes.items).toHaveLength(1);
  return s.disputes.items[0];
};
const caseOf = (s: GameState): PrearbCase => cb(s).prearb as PrearbCase;

/**
 * A fraud with a 3-D Secure result approved on day 1, charged back on day 3 and fought that day with
 * the result, won at day 5's open: the state at day 5's open, and the events of the way there.
 */
function wonOnDay5(p: Params, amount = 18_000, preArbitration = true): { state: GameState; events: SimEvent[] } {
  const made = approved(game(preArbitration), p, { amount });
  let s = toOpen(made.state, 3, p);
  s = apply(s, 'fightChargeback', { chargebackId: cb(s).id, evidence: ['threeDsResult'] }, p).state;
  const events: SimEvent[] = [];
  s = toOpen(s, 5, p, events);
  expect(cb(s).status).toBe('won');
  return { state: s, events };
}

describe('a won fight contested again opens a pre-arbitration case (R29)', () => {
  it('opens one at the open of the day the fight was won, with its own deadline and the larger fee, and moves no money', () => {
    const { state: s, events } = wonOnDay5(CONTESTED);
    expect(caseOf(s)).toEqual({ id: 'pa-1', openedDay: 5, deadlineDay: 5 + P.prearb.responseDays, amount: 18_000, fee: P.prearb.feePence, heldBy: 'player', status: 'open', response: null, outcome: null });
    expect(P.prearb.feePence).toBeGreaterThan(CB_FEE);
    expect(ofType(events, 'prearbOpened')).toEqual([{ type: 'prearbOpened', caseId: 'pa-1', chargebackId: 'cb-1', merchantId: 'm2', amount: 18_000, fee: P.prearb.feePence, deadlineDay: 7 }]);
    // The win returned the amount; only the chargeback fee is out of cash.
    expect(balance(s.ledger, 'cash')).toBe(P.money.startingCashPence - CB_FEE);
    expect(ofType(events, 'chargebackWon')).toHaveLength(1);
    expect(prearbQueue(s).map((c) => c.prearb?.id)).toEqual(['pa-1']);
    expect(prearbOf(s)).toMatchObject({ enabled: true, nextSeq: 2 });
  });

  it('opens none when the issuer does not contest, and none while pre-arbitration is off, drawing nothing then', () => {
    const never = wonOnDay5(NEVER).state;
    expect(cb(never).prearb).toBeUndefined();
    expect(prearbOf(never).nextSeq).toBe(1);
    expect(prearbOf(never).rng).not.toEqual(game().prearb?.rng);
    const off = wonOnDay5(CONTESTED, 18_000, false).state;
    expect(cb(off).prearb).toBeUndefined();
    expect(prearbOf(off)).toEqual(game(false).prearb);
  });

  it('draws the contest at the rate given: 1 basis point below certain is not certain', () => {
    const s = wonOnDay5(NEVER).state;
    const won = [cb(s).id];
    const strip = { ...s, disputes: { ...s.disputes, items: s.disputes.items.map((c) => ({ ...c, prearb: undefined })) } } as GameState;
    expect(contestWins(strip, won, 5, params({}, { contestBps: 10_000 })).events).toHaveLength(1);
    expect(contestWins(strip, won, 5, params({}, { contestBps: 0 })).events).toHaveLength(0);
    // Over many games, a rate of 25% opens about a quarter of them.
    let opened = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const g = { ...strip, prearb: { ...prearbOf(strip), rng: createInitialState(seed, P, { preArbitration: true }).prearb?.rng ?? prearbOf(strip).rng } };
      opened += contestWins(g, won, 5, params({}, { contestBps: 2_500 })).events.length;
    }
    expect(opened).toBeGreaterThan(70);
    expect(opened).toBeLessThan(130);
    expect(() => contestWins(strip, ['cb-9'], 5, CONTESTED)).toThrow('chargeback cb-9 is not a fight just won');
  });

  it('never opens one for a fight lost, a chargeback accepted, or one lost by default', () => {
    const lostFight = params({ ...FIXED_DISPUTES, baseWinBps: { ...P.disputes.baseWinBps, goodsNotReceived: 0 } }, { contestBps: 10_000 });
    let s = approved(game(), lostFight, { fraudulent: false, disputed: true, threeDs: 'notAuthenticated' }).state;
    s = toOpen(s, 4, lostFight);
    const c = cb(s);
    const evidence = c.available.filter((k) => lostFight.disputes.answerBps[c.reason][k] === 0).slice(0, 1);
    if (evidence.length > 0) {
      s = apply(s, 'fightChargeback', { chargebackId: c.id, evidence }, lostFight).state;
      s = toOpen(s, 7, lostFight);
      expect(cb(s).status).toBe('lost');
      expect(cb(s).prearb).toBeUndefined();
    }
    const accepted = apply(toOpen(approved(game(), CONTESTED).state, 3, CONTESTED), 'acceptChargeback', { chargebackId: 'cb-1' }, CONTESTED).state;
    expect(cb(toOpen(accepted, 9, CONTESTED)).prearb).toBeUndefined();
    const ignored = toOpen(toOpen(approved(game(), CONTESTED).state, 3, CONTESTED), 9, CONTESTED);
    expect(cb(ignored).status).toBe('lostByDefault');
    expect(cb(ignored).prearb).toBeUndefined();
  });
});

describe('accepting a case: the amount again, no fee, recovered by the waterfall (R29, R31)', () => {
  it('debits the amount alone, records the outcome as final, and recovers it from the merchant first', () => {
    const s = wonOnDay5(CONTESTED).state;
    const funds = unsettledFunds(s, 'm2', CONTESTED).total;
    const cashBefore = balance(s.ledger, 'cash');
    const out = apply(s, 'acceptPrearb', { caseId: 'pa-1' }, CONTESTED);
    const after = out.state;
    const c = caseOf(after);
    const at = { day: 5, minute: minuteOfDay(s.clock, P.clock) };
    expect(c.status).toBe('accepted');
    expect(c.response).toEqual({ action: 'accept', by: 'player', ...at, evidence: [], winBps: 0, resolveDay: null });
    expect(c.outcome).toMatchObject({ result: 'accepted', ...at, text: 'accepted', heldBy: 'player', charged: 18_000 });
    const debit = after.ledger.postings.find((p) => p.id === c.outcome?.postingId);
    expect(debit?.lines).toEqual([
      { account: 'chargebackLosses', amount: 18_000 },
      { account: 'cash', amount: -18_000 },
    ]);
    // The waterfall: unsettled funds first, nothing held in reserve, only the rest from cash.
    const r = cb(after).recovery;
    expect(r).toMatchObject({ total: 18_000, fromUnsettled: Math.min(18_000, funds), fromReserve: 0, fromCash: 18_000 - Math.min(18_000, funds), ...at });
    // Cash pays the amount at once; the merchant's part comes off its unsettled funds, so the loss left on the books is the cash part.
    expect(balance(after.ledger, 'cash')).toBe(cashBefore - 18_000);
    expect(balance(after.ledger, 'chargebackLosses') - balance(s.ledger, 'chargebackLosses')).toBe(r?.fromCash);
    expect(balance(after.ledger, merchantAccount('m2', 'unsettled')) - balance(s.ledger, merchantAccount('m2', 'unsettled'))).toBe(r?.fromUnsettled);
    expect(r?.fromUnsettled).toBe(funds);
    expect(r?.fromCash).toBeGreaterThan(0);
    expect(trialBalance(after.ledger)).toBe(0n);
    expect(ofType(out.events, 'prearbAccepted')).toEqual([{ type: 'prearbAccepted', caseId: 'pa-1', chargebackId: 'cb-1', by: 'player' }]);
    expect(ofType(out.events, 'prearbRecovered')).toEqual([
      { type: 'prearbRecovered', caseId: 'pa-1', chargebackId: 'cb-1', merchantId: 'm2', total: 18_000, fromUnsettled: r?.fromUnsettled, fromReserve: 0, fromCash: r?.fromCash, debitPostingId: debit?.id, postingId: r?.postingId },
    ]);
    // The chargeback itself stays won: its first outcome does not change.
    expect(cb(after).status).toBe('won');
  });

  it('leaves nothing on the books from your cash when the merchant’s unsettled funds cover it (P4)', () => {
    // A genuine £500.00 sale at the same merchant leaves funds to recover from.
    const sale = approved(game(), CONTESTED, { amount: 50_000, fraudulent: false });
    const made = approved(sale.state, CONTESTED, { amount: 2_000 });
    let s = toOpen(made.state, 3, CONTESTED);
    s = apply(s, 'fightChargeback', { chargebackId: 'cb-1', evidence: ['threeDsResult'] }, CONTESTED).state;
    s = toOpen(s, 5, CONTESTED);
    expect(unsettledFunds(s, 'm2', CONTESTED).total).toBeGreaterThan(2_000);
    const after = apply(s, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CASE_LOST).state;
    const lost = toOpen(after, 7, CASE_LOST);
    const total = 2_000 + P.prearb.feePence;
    expect(cb(lost).recovery).toMatchObject({ total, fromUnsettled: total, fromReserve: 0, fromCash: 0 });
    expect(balance(lost.ledger, 'chargebackLosses') + balance(lost.ledger, 'chargebackFees')).toBe(balance(s.ledger, 'chargebackLosses') + balance(s.ledger, 'chargebackFees'));
  });
});

describe('fighting a case once more: a final result (R29)', () => {
  it('fights with the evidence chosen, at a share of the first fight’s win chance, resolving on the day drawn', () => {
    const s = wonOnDay5(CONTESTED).state;
    const out = apply(s, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CONTESTED);
    const c = caseOf(out.state);
    expect(c.status).toBe('fighting');
    expect(c.response).toMatchObject({ action: 'fight', by: 'player', day: 5, evidence: ['threeDsResult'], winBps: 6_000, resolveDay: 7 });
    expect(ofType(out.events, 'prearbFought')).toEqual([{ type: 'prearbFought', caseId: 'pa-1', chargebackId: 'cb-1', by: 'player', evidence: ['threeDsResult'], winBps: 6_000, resolveDay: 7 }]);
    // Nothing moves until the result.
    expect(out.state.ledger).toBe(s.ledger);
  });

  it('a case fight won ends it with nothing more to pay, at the open of its result day and not before', () => {
    const s = apply(wonOnDay5(CASE_WON).state, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CASE_WON).state;
    const day6 = toOpen(s, 6, CASE_WON);
    expect(caseOf(day6).status).toBe('fighting');
    const events: SimEvent[] = [];
    const day7 = toOpen(day6, 7, CASE_WON, events);
    expect(caseOf(day7).status).toBe('won');
    expect(caseOf(day7).outcome).toEqual({ result: 'won', day: 7, minute: P.clock.openMinute, text: 'won', heldBy: 'player', charged: 0, postingId: null });
    expect(ofType(events, 'prearbWon')).toEqual([{ type: 'prearbWon', caseId: 'pa-1', chargebackId: 'cb-1' }]);
    expect(cb(day7).recovery).toBeNull();
    expect(day7.ledger.postings.filter((p) => p.lines.some((l) => l.account === 'chargebackLosses' || l.account === 'chargebackFees')).length).toBe(2);
  });

  it('a case fight lost costs the amount and the larger fee, recovered by the waterfall', () => {
    const s = apply(wonOnDay5(CASE_LOST).state, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CASE_LOST).state;
    const events: SimEvent[] = [];
    const before = toOpen(s, 6, CASE_LOST);
    const funds = unsettledFunds(before, 'm2', CASE_LOST).total;
    const day7 = toOpen(before, 7, CASE_LOST, events);
    const c = caseOf(day7);
    const fee = P.prearb.feePence;
    expect(c.status).toBe('lost');
    expect(c.outcome).toMatchObject({ result: 'lost', day: 7, minute: P.clock.openMinute, text: 'lost', heldBy: 'player', charged: 18_000 + fee });
    const debit = day7.ledger.postings.find((p) => p.id === c.outcome?.postingId);
    expect(debit?.lines).toEqual([
      { account: 'chargebackLosses', amount: 18_000 },
      { account: 'chargebackFees', amount: fee },
      { account: 'cash', amount: -(18_000 + fee) },
    ]);
    expect(cb(day7).recovery).toMatchObject({ total: 18_000 + fee, fromReserve: 0 });
    const r = cb(day7).recovery;
    expect((r?.fromUnsettled ?? 0) + (r?.fromCash ?? 0)).toBe(18_000 + fee);
    expect(r?.fromUnsettled).toBeLessThanOrEqual(funds);
    expect(ofType(events, 'prearbLost')).toEqual([{ type: 'prearbLost', caseId: 'pa-1', chargebackId: 'cb-1' }]);
    expect(trialBalance(day7.ledger)).toBe(0n);
  });

  it('is final: no second response, no second case, whatever the outcome', () => {
    for (const p of [CASE_WON, CASE_LOST]) {
      let s = apply(wonOnDay5(p).state, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, p).state;
      expect(rejection(s, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, p)).toBe('pre-arbitration case pa-1 has already been responded to');
      s = toOpen(s, 12, p);
      expect(rejection(s, 'acceptPrearb', { caseId: 'pa-1' }, p)).toBe('pre-arbitration case pa-1 has already been responded to');
      expect(s.disputes.items.filter((c) => c.prearb !== undefined)).toHaveLength(1);
      expect(prearbOf(s).nextSeq).toBe(2);
    }
    const accepted = apply(wonOnDay5(CONTESTED).state, 'acceptPrearb', { caseId: 'pa-1' }, CONTESTED).state;
    expect(rejection(accepted, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CONTESTED)).toBe('pre-arbitration case pa-1 has already been responded to');
  });

  it('wins at the share of the first fight’s chance, rounded down', () => {
    expect(prearbWinBps('fraud', ['threeDsResult'], P)).toBe(6_000);
    // Goods not received with proof of delivery: 10% + 60% = 70% at first.
    expect(prearbWinBps('goodsNotReceived', ['proofOfDelivery'], params({}, { winShareBps: 3_333 }))).toBe(2_333);
    expect(prearbWinBps('goodsNotReceived', ['proofOfDelivery'], params({}, { winShareBps: 3_335 }))).toBe(2_334);
    expect(prearbWinBps('goodsNotReceived', [], params({}, { winShareBps: 10_000 }))).toBe(1_000);
    expect(prearbWinBps('goodsNotReceived', ['proofOfDelivery'], params({}, { winShareBps: 0 }))).toBe(0);
  });
});

describe('a case unanswered at its deadline is lost by default (R30)', () => {
  it('stays open to its deadline’s cutoff, then is lost by default with who held it, the amount and the fee', () => {
    let s = wonOnDay5(CONTESTED).state;
    s = toJustBeforeCutoff(toOpen(s, 7, CONTESTED), CONTESTED);
    expect(caseOf(s).status).toBe('open');
    expect(prearbError(s, 'pa-1')).toBeNull();
    const events: SimEvent[] = [];
    const after = toOpen(s, 8, CONTESTED, events);
    const c = caseOf(after);
    expect(c.status).toBe('lostByDefault');
    expect(c.outcome).toMatchObject({ result: 'lostByDefault', day: 7, minute: P.clock.cutoffMinute, text: LOST_BY_DEFAULT_TEXT, heldBy: 'player', charged: 18_000 + P.prearb.feePence });
    expect(ofType(events, 'prearbLostByDefault')).toEqual([{ type: 'prearbLostByDefault', caseId: 'pa-1', chargebackId: 'cb-1', heldBy: 'player', deadlineDay: 7 }]);
    expect(cb(after).recovery?.total).toBe(18_000 + P.prearb.feePence);
    expect(rejection(after, 'acceptPrearb', { caseId: 'pa-1' }, CONTESTED)).toBe('pre-arbitration case pa-1 has already been responded to');
  });

  it('refuses a response once the deadline day has passed', () => {
    const s = wonOnDay5(CONTESTED).state;
    const late = { ...s, clock: { ...s.clock, day: 8 } };
    expect(prearbError(late, 'pa-1')).toBe("pre-arbitration case pa-1's deadline has passed");
    expect(prearbError({ ...s, clock: { ...s.clock, day: 7 } }, 'pa-1')).toBeNull();
  });
});

describe('the commands (R21)', () => {
  it('refuses bad payloads, unknown cases and evidence the merchant cannot supply, changing nothing', () => {
    const s = wonOnDay5(params({ ...FIXED_DISPUTES, supplyBps: { ...ALL_SUPPLIED, refundRecords: 0 } }, { contestBps: 10_000 }, EXACT)).state;
    const p = CONTESTED;
    expect(rejection(s, 'acceptPrearb', { caseId: 'pa-9' }, p)).toBe('no pre-arbitration case pa-9');
    expect(rejection(s, 'acceptPrearb', { caseId: 7 }, p)).toBe('case id must be text');
    expect(rejection(s, 'acceptPrearb', { caseId: '' }, p)).toBe('case id must be 1 to 32 characters');
    expect(rejection(s, 'acceptPrearb', { caseId: 'x'.repeat(33) }, p)).toBe('case id must be 1 to 32 characters');
    expect(prearbError(s, 'x'.repeat(32))).toBe(`no pre-arbitration case ${'x'.repeat(32)}`);
    expect(rejection(s, 'acceptPrearb', { caseId: 'pa-1', extra: 1 }, p)).toBe('accepting takes a case id');
    expect(rejection(s, 'acceptPrearb', null, p)).toBe('accepting takes a case id');
    expect(rejection(s, 'fightPrearb', { caseId: 'pa-1' }, p)).toBe('fighting takes a case id and evidence');
    expect(rejection(s, 'fightPrearb', { caseId: 'pa-1', evidence: [] }, p)).toBe('a fight needs at least one piece of evidence');
    expect(rejection(s, 'fightPrearb', { caseId: 'pa-1', evidence: ['refundRecords'] }, p)).toBe('the merchant cannot supply refund and returns records');
    expect(rejection(s, 'fightPrearb', { caseId: 'pa-1', evidence: ['nope'] }, p)).toBe('evidence must be a list of evidence kinds');
    expect(rejection(s, 'fightPrearb', { caseId: 'cb-1', evidence: ['threeDsResult'] }, p)).toBe('no pre-arbitration case cb-1');
  });

  it('applies a repeated command id once (P8)', () => {
    const s = wonOnDay5(CONTESTED).state;
    const c = { id: 'same-id', type: 'acceptPrearb', payload: { caseId: 'pa-1' } } as Command;
    const once = applyCommand(s, c, CONTESTED).state;
    const twice = applyCommand(once, c, CONTESTED);
    expect(twice.state).toBe(once);
    expect(twice.events).toEqual([{ type: 'commandIgnored', id: 'same-id', reason: 'already applied' }]);
  });
});

describe('disputes analysts work cases by their rules (R29, R49, R50, R51, R54)', () => {
  const analyst = (over: Partial<StaffMember> = {}): StaffMember => member({ id: 'staff-1', role: 'disputesAnalyst', skill: 3, capacity: 100, salaryPence: 0, ...over });
  const withAnalyst = (s: GameState, rules: RuleSet, over: Partial<StaffMember> = {}): GameState => {
    const hired = { ...s, staff: { ...s.staff, members: [...s.staff.members, analyst(over)] } };
    return setRules(hired, 'staff-1', rules, { day: s.clock.day, minute: minuteOfDay(s.clock, P.clock) }).state;
  };
  const play = (s: GameState, ms: number, p: Params, events: SimEvent[] = []): GameState => {
    let current = s;
    for (let left = ms; left > 0; left -= 1_000) {
      const out = tick(current, Math.min(1_000, left), p);
      events.push(...out.events);
      current = out.state;
    }
    return current;
  };

  it('a rule that says fight fights the case with the best evidence, recorded against the rule', () => {
    const s = withAnalyst(wonOnDay5(CASE_WON).state, { rules: [{ conditions: [{ signal: 'winChance', comparison: 'ge', value: 5_000 }], action: 'fight' }], fallback: { action: 'accept' } });
    const after = play(s, DAY_MS / 4, CASE_WON);
    const c = caseOf(after);
    expect(c.status).toBe('fighting');
    expect(c.heldBy).toBe('staff-1');
    expect(c.response).toMatchObject({ action: 'fight', by: 'staff-1', evidence: ['threeDsResult', 'proofOfDelivery', 'transactionRecords', 'cardholderCorrespondence'] });
    const d = after.work.decisions.filter((x) => x.itemId === 'pa-1');
    expect(d).toHaveLength(1);
    // Made the moment their allowance first allows an item (1.2 s into the day at 100 a day: 09:04), not at the end of a tick.
    expect(d[0]).toMatchObject({ station: 'disputes', day: 5, minute: 544, source: { kind: 'rule', index: 0 }, intended: 'fight', done: 'fight', mistake: null });
  });

  it('a case’s signals are its own: its amount, its deadline and the final fight’s win chance', () => {
    const s = wonOnDay5(CONTESTED).state;
    expect(prearbSignals(s, cb(s), P)).toEqual({ reason: 'fraud', amount: 18_000, winChance: 10_000 * 0.6, threeDsEvidence: 'yes', daysToDeadline: 2 });
    expect(DISPUTES_WORK.deadline(s, 'pa-1', P)).toEqual({ day: 7, minute: P.clock.cutoffMinute });
  });

  it('accepting a case a final fight was worth is a costly “your rule” mistake that raises an incident', () => {
    const s = withAnalyst(wonOnDay5(CONTESTED).state, { rules: [], fallback: { action: 'accept' } });
    const events: SimEvent[] = [];
    const after = play(s, DAY_MS / 4, CONTESTED, events);
    expect(caseOf(after)).toMatchObject({ status: 'accepted', heldBy: 'staff-1' });
    expect(after.work.decisions.find((x) => x.itemId === 'pa-1')).toMatchObject({ done: 'accept', mistake: 'yourRule', source: { kind: 'fallback' } });
    const incident = after.incidents.items.find((i) => i.costs.some((c) => c.chargebackId === 'cb-1'));
    expect(incident).toMatchObject({ staffId: 'staff-1', mistake: 'yourRule', station: 'disputes' });
    const cost = incident?.costs.find((c) => c.chargebackId === 'cb-1');
    expect(cost).toMatchObject({ cause: 'chargebackAccepted', amount: 18_000, fromCash: cb(after).recovery?.fromCash });
    expect(cost?.postingIds).toEqual([caseOf(after).outcome?.postingId, ...(cb(after).recovery?.postingId == null ? [] : [cb(after).recovery?.postingId])]);
    if (cost === undefined) throw new Error('no cost');
    expect(costText(after, cost, P)).toMatch(/^Pre-arbitration case pa-1 on cb-1 \(pay-t1 at [^)]+\), a chargeback won on the first fight, was accepted though a final fight was worth more on average: £180\.00 lost, the amount alone\./);
  });

  it('the right call is to fight only when it costs less on average than accepting', () => {
    // Amount £100, fee £100: fighting at 50% costs as much as accepting, so accepting is right.
    expect(prearbWorthFighting({ amount: 10_000, fee: 10_000 }, 5_000)).toBe(false);
    expect(prearbWorthFighting({ amount: 10_000, fee: 10_000 }, 5_001)).toBe(true);
    expect(prearbWorthFighting({ amount: 10_000, fee: 10_000 }, 4_999)).toBe(false);
    const s = wonOnDay5(CONTESTED).state;
    expect(DISPUTES_WORK.rightCall(s, 'pa-1', P)).toBe('fight');
    expect(DISPUTES_WORK.costly(s, 'pa-1', 'accept', P)).toBe(true);
    expect(DISPUTES_WORK.costly(s, 'pa-1', 'fight', P)).toBe(false);
    const hopeless = params({}, { winShareBps: 0 });
    expect(DISPUTES_WORK.rightCall(s, 'pa-1', hopeless)).toBe('accept');
    expect(DISPUTES_WORK.costly(s, 'pa-1', 'accept', hopeless)).toBe(false);
  });

  it('an escalation hands the case to the player with its deadline, in their own queue', () => {
    const s = withAnalyst(wonOnDay5(CONTESTED).state, { rules: [], fallback: { action: 'escalate' } });
    const after = play(s, DAY_MS / 4, CONTESTED);
    expect(caseOf(after)).toMatchObject({ status: 'open', heldBy: 'player' });
    const open = openEscalations(after);
    expect(open.map((e) => [e.itemId, e.deadlineDay, e.deadlineMinute])).toEqual([['pa-1', 7, P.clock.cutoffMinute]]);
    // Past its deadline day it is no longer the player's to answer, even before the books catch up.
    expect(openEscalations({ ...after, clock: { ...after.clock, day: 8 } })).toEqual([]);
    expect(openEscalations({ ...after, clock: { ...after.clock, day: 7 } }).map((e) => e.itemId)).toEqual(['pa-1']);
    // The player answers it themselves; then it is no longer open.
    const answered = apply(after, 'acceptPrearb', { caseId: 'pa-1' }, CONTESTED).state;
    expect(openEscalations(answered)).toEqual([]);
  });

  it('an overloaded analyst who never reaches a case lets it be lost by default in their name: a missed deadline, a slip', () => {
    // With no capacity, the case is given to them but never worked.
    const s = withAnalyst(wonOnDay5(CONTESTED).state, { rules: [], fallback: { action: 'fight' } }, { capacity: 0 });
    const events: SimEvent[] = [];
    const after = toOpen(s, 8, CONTESTED, events);
    expect(caseOf(after)).toMatchObject({ status: 'lostByDefault', heldBy: 'staff-1', outcome: { heldBy: 'staff-1', text: LOST_BY_DEFAULT_TEXT } });
    expect(after.work.missed).toEqual([{ staffId: 'staff-1', chargebackId: 'pa-1', deadlineDay: 7, mistake: 'slip' }]);
    expect(ofType(events, 'deadlineMissed')).toEqual([{ type: 'deadlineMissed', staffId: 'staff-1', chargebackId: 'pa-1', deadlineDay: 7 }]);
    const incident = after.incidents.items.find((i) => i.costs.some((c) => c.cause === 'deadlineMissed'));
    expect(incident).toMatchObject({ staffId: 'staff-1', mistake: 'slip' });
    expect(incident?.costs[0]).toMatchObject({ chargebackId: 'cb-1', amount: 18_000 + P.prearb.feePence, decisionId: null });
    // The incident names the case that was lost, and says the chargeback itself was won (R53).
    const cost = incident?.costs[0];
    if (cost === undefined) throw new Error('no cost');
    const lost = `£${((18_000 + P.prearb.feePence) / 100).toFixed(2)}`;
    const text = costText(after, cost, P);
    expect(text).toMatch(new RegExp(`^Pre-arbitration case pa-1 on cb-1 \\(pay-t1 at [^)]+\\), a chargeback won on the first fight, was lost by default: deadline missed\\. ${lost.replace('.', '\\.')} lost, the amount and the pre-arbitration fee\\.`));
    expect(text).not.toMatch(/^cb-1/);
    // Without the case on the chargeback, it reads as the chargeback's own loss.
    const plain = { ...after, disputes: { ...after.disputes, items: after.disputes.items.map((c) => ({ ...c, prearb: undefined })) } };
    expect(costText(plain, cost, P)).toMatch(/^cb-1 on pay-t1 at .+ was lost by default: deadline missed\./);
  });

  it('works the nearest deadline first, a chargeback before a case on the same day', () => {
    const s = wonOnDay5(CONTESTED).state;
    const c = cb(s);
    const pa = c.prearb as PrearbCase;
    const mine = { ...c, prearb: { ...pa, heldBy: 'staff-1' as const } };
    const other = (id: string, deadlineDay: number): Chargeback => ({ ...c, id, status: 'open', outcome: null, response: null, deadlineDay, heldBy: 'staff-1', prearb: undefined });
    const order = (items: Chargeback[]) => DISPUTES_WORK.queue({ ...s, disputes: { ...s.disputes, items } }, analyst(), P);
    expect(order([mine, other('cb-2', 8)])).toEqual(['pa-1', 'cb-2']);
    expect(order([mine, other('cb-2', 6)])).toEqual(['cb-2', 'pa-1']);
    expect(order([mine, other('cb-2', 7)])).toEqual(['cb-2', 'pa-1']);
    expect(order([other('cb-12', 7), other('cb-3', 7)])).toEqual(['cb-3', 'cb-12']);
    expect(DISPUTES_WORK.queueSize({ ...s, disputes: { ...s.disputes, items: [mine, other('cb-2', 8)] } }, analyst(), 1, P)).toBe(2);
  });

  it('a case lost on a payment approved by mistake adds what it took to that approval’s traced cost', () => {
    const lost = toOpen(wonOnDay5(CONTESTED).state, 8, CONTESTED);
    const c = cb(lost);
    const r = c.recovery;
    if (r === null) throw new Error('not recovered');
    const traced = { cause: 'chargedBack' as const, decisionId: 'dec-1', paymentId: 'pay-t1', chargebackId: 'cb-1', settlementDay: null, day: 3, minute: 540, amount: 20_000, fromCash: 2_000, postingIds: ['p-x'] };
    const incident = { id: 'inc-1', staffId: 'staff-1' as const, station: 'authorisation' as const, mistake: 'slip' as const, source: null, rule: null, fallback: null, day: 3, minute: 540, costs: [traced], status: 'open' as const, response: null };
    const staffed: GameState = { ...lost, staff: { ...lost.staff, members: [analyst()] }, incidents: { ...lost.incidents, items: [incident] } };
    const event = { type: 'prearbRecovered' as const, caseId: 'pa-1', chargebackId: 'cb-1', merchantId: 'm2', total: r.total, fromUnsettled: r.fromUnsettled, fromReserve: r.fromReserve, fromCash: r.fromCash, debitPostingId: c.prearb?.outcome?.postingId as string, postingId: r.postingId };
    const noted = noteIncidents(staffed, [event], P).state.incidents.items[0].costs[0];
    expect(noted.fromCash).toBe(2_000 + r.fromCash);
    expect(noted.postingIds).toEqual(['p-x', event.debitPostingId, ...(r.postingId === null ? [] : [r.postingId])]);
    expect(noted.amount).toBe(20_000);
    // A cost traced to another chargeback is left alone.
    const elsewhere = noteIncidents({ ...staffed, incidents: { ...staffed.incidents, items: [{ ...incident, costs: [{ ...traced, chargebackId: 'cb-9' }] }] } }, [event], P).state.incidents.items[0].costs[0];
    expect(elsewhere.fromCash).toBe(2_000);
  });

  it('the station counts cases in its backlog', () => {
    const s = wonOnDay5(CONTESTED).state;
    expect(disputesBacklogText(s, P)).toBe('1 to answer; first deadline Day 7 · 17:00.');
    expect(disputesBacklogText(apply(s, 'acceptPrearb', { caseId: 'pa-1' }, CONTESTED).state, P)).toBe('Nothing waiting.');
    expect(stationsBacklog(s).disputes).toBe(1);
    expect(stationsBacklog(apply(s, 'acceptPrearb', { caseId: 'pa-1' }, CONTESTED).state).disputes).toBe(0);
  });
});

describe('the flag, the books and the save (R81, R57, R58, R73)', () => {
  it('switched off, withdraws open and fought cases with nothing paid; switched on again, does nothing more', () => {
    const open = wonOnDay5(CONTESTED).state;
    const off = setPrearbEnabled(open, false, CONTESTED);
    expect(off.events).toEqual([{ type: 'prearbWithdrawn', caseId: 'pa-1', chargebackId: 'cb-1' }]);
    expect(caseOf(off.state)).toMatchObject({ status: 'withdrawn', outcome: { result: 'withdrawn', charged: 0, postingId: null } });
    expect(off.state.ledger).toBe(open.ledger);
    expect(prearbOf(off.state).enabled).toBe(false);
    const fought = apply(open, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CONTESTED).state;
    expect(caseOf(setPrearbEnabled(fought, false, CONTESTED).state).status).toBe('withdrawn');
    // A case already decided is left as it is.
    const accepted = apply(open, 'acceptPrearb', { caseId: 'pa-1' }, CONTESTED).state;
    expect(setPrearbEnabled(accepted, false, CONTESTED).events).toEqual([]);
    const same = setPrearbEnabled(open, true, CONTESTED);
    expect(same.state).toBe(open);
    expect(same.events).toEqual([]);
    const on = setPrearbEnabled(off.state, true, CONTESTED);
    expect(on.events).toEqual([]);
    expect(caseOf(on.state).status).toBe('withdrawn');
    // A game saved before pre-arbitration existed reads as off.
    const older: GameState = { ...open, prearb: undefined };
    expect(prearbOf(older)).toEqual({ ...createInitialState(1, P).prearb, enabled: false });
  });

  it('a merchant with a case open keeps a reserve hold that waits for its chargebacks', () => {
    const s = wonOnDay5(CONTESTED).state;
    expect(merchantsWithOpenChargebacks(s).has('m2')).toBe(true);
    const fought = apply(s, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CONTESTED).state;
    expect(merchantsWithOpenChargebacks(fought).has('m2')).toBe(true);
    expect(merchantsWithOpenChargebacks(apply(s, 'acceptPrearb', { caseId: 'pa-1' }, CONTESTED).state).has('m2')).toBe(false);
  });

  it('counts a lost case in the chargeback reason’s losses, and every posting in the payment’s trail and the feed', () => {
    const after = apply(wonOnDay5(CONTESTED).state, 'acceptPrearb', { caseId: 'pa-1' }, CONTESTED).state;
    const losses = lossesByReason(after, after.ledger.postings);
    expect(losses.fraud).toBe(balance(after.ledger, 'chargebackLosses') + balance(after.ledger, 'chargebackFees'));
    const trail = paymentTrails(after, P.clock).get('pay-t1') ?? [];
    const stages = trail.map((t) => t.stage);
    expect(stages.slice(stages.indexOf('chargebackResolved'))).toEqual(['chargebackResolved', 'prearbOpened', 'prearbResolved', 'recovered']);
    const kinds = moneyCauses(after, P.clock).map((c) => c.kind);
    expect(kinds).toContain('prearbOpened');
    expect(kinds).toContain('prearbCharged');
    const named = new Set(trail.map((t) => t.postingId));
    for (const p of after.ledger.postings.filter((x) => x.lines.some((l) => l.account === 'chargebackLosses'))) expect(named.has(p.id)).toBe(true);
  });

  it('round-trips a case through a save, and plays on the same as a game never saved (P7)', () => {
    const s = apply(wonOnDay5(CASE_LOST).state, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CASE_LOST).state;
    const read = readSave(serialiseSave(s, { build: 't', generation: 1 }, CASE_LOST));
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.state).toEqual(compactState(s, CASE_LOST));
    const continued = toOpen(read.state, 9, CASE_LOST);
    const uninterrupted = toOpen(s, 9, CASE_LOST);
    expect(compactState(continued, CASE_LOST)).toEqual(compactState(uninterrupted, CASE_LOST));
    expect(caseOf(continued)).toEqual(caseOf(uninterrupted));
    expect(caseOf(continued).status).toBe('lost');
  });

  it('a chargeback is done, and may fold, only once its case is decided on a folded day too', () => {
    const s = wonOnDay5(CONTESTED).state;
    const all = () => true;
    expect(chargebackDone(cb(s), all)).toBe(false);
    // A case won at day 7's open: nothing to recover, so only the days decide.
    const decided = cb(toOpen(apply(wonOnDay5(CASE_WON).state, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CASE_WON).state, 7, CASE_WON));
    expect(decided.prearb?.status).toBe('won');
    expect(chargebackDone(decided, all)).toBe(true);
    expect(chargebackDone(decided, (day) => day < 7)).toBe(false);
    expect(chargebackDone({ ...decided, prearb: undefined }, (day) => day < 7)).toBe(true);
  });

  it('a case not yet decided keeps its chargeback from folding away', () => {
    const s = wonOnDay5(CONTESTED).state;
    const late: GameState = { ...s, clock: { day: 200, msIntoDay: 0 } };
    expect(compactState(late, CONTESTED).disputes.items.map((c) => c.id)).toContain('cb-1');
  });
});

describe('the parameters', () => {
  it('the defaults are sound', () => {
    expect(prearbParamsErrors(P)).toEqual([]);
  });

  it('refuses each way they break pre-arbitration, at the boundaries', () => {
    const e = (over: Partial<PrearbParams>) => prearbParamsErrors({ payments: P.payments, prearb: { ...P.prearb, ...over } });
    expect(e({ feePence: CB_FEE })).toEqual(['feePence must be whole pence, larger than the chargeback fee']);
    expect(e({ feePence: CB_FEE + 1 })).toEqual([]);
    expect(e({ feePence: 2_500.5 })).toEqual(['feePence must be whole pence, larger than the chargeback fee']);
    expect(e({ contestBps: 10_000 })).toEqual([]);
    expect(e({ contestBps: 0 })).toEqual([]);
    expect(e({ contestBps: 10_001 })).toEqual(['contestBps must be from 0 to 10000 basis points']);
    expect(e({ contestBps: -1 })).toEqual(['contestBps must be from 0 to 10000 basis points']);
    expect(e({ winShareBps: 10_001 })).toEqual(['winShareBps must be from 0 to 10000 basis points']);
    expect(e({ winShareBps: 10_000 })).toEqual([]);
    expect(e({ winShareBps: -1 })).toEqual(['winShareBps must be from 0 to 10000 basis points']);
    expect(e({ winShareBps: 0 })).toEqual([]);
    expect(e({ contestBps: 2_500.5 })).toEqual(['contestBps must be from 0 to 10000 basis points']);
    expect(e({ responseDays: 0 })).toEqual([]);
    expect(e({ responseDays: -1 })).toEqual(['responseDays must be a whole number, 0 or more']);
    expect(e({ resolveDays: { min: 1, max: 1 } })).toEqual([]);
    expect(e({ resolveDays: { min: 0, max: 1 } })).toEqual(['resolveDays must be whole days from 1, with min <= max']);
    expect(e({ resolveDays: { min: 3, max: 2 } })).toEqual(['resolveDays must be whole days from 1, with min <= max']);
  });
});

describe('the panel, the feed and the ledger say it in words (R29, R57, R58, R12)', () => {
  it('lists an open case with its chargeback, what is at stake, its deadline and who holds it', () => {
    const s = wonOnDay5(CONTESTED).state;
    const model = disputesModel(s, P);
    expect(model.open).toEqual([]);
    expect(model.prearb).toHaveLength(1);
    const row = model.prearb[0];
    expect(row.caseId).toBe('pa-1');
    expect(row.chargebackId).toBe('cb-1');
    const field = (label: string) => row.fields.find((f) => f.label === label)?.value;
    expect(field('Chargeback')).toBe('cb-1 on pay-t1, won on Day 5 · 09:00; the issuer has contested it again');
    expect(field('At stake')).toMatch(/^Accept: £180\.00 leaves your cash again, with no fee\. Fight once more and lose: £180\.00 and a £50\.00 pre-arbitration fee\. A final win costs nothing more\./);
    expect(field('Response deadline')).toBe('Day 7 · 17:00 (in 2 business days). Unanswered by then, it is lost by default, fee and all.');
    expect(field('Held by')).toBe('You');
    // Each piece of evidence shows what it adds to a final fight: the share of what it adds to a first one.
    expect(row.evidence.find((e) => e.kind === 'threeDsResult')?.answers).toBe('+60.00% win chance against fraud: the cardholder says they did not make it');
    expect(model.prearbFighting).toEqual([]);
    expect(model.prearbResolved).toEqual([]);
    const today = { ...s, clock: { ...s.clock, day: 7 } };
    expect(disputesModel(today, P).prearb[0].fields.find((f) => f.label === 'Response deadline')?.value).toBe('Day 7 · 17:00 (today). Unanswered by then, it is lost by default, fee and all.');
  });

  it('lists a case being fought, then each final outcome with what it cost', () => {
    const fought = apply(wonOnDay5(CASE_LOST).state, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CASE_LOST).state;
    expect(disputesModel(fought, CASE_LOST).prearbFighting).toEqual(['pa-1 on cb-1, £180.00 (Fraud: the cardholder says they did not make it): fought once more with 3-D Secure authentication result; win chance 0.00%; final result on Day 7 · 09:00.']);
    const lost = toOpen(fought, 7, CASE_LOST);
    const [text] = disputesModel(lost, CASE_LOST).prearbResolved;
    expect(text).toMatch(/^pa-1 on cb-1, £180\.00 at .+ \(Fraud: the cardholder says they did not make it\): Final fight lost on Day 7 · 09:00: £230\.00 left your cash, the amount and the pre-arbitration fee\. £230\.00 lost: £[\d,.]+ recovered from .+’s unsettled funds, £0\.00 from its reserve, £[\d,.]+ from your cash\.$/);
    const won = toOpen(apply(wonOnDay5(CASE_WON).state, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CASE_WON).state, 7, CASE_WON);
    expect(disputesModel(won, CASE_WON).prearbResolved[0]).toMatch(/: Final fight won on Day 7 · 09:00: the first win stands and nothing more is paid\.$/);
    const ignored = toOpen(wonOnDay5(CONTESTED).state, 8, CONTESTED);
    expect(disputesModel(ignored, P).prearbResolved[0]).toMatch(/: Lost by default: deadline missed, held by you, at Day 7 · 17:00: £230\.00 left your cash, the amount and the pre-arbitration fee\. /);
    const withdrawn = setPrearbEnabled(wonOnDay5(CONTESTED).state, false, P).state;
    expect(disputesModel(withdrawn, P).prearbResolved[0]).toMatch(/: Withdrawn on Day 5 · 09:00: pre-arbitration is switched off in this build, so the first win stands\.$/);
  });

  it('the feed tells of a case opening and of a lost case’s charge, naming the cause and the accounts', () => {
    const s = wonOnDay5(CONTESTED).state;
    const opened = feedEntries(s, P).find((e) => e.kind === 'prearbOpened');
    expect(opened?.title).toBe('Pre-arbitration pa-1 on cb-1: £180.00 at stake again');
    expect(opened?.text).toContain('Accept it and £180.00 leaves your cash again, with no fee; fight it once more and a loss costs £180.00 and a £50.00 pre-arbitration fee. Respond by Day 7 · 17:00, or it is lost by default.');
    expect(opened?.accounts).toEqual([]);
    const lost = toOpen(s, 8, CONTESTED);
    const charged = feedEntries(lost, P).find((e) => e.kind === 'prearbCharged');
    expect(charged?.title).toBe('Pre-arbitration pa-1 lost: £230.00 from your cash');
    expect(charged?.text).toMatch(/^It was lost by default: deadline missed, held by you, so the amount and the £50\.00 pre-arbitration fee went\. This outcome is final\. pay-t1 was approved by you on Day 1 · 09:00\./);
    expect(charged?.accounts.map((a) => a.amount)).toEqual([lineText(18_000), lineText(5_000), lineText(-23_000)]);
    const recovered = feedEntries(lost, P).find((e) => e.kind === 'chargebackRecovered');
    expect(recovered?.text).toMatch(/^Its pre-arbitration case pa-1 was lost after the chargeback was won\. £230\.00 lost: /);
    const accepted = feedEntries(apply(s, 'acceptPrearb', { caseId: 'pa-1' }, CONTESTED).state, P).find((e) => e.kind === 'prearbCharged');
    expect(accepted?.title).toBe('Pre-arbitration pa-1 lost: £180.00 from your cash');
    expect(accepted?.text).toMatch(/^It was accepted by you, so the amount went back with no fee\. /);
  });

  it('the ledger’s payment view walks the case from opening to its result', () => {
    const fought = apply(wonOnDay5(CASE_LOST).state, 'fightPrearb', { caseId: 'pa-1', evidence: ['threeDsResult'] }, CASE_LOST).state;
    const lost = toOpen(fought, 7, CASE_LOST);
    const steps = paymentView(lost, 'pay-t1', CASE_LOST)?.steps ?? [];
    const titles = steps.map((x) => x.title);
    expect(titles.slice(titles.indexOf('Chargeback won'))).toEqual(['Chargeback won', 'Pre-arbitration pa-1', 'Pre-arbitration fought', 'Pre-arbitration lost', 'Recovery']);
    const opened = steps.find((x) => x.title === 'Pre-arbitration pa-1');
    expect(opened?.text).toBe('The issuer contested the won chargeback. £180.00 and a £50.00 fee at stake; response deadline Day 7 · 17:00.');
    expect(steps.find((x) => x.title === 'Pre-arbitration fought')?.text).toBe('Fought once more by you with 3-D Secure authentication result. The final result comes on Day 7.');
  });
});
