// Two writers for real (R72 with R73): two processes continue the same compacted save at once and
// save compacted states, day by day, into one file-backed store (compact.writer.ts). Whatever the
// interleaving, the store must load: the save read back is one writer's game as that writer saved it,
// compacted, with its balances, and a writer the other has superseded has stopped saving.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadGame } from '../../src/save/load.ts';
import type { SaveStorage } from '../../src/save/storage.ts';
import { foldThroughDay } from '../../src/save/compact.ts';
import { PARAMS } from '../../src/params/params.ts';
import { balances } from '../../src/sim/ledger.ts';

const WRITER = join(import.meta.dirname, 'compact.writer.ts');

function writer(args: string[], delayMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const child = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', WRITER, ...args], { stdio: ['ignore', 'ignore', 'pipe'] });
      let err = '';
      child.stderr.on('data', (d) => (err += d));
      child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`writer ${args.join(' ')} exited ${code}: ${err}`))));
    }, delayMs);
  });
}

interface Out {
  log: { day: number; saved: boolean; status: string; at: number; done: number }[];
  day: number;
  balances: Record<string, number>;
}

function fileStorage(dir: string): SaveStorage {
  return {
    getItem: (key) => (existsSync(join(dir, encodeURIComponent(key))) ? readFileSync(join(dir, encodeURIComponent(key)), 'utf8') : null),
    setItem: () => {
      throw new Error('read only');
    },
  };
}

describe('two processes saving compacted long games into one store', () => {
  for (const gapMs of [0, 40, 400]) {
    it(`the store loads one writer's game whole (second writer ${gapMs} ms later)`, async () => {
      const root = mkdtempSync(join(tmpdir(), 'compact-2w-'));
      const store = join(root, 'store');
      try {
        // A game past the fold horizon, saved compacted.
        await writer([store, '4', '0', '30', join(root, 'seed.json')], 0);
        await Promise.all([writer([store, '4', '1', '75', join(root, 'a.json')], 0), writer([store, '4', '1', '90', join(root, 'b.json')], gapMs)]);
        const a = JSON.parse(readFileSync(join(root, 'a.json'), 'utf8')) as Out;
        const b = JSON.parse(readFileSync(join(root, 'b.json'), 'utf8')) as Out;
        expect(readdirSync(store).filter((f) => f.endsWith('.tmp'))).toEqual([]);
        const loaded = loadGame(fileStorage(store));
        expect(loaded.kind).toBe('current');
        if (loaded.kind !== 'current') return;
        expect(foldThroughDay(loaded.state, PARAMS)).toBeGreaterThan(0);
        // The game read back is the last game a writer saved, with the balances it had then.
        const lastSaved = (o: Out) => o.log.filter((l) => l.saved).at(-1)?.day ?? 0;
        const owner = [a, b].find((o) => lastSaved(o) === loaded.state.clock.day && o.log.at(-1)?.status === 'saving');
        expect(owner, `loaded day ${loaded.state.clock.day}; a ${lastSaved(a)} ${a.log.at(-1)?.status}; b ${lastSaved(b)} ${b.log.at(-1)?.status}`).toBeDefined();
        if (owner !== undefined && owner.day === loaded.state.clock.day) expect(Object.fromEntries(balances(loaded.state.ledger))).toEqual(owner.balances);
        // The writers settle on one: when their runs overlapped, the other ends superseded and stopped.
        // (Between a tab's check of the meta record and its write there is no lock, so both can write
        // for a moment around the second claim: T26's residual race, which this does not pin down.)
        // A save the other writer started after the owner's first claim had been written must find it and stop.
        // (Timed from when the claim returned: one started while the claim was still being written can
        // land first, which is T26's residual race, not a stale writer; hardener-49 saw this measured from
        // the claim's start fail 1 run in 7 under a loaded unit tier.)
        const other = owner === a ? b : a;
        const overlapped = (other.log.at(-1)?.at ?? 0) > (owner?.log[0].done ?? Infinity);
        if (overlapped) expect(other.log.at(-1)?.status).toBe('other-tab');
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    }, 300_000);
  }
});
