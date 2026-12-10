// The rules builder's content (R48) and the escalations panel's (R54): values typed as pounds and
// percentages become whole pence and basis points; rules are added, edited, reordered and removed
// within the limits; each draft reads as sentences; and each escalation says what it is, who
// escalated it under which rule, and its deadline. The DOM is driven in rules.e2e.ts.
import { onboardingOf } from '../../src/sim/onboarding.ts';
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { tick } from '../../src/sim/core.ts';
import { signalDef, type NumberSignal, type RuleSet } from '../../src/sim/staff/rules.ts';
import { setRules } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { escalationsBacklogText, escalationsModel } from '../../src/ui/panels/escalations.ts';
import {
  addCondition,
  addRule,
  canAddCondition,
  canAddRule,
  draftFallbackSentence,
  draftOf,
  draftRuleSentence,
  inputOf,
  moveRule,
  newCondition,
  parseDraft,
  removeCondition,
  removeRule,
  rulesInForce,
  setAction,
  setCondition,
  setFallback,
  staffChoices,
  valueOf,
  type Draft,
} from '../../src/ui/rules-builder.ts';
import { member } from './bank.fixtures.ts';

const P = PARAMS;
const amount = signalDef('authorisation', 'amount') as NumberSignal;
const risk = signalDef('authorisation', 'riskScore') as NumberSignal;
const win = signalDef('disputes', 'winChance') as NumberSignal;
const threeDs = signalDef('authorisation', 'threeDs');
const empty: Draft = { station: 'authorisation', rules: [], fallback: 'judgement' };

describe('values as the player types them', () => {
  it('reads pounds as whole pence, with or without the pence, a £ or commas', () => {
    expect(valueOf(amount, '500')).toBe(50_000);
    expect(valueOf(amount, '500.5')).toBe(50_050);
    expect(valueOf(amount, '500.05')).toBe(50_005);
    expect(valueOf(amount, '£1,240.00')).toBe(124_000);
    expect(valueOf(amount, ' 0.01 ')).toBe(1);
    expect(valueOf(amount, '0')).toBe(0);
    for (const bad of ['', '12.345', '-5', 'ten', '1e3', '.5', '12.']) expect(valueOf(amount, bad), bad).toBeNull();
    expect(inputOf(amount, 50_005)).toBe('500.05');
    expect(inputOf(amount, 7)).toBe('0.07');
  });

  it('reads percentages as basis points, up to 100%', () => {
    expect(valueOf(win, '50')).toBe(5_000);
    expect(valueOf(win, '50%')).toBe(5_000);
    expect(valueOf(win, '12.5')).toBe(1_250);
    expect(valueOf(win, '100')).toBe(10_000);
    expect(valueOf(win, '100.01')).toBeNull();
    expect(inputOf(win, 5_000)).toBe('50');
    expect(inputOf(win, 1_250)).toBe('12.50');
  });

  it('reads whole numbers within the signal’s range, and only an option for a choice', () => {
    expect(valueOf(risk, '99')).toBe(99);
    expect(valueOf(risk, '100')).toBeNull();
    expect(valueOf(risk, '0')).toBe(0);
    expect(valueOf(risk, '7.5')).toBeNull();
    expect(valueOf(threeDs as never, 'authenticated')).toBe('authenticated');
    expect(valueOf(threeDs as never, 'maybe')).toBeNull();
  });
});

