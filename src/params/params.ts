// The game's one parameter file (design: src/params/). Every balance and realism value lives here,
// so the simulation and the model notes page read the same numbers (P12). Bump PARAMS_VERSION
// whenever a value or the shape changes; saves record the version they were played under.

export const PARAMS_VERSION = 15;

export interface ClockParams {
  /** The business day opens at this minute after midnight (09:00). */
  readonly openMinute: number;
  /** The settlement cutoff, and the end of the business day, at this minute after midnight (17:00). */
  readonly cutoffMinute: number;
  /** Real milliseconds of play per business day (R15: 2 real minutes). */
  readonly realMsPerBusinessDay: number;
  /** One game day stands for this many real days in windows, deadlines, holds and monitoring (R15). */
  readonly compressionDaysPerGameDay: number;
}

export interface MoneyParams {
  /** Every amount is held in pence of this currency (R18). */
  readonly currency: 'GBP';
  /** The founder's own money paid into cash at the start of a game, in pence. */
  readonly startingCashPence: number;
}

/** How often a visible signal shows its risky value, for genuine and for fraudulent payments. */
export interface SignalLikelihood {
  readonly genuineBps: number;
  readonly fraudBps: number;
}

/** A hidden rate drawn once per merchant, uniformly from `minBps` to `maxBps`. */
export interface RateRange {
  readonly minBps: number;
  readonly maxBps: number;
}

/** Points the risk score adds for each risky signal, its noise, and what it sees beyond the signals. */
export interface RiskScoreParams {
  readonly crossBorder: number;
  readonly notAuthenticated: number;
  readonly attempted: number;
  readonly newCard: number;
  readonly highVelocity: number;
  readonly largeAmount: number;
  /** Points added to a fraudulent payment's score: the scorer sees more than the panel shows. */
  readonly fraudUplift: number;
  /** The score moves by a whole number from −noise to +noise, so it is never certain. */
  readonly noise: number;
}

export interface PaymentParams {
  /** Interchange and scheme fees paid out of every capture (blended), in basis points. */
  readonly interchangeAndSchemeBps: number;
  /** The fee a chargeback costs on top of the disputed amount, in pence. */
  readonly chargebackFeePence: number;
  /** Share of cards issued in the merchant's home country (GB). */
  readonly domesticCardBps: number;
  /** Card country differs from IP country. */
  readonly crossBorder: SignalLikelihood;
  /** 3-D Secure authenticated the cardholder. */
  readonly threeDsAuthenticated: SignalLikelihood;
  /** 3-D Secure was attempted but not completed; the rest are not authenticated. */
  readonly threeDsAttempted: SignalLikelihood;
  /** The card was first seen fewer than `newCardDays` days ago. */
  readonly newCard: SignalLikelihood;
  readonly newCardDays: number;
  readonly maxCardAgeDays: number;
  /** The card made `highVelocityFrom` or more payments in the last 24 hours. */
  readonly highVelocity: SignalLikelihood;
  readonly highVelocityFrom: number;
  readonly maxVelocity: number;
  /** The amount is at least `largeAmountMultipleBps` of the merchant's average ticket. */
  readonly largeAmount: SignalLikelihood;
  readonly largeAmountMultipleBps: number;
  readonly riskScore: RiskScoreParams;
}

export const MERCHANT_TYPE_IDS = ['cafe', 'electronics', 'subscriptions'] as const;

export type MerchantTypeId = (typeof MERCHANT_TYPE_IDS)[number];

export interface MerchantTypeParams {
  readonly name: string;
  readonly riskCategory: 'low' | 'medium' | 'high';
  /** The merchant service charge: what the merchant pays you on each capture. */
  readonly mscBps: number;
  readonly averageTicketPence: number;
  /** The average number of payments a merchant of this type sends each business day. */
  readonly paymentsPerDay: number;
  /** How many merchants of this type the game starts with. */
  readonly startingCount: number;
  /** Hidden: the chance a payment is fraudulent. */
  readonly fraudBps: RateRange;
  /** Hidden: the chance a genuine payment is later disputed by its cardholder. */
  readonly disputeBps: RateRange;
  /** Hidden: the chance a genuine payment is later refunded. */
  readonly refundBps: RateRange;
  /** Hidden: the chance the merchant fails on any business day. */
  readonly failureBps: RateRange;
}

