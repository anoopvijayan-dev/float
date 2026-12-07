// The authorisation queue panel (R8, R22, R23). Each payment waiting for the player shows its amount,
// the merchant and how long it has traded, the card's age, card country against IP country, the
// 3-D Secure result, recent card velocity and the risk score, with what approving and declining
// stand to earn or cost, and offers approve, decline or hold for review. While the panel is open, A,
// D and H act on the selected payment. Every outcome is said in words, never by colour alone (R12).

import type { Params } from '../../params/params.ts';
import type { Command, CommandPayloads } from '../../sim/core.ts';
import { merchantType } from '../../sim/merchants.ts';
import { authorisationQueue, decisionOutlook, findMerchant, RISK_SCORE_MAX, type Payment, type ThreeDsResult } from '../../sim/payments.ts';
import type { GameState } from '../../sim/state.ts';
import { formatClockTime, formatMoney } from '../format.ts';

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

const THREE_DS: Record<ThreeDsResult, string> = {
  authenticated: 'Authenticated',
  attempted: 'Attempted, not completed',
  notAuthenticated: 'Not authenticated',
};

export interface AuthField {
  readonly label: string;
  readonly value: string;
}

export interface AuthRow {
  readonly paymentId: string;
  readonly held: boolean;
  readonly title: string;
  /** Said when the payment is held; empty otherwise. */
  readonly status: string;
  readonly fields: readonly AuthField[];
  readonly approve: string;
  readonly decline: string;
}

export function cardAgeText(days: number): string {
  return days === 0 ? 'First seen today' : `First seen ${count(days, 'day')} ago`;
}

export function countriesText(card: string, ip: string): string {
  return card === ip ? `Card ${card}, IP ${ip}: same country` : `Card ${card}, IP ${ip}: different countries`;
}

export function authRow(state: GameState, payment: Payment, params: Params): AuthRow {
  const merchant = findMerchant(state, payment.merchantId);
  const type = merchantType(params.merchants, merchant.type);
  const s = payment.signals;
  const outlook = decisionOutlook(payment, merchant, params);
  const amount = formatMoney(s.amount);
  return {
    paymentId: payment.id,
    held: payment.status === 'held',
    title: `${amount} at ${merchant.name}`,
    status: payment.status === 'held' ? `Held for review: declined as abandoned at ${formatClockTime(params.clock.cutoffMinute)} unless you decide it first.` : '',
    fields: [
      { label: 'Amount', value: amount },
      { label: 'Merchant', value: `${merchant.name} · ${type.name}, ${type.riskCategory} risk` },
      { label: 'Merchant age', value: `Trading for ${count(merchant.monthsTrading, 'month')}` },
      { label: 'Card', value: `•••• ${s.cardLast4}` },
      { label: 'Card age', value: cardAgeText(s.cardAgeDays) },
      { label: 'Card and IP country', value: countriesText(s.cardCountry, s.ipCountry) },
      { label: '3-D Secure', value: THREE_DS[s.threeDs] },
      { label: 'Card velocity', value: `${count(s.velocity24h, 'payment')} on this card in 24 hours` },
      { label: 'Risk score', value: `${s.riskScore} of ${RISK_SCORE_MAX}` },
    ],
    approve:
      `Approve earns ${formatMoney(outlook.approveEarns)} margin. If it is fraud, a chargeback costs ` +
      `${formatMoney(outlook.approveRiskIfFraud)}: the ${amount} plus a ${formatMoney(params.payments.chargebackFeePence)} fee.`,
    decline:
      `Decline earns ${outlook.declineEarns === 0 ? 'nothing' : formatMoney(outlook.declineEarns)}. If it is genuine, it is a false decline: ` +
      `${merchant.name} loses ${count(outlook.declineSatisfactionCostIfGenuine, 'satisfaction point')} (now ${merchant.satisfaction} of 100).`,
  };
}

/** The queue as the panel shows it, oldest first. */
export function authQueueModel(state: GameState, params: Params): AuthRow[] {
  return authorisationQueue(state).map((p) => authRow(state, p, params));
}

/** Whether the queue's rows may differ from the ones drawn from `drawn`: only payments and merchants feed them. */
export function queueInputsChanged(drawn: Pick<GameState, 'payments' | 'merchants'> | null, state: GameState): boolean {
  return drawn === null || drawn.payments !== state.payments || drawn.merchants !== state.merchants;
}

type DecisionType = 'approvePayment' | 'declinePayment' | 'holdPayment';

export const SHORTCUTS: Readonly<Record<string, DecisionType>> = { a: 'approvePayment', d: 'declinePayment', h: 'holdPayment' };

export interface AuthPanelOptions {
  readonly command: <T extends DecisionType>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
}

export interface AuthPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
}

