// The rules builder (R48). For each staff member who works a queue, the player builds an ordered
// list of up to 8 rules of the form IF [signal] [comparison] [value] (AND more conditions) THEN
// [action], and a fallback for anything no rule matches: an action, “use your judgement” or
// “escalate to me”. Everything is picked from lists or typed into one plain field per value, so it
// works with a thumb on a phone: every control is a native select, text field or 44 px button.
// Each rule, and the fallback, reads as a plain sentence as it is built, and the rules in force are
// listed as sentences too. Save sends them to the core, which checks them again (sim/staff/rules.ts).
// Game time stops while the builder is open (R16): the desk tells the shell when it opens and closes.
// Everything is shown as text only.

import { stationOpen } from '../sim/staff/roles.ts';
import type { Params } from '../params/params.ts';
import type { Command, CommandPayloads } from '../sim/core.ts';
import type { StaffMember } from '../sim/staff/hiring.ts';
import {
  comparisonsFor,
  comparisonText,
  fallbackText,
  parseRuleSet,
  ruleSentence,
  ruleSetSentences,
  signalDef,
  STATION_ACTIONS,
  STATION_SIGNALS,
  actionText,
  type Comparison,
  type Condition,
  type FallbackAction,
  type Rule,
  type RuleSet,
  type RuleStation,
  type SentenceFormat,
  type SignalDef,
  type StationAction,
} from '../sim/staff/rules.ts';
import { rulesOf, stationOf } from '../sim/staff/work.ts';
import type { GameState } from '../sim/state.ts';
import { formatMoney, formatPercent } from './format.ts';
import { STATIONS } from './stations.ts';

/** How the builder shows money and percentages in its sentences. */
export const UI_FORMAT: SentenceFormat = { money: formatMoney, percent: formatPercent };

export interface DraftCondition {
  readonly signal: string;
  readonly comparison: Comparison;
  /** What the player typed or picked: pounds for money, a percentage, a whole number, or an option's value. */
  readonly input: string;
}

export interface DraftRule {
  readonly conditions: readonly DraftCondition[];
  readonly action: StationAction;
}

/** The rules as they are being built: values as typed, so a half-typed amount is kept. */
export interface Draft {
  readonly station: RuleStation;
  readonly rules: readonly DraftRule[];
  readonly fallback: FallbackAction;
}

/** A value as the builder's field shows it: 50000 pence as “500.00”, 5000 basis points as “50”. */
export function inputOf(signal: SignalDef, value: number | string): string {
  if (signal.kind === 'choice') return String(value);
  const n = value as number;
  if (signal.unit === 'money') return `${Math.floor(n / 100)}.${String(n % 100).padStart(2, '0')}`;
  if (signal.unit === 'percent') return n % 100 === 0 ? String(n / 100) : `${Math.floor(n / 100)}.${String(n % 100).padStart(2, '0')}`;
  return String(n);
}

/** The value a field's text stands for, in the core's units, or null when it is not one. Whole-number arithmetic only. */
export function valueOf(signal: SignalDef, input: string): number | string | null {
  if (signal.kind === 'choice') return signal.options.some((o) => o.value === input) ? input : null;
  const text = input.trim().replace(/,/g, '');
  let value: number;
  if (signal.unit === 'money') {
    const m = /^£?(\d{1,9})(?:\.(\d{1,2}))?$/.exec(text);
    if (m === null) return null;
    value = Number(m[1]) * 100 + Number((m[2] ?? '0').padEnd(2, '0'));
  } else if (signal.unit === 'percent') {
    const m = /^(\d{1,3})(?:\.(\d{1,2}))?%?$/.exec(text);
    if (m === null) return null;
    value = Number(m[1]) * 100 + Number((m[2] ?? '0').padEnd(2, '0'));
  } else {
    if (!/^\d{1,7}$/.test(text)) return null;
    value = Number(text);
  }
  return value >= signal.min && value <= signal.max ? value : null;
}

const HOW_TO_TYPE: { readonly [U in Extract<SignalDef, { kind: 'number' }>['unit']]: string } = {
  money: 'an amount in pounds, like 25.00',
  percent: 'a percentage, like 50',
  count: 'a whole number',
  score: 'a whole number',
  days: 'a whole number of days',
  months: 'a whole number of months',
};