export interface MerchantParams {
  readonly monthsTrading: { readonly min: number; readonly max: number };
  /** Satisfaction runs from 0 to 100; each merchant starts here. */
  readonly satisfactionStart: number;
  /** Satisfaction points a merchant loses for each genuine payment declined (a false decline). */
  readonly falseDeclinePenalty: number;
  /** Satisfaction points a merchant loses when its payout slips a business day for a missed cutoff (R35). */
  readonly latePayoutPenalty: number;
  /** A merchant whose satisfaction is below this leaves at the next open (R43). */
  readonly leaveBelowSatisfaction: number;
  readonly types: { readonly [T in MerchantTypeId]: MerchantTypeParams };
}

/**
 * How a merchant's reserve is held (R36). Rolling: `bps` of each payout is held for the hold period
 * and then released. Fixed: a share of each payout is held until the reserve reaches `targetPence`,
 * and it is released once the merchant has left and its window has closed.
 */
export type ReserveSetting = { readonly kind: 'rolling'; readonly bps: number } | { readonly kind: 'fixed'; readonly targetPence: number };

export interface ReserveParams {
  /** Business days a rolling hold is kept before it is released. */
  readonly rollingHoldDays: number;
  /** The share of each payout a fixed reserve holds until it reaches its target. */
  readonly fixedHoldBps: number;
  /** Business days after a merchant leaves before its fixed reserve is released: its chargeback window. */
  readonly fixedReleaseAfterDays: number;
  /** Business days after a merchant fails before its reserve, rolling or fixed, is released: its last chargeback window (R32). */
  readonly failedReleaseAfterDays: number;
  /** The largest rolling share, and the largest fixed target, a reserve can be set to. */
  readonly maxRollingBps: number;
  readonly maxFixedTargetPence: number;
  /** The settings the merchant panel offers. */
  readonly choices: readonly ReserveSetting[];
  /** The reserve each starting merchant is signed up with, by type. */
  readonly starting: { readonly [T in MerchantTypeId]: ReserveSetting };
}

/** The five chargeback reason categories (design: categories, not network reason codes). */
export const CHARGEBACK_REASONS = ['fraud', 'goodsNotReceived', 'notAsDescribed', 'duplicate', 'creditNotProcessed'] as const;

export type ChargebackReason = (typeof CHARGEBACK_REASONS)[number];

/** The reasons a genuine payment's cardholder disputes it for (R25). */
export type NonFraudReason = Exclude<ChargebackReason, 'fraud'>;

export const NON_FRAUD_REASONS = CHARGEBACK_REASONS.filter((r): r is NonFraudReason => r !== 'fraud');

/** The kinds of evidence a merchant can supply to fight a chargeback (R28). */
export const EVIDENCE_KINDS = ['threeDsResult', 'proofOfDelivery', 'productDescription', 'transactionRecords', 'refundRecords', 'cardholderCorrespondence'] as const;

export type EvidenceKind = (typeof EVIDENCE_KINDS)[number];

/** Evidence other than the 3-D Secure result, which the merchant has exactly when the payment was authenticated. */
export type DrawnEvidenceKind = Exclude<EvidenceKind, 'threeDsResult'>;

/** A whole number of business days from `min` to `max`, both included. */
export interface DayRange {
  readonly min: number;
  readonly max: number;
}

