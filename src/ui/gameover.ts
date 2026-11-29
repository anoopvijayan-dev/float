// The end of a run (R40): why it ended, the chain of events that led there, and the way on: a new
// game, or a rewind to the start of the previous business day. Shown over the desk once the core
// has ended the run; every figure comes from the run's end record and the ledger.

import type { BankReview, ChainLink, RunEnd, UncoveredDebit } from '../sim/bank.ts';
import type { GameState } from '../sim/state.ts';
import { formatGameTime, formatMoney } from './format.ts';
import { reviewText } from './hud.ts';

export interface GameOverModel {
  readonly heading: string;
  readonly cause: string;
  readonly chain: readonly string[];
}

function debitName(debit: UncoveredDebit): string {
  if (debit.what === 'collateral') return 'a collateral top-up to the sponsor bank';
  if (debit.what === 'fine') return 'the sponsor bank’s fine';
  if (debit.what === 'payroll') return 'the staff’s salaries on payday';
  return `“${debit.memo}”`;
}

function reviewOf(state: GameState, period: number): BankReview {
  const review = state.bank.reviews.find((r) => r.period === period);
  if (review === undefined) throw new RangeError(`no review of period ${period}`);
  return review;
}

export function causeText(state: GameState, end: RunEnd): string {
  if (end.cause === 'terminated') {
    const review = reviewOf(state, end.period as number);
    if (review.deferredFrom !== null) return `The sponsor bank terminated your account: its termination after period ${review.deferredFrom} was deferred until after your first hire, and period ${review.period} did not pass.`;
    return `The sponsor bank terminated your account after ${review.excessiveInARow} excessive monitoring periods in a row.`;
  }
  const debit = end.debit as UncoveredDebit;
  return `Cash could not cover ${debitName(debit)}: ${formatMoney(debit.amount)} needed, ${formatMoney(debit.cashBefore)} in cash.`;
}

export function chainText(state: GameState, link: ChainLink): string {
  const when = formatGameTime(link.day, link.minute);
  if (link.kind === 'review') return `${when} — ${reviewText(reviewOf(state, link.period))}`;
  if (link.kind === 'uncovered') return `${when} — Not covered: ${debitName(link.debit)}, ${formatMoney(link.debit.amount)} against ${formatMoney(link.debit.cashBefore)} in cash.`;
  return `${when} — ${link.memo}: ${formatMoney(link.cashChange)}, leaving ${formatMoney(link.cashAfter)} in cash.`;
}

/** What the screen shows, or null while the run goes on. */
export function gameOverModel(state: GameState): GameOverModel | null {
  const end = state.bank.runEnd;
  if (end === null) return null;
  return {
    heading: `The run has ended: ${formatGameTime(end.day, end.minute)}`,
    cause: causeText(state, end),
    chain: end.chain.map((link) => chainText(state, link)),
  };
}

export interface GameOverActions {
  readonly onNewGame: () => void;
  readonly onRewind: () => void;
}

export interface GameOver {
  readonly element: HTMLElement;
  /** Shows the end of the run, with a rewind to `rewindDay` when that day's start is kept. */
  update(state: GameState, rewindDay: number | null): void;
}

export function createGameOver(doc: Document, actions: GameOverActions): GameOver {
  const element = doc.createElement('section');
  element.className = 'gameover';
  element.setAttribute('role', 'alertdialog');
  element.setAttribute('aria-labelledby', 'gameover-heading');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.id = 'gameover-heading';
  heading.tabIndex = -1;
  const cause = doc.createElement('p');
  const chainHeading = doc.createElement('h3');
  chainHeading.textContent = 'How it came to this';
  const chain = doc.createElement('ol');
  chain.className = 'chain';
  const rewind = doc.createElement('button');
  rewind.type = 'button';
  rewind.addEventListener('click', () => actions.onRewind());
  const fresh = doc.createElement('button');
  fresh.type = 'button';
  fresh.textContent = 'New game';
  fresh.addEventListener('click', () => actions.onNewGame());
  const buttons = doc.createElement('p');
  buttons.className = 'actions';
  buttons.append(rewind, fresh);
  element.append(heading, cause, chainHeading, chain, buttons);
  let shown: RunEnd | null = null;
  let shownRewind: number | null = null;
  return {
    element,
    update(state, rewindDay) {
      const end = state.bank.runEnd;
      if (end === shown && rewindDay === shownRewind) return;
      shown = end;
      shownRewind = rewindDay;
      const model = gameOverModel(state);
      if (model === null) {
        element.hidden = true;
        return;
      }
      // Text only, never markup: memos carry merchant names.
      heading.textContent = model.heading;
      cause.textContent = model.cause;
      chain.replaceChildren(
        ...model.chain.map((text) => {
          const item = doc.createElement('li');
          item.textContent = text;
          return item;
        }),
      );
      rewind.hidden = rewindDay === null;
      rewind.textContent = rewindDay === null ? '' : `Rewind to the start of day ${rewindDay}`;
      element.hidden = false;
      heading.focus();
    },
  };
}