describe('building a rule set', () => {
  it('adds rules up to the limit, each starting with one condition on the first signal', () => {
    let d = empty;
    for (let i = 0; i < 8; i++) {
      expect(canAddRule(d, P)).toBe(true);
      d = addRule(d, P);
    }
    expect(d.rules).toHaveLength(8);
    expect(canAddRule(d, P)).toBe(false);
    expect(addRule(d, P)).toBe(d);
    expect(d.rules[0]).toEqual({ conditions: [{ signal: 'amount', comparison: 'ge', input: '' }], action: 'approve' });
  });

  it('adds conditions joined by AND up to the limit, and keeps at least one', () => {
    let d = addRule(empty, P);
    d = addCondition(d, 0, P);
    d = addCondition(d, 0, P);
    expect(d.rules[0].conditions).toHaveLength(3);
    expect(canAddCondition(d.rules[0], P)).toBe(false);
    expect(addCondition(d, 0, P)).toBe(d);
    d = removeCondition(d, 0, 1);
    d = removeCondition(d, 0, 0);
    expect(d.rules[0].conditions).toHaveLength(1);
    expect(removeCondition(d, 0, 0)).toBe(d);
  });

  it('starts a condition afresh when its signal changes, and keeps it otherwise', () => {
    let d = addRule(empty, P);
    d = setCondition(d, 0, 0, { input: '500' });
    d = setCondition(d, 0, 0, { comparison: 'gt' });
    expect(d.rules[0].conditions[0]).toEqual({ signal: 'amount', comparison: 'gt', input: '500' });
    d = setCondition(d, 0, 0, { signal: 'threeDs' });
    expect(d.rules[0].conditions[0]).toEqual({ signal: 'threeDs', comparison: 'eq', input: 'authenticated' });
    expect(newCondition('disputes')).toEqual({ signal: 'reason', comparison: 'eq', input: 'fraud' });
  });

  it('moves rules up and down, not past either end, and deletes them', () => {
    let d = addRule(addRule(addRule(empty, P), P), P);
    d = setAction(setAction(d, 1, 'decline'), 2, 'escalate');
    expect(d.rules.map((r) => r.action)).toEqual(['approve', 'decline', 'escalate']);
    expect(moveRule(d, 2, -1).rules.map((r) => r.action)).toEqual(['approve', 'escalate', 'decline']);
    expect(moveRule(d, 0, 1).rules.map((r) => r.action)).toEqual(['decline', 'approve', 'escalate']);
    expect(moveRule(d, 0, -1)).toBe(d);
    expect(moveRule(d, 2, 1)).toBe(d);
    expect(removeRule(d, 1).rules.map((r) => r.action)).toEqual(['approve', 'escalate']);
  });

  it('turns a draft into the rule set the core takes, or says what to fix', () => {
    let d = addRule(empty, P);
    expect(parseDraft(d, P)).toBe('Rule 1, condition 1: enter an amount in pounds, like 25.00 for the amount.');
    d = setCondition(d, 0, 0, { comparison: 'gt', input: '500' });
    d = setAction(d, 0, 'decline');
    d = addCondition(d, 0, P);
    d = setCondition(d, 0, 1, { signal: 'threeDs' });
    d = setCondition(d, 0, 1, { comparison: 'ne' });
    d = setFallback(d, 'escalate');
    const set: RuleSet = {
      rules: [
        {
          conditions: [
            { signal: 'amount', comparison: 'gt', value: 50_000 },
            { signal: 'threeDs', comparison: 'ne', value: 'authenticated' },
          ],
          action: 'decline',
        },
      ],
      fallback: { action: 'escalate' },
    };
    expect(parseDraft(d, P)).toEqual(set);
    // A saved set comes back as a draft that reads the same, with its pence shown.
    const back = draftOf(set, 'authorisation');
    expect(back.rules[0].conditions[0]).toEqual({ signal: 'amount', comparison: 'gt', input: '500.00' });
    expect(parseDraft(back, P)).toEqual(set);
    expect(parseDraft(setCondition(d, 0, 0, { signal: 'riskScore' }), P)).toBe('Rule 1, condition 1: enter a whole number for the risk score.');
  });

  it('reads the draft as sentences while it is built', () => {
    let d = addRule(empty, P);
    expect(draftRuleSentence(d, 0)).toBe('Rule 1 needs a value for the amount.');
    d = setCondition(d, 0, 0, { comparison: 'gt', input: '500' });
    d = setAction(d, 0, 'decline');
    expect(draftRuleSentence(d, 0)).toBe('If the amount is more than £500.00, decline it.');
    expect(draftFallbackSentence(d)).toBe('For any payment no rule matches, use your judgement.');
    expect(draftFallbackSentence(empty)).toBe('For every payment, use your judgement.');
  });
});

