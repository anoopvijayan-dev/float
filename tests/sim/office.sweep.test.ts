// A seeded sweep of the office move (R56, R81, R21, P9) over real play, checked against an
// independent model rather than the module's own helpers:
// - random games play their core jobs, hire whenever hiring is open, let staff go from incidents,
//   flip the build's office flag (as a build with it on or off continuing the save would), press
//   Move now and Not yet with fresh and repeated command ids, and save and reload;
// - the model says when the move must be on offer (every hire made, the let-go included, has
//   reached the milestone while the flag was on), whether a move must be accepted, and that an offer
//   or a move, once made, never changes;
// - an office command changes nothing but the office and the applied ids, a repeated id changes
//   nothing at all, the books balance after every step, and a save round-trips the office exactly.
// A second part feeds hand-edited office records to the save schema: well-formed ones load, bad
// shapes are refused.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { validateState } from '../../src/save/validate.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { trialBalance } from '../../src/sim/ledger.ts';
import { setOfficeEnabled } from '../../src/sim/staff/milestone.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const SEED = 20261211;
const GAMES = 120;

function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
const int = (r: () => number, min: number, max: number) => min + Math.floor(r() * (max - min + 1));
const later = (a: { day: number; minute: number }, b: { day: number; minute: number }) => a.day > b.day || (a.day === b.day && a.minute >= b.minute);
/** The state with the office and the applied ids left out: what an office command must not touch. */
const rest = (s: GameState) => JSON.stringify({ ...s, office: undefined, appliedCommandIds: undefined });

