// The rules engine (R48, R49): rules are data, checked against the station's signals, comparisons
// and actions before they are kept; the first rule that matches decides, or the fallback when none
// does; and each rule reads as a plain sentence. The mistake rates (R50, R51) are exact at their
// boundaries.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { baseSlipBps, judgementBps, MISTAKE_NAMES, misapplied, overloadOf, slipBps, workParamsErrors } from '../../src/sim/staff/mistakes.ts';
import {
  conditionHolds,
  DEFAULT_RULE_SET,
  evaluate,
  fallbackSentence,
  parseRuleSet,
  ruleMatches,
  ruleSentence,
  ruleSetSentences,
  STATION_ACTIONS,
  STATION_SIGNALS,
  type Condition,
  type Rule,
  type RuleSet,
} from '../../src/sim/staff/rules.ts';
import { formatMoney, formatPercent } from '../../src/ui/format.ts';

const P = PARAMS;
const W = P.work;
const fmt = { money: formatMoney, percent: formatPercent };
const cond = (signal: string, comparison: Condition['comparison'], value: number | string): Condition => ({ signal, comparison, value });
const rule = (action: Rule['action'], ...conditions: Condition[]): Rule => ({ conditions, action });

describe('conditions (R48)', () => {
  it('compares numbers on both sides of the value, exactly', () => {
    const at = (comparison: Condition['comparison']) => [99, 100, 101].map((n) => conditionHolds(cond('amount', comparison, 100), { amount: n }));
    expect(at('lt')).toEqual([true, false, false]);
    expect(at('le')).toEqual([true, true, false]);
    expect(at('gt')).toEqual([false, false, true]);
    expect(at('ge')).toEqual([false, true, true]);
    expect(at('eq')).toEqual([false, true, false]);
    expect(at('ne')).toEqual([true, false, true]);
  });

  it('compares choices by is and is not, and never matches a signal the item lacks', () => {
    expect(conditionHolds(cond('threeDs', 'eq', 'authenticated'), { threeDs: 'authenticated' })).toBe(true);
    expect(conditionHolds(cond('threeDs', 'eq', 'authenticated'), { threeDs: 'attempted' })).toBe(false);
    expect(conditionHolds(cond('threeDs', 'ne', 'authenticated'), { threeDs: 'attempted' })).toBe(true);
    expect(conditionHolds(cond('threeDs', 'ne', 'authenticated'), { threeDs: 'authenticated' })).toBe(false);
    expect(conditionHolds(cond('threeDs', 'ne', 'authenticated'), {})).toBe(false);
    // An ordering comparison never holds between a number and text.
    expect(conditionHolds(cond('amount', 'gt', 5), { amount: 'yes' })).toBe(false);
    expect(conditionHolds(cond('amount', 'lt', 5), { amount: 'yes' })).toBe(false);
    expect(conditionHolds(cond('amount', 'le', 5), { amount: 'yes' })).toBe(false);
    expect(conditionHolds(cond('amount', 'ge', 5), { amount: 'yes' })).toBe(false);
  });

  it('joins a rule’s conditions with AND', () => {
    const r = rule('decline', cond('amount', 'gt', 100), cond('crossBorder', 'eq', 'yes'));
    expect(ruleMatches(r, { amount: 101, crossBorder: 'yes' })).toBe(true);
    expect(ruleMatches(r, { amount: 101, crossBorder: 'no' })).toBe(false);
    expect(ruleMatches(r, { amount: 100, crossBorder: 'yes' })).toBe(false);
  });
});

