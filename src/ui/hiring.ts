// The hiring screen and the first-hire prompt (R45, R47). Until hiring unlocks the screen says what
// unlocks it. Once it has, it lists each role with the station it works and its slate of fictional
// candidates, each with a skill level, a salary for each pay period and a daily capacity, and a
// button to hire them; then the staff already hired, at their desks, and the next payday. Game time
// stops while the screen is open (R16): the desk tells the shell when it opens and closes. The
// prompt is a non-modal card, as the tutorial's, that the game raises when hiring unlocks: it opens
// the screen or is put off until later. Everything is shown as text only.

import { STAFF_ROLES, type Params, type StaffRole } from '../params/params.ts';
import type { Command, CommandPayloads } from '../sim/core.ts';
import { roleOpen } from '../sim/staff/roles.ts';
import { CORE_JOBS, type Candidate, type CoreJob, type StaffMember } from '../sim/staff/hiring.ts';
import { isPayday, payLines } from '../sim/staff/payroll.ts';
import type { GameState } from '../sim/state.ts';
import { formatGameTime, formatMoney } from './format.ts';
import { STATIONS } from './stations.ts';

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

const JOB_NAMES: { readonly [J in CoreJob]: string } = { reviewPayment: 'review a payment', respondChargeback: 'respond to a chargeback', runSettlement: 'run a settlement' };

export interface CandidateView {
  readonly id: string;
  readonly name: string;
  readonly skill: string;
  readonly salary: string;
  readonly capacity: string;
  /** The hire button's accessible name. */
  readonly hireLabel: string;
}

export interface RoleView {
  readonly role: StaffRole;
  readonly name: string;
  readonly station: string;
  /** Null while the role can be hired; otherwise why not. */
  readonly closed: string | null;
  readonly candidates: readonly CandidateView[];
}

export interface HiringModel {
  readonly unlocked: boolean;
  readonly status: string;
  readonly roles: readonly RoleView[];
  readonly staff: readonly string[];
  readonly payday: string;
}

const stationName = (role: StaffRole, params: Params) => STATIONS.find((s) => s.id === params.staff.roles[role].station)?.name ?? params.staff.roles[role].station;

export const skillText = (skill: number, params: Params) => `Skill ${skill} of ${params.staff.maxSkill}`;

export const salaryText = (pence: number, params: Params) => `${formatMoney(pence)} a pay period (every ${count(params.staff.payPeriodDays, 'business day')})`;

export const capacityText = (items: number) => `${count(items, 'item')} a business day`;

function candidateView(c: Candidate, params: Params): CandidateView {
  return {
    id: c.id,
    name: c.name,
    skill: skillText(c.skill, params),
    salary: salaryText(c.salaryPence, params),
    capacity: capacityText(c.capacity),
    hireLabel: `Hire ${c.name} as ${params.staff.roles[c.role].name.toLowerCase()}`,
  };
}

function staffText(m: StaffMember, params: Params): string {
  const role = params.staff.roles[m.role].name;
  return `${m.name}, ${role.toLowerCase()} at the ${stationName(m.role, params)} desk since Day ${m.hiredDay}: ${skillText(m.skill, params).toLowerCase()}, ${capacityText(m.capacity)}, ${salaryText(m.salaryPence, params)}.`;
}

/** The next payday on or after today, and what it would pay the staff on the books now. */
export function paydayText(state: GameState, params: Params): string {
  if (state.staff.members.length === 0) return 'No staff yet, so no payroll.';
  let day = state.clock.day;
  while (!isPayday(day, params)) day += 1;
  const total = payLines(state, day, params).reduce((sum, l) => sum + l.amount, 0);
  return `Next payday: ${formatGameTime(day, params.clock.cutoffMinute)}, ${formatMoney(total)} in salaries from your cash.`;
}

