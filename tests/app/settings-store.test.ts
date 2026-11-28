import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  FOV_MAX,
  FOV_MIN,
  MAX_SETTINGS_LENGTH,
  QUALITIES,
  SETTINGS_KEY,
  SETTINGS_VERSION,
  changeSetting,
  effectiveReducedMotion,
  loadSettings,
  parseSettings,
  saveSettings,
  serialiseSettings,
  withSetting,
  type KeyValueStorage,
} from '../../src/app/settings-store.ts';

class MemoryStorage implements KeyValueStorage {
  readonly items = new Map<string, string>();
  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.items.set(key, value);
  }
}

const throwing: KeyValueStorage = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
};

const raw = (fields: Record<string, unknown>) => JSON.stringify({ version: SETTINGS_VERSION, ...fields });

describe('the settings record (design: Data changes)', () => {
  it('has its own namespaced key and version', () => {
    expect(SETTINGS_KEY).toBe('float.founder.settings');
    expect(SETTINGS_VERSION).toBe(1);
  });

  it('defaults to 3D, motion as the device asks, a 75° field of view, automatic quality and sound muted (R14)', () => {
    expect(DEFAULT_SETTINGS).toEqual({ version: 1, desk2d: false, reducedMotion: false, fov: 75, quality: 'auto', sound: false });
    expect(Object.isFrozen(DEFAULT_SETTINGS)).toBe(true);
    expect(FOV_MIN).toBe(50);
    expect(FOV_MAX).toBe(100);
    expect(QUALITIES).toEqual(['auto', 'low', 'medium', 'high']);
  });

  it('round-trips every field', () => {
    const s = { version: 1, desk2d: true, reducedMotion: true, fov: 90, quality: 'low', sound: true } as const;
    expect(parseSettings(serialiseSettings(s))).toEqual(s);
  });
});

describe('parseSettings: stored settings are untrusted (R67)', () => {
  it('gives the defaults for nothing stored, bad JSON or a non-object', () => {
    for (const input of [null, '', '{', 'null', '[]', '42', '"x"', 'true']) expect(parseSettings(input)).toEqual(DEFAULT_SETTINGS);
  });

  it('gives the defaults for another version', () => {
    expect(parseSettings(JSON.stringify({ version: 2, desk2d: true }))).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings(JSON.stringify({ version: 0, desk2d: true }))).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings(JSON.stringify({ desk2d: true }))).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings(JSON.stringify({ version: '1', desk2d: true }))).toEqual(DEFAULT_SETTINGS);
  });

  it('refuses a record over the size limit', () => {
    const padded = raw({ desk2d: true, pad: 'x'.repeat(MAX_SETTINGS_LENGTH) }).slice(0, MAX_SETTINGS_LENGTH + 1);
    expect(MAX_SETTINGS_LENGTH).toBe(1024);
    expect(parseSettings(padded)).toEqual(DEFAULT_SETTINGS);
    const exact = raw({ desk2d: true, pad: '' });
    const fill = 'x'.repeat(MAX_SETTINGS_LENGTH - exact.length);
    const atLimit = raw({ desk2d: true, pad: fill });
    expect(atLimit.length).toBe(MAX_SETTINGS_LENGTH);
    expect(parseSettings(atLimit).desk2d).toBe(true);
    expect(parseSettings(raw({ desk2d: true, pad: `${fill}x` }))).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps each valid field and defaults each invalid one', () => {
    expect(parseSettings(raw({ desk2d: 'yes', reducedMotion: true, fov: 'wide', quality: 'ultra', sound: 1 }))).toEqual({
      ...DEFAULT_SETTINGS,
      reducedMotion: true,
    });
    expect(parseSettings(raw({ desk2d: true, sound: true, quality: 'high' }))).toEqual({
      ...DEFAULT_SETTINGS,
      desk2d: true,
      sound: true,
      quality: 'high',
    });
  });

  it('accepts the field of view only as a whole number of degrees from 50 to 100', () => {
    expect(parseSettings(raw({ fov: 50 })).fov).toBe(50);
    expect(parseSettings(raw({ fov: 100 })).fov).toBe(100);
    expect(parseSettings(raw({ fov: 51 })).fov).toBe(51);
    expect(parseSettings(raw({ fov: 49 })).fov).toBe(75);
    expect(parseSettings(raw({ fov: 101 })).fov).toBe(75);
    expect(parseSettings(raw({ fov: 60.5 })).fov).toBe(75);
    expect(parseSettings(raw({ fov: '60' })).fov).toBe(75);
  });

  it('reads only its own keys, never inherited or prototype ones', () => {
    const polluted = '{"version":1,"__proto__":{"desk2d":true,"fov":90}}';
    const s = parseSettings(polluted);
    expect(s).toEqual(DEFAULT_SETTINGS);
    expect(Object.getPrototypeOf(s)).toBe(Object.prototype);
    expect(Object.keys(parseSettings(raw({ extra: 1, constructor: 2 })))).toEqual(Object.keys(DEFAULT_SETTINGS));
  });
});

