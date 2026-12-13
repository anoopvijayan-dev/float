// The stations: four, one per job, and the ledger (R58), where the books are read. Both
// presentations (the 3D garage and the 2D desk) list these, and the 3D garage gives each a desk.
// In the compact 3D layout the list waits behind a Stations control in the bottom strip, which
// shows the total of the backlogs the list shows (R86). The list shows each station's backlog, and
// the merchants panel a day's work against what one person can clear, which grows with the
// merchants taken on (R44).

import { openBreaks } from '../sim/recon.ts';
import type { Params } from '../params/params.ts';
import { disputesQueue } from '../sim/disputes.ts';
import { prearbQueue } from '../sim/prearb.ts';
import { pendingApplications } from '../sim/onboarding.ts';
import { authorisationQueue } from '../sim/payments.ts';
import { unsettledCaptures } from '../sim/settlement.ts';
import type { GameState } from '../sim/state.ts';
import { openIncidents } from '../sim/staff/incidents.ts';
import { openEscalations } from '../sim/staff/work.ts';

export interface Station {
  readonly id: 'authorisation' | 'disputes' | 'settlement' | 'applications' | 'ledger';
  readonly name: string;
  readonly job: string;
}

export const STATIONS: readonly Station[] = Object.freeze([
  { id: 'authorisation', name: 'Authorisation queue', job: 'Approve, decline or hold payments.' },
  { id: 'disputes', name: 'Disputes', job: 'Accept or fight chargebacks.' },
  { id: 'settlement', name: 'Settlement', job: 'Run the daily settlement batch before the cutoff.' },
  { id: 'applications', name: 'Merchant applications', job: 'Approve or decline merchants who want to take payments.' },
  { id: 'ledger', name: 'Ledger', job: 'Every posting, by account and by payment.' },
]);

/** The work waiting at each place the list shows a backlog for, counted in items of work. */
export interface StationsBacklog {
  /** Payments pending or held for review. */
  readonly authorisation: number;
  /** Chargebacks, and pre-arbitration cases, waiting for a response. */
  readonly disputes: number;
  /** Today's settlement batch: 1 while it is due (not run today, with captures waiting or handed back to you), else 0; plus each reconciliation break open (R34). */
  readonly settlement: number;
  /** Merchant applications waiting for a decision. */
  readonly applications: number;
  /** Incidents waiting for a response. */
  readonly incidents: number;
}

/**
 * The backlogs the station list shows. Items staff escalate are already in these queues (a held
 * payment, an open chargeback, today's batch), so the escalations line is not counted again. The one
 * exception is the day's batch handed back on a day with no captures waiting (refunds or recoveries
 * alone make it due): the escalations line shows it, so it counts as the batch due.
 */
export function stationsBacklog(state: GameState): StationsBacklog {
  const notRun = state.settlement.lastRunDay !== state.clock.day;
  const due = notRun && (unsettledCaptures(state).length > 0 || openEscalations(state).some((e) => e.station === 'settlement'));
  return {
    authorisation: authorisationQueue(state).length,
    disputes: disputesQueue(state).length + prearbQueue(state).length,
    settlement: (due ? 1 : 0) + openBreaks(state).length,
    applications: pendingApplications(state).length,
    incidents: openIncidents(state).length,
  };
}

export function backlogTotal(b: StationsBacklog): number {
  return b.authorisation + b.disputes + b.settlement + b.applications + b.incidents;
}

/**
 * A business day's work as it stands (R44): the payments the merchants trading or starting tomorrow
 * send on an average day, the day's settlement batch, and the chargebacks and applications waiting
 * now. It grows with every merchant taken on.
 */
export function dailyWorkload(state: GameState, params: Params): number {
  const tomorrow = state.clock.day + 1;
  let payments = 0;
  for (const m of state.merchants) if (m.status === 'active' && m.firstPaymentDay <= tomorrow) payments += params.merchants.types[m.type].paymentsPerDay;
  return payments + 1 + disputesQueue(state).length + prearbQueue(state).length + pendingApplications(state).length;
}

/** Whether a day's work is more than one person can clear. */
export function beyondOnePerson(state: GameState, params: Params): boolean {
  return dailyWorkload(state, params) > params.onboarding.onePersonItemsPerDay;
}

/** "A day’s work: about 12 items; one person clears about 30." */
export function workloadText(state: GameState, params: Params): string {
  const work = dailyWorkload(state, params);
  const one = params.onboarding.onePersonItemsPerDay;
  const lead = `A day’s work: about ${work.toLocaleString('en-GB')} items from ${state.merchants.filter((m) => m.status === 'active').length} merchants`;
  return beyondOnePerson(state, params) ? `${lead}, more than the ${one} or so one person can clear: hire help.` : `${lead}; one person clears about ${one}.`;
}

/** "3 waiting", on the Stations control. */
export function stationsCountText(total: number): string {
  return `${total.toLocaleString('en-GB')} waiting`;
}

export const STATIONS_CONTROL_NAME = 'Stations';

export interface StationsControl {
  /** A button for the bottom strip; drawn only in the compact 3D layout. */
  readonly element: HTMLButtonElement;
  setTotal(total: number): void;
  setOpen(open: boolean): void;
}

/** The control that opens the station list as a sheet, with the total waiting (R86). */
export function createStationsControl(doc: Document, listId: string, onToggle: () => void): StationsControl {
  const element = doc.createElement('button');
  element.type = 'button';
  element.className = 'stations-control';
  element.setAttribute('aria-controls', listId);
  const name = doc.createElement('span');
  name.className = 'name';
  name.textContent = STATIONS_CONTROL_NAME;
  const count = doc.createElement('span');
  count.className = 'count';
  element.append(name, doc.createTextNode(' '), count);
  element.addEventListener('click', onToggle);
  let shown = -1;
  const control: StationsControl = {
    element,
    setTotal(total) {
      if (total === shown) return;
      shown = total;
      count.textContent = stationsCountText(total);
      element.classList.toggle('busy', total > 0);
    },
    setOpen(open) {
      element.setAttribute('aria-expanded', String(open));
    },
  };
  control.setTotal(0);
  control.setOpen(false);
  return control;
}
