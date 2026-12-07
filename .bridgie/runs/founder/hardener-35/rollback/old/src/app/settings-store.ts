// The settings record (design: Data changes): 2D desk mode, reduced motion, field of view, render
// quality and sound, kept in its own storage key apart from the save. What comes back from storage
// is untrusted (the player can edit it), so each field is checked and a bad one falls back to its
// default; nothing read is ever run or inserted as markup (R67). Storage that is missing or refuses
// leaves the game on the defaults (R71).

export const SETTINGS_KEY = 'float.founder.settings';
export const SETTINGS_VERSION = 1;
/** A stored record longer than this is refused unread. */
export const MAX_SETTINGS_LENGTH = 1024;

export const QUALITIES = ['auto', 'low', 'medium', 'high'] as const;
export type Quality = (typeof QUALITIES)[number];

/** The field of view, in whole degrees (R11). */
export const FOV_MIN = 50;
export const FOV_MAX = 100;

export interface Settings {
  readonly version: typeof SETTINGS_VERSION;
  /** The player chose the 2D desk instead of the 3D view (R9). */
  readonly desk2d: boolean;
  /** The player turned reduced motion on; the device's own preference is added at use (R11). */
  readonly reducedMotion: boolean;
  readonly fov: number;
  readonly quality: Quality;
  /** Sound on; it starts muted (R14). */
  readonly sound: boolean;
}

export type SettingKey = Exclude<keyof Settings, 'version'>;

export const DEFAULT_SETTINGS: Settings = Object.freeze({
  version: SETTINGS_VERSION,
  desk2d: false,
  reducedMotion: false,
  fov: 75,
  quality: 'auto',
  sound: false,
});

const VALID: { readonly [K in SettingKey]: (value: unknown) => value is Settings[K] } = {
  desk2d: (v): v is boolean => typeof v === 'boolean',
  reducedMotion: (v): v is boolean => typeof v === 'boolean',
  fov: (v): v is number => Number.isSafeInteger(v) && (v as number) >= FOV_MIN && (v as number) <= FOV_MAX,
  quality: (v): v is Quality => typeof v === 'string' && (QUALITIES as readonly string[]).includes(v),
  sound: (v): v is boolean => typeof v === 'boolean',
};

const SETTING_KEYS = Object.keys(VALID) as SettingKey[];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** Reads a stored record. Never throws: anything unreadable gives the defaults. */
export function parseSettings(raw: string | null): Settings {
  if (raw === null || raw.length > MAX_SETTINGS_LENGTH) return DEFAULT_SETTINGS;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return DEFAULT_SETTINGS;
  }
  if (!isPlainObject(value) || value.version !== SETTINGS_VERSION) return DEFAULT_SETTINGS;
  const settings: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const key of SETTING_KEYS) {
    if (Object.hasOwn(value, key) && VALID[key](value[key])) settings[key] = value[key];
  }
  return settings as unknown as Settings;
}

export function serialiseSettings(settings: Settings): string {
  return JSON.stringify(settings);
}

/** The record with one setting changed. A value the record cannot hold is refused. */
export function withSetting<K extends SettingKey>(settings: Settings, key: K, value: Settings[K]): Settings {
  if (!Object.hasOwn(VALID, key) || !VALID[key](value)) throw new RangeError(`${String(key)} cannot be ${JSON.stringify(value)}`);
  return { ...settings, [key]: value };
}

/** Reduced motion is on if the player turned it on or the device asks for it (R11). */
export function effectiveReducedMotion(settings: Settings, devicePrefersReduced: boolean): boolean {
  return settings.reducedMotion || devicePrefersReduced;
}

/** The part of the Web Storage API the settings use, so tests can pass their own. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** `available` is false when storage is missing or refuses, so a change will not be remembered. */
export function loadSettings(storage: KeyValueStorage | null): { settings: Settings; available: boolean } {
  if (storage === null) return { settings: DEFAULT_SETTINGS, available: false };
  try {
    return { settings: parseSettings(storage.getItem(SETTINGS_KEY)), available: true };
  } catch {
    return { settings: DEFAULT_SETTINGS, available: false };
  }
}

/**
 * One setting changed on top of the record as stored now, so a change another tab made to a
 * different setting is kept rather than overwritten (two tabs share one record). The stored record
 * is the base only when `storedIsCurrent` (this tab's last write succeeded) and it can be read;
 * otherwise `current`, this tab's own record, is.
 */
export function changeSetting<K extends SettingKey>(
  storage: KeyValueStorage | null,
  storedIsCurrent: boolean,
  current: Settings,
  key: K,
  value: Settings[K],
): Settings {
  let base = current;
  if (storage !== null && storedIsCurrent) {
    try {
      const raw = storage.getItem(SETTINGS_KEY);
      if (raw !== null) base = parseSettings(raw);
    } catch {
      // Unreadable now: this tab's own record is the best we have.
    }
  }
  return withSetting(base, key, value);
}

/** Returns whether the record was written. */
export function saveSettings(storage: KeyValueStorage | null, settings: Settings): boolean {
  if (storage === null) return false;
  try {
    storage.setItem(SETTINGS_KEY, serialiseSettings(settings));
    return true;
  } catch {
    return false;
  }
}