export interface DisputeParams {
  /** Business days after approval in which a chargeback can still arrive: its chargeback window. */
  readonly windowDays: number;
  /** Business days from approval to a fraud chargeback's arrival (never the day of approval). */
  readonly fraudDelayDays: DayRange;
  /** Business days from approval to a non-fraud chargeback's arrival. */
  readonly nonFraudDelayDays: DayRange;
  /** Relative weights of the reasons a genuine disputed payment is charged back for. */
  readonly nonFraudReasonWeights: { readonly [R in NonFraudReason]: number };
  /** The evidence deadline is the cutoff this many business days after the chargeback arrives. */
  readonly evidenceDays: number;
  /** Business days from a fight to its result. */
  readonly fightResolveDays: DayRange;
  /** The chance the merchant can supply each kind of evidence for a chargeback. */
  readonly supplyBps: { readonly [E in DrawnEvidenceKind]: number };
  /** The chance a fight wins on its reason alone, before any evidence. */
  readonly baseWinBps: { readonly [R in ChargebackReason]: number };
  /** The win chance each kind of evidence adds against each reason: how well it answers it. Capped at 100%. */
  readonly answerBps: { readonly [R in ChargebackReason]: { readonly [E in EvidenceKind]: number } };
}

export interface RefundParams {
  /** Business days from approval to the refund, for a genuine payment its merchant refunds (never the day of approval). */
  readonly delayDays: DayRange;
}

/** The sponsor bank's chargeback ratio bands, lowest first (R37, R38). */
export const RATIO_BANDS = ['standard', 'earlyWarning', 'excessive'] as const;

export type RatioBand = (typeof RATIO_BANDS)[number];

export interface BankParams {
  /** Business days in one monitoring period; period 1 starts on day 1 (R38). */
  readonly monitoringPeriodDays: number;
  /** The chargeback ratio, in basis points, at or above which a period is in early warning. */
  readonly earlyWarningBps: number;
  /** The chargeback ratio, in basis points, at or above which a period is excessive. */
  readonly excessiveBps: number;
  /** The thresholds apply only once at least this many chargebacks arrive in the period. */
  readonly minChargebacks: number;
  /** Collateral is sized on the payments settled over this many business days, today included (R37). */
  readonly collateralVolumeDays: number;
  /** The share of that settled volume the sponsor bank holds as collateral, by ratio band. */
  readonly collateralBps: { readonly [B in RatioBand]: number };
  /** The least collateral the sponsor bank holds, whatever the volume. */
  readonly collateralMinPence: number;
  /** The fine for an excessive period that does not end in termination (R39). */
  readonly finePence: number;
  /** The sponsor bank terminates after this many excessive periods in a row (R39). */
  readonly terminateAfterExcessive: number;
}

/** The tutorial a new game starts with (R61). */
export interface TutorialParams {
  /** On a day settlement has not run, the prompt to run it comes at this minute after midnight, before the cutoff. */
  readonly settlementPromptMinute: number;
  /** The first payment approved in the tutorial is charged back this many business days later, at the open (by day 2). */
  readonly chargebackDelayDays: number;
}

/** The four roles, one per station (R47). */
export const STAFF_ROLES = ['paymentsAnalyst', 'disputesAnalyst', 'settlementAnalyst', 'underwriter'] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export interface StaffRoleParams {
  readonly name: string;
  /** The station whose queue the role works. */
  readonly station: 'authorisation' | 'disputes' | 'settlement' | 'applications';
  /** A candidate's salary for each pay period: the base, plus this much for each skill level above 1. */
  readonly salaryBasePence: number;
  readonly salaryPerSkillPence: number;
  /** Items a day a skill-1 hire works, plus this many for each skill level above 1. */
  readonly capacityBase: number;
  readonly capacityPerSkill: number;
}

/** Hiring and payroll (R41, R45, R47). */
export interface StaffParams {
  /** Hiring unlocks at the cutoff of this business day at the latest, if the core jobs have not unlocked it first (R45). */
  readonly unlockByDay: number;
  /** How many candidates each role's slate offers, from `min` to `max`. */
  readonly candidatesPerRole: { readonly min: number; readonly max: number };
  /** Skill runs from 1 to this. */
  readonly maxSkill: number;
  /** Each candidate's salary moves by a whole number of pence from −noise to +noise around its skill's rate. */
  readonly salaryNoisePence: number;
  /** Payday is the cutoff of every business day that is a multiple of this; a salary is paid for each pay period. */
  readonly payPeriodDays: number;
  /** The growth milestone: the hire, counted from the first, at which the move to an office is offered (R56). */
  readonly officeMilestoneHires: number;
  readonly roles: { readonly [R in StaffRole]: StaffRoleParams };
}

