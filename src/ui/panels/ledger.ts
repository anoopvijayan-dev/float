// The ledger view (R58), opened from the station list in 3D and in the 2D desk. It lists the
// postings two ways: by account, every posting on the chosen account with its running balance; and
// by payment, one payment followed from authorisation through capture, settlement, reserve hold and
// payout to any refund, chargeback, fight and recovery, with the posting each step made. A posting
// names the payments it belongs to, and choosing one follows it. Everything is read from the one
// ledger and the records that made its postings (src/sim/explain.ts), and is written as text only.

import type { Params } from '../../params/params.ts';
import { EVIDENCE_LABELS, LOST_BY_DEFAULT_TEXT, REASON_LABELS, inSentence } from '../../sim/disputes.ts';
import { accountEntries, ledgerAccounts, minuteOfArrival, paymentTrails, postingPayments, type TrailStep } from '../../sim/explain.ts';
import { isAccountId, trialBalance, type AccountId, type FixedAccount, type Posting } from '../../sim/ledger.ts';
import type { Pence } from '../../sim/money.ts';
import { findMerchant, type Payment } from '../../sim/payments.ts';
import type { GameState } from '../../sim/state.ts';
import { formatGameTime, formatMoney } from '../format.ts';
import { holderText, prearbOutcomeText, prearbResultWords, recoveryText } from './disputes.ts';
import { breakText } from './settlement.ts';

/** How many postings the account view lists, newest first. */
export const ENTRIES_SHOWN = 30;

/** How many payments a posting may belong to and still offer a button to follow each. */
export const FOLLOW_SHOWN = 3;

const FIXED_LABELS: Readonly<Record<FixedAccount, string>> = Object.freeze({
  cash: 'Your cash',
  founderCapital: 'Founder capital',
  networkSettlement: 'Owed by the card network',
  collateral: 'Collateral held by the sponsor bank',
  margin: 'Your margin',
  interchangeAndSchemeFees: 'Interchange and scheme fees',
  chargebackFees: 'Chargeback fees',
  chargebackLosses: 'Chargeback losses',
  reconciliationLosses: 'Reconciliation losses',
  fines: 'Sponsor bank fines',
  salaries: 'Salaries',
  coaching: 'Staff coaching',
  founderLoan: 'Founder loan',
  returnedToCardholders: 'Returned to cardholders',
});

/** An account's name as the player reads it. */
export function accountLabel(state: GameState, account: AccountId): string {
  const match = /^merchant:(.+):(unsettled|reserve)$/.exec(account);
  if (match === null) return FIXED_LABELS[account as FixedAccount];
  const name = state.merchants.find((m) => m.id === match[1])?.name ?? match[1];
  return `${name}: ${match[2] === 'unsettled' ? 'unsettled funds' : 'reserve'}`;
}

/** A line's amount with its side: "+£12.50 debit" or "−£12.50 credit". */
export function lineText(amount: Pence): string {
  return amount > 0 ? `+${formatMoney(amount)} debit` : `${formatMoney(amount)} credit`;
}

export interface LineView {
  readonly account: string;
  readonly amount: string;
}

export interface PostingView {
  readonly id: string;
  readonly when: string;
  readonly memo: string;
  readonly lines: readonly LineView[];
}

export function postingView(state: GameState, posting: Posting): PostingView {
  return {
    id: posting.id,
    when: formatGameTime(posting.day, posting.minute),
    memo: posting.memo,
    lines: posting.lines.map((l) => ({ account: accountLabel(state, l.account), amount: lineText(l.amount) })),
  };
}

export interface Option {
  readonly value: string;
  readonly label: string;
}

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

/** Every account with its balance and how many postings it has, the fixed ones first. */
export function accountOptions(state: GameState): Option[] {
  return ledgerAccounts(state).map((a) => ({ value: a.account, label: `${accountLabel(state, a.account)}: ${formatMoney(a.balance)}, ${count(a.postings, 'posting')}` }));
}

