// Save codes (R66, R67; design: Data changes, Security notes): the game as one line of text the
// player can copy, and paste in another browser or on another device to carry on the same game.
//
//   FOUNDER-SAVE-1.z.<payload>.<checksum>
//
// `1` is the code's format version. `z` says the payload is the save compressed with deflate-raw,
// and `p` that it is not compressed (a browser without CompressionStream writes that). The payload
// is URL-safe base64 of the save exactly as it is stored (serialise.ts: a header line with its own
// version and checksum, then the state), and the checksum is FNV-1a over the payload, so a code cut
// short in copying is caught before anything is unpacked.
//
// A pasted code is untrusted. It is checked in this order, and the first failure is the answer:
// its length, its prefix and version, its form, its checksum, the size it unpacks to (stopped as soon
// as it passes the limit, so a small code cannot unpack into a huge one), the text being UTF-8, the
// save's own header, version and checksum, the full schema of the state, and a trial of a few days'
// play on a copy (validate.ts trialRun). Nothing in it is ever
// run, and the caller changes the current game only when the answer is ok (P10).

import { PARAMS } from '../params/params.ts';
import type { GameState } from '../sim/state.ts';
import { trialRun } from './validate.ts';
import { BUILD_ID, MAX_SAVE_LENGTH, checksum, serialiseSave } from './serialise.ts';
import { readStoredSave } from './migrate.ts';
import { UNREADABLE_PREFIX } from './load.ts';

export const CODE_PREFIX = 'FOUNDER-SAVE-';
export const CODE_VERSION = 1;
/** The longest code accepted, in characters, counting any spaces or line breaks pasted with it. */
export const MAX_CODE_LENGTH = 2 * 1024 * 1024;
/** The most a code may unpack to, in bytes of UTF-8: no more than a stored save may hold. */
export const MAX_UNPACKED_BYTES = MAX_SAVE_LENGTH;

export type CodeMethod = 'z' | 'p';

export type ImportFailure =
  /** Nothing pasted. */
  | 'empty'
  | 'too long'
  /** Not a save code from this game. */
  | 'not a code'
  /** The unreadable-data code the title screen offers (R68): data, not a game. */
  | 'unreadable data'
  /** A code version, or a save version inside it, that this build does not read. */
  | 'unsupported version'
  /** This browser cannot unpack a compressed code. */
  | 'cannot unpack'
  /** Cut short, mistyped or changed: the form, a checksum or the packing is wrong. */
  | 'damaged'
  /** Well formed, but what it holds is not a game this build can load (the schema refused it). */
  | 'invalid';

export type ImportResult = { readonly ok: true; readonly state: GameState } | { readonly ok: false; readonly reason: ImportFailure };

/** What the player is told when a code is refused (R67). */
export const IMPORT_MESSAGES: Readonly<Record<ImportFailure, string>> = Object.freeze({
  empty: 'Paste a save code into the box first.',
  'too long': 'That is too long to be a save code from this game.',
  'not a code': 'That is not a save code from this game.',
  'unreadable data': 'That is a copy of save data that could not be read, not a game that can be loaded.',
  'unsupported version': 'That save code comes from a different version of the game, which this one cannot load.',
  'cannot unpack': 'This browser cannot open that save code. Try it in an up-to-date browser.',
  damaged: 'That save code is damaged or incomplete. Check that you copied all of it.',
  invalid: 'That save code holds something this game cannot load. It may have been changed.',
});

const CODE_FORM = /^([zp])\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/;
const VERSION_FORM = /^(\d{1,6})\./;

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/** The bytes of URL-safe base64 without padding, or null when it is not that. */
export function fromBase64Url(text: string): Uint8Array | null {
  // A length of 1 more than a multiple of 4 is never whole base64.
  if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) return null;
  let binary: string;
  try {
    binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  } catch {
    return null;
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export const canCompress = (): boolean => typeof CompressionStream === 'function';
export const canDecompress = (): boolean => typeof DecompressionStream === 'function';

async function collect(stream: ReadableStream<Uint8Array>, limit: number): Promise<Uint8Array | null> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return (await collect(stream, Number.MAX_SAFE_INTEGER)) as Uint8Array;
}