/** How staff work their queue by the player's rules, and how they make mistakes (R48–R51). */
export interface WorkParams {
  /** The most rules one staff member's list holds, before its fallback (R48). */
  readonly maxRules: number;
  /** The most conditions one rule joins with AND. */
  readonly maxConditions: number;
  /** A slip (applying a rule wrongly) at skill 1, and how much less likely it is for each skill level above 1 (R50). */
  readonly slipBaseBps: number;
  readonly slipPerSkillBps: number;
  /** Added to the slip rate for each whole daily capacity of overload: a queue that much larger than the day's capacity (R51). */
  readonly overloadSlipBps: number;
  /** The slip rate never rises above this, however overloaded. */
  readonly maxSlipBps: number;
  /** A wrong call on a “use your judgement” item at skill 1, and how much less likely for each skill level above 1 (R50). */
  readonly judgementBaseBps: number;
  readonly judgementPerSkillBps: number;
  /** The right call on a chargeback is to fight it when the best evidence the merchant can supply gives at least this win chance. */
  readonly fightFromBps: number;
  /** The settlement analyst runs the day's batch at this minute after midnight, before the cutoff. */
  readonly settlementRunMinute: number;
}

/** Incidents, the responses to them, and the first hire's guaranteed costly mistake (R52, R53). */
export interface IncidentParams {
  /** What coaching a staff member costs, paid from cash when the coaching starts. */
  readonly coachCostPence: number;
  /** Business days of coaching before the staff member's skill rises by one level, at the open. */
  readonly coachDays: number;
  /** The first hire's first costly mistake is a payment whose chargeback arrives this many business days after they approve it, at the open. */
  readonly firstMistakeChargebackDays: number;
}

/** How often an application's check shows its worrying value, for a sound applicant and for an unsound one. */
export interface CheckLikelihood {
  readonly soundBps: number;
  readonly unsoundBps: number;
}

/** Merchant onboarding (R42, R44): applications, their hidden soundness and the signals that hint at it. */
export interface OnboardingParams {
  /** The first application arrives at the open of this business day. */
  readonly firstApplicationDay: number;
  /** After that, one arrives at the open every this many business days. */
  readonly everyDays: number;
  /** An application nobody decides is withdrawn at the cutoff this many business days after it arrived (0: the same day). */
  readonly openDays: number;
  /** No application arrives while this many merchants are trading, starting or applying. */
  readonly maxMerchants: number;
  /** How often each type applies, relative to the others. */
  readonly typeWeights: { readonly [T in MerchantTypeId]: number };
  /** Hidden: the chance an applicant of each type is unsound. */
  readonly unsoundBps: { readonly [T in MerchantTypeId]: number };
  /** An unsound merchant's hidden fraud, dispute and failure rates are its draws times this (capped at 100%). */
  readonly unsoundRateMultipleBps: number;
  /** An applicant trading fewer months than this is a new business. */
  readonly newBusinessMonths: number;
  readonly newBusiness: CheckLikelihood;
  /** The website and stock check finds the website does not match the stock or the business. */
  readonly websiteConcerns: CheckLikelihood;
  /** The director check finds a director linked to a failed or flagged business. */
  readonly directorFlagged: CheckLikelihood;
  /** Expected monthly volume is the type's payments a day times its average ticket times this many business days. */
  readonly businessDaysPerMonth: number;
  /** About how many items (payments, chargebacks, applications, a batch) one person can work in a business day. */
  readonly onePersonItemsPerDay: number;
}

/** Reconciliation breaks (R34): how often the network's settlement report disagrees with the ledger on a capture. */
export interface ReconParams {
  /** The chance a capture shows twice in the network's report: a duplicate capture. */
  readonly duplicateBps: number;
  /** The chance a capture is not in the network's report at all: a missing capture. */
  readonly missingBps: number;
  /** The chance the network's report shows a capture for less than the ledger: an amount mismatch. */
  readonly mismatchBps: number;
  /** An amount mismatch is short by this share of the capture, drawn from `minBps` to `maxBps`, at least a penny. */
  readonly mismatchShare: { readonly minBps: number; readonly maxBps: number };
  /** Satisfaction a merchant loses at each open its payout is held by an unresolved break (R43). */
  readonly heldPayoutPenalty: number;
}