export interface AccountRow {
  readonly posting: PostingView;
  /** This posting's line on the account. */
  readonly amount: string;
  readonly balanceAfter: string;
  /** The payments the posting belongs to, in the order they joined it. */
  readonly payments: readonly string[];
  /** The payments offered to follow from this row: all of them, unless there are more than FOLLOW_SHOWN. */
  readonly follow: readonly string[];
  /** What the row says instead when there are too many to follow from it, or null. */
  readonly covers: string | null;
}

export interface AccountView {
  readonly heading: string;
  readonly summary: string;
  /** Newest first, at most ENTRIES_SHOWN. */
  readonly rows: readonly AccountRow[];
}

export function accountView(state: GameState, account: AccountId, params: Params, index: ReadonlyMap<string, readonly string[]> = postingPayments(paymentTrails(state, params.clock))): AccountView {
  const entries = accountEntries(state.ledger, account);
  const balance = entries.at(-1)?.balanceAfter ?? 0;
  const shown = entries.slice(-ENTRIES_SHOWN).reverse();
  const summary =
    entries.length === 0
      ? `Balance ${formatMoney(0)}. No postings yet.`
      : `Balance ${formatMoney(balance)}, the sum of its ${count(entries.length, 'posting')}.` +
        (entries.length > shown.length ? ` Showing the latest ${shown.length}.` : '');
  return {
    heading: accountLabel(state, account),
    summary,
    rows: shown.map((e) => {
      const payments = index.get(e.posting.id) ?? [];
      const many = payments.length > FOLLOW_SHOWN;
      return {
        posting: postingView(state, e.posting),
        amount: lineText(e.amount),
        balanceAfter: formatMoney(e.balanceAfter),
        payments,
        follow: many ? [] : payments,
        covers: many ? `Covers ${count(payments.length, 'payment')}; follow one from the payment list.` : null,
      };
    }),
  };
}

const STATUS_TEXT: Readonly<Record<Payment['status'], string>> = Object.freeze({ pending: 'waiting', held: 'held', captured: 'approved', declined: 'declined' });

/** Every payment that has arrived, newest first. */
export function paymentOptions(state: GameState): Option[] {
  return [...state.payments.items].reverse().map((p) => ({
    value: p.id,
    label: `${p.id} · ${findMerchant(state, p.merchantId).name} · ${formatMoney(p.signals.amount)} · ${STATUS_TEXT[p.status]}`,
  }));
}

export interface StepView {
  readonly title: string;
  readonly when: string;
  readonly text: string;
  readonly posting: PostingView | null;
  /** Whether the posting is shared with other payments, and with how many; null when it is not shared. */
  readonly shared: string | null;
}

export interface PaymentView {
  readonly heading: string;
  readonly summary: string;
  readonly steps: readonly StepView[];
}

