// The office move (R56; a non-core system, R81): when the company reaches the growth milestone
// (the parameters' officeMilestoneHires, the third hire by default) the game offers a move from the
// garage to an office. The player moves, or puts it off and moves later; with the build's flag off
// nothing is offered and the game stays in the garage, and a saved game in the office plays on in
// the garage. Hires let go still count towards the milestone: it is the third hire, not the third
// person on staff.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createRunEnd } from '../../src/app/rewind.ts';
import { readStoredSave } from '../../src/save/migrate.ts';
import { tick } from '../../src/sim/core.ts';
import { trialBalance } from '../../src/sim/ledger.ts';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { applyCommand, type Command, type SimEvent } from '../../src/sim/core.ts';
import { hire, staffParamsErrors, unlockHiring } from '../../src/sim/staff/hiring.ts';
import { OFFICE_ABSENT, createOffice, hiresMade, inOffice, moveError, officeOf, reachMilestone, setOfficeEnabled } from '../../src/sim/staff/milestone.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const P = PARAMS;
/** The clock of a new game, 09:00 on day 1, when the hires below are made. */
const NOW = { day: 1, minute: 540 };
let ids = 0;
function run(s: GameState, c: Omit<Command, 'id'>, p: Params = P): { state: GameState; events: readonly SimEvent[] } {
  return applyCommand(s, { id: `of${++ids}`, ...c } as Command, p);
}
const rejection = (r: { events: readonly SimEvent[] }) => {
  const e = r.events.find((x) => x.type === 'commandRejected');
  return e === undefined ? null : (e as { reason: string }).reason;
};
function applied(s: GameState, c: Omit<Command, 'id'>, p: Params = P): { state: GameState; events: readonly SimEvent[] } {
  const r = run(s, c, p);
  const reason = rejection(r);
  if (reason !== null) throw new Error(`rejected: ${reason}`);
  return r;
}

/** A game with the office move on (or off) and hiring unlocked at 10:00 on day 1. */
function unlocked(officeMove = true, seed = 7): GameState {
  return unlockHiring(createInitialState(seed, P, { officeMove }), { day: 1, minute: 600 }, 'coreJobs', P).state;
}

/** The game as a build from before the office would have saved it: no `office` at all. */
function withoutOffice(s: GameState): GameState {
  const copy: { -readonly [K in keyof GameState]: GameState[K] } = { ...s };
  delete copy.office;
  return copy;
}

/** Hires `n` payments analysts through the command, one after the other. */
function hireN(s: GameState, n: number, p: Params = P): { state: GameState; events: SimEvent[] } {
  let state = s;
  const events: SimEvent[] = [];
  for (let i = 0; i < n; i++) {
    const candidate = state.staff.candidates.find((c) => c.role === 'paymentsAnalyst');
    if (candidate === undefined) throw new Error('no candidate');
    const r = applied(state, { type: 'hire', payload: { candidateId: candidate.id } }, p);
    state = r.state;
    events.push(...r.events);
  }
  return { state, events };
}