/** Pre-arbitration (R29): the issuer contesting a chargeback the merchant's evidence won. */
export interface PrearbParams {
  /** The chance the issuer contests a won fight again, opening a pre-arbitration case. */
  readonly contestBps: number;
  /** The case's response deadline is the cutoff this many business days after it opens. */
  readonly responseDays: number;
  /** The larger fee at stake: charged with the amount when the case is fought and lost, or lost by default; not when it is accepted. */
  readonly feePence: number;
  /** Business days from fighting the case to its final result. */
  readonly resolveDays: DayRange;
  /** A pre-arbitration fight wins this share of what the same evidence won the first fight with: the issuer has answered it once. */
  readonly winShareBps: number;
}

export interface Params {
  readonly version: number;
  readonly clock: ClockParams;
  readonly money: MoneyParams;
  readonly payments: PaymentParams;
  readonly merchants: MerchantParams;
  readonly reserves: ReserveParams;
  readonly disputes: DisputeParams;
  readonly refunds: RefundParams;
  readonly bank: BankParams;
  readonly tutorial: TutorialParams;
  readonly staff: StaffParams;
  readonly work: WorkParams;
  readonly incidents: IncidentParams;
  readonly onboarding: OnboardingParams;
  readonly recon: ReconParams;
  readonly prearb: PrearbParams;
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const inner of Object.values(value)) deepFreeze(inner);
    Object.freeze(value);
  }
  return value;
}

