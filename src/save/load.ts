// Loading the saved game (R65, R68). The meta record says which slot holds the current save. When
// the current save cannot be read, the other slot's (the backup made at the previous successful
// save) is loaded instead, and the player is told. When neither can be read, the game offers a new
// game and a copy of the unreadable data as a save code, so nothing the player had is thrown away
// unseen. Loading never writes: the stored data stays as it is until the next save, which goes to the
// other slot. So a save migrated from an older format (R69) keeps its original in storage until the
// migrated save has been written, and a newer build's save (R70) is never written over at all.

import type { GameState } from '../sim/state.ts';
import { CURRENT_VERSIONING, readStoredSave, statedVersion, type StoredFailure, type StoredRead, type Versioning } from './migrate.ts';
import type { SaveHeader } from './serialise.ts';
import { MAIN_KEYS, META_VERSION, metaStatedVersion, parseMeta, separateKeys, type SaveKeys, type SavePosition } from './slots.ts';
import { otherSlot, readKey, type SaveStorage, type SlotName } from './storage.ts';

export type FoundGame =
  /** Nothing saved in this browser (or storage cannot be read): a new game. */
  | { readonly kind: 'none' }
  /** The current save, as last saved; `migratedFrom` is the older format it was migrated from in memory, if any (R69). */
  | { readonly kind: 'current'; readonly state: GameState; readonly header: SaveHeader; readonly position: SavePosition; readonly migratedFrom: number | null }
  /** The current save could not be read; this is the backup made at the save before it. */
  | {
      readonly kind: 'backup';
      readonly state: GameState;
      readonly header: SaveHeader;
      readonly position: SavePosition;
      readonly migratedFrom: number | null;
      readonly why: StoredFailure | 'no save record';
    }
  /** Saved data is there but none of it can be read: the data, as a save code to copy. */
  | { readonly kind: 'unreadable'; readonly code: string };

export type LoadOutcome =
  | FoundGame
  /**
   * The main slots hold a save from a newer build (R70), left untouched. `version` is the newer save
   * format, or null when only the meta record says so. `game` is what this build's separate slots
   * (`keys`) hold: a game played here since, or none, and every save of this build goes there.
   */
  | { readonly kind: 'newer'; readonly version: number | null; readonly keys: SaveKeys; readonly game: FoundGame };

export const UNREADABLE_PREFIX = 'founder-unreadable-1.';

type Raw = { readonly meta: string | null; readonly a: string | null; readonly b: string | null };

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string {
  const binary = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/**
 * The unreadable data as one line of text to copy: a versioned prefix and, in URL-safe base64, the
 * meta record and both slots exactly as stored. Nothing is dropped, so the data can be looked at or
 * repaired later.
 */
export function unreadableCode(raw: Raw): string {
  return UNREADABLE_PREFIX + toBase64Url(JSON.stringify({ meta: raw.meta, a: raw.a, b: raw.b }));
}

/** The stored data an unreadable-data code carries, or null when the text is not one. */
export function readUnreadableCode(code: string): Raw | null {
  if (!code.startsWith(UNREADABLE_PREFIX)) return null;
  try {
    const value: unknown = JSON.parse(fromBase64Url(code.slice(UNREADABLE_PREFIX.length)));
    if (typeof value !== 'object' || value === null) return null;
    const { meta, a, b } = value as Record<string, unknown>;
    const ok = (v: unknown): v is string | null => v === null || typeof v === 'string';
    return ok(meta) && ok(a) && ok(b) ? { meta, a, b } : null;
  } catch {
    return null;
  }
}

/** What one set of slots holds. Null when storage refuses to be read. */
function readRaw(storage: SaveStorage, keys: SaveKeys): Raw | null {
  const reads = [readKey(storage, keys.meta), readKey(storage, keys.a), readKey(storage, keys.b)];
  if (!reads.every((r) => r.ok)) return null;
  const [meta, a, b] = reads.map((r) => (r.ok ? r.value : null));
  return { meta, a, b };
}

/**
 * Whether a newer build wrote any of `raw` (R70): a slot whose header states a newer save format, or
 * a meta record with a newer version. Returns the newest save format stated, or null for a newer meta
 * record alone; undefined when nothing in it is newer.
 */
function newerIn(raw: Raw, versioning: Versioning): number | null | undefined {
  const versions = [statedVersion(raw.a), statedVersion(raw.b)].filter((v): v is number => v !== null && v > versioning.version);
  if (versions.length > 0) return Math.max(...versions);
  const meta = metaStatedVersion(raw.meta);
  return meta !== null && meta > META_VERSION ? null : undefined;
}

/** The game in one set of slots: the current save, else the backup, else the data as a code. */
function loadFrom(raw: Raw, versioning: Versioning): FoundGame {
  if (raw.meta === null && raw.a === null && raw.b === null) return { kind: 'none' };
  const slots: Record<SlotName, string | null> = { a: raw.a, b: raw.b };
  const record = parseMeta(raw.meta);

  if (record !== null) {
    const current = readStoredSave(slots[record.current], versioning);
    if (current.ok) return found('current', current, record.current);
    const backupSlot = otherSlot(record.current);
    const backup = readStoredSave(slots[backupSlot], versioning);
    if (backup.ok) return { ...found('backup', backup, backupSlot), why: current.reason };
    return { kind: 'unreadable', code: unreadableCode(raw) };
  }

  // No meta record to say which slot is current: the newest slot that can be read, told as a backup,
  // since the latest save may be the one that could not be read.
  const readable = (['a', 'b'] as const)
    .map((slot) => ({ slot, read: readStoredSave(slots[slot], versioning) }))
    .flatMap((x) => (x.read.ok ? [{ slot: x.slot, read: x.read }] : []))
    .sort((x, y) => y.read.header.generation - x.read.header.generation);
  if (readable.length === 0) return { kind: 'unreadable', code: unreadableCode(raw) };
  return { ...found('backup', readable[0].read, readable[0].slot), why: 'no save record' };
}

function found<K extends 'current' | 'backup'>(kind: K, read: Extract<StoredRead, { ok: true }>, slot: SlotName) {
  return { kind, state: read.state, header: read.header, position: { slot, generation: read.header.generation }, migratedFrom: read.migratedFrom };
}

/**
 * Reads the saved game in `storage`. Never throws and never writes. A save from an older format is
 * migrated in memory (R69). When a newer build's save is in the main slots, it is left as it is and
 * the game in this build's separate slots is read instead (R70).
 */
export function loadGame(storage: SaveStorage | null, versioning: Versioning = CURRENT_VERSIONING): LoadOutcome {
  if (storage === null) return { kind: 'none' };
  const main = readRaw(storage, MAIN_KEYS);
  // Storage that refuses to be read is the same as none to load from (R71 says more).
  if (main === null) return { kind: 'none' };
  const newer = newerIn(main, versioning);
  if (newer === undefined) return loadFrom(main, versioning);
  const keys = separateKeys(versioning.version);
  const separate = readRaw(storage, keys);
  return { kind: 'newer', version: newer, keys, game: separate === null ? { kind: 'none' } : loadFrom(separate, versioning) };
}

/** The slots to save in after `outcome`: the separate ones when a newer build's save holds the main ones. */
export const saveKeysFor = (outcome: LoadOutcome): SaveKeys => (outcome.kind === 'newer' ? outcome.keys : MAIN_KEYS);

/** The game to offer after `outcome`, from whichever slots the build saves in. */
export const gameOf = (outcome: LoadOutcome): FoundGame => (outcome.kind === 'newer' ? outcome.game : outcome);