function signalOf(station: RuleStation, id: string): SignalDef {
  const signal = signalDef(station, id);
  if (signal === undefined) throw new RangeError(`no signal ${id} at ${station}`);
  return signal;
}

/** A fresh condition on `signalId` (the station's first signal by default), with its first comparison and a starting value. */
export function newCondition(station: RuleStation, signalId: string = STATION_SIGNALS[station][0].id): DraftCondition {
  const signal = signalOf(station, signalId);
  const input = signal.kind === 'choice' ? signal.options[0].value : '';
  return { signal: signal.id, comparison: signal.kind === 'choice' ? 'eq' : 'ge', input };
}

export function draftOf(ruleSet: RuleSet, station: RuleStation): Draft {
  return {
    station,
    rules: ruleSet.rules.map((r) => ({
      action: r.action,
      conditions: r.conditions.map((c) => ({ signal: c.signal, comparison: c.comparison, input: inputOf(signalOf(station, c.signal), c.value) })),
    })),
    fallback: ruleSet.fallback.action,
  };
}

const replaceAt = <T>(items: readonly T[], i: number, item: T): T[] => items.map((x, j) => (j === i ? item : x));

export function canAddRule(draft: Draft, params: Params): boolean {
  return draft.rules.length < params.work.maxRules;
}

export function canAddCondition(rule: DraftRule, params: Params): boolean {
  return rule.conditions.length < params.work.maxConditions;
}

export function addRule(draft: Draft, params: Params): Draft {
  if (!canAddRule(draft, params)) return draft;
  return { ...draft, rules: [...draft.rules, { conditions: [newCondition(draft.station)], action: STATION_ACTIONS[draft.station][0] }] };
}

export function removeRule(draft: Draft, i: number): Draft {
  return { ...draft, rules: draft.rules.filter((_, j) => j !== i) };
}

/** Moves rule `i` one place up (−1) or down (+1); no change past either end. */
export function moveRule(draft: Draft, i: number, by: -1 | 1): Draft {
  const j = i + by;
  if (i < 0 || i >= draft.rules.length || j < 0 || j >= draft.rules.length) return draft;
  const rules = [...draft.rules];
  [rules[i], rules[j]] = [rules[j], rules[i]];
  return { ...draft, rules };
}

export function addCondition(draft: Draft, i: number, params: Params): Draft {
  const rule = draft.rules[i];
  if (rule === undefined || !canAddCondition(rule, params)) return draft;
  return { ...draft, rules: replaceAt(draft.rules, i, { ...rule, conditions: [...rule.conditions, newCondition(draft.station)] }) };
}

/** Removes a condition; a rule keeps at least one. */
export function removeCondition(draft: Draft, i: number, j: number): Draft {
  const rule = draft.rules[i];
  if (rule === undefined || rule.conditions.length <= 1) return draft;
  return { ...draft, rules: replaceAt(draft.rules, i, { ...rule, conditions: rule.conditions.filter((_, k) => k !== j) }) };
}

/** Changes a condition. A new signal starts afresh: its first comparison and a starting value. */
export function setCondition(draft: Draft, i: number, j: number, change: Partial<DraftCondition>): Draft {
  const rule = draft.rules[i];
  const was = rule?.conditions[j];
  if (rule === undefined || was === undefined) return draft;
  const next = change.signal !== undefined && change.signal !== was.signal ? newCondition(draft.station, change.signal) : { ...was, ...change };
  return { ...draft, rules: replaceAt(draft.rules, i, { ...rule, conditions: replaceAt(rule.conditions, j, next) }) };
}

export function setAction(draft: Draft, i: number, action: StationAction): Draft {
  const rule = draft.rules[i];
  if (rule === undefined) return draft;
  return { ...draft, rules: replaceAt(draft.rules, i, { ...rule, action }) };
}

export function setFallback(draft: Draft, fallback: FallbackAction): Draft {
  return { ...draft, fallback };
}

/** The draft as a rule set the core will take, or what to fix first, in words. */
export function parseDraft(draft: Draft, params: Params): RuleSet | string {
  const rules: Rule[] = [];
  for (const [i, r] of draft.rules.entries()) {
    const conditions: Condition[] = [];
    for (const [j, c] of r.conditions.entries()) {
      const signal = signalOf(draft.station, c.signal);
      const value = valueOf(signal, c.input);
      if (value === null) {
        const want = signal.kind === 'choice' ? 'one of its options' : HOW_TO_TYPE[signal.unit];
        return `Rule ${i + 1}, condition ${j + 1}: enter ${want} for ${signal.label}.`;
      }
      conditions.push({ signal: c.signal, comparison: c.comparison, value });
    }
    rules.push({ conditions, action: r.action });
  }
  const checked = parseRuleSet({ rules, fallback: { action: draft.fallback } }, draft.station, params);
  return typeof checked === 'string' ? `${checked.charAt(0).toUpperCase()}${checked.slice(1)}.` : checked;
}