describe('the growth milestone (R56)', () => {
  it('is the third hire by default, a parameter the notes page shows', () => {
    expect(P.staff.officeMilestoneHires).toBe(3);
    expect(staffParamsErrors(P.staff)).toEqual([]);
    expect(staffParamsErrors({ ...P.staff, officeMilestoneHires: 0 })).toEqual(['officeMilestoneHires must be a whole number of hires from 1']);
    expect(staffParamsErrors({ ...P.staff, officeMilestoneHires: 1.5 })).toEqual(['officeMilestoneHires must be a whole number of hires from 1']);
    expect(staffParamsErrors({ ...P.staff, officeMilestoneHires: 1 })).toEqual([]);
  });

  it('a new game starts in the garage, with nothing offered, and the build flag decides whether it can be', () => {
    expect(createInitialState(1, P, { officeMove: true }).office).toEqual({ enabled: true, offered: null, prompt: false, moved: null });
    expect(createInitialState(1, P, { officeMove: false }).office).toEqual({ enabled: false, offered: null, prompt: false, moved: null });
    // Tests of other systems need not say: off unless said, as the other late systems are.
    expect(createInitialState(1, P).office).toEqual(createOffice(false));
  });

  it('two hires offer nothing; the third offers the move, with the prompt, at the time of the hire', () => {
    const two = hireN(unlocked(), 2);
    expect(two.state.office?.offered).toBeNull();
    expect(two.state.office?.prompt).toBe(false);
    expect(two.events.some((e) => e.type === 'officeOffered')).toBe(false);
    const three = hireN(two.state, 1);
    expect(three.state.office).toEqual({ enabled: true, offered: NOW, prompt: true, moved: null });
    expect(three.events.filter((e) => e.type === 'officeOffered')).toEqual([{ type: 'officeOffered', ...NOW, hires: 3 }]);
    // The fourth hire offers nothing more.
    const four = hireN(three.state, 1);
    expect(four.events.some((e) => e.type === 'officeOffered')).toBe(false);
    expect(four.state.office?.offered).toEqual(NOW);
  });

  it('follows the parameter: with a milestone of 2, the second hire offers it and the first does not', () => {
    const p: Params = { ...P, staff: { ...P.staff, officeMilestoneHires: 2 } };
    const s = unlockHiring(createInitialState(7, p, { officeMove: true }), { day: 1, minute: 600 }, 'coreJobs', p).state;
    expect(hireN(s, 1, p).state.office?.offered).toBeNull();
    expect(hireN(s, 2, p).state.office?.offered).toEqual(NOW);
    expect(rejection(run(hireN(s, 1, p).state, { type: 'moveToOffice', payload: {} }, p))).toBe('the office is not on offer yet: it comes with your second hire');
    // Past the tenth, the hire is numbered.
    const late: Params = { ...P, staff: { ...P.staff, officeMilestoneHires: 12 } };
    expect(moveError(createInitialState(7, late, { officeMove: true }), late)).toBe('the office is not on offer yet: it comes with your 12th hire');
    const tenth: Params = { ...P, staff: { ...P.staff, officeMilestoneHires: 10 } };
    expect(moveError(createInitialState(7, tenth, { officeMove: true }), tenth)).toBe('the office is not on offer yet: it comes with your tenth hire');
  });

  it('counts hires let go: two on staff after a third hire and one let go is still the milestone', () => {
    const two = hireN(unlocked(), 2).state;
    // One of the two leaves before the third hire.
    const [first, ...rest] = two.staff.members;
    const left: GameState = { ...two, staff: { ...two.staff, members: rest, former: [first] } };
    expect(hiresMade(left)).toBe(2);
    const third = hireN(left, 1).state;
    expect(third.staff.members).toHaveLength(2);
    expect(hiresMade(third)).toBe(3);
    expect(third.office?.offered).toEqual(NOW);
  });

  it('with the build flag off, no hire offers the move', () => {
    const r = hireN(unlocked(false), 4);
    expect(r.state.office).toEqual({ enabled: false, offered: null, prompt: false, moved: null });
    expect(r.events.some((e) => e.type === 'officeOffered')).toBe(false);
  });

  it('reachMilestone is a no-op below the milestone, once offered, and with the flag off', () => {
    const at = { day: 2, minute: 700 };
    const two = hireN(unlocked(), 2).state;
    expect(reachMilestone(two, at, P)).toEqual({ state: two, events: [] });
    const three = hireN(two, 1).state;
    expect(reachMilestone(three, at, P)).toEqual({ state: three, events: [] });
    const off = hireN(unlocked(false), 3).state;
    expect(reachMilestone(off, at, P)).toEqual({ state: off, events: [] });
  });
});

