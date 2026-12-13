import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { applyCommand, replay, step, tick, type Command, type Input } from '../../src/sim/core.ts';
import { balance, trialBalance } from '../../src/sim/ledger.ts';
import { createRng, nextBelow, type RngState } from '../../src/sim/rng.ts';
import { createInitialState, STATE_VERSION, type GameState } from '../../src/sim/state.ts';
import { hudModel } from '../../src/ui/hud.ts';
import { formatMoney } from '../../src/ui/format.ts';

const P = PARAMS;

function name(id: string, value: string): Command {
  return { id, type: 'setCompanyName', payload: { name: value } };
}

function cashFromPostings(state: GameState): number {
  let total = 0;
  for (const p of state.ledger.postings) for (const l of p.lines) if (l.account === 'cash') total += l.amount;
  return total;
}

describe('a new game', () => {
  it('opens on day 1 at 09:00 with the starting cash paid in through the ledger', () => {
    const state = createInitialState(7, P);
    expect(state.stateVersion).toBe(STATE_VERSION);
    expect(STATE_VERSION).toBe(5);
    expect(state.paramsVersion).toBe(15);
    expect(state.seed).toBe(7);
    // Setting up the starting merchants and day 1's payments draws from the seeded generator (R20).
    expect(state.rng).not.toEqual(createRng(7));
    expect(createInitialState(7, P)).toEqual(state);
    expect(state.clock).toEqual({ day: 1, msIntoDay: 0 });
    expect(state.appliedCommandIds).toEqual([]);
    expect(state.companyName).toBe('');
    expect(state.ledger.postings).toEqual([
      {
        id: 'p1',
        seq: 1,
        currency: 'GBP',
        day: 1,
        minute: 540,
        memo: 'Founder pays in starting capital',
        lines: [
          { account: 'cash', amount: 500_000 },
          { account: 'founderCapital', amount: -500_000 },
        ],
      },
    ]);
    expect(balance(state.ledger, 'cash')).toBe(500_000);
    expect(trialBalance(state.ledger)).toBe(0n);
    expect(() => createInitialState(-1, P)).toThrow(RangeError);
  });

  it('takes the starting cash from the params', () => {
    const state = createInitialState(1, { ...P, money: { ...P.money, startingCashPence: 123_456 } });
    expect(balance(state.ledger, 'cash')).toBe(123_456);
    expect(balance(state.ledger, 'founderCapital')).toBe(-123_456);
  });
});

describe('command envelope with id dedupe (R21, P8)', () => {
  it('applies a command once and ignores the same id after that, returning the very same state', () => {
    const start = createInitialState(1, P);
    const once = applyCommand(start, name('a-1', '  Brightpay  '), P);
    expect(once.state.companyName).toBe('Brightpay');
    expect(once.state.appliedCommandIds).toEqual(['a-1']);
    expect(once.events).toEqual([
      { type: 'commandApplied', id: 'a-1', commandType: 'setCompanyName' },
      { type: 'companyNamed', name: 'Brightpay' },
    ]);
    const twice = applyCommand(once.state, name('a-1', 'Something else'), P);
    expect(twice.state).toBe(once.state);
    expect(twice.events).toEqual([{ type: 'commandIgnored', id: 'a-1', reason: 'already applied' }]);
    // A later command with a new id still applies.
    const third = applyCommand(twice.state, name('a-2', 'Brightpay'), P);
    expect(third.state.appliedCommandIds).toEqual(['a-1', 'a-2']);
    expect(start.appliedCommandIds).toEqual([]);
    expect(start.companyName).toBe('');
  });

  it('ignores a repeated id even far later, after other commands and time', () => {
    let state = applyCommand(createInitialState(1, P), name('x', 'One'), P).state;
    state = tick(state, 90_000, P).state;
    state = applyCommand(state, name('y', 'Two'), P).state;
    const again = applyCommand(state, name('x', 'Three'), P);
    expect(again.state).toBe(state);
    expect(again.state.companyName).toBe('Two');
  });

  it('accepts ids from 1 to 64 characters and refuses others without recording them', () => {
    const start = createInitialState(1, P);
    expect(applyCommand(start, name('i'.repeat(64), 'A'), P).state.appliedCommandIds).toEqual(['i'.repeat(64)]);
    for (const id of ['', 'i'.repeat(65)]) {
      const result = applyCommand(start, name(id, 'A'), P);
      expect(result.state).toBe(start);
      expect(result.events).toEqual([{ type: 'commandRejected', id, reason: 'command id must be 1 to 64 characters' }]);
    }
    const noId = applyCommand(start, { type: 'setCompanyName', payload: { name: 'A' } } as unknown as Command, P);
    expect(noId.state).toBe(start);
    expect(noId.events).toEqual([{ type: 'commandRejected', id: '', reason: 'command id must be 1 to 64 characters' }]);
    expect(applyCommand(start, null as unknown as Command, P).state).toBe(start);
  });

  it('refuses unknown command types, including object-prototype names', () => {
    const start = createInitialState(1, P);
    for (const type of ['launchRocket', '__proto__', 'toString', 'constructor', 7]) {
      const result = applyCommand(start, { id: 'c1', type, payload: {} } as unknown as Command, P);
      expect(result.state).toBe(start);
      expect(result.events).toEqual([{ type: 'commandRejected', id: 'c1', reason: `unknown command type ${JSON.stringify(type)}` }]);
    }
  });

  it('does not record the id of a refused command, so a corrected one with that id applies', () => {
    const start = createInitialState(1, P);
    const refused = applyCommand(start, name('c1', 'x'.repeat(41)), P);
    expect(refused.state).toBe(start);
    expect(refused.events).toEqual([{ type: 'commandRejected', id: 'c1', reason: 'name must be at most 40 characters' }]);
    const fixed = applyCommand(refused.state, name('c1', 'x'.repeat(40)), P);
    expect(fixed.state.companyName).toBe('x'.repeat(40));
    expect(fixed.state.appliedCommandIds).toEqual(['c1']);
  });
});

