// The save format (T23): a header line and the state as JSON, with a checksum over the body. Every
// way a stored save can fail to read gives its reason and never throws.
import { describe, expect, it } from 'vitest';
import { PARAMS, PARAMS_VERSION } from '../../src/params/params.ts';
import { BUILD_ID, MAX_SAVE_LENGTH, SAVE_FORMAT, SAVE_VERSION, checksum, readHeader, readSave, serialiseSave } from '../../src/save/serialise.ts';
import { tick } from '../../src/sim/core.ts';
import { STATE_VERSION, createInitialState, type GameState } from '../../src/sim/state.ts';
import { play } from '../bot/player.ts';

const fresh = (seed = 7): GameState => createInitialState(seed, PARAMS);
const stamp = { build: 'test-build', generation: 3 };

/** A save whose header is `header` and whose body is `body`, with a correct checksum unless given. */
function craft(body: string, header: Record<string, unknown> = {}): string {
  const h = { format: SAVE_FORMAT, version: SAVE_VERSION, build: 'b', generation: 1, day: 1, checksum: checksum(body), ...header };
  return `${JSON.stringify(h)}\n${body}`;
}

describe('checksum', () => {
  it('is FNV-1a 32-bit as 8 hex digits', () => {
    expect(checksum('')).toBe('811c9dc5');
    expect(checksum('a')).toBe('e40c292c');
    expect(checksum('foobar')).toBe('bf9cf968');
  });
});

describe('serialiseSave and readSave', () => {
  it('writes a header line then the state, and reads back the same state', () => {
    const state = fresh();
    const raw = serialiseSave(state, stamp);
    const [line, body] = [raw.slice(0, raw.indexOf('\n')), raw.slice(raw.indexOf('\n') + 1)];
    expect(JSON.parse(line)).toEqual({ format: 'float.founder.save', version: SAVE_VERSION, build: 'test-build', generation: 3, day: 1, checksum: checksum(body) });
    expect(body).toBe(JSON.stringify(state));
    const read = readSave(raw);
    expect(read).toEqual({ ok: true, header: JSON.parse(line), state });
    if (read.ok) expect(read.state).toStrictEqual(state);
  });

  it('round-trips a game played for days, with staff, disputes and the report, exactly', () => {
    for (const seed of [1, 2, 3]) {
      const { state } = play(seed, 'diligent', PARAMS, 12);
      expect(state.staff.members.length + state.staff.former.length).toBeGreaterThan(0);
      const read = readSave(serialiseSave(state, stamp));
      expect(read.ok).toBe(true);
      if (read.ok) {
        expect(read.state).toStrictEqual(state);
        expect(read.header.day).toBe(state.clock.day);
      }
    }
  });

  it('names the build by the parameter and state versions', () => {
    expect(BUILD_ID).toBe(`params-${PARAMS_VERSION}.state-${STATE_VERSION}`);
  });

  it('records the day the game was saved on', () => {
    const later = tick(fresh(), PARAMS.clock.realMsPerBusinessDay * 2 + 5, PARAMS).state;
    expect(later.clock.day).toBe(3);
    expect(readHeader(serialiseSave(later, stamp))?.day).toBe(3);
  });
});

