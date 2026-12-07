// The save's storage keys and safe access to browser storage (design: Data changes). Three keys,
// namespaced to the game and apart from the settings record: two save slots and a small meta record
// that says which slot holds the current save. Storage can be missing or refuse (private mode,
// in-app browsers, a full quota); every access here turns that into a result instead of a throw.

/** The part of the Web Storage API saving uses, so tests can pass their own. */
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type SlotName = 'a' | 'b';

export const SLOT_KEYS: Readonly<Record<SlotName, string>> = Object.freeze({
  a: 'float.founder.save.a',
  b: 'float.founder.save.b',
});
export const META_KEY = 'float.founder.save.meta';

export const otherSlot = (slot: SlotName): SlotName => (slot === 'a' ? 'b' : 'a');

/** What a key holds; `failed` when storage refused to say. */
export type ReadOutcome = { readonly ok: true; readonly value: string | null } | { readonly ok: false };

export function readKey(storage: SaveStorage, key: string): ReadOutcome {
  try {
    return { ok: true, value: storage.getItem(key) };
  } catch {
    return { ok: false };
  }
}

/** Returns whether the value was written. */
export function writeKey(storage: SaveStorage, key: string, value: string): boolean {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