describe('moving to the office (R56)', () => {
  const offered = () => hireN(unlocked(), 3).state;

  it('moves the company, closes the prompt and records when', () => {
    const r = applied(offered(), { type: 'moveToOffice', payload: {} });
    expect(r.state.office).toEqual({ enabled: true, offered: NOW, prompt: false, moved: NOW });
    expect(r.events).toContainEqual({ type: 'movedToOffice', ...NOW });
    expect(inOffice(r.state)).toBe(true);
  });

  it('is refused before the milestone, a second time, with the flag off, and with options', () => {
    expect(rejection(run(hireN(unlocked(), 2).state, { type: 'moveToOffice', payload: {} }))).toBe('the office is not on offer yet: it comes with your third hire');
    const moved = applied(offered(), { type: 'moveToOffice', payload: {} }).state;
    expect(rejection(run(moved, { type: 'moveToOffice', payload: {} }))).toBe('the company is already in the office');
    expect(rejection(run(hireN(unlocked(false), 3).state, { type: 'moveToOffice', payload: {} }))).toBe('the office move is switched off in this build');
    expect(rejection(run(offered(), { type: 'moveToOffice', payload: { now: true } } as unknown as Omit<Command, 'id'>))).toBe('moving to the office takes no options');
    expect(rejection(run(offered(), { type: 'moveToOffice', payload: null } as unknown as Omit<Command, 'id'>))).toBe('moving to the office takes no options');
  });

  it('can be put off: the prompt closes, the offer stands, and the move can be made later', () => {
    const later = applied(offered(), { type: 'dismissOfficePrompt', payload: {} });
    expect(later.state.office).toEqual({ enabled: true, offered: NOW, prompt: false, moved: null });
    expect(later.events).toContainEqual({ type: 'officePromptDismissed' });
    expect(moveError(later.state, P)).toBeNull();
    expect(inOffice(later.state)).toBe(false);
    expect(rejection(run(later.state, { type: 'dismissOfficePrompt', payload: {} }))).toBe('no office prompt is showing');
    expect(rejection(run(offered(), { type: 'dismissOfficePrompt', payload: { x: 1 } } as unknown as Omit<Command, 'id'>))).toBe('closing the office prompt takes no options');
    expect(inOffice(applied(later.state, { type: 'moveToOffice', payload: {} }).state)).toBe(true);
  });

  it('a repeated command id moves once (R21)', () => {
    const s = offered();
    const once = applyCommand(s, { id: 'move-1', type: 'moveToOffice', payload: {} }, P).state;
    const twice = applyCommand(once, { id: 'move-1', type: 'moveToOffice', payload: {} }, P);
    expect(twice.events).toEqual([{ type: 'commandIgnored', id: 'move-1', reason: 'already applied' }]);
    expect(twice.state).toBe(once);
  });
});

describe('the office in a saved game and under the build flag (R81, P9)', () => {
  it('a game saved before the office existed reads as the garage, the move off, nothing offered', () => {
    const old = withoutOffice(hireN(unlocked(), 3).state);
    expect(officeOf(old)).toEqual(OFFICE_ABSENT);
    expect(OFFICE_ABSENT).toEqual({ enabled: false, offered: null, prompt: false, moved: null });
    expect(inOffice(old)).toBe(false);
  });

  it('switching the flag on offers the move to a game already past the milestone, at the time now', () => {
    const rest = withoutOffice(hireN(unlocked(), 3).state);
    const old: GameState = { ...rest, clock: { ...rest.clock, day: 4 } };
    const on = setOfficeEnabled(old, true, P);
    expect(on.state.office?.enabled).toBe(true);
    expect(on.state.office?.offered?.day).toBe(4);
    expect(on.state.office?.prompt).toBe(true);
    expect(on.events.map((e) => e.type)).toEqual(['officeOffered']);
  });

  it('switching the flag on below the milestone offers nothing yet', () => {
    const s = hireN(unlocked(false), 2).state;
    const on = setOfficeEnabled(s, true, P);
    expect(on.state.office).toEqual({ enabled: true, offered: null, prompt: false, moved: null });
    expect(on.events).toEqual([]);
  });

  it('switching it off puts a game in the office back in the garage and closes the prompt; on again, it is back in the office', () => {
    const moved = applied(hireN(unlocked(), 3).state, { type: 'moveToOffice', payload: {} }).state;
    const off = setOfficeEnabled(moved, false, P);
    expect(inOffice(off.state)).toBe(false);
    expect(off.state.office).toEqual({ enabled: false, offered: NOW, prompt: false, moved: NOW });
    expect(off.events).toEqual([]);
    expect(inOffice(setOfficeEnabled(off.state, true, P).state)).toBe(true);
    // A prompt showing when the flag goes off closes.
    const prompted = hireN(unlocked(), 3).state;
    expect(setOfficeEnabled(prompted, false, P).state.office?.prompt).toBe(false);
  });

  it('switching to the setting it has already changes nothing', () => {
    const s = hireN(unlocked(), 3).state;
    expect(setOfficeEnabled(s, true, P)).toEqual({ state: s, events: [] });
    const off = createInitialState(1, P);
    expect(setOfficeEnabled(off, false, P)).toEqual({ state: off, events: [] });
  });

  it('hiring straight through `hire` (not the command) does not offer it: the command does', () => {
    const s = hireN(unlocked(), 2).state;
    const candidate = s.staff.candidates.find((c) => c.role === 'paymentsAnalyst');
    const direct = hire(s, candidate?.id ?? '', { day: 1, minute: 600 }, P).state;
    expect(direct.office?.offered).toBeNull();
    expect(reachMilestone(direct, { day: 1, minute: 650 }, P).state.office?.offered).toEqual({ day: 1, minute: 650 });
  });
});

