// Save codes (T24; R66, R67): the game as one line of text to copy, and a pasted code read back in
// another browser. Every check a pasted code goes through refuses with its own reason, at its
// boundary, and the code carries the game exactly.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import {
  CODE_PREFIX,
  CODE_VERSION,
  IMPORT_MESSAGES,
  MAX_CODE_LENGTH,
  MAX_UNPACKED_BYTES,
  exportCode,
  fromBase64Url,
  importCode,
  packCode,
  toBase64Url,
  type ImportFailure,
} from '../../src/save/code.ts';
import { unreadableCode } from '../../src/save/load.ts';
import { packBody, unpackBody } from '../../src/save/pack.ts';
import { compactState } from '../../src/save/compact.ts';
import { BUILD_ID, MAX_SAVE_LENGTH, SAVE_FORMAT, SAVE_VERSION, checksum, readSave, serialiseSave } from '../../src/save/serialise.ts';
import { applyCommand } from '../../src/sim/core.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { play } from '../bot/player.ts';

const fresh = (seed = 7): GameState => createInitialState(seed, PARAMS);
const named = (name: string, seed = 7): GameState => applyCommand(fresh(seed), { id: 'n-1', type: 'setCompanyName', payload: { name } }, PARAMS).state;

/** A code with the given method, payload and checksum, put together by hand. */
const assemble = (method: string, payload: string, sum = checksum(payload), version: number | string = CODE_VERSION) => `${CODE_PREFIX}${version}.${method}.${payload}.${sum}`;

async function deflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function refused(input: unknown): Promise<ImportFailure | 'ok'> {
  const result = await importCode(input);
  return result.ok ? 'ok' : result.reason;
}

describe('exportCode', () => {
  it('is a versioned prefix, the method, URL-safe base64 and the checksum of that base64', async () => {
    const code = await exportCode(fresh());
    expect(code).toMatch(/^FOUNDER-SAVE-1\.z\.[A-Za-z0-9_-]+\.[0-9a-f]{8}$/);
    const [, , payload, sum] = code.slice(CODE_PREFIX.length).split('.');
    expect(sum).toBe(checksum(payload));
    expect(CODE_PREFIX).toBe('FOUNDER-SAVE-');
    expect(CODE_VERSION).toBe(1);
  });

  it('wraps the save exactly as it is stored, stamped with this build and generation 1', async () => {
    const state = named('Acme Pay');
    const code = await exportCode(state, 'p');
    const payload = code.split('.')[2];
    const text = new TextDecoder().decode(fromBase64Url(payload) as Uint8Array);
    expect(text).toBe(serialiseSave(state, { build: BUILD_ID, generation: 1 }));
  });

  it('compresses: a played game\'s code is far shorter than its save', async () => {
    const { state } = play(3, 'diligent', PARAMS, 10);
    // The stored save is packed already (format 3); the code is far shorter than the game's plain JSON, and no longer than the stored save allows.
    const save = serialiseSave(state, { build: BUILD_ID, generation: 1 });
    const plain = JSON.stringify(compactState(state, PARAMS)).length;
    const code = await exportCode(state);
    expect(code.length * 3).toBeLessThan(plain);
    expect(code.length).toBeLessThan(save.length * 1.5);
  });

  it('uses deflate where the browser can, and plain base64 where it cannot', async () => {
    expect((await exportCode(fresh())).split('.')[1]).toBe('z');
    const saved = globalThis.CompressionStream;
    try {
      // @ts-expect-error: a browser without CompressionStream.
      delete globalThis.CompressionStream;
      expect((await exportCode(fresh())).split('.')[1]).toBe('p');
    } finally {
      globalThis.CompressionStream = saved;
    }
  });
});

describe('importCode reads back the same game (R66)', () => {
  it('for a new game and for played games, either method', async () => {
    const states = [fresh(), named('Café £ 🚀 Ltd'), play(1, 'diligent', PARAMS, 12).state, play(2, 'prompted', PARAMS, 8).state];
    for (const state of states) {
      for (const method of ['z', 'p'] as const) {
        const result = await importCode(await exportCode(state, method));
        expect(result.ok).toBe(true);
        if (result.ok) expect(result.state).toStrictEqual(state);
      }
    }
  });

  it('with spaces and line breaks pasted into it', async () => {
    const state = named('Acme Pay');
    const code = await exportCode(state);
    const wrapped = `  \n${code.match(/.{1,40}/g)?.join('\n')}\t \r\n`;
    const result = await importCode(wrapped);
    expect(result).toEqual({ ok: true, state });
  });
});

