// The schema of the game state inside a save (R67; design: Security notes). It names every field of
// GameState and what it may hold, and nothing else: a save with an unknown key, a prototype key, a
// missing field or a value of the wrong kind is refused before any of it reaches the game. The type
// it accepts is pinned to GameState at the foot of this file, so the two cannot drift apart without
// the typecheck failing. Amounts are whole pence (R18), and each ledger posting must balance (R19).

import { CHARGEBACK_REASONS, EVIDENCE_KINDS, MERCHANT_TYPE_IDS, PARAMS, RATIO_BANDS, STAFF_ROLES } from '../../params/params.ts';
import { MAX_COMPANY_NAME_LENGTH } from '../../sim/core.ts';
import { FIXED_ACCOUNTS, MERCHANT_ACCOUNT_KINDS } from '../../sim/ledger.ts';
import { BREAK_KINDS } from '../../sim/recon.ts';
import { CORE_JOBS } from '../../sim/staff/hiring.ts';
import { INCIDENT_CAUSES, RESPONSES } from '../../sim/staff/incidents.ts';
import { MISTAKE_KINDS, SLIP_ACTIONS } from '../../sim/staff/mistakes.ts';
import { NUMBER_COMPARISONS, RULE_STATIONS, STATION_ACTIONS } from '../../sim/staff/rules.ts';
import { STATE_VERSION, type GameState } from '../../sim/state.ts';
import { TUTORIAL_STEPS } from '../../sim/tutorial.ts';
import { arr, bool, either, int, keyed, lit, nullable, obj, optional, pattern, refine, str, tagged, tuple, type Infer, type Same, type Schema } from './kit.ts';

// Text the game writes itself (ids, names, memos, explanations): bounded, never shown as markup.
const id = str(64);
const text = str(2000);
const count = int(0);
const day = int(1);
const minute = int(0, 24 * 60);
/** A moment of game time: a business day and a minute of it. */
const moment = obj({ day, minute });
/**
 * The largest single amount a save may hold: £100m, far past anything a game reaches. Bounding each
 * amount keeps every sum the game takes over a save (at most a few hundred thousand amounts fit in
 * MAX_SAVE_LENGTH) inside the safe integers, so a crafted save cannot make the ledger overflow.
 */
export const MAX_AMOUNT_PENCE = 10_000_000_000;
/** A signed amount: a ledger line, a change or a figure that a sign gives a direction. */
const pence = int(-MAX_AMOUNT_PENCE, MAX_AMOUNT_PENCE);
/** An amount that is never negative: a payment, a chargeback and its fee, a refund, a hold, a salary. */
const amount = int(0, MAX_AMOUNT_PENCE);
/** A rate or a probability in basis points, from 0 to 100%: the core refuses any other (money.ts). */
const bps = int(0, 10_000);
/** A ratio in basis points, which can pass 100% when chargebacks outnumber settled payments. */
const ratio = int(0);
/** A staff member's skill, from 1 to the parameters' top level (coaching stops there). */
const skill = int(1, PARAMS.staff.maxSkill);
const uint32 = int(0, 0xffffffff);

const staffHolder = pattern<`staff-${number}`>(/^staff-\d{1,9}$/);
const holder = either(lit('player'), staffHolder);
const merchantAccount = pattern<`merchant:${string}:${(typeof MERCHANT_ACCOUNT_KINDS)[number]}`>(new RegExp(`^merchant:[a-z0-9-]{1,32}:(${MERCHANT_ACCOUNT_KINDS.join('|')})$`));
const account = either(lit(...FIXED_ACCOUNTS), merchantAccount);
const reason = lit(...CHARGEBACK_REASONS);
const evidence = lit(...EVIDENCE_KINDS);
const band = lit(...RATIO_BANDS);
const station = lit(...RULE_STATIONS);
const stationAction = lit(...new Set(RULE_STATIONS.flatMap((s) => STATION_ACTIONS[s])));
const fallbackAction = either(stationAction, lit('judgement'));

const rng = obj({ s: tuple(uint32, uint32, uint32, uint32) });
// Time into the day is always short of a full day: the clock ends the day on reaching it.
const clock = obj({ day, msIntoDay: int(0, PARAMS.clock.realMsPerBusinessDay - 1) });

