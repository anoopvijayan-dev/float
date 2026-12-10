// The merchants panel (R36, R32, R43). Each merchant shows its type and risk, whether it is still
// trading, has left or has failed, its satisfaction against the threshold it leaves below, its
// reserve setting in words, the reserve held from it, and each hold as it is taken and released. A
// failed merchant also shows what it is owed and is not being paid. The reserve of a trading
// merchant can be changed here; the change applies from the next settlement batch, and money
// already held keeps the terms it was held under. Above them, a day's work against what one person
// can clear, which grows with every merchant taken on (R44).

import type { Params, ReserveSetting } from '../../params/params.ts';
import type { Command, CommandPayloads } from '../../sim/core.ts';
import { merchantType, SATISFACTION_MAX, type Merchant } from '../../sim/merchants.ts';
import { balance, merchantAccount } from '../../sim/ledger.ts';
import { holdReleaseDay, holdWaitsForChargebacks, reserveChangeCount, reserveHeld, sameSetting } from '../../sim/reserves.ts';
import type { GameState } from '../../sim/state.ts';
import { formatMoney, formatPercent } from '../format.ts';
import { workloadText } from '../stations.ts';

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

/** How many of a merchant's holds the panel lists, newest first. */
export const HOLDS_SHOWN = 6;

/** A short name for a setting, as the picker lists it. */
export function reserveChoiceLabel(setting: ReserveSetting): string {
  if (setting.kind === 'fixed') return `Fixed, up to ${formatMoney(setting.targetPence)}`;
  return setting.bps === 0 ? 'No reserve' : `Rolling ${formatPercent(setting.bps)}`;
}

/** The setting in words, with its terms. */
export function reserveSettingText(setting: ReserveSetting, params: Params): string {
  const r = params.reserves;
  if (setting.kind === 'fixed') {
    return (
      `Fixed: holds ${formatPercent(r.fixedHoldBps)} of each payout until ${formatMoney(setting.targetPence)} is held, ` +
      `released ${count(r.fixedReleaseAfterDays, 'business day')} after the merchant leaves.`
    );
  }
  if (setting.bps === 0) return 'No reserve: nothing is held from its payouts.';
  return `Rolling: holds ${formatPercent(setting.bps)} of each payout for ${count(r.rollingHoldDays, 'business day')}, then releases it.`;
}

export interface MerchantCard {
  readonly merchantId: string;
  readonly title: string;
  readonly fields: readonly { readonly label: string; readonly value: string }[];
  readonly holds: readonly string[];
  readonly choices: readonly { readonly label: string; readonly current: boolean }[];
  /** Changes so far: part of each change command's key, so a later change is a new command. */
  readonly changes: number;
  readonly canChange: boolean;
}

function holdText(state: GameState, merchant: Merchant, params: Params, hold: GameState['reserves']['holds'][number]): string {
  const taken = `${formatMoney(hold.amount)} held on Day ${hold.takenDay} (${hold.batchId})`;
  if (hold.releasedDay !== null) return `${taken}: released to the merchant on Day ${hold.releasedDay}.`;
  const due = holdReleaseDay(hold, merchant, params.reserves);
  const waits = holdWaitsForChargebacks(hold, merchant) && openChargebacks(state, merchant.id) > 0 ? ' or, if later, once its open chargebacks are resolved' : '';
  if (merchant.failedDay !== null) return `${taken}: kept against chargebacks, released on Day ${due}${waits}.`;
  if (due !== null) return `${taken}: to be released on Day ${due}${waits}.`;
  return `${taken}: kept until the merchant leaves, then ${count(params.reserves.fixedReleaseAfterDays, 'business day')}.`;
}

/** The merchant's chargebacks still open or being fought. */
function openChargebacks(state: GameState, merchantId: string): number {
  return state.disputes.items.filter((c) => c.merchantId === merchantId && (c.status === 'open' || c.status === 'fighting')).length;
}

