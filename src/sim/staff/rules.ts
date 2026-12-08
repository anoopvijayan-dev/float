// Staff rules (R48, R49, P6). Rules are data, not code: each staff member has an ordered list of up
// to `maxRules` rules of the form IF [signal] [comparison] [value] (AND more conditions) THEN
// [action], and a fallback for items no rule matches: an action, “use your judgement” or “escalate
// to me”. The first rule whose every condition holds decides the item; OR is written as two rules.
//
// The signals, comparisons and actions each station offers are listed here once, and the rules
// builder, the core and the notes share them. A rule set from a command or a save is checked
// against them before it is kept, so an unknown key, signal or value is refused, never run.
//
// The sentences the builder shows are made here too. Money and percentages are formatted by the
// caller, so the core stays free of the display layer.

import { MERCHANT_TYPE_IDS, type ChargebackReason, type MerchantTypeId, type Params } from '../../params/params.ts';
import type { Pence } from '../money.ts';

/** The stations whose queues staff work by rules. */
export const RULE_STATIONS = ['authorisation', 'disputes', 'settlement', 'applications'] as const;

export type RuleStation = (typeof RULE_STATIONS)[number];

/** What a rule or fallback can do with an item at each station. */
export const STATION_ACTIONS = {
  authorisation: ['approve', 'decline', 'escalate'],
  disputes: ['accept', 'fight', 'escalate'],
  settlement: ['run', 'escalate'],
  applications: ['approve', 'decline', 'escalate'],
} as const;

export type StationAction<S extends RuleStation = RuleStation> = (typeof STATION_ACTIONS)[S][number];

/** A fallback's choice: one of the station's actions, or “use your judgement”. */
export type FallbackAction<S extends RuleStation = RuleStation> = StationAction<S> | 'judgement';

export const NUMBER_COMPARISONS = ['lt', 'le', 'gt', 'ge', 'eq', 'ne'] as const;
export const CHOICE_COMPARISONS = ['eq', 'ne'] as const;

export type Comparison = (typeof NUMBER_COMPARISONS)[number];

/** How a number signal's value is entered and shown. */
export type NumberUnit = 'money' | 'count' | 'days' | 'months' | 'score' | 'percent';

export interface NumberSignal {
  readonly id: string;
  readonly kind: 'number';
  /** The signal as it reads at the start of a condition: “the amount”. */
  readonly label: string;
  readonly unit: NumberUnit;
  readonly min: number;
  readonly max: number;
}

export interface ChoiceSignal {
  readonly id: string;
  readonly kind: 'choice';
  readonly label: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
}

export type SignalDef = NumberSignal | ChoiceSignal;

export interface Condition {
  readonly signal: string;
  readonly comparison: Comparison;
  /** Whole pence for money, basis points for a percentage, a whole number otherwise; an option's value for a choice. */
  readonly value: number | string;
}

export interface Rule {
  readonly conditions: readonly Condition[];
  readonly action: StationAction;
}

export interface Fallback {
  readonly action: FallbackAction;
}

export interface RuleSet {
  readonly rules: readonly Rule[];
  readonly fallback: Fallback;
}

/** What a staff member does with no rules: use their judgement on everything. */
export const DEFAULT_RULE_SET: RuleSet = Object.freeze({ rules: Object.freeze([]), fallback: Object.freeze({ action: 'judgement' as const }) });

/** The values of an item's signals, by signal id. */
export type SignalValues = Readonly<Record<string, number | string>>;

/** Which rule or fallback decided an item. `index` counts from 0. */
export type RuleSource = { readonly kind: 'rule'; readonly index: number } | { readonly kind: 'fallback' };

export interface Evaluation {
  readonly source: RuleSource;
  readonly action: FallbackAction;
}

const MAX_MONEY: Pence = 100_000_000_00;

const YES_NO = [
  { value: 'yes', label: 'yes' },
  { value: 'no', label: 'no' },
] as const;

const REASON_OPTIONS: readonly { value: ChargebackReason; label: string }[] = [
  { value: 'fraud', label: 'fraud' },
  { value: 'goodsNotReceived', label: 'goods not received' },
  { value: 'notAsDescribed', label: 'not as described' },
  { value: 'duplicate', label: 'duplicate processing' },
  { value: 'creditNotProcessed', label: 'credit not processed' },
];