/** One draft rule as a sentence, or what it still needs. */
export function draftRuleSentence(draft: Draft, i: number): string {
  const r = draft.rules[i];
  const conditions: Condition[] = [];
  for (const c of r.conditions) {
    const signal = signalOf(draft.station, c.signal);
    const value = valueOf(signal, c.input);
    if (value === null) return `Rule ${i + 1} needs a value for ${signal.label}.`;
    conditions.push({ signal: c.signal, comparison: c.comparison, value });
  }
  return ruleSentence({ conditions, action: r.action }, draft.station, UI_FORMAT);
}

/** The draft's fallback as a sentence. */
export function draftFallbackSentence(draft: Draft): string {
  return fallbackText(draft.fallback, draft.station, draft.rules.length > 0);
}

export interface StaffChoice {
  readonly id: string;
  readonly label: string;
  readonly station: RuleStation;
}

const stationName = (id: string) => STATIONS.find((s) => s.id === id)?.name ?? id;

/** The staff members whose queues are worked by rules, in hiring order. */
export function staffChoices(state: GameState, params: Params): StaffChoice[] {
  const choices: StaffChoice[] = [];
  for (const m of state.staff.members) {
    const station = stationOf(m, params);
    if (station !== null && stationOpen(state, station)) choices.push({ id: m.id, label: `${m.name}, ${params.staff.roles[m.role].name.toLowerCase()} at the ${stationName(station)}`, station });
  }
  return choices;
}

/** The rules a member works by now, as sentences. */
export function rulesInForce(state: GameState, member: StaffMember, params: Params): string[] {
  const station = stationOf(member, params);
  if (station === null || !stationOpen(state, station)) return [];
  return ruleSetSentences(rulesOf(state, member.id), station, UI_FORMAT);
}

const COMPARISON_OPTIONS = (signal: SignalDef) => comparisonsFor(signal).map((c) => ({ value: c, label: comparisonText(c) }));

export interface RulesBuilderOptions {
  readonly command: <T extends 'setRules'>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
  /** The builder opened or closed: game time stops while it is open (R16). */
  readonly onOpenChange?: (open: boolean) => void;
}

export interface RulesBuilder {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
  /** Chooses the staff member whose rules show next, as an incident's “edit the rule” does. */
  selectStaff(staffId: string): void;
}

function labelled(doc: Document, text: string, control: HTMLElement): HTMLLabelElement {
  const label = doc.createElement('label');
  label.append(doc.createTextNode(text), control);
  return label;
}

function selectOf(doc: Document, options: readonly { value: string; label: string }[], value: string): HTMLSelectElement {
  const select = doc.createElement('select');
  for (const o of options) {
    const option = doc.createElement('option');
    option.value = o.value;
    option.textContent = o.label;
    select.append(option);
  }
  select.value = value;
  return select;
}

function button(doc: Document, text: string, label: string, onClick: () => void, disabled = false): HTMLButtonElement {
  const b = doc.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.setAttribute('aria-label', label);
  b.disabled = disabled;
  b.addEventListener('click', onClick);
  return b;
}

