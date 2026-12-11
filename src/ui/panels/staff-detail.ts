// A member of staff's desk (R56): their queue, their rules and their recent decisions, the panel
// walking up to them in the office opens, and the staff desks panel listed on the desk in either
// presentation. The queue is the station they work: what waits there, what they have worked today
// against their daily capacity, whether the player took it back, and what they escalated that is
// still open. The rules are the ones they work by now, as plain sentences (R48). The decisions are
// their latest, newest first, each with the rule or fallback behind it as it stood and, if it was
// one, the kind of mistake (R49, R50). Text only: nothing from the game is inserted as markup.

import type { Params } from '../../params/params.ts';
import type { StaffMember } from '../../sim/staff/hiring.ts';
import { isBenched } from '../../sim/staff/incidents.ts';
import { MISTAKE_NAMES } from '../../sim/staff/mistakes.ts';
import { stationOpen } from '../../sim/staff/roles.ts';
import { ITEM_WORDS } from '../../sim/staff/rules.ts';
import { openEscalations, stationOf, workedToday, type StaffDecision } from '../../sim/staff/work.ts';
import type { GameState } from '../../sim/state.ts';
import { formatGameTime, formatMoney } from '../format.ts';
import { DONE_WORDS, endSentence, incidentRuleText } from '../incident.ts';
import { rulesInForce } from '../rules-builder.ts';
import { STATIONS } from '../stations.ts';
import { stationBacklog } from './board.ts';

/** How many of a member's decisions the panel lists. */
export const RECENT_DECISIONS = 5;

export const STAFF_PANEL_NAME = 'Staff desks';

export interface StaffDetail {
  readonly id: string;
  readonly name: string;
  /** “Ada Ashcombe, payments analyst”. */
  readonly heading: string;
  readonly about: string;
  readonly queue: readonly string[];
  readonly rules: readonly string[];
  /** Their latest decisions, newest first, at most RECENT_DECISIONS. */
  readonly decisions: readonly string[];
  readonly decisionsSummary: string;
}

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;
const stationName = (id: string) => STATIONS.find((s) => s.id === id)?.name ?? id;

/** One decision as a sentence: when, which item, what they did, by which rule, and any mistake. */
export function decisionText(d: StaffDecision): string {
  const did = DONE_WORDS[d.done] ?? d.done;
  const by = incidentRuleText(d);
  const what = `${formatGameTime(d.day, d.minute)} · ${ITEM_WORDS[d.station]} ${d.itemId}: ${did}${by === null ? '' : `, by ${by}`}`;
  return d.mistake === null ? endSentence(what) : `${endSentence(what)} A mistake: ${MISTAKE_NAMES[d.mistake]}.`;
}

function queueLines(state: GameState, member: StaffMember, params: Params): string[] {
  const station = stationOf(member, params);
  if (station === null || !stationOpen(state, station)) return ['No queue to work: merchants arrive pre-approved in this build.'];
  const lines = [`${stationName(station)}: ${stationBacklog(state, station).text}.`, `Worked today: ${workedToday(state, member.id)} of ${member.capacity}.`];
  if (isBenched(state, member.id)) lines.push('You took their queue back: they work nothing until you give it back.');
  const escalated = openEscalations(state).filter((e) => e.staffId === member.id).length;
  lines.push(`Escalated to you and still open: ${escalated === 0 ? 'none' : escalated}.`);
  return lines;
}

/** A member of staff's queue, rules and recent decisions; null if nobody on staff has that id. */
export function staffDetail(state: GameState, staffId: string, params: Params): StaffDetail | null {
  const member = state.staff.members.find((m) => m.id === staffId);
  if (member === undefined) return null;
  const role = params.staff.roles[member.role];
  const rules = rulesInForce(state, member, params);
  const theirs = state.work.decisions.filter((d) => d.staffId === member.id);
  const recent = theirs.slice(-RECENT_DECISIONS).reverse();
  return {
    id: member.id,
    name: member.name,
    heading: `${member.name}, ${role.name.toLowerCase()}`,
    about: `Skill ${member.skill} of ${params.staff.maxSkill}. Works up to ${count(member.capacity, 'item')} a business day. Paid ${formatMoney(member.salaryPence)} a pay period.`,
    queue: queueLines(state, member, params),
    rules: rules.length === 0 ? ['No rules: they have no queue to work.'] : rules,
    decisions: recent.map(decisionText),
    decisionsSummary: theirs.length === 0 ? 'No decisions yet.' : theirs.length <= RECENT_DECISIONS ? `All ${count(theirs.length, 'decision')}, newest first.` : `The latest ${RECENT_DECISIONS} of ${count(theirs.length, 'decision')}, newest first.`,
  };
}

