// An in-memory stand-in for localStorage, which can be told to refuse reads or writes.
import type { SaveStorage } from '../../src/save/storage.ts';

export class MemoryStorage implements SaveStorage {
  readonly items = new Map<string, string>();
  /** Writes allowed before setItem starts throwing; null for no limit. */
  writesLeft: number | null = null;
  failReads = false;
  writes: string[] = [];

  getItem(key: string): string | null {
    if (this.failReads) throw new Error('SecurityError');
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.writesLeft !== null) {
      if (this.writesLeft === 0) throw new Error('QuotaExceededError');
      this.writesLeft -= 1;
    }
    this.writes.push(key);
    this.items.set(key, value);
  }
}