function stepText(state: GameState, step: TrailStep, payment: Payment, params: Params): { title: string; when: string; text: string } {
  const merchant = (id: string) => findMerchant(state, id).name;
  const at = formatGameTime(step.day, step.minute);
  const name = merchant(payment.merchantId);
  const amount = formatMoney(payment.signals.amount);
  switch (step.stage) {
    case 'arrived':
      return { title: 'Authorisation request', when: at, text: `${name} asked to take ${amount} on a card ending ${payment.signals.cardLast4}.` };
    case 'waiting':
      return step.status === 'held'
        ? { title: 'Held for review', when: 'Now', text: 'Held in the authorisation queue. Decide it before the cutoff, or it is declined as abandoned.' }
        : { title: 'Waiting', when: 'Now', text: 'In the authorisation queue, waiting for a decision.' };
    case 'decided': {
      const d = step.decision;
      if (d.action === 'approve') return { title: 'Approved', when: at, text: `Approved by ${holderText(d.by, state)}, and captured at once into the next settlement batch.` };
      if (d.reason === 'abandoned') return { title: 'Declined as abandoned', when: at, text: 'It was still held at the cutoff, so it was declined. It earns nothing and moved no money.' };
      if (d.reason === 'merchantStopped') return { title: 'Declined', when: at, text: `${name} stopped taking payments before it was decided. It moved no money.` };
      return { title: 'Declined', when: at, text: `Declined by ${holderText(d.by, state)}. It earns nothing and moved no money.` };
    }
    case 'captured':
      return { title: 'Captured', when: at, text: `The card network owes ${amount}, held as ${name}’s unsettled funds until settlement.` };
    case 'settled': {
      const l = step.line;
      return {
        title: `Settled in ${step.batch.id}`,
        when: at,
        text:
          `The batch settled ${name}’s ${count(l.captures, 'capture')} (${formatMoney(l.gross)}): merchant service charge ${formatMoney(l.msc)}, ` +
          `interchange and scheme fees ${formatMoney(l.interchange)}, your margin ${formatMoney(l.margin)}, reserve hold ${formatMoney(l.reserveHold)}, net payout ${formatMoney(l.payout)}.`,
      };
    }
    case 'reserveHeld': {
      const h = step.hold;
      const until = h.releaseDay === null ? 'until the merchant leaves and its window closes' : `until ${formatGameTime(h.releaseDay, params.clock.openMinute)}`;
      return { title: `Reserve hold ${h.id}`, when: at, text: `${formatMoney(h.amount)} of ${name}’s payout from ${step.batch.id} held in its reserve ${until}.` };
    }
    case 'reserveReleased':
      return { title: 'Reserve released', when: at, text: `What was left of ${step.hold.id} was paid back to ${name} from its reserve.` };
    case 'payoutPaid':
      return { title: 'Payout', when: at, text: `${formatMoney(step.line.payout - step.line.recovered)} paid to ${name} for ${step.batch.id}${step.line.recovered > 0 ? `, less ${formatMoney(step.line.recovered)} of chargeback recoveries` : ''}.` };
    case 'payoutDue':
      return { title: 'Payout due', when: formatGameTime(step.day, params.clock.openMinute), text: `${formatMoney(step.line.payout - step.line.recovered)} to ${name} for ${step.batch.id}.` };
    case 'payoutHeld':
      return { title: 'Payout held', when: formatGameTime(step.day, params.clock.openMinute), text: `A reconciliation break on ${step.batch.id} was still open, so ${name}’s payout was held in its unsettled funds.` };
    case 'breakFound':
      return { title: `Reconciliation ${step.reconBreak.id}`, when: at, text: breakText(state, step.reconBreak) };
    case 'breakClosed': {
      const b = step.reconBreak;
      const by = b.closed === null ? 'nobody' : b.closed.by === 'flagOff' ? 'the build (reconciliation breaks switched off)' : holderText(b.closed.by, state);
      return b.status === 'paidOver'
        ? { title: `${b.id} written off`, when: at, text: `Settlement was run over it unresolved by ${by}: ${formatMoney(Math.abs(b.reportAmount - b.ledgerAmount))} written off from your cash.` }
        : { title: `${b.id} resolved`, when: at, text: `Resolved with the card network by ${by}, at no cost. A payout it held is paid at the next open.` };
    }
    case 'payoutWithheld':
      return { title: 'Payout withheld', when: formatGameTime(step.day, params.clock.openMinute), text: `${name} has failed, so ${formatMoney(step.line.payout - step.line.recovered)} for ${step.batch.id} is not paid.` };
    case 'refunded':
      return { title: `Refund ${step.refund.id}`, when: at, text: `${name} refunded ${formatMoney(step.refund.amount)}. It goes back to the cardholder through the next settlement, with no chargeback fee and no effect on the chargeback ratio.` };
    case 'refundSettled':
      return { title: `Refund netted in ${step.batch.id}`, when: at, text: `The batch took the refund out of what the card network paid for ${name}.` };
    case 'chargeback': {
      const c = step.chargeback;
      return {
        title: `Chargeback ${c.id}`,
        when: at,
        text: `${REASON_LABELS[c.reason]}. ${formatMoney(c.amount)} and the ${formatMoney(c.fee)} chargeback fee left your cash at once. Evidence deadline ${formatGameTime(c.deadlineDay, params.clock.cutoffMinute)}.`,
      };
    }
    case 'fought': {
      const r = step.response;
      const evidence = r.evidence.map((k) => inSentence(EVIDENCE_LABELS[k])).join(', ');
      return { title: 'Fought', when: at, text: `Fought by ${holderText(r.by, state)} with ${evidence}. It resolves on Day ${r.resolveDay ?? step.day}.` };
    }
    case 'chargebackResolved': {
      const c = step.chargeback;
      const o = step.outcome;
      if (o.result === 'won') return { title: 'Chargeback won', when: at, text: `${formatMoney(c.amount)} came back to your cash; the ${formatMoney(c.fee)} fee did not.` };
      if (o.result === 'accepted') return { title: 'Chargeback accepted', when: at, text: `Accepted by ${holderText(o.heldBy, state)}: the loss stands.` };
      if (o.result === 'lost') return { title: 'Fight lost', when: at, text: 'The issuer kept the money: the loss stands.' };
      return { title: 'Lost by default', when: at, text: `${LOST_BY_DEFAULT_TEXT[0].toUpperCase()}${LOST_BY_DEFAULT_TEXT.slice(1)}, held by ${holderText(o.heldBy, state)}.` };
    }
    case 'recovered':
      return { title: 'Recovery', when: at, text: recoveryText(step.chargeback, merchant(step.chargeback.merchantId)) };
    case 'prearbOpened': {
      const pa = step.prearb;
      return {
        title: `Pre-arbitration ${pa.id}`,
        when: at,
        text: `The issuer contested the won chargeback. ${formatMoney(pa.amount)} and a ${formatMoney(pa.fee)} fee at stake; response deadline ${formatGameTime(pa.deadlineDay, params.clock.cutoffMinute)}.`,
      };
    }
    case 'prearbFought': {
      const r = step.response;
      const evidence = r.evidence.length === 0 ? 'no evidence' : r.evidence.map((k) => inSentence(EVIDENCE_LABELS[k])).join(', ');
      return { title: 'Pre-arbitration fought', when: at, text: `Fought once more by ${holderText(r.by, state)} with ${evidence}. The final result comes on Day ${r.resolveDay ?? step.day}.` };
    }
    case 'prearbResolved':
      return { title: `Pre-arbitration ${prearbResultWords(step.outcome)}`, when: at, text: prearbOutcomeText(step.chargeback, step.outcome, state) };
  }
}