describe(`the office move over random play (seed ${SEED}, ${GAMES} games)`, () => {
  it('offers the move exactly when the model says, moves once, and touches nothing else', () => {
    const r = rand(SEED);
    const failures: string[] = [];
    const reach = { offered: 0, moved: 0, dismissed: 0, refused: 0, repeats: 0, letGo: 0, flips: 0, saves: 0, offeredAfterLetGo: 0 };
    for (let g = 0; g < GAMES && failures.length < 5; g++) {
      const seed = int(r, 0, 2 ** 32 - 1);
      const milestone = int(r, 1, 4);
      const p: Params = { ...PARAMS, staff: { ...PARAMS.staff, officeMilestoneHires: milestone } };
      const fail = (what: string) => failures.push(`game ${g} seed ${seed} milestone ${milestone} day ${s.clock.day}: ${what}`);
      let enabled = r() < 0.8;
      let s: GameState = createInitialState(seed, p, { officeMove: enabled, reconciliationBreaks: r() < 0.5, preArbitration: r() < 0.5 });
      let n = 0;
      let lastId: string | null = null;
      // The model: what was on offer and when the company moved, as first seen.
      let offeredSeen: { day: number; minute: number } | null = null;
      let movedSeen: { day: number; minute: number } | null = null;
      let letGoBeforeOffer = false;
      const act = (c: Omit<Command, 'id'>, repeat = false) => {
        const id = repeat && lastId !== null ? lastId : `w${n++}`;
        const before = s;
        const out = applyCommand(s, { id, ...c } as Command, p);
        s = out.state;
        // Only an applied command's id is kept: a refused one may be sent again (core.ts).
        if (!repeat) lastId = out.events.some((e) => e.type === 'commandApplied') ? id : null;
        return { before, events: out.events, id };
      };
      const hires = () => s.staff.members.length + s.staff.former.length;
      const check = () => {
        if (trialBalance(s.ledger) !== 0n) fail('ledger does not balance');
        const o = s.office;
        if (o === undefined) return fail('a new game lost its office record');
        if (o.enabled !== enabled) fail(`enabled ${o.enabled}, the build says ${enabled}`);
        // Every hire made counts, the let-go included; on with the milestone reached, it is on offer.
        if (enabled && hires() >= milestone && o.offered === null) fail(`${hires()} hires made and nothing offered`);
        if (o.offered !== null && hires() < milestone) fail(`offered with ${hires()} hires`);
        if (o.moved !== null && (o.offered === null || !later(o.moved, o.offered))) fail('moved without, or before, an offer');
        if (o.prompt && (!o.enabled || o.offered === null || o.moved !== null)) fail(`prompt showing in ${JSON.stringify(o)}`);
        // Once made, an offer and a move never change.
        if (offeredSeen !== null && JSON.stringify(o.offered) !== JSON.stringify(offeredSeen)) fail('the offer changed');
        if (movedSeen !== null && JSON.stringify(o.moved) !== JSON.stringify(movedSeen)) fail('the move changed');
        if (offeredSeen === null && o.offered !== null) {
          offeredSeen = o.offered;
          reach.offered++;
          if (letGoBeforeOffer) reach.offeredAfterLetGo++;
        }
        if (movedSeen === null && o.moved !== null) movedSeen = o.moved;
      };
      const office = (type: 'moveToOffice' | 'dismissOfficePrompt') => {
        const repeat = lastId !== null && r() < 0.25;
        const o = s.office;
        if (o === undefined) return;
        const accept = repeat ? false : type === 'moveToOffice' ? o.enabled && o.offered !== null && o.moved === null : o.prompt;
        const now = { day: s.clock.day, minute: minuteOfDay(s.clock, p.clock) };
        const { before, events } = act({ type, payload: {} }, repeat);
        const rejected = events.some((e) => e.type === 'commandRejected');
        const ignored = events.some((e) => e.type === 'commandIgnored');
        if (repeat) {
          reach.repeats++;
          if (!ignored || s !== before) fail(`a repeated ${type} id was not ignored`);
          return;
        }
        if (rejected === accept) fail(`${type} ${accept ? 'refused' : 'accepted'} in ${JSON.stringify(o)}`);
        if (rest(s) !== rest(before)) fail(`${type} changed more than the office`);
        if (rejected) {
          reach.refused++;
          if (JSON.stringify(s.office) !== JSON.stringify(before.office)) fail(`a refused ${type} changed the office`);
        } else if (type === 'moveToOffice') {
          reach.moved++;
          if (JSON.stringify(s.office?.moved) !== JSON.stringify(now) || s.office?.prompt !== false) fail('the move is not recorded at the time it was made');
        } else {
          reach.dismissed++;
          if (s.office?.prompt !== false || JSON.stringify(s.office?.offered) !== JSON.stringify(o.offered)) fail('Not yet did more than close the prompt');
        }
      };

      const days = int(r, 4, 12);
      while (s.clock.day <= days && s.bank.runEnd === null && failures.length < 5) {
        for (const q of s.payments.items.filter((x) => x.status === 'pending')) act({ type: r() < 0.85 ? 'approvePayment' : 'declinePayment', payload: { paymentId: q.id } });
        for (const c of s.disputes.items.filter((x) => x.status === 'open')) act({ type: 'acceptChargeback', payload: { chargebackId: c.id } });
        if (s.settlement.lastRunDay !== s.clock.day && minuteOfDay(s.clock, p.clock) >= 16 * 60) act({ type: 'runSettlement', payload: {} });
        check();
        // Hire whenever hiring is open, now and then.
        if (s.staff.unlocked !== null && s.staff.candidates.length > 0 && r() < 0.12) {
          const c = s.staff.candidates[int(r, 0, s.staff.candidates.length - 1)];
          act({ type: 'hire', payload: { candidateId: c.id } });
          check();
        }
        // Let someone go from an open incident.
        const incident = s.incidents.items.find((i) => i.status === 'open');
        if (incident !== undefined && r() < 0.3) {
          const { events } = act({ type: 'respondToIncident', payload: { incidentId: incident.id, response: 'letGo' } });
          if (events.some((e) => e.type === 'staffLetGo')) {
            reach.letGo++;
            if (s.office?.offered === null) letGoBeforeOffer = true;
          }
          check();
        }
        // Press Move now or Not yet, whether or not they are offered.
        if (r() < 0.04) office(r() < 0.5 ? 'moveToOffice' : 'dismissOfficePrompt');
        // A build with the other setting continues the game (rewind.ts restart).
        if (r() < 0.01) {
          enabled = !enabled;
          s = setOfficeEnabled(s, enabled, p).state;
          reach.flips++;
          check();
        }
        // Saved and loaded: the office comes back exactly.
        if (r() < 0.01) {
          const read = readSave(serialiseSave(s, { build: 'sweep', generation: 1 }, p));
          if (!read.ok) fail(`save not read back: ${read.reason}`);
          else {
            if (JSON.stringify(read.state.office) !== JSON.stringify(s.office)) fail('the office changed in a save');
            s = read.state;
          }
          reach.saves++;
        }
        s = tick(s, int(r, 1_000, 20_000), p).state;
        check();
      }
    }
    expect(failures).toEqual([]);
    // The sweep reached what it claims to check.
    expect(reach.offered).toBeGreaterThan(20);
    expect(reach.moved).toBeGreaterThan(5);
    expect(reach.dismissed).toBeGreaterThan(5);
    expect(reach.refused).toBeGreaterThan(10);
    expect(reach.repeats).toBeGreaterThan(5);
    expect(reach.flips).toBeGreaterThan(5);
    expect(reach.saves).toBeGreaterThan(5);
    expect(reach.letGo).toBeGreaterThan(0);
  });
});

