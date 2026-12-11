// The settlement panel (R33, R35, R36). It shows what today's batch would settle for each merchant
// (captures, the merchant service charge, interchange and scheme fees, your margin, the reserve
// hold and the net payout), runs the batch, lists the payouts due at the next open, the batches
// already run with their reserve holds, and every cutoff missed with whom it delayed and by how much.
// It also shows the reconciliation of each batch with the card network's report (R34): every break
// still open, with the payout it holds and a button to resolve it, and the breaks closed lately.

import type { Params } from '../../params/params.ts';
import type { Command, CommandPayloads } from '../../sim/core.ts';
import { findMerchant } from '../../sim/payments.ts';
import { BREAK_WORDS, breakAmount, openBreaks, reconOf, type ReconBreak } from '../../sim/recon.ts';
import { isHeld, settlementError, settlementPreview } from '../../sim/settlement.ts';
import type { GameState } from '../../sim/state.ts';
import { formatClockTime, formatGameTime, formatMoney } from '../format.ts';
import { holderText } from './disputes.ts';

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

/** How many past batches and missed cutoffs the panel lists, newest first. */
export const HISTORY_SHOWN = 5;

export interface SettlementRow {
  readonly merchant: string;
  readonly fields: readonly { readonly label: string; readonly value: string }[];
}

/** A reconciliation break still open, as the panel lists it. */
export interface BreakRow {
  readonly id: string;
  readonly text: string;
  /** What the break holds: the merchant's payout from its batch. */
  readonly holds: string;
}

/** What the network's report says against the ledger, in one sentence. */
export function breakText(state: GameState, b: ReconBreak): string {
  const name = state.merchants.find((m) => m.id === b.merchantId)?.name ?? b.merchantId;
  const kind = BREAK_WORDS[b.kind];
  const report =
    b.kind === 'duplicate'
      ? `the network’s report shows it twice, ${formatMoney(b.reportAmount)} in all`
      : b.kind === 'missing'
        ? 'the network’s report does not show it'
        : `the network’s report shows ${formatMoney(b.reportAmount)}`;
  return `${kind[0].toUpperCase()}${kind.slice(1)} in ${b.batchId}: ${b.paymentId} for ${name} is ${formatMoney(b.ledgerAmount)} in your ledger, but ${report}. Difference ${formatMoney(breakAmount(b))}.`;
}

export interface SettlementModel {
  readonly status: string;
  /** Reconciliation breaks still open, oldest first (R34). */
  readonly breaks: readonly BreakRow[];
  /** Breaks closed, newest first, up to HISTORY_SHOWN. */
  readonly closedBreaks: readonly string[];
  /** Whether this game compares the network's report with the ledger at all. */
  readonly reconOn: boolean;
  readonly canRun: boolean;
  readonly waiting: readonly SettlementRow[];
  readonly totals: string;
  readonly due: readonly string[];
  readonly batches: readonly string[];
  readonly missed: readonly string[];
}