export interface StaffDetailPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
  /** Shows this member's desk; false if nobody on staff has that id. */
  select(staffId: string): boolean;
  /** The member shown now, or null. */
  readonly selected: string | null;
}

export interface StaffDetailOptions {
  /** The player picked a member of staff in the panel: in the office the view moves them there (R7). */
  readonly onPick?: (staffId: string) => void;
}

export function createStaffDetailPanel(doc: Document, params: Params, options: StaffDetailOptions = {}): StaffDetailPanel {
  const element = doc.createElement('section');
  element.className = 'panel staff-detail';
  element.id = 'panel-staff';
  element.setAttribute('aria-label', STAFF_PANEL_NAME);
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = STAFF_PANEL_NAME;
  const summary = doc.createElement('p');
  summary.className = 'status';
  const picker = doc.createElement('div');
  picker.className = 'actions staff-picker';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Member of staff');
  const body = doc.createElement('div');
  element.append(heading, summary, picker, body);
  let open = false;
  let latest: GameState | null = null;
  let selected: string | null = null;
  let drawnKey = '';

  const paragraph = (text: string) => {
    const p = doc.createElement('p');
    p.textContent = text;
    return p;
  };
  const list = (items: readonly string[]) => {
    const ol = doc.createElement('ol');
    for (const text of items) {
      const li = doc.createElement('li');
      li.textContent = text;
      ol.append(li);
    }
    return ol;
  };
  const section = (title: string, ...children: HTMLElement[]) => {
    const s = doc.createElement('section');
    s.setAttribute('aria-label', title);
    const h = doc.createElement('h4');
    h.textContent = title;
    s.append(h, ...children);
    return s;
  };

  const draw = (state: GameState) => {
    const members = state.staff.members;
    if (selected === null || !members.some((m) => m.id === selected)) selected = members[0]?.id ?? null;
    const detail = selected === null ? null : staffDetail(state, selected, params);
    const key = JSON.stringify([members.map((m) => [m.id, m.name]), detail]);
    if (key === drawnKey) return;
    drawnKey = key;
    summary.textContent = members.length === 0 ? 'Nobody is on staff: each hire gets a desk.' : `${members.length === 1 ? '1 person' : `${members.length} people`} on staff. Pick one to see their queue, rules and recent decisions.`;
    picker.replaceChildren(
      ...members.map((m) => {
        const button = doc.createElement('button');
        button.type = 'button';
        button.textContent = m.name;
        button.setAttribute('aria-pressed', String(m.id === selected));
        button.addEventListener('click', () => {
          selected = m.id;
          if (latest !== null) draw(latest);
          options.onPick?.(m.id);
        });
        return button;
      }),
    );
    if (detail === null) {
      body.replaceChildren();
      return;
    }
    const article = doc.createElement('article');
    article.setAttribute('aria-label', detail.heading);
    const h = doc.createElement('h3');
    h.textContent = detail.heading;
    article.append(
      h,
      paragraph(detail.about),
      section('Queue', ...detail.queue.map(paragraph)),
      section('Rules', list(detail.rules)),
      section('Recent decisions', paragraph(detail.decisionsSummary), ...(detail.decisions.length > 0 ? [list(detail.decisions)] : [])),
    );
    body.replaceChildren(article);
  };

  return {
    element,
    get open() {
      return open;
    },
    get selected() {
      return selected;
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
    select(staffId) {
      if (latest !== null && !latest.staff.members.some((m) => m.id === staffId)) return false;
      selected = staffId;
      if (open && latest !== null) draw(latest);
      return true;
    },
  };
}