describe('first-match evaluation (R49)', () => {
  const set: RuleSet = {
    rules: [rule('decline', cond('riskScore', 'ge', 70)), rule('escalate', cond('amount', 'gt', 50_000)), rule('approve', cond('riskScore', 'ge', 0))],
    fallback: { action: 'judgement' },
  };

  it('decides by the first rule that matches, even when later ones match too', () => {
    expect(evaluate(set, { riskScore: 80, amount: 90_000 })).toEqual({ source: { kind: 'rule', index: 0 }, action: 'decline' });
    expect(evaluate(set, { riskScore: 69, amount: 90_000 })).toEqual({ source: { kind: 'rule', index: 1 }, action: 'escalate' });
    expect(evaluate(set, { riskScore: 69, amount: 50_000 })).toEqual({ source: { kind: 'rule', index: 2 }, action: 'approve' });
  });

  it('falls back when no rule matches, and on every item when there are no rules', () => {
    expect(evaluate(set, { amount: 10 })).toEqual({ source: { kind: 'fallback' }, action: 'judgement' });
    expect(evaluate({ rules: [], fallback: { action: 'escalate' } }, { amount: 10 })).toEqual({ source: { kind: 'fallback' }, action: 'escalate' });
    expect(evaluate(DEFAULT_RULE_SET, {})).toEqual({ source: { kind: 'fallback' }, action: 'judgement' });
  });
});

describe('checking a rule set from outside the core (R48)', () => {
  const valid = { rules: [{ conditions: [{ signal: 'crossBorder', comparison: 'eq', value: 'yes' }], action: 'decline' }], fallback: { action: 'approve' } };
  const many = (n: number) => ({ rules: Array.from({ length: n }, () => valid.rules[0]), fallback: { action: 'judgement' } });
  const conds = (n: number) => ({ rules: [{ conditions: Array.from({ length: n }, () => valid.rules[0].conditions[0]), action: 'decline' }], fallback: { action: 'judgement' } });
  const refused = (raw: unknown, station: 'authorisation' | 'disputes' | 'settlement' = 'authorisation', params: Params = P) => {
    const out = parseRuleSet(raw, station, params);
    return typeof out === 'string' ? out : null;
  };

  it('keeps a sound rule set as a fresh copy', () => {
    const out = parseRuleSet(valid, 'authorisation', P);
    expect(out).toEqual(valid);
    expect(out).not.toBe(valid);
    expect((out as RuleSet).rules[0]).not.toBe(valid.rules[0]);
  });

  it('holds up to the parameters’ number of rules and conditions, and no more', () => {
    expect(W.maxRules).toBe(8);
    expect(W.maxConditions).toBe(3);
    expect(refused(many(8))).toBeNull();
    expect(refused(many(9))).toBe('at most 8 rules, then the fallback');
    expect(refused(many(0))).toBeNull();
    expect(refused(conds(3))).toBeNull();
    expect(refused(conds(4))).toBe('rule 1 has more than 3 conditions');
    expect(refused(conds(0))).toBe('rule 1 needs at least one condition');
    expect(refused(many(3), 'authorisation', { ...P, work: { ...W, maxRules: 2 } })).toBe('at most 2 rules, then the fallback');
  });

  it('refuses signals, comparisons, values and actions the station does not offer', () => {
    const one = (c: unknown, action: unknown = 'decline') => ({ rules: [{ conditions: [c], action }], fallback: { action: 'judgement' } });
    expect(refused(one({ signal: 'reason', comparison: 'eq', value: 'fraud' }))).toBe('rule 1, condition 1, tests a signal the authorisation station does not show');
    expect(refused(one({ signal: 'threeDs', comparison: 'lt', value: 'authenticated' }))).toBe('rule 1, condition 1, compares the 3-D Secure result in a way it cannot be compared');
    expect(refused(one({ signal: 'threeDs', comparison: 'eq', value: 'maybe' }))).toBe('rule 1, condition 1, needs one of the 3-D Secure result’s options');
    expect(refused(one({ signal: 'riskScore', comparison: 'ge', value: 100 }))).toBe('rule 1, condition 1, needs a whole number from 0 to 99 for the risk score');
    expect(refused(one({ signal: 'riskScore', comparison: 'ge', value: 99 }))).toBeNull();
    expect(refused(one({ signal: 'riskScore', comparison: 'ge', value: 0 }))).toBeNull();
    expect(refused(one({ signal: 'riskScore', comparison: 'ge', value: -1 }))).toBe('rule 1, condition 1, needs a whole number from 0 to 99 for the risk score');
    expect(refused(one({ signal: 'riskScore', comparison: 'ge', value: 50.5 }))).toBe('rule 1, condition 1, needs a whole number from 0 to 99 for the risk score');
    expect(refused(one({ signal: 'riskScore', comparison: 'ge', value: '50' }))).toBe('rule 1, condition 1, needs a whole number from 0 to 99 for the risk score');
    expect(refused(one({ signal: 'riskScore', comparison: 'ge', value: 50 }, 'fight'))).toBe('rule 1 has an action the authorisation station does not offer');
    expect(refused(one({ signal: 'reason', comparison: 'eq', value: 'fraud' }, 'fight'), 'disputes')).toBeNull();
    expect(refused({ rules: [], fallback: { action: 'decline' } }, 'settlement')).toBe('the fallback has an action the settlement station does not offer');
    expect(refused({ rules: [], fallback: { action: 'judgement' } }, 'settlement')).toBeNull();
  });

  it('refuses unknown or missing keys, prototype keys and anything that is not plain data', () => {
    expect(refused(null)).toBe('rules must be a list of rules and a fallback');
    expect(refused({ rules: [] })).toBe('rules must be a list of rules and a fallback');
    expect(refused({ ...valid, extra: 1 })).toBe('rules must be a list of rules and a fallback');
    expect(refused({ rules: 'all', fallback: { action: 'judgement' } })).toBe('rules must be a list of rules and a fallback');
    expect(refused(JSON.parse('{"rules":[],"fallback":{"action":"judgement"},"__proto__":{"x":1}}'))).toBe('rules must be a list of rules and a fallback');
    expect(refused({ rules: [{ ...valid.rules[0], note: 'x' }], fallback: { action: 'judgement' } })).toBe('rule 1 must have conditions and an action');
    expect(refused({ rules: [{ conditions: [{ ...valid.rules[0].conditions[0], extra: 1 }], action: 'decline' }], fallback: { action: 'judgement' } })).toBe(
      'rule 1, condition 1, must have a signal, a comparison and a value',
    );
    expect(refused({ rules: [], fallback: { action: 'judgement', also: 'approve' } })).toBe('the fallback must have an action');
    expect(refused({ rules: [], fallback: 'approve' })).toBe('the fallback must have an action');
  });
});

