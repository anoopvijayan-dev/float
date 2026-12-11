// The save schema (T24; R67): every object in a save must hold exactly the keys its schema names,
// with no prototype keys, and every value must be of its kind. Checked on the kit's parts at their
// boundaries, and on whole played games: an unknown key, a prototype key or a missing key added at
// any object in the state is refused, and every played state is accepted.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { arr, bool, either, finite, int, keyed, lit, nullable, obj, optional, pattern, refine, str, tagged, tuple } from '../../src/save/schema/kit.ts';
import { gameStateSchema } from '../../src/save/schema/state.ts';
import { parseBody, validateState } from '../../src/save/validate.ts';
import { MAX_COMPANY_NAME_LENGTH } from '../../src/sim/core.ts';
import { STATE_VERSION, createInitialState, type GameState } from '../../src/sim/state.ts';
import { play } from '../bot/player.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a copy of the state, changed by hand
type Loose = any;

const ok = (s: { check: (v: unknown, p: string) => string | null }, v: unknown) => s.check(v, 'v');

describe('the schema kit', () => {
  it('int: whole numbers within the bounds, bounds included', () => {
    const s = int(2, 5);
    expect(ok(s, 2)).toBeNull();
    expect(ok(s, 5)).toBeNull();
    expect(ok(s, 1)).toBe('v: expected a whole number from 2 to 5');
    expect(ok(s, 6)).toBe('v: expected a whole number from 2 to 5');
    for (const bad of [2.5, Number.NaN, Infinity, '3', null, 2 ** 53]) expect(ok(s, bad)).toBe('v: expected a whole number');
    expect(ok(int(), -(2 ** 53 - 1))).toBeNull();
    expect(ok(int(), 2 ** 53 - 1)).toBeNull();
  });

  it('finite, bool, str and pattern', () => {
    expect(ok(finite, 1.5)).toBeNull();
    expect(ok(finite, Number.NaN)).toBe('v: expected a number');
    expect(ok(finite, '1')).toBe('v: expected a number');
    expect(ok(bool, false)).toBeNull();
    expect(ok(bool, 0)).toBe('v: expected true or false');
    expect(ok(str(3), 'abc')).toBeNull();
    expect(ok(str(3), 'abcd')).toBe('v: text longer than 3 characters');
    expect(ok(str(3), 3)).toBe('v: expected text');
    const p = pattern(/^staff-\d+$/, 8);
    expect(ok(p, 'staff-12')).toBeNull();
    expect(ok(p, 'staff-123')).not.toBeNull();
    expect(ok(p, 'staff-x')).not.toBeNull();
    expect(ok(p, 5)).not.toBeNull();
  });

  it('lit, nullable and either', () => {
    const s = lit('a', 'b');
    expect(ok(s, 'a')).toBeNull();
    expect(ok(s, 'c')).toBe('v: expected one of "a", "b"');
    expect(ok(nullable(s), null)).toBeNull();
    expect(ok(nullable(s), 'c')).not.toBeNull();
    expect(ok(s, null)).not.toBeNull();
    const e = either(int(0, 1), str(1));
    expect(ok(e, 1)).toBeNull();
    expect(ok(e, 'x')).toBeNull();
    expect(ok(e, 2)).toBe('v: expected a whole number from 0 to 1');
    expect(ok(e, 'xy')).not.toBeNull();
  });

  it('arr and tuple: plain lists only, of the right items and length', () => {
    const s = arr(int(0, 9), 2);
    expect(ok(s, [])).toBeNull();
    expect(ok(s, [1, 2])).toBeNull();
    expect(ok(s, [1, 2, 3])).toBe('v: more than 2 items');
    expect(ok(s, [1, 10])).toBe('v[1]: expected a whole number from 0 to 9');
    expect(ok(s, { 0: 1, length: 1 })).toBe('v: expected a list');
    const extra = Object.assign([1], { more: 1 });
    expect(ok(s, extra)).toBe('v: a list with extra keys');
    const t = tuple(int(), str(2));
    expect(ok(t, [1, 'ab'])).toBeNull();
    expect(ok(t, [1])).toBe('v: expected 2 items');
    expect(ok(t, [1, 'ab', 3])).toBe('v: expected 2 items');
    expect(ok(t, ['ab', 1])).not.toBeNull();
  });

  it('obj: exactly the named keys; unknown keys and prototype keys are refused by name', () => {
    const s = obj({ a: int(), b: optional(str(5)) });
    expect(ok(s, { a: 1 })).toBeNull();
    expect(ok(s, { a: 1, b: 'x' })).toBeNull();
    expect(ok(s, { a: 1, b: 2 })).toBe('v.b: expected text');
    expect(ok(s, {})).toBe('v.a: missing');
    expect(ok(s, { a: 1, c: 1 })).toBe('v: unknown key "c"');
    expect(ok(s, Object.assign(Object.create(null), { a: 1 }))).toBeNull();
    for (const key of ['__proto__', 'constructor', 'prototype']) {
      const parsed = JSON.parse(`{"a":1,"${key}":{}}`) as unknown;
      expect(ok(s, parsed)).toBe(`v: prototype key ${key}`);
    }
    expect(ok(s, { a: 1, [Symbol('x')]: 1 })).toBe('v: unknown key "(a symbol)"');
    expect(ok(s, new (class {
      a = 1;
    })())).toBe('v: expected an object');
    expect(ok(s, [1])).toBe('v: expected an object');
    expect(ok(s, null)).toBe('v: expected an object');
  });

  it('keyed, tagged and refine', () => {
    const k = keyed(['x', 'y'], bool);
    expect(ok(k, { x: true, y: false })).toBeNull();
    expect(ok(k, { x: true })).toBe('v.y: missing');
    expect(ok(k, { x: true, y: false, z: true })).toBe('v: unknown key "z"');
    const t = tagged('kind', { a: obj({ kind: lit('a'), n: int() }), b: obj({ kind: lit('b') }) });
    expect(ok(t, { kind: 'a', n: 1 })).toBeNull();
    expect(ok(t, { kind: 'b' })).toBeNull();
    expect(ok(t, { kind: 'b', n: 1 })).toBe('v: unknown key "n"');
    expect(ok(t, { kind: 'c' })).toBe('v.kind: expected one of a, b');
    expect(ok(t, { kind: 'toString' })).toBe('v.kind: expected one of a, b');
    expect(ok(t, 'a')).toBe('v: expected an object');
    const r = refine(int(), (n, path) => (n % 2 === 0 ? null : `${path}: odd`));
    expect(ok(r, 2)).toBeNull();
    expect(ok(r, 3)).toBe('v: odd');
    expect(ok(r, 'x')).toBe('v: expected a whole number');
  });
});

