// The 2D desk: the HUD, the list of stations and their work panels, and the merchants panel. The
// authorisation queue, disputes and settlement open from their stations; merchant applications
// arrive with onboarding.

import type { Params } from '../params/params.ts';
import type { Command, CommandPayloads, CommandType } from '../sim/core.ts';
import { disputesQueue } from '../sim/disputes.ts';
import { authorisationQueue } from '../sim/payments.ts';
import { unsettledCaptures } from '../sim/settlement.ts';
import type { GameState } from '../sim/state.ts';
import { createHud } from './hud.ts';
import { formatGameTime } from './format.ts';
import { createAuthPanel } from './panels/auth.ts';
import { createDisputesPanel } from './panels/disputes.ts';
import { createMerchantsPanel } from './panels/merchants.ts';
import { createSettlementPanel } from './panels/settlement.ts';
import { STATIONS } from './stations.ts';

export interface Desk {
  readonly element: HTMLElement;
  update(state: GameState): void;
}

export interface DeskActions {
  readonly command: <T extends CommandType>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
}

export function backlogText(waiting: number): string {
  return waiting === 0 ? 'Nothing waiting.' : `${waiting} waiting.`;
}

/** The settlement station's backlog: whether today's batch has run, and what waits for it. */
export function settlementBacklogText(state: GameState): string {
  const waiting = unsettledCaptures(state).length;
  const captures = `${waiting} capture${waiting === 1 ? '' : 's'}`;
  if (state.settlement.lastRunDay === state.clock.day) return waiting === 0 ? 'Ran today.' : `Ran today; ${captures} for the next batch.`;
  return waiting === 0 ? 'Not run today; nothing waiting.' : `Not run today; ${captures} waiting.`;
}

/** The disputes station's backlog: how many chargebacks wait for a response, and the first deadline. */
export function disputesBacklogText(state: GameState, params: Params): string {
  const open = disputesQueue(state);
  if (open.length === 0) return 'Nothing waiting.';
  const first = Math.min(...open.map((c) => c.deadlineDay));
  return `${open.length} to answer; first deadline ${formatGameTime(first, params.clock.cutoffMinute)}.`;
}

interface Togglable {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
}

function toggleButton(doc: Document, name: string, panel: Togglable): HTMLButtonElement {
  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.textContent = 'Open';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', panel.element.id);
  toggle.setAttribute('aria-label', `Open ${name}`);
  toggle.addEventListener('click', () => {
    panel.setOpen(!panel.open);
    toggle.textContent = panel.open ? 'Close' : 'Open';
    toggle.setAttribute('aria-label', `${panel.open ? 'Close' : 'Open'} ${name}`);
    toggle.setAttribute('aria-expanded', String(panel.open));
  });
  return toggle;
}

export function createDesk(doc: Document, params: Params, actions: DeskActions): Desk {
  const element = doc.createElement('section');
  element.className = 'desk';
  element.setAttribute('aria-label', 'Desk');
  const hud = createHud(doc, params);
  const heading = doc.createElement('h2');
  heading.textContent = 'Stations';
  const list = doc.createElement('ul');
  list.className = 'stations';
  const auth = createAuthPanel(doc, params, actions);
  const settlement = createSettlementPanel(doc, params, actions);
  const disputes = createDisputesPanel(doc, params, actions);
  const merchants = createMerchantsPanel(doc, params, actions);
  const panels: Partial<Record<(typeof STATIONS)[number]['id'], Togglable>> = { authorisation: auth, disputes, settlement };
  const backlogs = { authorisation: doc.createElement('span'), disputes: doc.createElement('span'), settlement: doc.createElement('span') };
  for (const station of STATIONS) {
    const item = doc.createElement('li');
    const name = doc.createElement('strong');
    name.textContent = station.name;
    item.append(name, doc.createTextNode(` · ${station.job} `));
    const panel = panels[station.id];
    if (panel !== undefined && station.id !== 'applications') {
      item.append(backlogs[station.id], doc.createTextNode(' '), toggleButton(doc, station.name, panel));
    } else {
      item.append(doc.createTextNode('No work yet.'));
    }
    list.append(item);
  }
  const books = doc.createElement('li');
  const booksName = doc.createElement('strong');
  booksName.textContent = 'Merchants';
  books.append(booksName, doc.createTextNode(' · Satisfaction, reserves held and reserve settings. '), toggleButton(doc, 'Merchants', merchants));
  list.append(books);
  element.append(hud.element, heading, list, auth.element, disputes.element, settlement.element, merchants.element);
  const set = (el: HTMLElement, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };
  return {
    element,
    update(state) {
      hud.update(state);
      set(backlogs.authorisation, backlogText(authorisationQueue(state).length));
      set(backlogs.disputes, disputesBacklogText(state, params));
      set(backlogs.settlement, settlementBacklogText(state));
      auth.update(state);
      disputes.update(state);
      settlement.update(state);
      merchants.update(state);
    },
  };
}