/** One payment's steps, oldest first, or null when no payment has that id. */
export function paymentView(state: GameState, paymentId: string, params: Params, trails: ReadonlyMap<string, readonly TrailStep[]> = paymentTrails(state, params.clock)): PaymentView | null {
  const payment = state.payments.items.find((p) => p.id === paymentId);
  const steps = trails.get(paymentId);
  if (payment === undefined || steps === undefined) return null;
  const index = postingPayments(trails);
  const byId = new Map(state.ledger.postings.map((p) => [p.id, p]));
  const posted = steps.filter((s) => s.postingId !== null).length;
  return {
    heading: `${payment.id}: ${formatMoney(payment.signals.amount)} at ${findMerchant(state, payment.merchantId).name}`,
    summary:
      `Arrived ${formatGameTime(payment.day, minuteOfArrival(payment, params.clock))}. ${count(steps.length, 'step')}, ${count(posted, 'posting')}.` +
      (posted > 0 ? ' A settlement or payout posting covers every payment the merchant had in that batch.' : ''),
    steps: steps.map((step) => {
      const posting = step.postingId === null ? undefined : byId.get(step.postingId);
      const others = posting === undefined ? 0 : (index.get(posting.id)?.length ?? 1) - 1;
      return {
        ...stepText(state, step, payment, params),
        posting: posting === undefined ? null : postingView(state, posting),
        shared: others > 0 ? `Shared with ${count(others, 'other payment')}.` : null,
      };
    }),
  };
}