const RISK_OPTIONS = [
  { value: 'low', label: 'low' },
  { value: 'medium', label: 'medium' },
  { value: 'high', label: 'high' },
] as const;

/** Business types in words, lower case for the middle of a sentence. */
const BUSINESS_TYPE_WORDS: { readonly [T in MerchantTypeId]: string } = { cafe: 'café', electronics: 'online electronics shop', subscriptions: 'subscription box' };

/** The signals each station's rules can test: the ones its panel shows. */
export const STATION_SIGNALS: { readonly [S in RuleStation]: readonly SignalDef[] } = {
  authorisation: [
    { id: 'amount', kind: 'number', label: 'the amount', unit: 'money', min: 0, max: MAX_MONEY },
    { id: 'riskScore', kind: 'number', label: 'the risk score', unit: 'score', min: 0, max: 99 },
    { id: 'crossBorder', kind: 'choice', label: 'card country differs from IP country', options: YES_NO },
    {
      id: 'threeDs',
      kind: 'choice',
      label: 'the 3-D Secure result',
      options: [
        { value: 'authenticated', label: 'authenticated' },
        { value: 'attempted', label: 'attempted only' },
        { value: 'notAuthenticated', label: 'not authenticated' },
      ],
    },
    { id: 'cardAgeDays', kind: 'number', label: 'the card’s age', unit: 'days', min: 0, max: 100_000 },
    { id: 'velocity24h', kind: 'number', label: 'payments on the card in 24 hours', unit: 'count', min: 0, max: 1_000 },
    { id: 'merchantMonths', kind: 'number', label: 'the merchant’s months trading', unit: 'months', min: 0, max: 10_000 },
    { id: 'merchantRisk', kind: 'choice', label: 'the merchant’s risk category', options: RISK_OPTIONS },
  ],
  disputes: [
    { id: 'reason', kind: 'choice', label: 'the reason', options: REASON_OPTIONS },
    { id: 'amount', kind: 'number', label: 'the amount', unit: 'money', min: 0, max: MAX_MONEY },
    { id: 'winChance', kind: 'number', label: 'the win chance with the best evidence', unit: 'percent', min: 0, max: 10_000 },
    { id: 'threeDsEvidence', kind: 'choice', label: 'a 3-D Secure result to send', options: YES_NO },
    { id: 'daysToDeadline', kind: 'number', label: 'business days to the deadline', unit: 'days', min: 0, max: 1_000 },
  ],
  settlement: [
    { id: 'capturesWaiting', kind: 'number', label: 'the captures waiting', unit: 'count', min: 0, max: 1_000_000 },
    { id: 'amountWaiting', kind: 'number', label: 'the amount waiting', unit: 'money', min: 0, max: MAX_MONEY },
  ],
  // The signals the applications panel shows (R42).
  applications: [
    { id: 'businessType', kind: 'choice', label: 'the business type', options: MERCHANT_TYPE_IDS.map((t) => ({ value: t, label: BUSINESS_TYPE_WORDS[t] })) },
    { id: 'riskCategory', kind: 'choice', label: 'the risk category', options: RISK_OPTIONS },
    { id: 'monthsTrading', kind: 'number', label: 'the months trading', unit: 'months', min: 0, max: 10_000 },
    {
      id: 'websiteCheck',
      kind: 'choice',
      label: 'the website and stock check',
      options: [
        { value: 'consistent', label: 'consistent' },
        { value: 'concerns', label: 'raised concerns' },
      ],
    },
    {
      id: 'directorCheck',
      kind: 'choice',
      label: 'the director check',
      options: [
        { value: 'clear', label: 'clear' },
        { value: 'flagged', label: 'flagged' },
      ],
    },
    { id: 'expectedMonthlyVolume', kind: 'number', label: 'the expected monthly volume', unit: 'money', min: 0, max: MAX_MONEY },
    { id: 'averageTicket', kind: 'number', label: 'the average ticket', unit: 'money', min: 0, max: MAX_MONEY },
  ],
};

export function signalDef(station: RuleStation, id: string): SignalDef | undefined {
  return STATION_SIGNALS[station].find((s) => s.id === id);
}

export function comparisonsFor(signal: SignalDef): readonly Comparison[] {
  return signal.kind === 'number' ? NUMBER_COMPARISONS : CHOICE_COMPARISONS;
}

