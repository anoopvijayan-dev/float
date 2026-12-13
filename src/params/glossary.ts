// The glossary (R60): one line on each payments term the panels use, offered on tap or hover where
// the term appears. Each entry lists the forms it is found by in a panel's text, matched whole and
// regardless of case, the longest first, so "chargeback ratio" is one term and not "chargeback"
// followed by a word. The words with one meaning (design: Words with one meaning) are here, and a
// definition says what the word means in this game, in UK English. Definitions carry no figures:
// the values themselves live in the parameter file and on the model notes page (P12), so a line
// here cannot drift from the game.

export interface GlossaryEntry {
  /** A stable id, kebab-case. */
  readonly id: string;
  /** The term as the definition names it. */
  readonly term: string;
  /** The forms that mark the term in a panel's text, matched whole and regardless of case. */
  readonly forms: readonly string[];
  /** One line: a single sentence of plain English. */
  readonly definition: string;
}

/** The longest a definition may be, in characters, so it reads as one line on a phone's tip. */
export const DEFINITION_MAX_CHARS = 150;

export const GLOSSARY: readonly GlossaryEntry[] = Object.freeze([
  {
    id: 'authorisation',
    term: 'Authorisation',
    forms: ['authorisation', 'authorisations'],
    definition: 'Deciding whether a payment may go ahead; in this game, approving a payment also captures it at once.',
  },
  {
    id: 'capture',
    term: 'Capture',
    forms: ['capture', 'captures', 'captured'],
    definition: 'Confirming an approved payment so that its money is collected in the next settlement batch.',
  },
  {
    id: 'settlement',
    term: 'Settlement',
    forms: ['settlement', 'settlement batch', 'settlement batches'],
    definition: 'The daily batch that collects the day’s captures through the card network and works out what each merchant is owed.',
  },
  {
    id: 'settlement-cutoff',
    term: 'Settlement cutoff',
    forms: ['settlement cutoff', 'cutoff'],
    definition: 'The end of the business day: if settlement has not run by then, that day’s payouts slip a business day.',
  },
  {
    id: 'payout',
    term: 'Payout',
    forms: ['payout', 'payouts'],
    definition: 'What a merchant is paid the business day after settlement: captures less refunds, recoveries, fees and reserve.',
  },
  {
    id: 'chargeback',
    term: 'Chargeback',
    forms: ['chargeback', 'chargebacks'],
    definition: 'The cardholder’s bank takes a payment back through the card network, and you lose the amount and a fee unless you fight and win.',
  },
  {
    id: 'chargeback-fee',
    term: 'Chargeback fee',
    forms: ['chargeback fee', 'chargeback fees'],
    definition: 'The fee charged on every chargeback, which you pay even when you fight it and win.',
  },
  {
    id: 'chargeback-ratio',
    term: 'Chargeback ratio',
    forms: ['chargeback ratio'],
    definition: 'Chargebacks received in a monitoring period divided by payments settled in it, which the sponsor bank watches.',
  },
  {
    id: 'representment',
    term: 'Representment',
    forms: ['representment'],
    definition: 'Fighting a chargeback by sending the merchant’s evidence back to the cardholder’s bank.',
  },
  {
    id: 'pre-arbitration',
    term: 'Pre-arbitration',
    forms: ['pre-arbitration'],
    definition: 'The cardholder’s bank contests a chargeback you won, with its own deadline and a larger fee, and this time the outcome is final.',
  },
  {
    id: 'evidence-deadline',
    term: 'Evidence deadline',
    forms: ['evidence deadline', 'evidence deadlines'],
    definition: 'The last moment to answer a chargeback or pre-arbitration case; with no answer by then it is lost by default.',
  },
  {
    id: 'lost-by-default',
    term: 'Lost by default',
    forms: ['lost by default'],
    definition: 'A dispute lost because nobody answered it before its evidence deadline.',
  },
  {
    id: 'refund',
    term: 'Refund',
    forms: ['refund', 'refunds', 'refunded'],
    definition: 'Money the merchant chooses to give back through settlement; unlike a chargeback it has no fee and does not count in the ratio.',
  },
  {
    id: 'reserve',
    term: 'Reserve',
    forms: ['reserve', 'reserves', 'merchant reserve', 'merchant reserves'],
    definition: 'The merchant’s money that you hold back to cover its chargebacks if it cannot pay them itself.',
  },
  {
    id: 'rolling-reserve',
    term: 'Rolling reserve',
    forms: ['rolling reserve', 'rolling reserves'],
    definition: 'A reserve that holds a share of each payout for a hold period and then releases it.',
  },
  {
    id: 'fixed-reserve',
    term: 'Fixed reserve',
    forms: ['fixed reserve', 'fixed reserves'],
    definition: 'A reserve that holds money up to a set amount and releases it once the merchant has left and its window has closed.',
  },
  {
    id: 'hold-period',
    term: 'Hold period',
    forms: ['hold period', 'hold periods'],
    definition: 'How long a rolling reserve keeps each share of a payout before it releases it to the merchant.',
  },
  {
    id: 'collateral',
    term: 'Collateral',
    forms: ['collateral'],
    definition: 'Your own money held by the sponsor bank against your losses, sized by your recent volume and chargeback ratio.',
  },
  {
    id: 'sponsor-bank',
    term: 'Sponsor bank',
    forms: ['sponsor bank', 'sponsor banks'],
    definition: 'The fictional bank whose card network membership you use; it holds your collateral and reviews your chargeback ratio.',
  },
  {
    id: 'monitoring-period',
    term: 'Monitoring period',
    forms: ['monitoring period', 'monitoring periods'],
    definition: 'The run of business days over which the chargeback ratio is counted before the sponsor bank reviews it.',
  },
  {
    id: 'early-warning',
    term: 'Early-warning threshold',
    forms: ['early-warning threshold', 'early warning threshold', 'early-warning', 'early warning'],
    definition: 'The chargeback ratio at which the sponsor bank starts to worry and asks for more collateral.',
  },
  {
    id: 'excessive',
    term: 'Excessive threshold',
    forms: ['excessive threshold', 'excessive'],
    definition: 'The chargeback ratio at which the sponsor bank fines you, and ends the relationship if it lasts.',
  },
  {
    id: 'interchange',
    term: 'Interchange',
    forms: ['interchange'],
    definition: 'The fee paid to the cardholder’s bank on each payment, out of the merchant service charge.',
  },
  {
    id: 'scheme-fee',
    term: 'Scheme fee',
    forms: ['scheme fee', 'scheme fees'],
    definition: 'The card network’s own fee on each payment, out of the merchant service charge.',
  },
  {
    id: 'merchant-service-charge',
    term: 'Merchant service charge',
    forms: ['merchant service charge', 'merchant service charges'],
    definition: 'What a merchant pays you on each payment; your margin is what is left after interchange and scheme fees.',
  },
  {
    id: 'margin',
    term: 'Margin',
    forms: ['margin'],
    definition: 'What you earn on a payment: the merchant service charge less interchange and scheme fees.',
  },
  {
    id: 'three-d-secure',
    term: '3-D Secure',
    forms: ['3-D Secure', '3DS'],
    definition: 'A check that the cardholder approved the payment with their own bank; a fraud chargeback on an authenticated payment is won with it.',
  },
  {
    id: 'card-velocity',
    term: 'Card velocity',
    forms: ['card velocity'],
    definition: 'How many payments one card has made lately; a sudden burst can mean a stolen card.',
  },
  {
    id: 'risk-score',
    term: 'Risk score',
    forms: ['risk score'],
    definition: 'A score built from the signals that leans towards fraud as it rises; it is a hint, never the truth.',
  },
  {
    id: 'false-decline',
    term: 'False decline',
    forms: ['false decline', 'false declines'],
    definition: 'Declining a genuine payment: it earns nothing and lowers the merchant’s satisfaction.',
  },
  {
    id: 'reconciliation',
    term: 'Reconciliation',
    forms: ['reconciliation'],
    definition: 'Checking the card network’s settlement report against your ledger, payment by payment.',
  },
  {
    id: 'reconciliation-break',
    term: 'Reconciliation break',
    forms: ['reconciliation break', 'reconciliation breaks'],
    definition: 'A line where the network’s report and your ledger disagree, which holds that merchant’s payout until it is resolved.',
  },
  {
    id: 'issuer',
    term: 'Issuer',
    forms: ['issuer', 'issuers', 'issuing bank'],
    definition: 'The cardholder’s bank, which issued the card and raises chargebacks on its cardholder’s behalf.',
  },
  {
    id: 'card-network',
    term: 'Card network',
    forms: ['card network', 'card networks'],
    definition: 'The fictional scheme that carries payments, settlement and disputes between card issuers and you.',
  },
  {
    id: 'unsettled-funds',
    term: 'Unsettled funds',
    forms: ['unsettled funds', 'unsettled'],
    definition: 'A merchant’s captured money not yet paid out, which is the first place a lost chargeback is recovered from.',
  },
  {
    id: 'recovery',
    term: 'Recovery',
    forms: ['recovery', 'recoveries', 'recovered'],
    definition: 'Taking a lost chargeback’s cost from the merchant’s unsettled funds, then its reserve, and only then your cash.',
  },
  {
    id: 'founder-loan',
    term: 'Founder loan',
    forms: ['founder loan'],
    definition: 'Your own money lent to the company before your first hire, so that the run cannot end; it shows on the books.',
  },
  {
    id: 'ledger',
    term: 'Ledger',
    forms: ['ledger'],
    definition: 'The book of every movement of money as balanced double entries, from which every balance in the game is drawn.',
  },
  {
    id: 'posting',
    term: 'Posting',
    forms: ['posting', 'postings'],
    definition: 'One balanced double-entry record in the ledger of money moving between accounts.',
  },
  {
    id: 'underwriting',
    term: 'Underwriting',
    forms: ['underwriting', 'underwriter', 'underwriters'],
    definition: 'Judging a merchant’s application before you let it take payments, from what it shows you of its risk.',
  },
]);