export function hiringModel(state: GameState, params: Params): HiringModel {
  const staff = state.staff;
  if (staff.unlocked === null) {
    const done = CORE_JOBS.filter((j) => staff.jobs[j]).map((j) => JOB_NAMES[j]);
    const todo = CORE_JOBS.filter((j) => !staff.jobs[j]).map((j) => JOB_NAMES[j]);
    return {
      unlocked: false,
      status:
        `Hiring opens once you ${todo.join(', ')}, or at the end of Day ${params.staff.unlockByDay} at the latest.` +
        (done.length === 0 ? '' : ` Done so far: ${done.join(', ')}.`),
      roles: [],
      staff: [],
      payday: paydayText(state, params),
    };
  }
  const status =
    staff.members.length === 0
      ? 'Pick a role, then one of its candidates. They sit at that station’s desk and are paid from your cash every payday. Until your first hire the company cannot go under: a founder loan covers any shortfall.'
      : `${staff.members.length === 1 ? '1 person' : `${staff.members.length.toLocaleString('en-GB')} people`} on staff. Hire more to take on more queues.`;
  const roles = STAFF_ROLES.map((role): RoleView => {
    const open = roleOpen(state, role, params);
    return {
      role,
      name: params.staff.roles[role].name,
      station: stationName(role, params),
      closed: open ? null : `${stationName(role, params)} has no queue: merchants arrive pre-approved.`,
      candidates: open ? staff.candidates.filter((c) => c.role === role).map((c) => candidateView(c, params)) : [],
    };
  });
  return { unlocked: true, status, roles, staff: staff.members.map((m) => staffText(m, params)), payday: paydayText(state, params) };
}

export interface HiringPanelOptions {
  readonly command: <T extends 'hire'>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
  /** The screen opened or closed: game time stops while it is open (R16). */
  readonly onOpenChange?: (open: boolean) => void;
}

export interface HiringPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
}

export function createHiringPanel(doc: Document, params: Params, options: HiringPanelOptions): HiringPanel {
  const element = doc.createElement('section');
  element.className = 'panel hiring';
  element.id = 'panel-hiring';
  element.setAttribute('aria-label', 'Hiring');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Hiring';
  const status = doc.createElement('p');
  status.className = 'status';
  const roles = doc.createElement('div');
  const staffHeading = doc.createElement('h3');
  staffHeading.textContent = 'On staff';
  const staffList = doc.createElement('div');
  const payday = doc.createElement('p');
  element.append(heading, status, roles, staffHeading, staffList, payday);

  // One command per candidate, made when first pressed, so a double press hires once (R21).
  const commands = new Map<string, Command>();
  const hire = (candidateId: string) => {
    let command = commands.get(candidateId);
    if (command === undefined) {
      command = options.command('hire', { candidateId });
      commands.set(candidateId, command);
    }
    options.dispatch(command);
  };

  let open = false;
  let drawnFrom: GameState['staff'] | null = null;
  let drawnDay = 0;
  const draw = (state: GameState) => {
    drawnFrom = state.staff;
    drawnDay = state.clock.day;
    const model = hiringModel(state, params);
    status.textContent = model.status;
    roles.replaceChildren(
      ...model.roles.map((r) => {
        const section = doc.createElement('section');
        section.className = 'role';
        section.setAttribute('aria-label', r.name);
        const h = doc.createElement('h3');
        h.textContent = `${r.name} · works the ${r.station}`;
        section.append(h);
        if (r.closed !== null) {
          const p = doc.createElement('p');
          p.textContent = r.closed;
          section.append(p);
          return section;
        }
        for (const c of r.candidates) {
          const article = doc.createElement('article');
          article.className = 'candidate';
          article.setAttribute('aria-label', `Candidate ${c.name}`);
          const name = doc.createElement('h4');
          name.textContent = c.name;
          const dl = doc.createElement('dl');
          for (const [label, value] of [
            ['Skill', c.skill],
            ['Salary', c.salary],
            ['Capacity', c.capacity],
          ] as const) {
            const dt = doc.createElement('dt');
            dt.textContent = label;
            const dd = doc.createElement('dd');
            dd.textContent = value;
            dl.append(dt, dd);
          }
          const button = doc.createElement('button');
          button.type = 'button';
          button.textContent = 'Hire';
          button.setAttribute('aria-label', c.hireLabel);
          button.addEventListener('click', () => hire(c.id));
          article.append(name, dl, button);
          section.append(article);
        }
        return section;
      }),
    );
    if (model.staff.length === 0) {
      const p = doc.createElement('p');
      p.textContent = 'Nobody yet.';
      staffList.replaceChildren(p);
    } else {
      const ul = doc.createElement('ul');
      for (const text of model.staff) {
        const li = doc.createElement('li');
        li.textContent = text;
        ul.append(li);
      }
      staffList.replaceChildren(ul);
    }
    payday.textContent = model.payday;
  };
  let latest: GameState | null = null;
  return {
    element,
    get open() {
      return open;
    },
    setOpen(value) {
      const changed = value !== open;
      open = value;
      element.hidden = !value;
      if (value && latest !== null) draw(latest);
      if (changed) options.onOpenChange?.(value);
    },
    update(state) {
      latest = state;
      if (open && (drawnFrom !== state.staff || drawnDay !== state.clock.day)) draw(state);
    },
  };
}