function statusText(state: GameState, merchant: Merchant, params: Params): string {
  if (merchant.failedDay !== null) {
    const release = merchant.failedDay + params.reserves.failedReleaseAfterDays;
    const open = openChargebacks(state, merchant.id);
    const wait = open === 0 ? '' : `, and after that until its ${count(open, 'open chargeback')} ${open === 1 ? 'is' : 'are'} resolved`;
    return `Failed on Day ${merchant.failedDay}: no more payments or payouts. Its reserve is kept against chargebacks on its past payments until Day ${release}${wait}.`;
  }
  if (merchant.leftDay !== null) return `Left on Day ${merchant.leftDay}: its satisfaction fell below ${params.merchants.leaveBelowSatisfaction}.`;
  return 'Taking payments';
}

export function merchantCards(state: GameState, params: Params): MerchantCard[] {
  return state.merchants.map((merchant) => {
    const type = merchantType(params.merchants, merchant.type);
    const holds = state.reserves.holds.filter((h) => h.merchantId === merchant.id);
    const changes = reserveChangeCount(state, merchant.id);
    return {
      merchantId: merchant.id,
      title: merchant.name,
      fields: [
        { label: 'Type', value: `${type.name}, ${type.riskCategory} risk` },
        { label: 'Status', value: statusText(state, merchant, params) },
        { label: 'Satisfaction', value: `${merchant.satisfaction} of ${SATISFACTION_MAX} (leaves below ${params.merchants.leaveBelowSatisfaction})` },
        { label: 'Reserve', value: reserveSettingText(merchant.reserve, params) },
        { label: 'Reserve held', value: formatMoney(reserveHeld(state.ledger, merchant.id)) },
        ...(merchant.status === 'failed'
          ? [{ label: 'Payouts withheld', value: formatMoney(Math.max(0, 0 - balance(state.ledger, merchantAccount(merchant.id, 'unsettled')))) }]
          : []),
      ],
      holds: holds
        .slice(-HOLDS_SHOWN)
        .reverse()
        .map((h) => holdText(state, merchant, params, h)),
      choices: params.reserves.choices.map((c) => ({ label: reserveChoiceLabel(c), current: sameSetting(c, merchant.reserve) })),
      changes,
      canChange: merchant.status === 'active',
    };
  });
}

/** Whether the cards may differ from the ones drawn from `drawn`. */
export function merchantInputsChanged(drawn: Pick<GameState, 'merchants' | 'reserves' | 'ledger'> | null, state: GameState): boolean {
  return drawn === null || drawn.merchants !== state.merchants || drawn.reserves !== state.reserves || drawn.ledger !== state.ledger;
}

export interface MerchantsPanelOptions {
  readonly command: <T extends 'setReserve'>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
}

export interface MerchantsPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
}

interface DrawnCard {
  readonly item: HTMLLIElement;
  readonly fields: HTMLElement;
  readonly holds: HTMLElement;
  readonly select: HTMLSelectElement;
  readonly apply: HTMLButtonElement;
  readonly note: HTMLElement;
  current: MerchantCard;
}

