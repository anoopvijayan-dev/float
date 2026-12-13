// The model notes page (R15, R59, P12): generated at build time from the parameter file plus
// hand-written prose, published at /notes/ under the site policy, and the time-compression wording
// the game's one-time notice and the page share.
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { auditHtml, buildSite } from '../../scripts/build.ts';
import { NOTES_TEMPLATE, paramRows, renderNotes, writeNotes } from '../../scripts/build-notes.ts';
import { DEFAULT_FLAGS } from '../../src/params/flags.ts';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { formatRealDuration, timeCompressionText } from '../../src/ui/notice.ts';
import { notesHref } from '../../src/ui/title.ts';

const template = readFileSync(NOTES_TEMPLATE, 'utf8');
const off = { ...DEFAULT_FLAGS, launch: false };
const on = { ...DEFAULT_FLAGS, launch: true };

/** The generated parameter table as name → shown value, read back out of the page. */
function shownValues(html: string): Map<string, string> {
  const table = /<table class="params">([\s\S]*?)<\/table>/.exec(html);
  if (table === null) throw new Error('no parameter table');
  const rows = [...table[1].matchAll(/<tr><th scope="row">([^<]*)<\/th><td[^>]*>([^<]*)<\/td>/g)];
  return new Map(rows.map((m) => [m[1], m[2]]));
}

function withParams(change: (p: { clock: Record<string, number>; money: Record<string, unknown> }) => void): Params {
  const copy = structuredClone(PARAMS) as unknown as { clock: Record<string, number>; money: Record<string, unknown> };
  change(copy);
  return copy as unknown as Params;
}

describe('formatRealDuration', () => {
  it('says whole minutes as minutes, singular and plural', () => {
    expect(formatRealDuration(60_000)).toBe('1 real minute');
    expect(formatRealDuration(120_000)).toBe('2 real minutes');
  });

  it('says a part minute in seconds, singular and plural', () => {
    expect(formatRealDuration(90_000)).toBe('90 real seconds');
    expect(formatRealDuration(1_000)).toBe('1 real second');
    expect(formatRealDuration(59_000)).toBe('59 real seconds');
  });

  it('says a part second in milliseconds', () => {
    expect(formatRealDuration(1_500)).toBe('1,500 real milliseconds');
  });
});

describe('time-compression wording (R15)', () => {
  it('states the day, the cutoff and the one compression factor from the defaults', () => {
    expect(timeCompressionText(PARAMS)).toBe(
      'Game time is compressed. A business day runs from 09:00 to the 17:00 settlement cutoff in 2 real minutes. ' +
        'Chargeback windows, evidence deadlines, reserve hold periods and the monitoring period are all compressed ' +
        'by one factor: one game day stands for 10 real days.',
    );
  });

  it('follows the parameter file, not fixed text', () => {
    const text = timeCompressionText(
      withParams((p) => {
        p.clock.openMinute = 8 * 60 + 30;
        p.clock.cutoffMinute = 16 * 60;
        p.clock.realMsPerBusinessDay = 90_000;
        p.clock.compressionDaysPerGameDay = 1;
      }),
    );
    expect(text).toContain('runs from 08:30 to the 16:00 settlement cutoff in 90 real seconds.');
    expect(text).toContain('one game day stands for 1 real day.');
  });
});