describe('rules as plain sentences (R48)', () => {
  it('reads each rule as one sentence, in the station’s words', () => {
    expect(ruleSentence(rule('decline', cond('amount', 'gt', 50_000), cond('threeDs', 'ne', 'authenticated')), 'authorisation', fmt)).toBe(
      'If the amount is more than £500.00 and the 3-D Secure result is not authenticated, decline it.',
    );
    expect(ruleSentence(rule('approve', cond('riskScore', 'lt', 30)), 'authorisation', fmt)).toBe('If the risk score is less than 30, approve it.');
    expect(ruleSentence(rule('escalate', cond('cardAgeDays', 'le', 1)), 'authorisation', fmt)).toBe('If the card’s age is at most 1 day, escalate it to me.');
    expect(ruleSentence(rule('decline', cond('crossBorder', 'eq', 'yes')), 'authorisation', fmt)).toBe('If card country differs from IP country is yes, decline it.');
    expect(ruleSentence(rule('fight', cond('winChance', 'ge', 5_000), cond('reason', 'eq', 'goodsNotReceived')), 'disputes', fmt)).toBe(
      'If the win chance with the best evidence is at least 50.00% and the reason is goods not received, fight it with the best evidence the merchant can supply.',
    );
    expect(ruleSentence(rule('accept', cond('daysToDeadline', 'eq', 0)), 'disputes', fmt)).toBe('If business days to the deadline is 0 days, accept it.');
    expect(ruleSentence(rule('escalate', cond('capturesWaiting', 'ge', 100)), 'settlement', fmt)).toBe('If the captures waiting is at least 100, escalate it to me.');
    expect(ruleSentence(rule('decline', cond('merchantMonths', 'lt', 6)), 'authorisation', fmt)).toBe('If the merchant’s months trading is less than 6 months, decline it.');
  });

  it('reads the fallback as a sentence, and the whole set numbered with the fallback last', () => {
    expect(fallbackSentence(DEFAULT_RULE_SET, 'authorisation')).toBe('For every payment, use your judgement.');
    const set: RuleSet = { rules: [rule('accept', cond('amount', 'lt', 1_000))], fallback: { action: 'escalate' } };
    expect(fallbackSentence(set, 'disputes')).toBe('For any chargeback no rule matches, escalate it to me.');
    expect(ruleSetSentences(set, 'disputes', fmt)).toEqual(['1. If the amount is less than £10.00, accept it.', 'For any chargeback no rule matches, escalate it to me.']);
    expect(fallbackSentence({ rules: [], fallback: { action: 'run' } }, 'settlement')).toBe('For every day’s settlement batch, run settlement.');
  });

  it('offers each station its own signals and actions, with an escalation at each', () => {
    expect(STATION_SIGNALS.authorisation.map((s) => s.id)).toEqual(['amount', 'riskScore', 'crossBorder', 'threeDs', 'cardAgeDays', 'velocity24h', 'merchantMonths', 'merchantRisk']);
    expect(STATION_SIGNALS.disputes.map((s) => s.id)).toEqual(['reason', 'amount', 'winChance', 'threeDsEvidence', 'daysToDeadline']);
    expect(STATION_SIGNALS.settlement.map((s) => s.id)).toEqual(['capturesWaiting', 'amountWaiting']);
    expect(STATION_SIGNALS.applications.map((s) => s.id)).toEqual(['businessType', 'riskCategory', 'monthsTrading', 'websiteCheck', 'directorCheck', 'expectedMonthlyVolume', 'averageTicket']);
    expect(STATION_ACTIONS).toEqual({ authorisation: ['approve', 'decline', 'escalate'], disputes: ['accept', 'fight', 'escalate'], settlement: ['run', 'escalate'], applications: ['approve', 'decline', 'escalate'] });
  });
});

