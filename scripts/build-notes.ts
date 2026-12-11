// Generates the model notes page at docs/notes/ (R15, R59, P12): the hand-written prose in
// site/notes/index.html, with its placeholders filled from the parameter file the simulation reads.
// Every parameter must have a note here, and every note a parameter, or the build fails, so the page
// can never show a value the game does not use. The page carries the site's CSP and, before launch,
// noindex like the preview it belongs to (R77, R80). Called by scripts/build.ts.

import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Flags } from '../src/params/flags.ts';
import { CHARGEBACK_REASONS, EVIDENCE_KINDS, MERCHANT_TYPE_IDS, NON_FRAUD_REASONS, RATIO_BANDS, STAFF_ROLES, type MerchantTypeId, type Params, type RatioBand, type StaffRole } from '../src/params/params.ts';
import { EVIDENCE_LABELS, REASON_LABELS } from '../src/sim/disputes.ts';
import { formatClockTime, formatMoney } from '../src/ui/format.ts';
import { formatCompression, formatRealDuration, timeCompressionText } from '../src/ui/notice.ts';
import { CSP } from './csp.ts';

const SOURCE_DIR = resolve(import.meta.dirname, '..', 'site', 'notes');
export const NOTES_TEMPLATE = join(SOURCE_DIR, 'index.html');
const NOTES_CSS = 'notes.css';
const GAME_ICON = resolve(import.meta.dirname, '..', 'src', 'icon.svg');
export const NOTES_DIR = 'notes';

interface ParamNote {
  readonly name: string;
  readonly show: (value: unknown) => string;
  readonly standsFor: string;
  readonly simplified: string;
}

const CURRENCY_NAMES: Record<string, string> = { GBP: 'GBP (pounds sterling)' };

function whole(value: unknown, path: string): number {
  if (!Number.isSafeInteger(value)) throw new Error(`Parameter ${path} must be a whole number (got ${String(value)})`);
  return value as number;
}

/** 90 → "0.90%". Whole-number arithmetic, so no rate is shown through a float. */
export function formatBps(value: unknown, path: string): string {
  const bps = whole(value, path);
  return `${Math.floor(bps / 100).toLocaleString('en-GB')}.${String(bps % 100).padStart(2, '0')}%`;
}

function field(value: unknown, key: string, path: string): unknown {
  if (typeof value !== 'object' || value === null || !Object.hasOwn(value, key)) throw new Error(`Parameter ${path}.${key} is missing`);
  return (value as Record<string, unknown>)[key];
}

const likelihood = (path: string) => (v: unknown) =>
  `genuine ${formatBps(field(v, 'genuineBps', path), `${path}.genuineBps`)}, fraud ${formatBps(field(v, 'fraudBps', path), `${path}.fraudBps`)}`;

const rateRange = (v: unknown, path: string) => `${formatBps(field(v, 'minBps', path), `${path}.minBps`)} to ${formatBps(field(v, 'maxBps', path), `${path}.maxBps`)}`;

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;


const RISK_POINTS: readonly [string, string][] = [
  ['crossBorder', 'card and IP countries differ'],
  ['notAuthenticated', 'not authenticated'],
  ['attempted', '3-D Secure attempted only'],
  ['newCard', 'new card'],
  ['highVelocity', 'high velocity'],
  ['largeAmount', 'large amount'],
  ['fraudUplift', 'fraud the panel cannot see'],
];

function riskScoreShown(v: unknown): string {
  const parts = RISK_POINTS.map(([key, label]) => `${label} +${whole(field(v, key, 'payments.riskScore'), `payments.riskScore.${key}`)}`);
  return `${parts.join(', ')}; noise ±${whole(field(v, 'noise', 'payments.riskScore'), 'payments.riskScore.noise')}; from 0 to 99`;
}

function merchantTypeNote(type: MerchantTypeId): ParamNote {
  const path = `merchants.types.${type}`;
  return {
    name: `Merchant type: ${type}`,
    show: (v) => {
      const at = (key: string) => field(v, key, path);
      return [
        `${String(at('name'))}, ${String(at('riskCategory'))} risk`,
        `merchant service charge ${formatBps(at('mscBps'), `${path}.mscBps`)}`,
        `average ticket ${formatMoney(whole(at('averageTicketPence'), `${path}.averageTicketPence`))}`,
        `${count(whole(at('paymentsPerDay'), `${path}.paymentsPerDay`), 'payment')} a business day on average`,
        `${count(whole(at('startingCount'), `${path}.startingCount`), 'merchant')} at the start`,
        `hidden fraud rate ${rateRange(at('fraudBps'), `${path}.fraudBps`)}`,
        `dispute rate ${rateRange(at('disputeBps'), `${path}.disputeBps`)}`,
        `refund rate ${rateRange(at('refundBps'), `${path}.refundBps`)}`,
        `failure rate ${rateRange(at('failureBps'), `${path}.failureBps`)} a business day`,
      ].join('; ');
    },
    standsFor: 'A merchant segment with its pricing and a typical underwriting risk profile; each merchant draws its own hidden rates from these ranges.',
    simplified: 'Three types; rates are per payment (failure per business day) and fixed for the merchant’s life.',
  };
}

function staffRoleNote(role: StaffRole): ParamNote {
  const path = `staff.roles.${role}`;
  return {
    name: `Staff role: ${role}`,
    show: (v) => {
      const at = (key: string) => field(v, key, path);
      return [
        `${String(at('name'))}, at the ${String(at('station'))} station`,
        `salary ${formatMoney(whole(at('salaryBasePence'), `${path}.salaryBasePence`))} a pay period at skill 1, plus ${formatMoney(whole(at('salaryPerSkillPence'), `${path}.salaryPerSkillPence`))} for each skill level above it`,
        `${count(whole(at('capacityBase'), `${path}.capacityBase`), 'item')} a business day at skill 1, plus ${whole(at('capacityPerSkill'), `${path}.capacityPerSkill`)} for each skill level above it`,
      ].join('; ');
    },
    standsFor: 'A payments operations role: the analyst or underwriter who works one queue for you.',
    simplified: 'Salaries are scaled down to a garage start-up’s volume; capacity is a fixed number of items a day, set by skill.',
  };
}

const checkLikelihood = (path: string) => (v: unknown) =>
  `sound applicants ${formatBps(field(v, 'soundBps', path), `${path}.soundBps`)}, unsound ${formatBps(field(v, 'unsoundBps', path), `${path}.unsoundBps`)}`;

