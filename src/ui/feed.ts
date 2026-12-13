// The event feed (R57): one entry for each movement of money the player did not just choose (a
// chargeback, its recovery or its win, a reserve hold or release, a merchant's refund, a collateral
// top-up, a fine, a founder loan, payday, payouts delayed by a missed cutoff or held by a
// reconciliation break, a break written off, and everything
// staff did: the payments they approved, the batches they ran and every staff mistake that cost
// money). Each says what caused it, the original decision and who made it, the amounts and the
// accounts it touched, and can follow its payment in the ledger view. Entries are read from the
// game's records (src/sim/explain.ts), so a reloaded game shows the same feed; they are written as
// text only.

import type { Params } from '../params/params.ts';
import { REASON_LABELS } from '../sim/disputes.ts';
import { moneyCauses, type MoneyCause, type MoneyCauseKind } from '../sim/explain.ts';
import { findMerchant } from '../sim/payments.ts';
import type { GameState } from '../sim/state.ts';
import { formatGameTime, formatMoney } from './format.ts';
import { collateralText, reviewText } from './hud.ts';
import { holderText, recoveryText } from './panels/disputes.ts';
import { accountLabel, lineText, type LineView } from './panels/ledger.ts';
import { breakText } from './panels/settlement.ts';
import { costText, endSentence, incidentRuleText } from './incident.ts';
import { MISTAKE_NAMES } from '../sim/staff/mistakes.ts';
import type { AccountId, Posting } from '../sim/ledger.ts';

/** How many entries the feed lists, newest first. */
export const FEED_SHOWN = 40;

export interface FeedEntry {
  readonly key: string;
  /** What moved the money. */
  readonly kind: MoneyCauseKind;
  readonly when: string;
  readonly title: string;
  readonly text: string;
  /** The accounts the posting touched, with each line; empty when nothing was posted. */
  readonly accounts: readonly LineView[];
  /** The payment to follow in the ledger, when the entry traces back to one. */
  readonly paymentId: string | null;
}

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

/** Who ran the settlement batch, as the feed names them; a batch only the records lost is the player's. */
function ranBy(state: GameState, batchId: string): string {
  return holderText(state.settlement.batches.find((b) => b.id === batchId)?.by ?? 'player', state);
}

function approvedText(state: GameState, paymentId: string): string {
  // A compacted save folds an old payment once nothing more can happen to it (R73); its chargeback
  // still records who approved it and when, so the feed names them as it did before the save (R57).
  const payment = state.payments.items.find((p) => p.id === paymentId);
  const d = payment?.decision ?? state.disputes.items.find((c) => c.paymentId === paymentId)?.approvedBy;
  if (d == null) return `${paymentId} was approved`;
  return `${paymentId} was approved by ${holderText(d.by, state)} on ${formatGameTime(d.day, d.minute)}`;
}