export interface HirePromptActions {
  readonly command: <T extends 'dismissHirePrompt'>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
  /** Opens the hiring screen. */
  readonly openHiring: () => void;
}

export interface HirePrompt {
  readonly element: HTMLElement;
  update(state: GameState): void;
}

export const HIRE_PROMPT_HEADING = 'Make your first hire';

/** Why hiring unlocked, for the prompt. */
export function hirePromptText(state: GameState, params: Params): string {
  const why =
    state.staff.unlocked?.why === 'coreJobs'
      ? 'You have done each job once: reviewed a payment, answered a chargeback and run settlement.'
      : `Day ${params.staff.unlockByDay} is over and you have been doing every job alone.`;
  return `${why} Hire someone to work one station’s queue: pick a role and one of its candidates.`;
}

/** The prompt the game raises when hiring unlocks (R45): open the hiring screen, or later. */
export function createHirePrompt(doc: Document, params: Params, actions: HirePromptActions): HirePrompt {
  const element = doc.createElement('aside');
  element.className = 'hire-prompt';
  element.hidden = true;
  element.setAttribute('aria-labelledby', 'hire-prompt-heading');
  const live = doc.createElement('div');
  live.setAttribute('role', 'status');
  const heading = doc.createElement('h2');
  heading.id = 'hire-prompt-heading';
  heading.textContent = HIRE_PROMPT_HEADING;
  const body = doc.createElement('p');
  live.append(heading, body);
  const choose = doc.createElement('button');
  choose.type = 'button';
  choose.textContent = 'Choose a hire';
  const later = doc.createElement('button');
  later.type = 'button';
  later.textContent = 'Later';
  const buttons = doc.createElement('div');
  buttons.className = 'actions';
  buttons.append(choose, later);
  element.append(live, buttons);
  // One dismissal command for the prompt, so a double tap applies once (R21).
  let dismiss: Command | null = null;
  let shown = false;
  choose.addEventListener('click', () => {
    if (dismiss !== null) actions.dispatch(dismiss);
    actions.openHiring();
  });
  later.addEventListener('click', () => {
    if (dismiss !== null) actions.dispatch(dismiss);
  });
  return {
    element,
    update(state) {
      const show = state.staff.prompt && state.bank.runEnd === null;
      if (show === shown) return;
      shown = show;
      element.hidden = !show;
      if (show) {
        body.textContent = hirePromptText(state, params);
        dismiss = actions.command('dismissHirePrompt', {});
      } else {
        dismiss = null;
      }
    },
  };
}