/** Whether one condition holds for these values. A signal the item lacks never matches. */
export function conditionHolds(condition: Condition, values: SignalValues): boolean {
  const actual = values[condition.signal];
  if (actual === undefined) return false;
  const want = condition.value;
  switch (condition.comparison) {
    case 'eq':
      return actual === want;
    case 'ne':
      return actual !== want;
    case 'lt':
      return typeof actual === 'number' && typeof want === 'number' && actual < want;
    case 'le':
      return typeof actual === 'number' && typeof want === 'number' && actual <= want;
    case 'gt':
      return typeof actual === 'number' && typeof want === 'number' && actual > want;
    case 'ge':
      return typeof actual === 'number' && typeof want === 'number' && actual >= want;
  }
}

/** Whether every condition of the rule holds: conditions are joined by AND. */
export function ruleMatches(rule: Rule, values: SignalValues): boolean {
  return rule.conditions.every((c) => conditionHolds(c, values));
}

/** The first rule that matches decides; when none does, the fallback (R49). */
export function evaluate(ruleSet: RuleSet, values: SignalValues): Evaluation {
  for (const [index, rule] of ruleSet.rules.entries()) {
    if (ruleMatches(rule, values)) return { source: { kind: 'rule', index }, action: rule.action };
  }
  return { source: { kind: 'fallback' }, action: ruleSet.fallback.action };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).every((k) => keys.includes(k)) && keys.every((k) => Object.hasOwn(value, k));
}

function parseCondition(raw: unknown, station: RuleStation, where: string): Condition | string {
  if (!isPlainObject(raw) || !hasOnlyKeys(raw, ['signal', 'comparison', 'value'])) return `${where} must have a signal, a comparison and a value`;
  const signal = typeof raw.signal === 'string' ? signalDef(station, raw.signal) : undefined;
  if (signal === undefined) return `${where} tests a signal the ${station} station does not show`;
  if (typeof raw.comparison !== 'string' || !(comparisonsFor(signal) as readonly string[]).includes(raw.comparison)) return `${where} compares ${signal.label} in a way it cannot be compared`;
  const value = raw.value;
  if (signal.kind === 'number') {
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < signal.min || value > signal.max) return `${where} needs a whole number from ${signal.min} to ${signal.max} for ${signal.label}`;
  } else if (typeof value !== 'string' || !signal.options.some((o) => o.value === value)) {
    return `${where} needs one of ${signal.label}’s options`;
  }
  return { signal: signal.id, comparison: raw.comparison as Comparison, value };
}

const isAction = (station: RuleStation, value: unknown): value is StationAction => typeof value === 'string' && (STATION_ACTIONS[station] as readonly string[]).includes(value);

/**
 * A rule set from outside the core (a command or a save), checked against the station's signals,
 * comparisons and actions and the parameters' limits, and copied fresh; or why it is refused.
 */
export function parseRuleSet(raw: unknown, station: RuleStation, params: Params): RuleSet | string {
  const limits = params.work;
  if (!isPlainObject(raw) || !hasOnlyKeys(raw, ['rules', 'fallback'])) return 'rules must be a list of rules and a fallback';
  if (!Array.isArray(raw.rules)) return 'rules must be a list of rules and a fallback';
  if (raw.rules.length > limits.maxRules) return `at most ${limits.maxRules} rules, then the fallback`;
  const rules: Rule[] = [];
  for (const [i, item] of raw.rules.entries()) {
    const where = `rule ${i + 1}`;
    if (!isPlainObject(item) || !hasOnlyKeys(item, ['conditions', 'action'])) return `${where} must have conditions and an action`;
    if (!Array.isArray(item.conditions) || item.conditions.length === 0) return `${where} needs at least one condition`;
    if (item.conditions.length > limits.maxConditions) return `${where} has more than ${limits.maxConditions} conditions`;
    const conditions: Condition[] = [];
    for (const [j, c] of item.conditions.entries()) {
      const parsed = parseCondition(c, station, `${where}, condition ${j + 1},`);
      if (typeof parsed === 'string') return parsed;
      conditions.push(parsed);
    }
    if (!isAction(station, item.action)) return `${where} has an action the ${station} station does not offer`;
    rules.push({ conditions, action: item.action });
  }
  const fallback = raw.fallback;
  if (!isPlainObject(fallback) || !hasOnlyKeys(fallback, ['action'])) return 'the fallback must have an action';
  if (fallback.action !== 'judgement' && !isAction(station, fallback.action)) return `the fallback has an action the ${station} station does not offer`;
  return { rules, fallback: { action: fallback.action as FallbackAction } };
}