describe('withSetting', () => {
  it('returns a new record with one field changed', () => {
    const next = withSetting(DEFAULT_SETTINGS, 'fov', 90);
    expect(next).toEqual({ ...DEFAULT_SETTINGS, fov: 90 });
    expect(DEFAULT_SETTINGS.fov).toBe(75);
    expect(withSetting(DEFAULT_SETTINGS, 'desk2d', true).desk2d).toBe(true);
    expect(withSetting(DEFAULT_SETTINGS, 'quality', 'medium').quality).toBe('medium');
  });

  it('refuses a value the record cannot hold', () => {
    expect(() => withSetting(DEFAULT_SETTINGS, 'fov', 49)).toThrow(RangeError);
    expect(() => withSetting(DEFAULT_SETTINGS, 'fov', 101)).toThrow(RangeError);
    expect(() => withSetting(DEFAULT_SETTINGS, 'fov', 70.5)).toThrow(RangeError);
    expect(withSetting(DEFAULT_SETTINGS, 'fov', 50).fov).toBe(50);
    expect(withSetting(DEFAULT_SETTINGS, 'fov', 100).fov).toBe(100);
    expect(() => withSetting(DEFAULT_SETTINGS, 'quality', 'ultra' as never)).toThrow(RangeError);
    expect(() => withSetting(DEFAULT_SETTINGS, 'desk2d', 'yes' as never)).toThrow(RangeError);
    expect(() => withSetting(DEFAULT_SETTINGS, 'version' as never, 2 as never)).toThrow(RangeError);
  });
});

describe('effectiveReducedMotion (R11)', () => {
  it('is on when the player turns it on or the device asks for it', () => {
    expect(effectiveReducedMotion(DEFAULT_SETTINGS, false)).toBe(false);
    expect(effectiveReducedMotion(DEFAULT_SETTINGS, true)).toBe(true);
    const on = { ...DEFAULT_SETTINGS, reducedMotion: true };
    expect(effectiveReducedMotion(on, false)).toBe(true);
    expect(effectiveReducedMotion(on, true)).toBe(true);
  });
});

describe('loading and saving in browser storage', () => {
  it('saves under the settings key and loads it back', () => {
    const storage = new MemoryStorage();
    const s = { ...DEFAULT_SETTINGS, fov: 60, desk2d: true };
    expect(saveSettings(storage, s)).toBe(true);
    expect([...storage.items.keys()]).toEqual([SETTINGS_KEY]);
    expect(loadSettings(storage)).toEqual({ settings: s, available: true });
  });

  it('loads the defaults when nothing is stored', () => {
    expect(loadSettings(new MemoryStorage())).toEqual({ settings: DEFAULT_SETTINGS, available: true });
  });

  it('keeps playing on the defaults when storage is missing or refuses (R71)', () => {
    expect(loadSettings(null)).toEqual({ settings: DEFAULT_SETTINGS, available: false });
    expect(loadSettings(throwing)).toEqual({ settings: DEFAULT_SETTINGS, available: false });
    expect(saveSettings(null, DEFAULT_SETTINGS)).toBe(false);
    expect(saveSettings(throwing, DEFAULT_SETTINGS)).toBe(false);
  });
});

describe('changeSetting: two tabs share one record', () => {
  it('applies one change on top of what another tab stored, keeping its change', () => {
    const storage = new MemoryStorage();
    // Tab B loaded the defaults; tab A then turned 2D mode on.
    const tabB = DEFAULT_SETTINGS;
    saveSettings(storage, { ...DEFAULT_SETTINGS, desk2d: true });
    const next = changeSetting(storage, true, tabB, 'fov', 90);
    expect(next).toEqual({ ...DEFAULT_SETTINGS, desk2d: true, fov: 90 });
  });

  it("uses this tab's own record when nothing is stored, storage refuses, or its last write failed", () => {
    const own = { ...DEFAULT_SETTINGS, quality: 'low' as const };
    expect(changeSetting(new MemoryStorage(), true, own, 'fov', 60)).toEqual({ ...own, fov: 60 });
    expect(changeSetting(null, true, own, 'fov', 60)).toEqual({ ...own, fov: 60 });
    expect(changeSetting(throwing, true, own, 'fov', 60)).toEqual({ ...own, fov: 60 });
    const stale = new MemoryStorage();
    saveSettings(stale, DEFAULT_SETTINGS);
    expect(changeSetting(stale, false, own, 'fov', 60)).toEqual({ ...own, fov: 60 });
  });

  it('reads a tampered stored record through the same checks, and still refuses a bad value', () => {
    const storage = new MemoryStorage();
    storage.setItem(SETTINGS_KEY, '{"version":1,"fov":9999,"desk2d":true}');
    expect(changeSetting(storage, true, DEFAULT_SETTINGS, 'sound', true)).toEqual({ ...DEFAULT_SETTINGS, desk2d: true, sound: true });
    expect(() => changeSetting(storage, true, DEFAULT_SETTINGS, 'fov', 101)).toThrow(RangeError);
  });
});
