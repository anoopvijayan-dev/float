// What P9 says a migrated save must keep: every ledger balance, the day and time, the merchants, the
// staff and their rules, and the company name. Written into expected.json when a fixture is made,
// and compared with each fixture as loaded by the running build.
import { balances } from '../../../src/sim/ledger.ts';
import type { GameState } from '../../../src/sim/state.ts';

export interface FixtureSummary {
  readonly day: number;
  readonly clock: unknown;
  /** Every account with a line, with its balance in pence. */
  readonly balances: Readonly<Record<string, number>>;
  readonly merchants: unknown;
  readonly staff: unknown;
  readonly rules: unknown;
  readonly companyName: string;
}

export function summarise(state: GameState): FixtureSummary {
  const sorted = [...balances(state.ledger)].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  // Through JSON, as the summary is stored, so a fresh summary compares like for like with a stored one.
  return JSON.parse(
    JSON.stringify({
      day: state.clock.day,
      clock: state.clock,
      balances: Object.fromEntries(sorted),
      merchants: state.merchants,
      staff: state.staff.members,
      rules: state.work.rules,
      companyName: state.companyName,
    }),
  ) as FixtureSummary;
}
