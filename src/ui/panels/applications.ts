// The merchant applications panel (R8, R42). Each application waiting for a decision shows the
// business type and its risk category, months trading, the website and stock check, the director
// check, and the expected monthly volume and average ticket, with when it is withdrawn if nobody
// decides it. The player approves it with a reserve setting, picked from the same choices the
// merchants panel offers and starting on the type's standard reserve, or declines it. An approved
// merchant starts sending payments the next business day. While the panel is open, A and D act on
// the selected application. Every outcome is said in words, never by colour alone (R12).

import type { Params, ReserveSetting } from '../../params/params.ts';
import type { Command, CommandPayloads } from '../../sim/core.ts';
import { pendingApplications, type Application } from '../../sim/onboarding.ts';
import { sameSetting } from '../../sim/reserves.ts';
import type { GameState } from '../../sim/state.ts';
import { formatGameTime, formatMoney } from '../format.ts';
import { holderText } from './disputes.ts';
import { reserveChoiceLabel, reserveSettingText } from './merchants.ts';

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

export interface ApplicationField {
  readonly label: string;
  readonly value: string;
}

export interface ApplicationRow {
  readonly applicationId: string;
  readonly title: string;
  readonly fields: readonly ApplicationField[];
  /** When it is withdrawn if nobody decides it, and who escalated it, if anyone. */
  readonly status: string;
  /** The reserve choices, and which the picker starts on: the type's standard reserve. */
  readonly choices: readonly string[];
  readonly startChoice: number;
}

export const WEBSITE_TEXT: Readonly<Record<Application['signals']['websiteCheck'], string>> = {
  consistent: 'Consistent: the website matches the stock and the business described',
  concerns: 'Raised concerns: the website does not match the stock or the business described',
};

export const DIRECTOR_TEXT: Readonly<Record<Application['signals']['directorCheck'], string>> = {
  clear: 'Clear',
  flagged: 'Flagged: a director is linked to a failed or flagged business',
};

/** The index in the reserve choices of `setting`, or 0 when it is not one of them. */
function choiceIndex(setting: ReserveSetting, params: Params): number {
  const at = params.reserves.choices.findIndex((c) => sameSetting(c, setting));
  return at < 0 ? 0 : at;
}

export function applicationRow(state: GameState, a: Application, params: Params): ApplicationRow {
  const type = params.merchants.types[a.type];
  const escalation = state.work.escalations.find((e) => e.station === 'applications' && e.itemId === a.id);
  const by = escalation === undefined ? '' : ` Escalated to you by ${holderText(escalation.staffId, state, params)}.`;
  return {
    applicationId: a.id,
    title: `${a.name}, ${type.name.toLowerCase()}`,
    fields: [
      { label: 'Business type', value: `${type.name}, ${type.riskCategory} risk` },
      { label: 'Months trading', value: `Trading for ${count(a.signals.monthsTrading, 'month')}` },
      { label: 'Website and stock check', value: WEBSITE_TEXT[a.signals.websiteCheck] },
      { label: 'Director check', value: DIRECTOR_TEXT[a.signals.directorCheck] },
      { label: 'Expected monthly volume', value: formatMoney(a.signals.expectedMonthlyVolumePence) },
      { label: 'Average ticket', value: formatMoney(a.signals.averageTicketPence) },
    ],
    status: `Withdrawn at ${formatGameTime(a.expiresDay, params.clock.cutoffMinute)} unless you decide it first.${by}`,
    choices: params.reserves.choices.map(reserveChoiceLabel),
    startChoice: choiceIndex(params.reserves.starting[a.type], params),
  };
}

/** The applications as the panel shows them, oldest first. */
export function applicationsModel(state: GameState, params: Params): ApplicationRow[] {
  return pendingApplications(state).map((a) => applicationRow(state, a, params));
}

/** The station list's backlog for applications. */
export function applicationsBacklogText(state: GameState, params: Params): string {
  const waiting = pendingApplications(state);
  if (waiting.length === 0) return 'Nothing waiting.';
  const first = Math.min(...waiting.map((a) => a.expiresDay));
  return `${waiting.length} waiting; first withdrawn ${formatGameTime(first, params.clock.cutoffMinute)}.`;
}

/** Whether the rows may differ from the ones drawn from `drawn`. */
export function applicationsInputsChanged(drawn: Pick<GameState, 'onboarding' | 'work'> | null, state: GameState): boolean {
  return drawn === null || drawn.onboarding !== state.onboarding || drawn.work.escalations !== state.work.escalations;
}

type DecisionType = 'approveApplication' | 'declineApplication';

export const APPLICATION_SHORTCUTS: Readonly<Record<string, DecisionType>> = { a: 'approveApplication', d: 'declineApplication' };

export interface ApplicationsPanelOptions {
  readonly command: <T extends DecisionType>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
}

export interface ApplicationsPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
}

function isTyping(target: EventTarget | null): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

interface Card {
  readonly item: HTMLLIElement;
  readonly status: HTMLElement;
  readonly marker: HTMLElement;
  readonly select: HTMLSelectElement;
  readonly approve: HTMLButtonElement;
}

