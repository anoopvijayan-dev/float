// The 2D desk: the HUD, the list of stations and their work panels, and the books: the merchants
// panel, the ledger (postings by account and by payment, R58) and the event feed (R57). The
// authorisation queue, disputes and settlement open from their stations; merchant applications
// arrive with onboarding. Over the 3D view the same list and panels are shown.

import type { Params } from '../params/params.ts';
import type { Command, CommandPayloads, CommandType } from '../sim/core.ts';
import { disputesQueue } from '../sim/disputes.ts';
import { authorisationQueue } from '../sim/payments.ts';
import { unsettledCaptures } from '../sim/settlement.ts';
import type { GameState } from '../sim/state.ts';
import { createFeedPanel } from './feed.ts';
import { createHud } from './hud.ts';
import { formatGameTime } from './format.ts';
import { createAuthPanel } from './panels/auth.ts';
import { createDisputesPanel } from './panels/disputes.ts';
import { createLedgerPanel } from './panels/ledger.ts';
import { createMerchantsPanel } from './panels/merchants.ts';
import { createSettlementPanel } from './panels/settlement.ts';
import { STATIONS } from './stations.ts';

export interface Desk {
  readonly element: HTMLElement;
  update(state: GameState): void;
  /** Opens a station's work panel and closes the others; false if the station has no panel yet. */
  openStation(id: StationId): boolean;
  closePanels(): void;
  /** Whether the station has a work panel yet. */
  hasPanel(id: StationId): boolean;
  /** The name of the panel open now, or null. */
  openPanel(): string | null;
}

export interface DeskActions {
  readonly command: <T extends CommandType>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
  /** A station's panel was opened from the list, so the 3D view can move the player there (R7). */
  readonly onStationOpen?: (id: StationId) => void;
}

type StationId = (typeof STATIONS)[number]['id'];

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

interface Toggle {
  readonly button: HTMLButtonElement;
  readonly name: string;
  readonly panel: Togglable;
  /** Opens or closes the panel and says so on the button. */
  set(open: boolean): void;
}

function toggleButton(doc: Document, name: string, panel: Togglable, onOpen?: () => void): Toggle {
  const button = doc.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-controls', panel.element.id);
  const set = (open: boolean) => {
    panel.setOpen(open);
    button.textContent = open ? 'Close' : 'Open';
    button.setAttribute('aria-label', `${open ? 'Close' : 'Open'} ${name}`);
    button.setAttribute('aria-expanded', String(open));
  };
  set(false);
  button.addEventListener('click', () => {
    set(!panel.open);
    if (panel.open) onOpen?.();
  });
  return { button, name, panel, set };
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
  const ledger = createLedgerPanel(doc, params);
  const toggles = new Map<StationId | 'merchants' | 'ledger' | 'feed', Toggle>();
  const only = (target: Toggle) => {
    for (const toggle of toggles.values()) if (toggle !== target && toggle.panel.open) toggle.set(false);
  };
  // Following a payment from the feed swaps the feed for the ledger, on that payment.
  const feed = createFeedPanel(doc, params, {
    onFollow: (paymentId) => {
      const target = toggles.get('ledger') as Toggle;
      ledger.showPayment(paymentId);
      only(target);
      if (!target.panel.open) target.set(true);
      ledger.element.tabIndex = -1;
      ledger.element.focus({ preventScroll: true });
    },
  });
  for (const station of STATIONS) {
    const item = doc.createElement('li');
    const name = doc.createElement('strong');
    name.textContent = station.name;
    item.append(name, doc.createTextNode(` · ${station.job} `));
    const panel = panels[station.id];
    if (panel !== undefined && station.id !== 'applications') {
      const toggle = toggleButton(doc, station.name, panel, () => actions.onStationOpen?.(station.id));
      toggles.set(station.id, toggle);
      item.append(backlogs[station.id], doc.createTextNode(' '), toggle.button);
    } else {
      item.append(doc.createTextNode('No work yet.'));
    }
    list.append(item);
  }
  const books = doc.createElement('li');
  const booksName = doc.createElement('strong');
  booksName.textContent = 'Merchants';
  const booksToggle = toggleButton(doc, 'Merchants', merchants);
  toggles.set('merchants', booksToggle);
  books.append(booksName, doc.createTextNode(' · Satisfaction, reserves held and reserve settings. '), booksToggle.button);
  list.append(books);
  const book = (key: 'ledger' | 'feed', name: string, text: string, panel: Togglable) => {
    const item = doc.createElement('li');
    const strong = doc.createElement('strong');
    strong.textContent = name;
    const toggle = toggleButton(doc, name, panel);
    toggles.set(key, toggle);
    item.append(strong, doc.createTextNode(` · ${text} `), toggle.button);
    list.append(item);
  };
  book('ledger', 'Ledger', 'Every posting, by account and by payment.', ledger);
  book('feed', 'Event feed', 'Money that moved without your say, and why.', feed);
  element.append(hud.element, heading, list, auth.element, disputes.element, settlement.element, merchants.element, ledger.element, feed.element);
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
      ledger.update(state);
      feed.update(state);
    },
    openStation(id) {
      const target = toggles.get(id);
      if (target === undefined) return false;
      for (const toggle of toggles.values()) if (toggle !== target && toggle.panel.open) toggle.set(false);
      if (!target.panel.open) {
        target.set(true);
        // Keyboard focus follows the player to the panel (R12); its shortcuts work either way.
        target.panel.element.tabIndex = -1;
        target.panel.element.focus({ preventScroll: true });
      }
      return true;
    },
    hasPanel(id) {
      return toggles.has(id);
    },
    closePanels() {
      for (const toggle of toggles.values()) if (toggle.panel.open) toggle.set(false);
    },
    openPanel() {
      for (const toggle of toggles.values()) if (toggle.panel.open) return toggle.name;
      return null;
    },
  };
}