const postingLine = obj({ account, amount: pence });
const posting = refine(obj({ id, seq: int(1), currency: lit('GBP'), day, minute, memo: text, lines: arr(postingLine) }), (p, path) =>
  // Every movement of money is a balanced double-entry posting (R19).
  p.lines.reduce((sum, line) => sum + line.amount, 0) === 0 ? null : `${path}: posting does not balance`,
);
const ledger = obj({ currency: lit('GBP'), postings: arr(posting), nextSeq: int(1) });

const reserveSetting = tagged('kind', {
  rolling: obj({ kind: lit('rolling'), bps }),
  fixed: obj({ kind: lit('fixed'), targetPence: amount }),
});
const merchant = obj({
  id: pattern<string>(/^[a-z0-9-]{1,32}$/),
  name: id,
  type: lit(...MERCHANT_TYPE_IDS),
  monthsTrading: count,
  firstPaymentDay: day,
  satisfaction: int(),
  status: lit('active', 'left', 'failed'),
  leftDay: nullable(day),
  failedDay: nullable(day),
  reserve: reserveSetting,
  profile: obj({ fraudBps: bps, disputeBps: bps, refundBps: bps, failureBps: bps }),
});

const payment = obj({
  id,
  merchantId: id,
  day,
  arrivalMs: count,
  signals: obj({
    // A payment is for at least a penny: the ledger refuses a zero line.
    amount: int(1, MAX_AMOUNT_PENCE),
    cardLast4: pattern<string>(/^\d{4}$/),
    cardAgeDays: count,
    cardCountry: str(8),
    ipCountry: str(8),
    threeDs: lit('authenticated', 'attempted', 'notAuthenticated'),
    velocity24h: count,
    riskScore: int(),
  }),
  truth: obj({ fraudulent: bool, disputed: bool }),
  status: lit('pending', 'held', 'captured', 'declined'),
  decision: nullable(obj({ action: lit('approve', 'decline'), by: holder, reason: lit('decided', 'abandoned', 'merchantStopped'), day, minute })),
  capturePostingId: nullable(id),
});
const payments = obj({ scheduled: arr(payment), items: arr(payment), nextSeq: int(1) });

const merchantSettlement = {
  merchantId: id,
  captures: count,
  gross: pence,
  msc: pence,
  interchange: pence,
  margin: pence,
  refunds: pence,
  recoveries: pence,
  carried: pence,
  reserveHold: pence,
  payout: pence,
} as const;
const settlement = obj({
  batches: arr(
    obj({
      id,
      day,
      minute,
      by: holder,
      paymentIds: arr(id),
      merchants: arr(
        obj({
          ...merchantSettlement,
          recovered: pence,
          postingId: nullable(id),
          holdId: nullable(id),
          payoutPostingId: nullable(id),
          // Absent unless a reconciliation break held the payout (R34).
          held: optional(obj({ day, releasedDay: nullable(day) })),
        }),
      ),
      payoutDay: day,
      paidDay: nullable(day),
    }),
  ),
  missed: arr(obj({ day, merchants: arr(obj({ merchantId: id, payout: pence })), total: pence })),
  lastRunDay: nullable(day),
  nextBatchSeq: int(1),
});

const reserves = obj({
  holds: arr(
    obj({
      id,
      merchantId: id,
      kind: lit('rolling', 'fixed'),
      amount: pence,
      batchId: id,
      takenDay: day,
      postingId: id,
      releaseDay: nullable(day),
      releasedDay: nullable(day),
      releasePostingId: nullable(id),
    }),
  ),
  uses: arr(obj({ holdId: id, merchantId: id, chargebackId: id, amount, day })),
  changes: arr(obj({ merchantId: id, day, minute, from: reserveSetting, to: reserveSetting })),
  nextHoldSeq: int(1),
});

const chargebackResponse = obj({ action: lit('accept', 'fight'), by: holder, day, minute, evidence: arr(evidence), winBps: bps, resolveDay: nullable(day) });

