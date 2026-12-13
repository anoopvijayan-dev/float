// Incidents (R53): when a staff decision costs money, the incident traces the cost to the decision,
// the staff member, the rule or slip behind it, and the ledger postings, and offers the responses:
// edit the rule, coach them, move them to another station, take the queue back, hire more help, or
// let them go. The panel lists open incidents first, newest first, then the closed ones. A notice
// tells the player when a new incident is raised, without stopping play; it opens the panel on tap.
// Everything is shown as text only.

import type { Params } from '../params/params.ts';
import { decisionOutlook, findMerchant } from '../sim/payments.ts';
import { findApplication } from '../sim/onboarding.ts';
import type { PrearbCase } from '../sim/prearb.ts';
import { coachError, incidentTotals, isBenched, moveTargets, openIncidents, type Incident, type IncidentCost, type IncidentResponseKind } from '../sim/staff/incidents.ts';
import { MISTAKE_NAMES } from '../sim/staff/mistakes.ts';
import { actionText, fallbackText, ruleSentence, type RuleStation } from '../sim/staff/rules.ts';
import type { StaffDecision } from '../sim/staff/work.ts';
import type { Command, CommandPayloads } from '../sim/core.ts';
import type { GameState } from '../sim/state.ts';
import { formatGameTime, formatMoney, formatPercent } from './format.ts';
import { holderText } from './panels/disputes.ts';
import { accountLabel, lineText } from './panels/ledger.ts';
import { UI_FORMAT } from './rules-builder.ts';
import { STATIONS } from './stations.ts';

const stationName = (id: string) => STATIONS.find((s) => s.id === id)?.name ?? id;
const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

/** Ends a sentence with a full stop, unless it already ends with a quoted sentence's own. */
export const endSentence = (text: string) => (text.endsWith('.”') ? text : `${text}.`);

/** What the staff member did, in words. */
export const DONE_WORDS: Readonly<Record<string, string>> = { approve: 'approved it', decline: 'declined it', accept: 'accepted it', fight: 'fought it', run: 'ran it', skip: 'left it unrun', runOverBreak: 'ran it over an unresolved reconciliation break', escalate: 'escalated it' };

/** The rule or fallback behind the incident, as the sentence it was when it decided. */
export function incidentRuleText(incident: Pick<Incident, 'source' | 'rule' | 'fallback' | 'station'>): string | null {
  if (incident.source?.kind === 'rule' && incident.rule !== null) return `rule ${incident.source.index + 1}: “${ruleSentence(incident.rule, incident.station, UI_FORMAT)}”`;
  if (incident.fallback !== null) return `the fallback: “${fallbackText(incident.fallback.action, incident.station, true)}”`;
  return null;
}

/** Why the decision was a mistake of its kind: the rule that did what it said, the slip, or the wrong call. */
export function mistakeText(incident: Incident, decision: StaffDecision | undefined): string {
  const rule = incidentRuleText(incident);
  if (decision === undefined) return 'A slip: nobody worked it before its deadline, so it was lost by default.';
  const did = DONE_WORDS[decision.done] ?? decision.done;
  switch (incident.mistake) {
    case 'yourRule':
      return `Your rule: ${rule ?? 'the rule'} did what it said, and that cost money.`;
    case 'slip':
      return `A slip: ${rule ?? 'the rule'} said to ${actionText(incident.station, decision.intended)}; they ${did} instead, at a ${formatPercent(decision.errorBps)} slip rate${decision.queue > decision.capacity ? ` with ${count(decision.queue, 'item')} in a queue they can work ${decision.capacity} of a day` : ''}.`;
    case 'judgement':
      return `Judgement: left to their judgement by ${rule ?? 'the fallback'}, they ${did}, a wrong call (${formatPercent(decision.errorBps)} of their calls are wrong at their skill).`;
  }
}

/**
 * The pre-arbitration case a chargeback cost came from (R29), when the cost is the case's: a case
 * lost by default or accepted, on a chargeback whose first fight was won. Null for the chargeback's own.
 */
function caseOfCost(state: GameState, cost: IncidentCost): PrearbCase | null {
  const result = cost.cause === 'deadlineMissed' ? 'lostByDefault' : cost.cause === 'chargebackAccepted' ? 'accepted' : null;
  if (result === null || cost.chargebackId === null) return null;
  const pa = state.disputes.items.find((c) => c.id === cost.chargebackId)?.prearb;
  return pa !== undefined && pa.outcome?.result === result ? pa : null;
}

