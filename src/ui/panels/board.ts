// The staff board (R55): while at least one station is staffed, a board shows for each staffed
// station its backlog, the items worked there today, the decisions by rule, the money lost by
// mistake kind and the open incidents. One model draws both the 2D panel, listed on the desk, and
// the board on the garage wall (view3d/board.ts). The figures are read from the game's records:
// backlogs from the queues, decisions from the staff decisions (each records the rule or fallback
// that produced it, as it stood), and losses from the incidents that traced them. Text only.

import type { Params } from '../../params/params.ts';
import { disputesQueue, type StaffHolder } from '../../sim/disputes.ts';
import type { Pence } from '../../sim/money.ts';
import { pendingApplications } from '../../sim/onboarding.ts';
import { authorisationQueue } from '../../sim/payments.ts';
import { unsettledCaptures } from '../../sim/settlement.ts';
import { incidentTotals, isBenched, openIncidents } from '../../sim/staff/incidents.ts';
import { MISTAKE_KINDS, MISTAKE_NAMES, type MistakeKind } from '../../sim/staff/mistakes.ts';
import { fallbackText, ruleSentence } from '../../sim/staff/rules.ts';
import type { StaffDecision } from '../../sim/staff/work.ts';
import type { GameState } from '../../sim/state.ts';
import { formatMoney } from '../format.ts';
import { UI_FORMAT } from '../rules-builder.ts';
import { STATIONS, type Station } from '../stations.ts';
import { holderText } from './disputes.ts';

export type BoardStation = Exclude<Station['id'], 'ledger'>;

/** One rule's or fallback's decisions at a station, for one staff member. */
export interface RuleTally {
  /** `Rule 1`, `Rule 2`… or `Fallback`: what the wall board counts by. */
  readonly short: string;
  readonly label: string;
  readonly decisions: number;
  readonly mistakes: number;
}

/** The money one kind of mistake has lost at a station so far. */
export interface MistakeLoss {
  readonly kind: MistakeKind;
  readonly name: string;
  readonly lost: Pence;
  /** Of `lost`, what came out of your cash. */
  readonly fromCash: Pence;
  /** Margin never earned: no money moved, so it is not in `lost`. */
  readonly forgone: Pence;
}

export interface BoardRow {
  readonly station: BoardStation;
  readonly name: string;
  /** Who works it, in hiring order. */
  readonly staff: string;
  /** Items waiting at the station: payments to decide, chargebacks to answer, or today's batch to run. */
  readonly backlog: number;
  readonly backlogText: string;
  readonly workedToday: number;
  /** Rules in their order and then the fallback, per staff member in hiring order. */
  readonly byRule: readonly RuleTally[];
  /** One per mistake kind, in the order the kinds are named. */
  readonly losses: readonly MistakeLoss[];
  /** Open incidents' ids, newest first. */
  readonly openIncidents: readonly string[];
}

export interface BoardModel {
  readonly rows: readonly BoardRow[];
}

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

/** What waits at a station: payments to decide, chargebacks to answer, or today's batch to run. */
export function stationBacklog(state: GameState, station: BoardStation): { backlog: number; text: string } {
  const waiting = (n: number) => ({ backlog: n, text: n === 0 ? 'nothing waiting' : `${n} waiting` });
  switch (station) {
    case 'authorisation':
      return waiting(authorisationQueue(state).length);
    case 'disputes':
      return waiting(disputesQueue(state).length);
    case 'settlement': {
      const captures = count(unsettledCaptures(state).length, 'capture');
      return state.settlement.lastRunDay === state.clock.day ? { backlog: 0, text: `today’s batch run; ${captures} for the next one` } : { backlog: 1, text: `today’s batch not run; ${captures} waiting` };
    }
    case 'applications':
      return waiting(pendingApplications(state).length);
  }
}

// Decisions never change once made, so each one's sentence is worked out once.
const sources = new WeakMap<StaffDecision, { rank: number; text: string }>();

/** The rule or fallback behind a decision, as the sentence it was when it decided. */
function sourceText(d: StaffDecision): { rank: number; text: string } {
  let source = sources.get(d);
  if (source === undefined) {
    source =
      d.source.kind === 'rule' && d.rule !== null
        ? { rank: d.source.index, text: `rule ${d.source.index + 1}: “${ruleSentence(d.rule, d.station, UI_FORMAT)}”` }
        : { rank: Number.MAX_SAFE_INTEGER, text: `the fallback: “${fallbackText(d.fallback?.action ?? d.intended, d.station, true)}”` };
    sources.set(d, source);
  }
  return source;
}