describe('parseBody', () => {
  it('parses JSON, refusing any prototype key at any depth', () => {
    expect(parseBody('{"a":[1,{"b":2}]}')).toEqual({ ok: true, value: { a: [1, { b: 2 }] } });
    expect(parseBody('{"a":[1,{"__proto__":{"x":1}}]}').ok).toBe(false);
    expect(parseBody('{"constructor":{"prototype":{}}}').ok).toBe(false);
    expect(parseBody('{"prototype":1}').ok).toBe(false);
    expect(parseBody('not json').ok).toBe(false);
    expect(({} as Record<string, unknown>).x).toBeUndefined();
  });
});

const PLAYED: GameState[] = [
  createInitialState(1, PARAMS),
  createInitialState(0xffffffff, PARAMS, { tutorial: true }),
  ...[1, 2, 3, 5, 8].map((seed) => play(seed, 'diligent', PARAMS, 14).state),
  ...[4, 6].map((seed) => play(seed, 'prompted', PARAMS, 20).state),
];

describe('the game state schema', () => {
  it('accepts every state the game makes, through JSON as a save holds it', () => {
    for (const state of PLAYED) expect(gameStateSchema.check(JSON.parse(JSON.stringify(state)), 'state')).toBeNull();
    // The played games reach the parts of the state that start empty.
    expect(PLAYED.some((s) => s.staff.members.length > 0 && s.work.decisions.length > 0)).toBe(true);
    expect(PLAYED.some((s) => s.incidents.items.length > 0)).toBe(true);
    expect(PLAYED.some((s) => s.reserves.holds.length > 0 && s.bank.reviews.length > 0)).toBe(true);
  });

  /** Every object in `value` with its path, one per path pattern (list positions folded together). */
  function objects(value: unknown, path: (string | number)[] = [], seen = new Set<string>()): (string | number)[][] {
    const pattern = path.map((p) => (typeof p === 'number' ? '[]' : p)).join('.');
    if (Array.isArray(value)) return value.flatMap((v, i) => objects(v, [...path, i], seen));
    if (typeof value !== 'object' || value === null) return [];
    const found = seen.has(pattern) ? [] : [path];
    seen.add(pattern);
    return [...found, ...Object.entries(value).flatMap(([k, v]) => objects(v, [...path, k], seen))];
  }
  const at = (root: unknown, path: (string | number)[]) => path.reduce<unknown>((v, p) => (v as Record<string | number, unknown>)[p], root);
  const rich = PLAYED.reduce((a, b) => (JSON.stringify(b).length > JSON.stringify(a).length ? b : a));
  const paths = PLAYED.flatMap((s) => objects(s).map((p) => ({ s, p })));

  it('refuses an unknown key, or a prototype key, added to any object in the state', () => {
    expect(paths.length).toBeGreaterThan(60);
    for (const { s, p } of paths) {
      for (const key of ['extra', '__proto__', 'constructor', 'prototype']) {
        const copy = JSON.parse(JSON.stringify(s)) as unknown;
        Object.defineProperty(at(copy, p), key, { value: 1, enumerable: true, configurable: true, writable: true });
        const problem = gameStateSchema.check(copy, 'state');
        expect(problem, `${key} at ${p.join('.')}`).not.toBeNull();
        expect(problem).toContain(key === 'extra' ? 'unknown key "extra"' : `prototype key ${key}`);
      }
    }
  });

  it('refuses any key taken from any object in the state, except the first-review report, onboarding, reconciliation, a payout hold, pre-arbitration and the office, which older saves lack', () => {
    for (const { s, p } of paths) {
      for (const key of Object.keys(at(s, p) as object)) {
        const copy = JSON.parse(JSON.stringify(s)) as Record<string, unknown>;
        delete (at(copy, p) as Record<string, unknown>)[key];
        const where = [...p, key].join('.');
        if (where === 'story.firstReview' || where === 'onboarding' || where === 'recon' || where === 'prearb' || where === 'office' || /^disputes\.items\.\d+\.prearb$/.test(where) || /^settlement\.batches\.\d+\.merchants\.\d+\.held$/.test(where)) expect(gameStateSchema.check(copy, 'state')).toBeNull();
        else {
          // A union's tag says which kind is missing rather than that it is missing.
          const path = `state.${where.replace(/\.(\d+)(?=\.|$)/g, '[$1]')}`;
          const problem = gameStateSchema.check(copy, 'state');
          expect([`${path}: missing`, `${path}: expected one of rolling, fixed`, `${path}: expected one of first, volume, band`, `${path}: expected one of posting, review, uncovered`, `${path}: expected one of rule, fallback`]).toContain(problem);
        }
      }
    }
  });

  it('refuses values of the wrong kind, with where they are', () => {
    const cases: [string, (s: Loose) => void, string][] = [
      ['a fraction of a penny', (s) => (s.ledger.postings[0].lines[0].amount = 0.5), 'state.ledger.postings[0].lines[0].amount: expected a whole number'],
      ['a posting that does not balance', (s) => (s.ledger.postings[0].lines[0].amount += 1), 'state.ledger.postings[0]: posting does not balance'],
      ['another currency', (s) => (s.ledger.currency = 'USD'), 'state.ledger.currency: expected one of "GBP"'],
      ['an account that does not exist', (s) => (s.ledger.postings[0].lines[0].account = 'merchant:m1:pocket'), 'state.ledger.postings[0].lines[0].account: expected one of'],
      ['day 0', (s) => (s.clock.day = 0), 'state.clock.day: expected a whole number from 1'],
      ['another state version', (s) => (s.stateVersion = STATE_VERSION + 1), `state.stateVersion: expected ${STATE_VERSION}`],
      ['a seed above 32 bits', (s) => (s.seed = 2 ** 32), 'state.seed: expected a whole number from 0 to 4294967295'],
      ['a generator with three words', (s) => s.rng.s.pop(), 'state.rng.s: expected 4 items'],
      ['an unknown merchant type', (s) => (s.merchants[0].type = 'casino'), 'state.merchants[0].type: expected one of'],
      ['an unknown reserve kind', (s) => (s.merchants[0].reserve = { kind: 'both', bps: 1 }), 'state.merchants[0].reserve.kind: expected one of rolling, fixed'],
      ['a card number longer than the last four digits', (s) => (s.payments.items[0].signals.cardLast4 = '4111111111111111'), 'state.payments.items[0].signals.cardLast4'],
      ['a holder who is nobody', (s) => (s.payments.items.find((p: Loose) => p.decision !== null).decision.by = 'admin'), 'by: expected one of "player"'],
      ['a list where an object goes', (s) => (s.clock = []), 'state.clock: expected an object'],
      ['an object where a list goes', (s) => (s.merchants = {}), 'state.merchants: expected a list'],
      ['a tutorial step that does not exist', (s) => (s.tutorial.steps.flyPlane = 'done'), 'state.tutorial.steps: unknown key "flyPlane"'],
    ];
    for (const [what, change, message] of cases) {
      const copy = JSON.parse(JSON.stringify(rich)) as Loose;
      change(copy);
      const problem = gameStateSchema.check(copy, 'state');
      expect(problem, what).not.toBeNull();
      expect(problem, what).toContain(message);
    }
  });

  it('holds each bound at its edge: the edge is accepted, one past it refused', () => {
    // [what, where, edge accepted, one past refused]
    const edges: [string, (s: Loose, v: number) => void, number, number][] = [
      ['minute of the day, top', (s, v) => (s.ledger.postings[0].minute = v), 24 * 60, 24 * 60 + 1],
      ['minute of the day, bottom', (s, v) => (s.ledger.postings[0].minute = v), 0, -1],
      ['a business day', (s, v) => (s.clock.day = v), 1, 0],
      ['time into the day', (s, v) => (s.clock.msIntoDay = v), 0, -1],
      ['a sequence number', (s, v) => (s.ledger.nextSeq = v), 1, 0],
      ['a generator word, top', (s, v) => (s.rng.s[0] = v), 0xffffffff, 2 ** 32],
      ['a generator word, bottom', (s, v) => (s.rng.s[0] = v), 0, -1],
      ['a seed, bottom', (s, v) => (s.seed = v), 0, -1],
      ['a params version', (s, v) => (s.paramsVersion = v), 1, 0],
    ];
    for (const [what, set, edge, past] of edges) {
      const good = JSON.parse(JSON.stringify(rich)) as Loose;
      set(good, edge);
      expect(gameStateSchema.check(good, 'state'), what).toBeNull();
      const bad = JSON.parse(JSON.stringify(rich)) as Loose;
      set(bad, past);
      expect(gameStateSchema.check(bad, 'state'), what).toContain('expected a whole number from');
    }
  });

  it('accepts the company names the game accepts, and refuses the rest', () => {
    const withName = (name: unknown) => ({ ...JSON.parse(JSON.stringify(PLAYED[0])), companyName: name }) as unknown;
    for (const name of ['', 'Acme Pay', 'x'.repeat(MAX_COMPANY_NAME_LENGTH), '<img src=x onerror=alert(1)>', 'Café £ ü']) expect(validateState(withName(name)).ok, name).toBe(true);
    for (const name of ['x'.repeat(MAX_COMPANY_NAME_LENGTH + 1), ' Acme', 'Acme ', 'A\u0000B', 'A\nB', 'A\u001fB', 'A\u007fB', 'A\u009fB', 42]) {
      expect(validateState(withName(name)).ok, JSON.stringify(name)).toBe(false);
    }
    // Just outside the control ranges.
    for (const name of ['A B', 'A~B', 'A B']) expect(validateState(withName(name)).ok, JSON.stringify(name)).toBe(true);
  });

  it('validateState says what is wrong, and passes a good state through as it is', () => {
    const state = PLAYED[2];
    expect(validateState(state)).toEqual({ ok: true, state });
    expect(validateState(null)).toEqual({ ok: false, problem: 'state: expected an object' });
  });
});