const disputes = obj({
  rng,
  scheduled: arr(obj({ paymentId: id, reason, approvedDay: day, arrivalDay: day })),
  items: arr(
    obj({
      id,
      paymentId: id,
      merchantId: id,
      reason,
      amount,
      fee: amount,
      approvedBy: obj({ by: holder, day, minute }),
      heldBy: holder,
      arrivedDay: day,
      deadlineDay: day,
      debitPostingId: id,
      available: arr(evidence),
      status: lit('open', 'fighting', 'accepted', 'won', 'lost', 'lostByDefault'),
      response: nullable(chargebackResponse),
      outcome: nullable(obj({ result: lit('accepted', 'won', 'lost', 'lostByDefault'), day, minute, text, heldBy: holder, returnPostingId: nullable(id) })),
      recovery: nullable(
        obj({
          total: pence,
          fromUnsettled: pence,
          fromReserve: pence,
          fromCash: pence,
          fromPayouts: pence,
          fromNextBatch: pence,
          batchId: nullable(id),
          day,
          minute,
          postingId: nullable(id),
        }),
      ),
      // Absent unless the issuer contested the won fight (R29), and in a game saved before format 5.
      prearb: optional(
        obj({
          id,
          openedDay: day,
          deadlineDay: day,
          amount,
          fee: amount,
          heldBy: holder,
          status: lit('open', 'fighting', 'accepted', 'won', 'lost', 'lostByDefault', 'withdrawn'),
          response: nullable(chargebackResponse),
          outcome: nullable(obj({ result: lit('accepted', 'won', 'lost', 'lostByDefault', 'withdrawn'), day, minute, text, heldBy: holder, charged: pence, postingId: nullable(id) })),
        }),
      ),
    }),
  ),
  nextSeq: int(1),
});

const refunds = obj({
  rng,
  scheduled: arr(obj({ paymentId: id, approvedDay: day, refundDay: day })),
  items: arr(obj({ id, paymentId: id, merchantId: id, amount, day, minute, postingId: id, batchId: nullable(id) })),
  nextSeq: int(1),
});

const period = { period: int(1), fromDay: day, toDay: day } as const;
const periodRatio = { ...period, chargebacks: count, settled: count, ratioBps: nullable(ratio), applies: bool, band } as const;
const review = obj({
  ...periodRatio,
  day,
  minute,
  outcome: lit('pass', 'warning', 'fine', 'termination', 'terminationDeferred'),
  excessiveInARow: count,
  thresholds: obj({ earlyWarningBps: bps, excessiveBps: bps, minChargebacks: count, terminateAfterExcessive: count }),
  fine: pence,
  finePostingId: nullable(id),
  deferredFrom: nullable(int(1)),
});
const collateralReason = tagged('kind', {
  first: obj({ kind: lit('first') }),
  volume: obj({ kind: lit('volume'), from: pence, to: pence }),
  band: obj({ kind: lit('band'), from: band, to: band, source: lit('ratio', 'review') }),
});
const uncovered = obj({ what: lit('collateral', 'fine', 'payroll', 'posting'), memo: text, amount: pence, cashBefore: pence, postingId: nullable(id) });
const chainLink = tagged('kind', {
  posting: obj({ kind: lit('posting'), postingId: id, day, minute, memo: text, cashChange: pence, cashAfter: pence }),
  review: obj({ kind: lit('review'), period: int(1), day, minute }),
  uncovered: obj({ kind: lit('uncovered'), day, minute, debit: uncovered }),
});
const bank = obj({
  assessments: arr(
    obj({
      fromDay: day,
      toDay: day,
      volume: pence,
      ratioBand: band,
      reviewBand: band,
      band,
      bps,
      byVolume: pence,
      minimum: pence,
      required: pence,
      day,
      minute,
      batchId: id,
      heldBefore: pence,
      topUp: pence,
      postingId: nullable(id),
      reasons: arr(collateralReason),
    }),
  ),
  reviews: arr(review),
  founderLoans: arr(obj({ day, minute, amount, postingId: id, covers: text })),
  deferredTermination: nullable(int(1)),
  runEnd: nullable(obj({ day, minute, cause: lit('cashShortfall', 'terminated'), debit: nullable(uncovered), period: nullable(int(1)), chain: arr(chainLink) })),
});