function tallies(state: GameState, decisions: readonly StaffDecision[]): RuleTally[] {
  const order = [...state.staff.members, ...state.staff.former].map((m) => m.id);
  const rankOf = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
  const groups = new Map<string, { staff: string; rank: number; seen: number; short: string; label: string; decisions: number; mistakes: number }>();
  for (const d of decisions) {
    const source = sourceText(d);
    const key = `${d.staffId}\u0000${source.text}`;
    let group = groups.get(key);
    if (group === undefined) {
      group = { staff: d.staffId, rank: source.rank, seen: groups.size, short: source.rank === Number.MAX_SAFE_INTEGER ? 'Fallback' : `Rule ${source.rank + 1}`, label: `${holderText(d.staffId, state)}, ${source.text}`, decisions: 0, mistakes: 0 };
      groups.set(key, group);
    }
    group.decisions += 1;
    if (d.mistake !== null) group.mistakes += 1;
  }
  return [...groups.values()]
    .sort((a, b) => rankOf(a.staff) - rankOf(b.staff) || a.rank - b.rank || a.seen - b.seen)
    .map((g) => ({ short: g.short, label: g.label, decisions: g.decisions, mistakes: g.mistakes }));
}

function lossesAt(state: GameState, station: BoardStation): MistakeLoss[] {
  const incidents = state.incidents.items.filter((i) => i.station === station);
  return MISTAKE_KINDS.map((kind) => {
    let lost = 0;
    let fromCash = 0;
    let forgone = 0;
    for (const i of incidents) {
      if (i.mistake !== kind) continue;
      const t = incidentTotals(i);
      lost += t.lost;
      fromCash += t.fromCash;
      forgone += t.forgone;
    }
    return { kind, name: MISTAKE_NAMES[kind], lost, fromCash, forgone };
  });
}

/** The board, or null while no station is staffed and there is nothing to offer. */
export function boardModel(state: GameState, params: Params): BoardModel | null {
  const members = state.staff.members;
  if (members.length === 0) return null;
  const open = openIncidents(state);
  const rows: BoardRow[] = [];
  for (const station of STATIONS) {
    if (station.id === 'ledger') continue;
    const id = station.id;
    const here = members.filter((m) => params.staff.roles[m.role].station === id);
    if (here.length === 0) continue;
    const decisions = state.work.decisions.filter((d) => d.station === id);
    const { backlog, text } = stationBacklog(state, id);
    rows.push({
      station: id,
      name: station.name,
      staff: here.map((m) => `${holderText(m.id as StaffHolder, state, params)}${isBenched(state, m.id) ? ', queue taken back' : ''}`).join(', '),
      backlog,
      backlogText: text,
      workedToday: decisions.filter((d) => d.day === state.clock.day).length,
      byRule: tallies(state, decisions),
      losses: lossesAt(state, id),
      openIncidents: open.filter((i) => i.station === id).map((i) => i.id),
    });
  }
  return { rows };
}

function lossText(l: MistakeLoss): string {
  const extras: string[] = [];
  if (l.fromCash > 0) extras.push(`${formatMoney(l.fromCash)} from your cash`);
  if (l.forgone > 0) extras.push(`${formatMoney(l.forgone)} of margin forgone`);
  return `${l.name} ${formatMoney(l.lost)}${extras.length > 0 ? ` (${extras.join('; ')})` : ''}`;
}

/** A row as plain sentences, one per figure. */
export function boardRowLines(row: BoardRow): string[] {
  const rules = row.byRule.length === 0 ? 'none yet' : row.byRule.map((t) => `${t.label}: ${count(t.decisions, 'decision')}, ${count(t.mistakes, 'mistake')}`).join('; ');
  const incidents = row.openIncidents.length === 0 ? 'none' : `${row.openIncidents.length} (${row.openIncidents.join(', ')})`;
  return [
    `Staffed by ${row.staff}.`,
    `Backlog: ${row.backlogText}.`,
    `Worked today: ${count(row.workedToday, 'item')}.`,
    `Decisions by rule: ${rules}.`,
    `Money lost by mistake kind: ${row.losses.map(lossText).join('; ')}.`,
    `Open incidents: ${incidents}.`,
  ];
}

export interface BoardPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
}

export function createBoardPanel(doc: Document, params: Params): BoardPanel {
  const element = doc.createElement('section');
  element.className = 'panel board';
  element.id = 'panel-board';
  element.setAttribute('aria-label', 'Staff board');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Staff board';
  const summary = doc.createElement('p');
  summary.className = 'status';
  const body = doc.createElement('div');
  element.append(heading, summary, body);
  let open = false;
  let latest: GameState | null = null;
  let drawnKey = '';
  const draw = (state: GameState) => {
    const model = boardModel(state, params);
    const rows = model?.rows ?? [];
    const lines = rows.map((r) => [r.name, ...boardRowLines(r)]);
    const key = JSON.stringify(lines);
    if (key === drawnKey) return;
    drawnKey = key;
    summary.textContent = model === null ? 'Nobody is on staff: the board fills in once you hire.' : `${count(rows.length, 'staffed station')}. Losses are what each kind of mistake has cost so far.`;
    body.replaceChildren(
      ...lines.map(([name, ...sentences]) => {
        const article = doc.createElement('article');
        article.setAttribute('aria-label', name);
        const h = doc.createElement('h3');
        h.textContent = name;
        article.append(h);
        for (const sentence of sentences) {
          const p = doc.createElement('p');
          p.textContent = sentence;
          article.append(p);
        }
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