/** One cost, in words: what happened and what it cost. */
export function costText(state: GameState, cost: IncidentCost, params: Params): string {
  const merchant = (id: string) => findMerchant(state, id).name;
  const payment = cost.paymentId === null ? undefined : state.payments.items.find((p) => p.id === cost.paymentId);
  const at = payment === undefined ? '' : ` at ${merchant(payment.merchantId)}`;
  const fromCash = cost.fromCash === null ? '' : cost.fromCash === cost.amount ? ' All of it is out of your cash so far.' : ` ${formatMoney(cost.fromCash)} of it is out of your cash; the merchant’s funds covered the rest.`;
  const pa = caseOfCost(state, cost);
  if (pa !== null) {
    const what = `Pre-arbitration case ${pa.id} on ${cost.chargebackId} (${cost.paymentId}${at}), a chargeback won on the first fight,`;
    return cost.cause === 'deadlineMissed'
      ? `${what} was lost by default: deadline missed. ${formatMoney(cost.amount)} lost, the amount and the pre-arbitration fee.${fromCash}`
      : `${what} was accepted though a final fight was worth more on average: ${formatMoney(cost.amount)} lost, the amount alone.${fromCash}`;
  }
  switch (cost.cause) {
    case 'chargedBack':
      return `${cost.paymentId}${at} was charged back (${cost.chargebackId}): ${formatMoney(cost.amount)}, the amount and the chargeback fee, left your cash on ${formatGameTime(cost.day, cost.minute)}.${fromCash}`;
    case 'falseDecline': {
      const penalty = params.merchants.falseDeclinePenalty;
      const margin = payment === undefined ? cost.amount : decisionOutlook(payment, findMerchant(state, payment.merchantId), params).approveEarns;
      return `${cost.paymentId}${at} was genuine: declining it forwent ${formatMoney(margin)} of margin, and the merchant lost ${count(penalty, 'satisfaction point')}. No money moved.`;
    }
    case 'chargebackAccepted':
      return `${cost.chargebackId} on ${cost.paymentId}${at} was accepted though the merchant’s evidence would likely have won it: ${formatMoney(cost.amount)} lost.${fromCash}`;
    case 'deadlineMissed':
      return `${cost.chargebackId} on ${cost.paymentId}${at} was lost by default: deadline missed. ${formatMoney(cost.amount)} lost.${fromCash}`;
    case 'soundDeclined': {
      const d = state.work.decisions.find((x) => x.id === cost.decisionId);
      const a = d === undefined ? undefined : findApplication(state, d.itemId);
      const who = a === undefined ? 'The application' : `${a.id} from ${a.name}`;
      return `${who} was sound: declining it forwent ${formatMoney(cost.amount)} of margin, a month of its expected volume. No money moved.`;
    }
    case 'unsoundApproved': {
      const d = state.work.decisions.find((x) => x.id === cost.decisionId);
      const a = d === undefined ? undefined : findApplication(state, d.itemId);
      const from = a === undefined ? 'an application' : a.id;
      return `${cost.chargebackId} on ${cost.paymentId}${at}, the merchant approved from ${from} though it was not sound: ${formatMoney(cost.amount)}, the amount and the chargeback fee, left your cash on ${formatGameTime(cost.day, cost.minute)}.${fromCash}`;
    }
    case 'paidOverBreak':
      return `Day ${cost.settlementDay}’s batch was run over an unresolved reconciliation break on ${cost.paymentId}${at}: the payout was released on the ledger’s figure, so the ${formatMoney(cost.amount)} difference the network’s report shows was written off from your cash on ${formatGameTime(cost.day, cost.minute)}.${fromCash}`;
    case 'payoutsDelayed':
      return `Day ${cost.settlementDay}’s batch was left unrun, so ${formatMoney(cost.amount)} of payouts are paid a business day late and each merchant lost ${count(params.merchants.latePayoutPenalty, 'satisfaction point')}. No money has moved yet.`;
  }
}

export interface PostingView {
  readonly id: string;
  readonly text: string;
  readonly lines: readonly string[];
}

export interface CostView {
  readonly text: string;
  readonly postings: readonly PostingView[];
  readonly paymentId: string | null;
}

export interface ResponseView {
  readonly response: IncidentResponseKind;
  readonly label: string;
  /** For a move: the station to move to. */
  readonly station?: RuleStation;
  /** Why it cannot be given now, or null. */
  readonly disabled: string | null;
}