const byType = (path: string, show: (v: unknown, at: string) => string) => (v: unknown) =>
  MERCHANT_TYPE_IDS.map((t) => `${t} ${show(field(v, t, path), `${path}.${t}`)}`).join(', ');

/** The onboarding notes (R42, R44), added to NOTES below. */
const ONBOARDING_NOTES: Readonly<Record<string, ParamNote>> = {
  'onboarding.firstApplicationDay': {
    name: 'First merchant application',
    show: (v) => `at the open of business day ${whole(v, 'onboarding.firstApplicationDay')}`,
    standsFor: 'Businesses asking a payment facilitator to take card payments for them.',
    simplified: 'Applications come on a timetable, not from your marketing or reputation.',
  },
  'onboarding.everyDays': {
    name: 'Applications arrive',
    show: (v) => `one at the open every ${count(whole(v, 'onboarding.everyDays'), 'business day')}`,
    standsFor: 'A steady flow of new business as the company grows.',
    simplified: 'One at a time; with onboarding switched off they arrive pre-approved with their type’s starting reserve.',
  },
  'onboarding.openDays': {
    name: 'An application waits',
    show: (v) => `${count(whole(v, 'onboarding.openDays'), 'business day')} after it arrives, then the applicant withdraws at the cutoff`,
    standsFor: 'An applicant who goes to another provider if you take too long.',
    simplified: 'A fixed wait; no chasing or reminders.',
  },
  'onboarding.maxMerchants': {
    name: 'Most merchants at once',
    show: (v) => `no application arrives while ${count(whole(v, 'onboarding.maxMerchants'), 'merchant')} are trading, starting or applying`,
    standsFor: 'The size a garage start-up’s book can reach in the game.',
    simplified: 'A cap keeps the game and its save small; a merchant that leaves or fails makes room.',
  },
  'onboarding.typeWeights': {
    name: 'Who applies',
    show: byType('onboarding.typeWeights', (v, at) => `weight ${whole(v, at)}`),
    standsFor: 'The mix of businesses that approach a small facilitator.',
    simplified: 'Three types only, drawn by these relative weights.',
  },
  'onboarding.unsoundBps': {
    name: 'Hidden: unsound applicants',
    show: byType('onboarding.unsoundBps', (v, at) => formatBps(v, at)),
    standsFor: 'Applicants whose business is riskier than it looks: thin margins, poor fulfilment, or worse.',
    simplified: 'One hidden yes or no per applicant; the application only hints at it.',
  },
  'onboarding.unsoundRateMultipleBps': {
    name: 'What unsound costs',
    show: (v) => `its hidden fraud, dispute and failure rates times ${formatBps(v, 'onboarding.unsoundRateMultipleBps')} (at most 100%)`,
    standsFor: 'Underwriting losses: more fraud, more disputes and more failures from a bad merchant.',
    simplified: 'One multiple for all three rates; refunds are unchanged.',
  },
  'onboarding.newBusinessMonths': {
    name: 'A new business',
    show: (v) => `trading fewer than ${count(whole(v, 'onboarding.newBusinessMonths'), 'month')}`,
    standsFor: 'Time in business, a standard underwriting check.',
    simplified: 'Shown as months trading; no accounts or credit history.',
  },
  'onboarding.newBusiness': {
    name: 'How often an applicant is a new business',
    show: checkLikelihood('onboarding.newBusiness'),
    standsFor: 'Young businesses fail and get disputed more often.',
    simplified: 'No signal is ever certain: sound applicants can be new, and unsound ones long-standing.',
  },
  'onboarding.websiteConcerns': {
    name: 'Website and stock check raises concerns',
    show: checkLikelihood('onboarding.websiteConcerns'),
    standsFor: 'Checking the website matches the stock and the business described, with clear terms and refund policy.',
    simplified: 'One pass-or-concerns result; no site visit or test purchase.',
  },
  'onboarding.directorFlagged': {
    name: 'Director check flagged',
    show: checkLikelihood('onboarding.directorFlagged'),
    standsFor: 'Checking the directors against failed businesses and adverse records.',
    simplified: 'One clear-or-flagged result; no KYC, AML or sanctions screening.',
  },
  'onboarding.businessDaysPerMonth': {
    name: 'Expected monthly volume',
    show: (v) => `the type’s payments a business day times its average ticket times ${count(whole(v, 'onboarding.businessDaysPerMonth'), 'business day')}; a sound applicant declined by an underwriter forgoes a month of its margin`,
    standsFor: 'The volume an applicant declares, used to size its risk.',
    simplified: 'Every applicant of a type declares its type’s typical volume and ticket, and trades at it.',
  },
  'onboarding.onePersonItemsPerDay': {
    name: 'What one person clears in a day',
    show: (v) => `about ${count(whole(v, 'onboarding.onePersonItemsPerDay'), 'item')}: payments, chargebacks, applications and a batch; the station list shows the day’s work against it`,
    standsFor: 'The point at which a founder has to hire.',
    simplified: 'A rough figure for a 2-minute business day; it is shown, not enforced.',
  },
};

/** The reconciliation notes (R34), added to NOTES below. */
const RECON_NOTES: Readonly<Record<string, ParamNote>> = {
  'recon.duplicateBps': {
    name: 'Reconciliation break: duplicate capture',
    show: (v) => `${formatBps(v, 'recon.duplicateBps')} of captures show twice in the card network’s settlement report`,
    standsFor: 'Settlement reconciliation: matching the network’s settlement report line by line against your own ledger, and investigating every break before money goes out.',
    simplified: 'Breaks are drawn per capture at a flat rate; resolving one is a single step that always succeeds and costs nothing. With reconciliation breaks switched off by build flag, no report disagrees with the ledger.',
  },
  'recon.missingBps': {
    name: 'Reconciliation break: missing capture',
    show: (v) => `${formatBps(v, 'recon.missingBps')} of captures are not in the network’s report at all`,
    standsFor: 'A capture the network has no record of, so it will not fund it.',
    simplified: 'Only one network and one report a batch; no late-arriving report lines.',
  },
  'recon.mismatchBps': {
    name: 'Reconciliation break: amount mismatch',
    show: (v) => `${formatBps(v, 'recon.mismatchBps')} of captures show for less in the network’s report than in your ledger`,
    standsFor: 'A capture the network recorded at a different amount.',
    simplified: 'The report is only ever short, never over; there are no currency or fee-rounding differences.',
  },
  'recon.mismatchShare': {
    name: 'How short an amount mismatch is',
    show: (v) => `${rateRange(v, 'recon.mismatchShare')} of the capture, at least a penny`,
    standsFor: 'The size of the difference an analyst has to explain.',
    simplified: 'A break holds the merchant’s payout until resolved; a settlement analyst who slips runs settlement over it, and its whole difference is written off from your cash to reconciliation losses.',
  },
  'recon.heldPayoutPenalty': {
    name: 'A payout held by a break',
    show: (v) => `the merchant loses ${count(whole(v, 'recon.heldPayoutPenalty'), 'satisfaction point')} at each open its payout stays held`,
    standsFor: 'A merchant chasing money that should have arrived.',
    simplified: 'The payout is paid at the first open after its break is resolved, with no interest or partial release.',
  },
};