const tutorial = obj({
  active: bool,
  steps: keyed(TUTORIAL_STEPS, lit('waiting', 'prompted', 'done', 'skipped')),
  prompt: nullable(lit('welcome', ...TUTORIAL_STEPS)),
  chargebackPaymentId: nullable(id),
});

const candidate = { id: pattern<string>(/^staff-\d{1,9}$/), role: lit(...STAFF_ROLES), name: id, skill, salaryPence: amount, capacity: count } as const;
const staffMember = obj({ ...candidate, hiredDay: day, hiredMinute: minute });
const staff = obj({
  rng,
  jobs: keyed(CORE_JOBS, bool),
  unlocked: nullable(obj({ day, minute, why: lit('coreJobs', 'dayEnd') })),
  prompt: bool,
  candidates: arr(obj(candidate)),
  members: arr(staffMember),
  former: arr(staffMember),
  nextId: int(1),
});

const payroll = obj({
  paydays: arr(obj({ day, minute, fromDay: day, toDay: day, lines: arr(obj({ staffId: id, days: count, amount: pence })), total: pence, postingId: nullable(id) })),
});

const condition = obj({ signal: id, comparison: lit(...NUMBER_COMPARISONS), value: either(int(), str(64)) });
const rule = obj({ conditions: arr(condition), action: stationAction });
const fallback = obj({ action: fallbackAction });
const ruleSource = tagged('kind', {
  rule: obj({ kind: lit('rule'), index: count }),
  fallback: obj({ kind: lit('fallback') }),
});
const work = obj({
  rng,
  day,
  worked: arr(obj({ staffId: staffHolder, count })),
  rules: arr(obj({ staffId: staffHolder, ruleSet: obj({ rules: arr(rule), fallback }), day, minute })),
  decisions: arr(
    obj({
      id,
      staffId: staffHolder,
      station,
      itemId: id,
      day,
      minute,
      source: ruleSource,
      rule: nullable(rule),
      fallback: nullable(fallback),
      intended: fallbackAction,
      done: either(stationAction, lit(...SLIP_ACTIONS)),
      mistake: nullable(lit(...MISTAKE_KINDS)),
      errorBps: bps,
      queue: count,
      capacity: count,
    }),
  ),
  escalations: arr(obj({ id, decisionId: id, staffId: staffHolder, station, itemId: id, day, minute, deadlineDay: day, deadlineMinute: minute })),
  missed: arr(obj({ staffId: staffHolder, chargebackId: id, deadlineDay: day, mistake: lit('slip') })),
  nextDecision: int(1),
  nextEscalation: int(1),
});

const incidents = obj({
  items: arr(
    obj({
      id,
      staffId: staffHolder,
      station,
      mistake: lit(...MISTAKE_KINDS),
      source: nullable(ruleSource),
      rule: nullable(rule),
      fallback: nullable(fallback),
      day,
      minute,
      costs: arr(
        obj({
          cause: lit(...INCIDENT_CAUSES),
          decisionId: nullable(id),
          paymentId: nullable(id),
          chargebackId: nullable(id),
          settlementDay: nullable(day),
          day,
          minute,
          amount: pence,
          fromCash: nullable(pence),
          postingIds: arr(id),
        }),
      ),
      status: lit('open', 'closed'),
      response: nullable(obj({ kind: lit(...RESPONSES), day, minute, station: nullable(station) })),
    }),
  ),
  coaching: arr(obj({ staffId: staffHolder, incidentId: id, startDay: day, skillDay: day, cost: pence, postingId: id, done: bool })),
  leavers: arr(obj({ staffId: staffHolder, incidentId: id, day, minute, days: count, finalPay: pence, postingId: nullable(id) })),
  benched: arr(staffHolder),
  nextId: int(1),
});