export interface IncidentView {
  readonly id: string;
  readonly open: boolean;
  readonly title: string;
  readonly decision: string;
  readonly mistake: string;
  readonly costs: readonly CostView[];
  readonly total: string;
  readonly responses: readonly ResponseView[];
  /** How it was closed, for a closed incident. */
  readonly closed: string | null;
  readonly staffId: string;
}

export interface IncidentsModel {
  readonly summary: string;
  readonly incidents: readonly IncidentView[];
  /** Staff whose queue the player took back, who can be given it again. */
  readonly benched: readonly { readonly staffId: string; readonly text: string }[];
}

/** What the incident has cost so far, in one line. */
export function totalText(incident: Incident): string {
  const t = incidentTotals(incident);
  const parts: string[] = [];
  if (t.lost > 0) parts.push(`${formatMoney(t.lost)} lost (${formatMoney(t.fromCash)} from your cash)`);
  if (t.forgone > 0) parts.push(`${formatMoney(t.forgone)} of margin forgone`);
  if (t.delayed > 0) parts.push(`${formatMoney(t.delayed)} of payouts delayed`);
  return `Cost so far: ${parts.join('; ') || 'nothing yet'}.`;
}

const RESPONSE_TEXT: Readonly<Record<IncidentResponseKind, string>> = {
  editRule: 'You chose to edit their rules.',
  coach: 'You had them coached.',
  move: 'You moved them to another station.',
  takeBack: 'You took their queue back.',
  hire: 'You chose to hire more help.',
  letGo: 'You let them go.',
};

function incidentView(state: GameState, incident: Incident, params: Params): IncidentView {
  const who = holderText(incident.staffId, state, params);
  const first = incident.costs[0];
  const decision = first.decisionId === null ? undefined : state.work.decisions.find((d) => d.id === first.decisionId);
  const n = incident.costs.length;
  const title = `${incident.id}: ${MISTAKE_NAMES[incident.mistake]} at ${stationName(incident.station)}, ${who}${n > 1 ? ` (${count(n, 'cost')})` : ''}`;
  const decided =
    decision === undefined
      ? `${who} held it.`
      : endSentence(`Decided by ${who} at ${formatGameTime(decision.day, decision.minute)}${incidentRuleText(incident) === null ? ', using their judgement' : ` under ${incidentRuleText(incident)}`}`);
  const postingsById = new Map(state.ledger.postings.map((p) => [p.id, p]));
  const costs = incident.costs.map(
    (cost): CostView => ({
      text: costText(state, cost, params),
      paymentId: cost.paymentId,
      postings: cost.postingIds.flatMap((id) => {
        const p = postingsById.get(id);
        if (p === undefined) return [];
        return [{ id: p.id, text: `Posting ${p.id}, ${formatGameTime(p.day, p.minute)}: ${p.memo}`, lines: p.lines.map((l) => `${accountLabel(state, l.account)}: ${lineText(l.amount)}`) }];
      }),
    }),
  );
  const member = state.staff.members.find((m) => m.id === incident.staffId);
  const open = incident.status === 'open';
  const responses: ResponseView[] = [];
  if (open && member !== undefined) {
    responses.push({ response: 'editRule', label: `Edit ${member.name}’s rules`, disabled: null });
    responses.push({ response: 'coach', label: `Coach ${member.name} (${formatMoney(params.incidents.coachCostPence)}, skill +1 in ${count(params.incidents.coachDays, 'business day')})`, disabled: coachError(state, member, params) });
    for (const station of moveTargets(state, member, params)) responses.push({ response: 'move', station, label: `Move ${member.name} to ${stationName(station)}`, disabled: null });
    responses.push({ response: 'takeBack', label: `Take ${stationName(params.staff.roles[member.role].station)} back from ${member.name}`, disabled: isBenched(state, member.id) ? 'You already took it back.' : null });
    responses.push({ response: 'hire', label: 'Hire more help', disabled: null });
    responses.push({ response: 'letGo', label: `Let ${member.name} go`, disabled: null });
  }
  const closed = incident.response === null ? null : `Closed on ${formatGameTime(incident.response.day, incident.response.minute)}. ${RESPONSE_TEXT[incident.response.kind]}`;
  return { id: incident.id, open, title, decision: decided, mistake: mistakeText(incident, decision), costs, total: totalText(incident), responses, closed, staffId: incident.staffId };
}