export function settlementModel(state: GameState, params: Params): SettlementModel {
  const day = state.clock.day;
  const cutoff = formatClockTime(params.clock.cutoffMinute);
  const ranToday = state.settlement.lastRunDay === day;
  const today = state.settlement.batches.at(-1);
  const open = openBreaks(state);
  const breakNote =
    open.length === 0 ? '' : ` ${count(open.length, 'reconciliation break')} open: the payouts they hold are not paid until each is resolved.`;
  const ranStatus =
    ranToday && today !== undefined
      ? `Ran today at ${formatClockTime(today.minute)} (${today.id}). Payouts are paid at ${formatClockTime(params.clock.openMinute)} on Day ${today.payoutDay}. ` +
        'Payments captured from now go in the next business day’s batch.'
      : `Not run today. Run it before the ${cutoff} cutoff, or today’s payouts are paid a business day late and the merchants waiting lose satisfaction.`;
  const status = ranStatus + breakNote;
  const preview = settlementPreview(state, params);
  const waiting = preview.map((line) => ({
    merchant: findMerchant(state, line.merchantId).name,
    fields: [
      { label: 'Captures', value: `${count(line.captures, 'payment')}, ${formatMoney(line.gross)}` },
      { label: 'Merchant service charge', value: formatMoney(line.msc) },
      { label: 'Interchange and scheme fees', value: formatMoney(line.interchange) },
      { label: 'Your margin', value: formatMoney(line.margin) },
      // Shown only when there are any, so a plain batch reads as before (R26, R31).
      ...(line.refunds > 0 ? [{ label: 'Refunds back to cardholders (no fee)', value: formatMoney(line.refunds) }] : []),
      ...(line.recoveries > 0 ? [{ label: 'Chargeback recoveries', value: formatMoney(line.recoveries) }] : []),
      ...(line.carried < 0 ? [{ label: 'Owed from an earlier batch', value: formatMoney(-line.carried) }] : []),
      { label: 'Reserve hold', value: formatMoney(line.reserveHold) },
      { label: 'Net payout', value: formatMoney(line.payout) },
    ],
  }));
  const sum = (pick: (l: (typeof preview)[number]) => number) => preview.reduce((total, l) => total + pick(l), 0);
  const totals =
    preview.length === 0
      ? 'Nothing captured is waiting to settle.'
      : `In all: ${formatMoney(sum((l) => l.gross))} captured, ${formatMoney(sum((l) => l.margin))} margin, ` +
        `${formatMoney(sum((l) => l.reserveHold))} to reserves, ${formatMoney(sum((l) => l.payout))} to pay out.`;
  const due = state.settlement.batches.flatMap((b) =>
    b.merchants
      .filter((l) => (b.paidDay === null || isHeld(l)) && l.payout - l.recovered > 0)
      .map((l) => {
        const owed = `${formatMoney(l.payout - l.recovered)} to ${findMerchant(state, l.merchantId).name} (${b.id})`;
        if (isHeld(l)) return `Held since ${formatGameTime(l.held?.day ?? b.payoutDay, params.clock.openMinute)}: ${owed}, paid at the next open after its reconciliation break is resolved`;
        const breaks = open.filter((x) => x.batchId === b.id && x.merchantId === l.merchantId);
        return `${formatGameTime(b.payoutDay, params.clock.openMinute)}: ${owed}${breaks.length > 0 ? `, held unless ${breaks.map((x) => x.id).join(' and ')} is resolved first` : ''}`;
      }),
  );
  const breaks = open.map((b) => {
    const batch = state.settlement.batches.find((x) => x.id === b.batchId);
    const line = batch?.merchants.find((l) => l.merchantId === b.merchantId);
    const name = findMerchant(state, b.merchantId).name;
    const owed = line === undefined ? 0 : Math.max(0, line.payout - line.recovered);
    const holds = line !== undefined && isHeld(line) ? `Holding ${name}’s payout of ${formatMoney(owed)} from ${b.batchId}.` : `Holds ${name}’s payout of ${formatMoney(owed)} from ${b.batchId} at its payout day.`;
    return { id: b.id, text: breakText(state, b), holds };
  });
  const closedBreaks = reconOf(state)
    .breaks.filter((b) => b.closed !== null)
    .slice(-HISTORY_SHOWN)
    .reverse()
    .map((b) => {
      const c = b.closed as NonNullable<ReconBreak['closed']>;
      const by = c.by === 'flagOff' ? 'closed when reconciliation breaks were switched off' : `by ${holderText(c.by, state)}`;
      return b.status === 'paidOver'
        ? `${b.id}, ${BREAK_WORDS[b.kind]} on ${b.paymentId}: settlement run over it unresolved ${by} on ${formatGameTime(c.day, c.minute)}; ${formatMoney(breakAmount(b))} written off.`
        : `${b.id}, ${BREAK_WORDS[b.kind]} on ${b.paymentId}: resolved ${by} on ${formatGameTime(c.day, c.minute)}, at no cost.`;
    });
  const batches = state.settlement.batches
    .slice(-HISTORY_SHOWN)
    .reverse()
    .map((b) => {
      const captures = b.merchants.reduce((n, l) => n + l.captures, 0);
      const margin = b.merchants.reduce((n, l) => n + l.margin, 0);
      const reserve = b.merchants.reduce((n, l) => n + l.reserveHold, 0);
      if (b.paidDay === null) {
        const payout = b.merchants.reduce((n, l) => n + l.payout, 0);
        return `${b.id}, ${formatGameTime(b.day, b.minute)}: ${count(captures, 'capture')}, margin ${formatMoney(margin)}, reserve holds ${formatMoney(reserve)}, payouts ${formatMoney(payout)} to pay on Day ${b.payoutDay}.`;
      }
      // A line that was due money but has no payout posting was withheld: its merchant had failed.
      const withheld = b.merchants.reduce((n, l) => n + (l.payoutPostingId === null ? Math.max(0, l.payout - l.recovered) : 0), 0);
      const paid = b.merchants.reduce((n, l) => n + (l.payoutPostingId === null ? 0 : l.payout), 0);
      const kept = withheld > 0 ? `, ${formatMoney(withheld)} withheld` : '';
      return `${b.id}, ${formatGameTime(b.day, b.minute)}: ${count(captures, 'capture')}, margin ${formatMoney(margin)}, reserve holds ${formatMoney(reserve)}, payouts ${formatMoney(paid)} paid on Day ${b.paidDay}${kept}.`;
    });
  const missed = state.settlement.missed
    .slice(-HISTORY_SHOWN)
    .reverse()
    .map((m) => {
      const who = m.merchants.map((d) => `${findMerchant(state, d.merchantId).name} ${formatMoney(d.payout)}`).join(', ');
      return `Day ${m.day} cutoff missed: ${formatMoney(m.total)} of payouts a business day late (${who}). Each lost ${count(params.merchants.latePayoutPenalty, 'satisfaction point')}.`;
    });
  return { status, breaks, closedBreaks, reconOn: reconOf(state).enabled || reconOf(state).breaks.length > 0, canRun: settlementError(state) === null, waiting, totals, due, batches, missed };
}