describe('the office in released saves (P9)', () => {
  const FIXTURES = join(import.meta.dirname, '../save/fixtures');
  const read = (file: string) => {
    const r = readStoredSave(readFileSync(join(FIXTURES, file), 'utf8'));
    if (!r.ok) throw new Error(`${file}: ${r.reason}`);
    return r;
  };

  it('a format 6 save made in the office loads in the office, with its three hires', () => {
    const r = read('v6-in-the-office.save');
    expect(r.migratedFrom).toBeNull();
    expect(inOffice(r.state)).toBe(true);
    expect(hiresMade(r.state)).toBe(3);
    expect(r.state.office?.offered).not.toBeNull();
  });

  it('a format 5 save loads migrated with no office: in the garage, the move off until the build switches it on', () => {
    const r = read('v5-hired-with-rules.save');
    expect(r.migratedFrom).toBe(5);
    expect(r.state.office).toBeUndefined();
    expect(inOffice(r.state)).toBe(false);
    expect(setOfficeEnabled(r.state, true, P).state.office).toEqual({ enabled: true, offered: null, prompt: false, moved: null });
  });
});

describe('the shell plays a saved game on with this build’s office flag (R81)', () => {
  /** createRunEnd as main.ts makes it, over a bare store, with the office flag given. */
  function shell(flag: boolean) {
    let current = createInitialState(1, P);
    const store = { get state() { return current; }, replace(s: GameState) { current = s; }, subscribe: () => () => undefined } as unknown as Parameters<typeof createRunEnd>[0];
    const controls = createRunEnd(store, P, { newSeed: () => 9, command: (type, payload) => ({ id: `sh${++ids}`, type, payload }) as Command, onboarding: true, reconciliationBreaks: true, preArbitration: true, officeMove: flag });
    return { controls, get state() { return current; } };
  }

  it('a game saved in the office, continued by a build with the flag off, is in the garage and plays on; on again, it is back in the office', () => {
    const r = readStoredSave(readFileSync(join(import.meta.dirname, '../save/fixtures/v6-in-the-office.save'), 'utf8'));
    if (!r.ok) throw new Error(r.reason);
    const off = shell(false);
    off.controls.restart(r.state);
    expect(inOffice(off.state)).toBe(false);
    expect(off.state.office?.prompt).toBe(false);
    // Nothing else changed: staff, ledger and day are as saved.
    expect(off.state.staff).toBe(r.state.staff);
    expect(off.state.ledger).toBe(r.state.ledger);
    // It plays on: a business day later the books still balance and the move cannot be made.
    const later = tick(off.state, P.clock.realMsPerBusinessDay, P).state;
    expect(later.clock.day).toBe(r.state.clock.day + 1);
    expect(trialBalance(later.ledger)).toBe(0n);
    expect(rejection(run(later, { type: 'moveToOffice', payload: {} }))).toBe('the office move is switched off in this build');
    const on = shell(true);
    on.controls.restart(off.state);
    expect(inOffice(on.state)).toBe(true);
  });

  it('a new game from the shell takes the flag', () => {
    const on = shell(true);
    on.controls.onNewGame();
    expect(on.state.office).toEqual({ enabled: true, offered: null, prompt: false, moved: null });
    const off = shell(false);
    off.controls.onNewGame();
    expect(off.state.office).toEqual({ enabled: false, offered: null, prompt: false, moved: null });
  });
});