describe('parameter table (P12)', () => {
  it('shows every simulation parameter with the value the simulation uses', () => {
    const shown = shownValues(renderNotes(PARAMS, template, off));
    expect(Object.fromEntries(shown)).toEqual({
      'Business day opens': '09:00',
      'Settlement cutoff, end of the business day': '17:00',
      'Length of a business day': '2 real minutes',
      'Time compression of windows, deadlines, holds and monitoring': '1 game day = 10 real days',
      Currency: 'GBP (pounds sterling)',
      'Founder’s starting cash': '£5,000.00',
      'Interchange and scheme fees': '0.90% of each capture',
      'Chargeback fee': '£20.00',
      'Cards issued in the UK': '85.00%',
      'Signal: card country differs from IP country': 'genuine 8.00%, fraud 45.00%',
      'Signal: 3-D Secure authenticated': 'genuine 60.00%, fraud 15.00%',
      'Signal: 3-D Secure attempted only': 'genuine 25.00%, fraud 25.00%',
      'Signal: new card': 'genuine 15.00%, fraud 55.00%',
      'A card is new for': '30 days',
      'Oldest card age shown': '3,650 days',
      'Signal: high card velocity': 'genuine 6.00%, fraud 40.00%',
      'Velocity counts as high from': '4 payments in 24 hours',
      'Highest velocity shown': '12 payments in 24 hours',
      'Signal: large amount': 'genuine 7.00%, fraud 45.00%',
      'An amount is large from': '200.00% of the average ticket',
      'Risk score points':
        'card and IP countries differ +20, not authenticated +25, 3-D Secure attempted only +10, new card +15, high velocity +15, ' +
        'large amount +10, fraud the panel cannot see +15; noise ±15; from 0 to 99',
      'Merchants’ months trading': '3 months to 60 months',
      'Merchant satisfaction at the start': '80 out of 100',
      'Satisfaction lost per false decline': '5 points',
      'Satisfaction lost for a late payout': '10 points',
      'Satisfaction a merchant leaves below': 'below 30 out of 100, at the next open',
      'Merchant type: cafe':
        'Café, low risk; merchant service charge 1.50%; average ticket £6.50; 6 payments a business day on average; 1 merchant at the start; ' +
        'hidden fraud rate 0.50% to 2.00%; dispute rate 0.10% to 0.40%; refund rate 0.50% to 1.50%; failure rate 0.05% to 0.20% a business day',
      'Merchant type: electronics':
        'Online electronics shop, high risk; merchant service charge 2.40%; average ticket £180.00; 4 payments a business day on average; ' +
        '1 merchant at the start; hidden fraud rate 4.00% to 12.00%; dispute rate 0.50% to 1.50%; refund rate 2.00% to 5.00%; ' +
        'failure rate 0.10% to 0.40% a business day',
      'Merchant type: subscriptions':
        'Subscription box, medium risk; merchant service charge 2.00%; average ticket £35.00; 4 payments a business day on average; ' +
        '0 merchants at the start; hidden fraud rate 1.50% to 4.00%; dispute rate 1.00% to 3.00%; refund rate 1.00% to 3.00%; ' +
        'failure rate 0.10% to 0.30% a business day',
      'Rolling reserve hold period': '9 business days',
      'Share of each payout a fixed reserve holds': '20.00% of each payout, until the target is held',
      'Fixed reserve release after the merchant leaves': '12 business days after it leaves, and later while a chargeback on it is unresolved',
      'Reserve release after a merchant fails': '12 business days after it fails, rolling or fixed, and later while a chargeback on it is unresolved',
      'Largest rolling reserve': '50.00% of each payout',
      'Largest fixed reserve': '£20,000.00',
      'Reserve settings you can choose': 'rolling 0.00%; rolling 5.00%; rolling 10.00%; rolling 20.00%; fixed £250.00; fixed £1,000.00; fixed £5,000.00',
      'Starting merchants’ reserves': 'cafe: fixed £250.00; electronics: rolling 10.00%; subscriptions: rolling 5.00%',
      'Chargeback window': '12 business days after approval',
      'When a fraud chargeback arrives': '1 to 6 business days after approval',
      'When a merchant refunds a payment': '1 to 5 business days after approval, at the merchant’s refund rate; it goes back to the cardholder in the next settlement batch',
      'When a non-fraud chargeback arrives': '2 to 12 business days after approval',
      'Non-fraud chargeback reasons': 'Goods not received 4 in 10; Not as described 3 in 10; Duplicate processing 1 in 10; Credit not processed 2 in 10',
      'Evidence deadline': 'the cutoff 3 business days after the chargeback arrives',
      'Time for a fight to resolve': '2 to 4 business days after you fight',
      'Evidence the merchant can supply':
        'Proof of delivery or collection 60.00% of the time; Product description and terms shown at checkout 70.00% of the time; ' +
        'Records showing separate transactions 80.00% of the time; Refund and returns records 50.00% of the time; ' +
        'Correspondence with the cardholder 40.00% of the time; 3-D Secure authentication result exactly when the payment was authenticated',
      'Chance a fight wins on its reason alone':
        'Fraud: the cardholder says they did not make it 5.00%; Goods not received 10.00%; Not as described 15.00%; Duplicate processing 10.00%; Credit not processed 10.00%',
      'How well each piece of evidence answers each reason':
        'Fraud: the cardholder says they did not make it: 3-D Secure authentication result +100.00%, Proof of delivery or collection +15.00%, ' +
        'Records showing separate transactions +5.00%, Correspondence with the cardholder +15.00%; ' +
        'Goods not received: Proof of delivery or collection +60.00%, Correspondence with the cardholder +20.00%; ' +
        'Not as described: Product description and terms shown at checkout +45.00%, Refund and returns records +10.00%, Correspondence with the cardholder +25.00%; ' +
        'Duplicate processing: Records showing separate transactions +65.00%, Refund and returns records +15.00%, Correspondence with the cardholder +5.00%; ' +
        'Credit not processed: Product description and terms shown at checkout +15.00%, Refund and returns records +50.00%, Correspondence with the cardholder +15.00%; ' +
        'the win chance is the base plus each piece chosen, at most 100.00%',
      'Monitoring period': '3 business days; period 1 starts on day 1, and the sponsor bank reviews each period at its last cutoff',
      'Chargeback ratio: early-warning threshold': '0.65% of payments settled in the period, or more',
      'Chargeback ratio: excessive threshold': '0.90% of payments settled in the period, or more',
      'Chargebacks before the thresholds apply': '5 chargebacks in the period',
      'Collateral is sized on': 'the payments settled over the last 3 business days, today included, at every settlement',
      'Collateral by chargeback ratio band':
        'below both thresholds 10.00%; early warning 20.00%; excessive 30.00% of that volume; the band is the higher of this period’s so far and the last review’s',
      'Least collateral held': '£500.00',
      'Fine for an excessive period': '£1,000.00',
      'Termination after excessive periods': '2 excessive periods in a row',
      'Tutorial: prompt to run settlement': '15:00, once: on the first day settlement has not run by then',
      'Tutorial: first chargeback': 'on the first payment you approve in the tutorial, 1 business day later, at the open',
      'Hiring unlocks': 'once you have reviewed a payment, responded to a chargeback and run a settlement, or at the cutoff of business day 3 at the latest',
      'Candidates for each role': '2 to 3',
      'Skill levels': '1 to 5',
      'Salary spread between candidates': 'up to £50.00 either side of the rate for their skill',
      'Payday': 'the cutoff of every 3 business days, about a month of compressed time; a hire is paid pro rata for the business days they were on the books in the period',
      'Growth milestone: the office move': 'offered once you have made 3 hires, those let go included: an office with a desk for each member of staff, where walking up to one shows their queue, rules and recent decisions',
      'Staff role: paymentsAnalyst':
        'Payments analyst, at the authorisation station; salary £400.00 a pay period at skill 1, plus £150.00 for each skill level above it; 20 items a business day at skill 1, plus 10 for each skill level above it',
      'Staff role: disputesAnalyst':
        'Disputes analyst, at the disputes station; salary £450.00 a pay period at skill 1, plus £150.00 for each skill level above it; 4 items a business day at skill 1, plus 2 for each skill level above it',
      'Staff role: settlementAnalyst':
        'Settlement and reconciliation analyst, at the settlement station; salary £450.00 a pay period at skill 1, plus £150.00 for each skill level above it; 1 item a business day at skill 1, plus 1 for each skill level above it',
      'Staff role: underwriter':
        'Underwriter, at the applications station; salary £500.00 a pay period at skill 1, plus £200.00 for each skill level above it; 2 items a business day at skill 1, plus 1 for each skill level above it',
      'Rules for each staff member': 'up to 8 rules, in order, then a fallback; the first rule that matches decides',
      'Conditions in one rule': 'up to 3, joined by AND',
      'Slip rate at skill 1': '8.00% of the items a rule decides',
      'Slip rate saved by each skill level': '1.50% less for each skill level above 1',
      'Slips from overload': '20.00% more for each whole day’s capacity the queue is beyond it; what is not reached waits, and a chargeback whose deadline passes unworked is lost by default',
      'Highest slip rate': '50.00%',
      'Wrong judgement calls at skill 1': '30.00% of the items left to their judgement',
      'Wrong judgement calls saved by each skill level': '6.00% fewer for each skill level above 1',
      'When a chargeback is worth fighting': 'when the best evidence the merchant can supply gives at least 50.00% to win; a staff member fights with every piece that answers the reason',
      'Settlement analyst runs the batch': '16:00, once a business day, when something waits for it',
      'Coaching a staff member': '£300.00 from your cash when the coaching starts',
      'Coaching takes': '2 business days, then the staff member’s skill rises by one level at the open',
      'The first hire’s first costly mistake':
        'guaranteed: their first item that can go wrong does, choosing a kind your own setup makes possible (your rule when a rule can cost money, otherwise a slip, or judgement when they have no rules); a disputes analyst with nothing to get wrong is sent, at the next open, a chargeback on a genuine payment that the merchant’s evidence would win; a payment they approve is charged back 1 business day later, at the open',
      'First merchant application': 'at the open of business day 2',
      'Applications arrive': 'one at the open every 2 business days',
      'An application waits': '3 business days after it arrives, then the applicant withdraws at the cutoff',
      'Most merchants at once': 'no application arrives while 8 merchants are trading, starting or applying',
      'Who applies': 'cafe weight 2, electronics weight 1, subscriptions weight 2',
      'Hidden: unsound applicants': 'cafe 15.00%, electronics 40.00%, subscriptions 30.00%',
      'What unsound costs': 'its hidden fraud, dispute and failure rates times 300.00% (at most 100%)',
      'A new business': 'trading fewer than 12 months',
      'How often an applicant is a new business': 'sound applicants 20.00%, unsound 60.00%',
      'Website and stock check raises concerns': 'sound applicants 10.00%, unsound 55.00%',
      'Director check flagged': 'sound applicants 5.00%, unsound 40.00%',
      'Expected monthly volume': 'the type’s payments a business day times its average ticket times 21 business days; a sound applicant declined by an underwriter forgoes a month of its margin',
      'What one person clears in a day': 'about 30 items: payments, chargebacks, applications and a batch; the station list shows the day’s work against it',
      'Reconciliation break: duplicate capture': '0.80% of captures show twice in the card network’s settlement report',
      'Reconciliation break: missing capture': '0.60% of captures are not in the network’s report at all',
      'Reconciliation break: amount mismatch': '1.00% of captures show for less in the network’s report than in your ledger',
      'How short an amount mismatch is': '5.00% to 30.00% of the capture, at least a penny',
      'A payout held by a break': 'the merchant loses 5 satisfaction points at each open its payout stays held',
      'Pre-arbitration: how often a win is contested': '25.00% of won fights come back as a pre-arbitration case',
      'Pre-arbitration response deadline': 'the cutoff 2 business days after the case opens',
      'Pre-arbitration fee': '£50.00, charged with the amount when a case is fought and lost or lost by default; accepting costs the amount alone',
      'Time for a pre-arbitration fight to resolve': '2 to 4 business days after you fight it once more',
      'Pre-arbitration win chance': '60.00% of what the same evidence wins a first fight',
    });
  });

  it('reads each value from the parameters it is given', () => {
    const shown = shownValues(
      renderNotes(
        withParams((p) => {
          p.clock.openMinute = 8 * 60;
          p.clock.cutoffMinute = 16 * 60 + 30;
          p.clock.realMsPerBusinessDay = 180_000;
          p.clock.compressionDaysPerGameDay = 7;
          p.money.startingCashPence = 123_456;
        }),
        template,
        off,
      ),
    );
    expect(shown.get('Business day opens')).toBe('08:00');
    expect(shown.get('Settlement cutoff, end of the business day')).toBe('16:30');
    expect(shown.get('Length of a business day')).toBe('3 real minutes');
    expect(shown.get('Time compression of windows, deadlines, holds and monitoring')).toBe('1 game day = 7 real days');
    expect(shown.get('Founder’s starting cash')).toBe('£1,234.56');
  });

  it('has one row per parameter, each with what it stands for and what is simplified', () => {
    const rows = paramRows(PARAMS);
    expect(rows.map((r) => r.path)).toEqual([
      'clock.openMinute',
      'clock.cutoffMinute',
      'clock.realMsPerBusinessDay',
      'clock.compressionDaysPerGameDay',
      'money.currency',
      'money.startingCashPence',
      'payments.interchangeAndSchemeBps',
      'payments.chargebackFeePence',
      'payments.domesticCardBps',
      'payments.crossBorder',
      'payments.threeDsAuthenticated',
      'payments.threeDsAttempted',
      'payments.newCard',
      'payments.newCardDays',
      'payments.maxCardAgeDays',
      'payments.highVelocity',
      'payments.highVelocityFrom',
      'payments.maxVelocity',
      'payments.largeAmount',
      'payments.largeAmountMultipleBps',
      'payments.riskScore',
      'merchants.monthsTrading',
      'merchants.satisfactionStart',
      'merchants.falseDeclinePenalty',
      'merchants.latePayoutPenalty',
      'merchants.leaveBelowSatisfaction',
      'merchants.types.cafe',
      'merchants.types.electronics',
      'merchants.types.subscriptions',
      'reserves.rollingHoldDays',
      'reserves.fixedHoldBps',
      'reserves.fixedReleaseAfterDays',
      'reserves.failedReleaseAfterDays',
      'reserves.maxRollingBps',
      'reserves.maxFixedTargetPence',
      'reserves.choices',
      'reserves.starting',
      'disputes.windowDays',
      'disputes.fraudDelayDays',
      'disputes.nonFraudDelayDays',
      'disputes.nonFraudReasonWeights',
      'disputes.evidenceDays',
      'disputes.fightResolveDays',
      'disputes.supplyBps',
      'disputes.baseWinBps',
      'disputes.answerBps',
      'refunds.delayDays',
      'bank.monitoringPeriodDays',
      'bank.earlyWarningBps',
      'bank.excessiveBps',
      'bank.minChargebacks',
      'bank.collateralVolumeDays',
      'bank.collateralBps',
      'bank.collateralMinPence',
      'bank.finePence',
      'bank.terminateAfterExcessive',
      'tutorial.settlementPromptMinute',
      'tutorial.chargebackDelayDays',
      'staff.unlockByDay',
      'staff.candidatesPerRole',
      'staff.maxSkill',
      'staff.salaryNoisePence',
      'staff.payPeriodDays',
      'staff.officeMilestoneHires',
      'staff.roles.paymentsAnalyst',
      'staff.roles.disputesAnalyst',
      'staff.roles.settlementAnalyst',
      'staff.roles.underwriter',
      'work.maxRules',
      'work.maxConditions',
      'work.slipBaseBps',
      'work.slipPerSkillBps',
      'work.overloadSlipBps',
      'work.maxSlipBps',
      'work.judgementBaseBps',
      'work.judgementPerSkillBps',
      'work.fightFromBps',
      'work.settlementRunMinute',
      'incidents.coachCostPence',
      'incidents.coachDays',
      'incidents.firstMistakeChargebackDays',
      'onboarding.firstApplicationDay',
      'onboarding.everyDays',
      'onboarding.openDays',
      'onboarding.maxMerchants',
      'onboarding.typeWeights',
      'onboarding.unsoundBps',
      'onboarding.unsoundRateMultipleBps',
      'onboarding.newBusinessMonths',
      'onboarding.newBusiness',
      'onboarding.websiteConcerns',
      'onboarding.directorFlagged',
      'onboarding.businessDaysPerMonth',
      'onboarding.onePersonItemsPerDay',
      'recon.duplicateBps',
      'recon.missingBps',
      'recon.mismatchBps',
      'recon.mismatchShare',
      'recon.heldPayoutPenalty',
      'prearb.contestBps',
      'prearb.responseDays',
      'prearb.feePence',
      'prearb.resolveDays',
      'prearb.winShareBps',
    ]);
    for (const row of rows) {
      expect(row.standsFor.length).toBeGreaterThan(10);
      expect(row.simplified.length).toBeGreaterThan(10);
    }
  });

  it('refuses a parameter that has no note, so the page cannot fall behind the game', () => {
    const extra = { ...PARAMS, bank: { warningBps: 65 } } as unknown as Params;
    expect(() => paramRows(extra)).toThrow('No model note for parameter bank.warningBps');
  });

  it('covers every value inside a group with the group’s one note, and refuses a group missing a value', () => {
    const extra = structuredClone(PARAMS) as unknown as { merchants: { types: { cafe: Record<string, unknown> } } };
    extra.merchants.types.cafe.mscBps = 175;
    expect(paramRows(extra as unknown as Params).find((r) => r.path === 'merchants.types.cafe')?.value).toContain('merchant service charge 1.75%');
    delete extra.merchants.types.cafe.mscBps;
    expect(() => paramRows(extra as unknown as Params)).toThrow('Parameter merchants.types.cafe.mscBps is missing');
    const odd = structuredClone(PARAMS) as unknown as { payments: { crossBorder: Record<string, unknown> } };
    odd.payments.crossBorder.fraudBps = 12.5;
    expect(() => paramRows(odd as unknown as Params)).toThrow('Parameter payments.crossBorder.fraudBps must be a whole number');
  });

  it('refuses a noted parameter missing from the file', () => {
    const missing = withParams((p) => delete p.money.startingCashPence);
    expect(() => paramRows(missing)).toThrow('Parameter money.startingCashPence has a model note but is not in the parameter file');
  });

  it('shows the parameter version', () => {
    expect(renderNotes(PARAMS, template, off)).toContain('Parameter file version 15.');
    expect(renderNotes({ ...PARAMS, version: 4 }, template, off)).toContain('Parameter file version 4.');
  });
});