export const PARAMS: Params = deepFreeze({
  version: PARAMS_VERSION,
  clock: {
    openMinute: 9 * 60,
    cutoffMinute: 17 * 60,
    realMsPerBusinessDay: 2 * 60 * 1000,
    compressionDaysPerGameDay: 10,
  },
  money: {
    currency: 'GBP',
    startingCashPence: 500_000,
  },
  payments: {
    interchangeAndSchemeBps: 90,
    chargebackFeePence: 2_000,
    domesticCardBps: 8_500,
    // No signal is ever certain: every likelihood is above 0 and below 100% for both truths (R24).
    crossBorder: { genuineBps: 800, fraudBps: 4_500 },
    threeDsAuthenticated: { genuineBps: 6_000, fraudBps: 1_500 },
    threeDsAttempted: { genuineBps: 2_500, fraudBps: 2_500 },
    newCard: { genuineBps: 1_500, fraudBps: 5_500 },
    newCardDays: 30,
    maxCardAgeDays: 3_650,
    highVelocity: { genuineBps: 600, fraudBps: 4_000 },
    highVelocityFrom: 4,
    maxVelocity: 12,
    largeAmount: { genuineBps: 700, fraudBps: 4_500 },
    largeAmountMultipleBps: 20_000,
    riskScore: { crossBorder: 20, notAuthenticated: 25, attempted: 10, newCard: 15, highVelocity: 15, largeAmount: 10, fraudUplift: 15, noise: 15 },
  },
  merchants: {
    monthsTrading: { min: 3, max: 60 },
    satisfactionStart: 80,
    falseDeclinePenalty: 5,
    latePayoutPenalty: 10,
    leaveBelowSatisfaction: 30,
    types: {
      cafe: {
        name: 'Café',
        riskCategory: 'low',
        mscBps: 150,
        averageTicketPence: 650,
        paymentsPerDay: 6,
        startingCount: 1,
        fraudBps: { minBps: 50, maxBps: 200 },
        disputeBps: { minBps: 10, maxBps: 40 },
        refundBps: { minBps: 50, maxBps: 150 },
        failureBps: { minBps: 5, maxBps: 20 },
      },
      electronics: {
        name: 'Online electronics shop',
        riskCategory: 'high',
        mscBps: 240,
        averageTicketPence: 18_000,
        paymentsPerDay: 4,
        startingCount: 1,
        fraudBps: { minBps: 400, maxBps: 1_200 },
        disputeBps: { minBps: 50, maxBps: 150 },
        refundBps: { minBps: 200, maxBps: 500 },
        failureBps: { minBps: 10, maxBps: 40 },
      },
      subscriptions: {
        name: 'Subscription box',
        riskCategory: 'medium',
        mscBps: 200,
        averageTicketPence: 3_500,
        paymentsPerDay: 4,
        startingCount: 0,
        fraudBps: { minBps: 150, maxBps: 400 },
        disputeBps: { minBps: 100, maxBps: 300 },
        refundBps: { minBps: 100, maxBps: 300 },
        failureBps: { minBps: 10, maxBps: 30 },
      },
    },
  },
  reserves: {
    rollingHoldDays: 9,
    fixedHoldBps: 2_000,
    fixedReleaseAfterDays: 12,
    failedReleaseAfterDays: 12,
    maxRollingBps: 5_000,
    maxFixedTargetPence: 2_000_000,
    choices: [
      { kind: 'rolling', bps: 0 },
      { kind: 'rolling', bps: 500 },
      { kind: 'rolling', bps: 1_000 },
      { kind: 'rolling', bps: 2_000 },
      { kind: 'fixed', targetPence: 25_000 },
      { kind: 'fixed', targetPence: 100_000 },
      { kind: 'fixed', targetPence: 500_000 },
    ],
    starting: {
      cafe: { kind: 'fixed', targetPence: 25_000 },
      electronics: { kind: 'rolling', bps: 1_000 },
      subscriptions: { kind: 'rolling', bps: 500 },
    },
  },
  disputes: {
    // 12 business days stand for about 120 real days, the usual window for a cardholder to dispute.
    windowDays: 12,
    fraudDelayDays: { min: 1, max: 6 },
    nonFraudDelayDays: { min: 2, max: 12 },
    nonFraudReasonWeights: { goodsNotReceived: 4, notAsDescribed: 3, duplicate: 1, creditNotProcessed: 2 },
    evidenceDays: 3,
    fightResolveDays: { min: 2, max: 4 },
    supplyBps: { proofOfDelivery: 6_000, productDescription: 7_000, transactionRecords: 8_000, refundRecords: 5_000, cardholderCorrespondence: 4_000 },
    baseWinBps: { fraud: 500, goodsNotReceived: 1_000, notAsDescribed: 1_500, duplicate: 1_000, creditNotProcessed: 1_000 },
    // A fraud chargeback on a payment authenticated with 3-D Secure is won with that result (R28).
    answerBps: {
      fraud: { threeDsResult: 10_000, proofOfDelivery: 1_500, productDescription: 0, transactionRecords: 500, refundRecords: 0, cardholderCorrespondence: 1_500 },
      goodsNotReceived: { threeDsResult: 0, proofOfDelivery: 6_000, productDescription: 0, transactionRecords: 0, refundRecords: 0, cardholderCorrespondence: 2_000 },
      notAsDescribed: { threeDsResult: 0, proofOfDelivery: 0, productDescription: 4_500, transactionRecords: 0, refundRecords: 1_000, cardholderCorrespondence: 2_500 },
      duplicate: { threeDsResult: 0, proofOfDelivery: 0, productDescription: 0, transactionRecords: 6_500, refundRecords: 1_500, cardholderCorrespondence: 500 },
      creditNotProcessed: { threeDsResult: 0, proofOfDelivery: 0, productDescription: 1_500, transactionRecords: 0, refundRecords: 5_000, cardholderCorrespondence: 1_500 },
    },
  },
  refunds: {
    delayDays: { min: 1, max: 5 },
  },
  bank: {
    // 3 business days stand for about 30 real days: a monthly monitoring period.
    monitoringPeriodDays: 3,
    earlyWarningBps: 65,
    excessiveBps: 90,
    minChargebacks: 5,
    collateralVolumeDays: 3,
    collateralBps: { standard: 1_000, earlyWarning: 2_000, excessive: 3_000 },
    collateralMinPence: 50_000,
    finePence: 100_000,
    terminateAfterExcessive: 2,
  },
  tutorial: {
    // 15:00 leaves two game hours, a quarter of the day, to open Settlement and run it before 17:00.
    settlementPromptMinute: 15 * 60,
    chargebackDelayDays: 1,
  },
  staff: {
    unlockByDay: 3,
    candidatesPerRole: { min: 2, max: 3 },
    maxSkill: 5,
    salaryNoisePence: 5_000,
    // 3 business days stand for about a month, the monitoring period: salaries are paid monthly.
    payPeriodDays: 3,
    // The third hire outgrows the garage (R56).
    officeMilestoneHires: 3,
    roles: {
      paymentsAnalyst: { name: 'Payments analyst', station: 'authorisation', salaryBasePence: 40_000, salaryPerSkillPence: 15_000, capacityBase: 20, capacityPerSkill: 10 },
      disputesAnalyst: { name: 'Disputes analyst', station: 'disputes', salaryBasePence: 45_000, salaryPerSkillPence: 15_000, capacityBase: 4, capacityPerSkill: 2 },
      settlementAnalyst: { name: 'Settlement and reconciliation analyst', station: 'settlement', salaryBasePence: 45_000, salaryPerSkillPence: 15_000, capacityBase: 1, capacityPerSkill: 1 },
      underwriter: { name: 'Underwriter', station: 'applications', salaryBasePence: 50_000, salaryPerSkillPence: 20_000, capacityBase: 2, capacityPerSkill: 1 },
    },
  },
  work: {
    maxRules: 8,
    maxConditions: 3,
    // A skill-1 hire slips on 8% of the items their rules decide, a skill-5 hire on 2%.
    slipBaseBps: 800,
    slipPerSkillBps: 150,
    overloadSlipBps: 2_000,
    maxSlipBps: 5_000,
    // A skill-1 hire gets 30% of their judgement calls wrong, a skill-5 hire 6%.
    judgementBaseBps: 3_000,
    judgementPerSkillBps: 600,
    fightFromBps: 5_000,
    // 16:00 leaves an hour before the 17:00 cutoff.
    settlementRunMinute: 16 * 60,
  },
  incidents: {
    coachCostPence: 30_000,
    // 2 business days stand for about three weeks of coaching.
    coachDays: 2,
    // A day later, so the first hire's mistake costs money within 2 business days of their start (R52).
    firstMistakeChargebackDays: 1,
  },
  onboarding: {
    firstApplicationDay: 2,
    everyDays: 2,
    // 3 business days stand for about a month to decide before the applicant goes elsewhere.
    openDays: 3,
    maxMerchants: 8,
    typeWeights: { cafe: 2, electronics: 1, subscriptions: 2 },
    // No check is ever certain: every likelihood is above 0 and below 100% for both truths.
    unsoundBps: { cafe: 1_500, electronics: 4_000, subscriptions: 3_000 },
    unsoundRateMultipleBps: 30_000,
    newBusinessMonths: 12,
    newBusiness: { soundBps: 2_000, unsoundBps: 6_000 },
    websiteConcerns: { soundBps: 1_000, unsoundBps: 5_500 },
    directorFlagged: { soundBps: 500, unsoundBps: 4_000 },
    businessDaysPerMonth: 21,
    // About 4 real seconds an item in a 2-minute business day.
    onePersonItemsPerDay: 30,
  },
  recon: {
    // About 2.4% of captures break: with three merchants, a break every two or three business days.
    duplicateBps: 80,
    missingBps: 60,
    mismatchBps: 100,
    mismatchShare: { minBps: 500, maxBps: 3_000 },
    heldPayoutPenalty: 5,
  },
  prearb: {
    // About one won fight in four comes back as a pre-arbitration case.
    contestBps: 2_500,
    responseDays: 2,
    // Two and a half times the £20.00 chargeback fee.
    feePence: 5_000,
    resolveDays: { min: 2, max: 4 },
    winShareBps: 6_000,
  },
});