describe('readSave refuses what it cannot read, with the reason', () => {
  const state = fresh();
  const good = serialiseSave(state, stamp);
  const body = JSON.stringify(state);

  it('nothing stored', () => expect(readSave(null)).toEqual({ ok: false, reason: 'missing', header: null }));

  it('longer than the limit, at the limit read as usual', () => {
    expect(readSave('x'.repeat(MAX_SAVE_LENGTH + 1))).toEqual({ ok: false, reason: 'too long', header: null });
    expect(readSave('x'.repeat(MAX_SAVE_LENGTH))).toEqual({ ok: false, reason: 'not a save', header: null });
    const padded = craft(body.slice(0, -1) + ' '.repeat(MAX_SAVE_LENGTH) + '}');
    expect(readSave(padded).ok).toBe(false);
    expect(readSave(padded)).toMatchObject({ reason: 'too long' });
  });

  it('a header that is not a save header', () => {
    expect(readSave(body)).toMatchObject({ ok: false, reason: 'not a save' });
    expect(readSave(`not json\n${body}`)).toMatchObject({ reason: 'not a save' });
    expect(readSave(craft(body, { format: 'other' }))).toMatchObject({ reason: 'not a save' });
    expect(readSave(craft(body, { extra: 1 }))).toMatchObject({ reason: 'not a save' });
    expect(readSave(craft(body, { generation: 0 }))).toMatchObject({ reason: 'not a save' });
    expect(readSave(craft(body, { generation: 1.5 }))).toMatchObject({ reason: 'not a save' });
    expect(readSave(craft(body, { day: 0 }))).toMatchObject({ reason: 'not a save' });
    expect(readSave(craft(body, { version: 0 }))).toMatchObject({ reason: 'not a save' });
    expect(readSave(craft(body, { build: 7 }))).toMatchObject({ reason: 'not a save' });
    expect(readSave(craft(body, { build: 'x'.repeat(65) }))).toMatchObject({ reason: 'not a save' });
    expect(readSave(craft(body, { build: 'x'.repeat(64) })).ok).toBe(true);
    expect(readSave(craft(body, { checksum: 'ABCDEF12' }))).toMatchObject({ reason: 'not a save' });
    expect(readSave(`[]\n${body}`)).toMatchObject({ reason: 'not a save' });
  });

  it('a version this build does not read', () => {
    expect(readSave(craft(body, { version: SAVE_VERSION + 1 }))).toMatchObject({ ok: false, reason: 'unsupported version', header: { version: SAVE_VERSION + 1 } });
  });

  it('a body changed after it was written', () => {
    const torn = good.slice(0, -10);
    expect(readSave(torn)).toMatchObject({ ok: false, reason: 'checksum mismatch', header: { generation: 3 } });
    const flipped = good.replace('"companyName":""', '"companyName":"x"');
    expect(flipped).not.toBe(good);
    expect(readSave(flipped)).toMatchObject({ reason: 'checksum mismatch' });
  });

  it('a body that is not JSON, or carries prototype keys', () => {
    expect(readSave(craft('{"a":'))).toMatchObject({ reason: 'damaged body' });
    for (const key of ['__proto__', 'constructor', 'prototype']) {
      const sneaky = body.replace('"companyName":""', `"companyName":"","x":{"${key}":{"polluted":1}}`);
      expect(readSave(craft(sneaky))).toMatchObject({ reason: 'damaged body' });
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('a body that is not a game state', () => {
    const without = { ...state } as Record<string, unknown>;
    delete without.story;
    expect(readSave(craft(JSON.stringify(without)))).toMatchObject({ reason: 'wrong shape' });
    expect(readSave(craft(JSON.stringify({ ...state, extra: 1 })))).toMatchObject({ reason: 'wrong shape' });
    expect(readSave(craft(JSON.stringify({ ...state, stateVersion: STATE_VERSION + 1 })))).toMatchObject({ reason: 'wrong shape' });
    expect(readSave(craft(JSON.stringify({ ...state, seed: -1 })))).toMatchObject({ reason: 'wrong shape' });
    expect(readSave(craft(JSON.stringify({ ...state, seed: 0 }))).ok).toBe(true);
    expect(readSave(craft(JSON.stringify({ ...state, companyName: 5 })))).toMatchObject({ reason: 'wrong shape' });
    expect(readSave(craft(JSON.stringify({ ...state, clock: { day: 0, msIntoDay: 0 } }), { day: 1 }))).toMatchObject({ reason: 'wrong shape' });
    expect(readSave(craft(JSON.stringify({ ...state, clock: { day: 1, msIntoDay: -1 } })))).toMatchObject({ reason: 'wrong shape' });
    expect(readSave(craft(JSON.stringify({ ...state, clock: null })))).toMatchObject({ reason: 'wrong shape' });
    expect(readSave(craft(JSON.stringify({ ...state, merchants: {} })))).toMatchObject({ reason: 'wrong shape' });
    expect(readSave(craft(JSON.stringify({ ...state, appliedCommandIds: 'x' })))).toMatchObject({ reason: 'wrong shape' });
    expect(readSave(craft(JSON.stringify({ ...state, ledger: [] })))).toMatchObject({ reason: 'wrong shape' });
    expect(readSave(craft('[]'))).toMatchObject({ reason: 'wrong shape' });
    // The header's day must be the state's.
    expect(readSave(craft(body, { day: 2 }))).toMatchObject({ reason: 'wrong shape' });
  });
});

describe('readHeader', () => {
  it('reads the header alone, or null', () => {
    expect(readHeader(serialiseSave(fresh(), stamp))).toMatchObject({ generation: 3, build: 'test-build' });
    expect(readHeader(null)).toBeNull();
    expect(readHeader('no newline')).toBeNull();
    expect(readHeader('x'.repeat(MAX_SAVE_LENGTH + 1) + '\n')).toBeNull();
    // A save exactly at the limit is read; one character more is not.
    const line = serialiseSave(fresh(), stamp).split('\n')[0];
    const atLimit = `${line}\n`.padEnd(MAX_SAVE_LENGTH, ' ');
    expect(readHeader(atLimit)).toMatchObject({ generation: 3 });
    expect(readHeader(`${atLimit} `)).toBeNull();
  });
});