describe('who the builder offers, and the rules in force', () => {
  const s0 = createInitialState(1, P);
  const s = {
    ...s0,
    staff: {
      ...s0.staff,
      members: [member({ id: 'staff-1', name: 'Ada Ashcombe', role: 'paymentsAnalyst' }), member({ id: 'staff-2', name: 'Cal Crane', role: 'underwriter' }), member({ id: 'staff-3', name: 'Dee Dale', role: 'disputesAnalyst' })],
    },
  };
  const off = { ...s, onboarding: { ...onboardingOf(s), enabled: false } };

  it('lists the staff who work a queue by rules, with their station', () => {
    expect(staffChoices(s, P)).toEqual([
      { id: 'staff-1', label: 'Ada Ashcombe, payments analyst at the Authorisation queue', station: 'authorisation' },
      { id: 'staff-2', label: 'Cal Crane, underwriter at the Merchant applications', station: 'applications' },
      { id: 'staff-3', label: 'Dee Dale, disputes analyst at the Disputes', station: 'disputes' },
    ]);
    expect(staffChoices(s0, P)).toEqual([]);
    // With onboarding off the underwriter has no queue to work by rules (R81).
    expect(staffChoices(off, P).map((c) => c.id)).toEqual(['staff-1', 'staff-3']);
  });

  it('shows a member’s rules in force as numbered sentences, the fallback last', () => {
    expect(rulesInForce(s, s.staff.members[0], P)).toEqual(['For every payment, use your judgement.']);
    const set = setRules(s, 'staff-3', { rules: [{ conditions: [{ signal: 'winChance', comparison: 'lt', value: 2_000 }], action: 'accept' }], fallback: { action: 'fight' } }, { day: 1, minute: 540 }).state;
    expect(rulesInForce(set, set.staff.members[2], P)).toEqual([
      '1. If the win chance with the best evidence is less than 20.00%, accept it.',
      'For any chargeback no rule matches, fight it with the best evidence the merchant can supply.',
    ]);
    expect(rulesInForce(s, s.staff.members[1], P)).toEqual(['For every merchant application, use your judgement.']);
    expect(rulesInForce(off, off.staff.members[1], P)).toEqual([]);
  });
});

describe('the escalations panel (R54)', () => {
  it('lists each escalated item with who escalated it under which rule, its deadline and what happens if it is left', () => {
    const s0 = createInitialState(1, P);
    let s: GameState = { ...s0, staff: { ...s0.staff, members: [member({ id: 'staff-1', name: 'Ada Ashcombe', role: 'paymentsAnalyst', capacity: 100, salaryPence: 0 })] } };
    expect(escalationsModel(s, P)).toEqual({ summary: 'Nothing escalated to you.', rows: [] });
    expect(escalationsBacklogText(s)).toBe('Nothing waiting.');
    s = setRules(s, 'staff-1', { rules: [{ conditions: [{ signal: 'amount', comparison: 'ge', value: 0 }], action: 'escalate' }], fallback: { action: 'approve' } }, { day: 1, minute: 540 }).state;
    for (let i = 0; i < 30; i++) s = tick(s, 1_000, P).state;
    const model = escalationsModel(s, P);
    expect(model.rows.length).toBeGreaterThan(0);
    const e = s.work.escalations[0];
    const p = s.payments.items.find((x) => x.id === e.itemId);
    const merchant = s.merchants.find((m) => m.id === p?.merchantId)?.name;
    expect(model.rows[0]).toEqual({
      id: e.id,
      station: 'authorisation',
      title: `Payment ${e.itemId}: £${((p?.signals.amount ?? 0) / 100).toFixed(2)} at ${merchant}`,
      why: `Escalated to you by Ada Ashcombe (payments analyst) at Day 1 · ${String(Math.floor(e.minute / 60)).padStart(2, '0')}:${String(e.minute % 60).padStart(2, '0')} by rule 1: “If the amount is at least £0.00, escalate it to me.”`,
      deadline: 'Deadline: Day 1 · 17:00; left, it is declined as abandoned.',
      openLabel: `Open Authorisation queue for ${e.itemId}`,
    });
    expect(model.summary).toBe(`${model.rows.length === 1 ? '1 item' : `${model.rows.length} items`} your staff handed back to you. Decide each at its station before its deadline.`);
    expect(escalationsBacklogText(s)).toBe(`${model.rows.length} waiting; first deadline Day 1 · 17:00.`);
    expect(escalationsModel(s0, P).summary).toBe('Nothing escalated. Once you hire, items an “escalate to me” rule hands back wait here.');
  });
});
