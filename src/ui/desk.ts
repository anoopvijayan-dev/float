// The 2D desk: the HUD, the list of stations and their work panels, and the books: the merchants
// panel and the event feed (R57). Hiring, each hire's rules (R48) and the items staff escalate to
// the player (R54) are listed after the books, and, while a station is staffed, the staff board (R55)
// and the staff desks: each hire's queue, rules and recent decisions (R56). Once the growth
// milestone offers the office, a line offers the move until it is made. The authorisation queue, disputes, settlement and the ledger
// (postings by account and by payment, R58) open from their stations, and so do merchant
// applications (R42), unless the build switched onboarding off and merchants arrive pre-approved.
// The list shows each station's backlog, and the merchants panel a day's work against one person's (R44). Over the 3D view the same list and panels are shown. In the compact 3D
// layout (R86) the list waits behind the Stations control, which shows the total waiting, and opens
// as a sheet below the slim bar; picking a station swaps the list for that station's panel, and
// every sheet has its own Close. The layout unit's stylesheet decides what is drawn where.

import type { Params } from '../params/params.ts';
import type { Command, CommandPayloads, CommandType } from '../sim/core.ts';
import { disputesQueue } from '../sim/disputes.ts';
import { prearbQueue, type PrearbCase } from '../sim/prearb.ts';
import { authorisationQueue } from '../sim/payments.ts';
import { openBreaks } from '../sim/recon.ts';
import { unsettledCaptures } from '../sim/settlement.ts';
import type { GameState } from '../sim/state.ts';
import { createFeedPanel } from './feed.ts';
import { createHiringPanel } from './hiring.ts';
import { createHud } from './hud.ts';
import { createIncidentsPanel } from './incident.ts';
import type { LayoutUnit } from './layout.ts';
import { openIncidents } from '../sim/staff/incidents.ts';
import { formatGameTime } from './format.ts';
import { applicationsBacklogText, createApplicationsPanel } from './panels/applications.ts';
import { createAuthPanel } from './panels/auth.ts';
import { createBoardPanel } from './panels/board.ts';
import { createDisputesPanel } from './panels/disputes.ts';
import { createLedgerPanel } from './panels/ledger.ts';
import { createMerchantsPanel } from './panels/merchants.ts';
import { createEscalationsPanel, escalationsBacklogText } from './panels/escalations.ts';
import { createSettlementPanel } from './panels/settlement.ts';
import { createStaffDetailPanel, STAFF_PANEL_NAME } from './panels/staff-detail.ts';
import { createOfficeListItem } from './office.ts';
import { createRulesBuilder } from './rules-builder.ts';
import { onboardingOf } from '../sim/onboarding.ts';
import { STATIONS, backlogTotal, createStationsControl, stationsBacklog } from './stations.ts';

export interface Desk {
  readonly element: HTMLElement;
  /** The Stations control, for the bottom strip; drawn only in the compact 3D layout (R86). */
  readonly stationsControl: HTMLElement;
  update(state: GameState): void;
  /** Opens a station's work panel and closes the others; false if the station has no panel yet. */
  openStation(id: StationId): boolean;
  closePanels(): void;
  /** Whether the station has a work panel yet. */
  hasPanel(id: StationId): boolean;
  /** The name of the panel open now, or null. */
  openPanel(): string | null;
  /** Opens the hiring screen and closes the other panels. */
  openHiring(): void;
  /** Opens the incidents panel and closes the other panels. */
  openIncidents(): void;
  /** Opens the event feed and closes the other panels. */
  openFeed(): void;
  /** Opens the staff board and closes the other panels; false while no station is staffed (R55). */
  openBoard(): boolean;
  /** Opens a member of staff's queue, rules and recent decisions and closes the other panels; false if nobody on staff has that id (R56). */
  openStaff(id: string): boolean;
  /** Folds the full status away, as whenever a game is started or continued (R84). */
  collapseStatus(): void;
}

export interface DeskActions {
  readonly command: <T extends CommandType>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
  /** A station's panel was opened from the list, so the 3D view can move the player there (R7). */
  readonly onStationOpen?: (id: StationId) => void;
  /** A member of staff was picked in the staff desks panel, so in the office the view can move the player to them (R7, R56). */
  readonly onStaffOpen?: (id: string) => void;
  /** The hiring screen opened or closed: game time stops while it is open (R16). */
  readonly onHiringScreen?: (open: boolean) => void;
  /** The rules builder opened or closed: game time stops while it is open (R16). */
  readonly onRulesBuilder?: (open: boolean) => void;
  /** The status's pause control was pressed. */
  readonly onPause?: () => void;
  /** The viewport's layout, which decides how the status shows (R84). */
  readonly layout?: LayoutUnit;
  /** The sound control, at the head of the full status; absent when the build has no sound (R14, R81). */
  readonly soundControl?: HTMLElement;
}