export function createRulesBuilder(doc: Document, params: Params, options: RulesBuilderOptions): RulesBuilder {
  const element = doc.createElement('section');
  element.className = 'panel rules-builder';
  element.id = 'panel-rules';
  element.setAttribute('aria-label', 'Staff rules');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Staff rules';
  const status = doc.createElement('p');
  status.className = 'status';
  const pickWrap = doc.createElement('div');
  const inForceHeading = doc.createElement('h3');
  inForceHeading.textContent = 'Rules in force';
  const inForce = doc.createElement('ol');
  inForce.className = 'sentences';
  const editHeading = doc.createElement('h3');
  editHeading.textContent = 'Edit the rules';
  const editor = doc.createElement('div');
  const problem = doc.createElement('p');
  problem.className = 'problem';
  problem.setAttribute('role', 'alert');
  const saved = doc.createElement('p');
  saved.setAttribute('role', 'status');
  const save = doc.createElement('button');
  save.type = 'button';
  save.className = 'primary';
  save.textContent = 'Save rules';
  const actions = doc.createElement('div');
  actions.className = 'actions';
  actions.append(save);
  const body = doc.createElement('div');
  body.append(inForceHeading, inForce, editHeading, editor, problem, actions, saved);
  element.append(heading, status, pickWrap, body);

  let open = false;
  let latest: GameState | null = null;
  let selected: string | null = null;
  let draft: Draft | null = null;
  // One command per draft, made when Save is first pressed, so a double press saves once (R21).
  let pending: Command | null = null;
  let drawnRules: RuleSet | null = null;
  let drawnMembers: GameState['staff']['members'] | null = null;

  // Handlers read the draft as it is now, not as it was drawn: typing changes it without a redraw.
  const current = () => draft as Draft;
  const edit = (next: Draft, redraw = true) => {
    draft = next;
    pending = null;
    saved.textContent = '';
    problem.textContent = '';
    if (redraw) drawEditor();
  };

  const drawEditor = () => {
    if (draft === null) {
      editor.replaceChildren();
      return;
    }
    const d = draft;
    const nodes: HTMLElement[] = [];
    for (const [i, rule] of d.rules.entries()) {
      const n = i + 1;
      const fieldset = doc.createElement('fieldset');
      fieldset.className = 'rule';
      const legend = doc.createElement('legend');
      legend.textContent = `Rule ${n}`;
      const sentence = doc.createElement('p');
      sentence.className = 'sentence';
      sentence.textContent = draftRuleSentence(d, i);
      fieldset.append(legend, sentence);
      for (const [j, c] of rule.conditions.entries()) {
        const signal = signalOf(d.station, c.signal);
        const row = doc.createElement('div');
        row.className = 'condition';
        row.setAttribute('role', 'group');
        row.setAttribute('aria-label', `Rule ${n}, condition ${j + 1}`);
        const which = selectOf(
          doc,
          STATION_SIGNALS[d.station].map((s) => ({ value: s.id, label: s.label })),
          c.signal,
        );
        which.addEventListener('change', () => edit(setCondition(current(), i, j, { signal: which.value })));
        const how = selectOf(doc, COMPARISON_OPTIONS(signal), c.comparison);
        how.addEventListener('change', () => edit(setCondition(current(), i, j, { comparison: how.value as Comparison })));
        let value: HTMLElement;
        if (signal.kind === 'choice') {
          const pick = selectOf(doc, signal.options, c.input);
          pick.addEventListener('change', () => edit(setCondition(current(), i, j, { input: pick.value })));
          value = pick;
        } else {
          const field = doc.createElement('input');
          field.type = 'text';
          field.inputMode = 'decimal';
          field.autocomplete = 'off';
          field.value = c.input;
          field.placeholder = signal.unit === 'money' ? '0.00' : '0';
          // Typing changes the sentence, not the form, so the field keeps its focus.
          field.addEventListener('input', () => {
            edit(setCondition(current(), i, j, { input: field.value }), false);
            sentence.textContent = draftRuleSentence(current(), i);
          });
          value = field;
        }
        row.append(
          labelled(doc, j === 0 ? 'If' : 'And', which),
          labelled(doc, 'Comparison', how),
          labelled(doc, signal.kind === 'number' && signal.unit === 'money' ? 'Value (£)' : signal.kind === 'number' && signal.unit === 'percent' ? 'Value (%)' : 'Value', value),
        );
        if (rule.conditions.length > 1) row.append(button(doc, 'Remove condition', `Remove condition ${j + 1} of rule ${n}`, () => edit(removeCondition(current(), i, j))));
        fieldset.append(row);
      }
      const then = selectOf(
        doc,
        STATION_ACTIONS[d.station].map((a) => ({ value: a, label: actionText(d.station, a) })),
        rule.action,
      );
      then.addEventListener('change', () => edit(setAction(current(), i, then.value as StationAction)));
      const tools = doc.createElement('div');
      tools.className = 'actions';
      tools.append(
        button(doc, 'Add condition (and)', `Add a condition to rule ${n}`, () => edit(addCondition(current(), i, params)), !canAddCondition(rule, params)),
        button(doc, 'Move up', `Move rule ${n} up`, () => edit(moveRule(current(), i, -1)), i === 0),
        button(doc, 'Move down', `Move rule ${n} down`, () => edit(moveRule(current(), i, 1)), i === d.rules.length - 1),
        button(doc, 'Delete rule', `Delete rule ${n}`, () => edit(removeRule(current(), i))),
      );
      fieldset.append(labelled(doc, 'Then', then), tools);
      nodes.push(fieldset);
    }
    const more = doc.createElement('div');
    more.className = 'actions';
    more.append(button(doc, 'Add rule', 'Add a rule', () => edit(addRule(current(), params)), !canAddRule(d, params)));
    nodes.push(more);
    if (!canAddRule(d, params)) {
      const full = doc.createElement('p');
      full.textContent = `${params.work.maxRules} rules is the most; the fallback covers the rest.`;
      nodes.push(full);
    }
    const fallbackChoices = [...STATION_ACTIONS[d.station], 'judgement' as const].map((a) => ({ value: a, label: a === 'judgement' ? 'use your judgement' : actionText(d.station, a) }));
    const fallback = selectOf(doc, fallbackChoices, d.fallback);
    fallback.addEventListener('change', () => edit(setFallback(current(), fallback.value as FallbackAction)));
    const fallbackSentenceEl = doc.createElement('p');
    fallbackSentenceEl.className = 'sentence';
    fallbackSentenceEl.textContent = draftFallbackSentence(d);
    nodes.push(labelled(doc, 'Anything no rule matches', fallback), fallbackSentenceEl);
    editor.replaceChildren(...nodes);
  };

  const drawInForce = (state: GameState) => {
    const member = state.staff.members.find((m) => m.id === selected);
    drawnRules = member === undefined ? null : rulesOf(state, member.id);
    inForce.replaceChildren(
      ...(member === undefined ? [] : rulesInForce(state, member, params)).map((text) => {
        const li = doc.createElement('li');
        li.textContent = text;
        return li;
      }),
    );
  };

  const choose = (state: GameState, id: string | null) => {
    selected = id;
    const member = state.staff.members.find((m) => m.id === id);
    const station = member === undefined ? null : stationOf(member, params);
    draft = member === undefined || station === null ? null : draftOf(rulesOf(state, member.id), station);
    pending = null;
    problem.textContent = '';
    saved.textContent = '';
    drawInForce(state);
    drawEditor();
  };

  const draw = (state: GameState) => {
    drawnMembers = state.staff.members;
    const choices = staffChoices(state, params);
    body.hidden = choices.length === 0;
    if (choices.length === 0) {
      status.textContent = 'Nobody on staff works a queue yet. Hire someone, then set their rules here.';
      pickWrap.replaceChildren();
      choose(state, null);
      return;
    }
    status.textContent = `Rules are tried in order and the first that matches decides; anything no rule matches gets the fallback. Up to ${params.work.maxRules} rules each. Time stops while you edit.`;
    if (selected === null || !choices.some((c) => c.id === selected)) selected = choices[0].id;
    const pick = selectOf(
      doc,
      choices.map((c) => ({ value: c.id, label: c.label })),
      selected,
    );
    pick.addEventListener('change', () => choose(latest as GameState, pick.value));
    pickWrap.replaceChildren(labelled(doc, 'Staff member', pick));
    choose(state, selected);
  };

  save.addEventListener('click', () => {
    if (draft === null || selected === null) return;
    const parsed = parseDraft(draft, params);
    if (typeof parsed === 'string') {
      problem.textContent = parsed;
      return;
    }
    problem.textContent = '';
    if (pending === null) pending = options.command('setRules', { staffId: selected, rules: parsed });
    options.dispatch(pending);
  });

  return {
    element,
    get open() {
      return open;
    },
    setOpen(value) {
      const changed = value !== open;
      open = value;
      element.hidden = !value;
      if (value && changed && latest !== null) draw(latest);
      if (changed) options.onOpenChange?.(value);
    },
    selectStaff(staffId) {
      selected = staffId;
      if (open && latest !== null) draw(latest);
    },
    update(state) {
      latest = state;
      if (!open) return;
      if (drawnMembers !== state.staff.members) {
        draw(state);
        return;
      }
      if (selected !== null && rulesOf(state, selected) !== drawnRules) {
        drawInForce(state);
        saved.textContent = 'Saved. These rules apply from the next item.';
      }
    },
  };
}