export function createMerchantsPanel(doc: Document, params: Params, options: MerchantsPanelOptions): MerchantsPanel {
  const element = doc.createElement('section');
  element.className = 'panel merchants';
  element.id = 'panel-merchants';
  element.setAttribute('aria-label', 'Merchants');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Merchants';
  const hint = doc.createElement('p');
  hint.className = 'hint';
  hint.textContent = 'A reserve is the merchant’s money that you hold against its future chargebacks. A change applies from the next settlement batch.';
  const workload = doc.createElement('p');
  workload.className = 'workload';
  const listEl = doc.createElement('ul');
  listEl.className = 'merchant-list';
  element.append(heading, hint, workload, listEl);

  // A command per (merchant, changes so far, choice), made when first pressed, so a double press
  // applies once and a later change back to an earlier setting is a new command (R21).
  const commands = new Map<string, Command>();
  const cards = new Map<string, DrawnCard>();

  const draw = (card: MerchantCard): DrawnCard => {
    const item = doc.createElement('li');
    const article = doc.createElement('article');
    article.setAttribute('aria-label', `Merchant ${card.title}`);
    const title = doc.createElement('h3');
    title.textContent = card.title;
    const fields = doc.createElement('dl');
    const holdsHeading = doc.createElement('h4');
    holdsHeading.textContent = 'Reserve holds';
    const holds = doc.createElement('div');
    const label = doc.createElement('label');
    label.textContent = 'Change reserve';
    const select = doc.createElement('select');
    select.id = `reserve-${card.merchantId}`;
    label.htmlFor = select.id;
    card.choices.forEach((c, i) => {
      const option = doc.createElement('option');
      option.value = String(i);
      option.textContent = c.label;
      select.append(option);
    });
    const apply = doc.createElement('button');
    apply.type = 'button';
    apply.textContent = 'Set reserve';
    apply.setAttribute('aria-label', `Set reserve for ${card.title}`);
    const note = doc.createElement('p');
    note.className = 'status';
    note.setAttribute('aria-live', 'polite');
    const controls = doc.createElement('div');
    controls.className = 'actions';
    controls.append(label, select, apply);
    article.append(title, fields, holdsHeading, holds, controls, note);
    item.append(article);
    const drawn: DrawnCard = { item, fields, holds, select, apply, note, current: card };
    apply.addEventListener('click', () => {
      const index = Number(select.value);
      const reserve = params.reserves.choices[index];
      if (reserve === undefined) return;
      const c = drawn.current;
      if (c.choices[index]?.current) {
        note.textContent = 'That is the reserve already set.';
        return;
      }
      const key = `${c.merchantId}:${c.changes}:${index}`;
      let command = commands.get(key);
      if (command === undefined) {
        command = options.command('setReserve', { merchantId: c.merchantId, reserve });
        commands.set(key, command);
      }
      options.dispatch(command);
    });
    return drawn;
  };

  const fill = (drawn: DrawnCard, card: MerchantCard) => {
    const previous = drawn.current;
    drawn.current = card;
    const dl = drawn.fields;
    dl.replaceChildren();
    for (const field of card.fields) {
      const dt = doc.createElement('dt');
      dt.textContent = field.label;
      const dd = doc.createElement('dd');
      dd.textContent = field.value;
      dl.append(dt, dd);
    }
    if (card.holds.length === 0) {
      const p = doc.createElement('p');
      p.textContent = 'No holds yet.';
      drawn.holds.replaceChildren(p);
    } else {
      const ul = doc.createElement('ul');
      for (const text of card.holds) {
        const li = doc.createElement('li');
        li.textContent = text;
        ul.append(li);
      }
      drawn.holds.replaceChildren(ul);
    }
    drawn.apply.disabled = !card.canChange;
    drawn.select.disabled = !card.canChange;
    if (card.changes !== previous.changes) drawn.note.textContent = 'Reserve changed: it applies from the next settlement batch.';
    // Keep the player's pick, but start on the current setting.
    if (drawn.select.dataset.touched !== 'yes') {
      const at = card.choices.findIndex((c) => c.current);
      if (at >= 0) drawn.select.value = String(at);
    }
  };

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
      const work = workloadText(state, params);
      if (workload.textContent !== work) workload.textContent = work;
      if (!merchantInputsChanged(drawnFrom, state)) return;
      drawnFrom = state;
      for (const card of merchantCards(state, params)) {
        let drawn = cards.get(card.merchantId);
        if (drawn === undefined) {
          drawn = draw(card);
          drawn.select.addEventListener('change', () => (drawn!.select.dataset.touched = 'yes'));
          cards.set(card.merchantId, drawn);
          listEl.append(drawn.item);
        }
        if (card.changes !== drawn.current.changes) delete drawn.select.dataset.touched;
        fill(drawn, card);
      }
    },
  };
}
