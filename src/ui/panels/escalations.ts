// Escalated to you (R54): the items staff handed back to the player through an “escalate to me”
// rule or fallback, nearest deadline first. Each says what it is, who escalated it under which rule,
// its deadline and what happens if it is left, with a button to open the station where it is
// decided. Delegating less means more here. Everything is shown as text only.

import type { Params } from '../../params/params.ts';
import { findApplication } from '../../sim/onboarding.ts';
import { findMerchant } from '../../sim/payments.ts';
import { fallbackText, ruleSentence } from '../../sim/staff/rules.ts';
import { openEscalations, type Escalation } from '../../sim/staff/work.ts';
import type { GameState } from '../../sim/state.ts';
import { formatGameTime, formatMoney } from '../format.ts';
import { UI_FORMAT } from '../rules-builder.ts';
import { STATIONS } from '../stations.ts';
import { holderText } from './disputes.ts';
import { findPrearb } from '../../sim/prearb.ts';

export interface EscalationRow {
  readonly id: string;
  readonly station: Escalation['station'];
  readonly title: string;
  readonly why: string;
  readonly deadline: string;
  /** The button that opens the station, and its accessible name. */
  readonly openLabel: string;
}

export interface EscalationsModel {
  readonly summary: string;
  readonly rows: readonly EscalationRow[];
}

const stationName = (id: string) => STATIONS.find((s) => s.id === id)?.name ?? id;

const IF_LEFT: { readonly [S in Escalation['station']]: string } = {
  authorisation: 'left, it is declined as abandoned',
  disputes: 'left unanswered, it is lost by default',
  settlement: 'left unrun, the day’s payouts slip a business day',
  applications: 'left undecided, the applicant withdraws',
};

function itemTitle(state: GameState, e: Escalation): string {
  if (e.station === 'authorisation') {
    const p = state.payments.items.find((x) => x.id === e.itemId);
    return p === undefined ? `Payment ${e.itemId}` : `Payment ${p.id}: ${formatMoney(p.signals.amount)} at ${findMerchant(state, p.merchantId).name}`;
  }
  if (e.station === 'disputes') {
    const pa = findPrearb(state, e.itemId);
    if (pa !== undefined) return `Pre-arbitration ${e.itemId}: ${formatMoney(pa.amount)} on ${pa.id} (${pa.paymentId}) for ${findMerchant(state, pa.merchantId).name}`;
    const c = state.disputes.items.find((x) => x.id === e.itemId);
    return c === undefined ? `Chargeback ${e.itemId}` : `Chargeback ${c.id}: ${formatMoney(c.amount)} on ${c.paymentId} for ${findMerchant(state, c.merchantId).name}`;
  }
  if (e.station === 'applications') {
    const a = findApplication(state, e.itemId);
    return a === undefined ? `Application ${e.itemId}` : `Application ${a.id}: ${a.name}`;
  }
  return `Settlement for Day ${e.day}`;
}

/** The rule or fallback that escalated it, as the sentence it was when it did. */
function ruleText(state: GameState, e: Escalation): string {
  const d = state.work.decisions.find((x) => x.id === e.decisionId);
  if (d === undefined) return '';
  if (d.source.kind === 'rule' && d.rule !== null) return ` by rule ${d.source.index + 1}: “${ruleSentence(d.rule, e.station, UI_FORMAT)}”`;
  if (d.fallback !== null) return ` by the fallback: “${fallbackText(d.fallback.action, e.station, false)}”`;
  return '';
}

export function escalationsModel(state: GameState, params: Params): EscalationsModel {
  const open = openEscalations(state);
  const rows = open.map((e): EscalationRow => {
    const name = stationName(e.station);
    return {
      id: e.id,
      station: e.station,
      title: itemTitle(state, e),
      why: `Escalated to you by ${holderText(e.staffId, state, params)} at ${formatGameTime(e.day, e.minute)}${ruleText(state, e)}`,
      deadline: `Deadline: ${formatGameTime(e.deadlineDay, e.deadlineMinute)}; ${IF_LEFT[e.station]}.`,
      openLabel: `Open ${name} for ${e.itemId}`,
    };
  });
  const summary =
    rows.length === 0
      ? state.staff.members.length === 0
        ? 'Nothing escalated. Once you hire, items an “escalate to me” rule hands back wait here.'
        : 'Nothing escalated to you.'
      : `${rows.length === 1 ? '1 item' : `${rows.length.toLocaleString('en-GB')} items`} your staff handed back to you. Decide each at its station before its deadline.`;
  return { summary, rows };
}

/** The desk's backlog text for the escalations: how many wait, and the first deadline. */
export function escalationsBacklogText(state: GameState): string {
  const open = openEscalations(state);
  if (open.length === 0) return 'Nothing waiting.';
  return `${open.length} waiting; first deadline ${formatGameTime(open[0].deadlineDay, open[0].deadlineMinute)}.`;
}

export interface EscalationsPanelOptions {
  /** Opens the station where the item is decided. */
  readonly openStation: (id: Escalation['station']) => void;
}

export interface EscalationsPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
}

export function createEscalationsPanel(doc: Document, params: Params, options: EscalationsPanelOptions): EscalationsPanel {
  const element = doc.createElement('section');
  element.className = 'panel escalations';
  element.id = 'panel-escalations';
  element.setAttribute('aria-label', 'Escalated to you');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Escalated to you';
  const summary = doc.createElement('p');
  summary.className = 'status';
  const list = doc.createElement('div');
  element.append(heading, summary, list);
  let open = false;
  let latest: GameState | null = null;
  let drawn = '';
  const draw = (state: GameState) => {
    const model = escalationsModel(state, params);
    const key = JSON.stringify(model);
    if (key === drawn) return;
    drawn = key;
    summary.textContent = model.summary;
    list.replaceChildren(
      ...model.rows.map((r) => {
        const article = doc.createElement('article');
        article.className = 'escalation';
        article.setAttribute('aria-label', r.title);
        const h = doc.createElement('h3');
        h.textContent = r.title;
        const why = doc.createElement('p');
        why.textContent = r.why;
        const deadline = doc.createElement('p');
        deadline.textContent = r.deadline;
        const go = doc.createElement('button');
        go.type = 'button';
        go.textContent = `Open ${stationName(r.station)}`;
        go.setAttribute('aria-label', r.openLabel);
        go.addEventListener('click', () => options.openStation(r.station));
        article.append(h, why, deadline, go);
        return article;
      }),
    );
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
      if (open) draw(state);
    },
  };
}
