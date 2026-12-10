// The current and backup slots and the meta record (design: Data changes, Failure modes). Each save
// is one write of the whole snapshot to the slot that does not hold the last good save, and only
// then a write of the meta record pointing at it. A tab killed between the two (phones kill
// background tabs without an unload event) leaves the meta record on the last good save, and the
// slot written before that stays as the backup: the backup is always the save made at the previous
// successful save (R68). The same holds when the save loaded was migrated from an older format
// (R69): the next save goes to the other slot, so the original stays until the migrated save is written.
//
// A save written by a newer build (R70) is left untouched: the running build then plays and saves in
// a separate set of keys for its own format, which the newer build never reads as its own.

import type { GameState } from '../sim/state.ts';
import { readStoredSave, statedVersion } from './migrate.ts';
import { SAVE_VERSION, readHeader, serialiseSave } from './serialise.ts';
import { META_KEY, SLOT_KEYS, otherSlot, readKey, writeKey, type SaveStorage, type SlotName } from './storage.ts';

/** The storage keys of one set of save slots: two slots and the meta record that points at one. */
export interface SaveKeys {
  readonly a: string;
  readonly b: string;
  readonly meta: string;
}

/** The slots every build saves in, unless a newer build's save is there. */
export const MAIN_KEYS: SaveKeys = Object.freeze({ a: SLOT_KEYS.a, b: SLOT_KEYS.b, meta: META_KEY });

/**
 * The separate slots a build of save format `version` plays in when the main slots hold a save from
 * a newer build (R70). Named by format, so a newer build never takes them for its own.
 */
export function separateKeys(version: number): SaveKeys {
  const base = `float.founder.save.v${version}`;
  return Object.freeze({ a: `${base}.a`, b: `${base}.b`, meta: `${base}.meta` });
}

export const META_VERSION = 1;
/** A stored meta record longer than this is refused unread. */
export const MAX_META_LENGTH = 512;
/** The longest meta record read only for the version it states (R70): far above any this build writes. */
export const MAX_NEWER_META_LENGTH = 64 * 1024;

export interface SaveMeta {
  readonly version: typeof META_VERSION;
  readonly build: string;
  /** The generation of the current save. */
  readonly generation: number;
  /** The slot holding the current save; the other holds the backup. */
  readonly current: SlotName;
  /** The business day of the last save. */
  readonly day: number;
}

const META_KEYS = ['version', 'build', 'generation', 'current', 'day'];

/** Reads a stored meta record: null when there is none or it cannot be read. Never throws. */
export function parseMeta(raw: string | null): SaveMeta | null {
  if (raw === null || raw.length > MAX_META_LENGTH) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).length !== META_KEYS.length || !META_KEYS.every((k) => Object.hasOwn(v, k))) return null;
  if (v.version !== META_VERSION || typeof v.build !== 'string' || v.build.length > 64) return null;
  if (!Number.isSafeInteger(v.generation) || (v.generation as number) < 1) return null;
  if (v.current !== 'a' && v.current !== 'b') return null;
  if (!Number.isSafeInteger(v.day) || (v.day as number) < 1) return null;
  return v as unknown as SaveMeta;
}

/**
 * The version a stored meta record says it has, read loosely: a newer build may add to it. Null
 * when it does not say. A meta record above META_VERSION was written by a newer build (R70).
 */
export function metaStatedVersion(raw: string | null): number | null {
  // Read past MAX_META_LENGTH, up to a bound of its own: a newer build may write a longer meta record
  // (T26 adds to it), and taking that for damage would let this build's first save write over it.
  if (raw === null || raw.length > MAX_NEWER_META_LENGTH) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
    const { version } = value as Record<string, unknown>;
    return Number.isSafeInteger(version) && (version as number) >= 1 ? (version as number) : null;
  } catch {
    return null;
  }
}

/**
 * Whether a newer build wrote any of one set of slots (R70): a slot whose first line states a save
 * format above `version`, or a meta record above META_VERSION. Returns the newest save format
 * stated, null for a newer meta record alone, and undefined when nothing in it is newer. Loading
 * and saving both use this one rule, so this build never writes into slots it would not load.
 */
export function newerStated(a: string | null, b: string | null, meta: string | null, version: number): number | null | undefined {
  const versions = [statedVersion(a), statedVersion(b)].filter((v): v is number => v !== null && v > version);
  if (versions.length > 0) return Math.max(...versions);
  const m = metaStatedVersion(meta);
  return m !== null && m > META_VERSION ? null : undefined;
}

/** Where the last good save is: its slot and generation. */
export interface SavePosition {
  readonly slot: SlotName;
  readonly generation: number;
}