/** How the caller shows money and percentages in a sentence. */
export interface SentenceFormat {
  readonly money: (pence: Pence) => string;
  readonly percent: (bps: number) => string;
}

const COMPARISON_WORDS: { readonly [C in Comparison]: string } = {
  lt: 'is less than',
  le: 'is at most',
  gt: 'is more than',
  ge: 'is at least',
  eq: 'is',
  ne: 'is not',
};

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

function valueText(signal: SignalDef, value: number | string, fmt: SentenceFormat): string {
  if (signal.kind === 'choice') return signal.options.find((o) => o.value === value)?.label ?? String(value);
  const n = value as number;
  switch (signal.unit) {
    case 'money':
      return fmt.money(n);
    case 'percent':
      return fmt.percent(n);
    case 'days':
      return count(n, 'day');
    case 'months':
      return count(n, 'month');
    case 'count':
    case 'score':
      return n.toLocaleString('en-GB');
  }
}

export function comparisonText(comparison: Comparison): string {
  return COMPARISON_WORDS[comparison];
}

export function conditionText(condition: Condition, station: RuleStation, fmt: SentenceFormat): string {
  const signal = signalDef(station, condition.signal);
  if (signal === undefined) return `${condition.signal} ${COMPARISON_WORDS[condition.comparison]} ${String(condition.value)}`;
  return `${signal.label} ${COMPARISON_WORDS[condition.comparison]} ${valueText(signal, condition.value, fmt)}`;
}

const ACTION_WORDS: { readonly [S in RuleStation]: { readonly [A in FallbackAction<S>]: string } } = {
  authorisation: { approve: 'approve it', decline: 'decline it', escalate: 'escalate it to me', judgement: 'use your judgement' },
  disputes: { accept: 'accept it', fight: 'fight it with the best evidence the merchant can supply', escalate: 'escalate it to me', judgement: 'use your judgement' },
  settlement: { run: 'run settlement', escalate: 'escalate it to me', judgement: 'use your judgement' },
  applications: { approve: 'approve it with its type’s standard reserve', decline: 'decline it', escalate: 'escalate it to me', judgement: 'use your judgement' },
};

export function actionText(station: RuleStation, action: FallbackAction): string {
  return (ACTION_WORDS[station] as Record<string, string>)[action] ?? action;
}

/** What the station's items are called in a sentence. */
export const ITEM_WORDS: { readonly [S in RuleStation]: string } = { authorisation: 'payment', disputes: 'chargeback', settlement: 'day’s settlement batch', applications: 'merchant application' };

/** A rule as a plain sentence: “If the amount is more than £500.00 and the 3-D Secure result is not authenticated, decline it.” */
export function ruleSentence(rule: Rule, station: RuleStation, fmt: SentenceFormat): string {
  const conditions = rule.conditions.map((c) => conditionText(c, station, fmt)).join(' and ');
  return `If ${conditions}, ${actionText(station, rule.action)}.`;
}

/** A fallback as a plain sentence, said of every item when there are no rules. */
export function fallbackText(action: FallbackAction, station: RuleStation, anyRules: boolean): string {
  const lead = anyRules ? `For any ${ITEM_WORDS[station]} no rule matches` : `For every ${ITEM_WORDS[station]}`;
  return `${lead}, ${actionText(station, action)}.`;
}

/** The fallback as a plain sentence. */
export function fallbackSentence(ruleSet: RuleSet, station: RuleStation): string {
  return fallbackText(ruleSet.fallback.action, station, ruleSet.rules.length > 0);
}

/** The whole rule set as numbered sentences, the fallback last. */
export function ruleSetSentences(ruleSet: RuleSet, station: RuleStation, fmt: SentenceFormat): string[] {
  return [...ruleSet.rules.map((r, i) => `${i + 1}. ${ruleSentence(r, station, fmt)}`), fallbackSentence(ruleSet, station)];
}
