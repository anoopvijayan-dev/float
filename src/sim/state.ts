// The game state: plain, serialisable data that the core owns. Later systems add their own fields.

import type { ChargebackReason, Params } from '../params/params.ts';
import { EMPTY_BANK, type BankState } from './bank.ts';
import { START_CLOCK, minuteOfDay, type ClockState } from './clock.ts';
import { createDisputes, type DisputesState } from './disputes.ts';
import { EMPTY_LEDGER, post, type LedgerState } from './ledger.ts';
import { createStartingMerchants, type Merchant } from './merchants.ts';
import type { Pence } from './money.ts';
import { createOnboarding, type OnboardingState } from './onboarding.ts';
import { EMPTY_PAYMENTS, scheduleDay, type PaymentsState } from './payments.ts';
import { createPrearb, type PrearbState } from './prearb.ts';
import { createRecon, type ReconState } from './recon.ts';
import { createRefunds, type RefundsState } from './refunds.ts';
import { EMPTY_RESERVES, type ReservesState } from './reserves.ts';
import { createRng, type RngState } from './rng.ts';
import { EMPTY_SETTLEMENT, type SettlementState } from './settlement.ts';
import { createStaff, type StaffState } from './staff/hiring.ts';
import { EMPTY_INCIDENTS, type IncidentsState } from './staff/incidents.ts';
import { createOffice, type OfficeState } from './staff/milestone.ts';
import { EMPTY_PAYROLL, type PayrollState } from './staff/payroll.ts';
import { createWork, type WorkState } from './staff/work.ts';
import { STORY_START, type StoryState } from './story.ts';
import { TUTORIAL_OFF, TUTORIAL_START, type TutorialState } from './tutorial.ts';

/** The shape version of GameState, for the save format's migrations. */
export const STATE_VERSION = 5;

export interface GameState {
  readonly stateVersion: number;
  readonly paramsVersion: number;
  readonly seed: number;
  readonly rng: RngState;
  readonly clock: ClockState;
  readonly ledger: LedgerState;
  /** Merchants taking payments, each with its hidden profile (R24). */
  readonly merchants: readonly Merchant[];
  /** The stream merchant failures are drawn from (R32), apart from the payments' stream. */
  readonly merchantRng: RngState;
  /** Payments scheduled for today, and every payment that has arrived (R22, R23). */
  readonly payments: PaymentsState;
  /** Settlement batches and their payouts (R33, R35). */
  readonly settlement: SettlementState;
  /** Every reserve hold and release, and every change of a merchant's reserve setting (R36). */
  readonly reserves: ReservesState;
  /** Chargebacks to come, and every chargeback that has arrived with its response and outcome (R25–R30). */
  readonly disputes: DisputesState;
  /** Refunds to come, and every refund the merchants have made (R26). */
  readonly refunds: RefundsState;
  /** The sponsor bank: collateral assessments, monitoring reviews and the run's end (R37–R40). */
  readonly bank: BankState;
  /** The tutorial's prompts and progress (R61). */
  readonly tutorial: TutorialState;
  /** Hiring: the core jobs done, when hiring unlocked, the candidates on offer and the staff hired (R45, R47). */
  readonly staff: StaffState;
  /** Every payday's salaries (R47). */
  readonly payroll: PayrollState;
  /** Staff rules, every staff decision with the rule behind it, and escalations to the player (R48–R51, R54). */
  readonly work: WorkState;
  /** Incidents raised when staff decisions cost money, the responses to them, coaching and leavers (R53). */
  readonly incidents: IncidentsState;
  /**
   * Merchant applications, decided by the player or an underwriter, or pre-approved when onboarding
   * is off (R42, R81). Absent in a game saved before onboarding existed: read it with `onboardingOf`.
   */
  readonly onboarding?: OnboardingState;
  /**
   * The network's settlement reports compared with the ledger, and every break found (R34, R81).
   * Absent in a game saved before reconciliation breaks existed: read it with `reconOf`.
   */
  readonly recon?: ReconState;
  /**
   * Whether issuers contest won fights, and the stream their contests draw from (R29, R81). The cases
   * themselves are on their chargebacks. Absent in a game saved before pre-arbitration existed: read
   * it with `prearbOf`.
   */
  readonly prearb?: PrearbState;
  /**
   * The growth milestone's offer of an office, and whether the company has moved into it (R56, R81).
   * Absent in a game saved before the office existed: read it with `officeOf`.
   */
  readonly office?: OfficeState;
  /** The first hire's guaranteed costly mistake (R52). */
  readonly story: StoryState;
  /**
   * What a compacted save carries of the records it folded away (R73; src/save/compact.ts). Absent
   * until a save folds a chargeback, and in a game that was never saved.
   */
  readonly folded?: FoldedTotals;
  /** Ids of every command already applied, oldest first (R21). A compacted save keeps the latest of them. */
  readonly appliedCommandIds: readonly string[];
  /** The optional company name the player typed; the only text a player types (R75). */
  readonly companyName: string;
}