describe('the company name (R75)', () => {
  const start = createInitialState(1, P);
  const result = (value: unknown) => applyCommand(start, { id: 'n', type: 'setCompanyName', payload: { name: value } } as Command, P);

  it('trims and allows up to 40 characters', () => {
    expect(result(`  ${'a'.repeat(40)}  `).state.companyName).toBe('a'.repeat(40));
    expect(result('a'.repeat(41)).state).toBe(start);
    expect(result('').state.companyName).toBe('');
    expect(result('O’Brien & Co.').state.companyName).toBe('O’Brien & Co.');
    expect(result('a b').state.companyName).toBe('a b');
  });

  it('refuses control characters and anything that is not text', () => {
    for (const bad of ['a\u0000b', 'a\u0007b', 'a\u001fb', 'a\u007fb', 'a\u0085b', 'a\u009fb']) {
      expect(result(bad).events).toEqual([{ type: 'commandRejected', id: 'n', reason: 'name must not contain control characters' }]);
    }
    expect(result('a b').state.companyName).toBe('a b');
    expect(result('a b').state).not.toBe(start);
    expect(result(42).events).toEqual([{ type: 'commandRejected', id: 'n', reason: 'name must be text' }]);
    expect(applyCommand(start, { id: 'n', type: 'setCompanyName', payload: null } as unknown as Command, P).state).toBe(start);
    expect(applyCommand(start, { id: 'n', type: 'setCompanyName', payload: [] } as unknown as Command, P).state).toBe(start);
  });
});

describe('time through the core', () => {
  it('moves the clock and reports day changes; no time changes nothing', () => {
    const start = createInitialState(1, P);
    expect(tick(start, 0, P)).toEqual({ state: start, events: [] });
    expect(tick(start, 0, P).state).toBe(start);
    const later = tick(start, 120_000, P);
    expect(later.state.clock).toEqual({ day: 2, msIntoDay: 0 });
    expect(later.events.filter((e) => e.type === 'dayEnded' || e.type === 'dayStarted')).toEqual([
      { type: 'dayEnded', day: 1 },
      { type: 'dayStarted', day: 2 },
    ]);
    expect(later.state.ledger).toBe(start.ledger);
    expect(start.clock).toEqual({ day: 1, msIntoDay: 0 });
    expect(step(start, { kind: 'tick', ms: 500 }, P).state.clock.msIntoDay).toBe(500);
    expect(step(start, { kind: 'command', command: name('s', 'S') }, P).state.companyName).toBe('S');
  });
});

// Random input sequences for the property tests: ticks, fresh commands, and repeats of old ids.
function randomInputs(seed: number, count: number): Input[] {
  let rng: RngState = createRng(seed);
  const pick = (n: number) => {
    const d = nextBelow(rng, n);
    rng = d.rng;
    return d.value;
  };
  const inputs: Input[] = [];
  const used: string[] = [];
  for (let i = 0; i < count; i++) {
    const kind = pick(4);
    if (kind === 0 || kind === 1) inputs.push({ kind: 'tick', ms: pick(4) * 50 + (pick(10) === 0 ? 125_000 : 0) });
    else if (kind === 2 || used.length === 0) {
      const id = `c-${i}`;
      used.push(id);
      inputs.push({ kind: 'command', command: name(id, `Co ${pick(1000)}`) });
    } else {
      inputs.push({ kind: 'command', command: name(used[pick(used.length)], `Repeat ${pick(1000)}`) });
    }
  }
  return inputs;
}

describe('R20: the same seed and the same commands give the same game', () => {
  for (const seed of [1, 99, 4_000_000_000]) {
    it(`replays identically (seed ${seed})`, () => {
      const inputs = randomInputs(seed, 400);
      const a = replay(seed, inputs, P);
      const b = replay(seed, inputs, P);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      expect(a.clock.day).toBeGreaterThan(1);
      // Round-tripping the state through JSON mid-run gives the same end state.
      let state = createInitialState(seed, P);
      for (const [i, input] of inputs.entries()) {
        if (i === 200) state = JSON.parse(JSON.stringify(state)) as GameState;
        state = step(state, input, P).state;
      }
      expect(state).toEqual(a);
    });
  }

  it('different seeds give different generator state', () => {
    expect(replay(1, [], P).rng).not.toEqual(replay(2, [], P).rng);
  });
});

describe('P8: a command applied twice with the same id equals it applied once', () => {
  for (const seed of [3, 4, 5, 6]) {
    it(`holds over random sequences with every command doubled (seed ${seed})`, () => {
      const inputs = randomInputs(seed, 300);
      const doubled = inputs.flatMap((input): Input[] => (input.kind === 'command' ? [input, input] : [input]));
      expect(replay(seed, doubled, P)).toEqual(replay(seed, inputs, P));
    });
  }
});

describe('P1: after every event the ledger sums to zero and the shown cash is the sum of its postings', () => {
  for (const seed of [10, 11, 12]) {
    it(`holds over a random run (seed ${seed})`, () => {
      let state = createInitialState(seed, P);
      for (const input of randomInputs(seed, 300)) {
        state = step(state, input, P).state;
        expect(trialBalance(state.ledger)).toBe(0n);
        expect(balance(state.ledger, 'cash')).toBe(cashFromPostings(state));
        expect(hudModel(state, P).cash).toBe(formatMoney(cashFromPostings(state)));
      }
    });
  }
});
