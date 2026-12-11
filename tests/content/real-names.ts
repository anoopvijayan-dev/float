// Real card networks, processors, acquirers, banks and payment apps, for the content audit (R76).
// The game may name none of them, nor show their branding. The list is of proper names, matched
// whole-word and case-sensitively, so plain words in prose ("square", "wise", "discover") are not
// caught; names that are also everyday capitalised words are left out for the same reason.

export const REAL_PAYMENTS_NAMES: readonly string[] = [
  // Card networks and schemes.
  'Visa',
  'VISA',
  'Mastercard',
  'MasterCard',
  'Maestro',
  'American Express',
  'Amex',
  'AMEX',
  'Diners Club',
  'JCB',
  'UnionPay',
  'RuPay',
  'Cartes Bancaires',
  'Interac',
  'Faster Payments',
  'Bacs',
  // Processors, acquirers, gateways and facilitators.
  'Stripe',
  'Adyen',
  'Worldpay',
  'Checkout.com',
  'PayPal',
  'Braintree',
  'Elavon',
  'Fiserv',
  'First Data',
  'Global Payments',
  'Paysafe',
  'Nuvei',
  'Rapyd',
  'Mollie',
  'SumUp',
  'Zettle',
  'iZettle',
  'Dojo',
  'Paymentsense',
  'Takepayments',
  'GoCardless',
  'Worldline',
  'Ingenico',
  'Verifone',
  'Shopify',
  'Klarna',
  'Clearpay',
  'Afterpay',
  'Marqeta',
  'Cybersource',
  'Authorize.Net',
  'Opayo',
  'Sage Pay',
  'Barclaycard',
  // Banks.
  'Barclays',
  'HSBC',
  'Lloyds',
  'NatWest',
  'RBS',
  'Santander',
  'Halifax',
  'Nationwide',
  'Metro Bank',
  'TSB',
  'Monzo',
  'Revolut',
  'Starling',
  'Wise',
  'JPMorgan',
  'J.P. Morgan',
  'Chase',
  'Citibank',
  'Citi',
  'Wells Fargo',
  'Goldman Sachs',
  'Deutsche Bank',
  'BNP Paribas',
  'ING',
  'Coutts',
  // Wallets.
  'Apple Pay',
  'Google Pay',
  'Samsung Pay',
  'Amazon Pay',
];

/** Every real payments name `text` contains as a whole word, in order of the list. */
export function realNamesIn(text: string): string[] {
  return REAL_PAYMENTS_NAMES.filter((name) => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`).test(text);
  });
}

/**
 * Runs of digits that could be a full card number: 12 or more digits, allowing single spaces or
 * dashes between groups (a primary account number is 12 to 19 digits long).
 */
export function cardNumberLikeRuns(text: string): string[] {
  return [...text.matchAll(/\d(?:[ -]?\d){11,}/g)].map((m) => m[0]);
}