/** The whole ledger in one line: how many postings, and that they balance (P1). */
export function ledgerSummary(state: GameState): string {
  const total = trialBalance(state.ledger);
  const balanced = total === 0n ? 'Every posting balances: its debits (+) and credits (−) sum to £0.00, and so does the whole ledger.' : `The ledger is out by ${total} pence.`;
  return `${count(state.ledger.postings.length, 'posting')}. ${balanced} Every balance the game shows is summed from these postings.`;
}

/** Whether the panel may differ from the one drawn from `drawn`. */
export function ledgerInputsChanged(drawn: GameState | null, state: GameState): boolean {
  return (
    drawn === null ||
    drawn.ledger !== state.ledger ||
    drawn.payments !== state.payments ||
    drawn.settlement !== state.settlement ||
    drawn.reserves !== state.reserves ||
    drawn.refunds !== state.refunds ||
    drawn.disputes !== state.disputes ||
    drawn.merchants !== state.merchants
  );
}

export interface LedgerPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
  /** Shows this payment in the by-payment view; false if no payment has that id. */
  showPayment(paymentId: string): boolean;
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

function para(doc: Document, text: string, className?: string): HTMLElement {
  const p = doc.createElement('p');
  p.textContent = text;
  if (className !== undefined) p.className = className;
  return p;
}

function chooser(doc: Document, id: string, label: string): { wrap: HTMLElement; select: HTMLSelectElement; set(options: readonly Option[], value: string): void } {
  const wrap = doc.createElement('p');
  const l = doc.createElement('label');
  l.htmlFor = id;
  l.textContent = label;
  const select = doc.createElement('select');
  select.id = id;
  wrap.append(l, doc.createTextNode(' '), select);
  let shown = '';
  return {
    wrap,
    select,
    set(options, value) {
      // Rebuilt only when the choices change, so an open list keeps its place and focus.
      const key = options.map((o) => `${o.value}\u0000${o.label}`).join('\u0001');
      if (key !== shown) {
        shown = key;
        select.replaceChildren(
          ...options.map((o) => {
            const option = doc.createElement('option');
            option.value = o.value;
            option.textContent = o.label;
            return option;
          }),
        );
      }
      if (select.value !== value) select.value = value;
    },
  };
}

function linesList(doc: Document, view: PostingView): HTMLElement {
  const ul = doc.createElement('ul');
  ul.setAttribute('aria-label', `Lines of ${view.id}`);
  for (const line of view.lines) {
    const li = doc.createElement('li');
    li.textContent = `${line.account}: ${line.amount}`;
    ul.append(li);
  }
  return ul;
}

