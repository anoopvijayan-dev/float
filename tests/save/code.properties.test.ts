// P10 (R66, R67): for any game state, exporting a save code and importing it gives the same state;
// for any string that is not a valid save code, importing leaves the current game unchanged. The
// states come from seeded play at many points; the strings are random text and seeded damage to
// real codes (cut short, a character changed, one added). The game in play is changed only through
// the save code panel's onLoad, which a refused code never reaches.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode, importCode } from '../../src/save/code.ts';
import { tick } from '../../src/sim/core.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { createSaveCodePanel } from '../../src/ui/save-code.ts';
import { play, type Style } from '../bot/player.ts';
import { FakeElement, fakeDocument, settle } from './code.fake-dom.ts';

/** A number from 0 to 2^32 - 1 fixed by the seed and the step. */
function noise(seed: number, i: number): number {
  let x = (Math.imul(seed, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca6b)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}

/** Game states from seeded play: new games, played games stopped on many days, and partway through a day. */
function states(): GameState[] {
  const out: GameState[] = [createInitialState(0, PARAMS), createInitialState(0xffffffff, PARAMS, { tutorial: true })];
  for (let i = 0; i < 12; i++) {
    const seed = noise(10, i);
    const style: Style = i % 2 === 0 ? 'diligent' : 'prompted';
    const { state } = play(seed, style, PARAMS, 2 + (noise(11, i) % 16));
    out.push(state);
    if (state.bank.runEnd === null) out.push(tick(state, noise(12, i) % PARAMS.clock.realMsPerBusinessDay, PARAMS).state);
  }
  return out;
}

const PRINTABLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.+/={}[]":,<>& \n£€🚀';

describe('P10: export then import gives the same state', () => {
  it('for every seeded state, by either method', async () => {
    const all = states();
    expect(all.length).toBeGreaterThan(20);
    expect(all.some((s) => s.staff.members.length > 0)).toBe(true);
    for (const state of all) {
      for (const method of ['z', 'p'] as const) {
        const result = await importCode(await exportCode(state, method));
        expect(result.ok).toBe(true);
        if (result.ok) expect(result.state).toStrictEqual(state);
      }
    }
  });
});

describe('P10: a string that is not a valid save code is refused', () => {
  it('random text', async () => {
    for (let i = 0; i < 300; i++) {
      const length = noise(20, i) % 400;
      let text = i % 3 === 0 ? 'FOUNDER-SAVE-1.' : '';
      for (let j = 0; j < length; j++) text += [...PRINTABLE][noise(21 + i, j) % [...PRINTABLE].length];
      expect((await importCode(text)).ok, text).toBe(false);
    }
  });

  it('real codes cut short, with a character changed, or with one added', async () => {
    const base = await Promise.all([createInitialState(3, PARAMS), play(9, 'diligent', PARAMS, 9).state].map((s) => exportCode(s)));
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.';
    for (const code of base) {
      for (let i = 0; i < 120; i++) {
        const at = noise(30, i) % code.length;
        const truncated = code.slice(0, at);
        let swap = alphabet[noise(31, i) % alphabet.length];
        if (swap === code[at]) swap = swap === 'A' ? 'B' : 'A';
        const changed = code.slice(0, at) + swap + code.slice(at + 1);
        const added = code.slice(0, at) + alphabet[noise(32, i) % alphabet.length] + code.slice(at);
        for (const bad of [truncated, changed, added]) expect((await importCode(bad)).ok, `${at}`).toBe(false);
      }
    }
  });
});

describe('P10: through the save code panel, a refused code leaves the game in play as it was', () => {
  function panel(current: { state: GameState }) {
    const doc = fakeDocument();
    let loads = 0;
    let pending: Promise<unknown> = Promise.resolve();
    const element = createSaveCodePanel(doc, {
      exportCode: () => exportCode(current.state),
      importCode: (text) => {
        const read = importCode(text);
        pending = read;
        return read;
      },
      onLoad: (state) => {
        loads++;
        current.state = state;
      },
      device: {},
      inPlay: true,
      idPrefix: 'p10',
    }) as unknown as FakeElement;
    const [, input] = element.find('textarea');
    const load = element.find('button').find((b) => b.textContent === 'Load save code') as FakeElement;
    const problem = element.find('p').find((p) => p.attributes.get('role') === 'alert') as FakeElement;
    // Presses Load and waits for the code to be read and the panel to act on it.
    const press = async () => {
      load.click();
      await pending;
      await settle();
    };
    return { input, load, press, problem, loads: () => loads };
  }

  it('for random and damaged strings; and a good code loads, once', async () => {
    const before = play(5, 'diligent', PARAMS, 6).state;
    const other = play(6, 'prompted', PARAMS, 4).state;
    const goodCode = await exportCode(other);
    const current = { state: before };
    const p = panel(current);
    const bad = ['', 'nonsense', goodCode.slice(0, -3), goodCode.replace('FOUNDER', 'FOUNDRE'), `${goodCode}x`];
    for (const text of bad) {
      p.input.value = text;
      await p.press();
      expect(current.state).toBe(before);
      expect(p.loads()).toBe(0);
      expect(p.problem.textContent).toMatch(/\. Your current game has not been changed\.$/);
    }
    p.input.value = goodCode;
    // A double tap loads once.
    p.load.click();
    await p.press();
    expect(p.loads()).toBe(1);
    expect(current.state).toStrictEqual(other);
    expect(p.problem.textContent).toBe('');
  });
});