describe('mistake rates (R50, R51)', () => {
  it('names the three kinds as the game shows them', () => {
    expect(MISTAKE_NAMES).toEqual({ yourRule: 'your rule', slip: 'slip', judgement: 'judgement' });
  });

  it('slips less with skill, and more with each whole capacity of overload, up to the cap', () => {
    expect([1, 2, 3, 4, 5].map((s) => baseSlipBps(s, W))).toEqual([800, 650, 500, 350, 200]);
    // A queue that fits the day's capacity adds nothing; one item over adds its share of the overload rate.
    expect(slipBps(1, 20, 20, W)).toBe(800);
    expect(slipBps(1, 0, 20, W)).toBe(800);
    expect(slipBps(1, 21, 20, W)).toBe(900);
    expect(slipBps(1, 40, 20, W)).toBe(2_800);
    expect(slipBps(5, 40, 20, W)).toBe(2_200);
    expect(slipBps(1, 41, 20, W)).toBe(2_900);
    expect(slipBps(1, 61, 20, W)).toBe(4_900);
    expect(slipBps(1, 62, 20, W)).toBe(5_000);
    expect(slipBps(1, 500, 20, W)).toBe(5_000);
    // Half-up rounding of the overload's share: 1 over a capacity of 3 is 666.67, so 667.
    expect(slipBps(1, 4, 3, W)).toBe(1_467);
    expect(overloadOf(20, 20)).toBe(0);
    expect(overloadOf(21, 20)).toBe(1);
    expect(overloadOf(3, 20)).toBe(0);
  });

  it('makes fewer wrong judgement calls with skill', () => {
    expect([1, 2, 3, 4, 5].map((s) => judgementBps(s, W))).toEqual([3_000, 2_400, 1_800, 1_200, 600]);
  });

  it('misapplies a rule into its opposite, leaves the batch unrun, and never misapplies an escalation', () => {
    expect(misapplied('authorisation', 'approve')).toBe('decline');
    expect(misapplied('authorisation', 'decline')).toBe('approve');
    expect(misapplied('disputes', 'accept')).toBe('fight');
    expect(misapplied('disputes', 'fight')).toBe('accept');
    expect(misapplied('settlement', 'run')).toBe('skip');
    expect(misapplied('authorisation', 'escalate')).toBeNull();
    expect(misapplied('disputes', 'escalate')).toBeNull();
  });

  it('checks the work parameters', () => {
    expect(workParamsErrors(W, P)).toEqual([]);
    expect(workParamsErrors({ ...W, maxRules: 0 }, P)).toEqual(['maxRules must be a whole number from 1']);
    expect(workParamsErrors({ ...W, maxConditions: 0 }, P)).toEqual(['maxConditions must be a whole number from 1']);
    expect(workParamsErrors({ ...W, slipPerSkillBps: 201 }, P)).toEqual(['the slip rate must stay from 0 to 10000 basis points at every skill']);
    expect(workParamsErrors({ ...W, slipPerSkillBps: 200 }, P)).toEqual([]);
    expect(workParamsErrors({ ...W, judgementPerSkillBps: 751 }, P)).toEqual(['the judgement error rate must stay from 0 to 10000 basis points at every skill']);
    expect(workParamsErrors({ ...W, judgementPerSkillBps: 750 }, P)).toEqual([]);
    expect(workParamsErrors({ ...W, maxSlipBps: 10_001 }, P)).toEqual(['overloadSlipBps and maxSlipBps must be from 0 to 10000 basis points']);
    expect(workParamsErrors({ ...W, fightFromBps: 10_001 }, P)).toEqual(['fightFromBps must be from 0 to 10000 basis points']);
    expect(workParamsErrors({ ...W, settlementRunMinute: P.clock.cutoffMinute }, P)).toEqual(['settlementRunMinute must fall in the business day, before the cutoff']);
    expect(workParamsErrors({ ...W, settlementRunMinute: P.clock.cutoffMinute - 1 }, P)).toEqual([]);
    expect(workParamsErrors({ ...W, settlementRunMinute: P.clock.openMinute }, P)).toEqual([]);
    expect(workParamsErrors({ ...W, settlementRunMinute: P.clock.openMinute - 1 }, P)).toEqual(['settlementRunMinute must fall in the business day, before the cutoff']);
  });
});

describe('the staff modules stay inside the core', () => {
  it('use no DOM, clock, storage or Math.random, and import nothing from the shell or the UI', () => {
    const dir = resolve(import.meta.dirname, '../../src/sim/staff');
    const files = [...readdirSync(dir).filter((f) => f.endsWith('.ts')), ...readdirSync(join(dir, 'stations')).map((f) => `stations/${f}`)];
    expect(files.sort()).toEqual(['hiring.ts', 'incidents.ts', 'milestone.ts', 'mistakes.ts', 'payroll.ts', 'roles.ts', 'rules.ts', 'stations/applications.ts', 'stations/auth.ts', 'stations/disputes.ts', 'stations/settlement.ts', 'work.ts']);
    for (const file of files) {
      const source = readFileSync(join(dir, file), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');
      for (const pattern of [/Math\.random/, /\bDate\b/, /\bdocument\b/, /\bwindow\b/, /localStorage/, /from '(\.\.\/)+(app|ui|view3d|save)\//]) expect(source, `${file} matches ${pattern}`).not.toMatch(pattern);
    }
  });
});