type StationId = (typeof STATIONS)[number]['id'];

export function backlogText(waiting: number): string {
  return waiting === 0 ? 'Nothing waiting.' : `${waiting} waiting.`;
}

/** The settlement station's backlog: whether today's batch has run, and what waits for it. */
export function settlementBacklogText(state: GameState): string {
  const waiting = unsettledCaptures(state).length;
  const captures = `${waiting} capture${waiting === 1 ? '' : 's'}`;
  const open = openBreaks(state).length;
  const breaks = open === 0 ? '' : ` ${open} reconciliation break${open === 1 ? '' : 's'} open.`;
  if (state.settlement.lastRunDay === state.clock.day) return (waiting === 0 ? 'Ran today.' : `Ran today; ${captures} for the next batch.`) + breaks;
  return (waiting === 0 ? 'Not run today; nothing waiting.' : `Not run today; ${captures} waiting.`) + breaks;
}

/** How many incidents wait for a response. */
export function incidentsBacklogText(state: GameState): string {
  const n = openIncidents(state).length;
  return n === 0 ? 'None open.' : `${n} open.`;
}

/** Whether hiring is open yet, and who is on staff. */
export function hiringStatusText(state: GameState): string {
  const n = state.staff.members.length;
  if (state.staff.unlocked === null) return 'Not open yet.';
  return n === 0 ? 'Open: nobody on staff yet.' : `${n === 1 ? '1 person' : `${n} people`} on staff.`;
}

/** The disputes station's backlog: how many chargebacks wait for a response, and the first deadline. */
export function disputesBacklogText(state: GameState, params: Params): string {
  // Chargebacks and pre-arbitration cases waiting for a response (R29), by their own deadlines.
  const open = [...disputesQueue(state).map((c) => c.deadlineDay), ...prearbQueue(state).map((c) => (c.prearb as PrearbCase).deadlineDay)];
  if (open.length === 0) return 'Nothing waiting.';
  const first = Math.min(...open);
  return `${open.length} to answer; first deadline ${formatGameTime(first, params.clock.cutoffMinute)}.`;
}

interface Togglable {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
}

interface Toggle {
  readonly button: HTMLButtonElement;
  /** The Close at the top of the panel, drawn when the panel is a sheet (R86). */
  readonly sheetClose: HTMLButtonElement;
  readonly name: string;
  readonly panel: Togglable;
  /** Opens or closes the panel and says so on the button. */
  set(open: boolean): void;
}

interface ToggleHooks {
  /** The player opened the panel from its button. */
  readonly onOpen?: () => void;
  /** The panel opened or closed, by any route. */
  readonly onSet?: (open: boolean) => void;
  /** The player closed the panel with the Close at its top. */
  readonly onSheetClose?: () => void;
}

/** A sheet's own one-tap Close, named for what it closes (R86). */
function sheetCloseButton(doc: Document, name: string): HTMLButtonElement {
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'sheet-close';
  button.textContent = 'Close';
  button.setAttribute('aria-label', `Close ${name}`);
  return button;
}

function toggleButton(doc: Document, name: string, panel: Togglable, hooks: ToggleHooks = {}): Toggle {
  const button = doc.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-controls', panel.element.id);
  const set = (open: boolean) => {
    panel.setOpen(open);
    button.textContent = open ? 'Close' : 'Open';
    button.setAttribute('aria-label', `${open ? 'Close' : 'Open'} ${name}`);
    button.setAttribute('aria-expanded', String(open));
    hooks.onSet?.(open);
  };
  set(false);
  button.addEventListener('click', () => {
    set(!panel.open);
    if (panel.open) hooks.onOpen?.();
  });
  const sheetClose = sheetCloseButton(doc, name);
  sheetClose.addEventListener('click', () => {
    set(false);
    hooks.onSheetClose?.();
  });
  panel.element.prepend(sheetClose);
  return { button, sheetClose, name, panel, set };
}