function words(state: GameState, cause: MoneyCause, params: Params): { title: string; text: string } {
  const merchant = (id: string) => findMerchant(state, id).name;
  switch (cause.kind) {
    case 'chargebackArrived': {
      const c = cause.chargeback;
      return {
        title: `Chargeback ${c.id}: ${formatMoney(c.amount + c.fee)} from your cash`,
        text:
          `The cardholder’s bank charged back ${c.paymentId} at ${merchant(c.merchantId)}: ${REASON_LABELS[c.reason]}. ${approvedText(state, c.paymentId)}. ` +
          `${formatMoney(c.amount)} and the ${formatMoney(c.fee)} chargeback fee left your cash at once. Respond by ${formatGameTime(c.deadlineDay, params.clock.cutoffMinute)}.`,
      };
    }
    case 'chargebackWon': {
      const c = cause.chargeback;
      const by = c.response === null ? 'you' : holderText(c.response.by, state);
      return {
        title: `Chargeback ${c.id} won: ${formatMoney(c.amount)} back`,
        text: `The fight ${by} started on ${c.paymentId} won: ${formatMoney(c.amount)} came back to your cash. The ${formatMoney(c.fee)} fee did not. ${approvedText(state, c.paymentId)}.`,
      };
    }
    case 'prearbOpened': {
      const c = cause.chargeback;
      const pa = cause.prearb;
      return {
        title: `Pre-arbitration ${pa.id} on ${c.id}: ${formatMoney(pa.amount)} at stake again`,
        text:
          `The cardholder’s bank contested the chargeback won on ${c.paymentId} at ${merchant(c.merchantId)}. Nothing has moved yet. ` +
          `Accept it and ${formatMoney(pa.amount)} leaves your cash again, with no fee; fight it once more and a loss costs ${formatMoney(pa.amount)} and a ${formatMoney(pa.fee)} pre-arbitration fee. ` +
          `Respond by ${formatGameTime(pa.deadlineDay, params.clock.cutoffMinute)}, or it is lost by default.`,
      };
    }
    case 'prearbCharged': {
      const c = cause.chargeback;
      const pa = cause.prearb;
      const o = cause.outcome;
      const why =
        o.result === 'accepted'
          ? `It was accepted by ${holderText(o.heldBy, state)}, so the amount went back with no fee`
          : o.result === 'lost'
            ? `The final fight ${holderText(o.heldBy, state)} made was lost, so the amount and the ${formatMoney(pa.fee)} pre-arbitration fee went`
            : `It was ${o.text}, held by ${holderText(o.heldBy, state)}, so the amount and the ${formatMoney(pa.fee)} pre-arbitration fee went`;
      return {
        title: `Pre-arbitration ${pa.id} lost: ${formatMoney(o.charged)} from your cash`,
        text: `${why}. This outcome is final. ${approvedText(state, c.paymentId)}. What ${merchant(c.merchantId)}’s funds can cover is recovered next.`,
      };
    }
    case 'chargebackRecovered': {
      const c = cause.chargeback;
      const o = c.outcome;
      const pa = c.prearb?.outcome?.postingId != null ? c.prearb : undefined;
      const why =
        pa !== undefined
          ? `Its pre-arbitration case ${pa.id} was lost after the chargeback was won`
          : o === null
          ? 'It was lost'
          : o.result === 'accepted'
            ? `It was accepted by ${holderText(o.heldBy, state)}`
            : o.result === 'lost'
              ? `The fight ${holderText(o.heldBy, state)} started was lost`
              : `It was ${o.text}, held by ${holderText(o.heldBy, state)}`;
      return {
        title: `Chargeback ${c.id} recovered: ${formatMoney(cause.recovery.fromCash)} from your cash`,
        text: `${why}. ${recoveryText(c, merchant(c.merchantId))} ${approvedText(state, c.paymentId)}.`,
      };
    }
    case 'reserveHeld': {
      const h = cause.hold;
      const until = h.releaseDay === null ? 'until the merchant leaves and its window closes' : `until ${formatGameTime(h.releaseDay, params.clock.openMinute)}`;
      return {
        title: `Reserve hold: ${formatMoney(h.amount)} from ${merchant(h.merchantId)}`,
        text: `Settlement ${h.batchId}, which ${ranBy(state, h.batchId)} ran, held ${formatMoney(h.amount)} of ${merchant(h.merchantId)}’s payout in its ${h.kind} reserve, ${until}. The reserve is the merchant’s money, held by you to cover its chargebacks.`,
      };
    }
    case 'reserveReleased': {
      const h = cause.hold;
      const amount = cause.posting === null ? 0 : (cause.posting.lines.find((l) => l.account === 'cash')?.amount ?? 0);
      return {
        title: `Reserve released: ${formatMoney(-amount)} to ${merchant(h.merchantId)}`,
        text: `Hold ${h.id}, taken from ${merchant(h.merchantId)}’s payout in ${h.batchId} on Day ${h.takenDay} (a settlement ${ranBy(state, h.batchId)} ran), reached the end of its hold, so what was left of it was paid back from its reserve out of your cash.`,
      };
    }
    case 'refundMade': {
      const r = cause.refund;
      return {
        title: `Refund: ${formatMoney(r.amount)} by ${merchant(r.merchantId)}`,
        text: `${merchant(r.merchantId)} refunded ${r.paymentId}. ${approvedText(state, r.paymentId)}. It goes back to the cardholder through the next settlement, out of the merchant’s funds, with no chargeback fee and no effect on the chargeback ratio.`,
      };
    }
    case 'collateralToppedUp':
      return { title: `Collateral top-up: ${formatMoney(cause.assessment.topUp)} from your cash`, text: `At settlement ${cause.assessment.batchId}, which ${ranBy(state, cause.assessment.batchId)} ran: ${collateralText(cause.assessment)}` };
    case 'fined':
      return { title: `Sponsor bank fine: ${formatMoney(cause.review.fine)}`, text: `Review of monitoring period ${cause.review.period}: ${reviewText(cause.review)}` };
    case 'payoutsDelayed': {
      const m = cause.missed;
      const who = m.merchants.map((d) => `${merchant(d.merchantId)} ${formatMoney(d.payout)}`).join(', ');
      return {
        title: `Payouts delayed: ${formatMoney(m.total)}`,
        text: `Settlement was not run before the Day ${m.day} cutoff, so ${formatMoney(m.total)} of payouts are paid a business day late (${who}). Each merchant lost ${count(params.merchants.latePayoutPenalty, 'satisfaction point')}. No money has moved yet.`,
      };
    }
    case 'payoutHeld': {
      const { batch, line } = cause;
      const amount = formatMoney(line.payout - line.recovered);
      return {
        title: `Payout held: ${formatMoney(line.payout - line.recovered)} to ${merchant(line.merchantId)}`,
        text:
          `${merchant(line.merchantId)}’s payout of ${amount} for ${batch.id} was held at ${formatGameTime(cause.day, params.clock.openMinute)}: a reconciliation break on the batch was still open. ` +
          `It stays in the merchant’s unsettled funds and is paid at the first open after the break is resolved; the merchant loses ${count(params.recon.heldPayoutPenalty, 'satisfaction point')} at each open it stays held. ` +
          'Resolve breaks under Settlement.',
      };
    }
    case 'breakWrittenOff': {
      const b = cause.reconBreak;
      const by = b.closed === null || b.closed.by === 'flagOff' ? 'nobody' : holderText(b.closed.by, state, params);
      return {
        title: `Reconciliation break written off: ${formatMoney(Math.abs(b.reportAmount - b.ledgerAmount))}`,
        text: `${breakText(state, b)} ${by} ran settlement over it unresolved, so the payout went on the ledger’s figure and the difference was written off from your cash to reconciliation losses. ${approvedText(state, b.paymentId)}.`,
      };
    }
    case 'founderLoan': {
      const l = cause.loan;
      return {
        title: `Founder loan: ${formatMoney(l.amount)} into your cash`,
        text:
          `Cash could not cover ${l.covers}, so you lent the company ${formatMoney(l.amount)} from your own pocket. It stays on the books as a founder loan. ` +
          'Until your first hire the company cannot go under; after it, a debit cash cannot cover ends the run.',
      };
    }
    case 'payroll': {
      const d = cause.payday;
      const who = d.lines.map((line) => `${state.staff.members.find((m) => m.id === line.staffId)?.name ?? line.staffId} ${formatMoney(line.amount)} for ${count(line.days, 'day')}`).join(', ');
      return {
        title: `Payday: ${formatMoney(d.total)} in salaries from your cash`,
        text: `Salaries for business days ${d.fromDay}–${d.toDay}, each paid for the days they were on staff in the period: ${who}.`,
      };
    }
    case 'staffMistake': {
      const i = cause.incident;
      const rule = incidentRuleText(i);
      return {
        title: `Staff mistake (${MISTAKE_NAMES[i.mistake]}): ${holderText(i.staffId, state)}, ${i.id}`,
        text: `${costText(state, cause.cost, params)} ${endSentence(`${holderText(i.staffId, state, params)} ${cause.cost.decisionId === null ? 'held it' : 'made the decision'}${rule === null ? '' : ` under ${rule}`}`)} Respond to ${i.id} under Incidents.`,
      };
    }
    case 'staffApproved': {
      const n = cause.paymentIds.length;
      return {
        title: `Approved by ${holderText(cause.staffId, state)}: ${count(n, 'payment')}, ${formatMoney(cause.total)}`,
        text: `${holderText(cause.staffId, state, params)} approved ${count(n, 'payment')} on Day ${cause.day} under their rules (${cause.paymentIds.join(', ')}), so each was captured: the card network owes the amount, held as the merchant’s unsettled funds until the next settlement.`,
      };
    }
    case 'staffSettlement': {
      const b = cause.batch;
      // Counted from the merchant lines, which a compacted save keeps after the batch's payments fold (R73).
      const payout = b.merchants.reduce((sum, l) => sum + l.payout, 0);
      const captures = b.merchants.reduce((sum, l) => sum + l.captures, 0);
      return {
        title: `Settlement ${b.id} run by ${holderText(b.by, state)}`,
        text: `${holderText(b.by, state, params)} ran the Day ${b.day} batch: ${count(captures, 'capture')} settled, ${formatMoney(payout)} to pay the merchants on ${formatGameTime(b.payoutDay, params.clock.openMinute)}.`,
      };
    }
  }
}