export function incidentsModel(state: GameState, params: Params): IncidentsModel {
  const open = openIncidents(state);
  const closed = state.incidents.items.filter((i) => i.status !== 'open').reverse();
  const incidents = [...open, ...closed].map((i) => incidentView(state, i, params));
  const summary =
    open.length === 0
      ? state.incidents.items.length === 0
        ? 'No incidents. When a staff decision costs money, it is traced here with the rule or slip behind it.'
        : 'No open incidents.'
      : `${count(open.length, 'open incident')}. Each traces a cost to the decision, the staff member, the rule or slip behind it and the postings. Respond to close it.`;
  const benched = state.incidents.benched.map((id) => {
    const m = state.staff.members.find((x) => x.id === id);
    return { staffId: id, text: m === undefined ? id : `You took back ${stationName(params.staff.roles[m.role].station)} from ${m.name}.` };
  });
  return { summary, incidents, benched };
}

/** The notice for the newest open incident: what it cost and who made it. */
export function incidentNoticeText(state: GameState, params: Params): string | null {
  const open = openIncidents(state);
  if (open.length === 0) return null;
  const newest = open[0];
  const others = open.length - 1;
  const cost = costText(state, newest.costs[newest.costs.length - 1], params);
  return `${holderText(newest.staffId, state, params)}: ${MISTAKE_NAMES[newest.mistake]}. ${cost}${others > 0 ? ` (${count(others, 'more open incident')}.)` : ''}`;
}

type IncidentCommandType = 'respondToIncident' | 'giveQueueBack';

export interface IncidentActions {
  readonly command: <T extends IncidentCommandType>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
  /** Opens the rules builder on a staff member. */
  readonly openRules?: (staffId: string) => void;
  /** Opens the hiring screen. */
  readonly openHiring?: () => void;
  /** Follows a payment in the ledger view. */
  readonly onFollow?: (paymentId: string) => void;
}

export interface IncidentsPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
}

/** How long after a tap on a response a second tap counts as part of a double tap, in ms. */
export const DOUBLE_TAP_MS = 500;
/** How far, in CSS px each way, a second tap can land from the first and still be part of the double tap. */
export const DOUBLE_TAP_SLOP_PX = 24;

export function createIncidentsPanel(doc: Document, params: Params, actions: IncidentActions): IncidentsPanel {
  const element = doc.createElement('section');
  element.className = 'panel incidents';
  element.id = 'panel-incidents';
  element.setAttribute('aria-label', 'Incidents');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Incidents';
  const summary = doc.createElement('p');
  summary.className = 'status';
  const body = doc.createElement('div');
  element.append(heading, summary, body);
  // Each button makes its command once, when it is drawn, so a double tap applies once (R21).
  // A response closes the incident and the panel draws again, so the second tap of a double tap can
  // land on whatever has moved under the finger (a Follow button, another response). For a moment
  // after a tap on a response, a further tap or click on the same spot, other than on that same button,
  // is dropped; taps elsewhere and keys act as usual.
  let pressed: { readonly button: HTMLElement; readonly until: number; readonly x: number; readonly y: number } | null = null;
  doc.addEventListener(
    'click',
    (event) => {
      if (pressed === null || event.detail === 0) return;
      if (event.timeStamp >= pressed.until) {
        pressed = null;
        return;
      }
      if (event.target === pressed.button) return;
      if (Math.abs(event.clientX - pressed.x) > DOUBLE_TAP_SLOP_PX || Math.abs(event.clientY - pressed.y) > DOUBLE_TAP_SLOP_PX) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { capture: true },
  );
  /** Runs `act` for a tap on `button`, guarding the double tap's second tap. */
  const onTap = (button: HTMLElement, act: () => void) =>
    button.addEventListener('click', (event) => {
      if (event.detail > 0) pressed = { button, until: event.timeStamp + DOUBLE_TAP_MS, x: event.clientX, y: event.clientY };
      act();
    });

  let open = false;
  let latest: GameState | null = null;
  let drawn: GameState | null = null;
  const draw = (state: GameState) => {
    drawn = state;
    const model = incidentsModel(state, params);
    summary.textContent = model.summary;
    const nodes: HTMLElement[] = [];
    for (const b of model.benched) {
      const p = doc.createElement('p');
      p.textContent = `${b.text} `;
      const give = doc.createElement('button');
      give.type = 'button';
      give.textContent = 'Give it back';
      const command = actions.command('giveQueueBack', { staffId: b.staffId });
      onTap(give, () => actions.dispatch(command));
      p.append(give);
      nodes.push(p);
    }
    const list = doc.createElement('ol');
    list.className = 'incident-list';
    for (const view of model.incidents) {
      const li = doc.createElement('li');
      const article = doc.createElement('article');
      article.setAttribute('aria-label', view.title);
      const h = doc.createElement('h3');
      h.textContent = `${view.open ? 'Open' : 'Closed'} · ${view.title}`;
      const decision = doc.createElement('p');
      decision.textContent = view.decision;
      const mistake = doc.createElement('p');
      mistake.textContent = view.mistake;
      article.append(h, decision, mistake);
      const costs = doc.createElement('ul');
      costs.setAttribute('aria-label', 'Costs');
      for (const cost of view.costs) {
        const item = doc.createElement('li');
        const text = doc.createElement('p');
        text.textContent = cost.text;
        item.append(text);
        for (const posting of cost.postings) {
          const p = doc.createElement('p');
          p.className = 'posting';
          p.textContent = `${posting.text}. ${posting.lines.join('; ')}.`;
          item.append(p);
        }
        if (cost.paymentId !== null && actions.onFollow !== undefined) {
          const follow = doc.createElement('button');
          follow.type = 'button';
          follow.textContent = `Follow ${cost.paymentId} in the ledger`;
          const id = cost.paymentId;
          follow.addEventListener('click', () => actions.onFollow?.(id));
          item.append(follow);
        }
        costs.append(item);
      }
      const total = doc.createElement('p');
      total.textContent = view.total;
      article.append(costs, total);
      if (view.closed !== null) {
        const closed = doc.createElement('p');
        closed.textContent = view.closed;
        article.append(closed);
      }
      if (view.responses.length > 0) {
        const group = doc.createElement('div');
        group.className = 'actions';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', `Respond to ${view.id}`);
        for (const r of view.responses) {
          const button = doc.createElement('button');
          button.type = 'button';
          button.textContent = r.label;
          if (r.disabled !== null) {
            button.disabled = true;
            button.title = r.disabled;
          }
          const payload = r.station === undefined ? { incidentId: view.id, response: r.response } : { incidentId: view.id, response: r.response, station: r.station };
          const command = actions.command('respondToIncident', payload);
          onTap(button, () => {
            actions.dispatch(command);
            if (r.response === 'editRule') actions.openRules?.(view.staffId);
            if (r.response === 'hire') actions.openHiring?.();
          });
          group.append(button);
        }
        article.append(group);
      }
      li.append(article);
      list.append(li);
    }
    if (model.incidents.length > 0) nodes.push(list);
    body.replaceChildren(...nodes);
  };
  const changed = (state: GameState) =>
    drawn === null || drawn.incidents !== state.incidents || drawn.staff !== state.staff || drawn.ledger !== state.ledger || drawn.work.decisions !== state.work.decisions;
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
      if (open && changed(state)) draw(state);
    },
  };
}

