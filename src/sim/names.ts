// Fictional names and places for generated content (R76). Merchant names are built from made-up
// word pairs, never a real company's name; card numbers exist only as their last four digits.

import type { MerchantTypeId } from '../params/params.ts';
import { nextBelow, type Draw, type RngState } from './rng.ts';

/** Every merchant trades from here, so a card from here is a domestic card. */
export const HOME_COUNTRY = 'GB';

/** Other countries cards and IP addresses can come from, as ISO 3166 codes. */
export const FOREIGN_COUNTRIES = ['IE', 'FR', 'DE', 'NL', 'ES', 'IT', 'PL', 'RO', 'US', 'BR', 'NG', 'IN'] as const;

export const COUNTRIES: readonly string[] = [HOME_COUNTRY, ...FOREIGN_COUNTRIES];

export const NAME_PREFIXES = ['Bramble', 'Marlow', 'Quillon', 'Juniper', 'Tallowby', 'Embervale', 'Saffronet', 'Wrenfield', 'Cobbleway', 'Larchmere'] as const;

export const NAME_SUFFIXES: { readonly [T in MerchantTypeId]: readonly string[] } = {
  cafe: ['Coffee House', 'Espresso Bar', 'Tea Rooms'],
  electronics: ['Gadget Depot', 'Circuit Store', 'Tech Outlet'],
  subscriptions: ['Box Club', 'Monthly Crate', 'Parcel Club'],
};

function pick<T>(rng: RngState, items: readonly T[]): Draw<T> {
  const draw = nextBelow(rng, items.length);
  return { value: items[draw.value], rng: draw.rng };
}

/** A fictional merchant name for this type that is not in `taken`. */
export function merchantName(rng: RngState, type: MerchantTypeId, taken: ReadonlySet<string>): Draw<string> {
  const suffixes = NAME_SUFFIXES[type];
  const free: string[] = [];
  for (const prefix of NAME_PREFIXES) for (const suffix of suffixes) if (!taken.has(`${prefix} ${suffix}`)) free.push(`${prefix} ${suffix}`);
  if (free.length === 0) throw new RangeError(`no free merchant name left for type ${type}`);
  return pick(rng, free);
}

/** Any country other than `not`. */
export function otherCountry(rng: RngState, not: string): Draw<string> {
  return pick(
    rng,
    COUNTRIES.filter((c) => c !== not),
  );
}

/** A foreign country, for a card issued abroad. */
export function foreignCountry(rng: RngState): Draw<string> {
  return pick(rng, FOREIGN_COUNTRIES);
}

/** The last four digits of a card number, which is all the game ever holds or shows of it. */
export function cardLast4(rng: RngState): Draw<string> {
  const draw = nextBelow(rng, 10_000);
  return { value: String(draw.value).padStart(4, '0'), rng: draw.rng };
}

/** Given names and made-up family names for candidates and staff: no real person (R76). */
export const GIVEN_NAMES = ['Ada', 'Bilal', 'Cerys', 'Dev', 'Elif', 'Femi', 'Greta', 'Hamish', 'Ines', 'Jonah', 'Kiran', 'Lowri', 'Mateo', 'Niamh', 'Oskar', 'Priya'] as const;

export const FAMILY_NAMES = ['Ashcombe', 'Brindlow', 'Carrowmere', 'Dunholt', 'Elsworth', 'Fenwray', 'Gallowfield', 'Hartlebury', 'Ivelton', 'Kestrow', 'Lanyard', 'Morrowby'] as const;

/** A fictional person's name that is not in `taken`. */
export function personName(rng: RngState, taken: ReadonlySet<string>): Draw<string> {
  const free: string[] = [];
  for (const given of GIVEN_NAMES) for (const family of FAMILY_NAMES) if (!taken.has(`${given} ${family}`)) free.push(`${given} ${family}`);
  if (free.length === 0) throw new RangeError('no free person name left');
  return pick(rng, free);
}