/** The lines of every posting behind an entry, summed by account in the order the accounts first appear. */
function accountLines(state: GameState, postings: readonly Posting[]): LineView[] {
  const sums = new Map<AccountId, number>();
  for (const p of postings) for (const l of p.lines) sums.set(l.account, (sums.get(l.account) ?? 0) + l.amount);
  return [...sums].filter(([, amount]) => amount !== 0).map(([account, amount]) => ({ account: accountLabel(state, account), amount: lineText(amount) }));
}

/** The feed, newest first, at most FEED_SHOWN entries. */
export function feedEntries(state: GameState, params: Params): FeedEntry[] {
  return moneyCauses(state, params.clock)
    .slice(0, FEED_SHOWN)
    .map((cause) => ({
      key: cause.key,
      kind: cause.kind,
      when: formatGameTime(cause.day, cause.minute),
      ...words(state, cause, params),
      accounts: accountLines(state, cause.postings),
      paymentId: cause.paymentId,
    }));
}

/** Whether the feed may differ from the one drawn from `drawn`. */
export function feedInputsChanged(drawn: GameState | null, state: GameState): boolean {
  return (
    drawn === null ||
    drawn.ledger !== state.ledger ||
    drawn.disputes !== state.disputes ||
    drawn.reserves !== state.reserves ||
    drawn.refunds !== state.refunds ||
    drawn.bank !== state.bank ||
    drawn.settlement !== state.settlement ||
    drawn.merchants !== state.merchants ||
    drawn.staff !== state.staff ||
    drawn.payroll !== state.payroll ||
    drawn.incidents !== state.incidents ||
    drawn.payments !== state.payments
  );
}