/** Whether the panel may differ from the one drawn from `drawn`. */
export function settlementInputsChanged(drawn: Pick<GameState, 'payments' | 'merchants' | 'settlement' | 'ledger' | 'clock' | 'recon'> | null, state: GameState): boolean {
  return (
    drawn === null ||
    drawn.recon !== state.recon ||
    drawn.payments !== state.payments ||
    drawn.merchants !== state.merchants ||
    drawn.settlement !== state.settlement ||
    drawn.ledger !== state.ledger ||
    drawn.clock.day !== state.clock.day
  );
}

export interface SettlementPanelOptions {
  readonly command: <T extends 'runSettlement' | 'resolveBreak'>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
}

export interface SettlementPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
}

function list(doc: Document, items: readonly string[], empty: string): HTMLElement {
  if (items.length === 0) {
    const p = doc.createElement('p');
    p.textContent = empty;
    return p;
  }
  const ul = doc.createElement('ul');
  for (const text of items) {
    const li = doc.createElement('li');
    li.textContent = text;
    ul.append(li);
  }
  return ul;
}

function section(doc: Document, title: string): { element: HTMLElement; body: HTMLElement } {
  const element = doc.createElement('section');
  element.setAttribute('aria-label', title);
  const h = doc.createElement('h3');
  h.textContent = title;
  const body = doc.createElement('div');
  element.append(h, body);
  return { element, body };
}

