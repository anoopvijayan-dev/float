// The save format v1 contract (design: Interfaces and contracts, Data changes). Once a build with
// saving is released, players' browsers hold data in this shape: the storage keys, the header line,
// the meta record and the checksum must stay readable by every later build (R69 migrates from them;
// T25). A change here that is not a new version with a migration breaks saves already out there.
// Format 3 (owner's decision D40, R73) keeps the header line, the keys, the meta record and the
// checksum, and packs the body: the state's JSON, deflate-raw, in URL-safe base64.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { readStoredSave } from '../../src/save/migrate.ts';
import { inflateSync } from 'fflate';
import { MAX_SAVE_LENGTH, PACKED_FROM_VERSION, SAVE_FORMAT, SAVE_VERSION, checksum, readHeader, readSave, serialiseSave } from '../../src/save/serialise.ts';
import { MAX_META_LENGTH, META_VERSION, parseMeta } from '../../src/save/slots.ts';
import { META_KEY, SLOT_KEYS } from '../../src/save/storage.ts';
import { SETTINGS_KEY } from '../../src/app/settings-store.ts';
import { createInitialState } from '../../src/sim/state.ts';

describe('save format v1', () => {
  it('keeps its storage keys, apart from the settings record', () => {
    expect(SLOT_KEYS).toEqual({ a: 'float.founder.save.a', b: 'float.founder.save.b' });
    expect(META_KEY).toBe('float.founder.save.meta');
    expect([SLOT_KEYS.a, SLOT_KEYS.b, META_KEY]).not.toContain(SETTINGS_KEY);
  });

  it('keeps its format name, version, limits and checksum', () => {
    expect(SAVE_FORMAT).toBe('float.founder.save');
    // Format 2 added merchant onboarding (T29); format 3 packs the body (D40); format 4 added
    // reconciliation breaks (T30); format 5 added pre-arbitration (T31); format 6 added the office move (T32); older saves are migrated (R69).
    expect(SAVE_VERSION).toBe(6);
    expect(PACKED_FROM_VERSION).toBe(3);
    expect(META_VERSION).toBe(1);
    expect(MAX_SAVE_LENGTH).toBe(4 * 1024 * 1024);
    expect(MAX_META_LENGTH).toBe(512);
    // FNV-1a 32-bit over UTF-16 code units.
    expect(checksum('')).toBe('811c9dc5');
    expect(checksum('foobar')).toBe('bf9cf968');
    expect(checksum('£€')).toBe(checksum('£€'));
  });

  it('writes one header line with exactly these keys, in this order, then the state as JSON packed: deflate-raw in URL-safe base64', () => {
    const state = createInitialState(1, PARAMS);
    const raw = serialiseSave(state, { build: 'b', generation: 1 });
    const [line, ...rest] = raw.split('\n');
    expect(rest).toHaveLength(1);
    expect(Object.keys(JSON.parse(line))).toEqual(['format', 'version', 'build', 'generation', 'day', 'checksum']);
    expect(JSON.parse(line)).toMatchObject({ version: 6, checksum: checksum(rest[0]) });
    expect(rest[0]).toMatch(/^[A-Za-z0-9_-]+$/);
    const bytes = Uint8Array.from(atob(rest[0].replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    expect(new TextDecoder().decode(inflateSync(bytes))).toBe(JSON.stringify(state));
  });

  it('reads a v1 header and meta record written by hand, as an older build would have written them', () => {
    // Frozen text: if this stops reading, released saves stop loading.
    const header = '{"format":"float.founder.save","version":1,"build":"params-1.state-1","generation":7,"day":3,"checksum":"0123abcd"}';
    expect(readHeader(`${header}\n{}`)).toEqual({ format: 'float.founder.save', version: 1, build: 'params-1.state-1', generation: 7, day: 3, checksum: '0123abcd' });
    const meta = '{"version":1,"build":"params-1.state-1","generation":7,"current":"b","day":3}';
    expect(parseMeta(meta)).toEqual({ version: 1, build: 'params-1.state-1', generation: 7, current: 'b', day: 3 });
    // A body that does not match its checksum is refused with its version, never thrown; the
    // running format's own reader leaves format 1 to the migrating one.
    expect(readStoredSave(`${header}\n{}`)).toEqual({ ok: false, reason: 'checksum mismatch', version: 1 });
    expect(readSave(`${header}\n{}`)).toMatchObject({ ok: false, reason: 'unsupported version', header: { generation: 7 } });
  });
});
