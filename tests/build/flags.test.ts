import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FLAGS,
  FLAG_ENV_PREFIX,
  FLAG_NAMES,
  NON_CORE_SYSTEMS,
  envNameFor,
  flags,
  parseFlagValue,
  resolveFlags,
} from '../../src/params/flags.ts';

describe('flag file', () => {
  it('has the launch flag and exactly one flag per non-core system (R80, R81)', () => {
    expect([...NON_CORE_SYSTEMS]).toEqual([
      'onboarding',
      'reconciliationBreaks',
      'preArbitration',
      'officeMove',
      'sound',
    ]);
    expect([...FLAG_NAMES]).toEqual(['launch', ...NON_CORE_SYSTEMS]);
    expect(Object.keys(DEFAULT_FLAGS).sort()).toEqual([...FLAG_NAMES].sort());
  });

  it('defaults to the launched game: launch on (the launch commit), every non-core system on', () => {
    expect(DEFAULT_FLAGS).toEqual({
      launch: true,
      onboarding: true,
      reconciliationBreaks: true,
      preArbitration: true,
      officeMove: true,
      sound: true,
    });
    expect(Object.isFrozen(DEFAULT_FLAGS)).toBe(true);
  });

  it('has no flag for any core-path system', () => {
    for (const core of ['payments', 'chargebacks', 'reserves', 'settlement', 'hiring', 'staff', 'bank', 'review']) {
      expect(FLAG_NAMES as readonly string[]).not.toContain(core);
    }
  });

  it('outside a Vite build the app sees the defaults', () => {
    expect(flags).toEqual(DEFAULT_FLAGS);
  });
});

describe('envNameFor', () => {
  it('maps camelCase flag names to upper snake case with the prefix', () => {
    expect(FLAG_ENV_PREFIX).toBe('FLOAT_FLAG_');
    expect(envNameFor('launch')).toBe('FLOAT_FLAG_LAUNCH');
    expect(envNameFor('reconciliationBreaks')).toBe('FLOAT_FLAG_RECONCILIATION_BREAKS');
    expect(envNameFor('preArbitration')).toBe('FLOAT_FLAG_PRE_ARBITRATION');
    expect(envNameFor('officeMove')).toBe('FLOAT_FLAG_OFFICE_MOVE');
  });
});

describe('parseFlagValue', () => {
  it.each(['on', 'true', '1', 'ON', ' True '])('reads %j as on', (raw) => {
    expect(parseFlagValue('FLOAT_FLAG_SOUND', raw)).toBe(true);
  });

  it.each(['off', 'false', '0', 'OFF', ' False '])('reads %j as off', (raw) => {
    expect(parseFlagValue('FLOAT_FLAG_SOUND', raw)).toBe(false);
  });

  it.each(['', 'yes', 'no', '2', 'onn', 'of'])('rejects %j', (raw) => {
    expect(() => parseFlagValue('FLOAT_FLAG_SOUND', raw)).toThrow(
      `FLOAT_FLAG_SOUND must be on or off (got ${JSON.stringify(raw)})`,
    );
  });
});

describe('resolveFlags', () => {
  it('returns the defaults when no flag variable is set', () => {
    expect(resolveFlags({ PATH: '/bin', FLOAT_OTHER: 'x' })).toEqual(DEFAULT_FLAGS);
  });

  it('turns launch on', () => {
    expect(resolveFlags({ FLOAT_FLAG_LAUNCH: 'on' })).toEqual({ ...DEFAULT_FLAGS, launch: true });
  });

  it('switches off each non-core system on its own and leaves the rest', () => {
    for (const name of NON_CORE_SYSTEMS) {
      const resolved = resolveFlags({ [envNameFor(name)]: 'off' });
      expect(resolved).toEqual({ ...DEFAULT_FLAGS, [name]: false });
    }
  });

  it('applies overrides on top of a given base and does not mutate it', () => {
    const base = { ...DEFAULT_FLAGS, launch: true, sound: false };
    const resolved = resolveFlags({ FLOAT_FLAG_SOUND: 'on' }, base);
    expect(resolved).toEqual({ ...DEFAULT_FLAGS, launch: true, sound: true });
    expect(base.sound).toBe(false);
  });

  it('ignores variables that are present but undefined', () => {
    expect(resolveFlags({ FLOAT_FLAG_LAUNCH: undefined })).toEqual(DEFAULT_FLAGS);
  });

  it('refuses a flag for the core path, so the core cannot be switched off', () => {
    expect(() => resolveFlags({ FLOAT_FLAG_SETTLEMENT: 'off' })).toThrow(
      'Unknown flag FLOAT_FLAG_SETTLEMENT. Known flags: FLOAT_FLAG_LAUNCH, FLOAT_FLAG_ONBOARDING, ' +
        'FLOAT_FLAG_RECONCILIATION_BREAKS, FLOAT_FLAG_PRE_ARBITRATION, FLOAT_FLAG_OFFICE_MOVE, FLOAT_FLAG_SOUND. ' +
        'The core path has no flag.',
    );
  });

  it('refuses an invalid value', () => {
    expect(() => resolveFlags({ FLOAT_FLAG_LAUNCH: 'yes' })).toThrow('FLOAT_FLAG_LAUNCH must be on or off');
  });

  it('returns a frozen object', () => {
    expect(Object.isFrozen(resolveFlags({}))).toBe(true);
  });
});