/**
 * Where to write when no good save is known (none yet, or none readable): the slot with the lower
 * generation, and a generation above every one stored, so the new save is never mistaken for older data.
 */
export function freshPosition(storage: SaveStorage, keys: SaveKeys = MAIN_KEYS): SavePosition {
  const meta = readKey(storage, keys.meta);
  const gen = (slot: SlotName) => {
    const raw = readKey(storage, keys[slot]);
    return raw.ok ? (readHeader(raw.value)?.generation ?? 0) : 0;
  };
  const a = gen('a');
  const b = gen('b');
  const m = meta.ok ? (parseMeta(meta.value)?.generation ?? 0) : 0;
  // The position "before" the next save: the next one goes to the other slot, one generation on.
  return { slot: a <= b ? 'b' : 'a', generation: Math.max(a, b, m) };
}

/** What a save did: written, refused because a newer build's save is in the slots (R70), or refused by storage (R71). */
export type SaveResult = 'saved' | 'newer' | 'failed';

export interface Saver {
  /** Writes `state` as the new current save. Returns whether it was saved; on failure the last good save stays current. */
  save(state: GameState): boolean;
  /** As save, saying why a save was not written. */
  write(state: GameState): SaveResult;
  /**
   * Writes `state` as the new current save, taking the slots over from whatever saved in them since
   * (another tab, R72): where to write is read from storage now, one generation above every one
   * stored, into the slot that does not hold the save the meta record points at, which stays as the backup.
   */
  claim(state: GameState): SaveResult;
  /** Where the last good save is, or null before the first. */
  readonly last: SavePosition | null;
}

/**
 * Where the slots stand now: the save the meta record points at, at a generation at or above every
 * one stored; with no readable meta record, as freshPosition. When the save it points at cannot be
 * read and the other one can (the backup a continue loaded, R68), the readable one, so the next save
 * goes over the damaged slot and the good save stays as the backup.
 */
export function currentPosition(storage: SaveStorage, keys: SaveKeys = MAIN_KEYS): SavePosition {
  const fresh = freshPosition(storage, keys);
  const raw = readKey(storage, keys.meta);
  const meta = raw.ok ? parseMeta(raw.value) : null;
  if (meta === null) return fresh;
  const readable = (slot: SlotName) => {
    const r = readKey(storage, keys[slot]);
    return r.ok && readStoredSave(r.value).ok;
  };
  const other = otherSlot(meta.current);
  const slot = !readable(meta.current) && readable(other) ? other : meta.current;
  return { slot, generation: fresh.generation };
}

/**
 * Saves into the slots. `from` is where the last good save is (the one loaded, current or backup):
 * each save goes to the other slot, so a good save is never overwritten by the next one. With
 * nothing known, the slots are looked at for where to start. `keys` are the slots to save in: the
 * main ones, or the separate ones when a newer build's save is in the main ones (R70).
 *
 * Before each save the slots are looked at again: a newer build in another tab may have saved into
 * them since this one loaded (a tab left open across a deploy). If anything in them now states a
 * newer version, the save is refused and nothing is written, so the newer save stays untouched (R70).
 * `version` is the save format this build writes.
 */
export function createSaver(storage: SaveStorage, build: string, from: SavePosition | null, keys: SaveKeys = MAIN_KEYS, version: number = SAVE_VERSION): Saver {
  let last = from;
  // With no good save known, where to start is worked out once and kept until a save succeeds, so
  // a save that fails after its slot write (a torn save) is retried into the same slot, never the
  // other one: as after a good save, a save that did not complete touches only one slot.
  let fresh: SavePosition | null = null;
  const raw = (key: string) => {
    const r = readKey(storage, key);
    return r.ok ? r.value : null;
  };
  const writeFrom = (state: GameState, before: SavePosition): SaveResult => {
    if (newerStated(raw(keys.a), raw(keys.b), raw(keys.meta), version) !== undefined) return 'newer';
    const slot = otherSlot(before.slot);
    const generation = before.generation + 1;
    if (!writeKey(storage, keys[slot], serialiseSave(state, { build, generation }))) return 'failed';
    const meta: SaveMeta = { version: META_VERSION, build, generation, current: slot, day: state.clock.day };
    if (!writeKey(storage, keys.meta, JSON.stringify(meta))) return 'failed';
    last = { slot, generation };
    return 'saved';
  };
  const write = (state: GameState): SaveResult => writeFrom(state, last ?? (fresh ??= freshPosition(storage, keys)));
  return {
    save: (state) => write(state) === 'saved',
    write,
    claim(state) {
      fresh = currentPosition(storage, keys);
      return writeFrom(state, fresh);
    },
    get last() {
      return last;
    },
  };
}
