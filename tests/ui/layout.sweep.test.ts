// Seeded sweeps of the layout unit (R84) and the warning mark (R87), each against a simple
// independent check rather than the code's own logic.
//  - layoutFor over random and boundary viewports, fractional sizes included, against the rule as R84
//    words it.
//  - statusWarnings over bot-played games ticked to random points, against what the full status
//    itself says: the next deadline's day, collateral "more taken from cash", and the thresholds line
//    "now early warning" or "now excessive". So the mark warns exactly when the hidden text would.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { tick } from '../../src/sim/core.ts';
import { hudModel } from '../../src/ui/hud.ts';
import { layoutFor, statusWarnings, warningLabel, type WarnedFigure } from '../../src/ui/layout.ts';
import type { Chargeback } from '../../src/sim/disputes.ts';
import { post } from '../../src/sim/ledger.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { play } from '../bot/player.ts';
import { withRecords } from '../sim/bank.fixtures.ts';

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LAYOUT_SEED = 84;
const WARN_SEED = 87;

describe('layoutFor (seeded sweep)', () => {
  it(`over 3000 viewports (seed ${LAYOUT_SEED}) is compact exactly when under 800 wide or under 500 tall`, () => {
    const r = rng(LAYOUT_SEED);
    const sizes: [number, number][] = [];
    for (const w of [0, 1, 359, 360, 799, 799.99, 800, 800.01, 1920, 10_000]) for (const h of [0, 1, 280, 499, 499.99, 500, 500.01, 1200, 10_000]) sizes.push([w, h]);
    while (sizes.length < 3000) sizes.push([Math.round(r() * 2400 * 4) / 4, Math.round(r() * 1600 * 4) / 4]);
    for (const [w, h] of sizes) {
      const narrow = !(w >= 800);
      const short = !(h >= 500);
      expect(layoutFor(w, h), `${w}×${h}`).toBe(narrow || short ? 'compact' : 'full');
    }
  });
});

/** The figures in warning, read from the text the full status shows. */
function fromText(state: GameState): WarnedFigure[] {
  const m = hudModel(state, PARAMS);
  const out: WarnedFigure[] = [];
  const day = /: Day (\d+) · /.exec(m.deadline);
  if (day !== null && Number(day[1]) <= state.clock.day) out.push('Next deadline');
  if (m.collateral.includes('more taken from cash')) out.push('Collateral');
  if (/: now (early warning|excessive)$/.test(m.thresholds)) out.push('Chargeback ratio');
  return out;
}

describe('statusWarnings (seeded sweep)', () => {
  const GAMES = 40;
  const POINTS = 12;

  it(`over ${GAMES} bot games × ${POINTS} points (seed ${WARN_SEED}) warns exactly of the figures the full status shows in warning`, () => {
    const r = rng(WARN_SEED);
    const seen = new Map<string, number>();
    let checked = 0;
    for (let g = 0; g < GAMES; g++) {
      const seed = Math.floor(r() * 2 ** 32);
      const days = 1 + Math.floor(r() * 12);
      let state = play(seed, g % 2 === 0 ? 'diligent' : 'prompted', PARAMS, days).state;
      for (let p = 0; p < POINTS; p++) {
        const warned = statusWarnings(state, PARAMS);
        expect(warned, `seed ${seed} day ${state.clock.day}`).toEqual(fromText(state));
        const label = warningLabel(warned);
        expect(label === '' ? 0 : label.endsWith(' figures') ? Number(label.split(' ')[0]) : 1).toBe(warned.length);
        seen.set(label, (seen.get(label) ?? 0) + 1);
        checked += 1;
        // Left alone for a while, so deadlines pass, cutoffs settle and the ratio moves.
        state = tick(state, Math.floor(r() * PARAMS.clock.realMsPerBusinessDay), PARAMS).state;
      }
    }
    expect(checked).toBe(GAMES * POINTS);
    // The sweep reached a game with no warning and games with each kind, or it proves little.
    expect(seen.get('') ?? 0).toBeGreaterThan(0);
    console.log('warning labels seen', Object.fromEntries(seen));
  });

  // Bots rarely leave collateral short or reach early warning, so records are also put in place
  // directly around each limit: chargebacks against settled payments near the threshold, collateral
  // held near the requirement, and open chargebacks with deadlines either side of today.
  const MADE = 1500;
  it(`over ${MADE} made-up records (seed ${WARN_SEED + 1}) near every limit warns exactly of the figures the full status shows in warning`, () => {
    const r = rng(WARN_SEED + 1);
    const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
    const base = createInitialState(7, PARAMS);
    const seen = new Map<string, number>();
    for (let i = 0; i < MADE; i++) {
      const day = int(2, 30);
      const chargebacks = int(0, 12);
      const ratioBps = int(30, 120);
      const payments = chargebacks === 0 ? int(0, 2000) : Math.max(1, Math.round((chargebacks * 10_000) / ratioBps) + int(-3, 3));
      let state = withRecords(base, { day, chargebackDays: Array.from({ length: chargebacks }, () => int(Math.max(1, day - 3), day - 1)), batches: [{ day: day - 1, payments }] });
      const required = hudModelRequired(state);
      const held = Math.max(0, required + int(-2, 2) * (r() < 0.5 ? 1 : int(1, 5000)));
      if (held > 0) state = { ...state, ledger: post(state.ledger, { day, minute: 540, memo: 'Test: collateral', lines: [{ account: 'collateral', amount: held }, { account: 'cash', amount: -held }] }).ledger };
      const open = int(0, 2);
      const items = [...state.disputes.items];
      for (let k = 0; k < open; k++) items.push({ id: `cb-o${k}`, arrivedDay: day - 1, deadlineDay: day + int(-1, 2), merchantId: state.merchants[0].id, status: 'open', response: null, outcome: null, recovery: null } as unknown as Chargeback);
      state = { ...state, disputes: { ...state.disputes, items } };
      const warned = statusWarnings(state, PARAMS);
      expect(warned, `case ${i}`).toEqual(fromText(state));
      for (const w of warned) seen.set(w, (seen.get(w) ?? 0) + 1);
      seen.set(`count ${warned.length}`, (seen.get(`count ${warned.length}`) ?? 0) + 1);
    }
    console.log('figures warned', Object.fromEntries(seen));
    for (const key of ['Next deadline', 'Collateral', 'Chargeback ratio', 'count 0', 'count 1', 'count 2', 'count 3']) expect(seen.get(key) ?? 0, key).toBeGreaterThan(0);
  });
});

/** Collateral required, read from the text the full status shows ("£1,234.56 required · ..."). */
function hudModelRequired(state: GameState): number {
  const m = /^(−?)£([\d,]+)\.(\d\d) required/.exec(hudModel(state, PARAMS).collateral);
  if (m === null) throw new Error('no requirement shown');
  return (m[1] === '' ? 1 : -1) * (Number(m[2].replaceAll(',', '')) * 100 + Number(m[3]));
}