function isTyping(target: EventTarget | null): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export function createAuthPanel(doc: Document, params: Params, options: AuthPanelOptions): AuthPanel {
  const element = doc.createElement('section');
  element.className = 'panel auth';
  element.id = 'panel-authorisation';
  element.setAttribute('aria-label', 'Authorisation queue');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Authorisation queue';
  const hint = doc.createElement('p');
  hint.className = 'hint';
  hint.textContent = 'Keys: A approve, D decline, H hold for review, on the selected payment.';
  const empty = doc.createElement('p');
  empty.textContent = 'No payments waiting.';
  const list = doc.createElement('ol');
  list.className = 'queue';
  element.append(heading, hint, empty, list);

  // A control makes its command once, when it is drawn, so a double press carries one id (R21).
  const commands = new Map<string, Command>();
  const cards = new Map<string, { item: HTMLLIElement; status: HTMLElement; marker: HTMLElement; hold: HTMLButtonElement; approve: HTMLButtonElement; key: string }>();
  let order: string[] = [];
  let selected: string | null = null;
  let open = false;
  // The rows depend only on the payments and the merchants; a tick that moves the clock alone keeps
  // both, so the queue is rebuilt only when a payment arrives or is decided, not on every frame.
  let drawnFrom: Pick<GameState, 'payments' | 'merchants'> | null = null;

  const send = (type: DecisionType, paymentId: string) => {
    const key = `${type}:${paymentId}`;
    let command = commands.get(key);
    if (command === undefined) {
      command = options.command(type, { paymentId });
      commands.set(key, command);
    }
    options.dispatch(command);
  };

  const select = (paymentId: string | null) => {
    selected = paymentId;
    for (const [id, card] of cards) {
      const on = id === selected;
      if (on) card.item.setAttribute('aria-current', 'true');
      else card.item.removeAttribute('aria-current');
      card.marker.textContent = on ? 'Selected' : '';
    }
  };

  const draw = (row: AuthRow) => {
    const item = doc.createElement('li');
    item.className = 'payment';
    const article = doc.createElement('article');
    article.setAttribute('aria-label', `Payment of ${row.title}`);
    const title = doc.createElement('h3');
    title.textContent = row.title;
    const marker = doc.createElement('span');
    marker.className = 'selected';
    const status = doc.createElement('p');
    status.className = 'status';
    const fields = doc.createElement('dl');
    for (const field of row.fields) {
      const dt = doc.createElement('dt');
      dt.textContent = field.label;
      const dd = doc.createElement('dd');
      dd.textContent = field.value;
      fields.append(dt, dd);
    }
    const approveText = doc.createElement('p');
    approveText.className = 'outlook';
    approveText.textContent = row.approve;
    const declineText = doc.createElement('p');
    declineText.className = 'outlook';
    declineText.textContent = row.decline;
    const actions = doc.createElement('div');
    actions.className = 'actions';
    const button = (label: string, type: DecisionType) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.addEventListener('click', () => send(type, row.paymentId));
      return b;
    };
    const approve = button('Approve', 'approvePayment');
    approve.classList.add('primary');
    const decline = button('Decline', 'declinePayment');
    const hold = button('Hold for review', 'holdPayment');
    actions.append(approve, decline, hold);
    article.append(title, marker, status, fields, approveText, declineText, actions);
    item.append(article);
    item.addEventListener('focusin', () => select(row.paymentId));
    item.addEventListener('click', () => select(row.paymentId));
    return { item, status, marker, hold, approve, key: '' };
  };

  doc.addEventListener('keydown', (event) => {
    if (!open || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
    // A modal menu holds the game, and the panel with it.
    if (doc.querySelector('dialog[open]') !== null) return;
    const type = SHORTCUTS[event.key.toLowerCase()];
    if (type === undefined || selected === null) return;
    event.preventDefault();
    send(type, selected);
  });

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
      if (!queueInputsChanged(drawnFrom, state)) return;
      drawnFrom = { payments: state.payments, merchants: state.merchants };
      const rows = authQueueModel(state, params);
      const ids = rows.map((r) => r.paymentId);
      const active = doc.activeElement;
      let lostFocus = false;
      for (const [id, card] of cards) {
        if (ids.includes(id)) continue;
        if (active !== null && card.item.contains(active)) lostFocus = true;
        card.item.remove();
        cards.delete(id);
        for (const type of Object.values(SHORTCUTS)) commands.delete(`${type}:${id}`);
      }
      for (const row of rows) {
        let card = cards.get(row.paymentId);
        if (card === undefined) {
          card = draw(row);
          cards.set(row.paymentId, card);
        }
        const key = `${row.status}|${row.decline}`;
        if (card.key !== key) {
          card.key = key;
          card.status.textContent = row.status;
          card.hold.hidden = row.held;
          // The merchant's satisfaction can change while the payment waits.
          const outlooks = card.item.querySelectorAll('p.outlook');
          outlooks[1].textContent = row.decline;
        }
      }
      if (ids.join() !== order.join()) {
        order = ids;
        list.replaceChildren(...ids.map((id) => cards.get(id)!.item));
        // Taking a card out to put it back drops keyboard focus from the control in it: a payment
        // arriving must not move the player's focus (R12, R88).
        if (active instanceof HTMLElement && active !== doc.activeElement && list.contains(active)) active.focus({ preventScroll: true });
      }
      empty.hidden = rows.length > 0;
      select(selected !== null && cards.has(selected) ? selected : (ids[0] ?? null));
      if (lostFocus && selected !== null) cards.get(selected)!.approve.focus();
    },
  };
}