/** The totals of chargebacks a save folded away, so losses by reason still count them (R62, R73). */
export interface FoldedTotals {
  /** The last business day whose chargebacks may have folded: their postings, folded or not, are counted here. */
  readonly chargebacksThroughDay: number;
  /** What the folded chargebacks cost the books by reason: their amount and fee lines, net. */
  readonly chargebackLosses: Readonly<Record<ChargebackReason, Pence>>;
}

export interface NewGameOptions {
  /** Whether the game starts with the tutorial (R61). The shell's new games do; tests of other systems need not. */
  readonly tutorial?: boolean;
  /** Whether merchants apply for the player to decide (R42), or arrive pre-approved (R81). The shell passes its build flag; on unless said. */
  readonly onboarding?: boolean;
  /** Whether settlement compares the network's report with the ledger and finds breaks (R34, R81). The shell passes its build flag; tests of other systems need not. */
  readonly reconciliationBreaks?: boolean;
  /** Whether issuers contest won fights with pre-arbitration cases (R29, R81). The shell passes its build flag; tests of other systems need not. */
  readonly preArbitration?: boolean;
  /** Whether the growth milestone offers a move to an office (R56, R81). The shell passes its build flag; tests of other systems need not. */
  readonly officeMove?: boolean;
}

/**
 * A new game: day 1 at 09:00, the founder's starting cash paid in through the ledger, the starting
 * merchants signed up, and day 1's payments scheduled.
 */
export function createInitialState(seed: number, params: Params, options: NewGameOptions = {}): GameState {
  const started = createStartingMerchants(createRng(seed), params.merchants, params.reserves);
  const amount = params.money.startingCashPence;
  const { ledger } = post(EMPTY_LEDGER, {
    day: START_CLOCK.day,
    minute: minuteOfDay(START_CLOCK, params.clock),
    memo: 'Founder pays in starting capital',
    lines: [
      { account: 'cash', amount },
      { account: 'founderCapital', amount: -amount },
    ],
  });
  const state: GameState = {
    stateVersion: STATE_VERSION,
    paramsVersion: params.version,
    seed,
    rng: started.rng,
    clock: START_CLOCK,
    ledger,
    merchants: started.merchants,
    merchantRng: createRng((seed ^ 0x3c6ef372) >>> 0),
    payments: EMPTY_PAYMENTS,
    settlement: EMPTY_SETTLEMENT,
    reserves: EMPTY_RESERVES,
    disputes: createDisputes(seed),
    refunds: createRefunds(seed),
    bank: EMPTY_BANK,
    tutorial: options.tutorial === true ? TUTORIAL_START : TUTORIAL_OFF,
    staff: createStaff(seed),
    payroll: EMPTY_PAYROLL,
    work: createWork(seed),
    incidents: EMPTY_INCIDENTS,
    onboarding: createOnboarding(seed, options.onboarding !== false, params),
    recon: createRecon(seed, options.reconciliationBreaks === true),
    prearb: createPrearb(seed, options.preArbitration === true),
    office: createOffice(options.officeMove === true),
    story: STORY_START,
    appliedCommandIds: [],
    companyName: '',
  };
  return scheduleDay(state, START_CLOCK.day, params);
}