export function createLedgerPanel(doc: Document, params: Params): LedgerPanel {
  const element = doc.createElement('section');
  element.className = 'panel ledger';
  element.id = 'panel-ledger';
  element.setAttribute('aria-label', 'Ledger');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Ledger';
  const summary = para(doc, '', 'status');
  const byAccount = section(doc, 'Postings by account');
  const byPayment = section(doc, 'Postings by payment');
  const accountChoice = chooser(doc, 'ledger-account', 'Account');
  const paymentChoice = chooser(doc, 'ledger-payment', 'Payment');
  const accountBody = doc.createElement('div');
  const paymentBody = doc.createElement('div');
  byAccount.body.append(accountChoice.wrap, accountBody);
  byPayment.body.append(paymentChoice.wrap, paymentBody);
  element.append(heading, summary, byAccount.element, byPayment.element);

  let account: AccountId = 'cash';
  let paymentId: string | null = null;
  let open = false;
  let latest: GameState | null = null;
  let drawnFrom: GameState | null = null;
  let drawnAccount: AccountId | null = null;
  let drawnPayment: string | null = null;

  const draw = (state: GameState) => {
    const trails = paymentTrails(state, params.clock);
    const index = postingPayments(trails);
    summary.textContent = ledgerSummary(state);

    accountChoice.set(accountOptions(state), account);
    const av = accountView(state, account, params, index);
    const rows = doc.createElement('ol');
    rows.className = 'postings';
    rows.setAttribute('aria-label', `Postings on ${av.heading}`);
    for (const row of av.rows) {
      const li = doc.createElement('li');
      const article = doc.createElement('article');
      article.setAttribute('aria-label', `Posting ${row.posting.id}`);
      const h = doc.createElement('h4');
      h.textContent = `${row.posting.id} · ${row.posting.when}`;
      article.append(h, para(doc, row.posting.memo), para(doc, `${av.heading}: ${row.amount} · balance after ${row.balanceAfter}`), linesList(doc, row.posting));
      for (const id of row.follow) {
        const follow = doc.createElement('button');
        follow.type = 'button';
        follow.textContent = `Follow ${id}`;
        follow.dataset.payment = id;
        article.append(follow);
      }
      if (row.covers !== null) article.append(para(doc, row.covers));
      li.append(article);
      rows.append(li);
    }
    accountBody.replaceChildren(para(doc, av.summary), ...(av.rows.length > 0 ? [rows] : []));

    const options = paymentOptions(state);
    if (paymentId === null || !trails.has(paymentId)) {
      const captured = [...state.payments.items].reverse().find((p) => p.status === 'captured');
      paymentId = captured?.id ?? options[0]?.value ?? null;
    }
    if (paymentId === null) {
      paymentChoice.wrap.hidden = true;
      paymentBody.replaceChildren(para(doc, 'No payment has arrived yet.'));
    } else {
      paymentChoice.wrap.hidden = false;
      paymentChoice.set(options, paymentId);
      const pv = paymentView(state, paymentId, params, trails) as PaymentView;
      const steps = doc.createElement('ol');
      steps.className = 'trail';
      steps.setAttribute('aria-label', `Steps of ${paymentId}`);
      for (const step of pv.steps) {
        const li = doc.createElement('li');
        const h = doc.createElement('h4');
        h.textContent = `${step.title} · ${step.when}`;
        li.append(h, para(doc, step.text));
        if (step.posting !== null) {
          li.append(para(doc, `Posting ${step.posting.id}: ${step.posting.memo}`), linesList(doc, step.posting));
          if (step.shared !== null) li.append(para(doc, step.shared));
        } else {
          li.append(para(doc, 'No posting: no money moved at this step.'));
        }
        steps.append(li);
      }
      const head = doc.createElement('h4');
      head.textContent = pv.heading;
      paymentBody.replaceChildren(head, para(doc, pv.summary), steps);
    }
    drawnFrom = state;
    drawnAccount = account;
    drawnPayment = paymentId;
  };

  const redraw = () => {
    if (latest !== null && open) draw(latest);
  };
  accountChoice.select.addEventListener('change', () => {
    const value = accountChoice.select.value;
    if (isAccountId(value)) account = value;
    redraw();
  });
  paymentChoice.select.addEventListener('change', () => {
    paymentId = paymentChoice.select.value;
    redraw();
  });
  accountBody.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const id = target?.closest('button')?.dataset.payment;
    if (id === undefined) return;
    paymentId = id;
    redraw();
    paymentChoice.select.focus({ preventScroll: true });
    byPayment.element.scrollIntoView?.({ block: 'start' });
  });

  return {
    element,
    get open() {
      return open;
    },
    setOpen(value) {
      open = value;
      element.hidden = !value;
      if (value) redraw();
    },
    update(state) {
      latest = state;
      // Drawn only while open, and only when what it shows may have changed.
      if (!open) return;
      if (!ledgerInputsChanged(drawnFrom, state) && drawnAccount === account && drawnPayment === paymentId) return;
      draw(state);
    },
    showPayment(id) {
      if (latest === null || !latest.payments.items.some((p) => p.id === id)) return false;
      paymentId = id;
      redraw();
      return true;
    },
  };
}