export interface FeedPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
}

export interface FeedOptions {
  /** Follows a payment in the ledger view. */
  readonly onFollow?: (paymentId: string) => void;
}

export function createFeedPanel(doc: Document, params: Params, options: FeedOptions = {}): FeedPanel {
  const element = doc.createElement('section');
  element.className = 'panel feed';
  element.id = 'panel-feed';
  element.setAttribute('aria-label', 'Event feed');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Event feed';
  const intro = doc.createElement('p');
  intro.className = 'status';
  intro.textContent = 'Money that moved for a reason you did not just choose, newest first, with why.';
  const body = doc.createElement('div');
  element.append(heading, intro, body);
  body.addEventListener('click', (event) => {
    const id = (event.target as HTMLElement | null)?.closest('button')?.dataset.payment;
    if (id !== undefined) options.onFollow?.(id);
  });

  let open = false;
  let latest: GameState | null = null;
  let drawnFrom: GameState | null = null;
  const draw = (state: GameState) => {
    drawnFrom = state;
    const entries = feedEntries(state, params);
    if (entries.length === 0) {
      const p = doc.createElement('p');
      p.textContent = 'Nothing yet. Chargebacks, recoveries, reserve holds and releases, refunds, collateral top-ups, fines, late payouts, staff work and staff mistakes appear here.';
      body.replaceChildren(p);
      return;
    }
    const list = doc.createElement('ol');
    list.className = 'feed-entries';
    for (const entry of entries) {
      const li = doc.createElement('li');
      const article = doc.createElement('article');
      article.setAttribute('aria-label', entry.title);
      const h = doc.createElement('h3');
      h.textContent = entry.title;
      const when = doc.createElement('p');
      when.textContent = entry.when;
      const text = doc.createElement('p');
      text.textContent = entry.text;
      article.append(h, when, text);
      if (entry.accounts.length > 0) {
        const ul = doc.createElement('ul');
        ul.setAttribute('aria-label', 'Accounts affected');
        for (const line of entry.accounts) {
          const item = doc.createElement('li');
          item.textContent = `${line.account}: ${line.amount}`;
          ul.append(item);
        }
        article.append(ul);
      }
      if (entry.paymentId !== null && options.onFollow !== undefined) {
        const follow = doc.createElement('button');
        follow.type = 'button';
        follow.textContent = `Follow ${entry.paymentId} in the ledger`;
        follow.dataset.payment = entry.paymentId;
        article.append(follow);
      }
      li.append(article);
      list.append(li);
    }
    body.replaceChildren(list);
  };
  return {
    element,
    get open() {
      return open;
    },
    setOpen(value) {
      open = value;
      element.hidden = !value;
      if (value && latest !== null) draw(latest);
    },
    update(state) {
      latest = state;
      if (open && feedInputsChanged(drawnFrom, state)) draw(state);
    },
  };
}