export function createSettlementPanel(doc: Document, params: Params, options: SettlementPanelOptions): SettlementPanel {
  const element = doc.createElement('section');
  element.className = 'panel settlement';
  element.id = 'panel-settlement';
  element.setAttribute('aria-label', 'Settlement');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Settlement';
  const status = doc.createElement('p');
  status.className = 'status';
  const runButton = doc.createElement('button');
  runButton.type = 'button';
  runButton.className = 'primary';
  runButton.textContent = 'Run settlement';
  const waiting = section(doc, 'Waiting to settle');
  const totals = doc.createElement('p');
  const due = section(doc, 'Payouts due');
  const batches = section(doc, 'Batches run');
  const missed = section(doc, 'Missed cutoffs');
  const recon = section(doc, 'Reconciliation breaks');
  const reconIntro = doc.createElement('p');
  reconIntro.textContent =
    'Each batch is compared with the card network’s settlement report. A break (a duplicate capture, a missing capture or an amount mismatch) holds that merchant’s payout until you resolve it with the network.';
  const breakList = doc.createElement('div');
  const closedList = doc.createElement('div');
  recon.body.append(reconIntro, breakList, closedList);
  element.append(heading, status, runButton, recon.element, waiting.element, totals, due.element, batches.element, missed.element);

  // One command per break, made when first pressed, so a double press applies once (R21).
  const resolves = new Map<string, Command>();
  const resolve = (breakId: string) => {
    let command = resolves.get(breakId);
    if (command === undefined) {
      command = options.command('resolveBreak', { breakId });
      resolves.set(breakId, command);
    }
    options.dispatch(command);
  };

  // One command per business day, made when first pressed, so a double press applies once (R21).
  const commands = new Map<number, Command>();
  let day = 0;
  runButton.addEventListener('click', () => {
    let command = commands.get(day);
    if (command === undefined) {
      command = options.command('runSettlement', {});
      commands.set(day, command);
    }
    options.dispatch(command);
  });

  let open = false;
  let drawnFrom: GameState | null = null;
  return {
    element,
    get open() {
      return open;
    },
    setOpen(value) {
      open = value;
      element.hidden = !value;
    },
    update(state) {
      if (!settlementInputsChanged(drawnFrom, state)) return;
      drawnFrom = state;
      day = state.clock.day;
      const model = settlementModel(state, params);
      status.textContent = model.status;
      runButton.disabled = !model.canRun;
      const rows = doc.createElement('div');
      if (model.waiting.length === 0) rows.append(list(doc, [], 'Nothing waiting.'));
      for (const row of model.waiting) {
        const article = doc.createElement('article');
        article.className = 'settle-line';
        article.setAttribute('aria-label', `Settlement for ${row.merchant}`);
        const h = doc.createElement('h4');
        h.textContent = row.merchant;
        const dl = doc.createElement('dl');
        for (const field of row.fields) {
          const dt = doc.createElement('dt');
          dt.textContent = field.label;
          const dd = doc.createElement('dd');
          dd.textContent = field.value;
          dl.append(dt, dd);
        }
        article.append(h, dl);
        rows.append(article);
      }
      waiting.body.replaceChildren(rows);
      totals.textContent = model.totals;
      due.body.replaceChildren(list(doc, model.due, 'No payouts due.'));
      batches.body.replaceChildren(list(doc, model.batches, 'No batch run yet.'));
      missed.body.replaceChildren(list(doc, model.missed, 'No cutoff missed.'));
      recon.element.hidden = !model.reconOn;
      if (model.breaks.length === 0) breakList.replaceChildren(list(doc, [], 'No break open.'));
      else {
        const ul = doc.createElement('ul');
        for (const row of model.breaks) {
          const li = doc.createElement('li');
          li.setAttribute('aria-label', `Break ${row.id}`);
          const text = doc.createElement('p');
          text.textContent = row.text;
          const holds = doc.createElement('p');
          holds.textContent = row.holds;
          const button = doc.createElement('button');
          button.type = 'button';
          button.textContent = `Resolve ${row.id}`;
          button.addEventListener('click', () => resolve(row.id));
          li.append(text, holds, button);
          ul.append(li);
        }
        breakList.replaceChildren(ul);
      }
      closedList.replaceChildren(list(doc, model.closedBreaks, ''));
      if (model.closedBreaks.length === 0) closedList.replaceChildren();
    },
  };
}