/** The pre-arbitration notes (R29), added to NOTES below. */
const PREARB_NOTES: Readonly<Record<string, ParamNote>> = {
  'prearb.contestBps': {
    name: 'Pre-arbitration: how often a win is contested',
    show: (v) => `${formatBps(v, 'prearb.contestBps')} of won fights come back as a pre-arbitration case`,
    standsFor: 'The issuer rejecting the representment and raising pre-arbitration, the last step before arbitration by the card network.',
    simplified: 'Drawn at a flat rate when a fight is won, whatever the evidence. The cycle ends here: no arbitration by the network. With pre-arbitration switched off by build flag, every win stands.',
  },
  'prearb.responseDays': {
    name: 'Pre-arbitration response deadline',
    show: (v) => `the cutoff ${count(whole(v, 'prearb.responseDays'), 'business day')} after the case opens`,
    standsFor: 'The shorter time an acquirer has to accept or decline a pre-arbitration case. Unanswered, it is lost by default.',
    simplified: 'One deadline for every reason; compressed like every deadline.',
  },
  'prearb.feePence': {
    name: 'Pre-arbitration fee',
    show: (v) => `${formatMoney(whole(v, 'prearb.feePence'))}, charged with the amount when a case is fought and lost or lost by default; accepting costs the amount alone`,
    standsFor: 'The larger fees at stake once a dispute goes past representment: the loser of a pre-arbitration or arbitration case pays them.',
    simplified: 'One fee, charged only on a lost fight or a missed deadline; no separate filing or review fees.',
  },
  'prearb.resolveDays': {
    name: 'Time for a pre-arbitration fight to resolve',
    show: (v) => dayRange(v, 'prearb.resolveDays', 'after you fight it once more'),
    standsFor: 'The issuer reviewing the acquirer’s final response.',
    simplified: 'The result is final: no arbitration follows.',
  },
  'prearb.winShareBps': {
    name: 'Pre-arbitration win chance',
    show: (v) => `${formatBps(v, 'prearb.winShareBps')} of what the same evidence wins a first fight`,
    standsFor: 'The issuer has already seen and answered this evidence once, so the same case is harder to win again.',
    simplified: 'The evidence is the same the merchant could supply for the chargeback; no new evidence turns up.',
  },
};

/**
 * One note per simulation parameter, in the order the page lists them. A note on a group (such as a
 * merchant type) covers every value inside it and shows them together.
 */