const application = obj({
  id,
  name: id,
  type: lit(...MERCHANT_TYPE_IDS),
  arrivedDay: day,
  expiresDay: day,
  signals: obj({
    monthsTrading: count,
    websiteCheck: lit('consistent', 'concerns'),
    directorCheck: lit('clear', 'flagged'),
    expectedMonthlyVolumePence: amount,
    averageTicketPence: amount,
  }),
  truth: obj({ sound: bool }),
  profile: obj({ fraudBps: bps, disputeBps: bps, refundBps: bps, failureBps: bps }),
  status: lit('pending', 'approved', 'declined', 'withdrawn'),
  decision: nullable(
    obj({ day, minute, by: either(holder, lit('preApproved')), action: lit('approve', 'decline'), reserve: nullable(reserveSetting), merchantId: nullable(pattern<string>(/^[a-z0-9-]{1,32}$/)) }),
  ),
});
const onboarding = obj({ rng, enabled: bool, applications: arr(application), nextDay: day, nextId: int(1) });

const reconBreak = obj({
  id,
  batchId: id,
  merchantId: id,
  paymentId: id,
  kind: lit(...BREAK_KINDS),
  ledgerAmount: amount,
  reportAmount: amount,
  day,
  minute,
  status: lit('open', 'resolved', 'paidOver'),
  closed: nullable(obj({ day, minute, by: either(holder, lit('flagOff')), postingId: nullable(id) })),
});
const recon = obj({ rng, enabled: bool, breaks: arr(reconBreak), nextId: int(1) });

const story = obj({
  firstMistake: nullable(
    obj({ staffId: staffHolder, hiredDay: day, status: lit('waiting', 'forced', 'met'), decisionId: nullable(id), incidentId: nullable(id), incidentDay: nullable(day) }),
  ),
  firstReview: {
    optional: nullable(
      obj({
        review,
        firstIncidentId: id,
        settledPayments: count,
        settledVolume: pence,
        margin: pence,
        chargebackLosses: keyed(CHARGEBACK_REASONS, pence),
        fines: pence,
        totalLosses: pence,
        reservesHeld: pence,
        collateralHeld: pence,
        collateralRequired: nullable(pence),
        costliest: nullable(obj({ incidentId: id, lost: pence, forgone: pence })),
        open: bool,
      }),
    ),
  },
});

/** The company name as the game accepts it from the player (R75): trimmed, short, no control characters. */
const companyName = refine(str(MAX_COMPANY_NAME_LENGTH), (name, path) => {
  let control = false;
  for (let i = 0; i < name.length; i++) {
    const code = name.charCodeAt(i);
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) control = true;
  }
  return control || name !== name.trim() ? `${path}: not a company name the game would accept` : null;
});

export const GAME_STATE_SCHEMA = obj({
  // The shape version this build reads; older ones are migrated before they get here (R69).
  stateVersion: refine(int(1), (v, path) => (v === STATE_VERSION ? null : `${path}: expected ${STATE_VERSION}`)),
  paramsVersion: int(1),
  seed: uint32,
  rng,
  clock,
  ledger,
  merchants: arr(merchant),
  merchantRng: rng,
  payments,
  settlement,
  reserves,
  disputes,
  refunds,
  bank,
  tutorial,
  staff,
  payroll,
  work,
  incidents,
  // Absent in a game first saved in format 1, before onboarding existed: migrated as is (R69, P9).
  onboarding: optional(onboarding),
  // Absent in a game first saved before format 4, before reconciliation breaks existed (R34, P9).
  recon: optional(recon),
  // Absent in a game first saved before format 5, before pre-arbitration existed (R29, P9).
  prearb: optional(obj({ rng, enabled: bool, nextSeq: int(1) })),
  // Absent in a game first saved before format 6, before the office move existed (R56, P9).
  office: optional(obj({ enabled: bool, offered: nullable(moment), prompt: bool, moved: nullable(moment) })),
  story,
  // Absent until a save folds a chargeback (R73: compact.ts).
  folded: optional(obj({ chargebacksThroughDay: int(0), chargebackLosses: keyed(CHARGEBACK_REASONS, pence) })),
  appliedCommandIds: arr(str(128)),
  companyName,
});

// The schema accepts exactly GameState: a field added to one and not the other fails here.
const pinned: Same<Infer<typeof GAME_STATE_SCHEMA>, GameState> = true;
void pinned;

export const gameStateSchema: Schema<GameState> = GAME_STATE_SCHEMA as Schema<GameState>;