describe('importCode refuses, with the reason', () => {
  it('what is not text', async () => {
    for (const input of [undefined, null, 42, {}, ['FOUNDER-SAVE-1']]) expect(await refused(input)).toBe('not a code');
  });

  it('nothing, or only spaces', async () => {
    expect(await refused('')).toBe('empty');
    expect(await refused(' \n\t ')).toBe('empty');
  });

  it('longer than the limit, counting spaces; at the limit it is read', async () => {
    expect(MAX_CODE_LENGTH).toBe(2 * 1024 * 1024);
    expect(await refused('x'.repeat(MAX_CODE_LENGTH + 1))).toBe('too long');
    expect(await refused(' '.repeat(MAX_CODE_LENGTH + 1))).toBe('too long');
    expect(await refused('x'.repeat(MAX_CODE_LENGTH))).toBe('not a code');
    const code = await exportCode(fresh());
    expect(await refused(code + ' '.repeat(MAX_CODE_LENGTH - code.length))).toBe('ok');
    expect(await refused(code + ' '.repeat(MAX_CODE_LENGTH - code.length + 1))).toBe('too long');
  });

  it('text that is not a code from this game', async () => {
    for (const input of ['hello', 'founder-save-1.z.AAAA.811c9dc5', 'FOUNDER-SAVE', 'FOUNDER-SAVE-', 'FOUNDER-SAVE-x.z.AAAA.811c9dc5', 'FOUNDER-SAVE-1', 'FOUNDER-SAVE-1234567.z.A.00000000']) {
      expect(await refused(input)).toBe('not a code');
    }
  });

  it('the unreadable-data code the title screen offers, which is data and not a game', async () => {
    const code = unreadableCode({ meta: null, a: 'garbage', b: null });
    expect(await refused(code)).toBe('unreadable data');
  });

  it('a code version this build does not read', async () => {
    const code = await exportCode(fresh());
    for (const version of [0, 2, 10, 999999]) expect(await refused(code.replace(`${CODE_PREFIX}1.`, `${CODE_PREFIX}${version}.`))).toBe('unsupported version');
    expect(await refused(code.replace(`${CODE_PREFIX}1.`, `${CODE_PREFIX}01.`))).toBe('ok');
  });

  it('a save version inside it that this build does not read', async () => {
    const save = serialiseSave(fresh(), { build: 'b', generation: 1 }).replace(`"version":${SAVE_VERSION},`, `"version":${SAVE_VERSION + 1},`);
    expect(await refused(await packCode(save, 'z'))).toBe('unsupported version');
  });

  it('a code cut short, added to or mistyped', async () => {
    const code = await exportCode(play(4, 'diligent', PARAMS, 6).state);
    expect(await refused(code.slice(0, -1))).toBe('damaged');
    expect(await refused(code.slice(0, code.length - 9))).toBe('damaged');
    expect(await refused(code + 'a')).toBe('damaged');
    const at = code.indexOf('.z.') + 10;
    const swapped = code.slice(0, at) + (code[at] === 'A' ? 'B' : 'A') + code.slice(at + 1);
    expect(await refused(swapped)).toBe('damaged');
    expect(await refused(code.replace('.z.', '.q.'))).toBe('damaged');
    expect(await refused(code.replace('.z.', '.p.'))).not.toBe('ok');
    const last = code.at(-1) === '0' ? '1' : '0';
    expect(await refused(code.slice(0, -1) + last)).toBe('damaged');
    expect(await refused(code.slice(0, -8) + code.slice(-8).toUpperCase().replace(/[0-9]/g, 'A'))).toBe('damaged');
  });

  it('a payload that is not base64, even with a checksum that matches it', async () => {
    // One more than a multiple of 4 characters is never whole base64.
    expect(await refused(assemble('p', 'AAAAA'))).toBe('damaged');
    expect(await refused(assemble('p', ''))).toBe('damaged');
  });

  it('a payload that does not unpack, or does not unpack to UTF-8', async () => {
    expect(await refused(assemble('z', toBase64Url(new Uint8Array([0xff, 0xfe, 0x01, 0x02]))))).toBe('damaged');
    expect(await refused(assemble('p', toBase64Url(new Uint8Array([0x7b, 0xff, 0x7d]))))).toBe('damaged');
    expect(await refused(assemble('z', toBase64Url(await deflateRaw(new Uint8Array([0xc3, 0x28])))))).toBe('damaged');
  });

  it('a small code that unpacks to more than the limit, stopped at the limit; at the limit it is read on', async () => {
    expect(MAX_UNPACKED_BYTES).toBe(MAX_SAVE_LENGTH);
    // The plain method cannot get that far: the code's length limit comes first.
    expect((MAX_CODE_LENGTH * 3) / 4).toBeLessThan(MAX_UNPACKED_BYTES);
    const over = assemble('z', toBase64Url(await deflateRaw(new Uint8Array(MAX_UNPACKED_BYTES + 1).fill(0x20))));
    expect(over.length).toBeLessThan(20_000);
    expect(await refused(over)).toBe('too long');
    const at = assemble('z', toBase64Url(await deflateRaw(new Uint8Array(MAX_UNPACKED_BYTES).fill(0x20))));
    expect(await refused(at)).toBe('invalid');
  });

  it('a well-formed code holding something that is not a save of this game', async () => {
    const good = serialiseSave(fresh(), { build: 'b', generation: 1 });
    const [header, body] = [good.slice(0, good.indexOf('\n')), good.slice(good.indexOf('\n') + 1)];
    const cases = [
      'not a save at all',
      // The save's own checksum does not match its body.
      `${header}\n${packBody((unpackBody(body, MAX_SAVE_LENGTH) as string).replace('"seed":7', '"seed":8'))}`,
      // Its header's day is not the state's.
      good.replace('"day":1,', '"day":2,'),
    ];
    for (const save of cases) expect(await refused(await packCode(save, 'z'))).toBe('invalid');
  });

  it('a save whose state the schema refuses: an unknown key, a prototype key, a wrong value', async () => {
    const craft = (body: string) => `${JSON.stringify({ format: SAVE_FORMAT, version: 1, build: 'b', generation: 1, day: 1, checksum: checksum(body) })}\n${body}`;
    const body = JSON.stringify(fresh());
    const bodies = [
      body.replace('{"stateVersion"', '{"extra":1,"stateVersion"'),
      body.replace('{"stateVersion"', '{"__proto__":{"polluted":true},"stateVersion"'),
      body.replace('"companyName":""', '"companyName":"<script>alert(1)</script>                        "'),
      body.replace('"seed":7', '"seed":7.5'),
    ];
    for (const b of bodies) {
      expect(readSave(craft(b)).ok).toBe(false);
      expect(await refused(await packCode(craft(b), 'z'))).toBe('invalid');
      expect(await refused(await packCode(craft(b), 'p'))).toBe('invalid');
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('a compressed code in a browser that cannot unpack one', async () => {
    const code = await exportCode(fresh(), 'z');
    const saved = globalThis.DecompressionStream;
    try {
      // @ts-expect-error: a browser without DecompressionStream.
      delete globalThis.DecompressionStream;
      expect(await refused(code)).toBe('cannot unpack');
      expect(await refused(await exportCode(fresh(), 'p'))).toBe('ok');
    } finally {
      globalThis.DecompressionStream = saved;
    }
  });
});

describe('the messages (R67)', () => {
  it('are plain sentences, one for every reason', () => {
    const reasons: ImportFailure[] = ['empty', 'too long', 'not a code', 'unreadable data', 'unsupported version', 'cannot unpack', 'damaged', 'invalid'];
    expect(Object.keys(IMPORT_MESSAGES).sort()).toEqual([...reasons].sort());
    for (const reason of reasons) expect(IMPORT_MESSAGES[reason]).toMatch(/^[A-Z][^<>{}]*\.$/);
    expect(new Set(Object.values(IMPORT_MESSAGES)).size).toBe(reasons.length);
  });
});

describe('URL-safe base64', () => {
  it('round-trips every byte value, without padding or + and /', () => {
    for (let n = 0; n < 8; n++) {
      const bytes = new Uint8Array(256 + n).map((_, i) => (i * 7 + n) & 0xff);
      const text = toBase64Url(bytes);
      expect(text).toMatch(/^[A-Za-z0-9_-]*$/);
      expect(fromBase64Url(text)).toEqual(bytes);
    }
  });

  it('refuses what is not', () => {
    expect(fromBase64Url('ab+c')).toBeNull();
    expect(fromBase64Url('ab=c')).toBeNull();
    expect(fromBase64Url('abcde')).toBeNull();
    expect(fromBase64Url('abcd')).toEqual(new Uint8Array([0x69, 0xb7, 0x1d]));
    expect(fromBase64Url('')).toEqual(new Uint8Array([]));
  });
});
