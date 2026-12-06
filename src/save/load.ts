// Loading the saved game (R65, R68). The meta record says which slot holds the current save. When
// the current save cannot be read, the other slot's (the backup made at the previous successful
// save) is loaded instead, and the player is told. When neither can be read, the game offers a new
// game and a copy of the unreadable data as a save code, so nothing the player had is thrown away
// unseen. Loading never writes: the stored data stays as it is until the next save.

import type { GameState } from '../sim/state.ts';
import { readSave, type ReadFailure, type SaveHeader } from './serialise.ts';
import { parseMeta, type SavePosition } from './slots.ts';
import { META_KEY, SLOT_KEYS, otherSlot, readKey, type SaveStorage, type SlotName } from './storage.ts';

export type LoadOutcome =
  /** Nothing saved in this browser (or storage cannot be read): a new game. */
  | { readonly kind: 'none' }
  /** The current save, as last saved. */
  | { readonly kind: 'current'; readonly state: GameState; readonly header: SaveHeader; readonly position: SavePosition }
  /** The current save could not be read; this is the backup made at the save before it. */
  | { readonly kind: 'backup'; readonly state: GameState; readonly header: SaveHeader; readonly position: SavePosition; readonly why: ReadFailure | 'no save record' }
  /** Saved data is there but none of it can be read: the data, as a save code to copy. */
  | { readonly kind: 'unreadable'; readonly code: string };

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

/** Reads the saved game in `storage`. Never throws and never writes. */
export function loadGame(storage: SaveStorage | null): LoadOutcome {
  if (storage === null) return { kind: 'none' };
  const reads = [readKey(storage, META_KEY), readKey(storage, SLOT_KEYS.a), readKey(storage, SLOT_KEYS.b)];
  // Storage that refuses to be read is the same as none to load from (R71 says more).
  if (!reads.every((r) => r.ok)) return { kind: 'none' };
  const [meta, a, b] = reads.map((r) => (r.ok ? r.value : null));
  const raw: Raw = { meta, a, b };
  if (meta === null && a === null && b === null) return { kind: 'none' };
  const slots: Record<SlotName, string | null> = { a, b };
  const record = parseMeta(meta);

  if (record !== null) {
    const current = readSave(slots[record.current]);
    if (current.ok) return { kind: 'current', state: current.state, header: current.header, position: { slot: record.current, generation: current.header.generation } };
    const backupSlot = otherSlot(record.current);
    const backup = readSave(slots[backupSlot]);
    if (backup.ok) return { kind: 'backup', state: backup.state, header: backup.header, position: { slot: backupSlot, generation: backup.header.generation }, why: current.reason };
    return { kind: 'unreadable', code: unreadableCode(raw) };
  }

  // No meta record to say which slot is current: the newest slot that can be read, told as a backup,
  // since the latest save may be the one that could not be read.
  const readable = (['a', 'b'] as const)
    .map((slot) => ({ slot, read: readSave(slots[slot]) }))
    .flatMap((x) => (x.read.ok ? [{ slot: x.slot, state: x.read.state, header: x.read.header }] : []))
    .sort((x, y) => y.header.generation - x.header.generation);
  if (readable.length === 0) return { kind: 'unreadable', code: unreadableCode(raw) };
  const best = readable[0];
  return { kind: 'backup', state: best.state, header: best.header, position: { slot: best.slot, generation: best.header.generation }, why: 'no save record' };
}