describe('the notes page', () => {
  it('passes the site policy: CSP, no inline code, no other origins, noindex before launch (R74, R77, R80)', () => {
    expect(auditHtml(renderNotes(PARAMS, template, off), { noindex: true })).toEqual([]);
    expect(auditHtml(renderNotes(PARAMS, template, on), { noindex: false })).toEqual([]);
  });

  it('states the time compression in the same words as the in-game notice (R15)', () => {
    expect(renderNotes(PARAMS, template, off)).toContain(`<p class="compression">${timeCompressionText(PARAMS)}</p>`);
  });

  it('leaves no placeholder unfilled', () => {
    expect(renderNotes(PARAMS, template, off)).not.toMatch(/<!--\s*notes:/);
  });

  it('refuses a template that lacks a placeholder', () => {
    expect(() => renderNotes(PARAMS, template.replace('<!-- notes:params -->', ''), off)).toThrow(
      'The notes template has no <!-- notes:params --> placeholder',
    );
  });

  it('lists every modelled concept with what it stands for and what is simplified (R59)', () => {
    const html = renderNotes(PARAMS, template, off);
    for (const concept of [
      'Authorisation',
      'Pricing',
      'Settlement',
      'Reconciliation',
      'Chargebacks',
      '3-D Secure',
      'Refunds',
      'Recovery',
      'Merchant reserves',
      'Collateral',
      'Monitoring',
      'Merchants',
      'Time',
    ]) {
      expect(html).toContain(`<th scope="row">${concept}</th>`);
    }
  });

  it('links back to the game where the game is served', () => {
    expect(renderNotes(PARAMS, template, off)).toContain('<a href="../play/">Back to the game</a>');
    expect(renderNotes(PARAMS, template, on)).toContain('<a href="../">Back to the game</a>');
  });

  it('refuses a currency the money format cannot show, rather than printing it', () => {
    const odd = { ...PARAMS, money: { ...PARAMS.money, currency: '<b>GBP</b>' } } as unknown as Params;
    expect(() => renderNotes(odd, template, off)).toThrow('Unsupported currency <b>GBP</b>');
  });
});