describe(`hand-edited office records in a save (seed ${SEED}, 600 cases)`, () => {
  const base = JSON.parse(JSON.stringify(createInitialState(5, PARAMS, { officeMove: true }))) as Record<string, unknown>;
  const goodMoment = (r: () => number) => ({ day: int(r, 1, 400), minute: int(r, 0, 1440) });
  const bad: readonly ((r: () => number) => unknown)[] = [
    () => null,
    () => [],
    () => 'office',
    (r) => ({ enabled: true, offered: null, prompt: false, moved: null, [['extra', '__proto__x', 'constructor'][int(r, 0, 2)]]: 1 }),
    () => ({ enabled: 'yes', offered: null, prompt: false, moved: null }),
    () => ({ enabled: true, offered: null, prompt: 1, moved: null }),
    () => ({ enabled: true, offered: null, prompt: false }),
    (r) => ({ enabled: true, offered: { day: 0, minute: int(r, 0, 1440) }, prompt: false, moved: null }),
    (r) => ({ enabled: true, offered: { day: int(r, 1, 9), minute: 1441 + int(r, 0, 99) }, prompt: false, moved: null }),
    (r) => ({ enabled: true, offered: { day: int(r, 1, 9), minute: -1 }, prompt: false, moved: null }),
    (r) => ({ enabled: true, offered: { day: 1.5, minute: int(r, 0, 1440) }, prompt: false, moved: null }),
    (r) => ({ enabled: true, offered: { day: int(r, 1, 9) }, prompt: false, moved: null }),
    (r) => ({ enabled: true, offered: goodMoment(r), prompt: false, moved: { day: '2', minute: 600 } }),
    (r) => ({ enabled: true, offered: { ...goodMoment(r), extra: true }, prompt: false, moved: null }),
  ];

  it('loads every well-formed record and refuses every bad shape', () => {
    const r = rand(SEED + 1);
    const problems: string[] = [];
    let good = 0;
    let refused = 0;
    for (let i = 0; i < 600; i++) {
      let office: unknown;
      let ok: boolean;
      if (r() < 0.5) {
        office = { enabled: r() < 0.5, offered: r() < 0.5 ? null : goodMoment(r), prompt: r() < 0.5, moved: r() < 0.5 ? null : goodMoment(r) };
        ok = true;
        good++;
      } else {
        office = bad[int(r, 0, bad.length - 1)](r);
        ok = false;
        refused++;
      }
      const v = validateState({ ...base, office });
      if (v.ok !== ok) problems.push(`case ${i}: ${JSON.stringify(office)} ${v.ok ? 'loaded' : `refused (${v.problem})`}`);
    }
    // Absent, as a format 5 game has it, loads.
    const without = { ...base };
    delete without.office;
    expect(validateState(without).ok).toBe(true);
    expect(problems).toEqual([]);
    expect(good).toBeGreaterThan(200);
    expect(refused).toBeGreaterThan(200);
  });
});