export function createApplicationsPanel(doc: Document, params: Params, options: ApplicationsPanelOptions): ApplicationsPanel {
  const element = doc.createElement('section');
  element.className = 'panel applications';
  element.id = 'panel-applications';
  element.setAttribute('aria-label', 'Merchant applications');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Merchant applications';
  const hint = doc.createElement('p');
  hint.className = 'hint';
  hint.textContent =
    'Approve with a reserve, or decline. An approved merchant starts sending payments the next business day; the reserve is held from its payouts against its chargebacks. Keys: A approve with the reserve picked, D decline, on the selected application.';
  const empty = doc.createElement('p');
  empty.textContent = 'No applications waiting.';
  const list = doc.createElement('ol');
  list.className = 'queue';
  element.append(heading, hint, empty, list);

  // A command per (application, decision, reserve), made when first pressed, so a double press applies once (R21).
  const commands = new Map<string, Command>();
  const cards = new Map<string, Card>();
  let order: string[] = [];
  let selected: string | null = null;
  let open = false;
  let drawnFrom: Pick<GameState, 'onboarding' | 'work'> | null = null;

  const send = (type: DecisionType, applicationId: string) => {
    const card = cards.get(applicationId);
    if (card === undefined) return;
    const index = Number(card.select.value);
    const reserve = params.reserves.choices[index];
    if (type === 'approveApplication' && reserve === undefined) return;
    const key = type === 'approveApplication' ? `${type}:${applicationId}:${index}` : `${type}:${applicationId}`;
    let command = commands.get(key);
    if (command === undefined) {
      command = type === 'approveApplication' ? options.command(type, { applicationId, reserve }) : options.command('declineApplication', { applicationId });
      commands.set(key, command);
    }
    options.dispatch(command);
  };

  const choose = (applicationId: string | null) => {
    selected = applicationId;
    for (const [id, card] of cards) {
      const on = id === selected;
      if (on) card.item.setAttribute('aria-current', 'true');
      else card.item.removeAttribute('aria-current');
      card.marker.textContent = on ? 'Selected' : '';
    }
  };

  const draw = (row: ApplicationRow): Card => {
    const item = doc.createElement('li');
    item.className = 'application';
    const article = doc.createElement('article');
    article.setAttribute('aria-label', `Application from ${row.title}`);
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
    const label = doc.createElement('label');
    label.textContent = 'Reserve if approved';
    const select = doc.createElement('select');
    select.id = `application-reserve-${row.applicationId}`;
    label.htmlFor = select.id;
    row.choices.forEach((c, i) => {
      const option = doc.createElement('option');
      option.value = String(i);
      option.textContent = c;
      select.append(option);
    });
    select.value = String(row.startChoice);
    const terms = doc.createElement('p');
    terms.className = 'outlook';
    const showTerms = () => {
      const reserve = params.reserves.choices[Number(select.value)];
      terms.textContent = reserve === undefined ? '' : reserveSettingText(reserve, params);
    };
    showTerms();
    select.addEventListener('change', showTerms);
    const actions = doc.createElement('div');
    actions.className = 'actions';
    const approve = doc.createElement('button');
    approve.type = 'button';
    approve.className = 'primary';
    approve.textContent = 'Approve';
    approve.setAttribute('aria-label', `Approve ${row.title} with the reserve picked`);
    approve.addEventListener('click', () => send('approveApplication', row.applicationId));
    const decline = doc.createElement('button');
    decline.type = 'button';
    decline.textContent = 'Decline';
    decline.setAttribute('aria-label', `Decline ${row.title}`);
    decline.addEventListener('click', () => send('declineApplication', row.applicationId));
    actions.append(approve, decline);
    const picker = doc.createElement('div');
    picker.className = 'actions';
    picker.append(label, select);
    article.append(title, marker, status, fields, picker, terms, actions);
    item.append(article);
    item.addEventListener('focusin', () => choose(row.applicationId));
    item.addEventListener('click', () => choose(row.applicationId));
    return { item, status, marker, select, approve };
  };

  doc.addEventListener('keydown', (event) => {
    if (!open || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
    // A modal menu holds the game, and the panel with it.
    if (doc.querySelector('dialog[open]') !== null) return;
    const type = APPLICATION_SHORTCUTS[event.key.toLowerCase()];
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
      if (!applicationsInputsChanged(drawnFrom, state)) return;
      drawnFrom = { onboarding: state.onboarding, work: state.work };
      const rows = applicationsModel(state, params);
      const ids = rows.map((r) => r.applicationId);
      const active = doc.activeElement;
      let lostFocus = false;
      for (const [id, card] of cards) {
        if (ids.includes(id)) continue;
        if (active !== null && card.item.contains(active)) lostFocus = true;
        card.item.remove();
        cards.delete(id);
        for (const key of [...commands.keys()]) if (key.split(':')[1] === id) commands.delete(key);
      }
      for (const row of rows) {
        let card = cards.get(row.applicationId);
        if (card === undefined) {
          card = draw(row);
          cards.set(row.applicationId, card);
        }
        if (card.status.textContent !== row.status) card.status.textContent = row.status;
      }
      if (ids.join() !== order.join()) {
        order = ids;
        list.replaceChildren(...ids.map((id) => cards.get(id)!.item));
        // An application arriving must not move the player's focus (R12, R88).
        if (active instanceof HTMLElement && active !== doc.activeElement && list.contains(active)) active.focus({ preventScroll: true });
      }
      empty.hidden = rows.length > 0;
      choose(selected !== null && cards.has(selected) ? selected : (ids[0] ?? null));
      if (lostFocus && selected !== null) cards.get(selected)!.approve.focus();
    },
  };
}