const NOTES: Readonly<Record<string, ParamNote>> = {
  'clock.openMinute': {
    name: 'Business day opens',
    show: (v) => formatClockTime(whole(v, 'clock.openMinute')),
    standsFor: 'The start of a working day at a payments company.',
    simplified: 'Every game day is a business day: no weekends or bank holidays.',
  },
  'clock.cutoffMinute': {
    name: 'Settlement cutoff, end of the business day',
    show: (v) => formatClockTime(whole(v, 'clock.cutoffMinute')),
    standsFor: 'The daily cutoff for sending the settlement batch to the card network.',
    simplified: 'One cutoff and one batch a day; the business day ends at the cutoff.',
  },
  'clock.realMsPerBusinessDay': {
    name: 'Length of a business day',
    show: (v) => formatRealDuration(whole(v, 'clock.realMsPerBusinessDay')),
    standsFor: 'A working day of eight hours.',
    simplified: 'The day runs at one fixed speed, and stops while the game is paused or hidden.',
  },
  'clock.compressionDaysPerGameDay': {
    name: 'Time compression of windows, deadlines, holds and monitoring',
    show: (v) => formatCompression(whole(v, 'clock.compressionDaysPerGameDay')),
    standsFor: 'Chargeback windows and evidence deadlines of weeks to months, reserve holds of months, and monthly monitoring.',
    simplified: 'One factor compresses them all alike; the working day itself is not compressed.',
  },
  'money.currency': {
    name: 'Currency',
    show: (v) => {
      const name = CURRENCY_NAMES[String(v)];
      if (name === undefined) throw new Error(`Unsupported currency ${String(v)}`);
      return name;
    },
    standsFor: 'A UK processor settling in sterling.',
    simplified: 'One currency: no foreign exchange. Amounts are whole pence, rounded half-up once per posting.',
  },
  'money.startingCashPence': {
    name: 'Founder’s starting cash',
    show: (v) => formatMoney(whole(v, 'money.startingCashPence')),
    standsFor: 'The founder’s own money put in at the start.',
    simplified: 'No outside funding; a founder loan covers shortfalls before the first hire.',
  },
  'payments.interchangeAndSchemeBps': {
    name: 'Interchange and scheme fees',
    show: (v) => `${formatBps(v, 'payments.interchangeAndSchemeBps')} of each capture`,
    standsFor: 'What the card issuer and the card network take from every card payment.',
    simplified: 'One blended rate for every card: no card-type, region or consumer-versus-commercial tables.',
  },
  'payments.chargebackFeePence': {
    name: 'Chargeback fee',
    show: (v) => formatMoney(whole(v, 'payments.chargebackFeePence')),
    standsFor: 'The fee charged on each chargeback on top of the disputed amount.',
    simplified: 'One fee for every reason category.',
  },
  'payments.domesticCardBps': {
    name: 'Cards issued in the UK',
    show: (v) => formatBps(v, 'payments.domesticCardBps'),
    standsFor: 'The share of a UK merchant’s customers paying with a UK-issued card.',
    simplified: 'One home country; the issuing country carries no different price.',
  },
  'payments.crossBorder': {
    name: 'Signal: card country differs from IP country',
    show: likelihood('payments.crossBorder'),
    standsFor: 'A mismatch between where the card was issued and where the shopper connects from, a common fraud sign.',
    simplified: 'Travellers and VPNs are folded into the genuine rate. Every signal is drawn independently given the truth.',
  },
  'payments.threeDsAuthenticated': {
    name: 'Signal: 3-D Secure authenticated',
    show: likelihood('payments.threeDsAuthenticated'),
    standsFor: 'The cardholder passed the issuer’s authentication, which shifts fraud liability away from the merchant side.',
    simplified: 'No exemptions, frictionless flows or challenge outcomes.',
  },
  'payments.threeDsAttempted': {
    name: 'Signal: 3-D Secure attempted only',
    show: likelihood('payments.threeDsAttempted'),
    standsFor: 'Authentication was tried but not completed; the remaining payments were not authenticated at all.',
    simplified: 'Three results only.',
  },
  'payments.newCard': {
    name: 'Signal: new card',
    show: likelihood('payments.newCard'),
    standsFor: 'A card the processor has not seen before, as stolen cards are often used soon after they are taken.',
    simplified: 'Card age is drawn, not tracked across payments.',
  },
  'payments.newCardDays': {
    name: 'A card is new for',
    show: (v) => count(whole(v, 'payments.newCardDays'), 'day'),
    standsFor: 'A typical look-back window for first-seen card checks.',
    simplified: 'One fixed cut-off.',
  },
  'payments.maxCardAgeDays': {
    name: 'Oldest card age shown',
    show: (v) => count(whole(v, 'payments.maxCardAgeDays'), 'day'),
    standsFor: 'Roughly the life of a card before it is reissued.',
    simplified: 'Older cards are drawn evenly over the range.',
  },
  'payments.highVelocity': {
    name: 'Signal: high card velocity',
    show: likelihood('payments.highVelocity'),
    standsFor: 'Many payments on one card in a short time, typical of card testing and fraud runs.',
    simplified: 'A single 24-hour count, drawn rather than counted from other payments.',
  },
  'payments.highVelocityFrom': {
    name: 'Velocity counts as high from',
    show: (v) => `${count(whole(v, 'payments.highVelocityFrom'), 'payment')} in 24 hours`,
    standsFor: 'A velocity rule threshold.',
    simplified: 'One threshold for every merchant type.',
  },
  'payments.maxVelocity': {
    name: 'Highest velocity shown',
    show: (v) => `${count(whole(v, 'payments.maxVelocity'), 'payment')} in 24 hours`,
    standsFor: 'The busiest card runs the game shows.',
    simplified: 'A cap for display.',
  },
  'payments.largeAmount': {
    name: 'Signal: large amount',
    show: likelihood('payments.largeAmount'),
    standsFor: 'Fraudsters push for high-value goods, so an unusually large basket is a risk sign.',
    simplified: 'Measured against the merchant type’s average ticket only.',
  },
  'payments.largeAmountMultipleBps': {
    name: 'An amount is large from',
    show: (v) => `${formatBps(v, 'payments.largeAmountMultipleBps')} of the average ticket`,
    standsFor: 'An amount-anomaly rule threshold.',
    simplified: 'One multiple for every merchant type.',
  },
  'payments.riskScore': {
    name: 'Risk score points',
    show: riskScoreShown,
    standsFor: 'A fraud model’s score: it weighs the signals and sees a little more than the reviewer does.',
    simplified: 'A sum of points with noise, not a trained model; it is often wrong, like any single signal.',
  },
  'merchants.monthsTrading': {
    name: 'Merchants’ months trading',
    show: (v) => `${count(whole(field(v, 'min', 'merchants.monthsTrading'), 'merchants.monthsTrading.min'), 'month')} to ${count(whole(field(v, 'max', 'merchants.monthsTrading'), 'merchants.monthsTrading.max'), 'month')}`,
    standsFor: 'How long the business has traded, which underwriters weigh.',
    simplified: 'Shown at review; it does not yet change the hidden profile.',
  },
  'merchants.satisfactionStart': {
    name: 'Merchant satisfaction at the start',
    show: (v) => `${whole(v, 'merchants.satisfactionStart')} out of 100`,
    standsFor: 'How happy a merchant is with your service.',
    simplified: 'One score from 0 to 100.',
  },
  'merchants.falseDeclinePenalty': {
    name: 'Satisfaction lost per false decline',
    show: (v) => count(whole(v, 'merchants.falseDeclinePenalty'), 'point'),
    standsFor: 'A genuine customer turned away costs the merchant a sale and goodwill.',
    simplified: 'A fixed cost whatever the amount; held payments abandoned at the end of the day count the same.',
  },
  'merchants.latePayoutPenalty': {
    name: 'Satisfaction lost for a late payout',
    show: (v) => count(whole(v, 'merchants.latePayoutPenalty'), 'point'),
    standsFor: 'A merchant paid a day late because the settlement batch missed its cutoff has its own bills to pay.',
    simplified: 'A fixed cost per missed cutoff, whatever the amount delayed.',
  },
  'merchants.leaveBelowSatisfaction': {
    name: 'Satisfaction a merchant leaves below',
    show: (v) => `below ${whole(v, 'merchants.leaveBelowSatisfaction')} out of 100, at the next open`,
    standsFor: 'A merchant fed up with false declines and late payouts moving to another processor.',
    simplified: 'One threshold for every merchant; a merchant that leaves never comes back, and its reserve is released after the hold period.',
  },
  ...Object.fromEntries(MERCHANT_TYPE_IDS.map((type) => [`merchants.types.${type}`, merchantTypeNote(type)])),
  'reserves.rollingHoldDays': {
    name: 'Rolling reserve hold period',
    show: (v) => count(whole(v, 'reserves.rollingHoldDays'), 'business day'),
    standsFor: 'A rolling reserve kept for about 90 days, the time most chargebacks take to arrive.',
    simplified: 'One hold period for every rolling reserve, compressed like every window.',
  },
  'reserves.fixedHoldBps': {
    name: 'Share of each payout a fixed reserve holds',
    show: (v) => `${formatBps(v, 'reserves.fixedHoldBps')} of each payout, until the target is held`,
    standsFor: 'Building a fixed (capped) reserve up from payouts rather than asking for it up front.',
    simplified: 'One share for every fixed reserve; no up-front deposit.',
  },
  'reserves.fixedReleaseAfterDays': {
    name: 'Fixed reserve release after the merchant leaves',
    show: (v) => `${count(whole(v, 'reserves.fixedReleaseAfterDays'), 'business day')} after it leaves, and later while a chargeback on it is unresolved`,
    standsFor: 'Keeping a departed merchant’s reserve until its last chargeback window has closed and its open chargebacks are settled.',
    simplified: 'One window for every merchant, compressed like every window.',
  },
  'reserves.failedReleaseAfterDays': {
    name: 'Reserve release after a merchant fails',
    show: (v) => `${count(whole(v, 'reserves.failedReleaseAfterDays'), 'business day')} after it fails, rolling or fixed, and later while a chargeback on it is unresolved`,
    standsFor: 'Keeping a failed merchant’s reserve, and the payouts it was not paid, against chargebacks until its last window has closed and its open chargebacks are settled, then paying what is left to its administrator.',
    simplified: 'Failure is a single event at the merchant’s hidden daily rate, with no warning signs, no insolvency process and no collections; the payouts withheld are never paid.',
  },
  'reserves.maxRollingBps': {
    name: 'Largest rolling reserve',
    show: (v) => `${formatBps(v, 'reserves.maxRollingBps')} of each payout`,
    standsFor: 'The most a processor can withhold before a merchant would walk away.',
    simplified: 'A hard cap rather than a negotiation.',
  },
  'reserves.maxFixedTargetPence': {
    name: 'Largest fixed reserve',
    show: (v) => formatMoney(whole(v, 'reserves.maxFixedTargetPence')),
    standsFor: 'A cap on the reserve agreed in the merchant contract.',
    simplified: 'One cap for every merchant type.',
  },
  'reserves.choices': {
    name: 'Reserve settings you can choose',
    show: (v) => {
      if (!Array.isArray(v)) throw new Error('Parameter reserves.choices must be a list');
      return v.map((c, i) => reserveShown(c, `reserves.choices.${i}`)).join('; ');
    },
    standsFor: 'The reserve terms a risk team sets at onboarding and reviews later.',
    simplified: 'A short menu of settings; no combined rolling-and-fixed reserves.',
  },
  'reserves.starting': {
    name: 'Starting merchants’ reserves',
    show: (v) => MERCHANT_TYPE_IDS.map((type) => `${type}: ${reserveShown(field(v, type, 'reserves.starting'), `reserves.starting.${type}`)}`).join('; '),
    standsFor: 'Reserves set by risk: a small fixed one for a low-risk café, a rolling one for riskier online sellers.',
    simplified: 'Set once per merchant type for the merchants you start with.',
  },
  'disputes.windowDays': {
    name: 'Chargeback window',
    show: (v) => `${count(whole(v, 'disputes.windowDays'), 'business day')} after approval`,
    standsFor: 'The time a cardholder has to dispute a payment, about 120 days for most reasons.',
    simplified: 'One window for every reason; compressed like every window.',
  },
  'disputes.fraudDelayDays': {
    name: 'When a fraud chargeback arrives',
    show: (v) => dayRange(v, 'disputes.fraudDelayDays', 'after approval'),
    standsFor: 'Fraud is reported once the real cardholder sees the statement, usually within weeks.',
    simplified: 'Every fraudulent payment you approve is charged back; none goes unnoticed.',
  },
  'disputes.nonFraudDelayDays': {
    name: 'When a non-fraud chargeback arrives',
    show: (v) => dayRange(v, 'disputes.nonFraudDelayDays', 'after approval'),
    standsFor: 'A customer disputes once the goods are late, wrong or a refund has not come, anywhere in the window.',
    simplified: 'Spread evenly over the range; a genuine payment draws at most one chargeback.',
  },
  'disputes.nonFraudReasonWeights': {
    name: 'Non-fraud chargeback reasons',
    show: (v) => {
      const weights = NON_FRAUD_REASONS.map((r) => whole(field(v, r, 'disputes.nonFraudReasonWeights'), `disputes.nonFraudReasonWeights.${r}`));
      const total = weights.reduce((a, b) => a + b, 0);
      return NON_FRAUD_REASONS.map((r, i) => `${REASON_LABELS[r]} ${weights[i]} in ${total}`).join('; ');
    },
    standsFor: 'The mix of consumer-dispute reasons a card network sees: goods not received, not as described, duplicate processing, credit not processed.',
    simplified: 'Four categories, not network reason codes; the same mix for every merchant.',
  },
  'disputes.evidenceDays': {
    name: 'Evidence deadline',
    show: (v) => `the cutoff ${count(whole(v, 'disputes.evidenceDays'), 'business day')} after the chargeback arrives`,
    standsFor: 'The weeks an acquirer gives to answer a chargeback with evidence. Missing it loses the chargeback by default.',
    simplified: 'One deadline for every reason; compressed like every deadline.',
  },
  'disputes.fightResolveDays': {
    name: 'Time for a fight to resolve',
    show: (v) => dayRange(v, 'disputes.fightResolveDays', 'after you fight'),
    standsFor: 'The issuer reviewing the representment and deciding.',
    simplified: 'The issuer decides once, unless it contests a win with pre-arbitration (below).',
  },
  'disputes.supplyBps': {
    name: 'Evidence the merchant can supply',
    show: (v) =>
      EVIDENCE_KINDS.filter((k) => k !== 'threeDsResult')
        .map((k) => `${EVIDENCE_LABELS[k]} ${formatBps(field(v, k, 'disputes.supplyBps'), `disputes.supplyBps.${k}`)} of the time`)
        .concat([`${EVIDENCE_LABELS.threeDsResult} exactly when the payment was authenticated`])
        .join('; '),
    standsFor: 'Merchants keep some records and not others; you can only fight with what they send you.',
    simplified: 'Drawn per chargeback, the same chances for every merchant type.',
  },
  'disputes.baseWinBps': {
    name: 'Chance a fight wins on its reason alone',
    show: (v) => CHARGEBACK_REASONS.map((r) => `${REASON_LABELS[r]} ${formatBps(field(v, r, 'disputes.baseWinBps'), `disputes.baseWinBps.${r}`)}`).join('; '),
    standsFor: 'Issuers side with their cardholder unless the evidence says otherwise.',
    simplified: 'A single chance per reason, not an issuer’s judgement of the documents.',
  },
  'disputes.answerBps': {
    name: 'How well each piece of evidence answers each reason',
    show: (v) =>
      CHARGEBACK_REASONS.map((r) => {
        const row = field(v, r, 'disputes.answerBps');
        const parts = EVIDENCE_KINDS.map((k) => ({ k, bps: whole(field(row, k, `disputes.answerBps.${r}`), `disputes.answerBps.${r}.${k}`) }))
          .filter((x) => x.bps > 0)
          .map((x) => `${EVIDENCE_LABELS[x.k]} +${formatBps(x.bps, `disputes.answerBps.${r}.${x.k}`)}`);
        return `${REASON_LABELS[r]}: ${parts.length === 0 ? 'nothing helps' : parts.join(', ')}`;
      }).join('; ') + '; the win chance is the base plus each piece chosen, at most 100.00%',
    standsFor: 'Compelling evidence: what answers the reason the cardholder gave. A 3-D Secure authenticated payment shifts fraud liability to the issuer, so the fraud chargeback is won with that result.',
    simplified: 'Points added up to a cap, no exemptions or challenge flows, and no reading of the documents themselves.',
  },
  'refunds.delayDays': {
    name: 'When a merchant refunds a payment',
    show: (v) => dayRange(v, 'refunds.delayDays', 'after approval, at the merchant’s refund rate; it goes back to the cardholder in the next settlement batch'),
    standsFor: 'A merchant giving a customer their money back by choice. The refund comes out of the merchant’s funds through settlement, with no chargeback fee, and is not counted in the chargeback ratio.',
    simplified: 'Only whole refunds of genuine payments no one disputes; the merchant service charge is not given back.',
  },
  'bank.monitoringPeriodDays': {
    name: 'Monitoring period',
    show: (v) => `${count(whole(v, 'bank.monitoringPeriodDays'), 'business day')}; period 1 starts on day 1, and the sponsor bank reviews each period at its last cutoff`,
    standsFor: 'The calendar month a card network’s dispute monitoring programme counts over.',
    simplified: 'Compressed like every window; periods follow one another with no gaps.',
  },
  'bank.earlyWarningBps': {
    name: 'Chargeback ratio: early-warning threshold',
    show: (v) => `${formatBps(v, 'bank.earlyWarningBps')} of payments settled in the period, or more`,
    standsFor: 'The early-warning level of a network’s dispute monitoring programme.',
    simplified: 'Game thresholds, not any network’s. The ratio counts chargebacks received over payments settled in the same period; refunds are not counted, and there is no fraud-amount ratio.',
  },
  'bank.excessiveBps': {
    name: 'Chargeback ratio: excessive threshold',
    show: (v) => `${formatBps(v, 'bank.excessiveBps')} of payments settled in the period, or more`,
    standsFor: 'The excessive level of a network’s dispute monitoring programme, where fines and termination begin.',
    simplified: 'Game thresholds, not any network’s.',
  },
  'bank.minChargebacks': {
    name: 'Chargebacks before the thresholds apply',
    show: (v) => `${count(whole(v, 'bank.minChargebacks'), 'chargeback')} in the period`,
    standsFor: 'The minimum count a monitoring programme needs before a ratio counts against you.',
    simplified: 'One minimum for both thresholds.',
  },
  'bank.collateralVolumeDays': {
    name: 'Collateral is sized on',
    show: (v) => `the payments settled over the last ${count(whole(v, 'bank.collateralVolumeDays'), 'business day')}, today included, at every settlement`,
    standsFor: 'A sponsor bank sizing the collateral it holds against your recent processing volume.',
    simplified: 'One formula and one bank; collateral is topped up from cash at settlement and not handed back while you trade.',
  },
  'bank.collateralBps': {
    name: 'Collateral by chargeback ratio band',
    show: (v) => RATIO_BANDS.map((b) => `${BAND_NAMES[b]} ${formatBps(field(v, b, 'bank.collateralBps'), `bank.collateralBps.${b}`)}`).join('; ') + ' of that volume; the band is the higher of this period’s so far and the last review’s',
    standsFor: 'A sponsor bank asking for more collateral when your disputes rise.',
    simplified: 'Three steps rather than a negotiated agreement.',
  },
  'bank.collateralMinPence': {
    name: 'Least collateral held',
    show: (v) => formatMoney(whole(v, 'bank.collateralMinPence')),
    standsFor: 'The minimum deposit a sponsor bank asks of a payment facilitator.',
    simplified: 'Taken from cash at your first settlement.',
  },
  'bank.finePence': {
    name: 'Fine for an excessive period',
    show: (v) => formatMoney(whole(v, 'bank.finePence')),
    standsFor: 'The fines a network passes on through the sponsor bank for an excessive chargeback ratio.',
    simplified: 'One fixed fine per excessive period, whatever the ratio or the period’s volume.',
  },
  'bank.terminateAfterExcessive': {
    name: 'Termination after excessive periods',
    show: (v) => `${count(whole(v, 'bank.terminateAfterExcessive'), 'excessive period')} in a row`,
    standsFor: 'A sponsor bank ending the relationship when the ratio stays excessive.',
    simplified: 'Termination ends the run at once; there is no remediation plan.',
  },
  'tutorial.settlementPromptMinute': {
    name: 'Tutorial: prompt to run settlement',
    show: (v) => `${formatClockTime(whole(v, 'tutorial.settlementPromptMinute'))}, once: on the first day settlement has not run by then`,
    standsFor: 'Nothing in the real world: a new game’s guide to the daily settlement job, which pauses the clock while it shows.',
    simplified: 'The tutorial prompts each core job once, and every prompt can be dismissed or skipped.',
  },
  'tutorial.chargebackDelayDays': {
    name: 'Tutorial: first chargeback',
    show: (v) => `on the first payment you approve in the tutorial, ${count(whole(v, 'tutorial.chargebackDelayDays'), 'business day')} later, at the open`,
    standsFor: 'Nothing in the real world: chargebacks come when cardholders dispute, often weeks later. The tutorial brings one forward so you meet one by day 2.',
    simplified: 'A fraudulent payment is charged back for fraud; a genuine one for a non-fraud reason, never fraud. It still costs the amount and the fee.',
  },
  'staff.unlockByDay': {
    name: 'Hiring unlocks',
    show: (v) => `once you have reviewed a payment, responded to a chargeback and run a settlement, or at the cutoff of business day ${whole(v, 'staff.unlockByDay')} at the latest`,
    standsFor: 'The point a founder doing every job alone needs help.',
    simplified: 'Until your first hire the run cannot end: a founder loan covers any cash shortfall and a sponsor bank termination waits for the first review after the hire.',
  },
  'staff.candidatesPerRole': {
    name: 'Candidates for each role',
    show: (v) => {
      const min = whole(field(v, 'min', 'staff.candidatesPerRole'), 'staff.candidatesPerRole.min');
      const max = whole(field(v, 'max', 'staff.candidatesPerRole'), 'staff.candidatesPerRole.max');
      return min === max ? `${min}` : `${min} to ${max}`;
    },
    standsFor: 'A shortlist after screening.',
    simplified: 'Every candidate is fictional; no interviews, notice periods or recruiters’ fees.',
  },
  'staff.maxSkill': {
    name: 'Skill levels',
    show: (v) => `1 to ${whole(v, 'staff.maxSkill')}`,
    standsFor: 'How experienced an analyst is: higher skill works more items a day and costs more.',
    simplified: 'One number for all of a person’s experience.',
  },
  'staff.salaryNoisePence': {
    name: 'Salary spread between candidates',
    show: (v) => `up to ${formatMoney(whole(v, 'staff.salaryNoisePence'))} either side of the rate for their skill`,
    standsFor: 'Candidates of the same skill asking for different pay.',
    simplified: 'No negotiation, raises or bonuses.',
  },
  'staff.payPeriodDays': {
    name: 'Payday',
    show: (v) => `the cutoff of every ${count(whole(v, 'staff.payPeriodDays'), 'business day')}, about a month of compressed time; a hire is paid pro rata for the business days they were on the books in the period`,
    standsFor: 'A monthly payroll run.',
    simplified: 'Salaries are paid from cash with no tax, pension or national insurance; a payroll cash cannot cover ends the run once you have staff.',
  },
  'staff.officeMilestoneHires': {
    name: 'Growth milestone: the office move',
    show: (v) => `offered once you have made ${count(whole(v, 'staff.officeMilestoneHires'), 'hire')}, those let go included: an office with a desk for each member of staff, where walking up to one shows their queue, rules and recent decisions`,
    standsFor: 'Outgrowing the founder’s garage once there is a team to sit somewhere.',
    simplified: 'The move is free and instant: no rent, lease or fit-out. With the office move switched off by build flag, the game stays in the garage.',
  },
  ...Object.fromEntries(STAFF_ROLES.map((role) => [`staff.roles.${role}`, staffRoleNote(role)])),
  'work.maxRules': {
    name: 'Rules for each staff member',
    show: (v) => `up to ${count(whole(v, 'work.maxRules'), 'rule')}, in order, then a fallback; the first rule that matches decides`,
    standsFor: 'The written decision rules an operations team gives its analysts: a fraud or disputes playbook.',
    simplified: 'Rules test only the signals the station shows; OR is written as two rules.',
  },
  'work.maxConditions': {
    name: 'Conditions in one rule',
    show: (v) => `up to ${whole(v, 'work.maxConditions')}, joined by AND`,
    standsFor: 'A rule in a playbook combining a few signals.',
    simplified: 'No OR, no brackets, no scores of your own.',
  },
  'work.slipBaseBps': {
    name: 'Slip rate at skill 1',
    show: (v) => `${formatBps(v, 'work.slipBaseBps')} of the items a rule decides`,
    standsFor: 'An analyst misapplying a rule: approving what it declines, accepting what it fights.',
    simplified: 'One chance per item, the same at every station.',
  },
  'work.slipPerSkillBps': {
    name: 'Slip rate saved by each skill level',
    show: (v) => `${formatBps(v, 'work.slipPerSkillBps')} less for each skill level above 1`,
    standsFor: 'Experienced analysts misapplying rules less often.',
    simplified: 'Skill lowers the rate in equal steps.',
  },
  'work.overloadSlipBps': {
    name: 'Slips from overload',
    show: (v) => `${formatBps(v, 'work.overloadSlipBps')} more for each whole day’s capacity the queue is beyond it; what is not reached waits, and a chargeback whose deadline passes unworked is lost by default`,
    standsFor: 'Mistakes and missed deadlines when a team is short-handed.',
    simplified: 'Overload is the queue against one day’s capacity; there is no overtime.',
  },
  'work.maxSlipBps': {
    name: 'Highest slip rate',
    show: (v) => formatBps(v, 'work.maxSlipBps'),
    standsFor: 'However overloaded, most items are still done as the rule says.',
    simplified: 'A hard cap.',
  },
  'work.judgementBaseBps': {
    name: 'Wrong judgement calls at skill 1',
    show: (v) => `${formatBps(v, 'work.judgementBaseBps')} of the items left to their judgement`,
    standsFor: 'An analyst deciding a case no rule covers.',
    simplified: 'A judgement call is right or wrong at a fixed rate; it does not read the signals.',
  },
  'work.judgementPerSkillBps': {
    name: 'Wrong judgement calls saved by each skill level',
    show: (v) => `${formatBps(v, 'work.judgementPerSkillBps')} fewer for each skill level above 1`,
    standsFor: 'Experience improving judgement.',
    simplified: 'Skill lowers the rate in equal steps.',
  },
  'work.fightFromBps': {
    name: 'When a chargeback is worth fighting',
    show: (v) => `when the best evidence the merchant can supply gives at least ${formatBps(v, 'work.fightFromBps')} to win; a staff member fights with every piece that answers the reason`,
    standsFor: 'A disputes team’s threshold for representment.',
    simplified: 'Accepting a chargeback above it is counted as a costly “your rule” mistake when a rule did it.',
  },
  'work.settlementRunMinute': {
    name: 'Settlement analyst runs the batch',
    show: (v) => `${formatClockTime(whole(v, 'work.settlementRunMinute'))}, once a business day, when something waits for it`,
    standsFor: 'The daily settlement run before the network’s cutoff.',
    simplified: 'One run a day; a slip leaves it unrun, and the cutoff passes.',
  },
  'incidents.coachCostPence': {
    name: 'Coaching a staff member',
    show: (v) => `${formatMoney(whole(v, 'incidents.coachCostPence'))} from your cash when the coaching starts`,
    standsFor: 'Training and supervision for an analyst after a costly mistake.',
    simplified: 'One flat price; coaching raises skill by exactly one level and nothing else.',
  },
  'incidents.coachDays': {
    name: 'Coaching takes',
    show: (v) => `${count(whole(v, 'incidents.coachDays'), 'business day')}, then the staff member’s skill rises by one level at the open`,
    standsFor: 'The weeks it takes training to show in an analyst’s work.',
    simplified: 'Skill rises in one step at the end, not gradually; capacity and salary stay as they were.',
  },
  'incidents.firstMistakeChargebackDays': {
    name: 'The first hire’s first costly mistake',
    show: (v) =>
      `guaranteed: their first item that can go wrong does, choosing a kind your own setup makes possible (your rule when a rule can cost money, otherwise a slip, or judgement when they have no rules); a disputes analyst with nothing to get wrong is sent, at the next open, a chargeback on a genuine payment that the merchant’s evidence would win; a payment they approve is charged back ${count(whole(v, 'incidents.firstMistakeChargebackDays'), 'business day')} later, at the open`,
    standsFor: 'The mistakes every new analyst makes in their first weeks.',
    simplified: 'Staged so you see one within 2 business days of the first hire; later mistakes come only at the rates above.',
  },
  ...ONBOARDING_NOTES,
  ...RECON_NOTES,
  ...PREARB_NOTES,
};