export function createDesk(doc: Document, params: Params, actions: DeskActions): Desk {
  const element = doc.createElement('section');
  element.className = 'desk';
  element.setAttribute('aria-label', 'Desk');
  const hud = createHud(doc, params, { onPause: actions.onPause, layout: actions.layout, soundControl: actions.soundControl });
  const heading = doc.createElement('h2');
  heading.textContent = 'Stations';
  const list = doc.createElement('ul');
  list.className = 'stations';
  // The heading and the list, which the compact 3D layout opens as one sheet (R86).
  const stationSheet = doc.createElement('div');
  stationSheet.className = 'station-sheet';
  stationSheet.id = 'station-list';
  const listClose = sheetCloseButton(doc, 'Stations');
  stationSheet.append(listClose, heading, list);
  let listOpen = false;
  const control = createStationsControl(doc, stationSheet.id, () => {
    setListOpen(!listOpen);
    if (listOpen) {
      stationSheet.tabIndex = -1;
      stationSheet.focus({ preventScroll: true });
    }
  });
  const setListOpen = (open: boolean) => {
    listOpen = open;
    element.classList.toggle('list-open', open);
    control.setOpen(open);
  };
  listClose.addEventListener('click', () => {
    setListOpen(false);
    control.element.focus({ preventScroll: true });
  });
  // A panel opened while the list is open takes its place, and focus goes with the player (R7, R86).
  const panelSet = (toggle: () => Toggle | undefined) => (open: boolean) => {
    if (!open || !listOpen) return;
    setListOpen(false);
    const panel = toggle()?.panel.element;
    if (panel === undefined) return;
    panel.tabIndex = -1;
    panel.focus({ preventScroll: true });
  };
  // Closed with its own Close: back to the world, with the Stations control focused.
  const sheetClosed = () => control.element.focus({ preventScroll: true });
  const hooksFor = (key: Parameters<typeof toggles.get>[0], onOpen?: () => void): ToggleHooks => ({
    onOpen,
    onSet: panelSet(() => toggles.get(key)),
    onSheetClose: sheetClosed,
  });
  const auth = createAuthPanel(doc, params, actions);
  const settlement = createSettlementPanel(doc, params, actions);
  const disputes = createDisputesPanel(doc, params, actions);
  const merchants = createMerchantsPanel(doc, params, actions);
  const applications = createApplicationsPanel(doc, params, actions);
  const ledger = createLedgerPanel(doc, params);
  const hiring = createHiringPanel(doc, params, { ...actions, onOpenChange: (open) => actions.onHiringScreen?.(open) });
  const panels: Partial<Record<StationId, Togglable>> = { authorisation: auth, disputes, settlement, applications, ledger };
  // The job stations show their backlog; the ledger has none.
  const backlogs = { authorisation: doc.createElement('span'), disputes: doc.createElement('span'), settlement: doc.createElement('span'), applications: doc.createElement('span') };
  const backlogOf: Partial<Record<StationId, HTMLElement>> = backlogs;
  const rules = createRulesBuilder(doc, params, { ...actions, onOpenChange: (open) => actions.onRulesBuilder?.(open) });
  // An escalation's button opens the station where it is decided, as the list does (R7).
  let openStationFor: (id: StationId) => void = () => {};
  const escalations = createEscalationsPanel(doc, params, { openStation: (id) => openStationFor(id) });
  const board = createBoardPanel(doc, params);
  const staffPanel = createStaffDetailPanel(doc, params, { onPick: (id) => actions.onStaffOpen?.(id) });
  const toggles = new Map<StationId | 'merchants' | 'feed' | 'hiring' | 'rules' | 'escalations' | 'incidents' | 'board' | 'staff', Toggle>();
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
  // A panel opened from another, as the incidents panel opens the rules builder or the hiring screen.
  const show = (key: 'rules' | 'hiring' | 'ledger' | 'incidents' | 'board' | 'feed' | 'staff') => {
    const target = toggles.get(key) as Toggle;
    only(target);
    if (!target.panel.open) target.set(true);
    target.panel.element.tabIndex = -1;
    target.panel.element.focus({ preventScroll: true });
  };
  const incidents = createIncidentsPanel(doc, params, {
    ...actions,
    openRules: (staffId) => {
      rules.selectStaff(staffId);
      show('rules');
    },
    openHiring: () => show('hiring'),
    onFollow: (paymentId) => {
      ledger.showPayment(paymentId);
      show('ledger');
    },
  });
  // Whether the game in play has onboarding on; off, the applications station has nothing to open (R81).
  let onboardingOn = true;
  const applicationsOff = doc.createElement('span');
  applicationsOff.textContent = 'Off in this build: merchants arrive pre-approved.';
  applicationsOff.hidden = true;
  for (const station of STATIONS) {
    const item = doc.createElement('li');
    const name = doc.createElement('strong');
    name.textContent = station.name;
    item.append(name, doc.createTextNode(` · ${station.job} `));
    const panel = panels[station.id];
    if (panel !== undefined) {
      const toggle = toggleButton(doc, station.name, panel, hooksFor(station.id, () => actions.onStationOpen?.(station.id)));
      toggles.set(station.id, toggle);
      const backlog = backlogOf[station.id];
      if (backlog !== undefined) item.append(backlog, doc.createTextNode(' '));
      item.append(toggle.button);
      if (station.id === 'applications') {
        // With onboarding off, the station has nothing to decide (R81).
        item.append(applicationsOff);
      }
    } else {
      item.append(doc.createTextNode('No work yet.'));
    }
    list.append(item);
  }
  const books = doc.createElement('li');
  const booksName = doc.createElement('strong');
  booksName.textContent = 'Merchants';
  const booksToggle = toggleButton(doc, 'Merchants', merchants, hooksFor('merchants'));
  toggles.set('merchants', booksToggle);
  books.append(booksName, doc.createTextNode(' · Satisfaction, reserves held and reserve settings. '), booksToggle.button);
  list.append(books);
  const feedItem = doc.createElement('li');
  const feedName = doc.createElement('strong');
  feedName.textContent = 'Event feed';
  const feedToggle = toggleButton(doc, 'Event feed', feed, hooksFor('feed'));
  toggles.set('feed', feedToggle);
  feedItem.append(feedName, doc.createTextNode(' · Money that moved without your say, and why. '), feedToggle.button);
  list.append(feedItem);
  const hiringItem = doc.createElement('li');
  const hiringName = doc.createElement('strong');
  hiringName.textContent = 'Hiring';
  const hiringStatus = doc.createElement('span');
  const hiringToggle = toggleButton(doc, 'Hiring', hiring, hooksFor('hiring'));
  toggles.set('hiring', hiringToggle);
  hiringItem.append(hiringName, doc.createTextNode(' · Staff to work a station’s queue. '), hiringStatus, doc.createTextNode(' '), hiringToggle.button);
  list.append(hiringItem);
  const rulesItem = doc.createElement('li');
  const rulesName = doc.createElement('strong');
  rulesName.textContent = 'Staff rules';
  const rulesToggle = toggleButton(doc, 'Staff rules', rules, hooksFor('rules'));
  toggles.set('rules', rulesToggle);
  rulesItem.append(rulesName, doc.createTextNode(' · How each hire works their queue, as plain sentences. '), rulesToggle.button);
  list.append(rulesItem);
  const escalationsItem = doc.createElement('li');
  const escalationsName = doc.createElement('strong');
  escalationsName.textContent = 'Escalated to you';
  const escalationsBacklog = doc.createElement('span');
  const escalationsToggle = toggleButton(doc, 'Escalated to you', escalations, hooksFor('escalations'));
  toggles.set('escalations', escalationsToggle);
  escalationsItem.append(escalationsName, doc.createTextNode(' · What your staff handed back, with its deadline. '), escalationsBacklog, doc.createTextNode(' '), escalationsToggle.button);
  list.append(escalationsItem);
  const incidentsItem = doc.createElement('li');
  const incidentsName = doc.createElement('strong');
  incidentsName.textContent = 'Incidents';
  const incidentsBacklog = doc.createElement('span');
  const incidentsToggle = toggleButton(doc, 'Incidents', incidents, hooksFor('incidents'));
  toggles.set('incidents', incidentsToggle);
  incidentsItem.append(incidentsName, doc.createTextNode(' · Staff decisions that cost money, traced, with your responses. '), incidentsBacklog, doc.createTextNode(' '), incidentsToggle.button);
  list.append(incidentsItem);
  // The staff board is offered only while at least one station is staffed (R55).
  const boardItem = doc.createElement('li');
  boardItem.hidden = true;
  const boardName = doc.createElement('strong');
  boardName.textContent = 'Staff board';
  const boardToggle = toggleButton(doc, 'Staff board', board, hooksFor('board'));
  toggles.set('board', boardToggle);
  boardItem.append(boardName, doc.createTextNode(' · Each staffed station’s backlog, work today, decisions by rule, losses and incidents. '), boardToggle.button);
  list.append(boardItem);
  // Each hire's desk: their queue, rules and recent decisions, offered while anyone is on staff (R56).
  const staffItem = doc.createElement('li');
  staffItem.hidden = true;
  const staffName = doc.createElement('strong');
  staffName.textContent = STAFF_PANEL_NAME;
  const staffToggle = toggleButton(doc, STAFF_PANEL_NAME, staffPanel, hooksFor('staff'));
  toggles.set('staff', staffToggle);
  staffItem.append(staffName, doc.createTextNode(' · Each hire’s queue, rules and recent decisions. '), staffToggle.button);
  list.append(staffItem);
  // The move to the office, once the growth milestone offers it (R56).
  const officeItem = createOfficeListItem(doc, actions);
  list.append(officeItem.element);
  element.append(hud.element, stationSheet, auth.element, disputes.element, settlement.element, applications.element, merchants.element, ledger.element, feed.element, hiring.element, rules.element, escalations.element, incidents.element, board.element, staffPanel.element);
  const set = (el: HTMLElement, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };
  const openStation = (id: StationId): boolean => {
    const target = toggles.get(id);
    if (target === undefined || (id === 'applications' && !onboardingOn)) return false;
    for (const toggle of toggles.values()) if (toggle !== target && toggle.panel.open) toggle.set(false);
    if (!target.panel.open) {
      target.set(true);
      // Keyboard focus follows the player to the panel (R12); its shortcuts work either way.
      target.panel.element.tabIndex = -1;
      target.panel.element.focus({ preventScroll: true });
    }
    return true;
  };
  openStationFor = (id) => {
    if (openStation(id)) actions.onStationOpen?.(id);
  };
  // A switch of layout keeps the open panel open with keyboard focus (R88): focus on a control the
  // new layout does not draw moves to the one that does the same job there.
  const drawn = (el: Element) => el.getClientRects().length > 0;
  actions.layout?.onChange(() => {
    const active = doc.activeElement;
    if (active === null || drawn(active)) return;
    for (const toggle of toggles.values()) {
      if (active === toggle.button && drawn(toggle.sheetClose)) toggle.sheetClose.focus({ preventScroll: true });
      if (active === toggle.sheetClose && drawn(toggle.button)) toggle.button.focus({ preventScroll: true });
    }
    // Focus in the list with no panel open: the list opens as a sheet, so focus stays where it was.
    if (stationSheet.contains(active) && !listOpen) {
      setListOpen(true);
      if (!drawn(active)) setListOpen(false);
    }
  });
  return {
    element,
    stationsControl: control.element,
    update(state) {
      hud.update(state);
      control.setTotal(backlogTotal(stationsBacklog(state)));
      set(backlogs.authorisation, backlogText(authorisationQueue(state).length));
      set(backlogs.disputes, disputesBacklogText(state, params));
      set(backlogs.settlement, settlementBacklogText(state));
      set(backlogs.applications, applicationsBacklogText(state, params));
      onboardingOn = onboardingOf(state).enabled;
      if (applicationsOff.hidden !== onboardingOn) {
        applicationsOff.hidden = onboardingOn;
        backlogs.applications.hidden = !onboardingOn;
        const toggle = toggles.get('applications');
        if (toggle !== undefined) {
          toggle.button.hidden = !onboardingOn;
          if (!onboardingOn && toggle.panel.open) toggle.set(false);
        }
      }
      auth.update(state);
      applications.update(state);
      disputes.update(state);
      settlement.update(state);
      merchants.update(state);
      ledger.update(state);
      feed.update(state);
      set(hiringStatus, hiringStatusText(state));
      hiring.update(state);
      rules.update(state);
      set(escalationsBacklog, escalationsBacklogText(state));
      escalations.update(state);
      set(incidentsBacklog, incidentsBacklogText(state));
      incidents.update(state);
      const staffed = state.staff.members.length > 0;
      if (boardItem.hidden === staffed) boardItem.hidden = !staffed;
      if (!staffed && board.open) boardToggle.set(false);
      board.update(state);
      if (staffItem.hidden === staffed) staffItem.hidden = !staffed;
      if (!staffed && staffPanel.open) staffToggle.set(false);
      staffPanel.update(state);
      officeItem.update(state);
    },
    openStation,
    openIncidents() {
      show('incidents');
    },
    openFeed() {
      show('feed');
    },
    openBoard() {
      if (boardItem.hidden) return false;
      show('board');
      return true;
    },
    openStaff(id) {
      if (!staffPanel.select(id)) return false;
      show('staff');
      return true;
    },
    openHiring() {
      only(hiringToggle);
      if (!hiring.open) hiringToggle.set(true);
      hiring.element.tabIndex = -1;
      hiring.element.focus({ preventScroll: true });
    },
    collapseStatus() {
      hud.collapse();
    },
    hasPanel(id) {
      return toggles.has(id) && (id !== 'applications' || onboardingOn);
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
