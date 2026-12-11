// The 3D world's code is loaded on its own, after the title screen (R3). One load is shared by every
// caller; a failed fetch (a phone dropping off the network for a moment) is tried once more; and if
// that fails too, the load gives null, so the game carries on at the 2D desk instead of stopping (R9).
import { describe, expect, it } from 'vitest';
import { LOAD_ATTEMPTS, createView3dLoader, loadView3d } from '../../src/view3d/loader.ts';

const MODULE = { tag: 'view3d' };

function importer(failures: number) {
  let calls = 0;
  return {
    calls: () => calls,
    load: () => {
      calls++;
      return calls <= failures ? Promise.reject(new Error(`chunk fetch failed ${calls}`)) : Promise.resolve(MODULE);
    },
  };
}

describe('createView3dLoader', () => {
  it('tries twice in all', () => {
    expect(LOAD_ATTEMPTS).toBe(2);
  });

  it('loads once, however many ask, and every caller gets the same module', async () => {
    const imp = importer(0);
    const load = createView3dLoader(imp.load);
    const [a, b] = await Promise.all([load(), load()]);
    expect(await load()).toBe(MODULE);
    expect(a).toBe(MODULE);
    expect(b).toBe(MODULE);
    expect(imp.calls()).toBe(1);
  });

  it('does not load until asked', () => {
    const imp = importer(0);
    createView3dLoader(imp.load);
    expect(imp.calls()).toBe(0);
  });

  it('tries a failed load once more, and the second try gives the module', async () => {
    const imp = importer(1);
    const load = createView3dLoader(imp.load);
    expect(await load()).toBe(MODULE);
    expect(imp.calls()).toBe(2);
  });

  it('gives null after two failed tries, and tries no more', async () => {
    const imp = importer(2);
    const load = createView3dLoader(imp.load);
    expect(await load()).toBeNull();
    expect(await load()).toBeNull();
    expect(imp.calls()).toBe(2);
  });

  it('with three tries allowed, a third try is made after two failures', async () => {
    const imp = importer(2);
    const load = createView3dLoader(imp.load, 3);
    expect(await load()).toBe(MODULE);
    expect(imp.calls()).toBe(3);
  });

  it('with one try allowed, one failure gives null', async () => {
    const imp = importer(1);
    const load = createView3dLoader(imp.load, 1);
    expect(await load()).toBeNull();
    expect(imp.calls()).toBe(1);
  });
});

describe('loadView3d', () => {
  it('loads the 3D view and the wall board from the real modules', async () => {
    const mod = await loadView3d();
    expect(mod).not.toBeNull();
    expect(typeof mod?.createView3d).toBe('function');
    expect(mod?.wallLines(null)).toEqual([]);
  });
});
