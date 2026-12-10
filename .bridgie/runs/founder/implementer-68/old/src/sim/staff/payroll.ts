// Payroll (R47, R40). Payday is the cutoff of every business day that is a multiple of the pay
// period. Each member of staff is paid their salary for the period, pro rata for the business days
// they were on the books in it (the day they were hired counts), rounded half-up to the penny once
// per line (R18). The whole payroll is one posting from cash to salaries. A payroll cash cannot cover
// is not posted and ends the run (R40); before the first hire there is no payroll, so it never does.

import type { Params } from '../../params/params.ts';
import { endRun, type BankEvent } from '../bank.ts';
import { balance, post } from '../ledger.ts';
import { mulDivHalfUp, type Pence } from '../money.ts';
import type { GameState } from '../state.ts';

export interface PayLine {
  readonly staffId: string;
  /** Business days of the period they were on the books. */
  readonly days: number;
  readonly amount: Pence;
}

export interface Payday {
  readonly day: number;
  readonly minute: number;
  /** The pay period: its first and last business days. */
  readonly fromDay: number;
  readonly toDay: number;
  readonly lines: readonly PayLine[];
  readonly total: Pence;
  /** The posting that paid it, or null when cash could not cover it. */
  readonly postingId: string | null;
}

export interface PayrollState {
  /** One per payday that paid anyone, oldest first. */
  readonly paydays: readonly Payday[];
}

export const EMPTY_PAYROLL: PayrollState = Object.freeze({ paydays: Object.freeze([]) });

export type PayrollEvent = { readonly type: 'payrollPaid'; readonly day: number; readonly total: Pence; readonly postingId: string };

/** Whether the cutoff of business day `day` is a payday. */
export function isPayday(day: number, params: Params): boolean {
  return day % params.staff.payPeriodDays === 0;
}

/** What each member of staff is owed for the pay period ending on business day `day`. */
export function payLines(state: GameState, day: number, params: Params): PayLine[] {
  const period = params.staff.payPeriodDays;
  const fromDay = day - period + 1;
  const lines: PayLine[] = [];
  for (const m of state.staff.members) {
    if (m.hiredDay > day) continue;
    const days = day - Math.max(m.hiredDay, fromDay) + 1;
    const amount = mulDivHalfUp(m.salaryPence, days, period);
    // A line that rounds to nothing is not paid: a posting has no zero lines.
    if (amount > 0) lines.push({ staffId: m.id, days, amount });
  }
  return lines;
}

/** At the cutoff of business day `day`: on a payday, pays the staff from cash, or ends the run when cash cannot. */
export function runPayroll(state: GameState, day: number, params: Params): { state: GameState; events: (PayrollEvent | BankEvent)[] } {
  if (!isPayday(day, params)) return { state, events: [] };
  const lines = payLines(state, day, params);
  if (lines.length === 0) return { state, events: [] };
  const total = lines.reduce((sum, l) => sum + l.amount, 0);
  const minute = params.clock.cutoffMinute;
  const record = (postingId: string | null): Payday => ({ day, minute, fromDay: day - params.staff.payPeriodDays + 1, toDay: day, lines, total, postingId });
  const memo = `Payroll for business days ${day - params.staff.payPeriodDays + 1}–${day}: ${lines.length} on staff`;
  const cash = balance(state.ledger, 'cash');
  if (cash < total) {
    const recorded: GameState = { ...state, payroll: { paydays: [...state.payroll.paydays, record(null)] } };
    return endRun(recorded, 'cashShortfall', { day, minute }, { what: 'payroll', memo, amount: total, cashBefore: cash, postingId: null }, null);
  }
  const made = post(state.ledger, {
    day,
    minute,
    memo,
    lines: [
      { account: 'salaries', amount: total },
      { account: 'cash', amount: -total },
    ],
  });
  return {
    state: { ...state, ledger: made.ledger, payroll: { paydays: [...state.payroll.paydays, record(made.posting.id)] } },
    events: [{ type: 'payrollPaid', day, total, postingId: made.posting.id }],
  };
}