const BAND_NAMES: Readonly<Record<RatioBand, string>> = { standard: 'below both thresholds', earlyWarning: 'early warning', excessive: 'excessive' };

function dayRange(v: unknown, path: string, after: string): string {
  const min = whole(field(v, 'min', path), `${path}.min`);
  const max = whole(field(v, 'max', path), `${path}.max`);
  return min === max ? `${count(min, 'business day')} ${after}` : `${min} to ${count(max, 'business day')} ${after}`;
}

function reserveShown(v: unknown, path: string): string {
  const kind = field(v, 'kind', path);
  if (kind === 'rolling') return `rolling ${formatBps(field(v, 'bps', path), `${path}.bps`)}`;
  if (kind === 'fixed') return `fixed ${formatMoney(whole(field(v, 'targetPence', path), `${path}.targetPence`))}`;
  throw new Error(`Parameter ${path}.kind must be rolling or fixed (got ${String(kind)})`);
}

export interface ParamRow {
  readonly path: string;
  readonly name: string;
  readonly value: string;
  readonly standsFor: string;
  readonly simplified: string;
}

/** The note that covers `path`: its own, or the nearest group's above it. */
function noteFor(path: string): string | undefined {
  for (let at = path; at !== ''; at = at.includes('.') ? at.slice(0, at.lastIndexOf('.')) : '') if (Object.hasOwn(NOTES, at)) return at;
  return undefined;
}