export const INCIDENT_NOTICE_HEADING = 'A staff decision cost money';

export interface IncidentNotice {
  readonly element: HTMLElement;
  update(state: GameState): void;
}

/**
 * The notice the game raises with a new incident: a polite status that never stops play or takes
 * focus. It shows the newest open incident and opens the incidents panel on tap; Later hides it
 * until the next incident is raised.
 */
export function createIncidentNotice(doc: Document, params: Params, actions: { readonly openIncidents: () => void }): IncidentNotice {
  const element = doc.createElement('aside');
  element.className = 'incident-notice';
  element.hidden = true;
  element.setAttribute('aria-labelledby', 'incident-notice-heading');
  const live = doc.createElement('div');
  live.setAttribute('role', 'status');
  const heading = doc.createElement('h2');
  heading.id = 'incident-notice-heading';
  heading.textContent = INCIDENT_NOTICE_HEADING;
  const body = doc.createElement('p');
  live.append(heading, body);
  const view = doc.createElement('button');
  view.type = 'button';
  view.textContent = 'Open incidents';
  const later = doc.createElement('button');
  later.type = 'button';
  later.textContent = 'Later';
  const buttons = doc.createElement('div');
  buttons.className = 'actions';
  buttons.append(view, later);
  element.append(live, buttons);
  // The newest incident the player has seen or put off; the notice comes back with a newer one.
  let seen = 0;
  let newest = 0;
  const hide = () => {
    seen = newest;
    element.hidden = true;
  };
  view.addEventListener('click', () => {
    hide();
    actions.openIncidents();
  });
  later.addEventListener('click', hide);
  return {
    element,
    update(state) {
      newest = state.incidents.nextId - 1;
      const text = state.bank.runEnd === null ? incidentNoticeText(state, params) : null;
      if (text === null || newest <= seen) {
        element.hidden = true;
        return;
      }
      if (body.textContent !== text) body.textContent = text;
      element.hidden = false;
    },
  };
}