describe('the game links to the notes page (R59)', () => {
  it('resolves to /notes/ from the preview and from the launched root', () => {
    expect(new URL(notesHref(false), 'https://x.test/float/play/').pathname).toBe('/float/notes/');
    expect(new URL(notesHref(true), 'https://x.test/float/').pathname).toBe('/float/notes/');
  });
});

describe('the build writes the notes page', () => {
  let docs: string;
  beforeEach(() => {
    docs = join(mkdtempSync(join(tmpdir(), 'float-notes-')), 'docs');
    cpSync(resolve(import.meta.dirname, '../../docs'), docs, { recursive: true });
  });
  afterEach(() => rmSync(resolve(docs, '..'), { recursive: true, force: true }));

  it('writes /notes/ with its stylesheet, from the same parameters the game uses (P12)', () => {
    const page = writeNotes(docs, PARAMS, off);
    expect(page).toBe(join(docs, 'notes', 'index.html'));
    expect(readFileSync(page, 'utf8')).toBe(renderNotes(PARAMS, template, off));
    expect(readFileSync(join(docs, 'notes', 'notes.css'), 'utf8')).toContain('.params');
    expect(readFileSync(join(docs, 'notes', 'icon.svg'), 'utf8')).toBe(readFileSync(resolve(import.meta.dirname, '../../src/icon.svg'), 'utf8'));
  });

  it('replaces a stale notes folder', () => {
    writeNotes(docs, PARAMS, off);
    writeFileSync(join(docs, 'notes', 'stale.html'), 'old');
    writeNotes(docs, PARAMS, off);
    expect(existsSync(join(docs, 'notes', 'stale.html'))).toBe(false);
  });

  for (const flags of [off, on]) {
    it(`is built and audited by buildSite with launch ${flags.launch ? 'on' : 'off'}`, async () => {
      const result = await buildSite({ docsDir: docs, flags, logLevel: 'silent' });
      const page = join(docs, 'notes', 'index.html');
      expect(result.pages).toContain(page);
      expect(readFileSync(page, 'utf8')).toBe(renderNotes(PARAMS, template, flags));
    });
  }
});