/** Dotted paths of every leaf value in the parameter file, except its version. */
function leafPaths(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, inner]) => {
    if (prefix === '' && key === 'version') return [];
    return leafPaths(inner, prefix === '' ? key : `${prefix}.${key}`);
  });
}

function valueAt(params: Params, path: string): unknown {
  return path.split('.').reduce<unknown>((at, key) => (at as Record<string, unknown>)[key], params);
}

/** The parameter table's rows. Throws when a parameter has no note or a note has no parameter. */
export function paramRows(params: Params): ParamRow[] {
  const paths = new Set<string>();
  for (const leaf of leafPaths(params)) {
    const note = noteFor(leaf);
    if (note === undefined) throw new Error(`No model note for parameter ${leaf}`);
    paths.add(note);
  }
  return Object.entries(NOTES).map(([path, note]) => {
    if (!paths.has(path)) throw new Error(`Parameter ${path} has a model note but is not in the parameter file`);
    return { path, name: note.name, value: note.show(valueAt(params, path)), standsFor: note.standsFor, simplified: note.simplified };
  });
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function paramTable(params: Params): string {
  const rows = paramRows(params).map(
    (r) =>
      `<tr><th scope="row">${escapeHtml(r.name)}</th><td data-label="Value">${escapeHtml(r.value)}</td>` +
      `<td data-label="Stands for">${escapeHtml(r.standsFor)}</td><td data-label="Simplified">${escapeHtml(r.simplified)}</td></tr>`,
  );
  return [
    '<table class="params">',
    '<thead><tr><th scope="col">Parameter</th><th scope="col">Value</th><th scope="col">Stands for</th><th scope="col">Simplified or left out</th></tr></thead>',
    `<tbody>\n${rows.join('\n')}\n</tbody>`,
    '</table>',
  ].join('\n');
}

function fill(html: string, name: string, content: string): string {
  const placeholder = `<!-- notes:${name} -->`;
  if (!html.includes(placeholder)) throw new Error(`The notes template has no ${placeholder} placeholder`);
  return html.split(placeholder).join(content);
}

/** The notes page for these parameters and flags, from the template's prose. */
export function renderNotes(params: Params, template: string, flags: Flags): string {
  const charset = /<meta\s+charset=[^>]*>/i.exec(template);
  if (charset === null) throw new Error('The notes template needs <meta charset> first in <head>');
  const metas = [`<meta http-equiv="Content-Security-Policy" content="${CSP}">`, ...(flags.launch ? [] : ['<meta name="robots" content="noindex, nofollow">'])];
  const at = charset.index + charset[0].length;
  let html = `${template.slice(0, at)}\n${metas.join('\n')}${template.slice(at)}`;
  // The table first: it checks every value is whole, so a bad parameter fails with its name.
  const table = paramTable(params);
  html = fill(html, 'time', escapeHtml(timeCompressionText(params)));
  html = fill(html, 'params', table);
  html = fill(html, 'version', `Parameter file version ${whole(params.version, 'version')}.`);
  // The game is at /play/ before launch and at the root after it (R80).
  html = fill(html, 'back', `<a href="${flags.launch ? '../' : '../play/'}">Back to the game</a>`);
  return html;
}

/** Writes docs/notes/ afresh (page and stylesheet) and returns the page's path. */
export function writeNotes(docsDir: string, params: Params, flags: Flags): string {
  const dir = join(docsDir, NOTES_DIR);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const page = join(dir, 'index.html');
  writeFileSync(page, renderNotes(params, readFileSync(NOTES_TEMPLATE, 'utf8'), flags));
  copyFileSync(join(SOURCE_DIR, NOTES_CSS), join(dir, NOTES_CSS));
  // The game's own icon, so the browser never asks the host for a missing /favicon.ico.
  copyFileSync(GAME_ICON, join(dir, 'icon.svg'));
  return page;
}
