// Saving when storage fails, and when the same save is open in two tabs (R71, R72; design: Failure
// modes). Every save goes through here.
//
// Storage that is missing, refuses or is full never stops play: the game goes on in memory, and the
// status says saving is unavailable so the player can be told that progress will not survive
// closing the page and offered the save code (R71). A later save that goes through clears it.
//
// Two tabs are kept apart by the generation counter in the meta record. A tab takes the save over
// (claims it) when the player makes it the active one: starting or continuing a game, loading a save
// code, or choosing to save this tab's game instead. A claim writes one generation above every one
// stored. Every other save first reads the meta record: if its generation is not the one this tab
// last wrote, another tab has claimed the save since, so this tab writes nothing more, says so, and
// stays stopped until the player claims again (R72). The browser's storage event tells a tab at once
// when another one writes the meta record, so it says so before its next save comes round.
//
// The player also makes a tab the active one by going back to it during play: showing it again or
// giving it focus. Then the page asks needsClaim, and a tab that no longer holds the save claims it,
// so a tab the player returns to and plays in is never the one left not saving.

import type { GameState } from '../sim/state.ts';
import { MAIN_KEYS, parseMeta, type SaveKeys, type Saver } from './slots.ts';
import { readKey, type SaveStorage } from './storage.ts';

/**
 * Where saving stands in this tab:
 * - `idle`: nothing claimed yet (the title screen);
 * - `saving`: this tab is the one that saves;
 * - `unavailable`: storage is missing, refused or full, so play is in memory only (R71);
 * - `other-tab`: another tab claimed the save more recently, so this one has stopped saving (R72);
 * - `newer`: a newer build's save appeared in the slots, which is never written over (R70).
 */
/**
 * How long after the player goes back to a tab it looks whether to claim the save (R72): long enough
 * for the save the tab just left made as it hid to reach this one, short beside any real tab switch.
 */
export const RETURN_CLAIM_DELAY_MS = 300;

export type SaveStatus = 'idle' | 'saving' | 'unavailable' | 'other-tab' | 'newer';

export interface TabSaver {
  readonly status: SaveStatus;
  /** Takes the save over for this tab and saves `state` (see the top of this file). Returns whether it was saved. */
  claim(state: GameState): boolean;
  /** Saves `state` if this tab still holds the save. Returns whether it was saved. */
  save(state: GameState): boolean;
  /**
   * Whether this tab, made active again by the player during play (shown or focused), must claim the
   * save to be the one that saves: another tab saved since this one last saved, or storage refused
   * this tab's last claim. False when this tab holds the save, before any claim, with no storage at
   * all, and after a newer build saved (R70, never written over).
   */
  needsClaim(): boolean;
  /**
   * Call with each storage event from another tab; returns whether it stopped this tab saving. Only a
   * meta record above this tab's last generation stops it: an event delivered late is ignored.
   */
  storageChanged(key: string | null, newValue: string | null): boolean;
  /** Called whenever the status changes. */
  onChange(listener: (status: SaveStatus) => void): void;
}

/**
 * `saver` is null when the browser gives no storage at all. `keys` are the slots `saver` writes, so
 * the meta record read is the one it points at.
 */
export function createTabSaver(storage: SaveStorage | null, saver: Saver | null, keys: SaveKeys = MAIN_KEYS): TabSaver {
  let status: SaveStatus = 'idle';
  const listeners: ((status: SaveStatus) => void)[] = [];
  const set = (next: SaveStatus) => {
    if (next === status) return;
    status = next;
    for (const listener of listeners) listener(next);
  };
  const after = (result: 'saved' | 'newer' | 'failed'): boolean => {
    set(result === 'saved' ? 'saving' : result === 'newer' ? 'newer' : 'unavailable');
    return result === 'saved';
  };
  // Whether the meta record still points at the save this tab last wrote. A record that is gone
  // (site data cleared) or unreadable as a record is no other tab's claim; the saver writes past it.
  const stillMine = (): boolean | null => {
    if (storage === null || saver === null) return null;
    const raw = readKey(storage, keys.meta);
    if (!raw.ok) return null;
    const meta = parseMeta(raw.value);
    return meta === null || meta.generation === saver.last?.generation;
  };
  // A claim that storage refused is not yet a claim: until one goes through, this tab does not hold
  // the save, so it must not write on the position it loaded as though it did (found by the seeded
  // sweep, tests/save/storage.sweep.test.ts). Its next save tries the claim again, but only while the
  // meta record is as the failed attempt found it; if another tab saved since, that tab holds the
  // save and this one stops (R72). `pending` is the meta record seen at the failed attempt.
  let pending: { readonly meta: string | null } | null = null;
  const metaNow = (): string | null => {
    if (storage === null) return null;
    const raw = readKey(storage, keys.meta);
    return raw.ok ? raw.value : null;
  };
  const claim = (state: GameState): boolean => {
    if (saver === null) return after('failed');
    const before = metaNow();
    const result = saver.claim(state);
    pending = result === 'failed' ? { meta: before } : null;
    return after(result);
  };
  return {
    get status() {
      return status;
    },
    claim,
    needsClaim() {
      if (status === 'other-tab') return true;
      // A tab whose claim storage refused (R71) does not hold the save: gone back to, it tries the
      // claim again, or the tab the player is using is left not saving once another tab saves first
      // (hardening, tests/save/storage.sweep.test.ts, return steps). Storage still full costs one
      // refused write and changes nothing.
      if (pending !== null) return true;
      // Likewise a tab whose own save storage refused, when another tab has saved since.
      return (status === 'saving' || status === 'unavailable') && stillMine() === false;
    },
    save(state) {
      if (status === 'idle') return claim(state);
      if (status === 'other-tab' || status === 'newer') return false;
      if (saver === null) return after('failed');
      if (pending !== null) {
        if (metaNow() === pending.meta) return claim(state);
        pending = null;
        set('other-tab');
        return false;
      }
      const mine = stillMine();
      if (mine === false) {
        set('other-tab');
        return false;
      }
      return after(saver.write(state));
    },
    storageChanged(key, newValue) {
      if (key !== keys.meta || status !== 'saving' || saver === null) return false;
      const meta = parseMeta(newValue);
      // Only a record above this tab's last save is a later claim. Storage events can arrive late: one
      // for a claim this tab has since claimed back over is old news, not another tab taking the save.
      if (meta === null || meta.generation <= (saver.last?.generation ?? 0)) return false;
      set('other-tab');
      return true;
    },
    onChange(listener) {
      listeners.push(listener);
    },
  };
}