type Inflated = { readonly ok: true; readonly bytes: Uint8Array } | { readonly ok: false; readonly reason: 'too long' | 'damaged' };

/** Unpacks deflate-raw data, stopping as soon as the output passes `limit` bytes. */
async function inflate(bytes: Uint8Array, limit: number): Promise<Inflated> {
  try {
    const stream = new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const out = await collect(stream, limit);
    return out === null ? { ok: false, reason: 'too long' } : { ok: true, bytes: out };
  } catch {
    return { ok: false, reason: 'damaged' };
  }
}

/**
 * The save code for `state`. Compressed where the browser can compress, unless `method` says
 * otherwise. The save inside is stamped with this build and generation 1: generations count saves
 * in one browser, and the browser that loads the code starts its own count.
 */
export async function exportCode(state: GameState, method: CodeMethod = canCompress() ? 'z' : 'p'): Promise<string> {
  return packCode(serialiseSave(state, { build: BUILD_ID, generation: 1 }), method);
}

/** Wraps saved text (as serialiseSave writes it) in a code. */
export async function packCode(save: string, method: CodeMethod): Promise<string> {
  const raw = new TextEncoder().encode(save);
  const payload = toBase64Url(method === 'z' ? await deflate(raw) : raw);
  return `${CODE_PREFIX}${CODE_VERSION}.${method}.${payload}.${checksum(payload)}`;
}

const fail = (reason: ImportFailure): ImportResult => ({ ok: false, reason });

/** Reads a pasted save code. Never throws; the game is only ever changed by the caller, on ok. */
export async function importCode(input: unknown): Promise<ImportResult> {
  if (typeof input !== 'string') return fail('not a code');
  if (input.length > MAX_CODE_LENGTH) return fail('too long');
  // Copying through chat apps and notes can wrap a long line or add spaces: none are in a code.
  const text = input.replace(/\s+/g, '');
  if (text === '') return fail('empty');
  if (text.startsWith(UNREADABLE_PREFIX)) return fail('unreadable data');
  if (!text.startsWith(CODE_PREFIX)) return fail('not a code');
  const rest = text.slice(CODE_PREFIX.length);
  const version = VERSION_FORM.exec(rest);
  if (version === null) return fail('not a code');
  if (Number(version[1]) !== CODE_VERSION) return fail('unsupported version');
  const form = CODE_FORM.exec(rest.slice(version[0].length));
  if (form === null) return fail('damaged');
  const [, method, payload, sum] = form;
  if (checksum(payload) !== sum) return fail('damaged');
  const packed = fromBase64Url(payload);
  if (packed === null) return fail('damaged');

  let bytes: Uint8Array;
  if (method === 'z') {
    if (!canDecompress()) return fail('cannot unpack');
    const inflated = await inflate(packed, MAX_UNPACKED_BYTES);
    if (!inflated.ok) return fail(inflated.reason);
    bytes = inflated.bytes;
  } else {
    // MAX_CODE_LENGTH characters of base64 hold at most 3/4 as many bytes: under MAX_UNPACKED_BYTES.
    bytes = packed;
  }
  let save: string;
  try {
    save = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return fail('damaged');
  }

  // A save from an older format is migrated, as a stored one is (R69); a newer one is not read.
  const read = readStoredSave(save);
  // A game that passes the schema but that the core cannot play on (records that name records the
  // save does not hold, one listed twice) is refused here, before it can replace the game in play.
  if (read.ok) return trialRun(read.state, PARAMS) === null ? { ok: true, state: read.state } : fail('invalid');
  if (read.reason === 'newer version') return fail('unsupported version');
  // The code's own checksum held, so a save inside that does not read was made that way: not a
  // header, a checksum or JSON that does not match, or a state the schema refuses. (It cannot be too
  // long: its UTF-8 bytes, which are at least as many as its characters, passed MAX_UNPACKED_BYTES.)
  return fail('invalid');
}
