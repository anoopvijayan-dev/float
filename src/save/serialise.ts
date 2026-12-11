// The save format (design: Data changes, Interfaces): a versioned snapshot of the game state with a
// checksum. A save is one line of header (JSON) and, after a newline, the body. In formats 1 and 2
// the body is the game state as JSON; from format 3 it is that JSON packed (pack.ts: deflate-raw in
// URL-safe base64), so a long game stays small in storage (R73, D40). Neither form holds a raw
// newline, so the first newline always ends the header, and the header stays plain JSON, so a build
// from before format 3 still reads a format 3 save's version and leaves it be as newer (R70). The
// checksum is over the body as stored and catches a torn or damaged write; it is not a seal against someone who edits
// the save on purpose, which the full schema of the state (schema/state.ts) is for. What is read
// back is untrusted: nothing in it is ever run as code or inserted as markup (R67). The state is
// compacted as it is written (compact.ts), so a save stays small however long the game runs (R73).

import { PARAMS, PARAMS_VERSION, type Params } from '../params/params.ts';
import { STATE_VERSION, type GameState } from '../sim/state.ts';
import { compactState } from './compact.ts';
import { packBody, unpackBody } from './pack.ts';
import { parseBody, validateState } from './validate.ts';

export const SAVE_FORMAT = 'float.founder.save';
/** The save format's version. A later format migrates from every released one (R69). */
export const SAVE_VERSION = 5;
/** The first format whose body is packed (pack.ts) rather than plain JSON. */
export const PACKED_FROM_VERSION = 3;
/** The build that writes a save: the parameter and state versions it plays under. */
export const BUILD_ID = `params-${PARAMS_VERSION}.state-${STATE_VERSION}`;
/** A stored save longer than this, in characters, is refused unread. */
export const MAX_SAVE_LENGTH = 4 * 1024 * 1024;
/** The most a packed body may unpack to, in bytes of UTF-8: no more than a plain save may hold. */
export const MAX_UNPACKED_LENGTH = MAX_SAVE_LENGTH;

export interface SaveHeader {
  readonly format: typeof SAVE_FORMAT;
  readonly version: number;
  readonly build: string;
  /** Counts saves in this browser: each successful save is one more than the last (R72 builds on it). */
  readonly generation: number;
  /** The business day the game was saved on. */
  readonly day: number;
  /** FNV-1a 32-bit over the body as stored (packed, from format 3), as 8 lowercase hex digits. */
  readonly checksum: string;
}

const HEADER_KEYS = ['format', 'version', 'build', 'generation', 'day', 'checksum'] as const;

/** FNV-1a, 32 bits, over the string's UTF-16 code units: 8 lowercase hex digits. */
export function checksum(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export interface SaveStamp {
  readonly build: string;
  readonly generation: number;
}

/** The text stored for `state`, compacted under the parameters it is played with, its body packed. */
export function serialiseSave(state: GameState, stamp: SaveStamp, params: Params = PARAMS): string {
  const body = packBody(JSON.stringify(compactState(state, params)));
  const header: SaveHeader = {
    format: SAVE_FORMAT,
    version: SAVE_VERSION,
    build: stamp.build,
    generation: stamp.generation,
    day: state.clock.day,
    checksum: checksum(body),
  };
  return `${JSON.stringify(header)}\n${body}`;
}

export type ReadFailure = 'missing' | 'too long' | 'not a save' | 'unsupported version' | 'checksum mismatch' | 'damaged body' | 'wrong shape';

export type ReadResult =
  | { readonly ok: true; readonly header: SaveHeader; readonly state: GameState }
  | { readonly ok: false; readonly reason: ReadFailure; readonly header: SaveHeader | null };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function hasExactly(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every((k) => Object.hasOwn(value, k));
}

const isCount = (v: unknown, min: number): v is number => Number.isSafeInteger(v) && (v as number) >= min;

function parseHeader(line: string): SaveHeader | null {
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    return null;
  }
  if (!isPlainObject(value) || !hasExactly(value, HEADER_KEYS)) return null;
  const { format, version, build, generation, day, checksum: sum } = value;
  if (format !== SAVE_FORMAT || !isCount(version, 1) || typeof build !== 'string' || build.length > 64) return null;
  if (!isCount(generation, 1) || !isCount(day, 1) || typeof sum !== 'string' || !/^[0-9a-f]{8}$/.test(sum)) return null;
  return value as unknown as SaveHeader;
}

/** The header of a stored save, read without the body: null when there is none it can read. */
export function readHeader(raw: string | null): SaveHeader | null {
  if (raw === null || raw.length > MAX_SAVE_LENGTH) return null;
  const at = raw.indexOf('\n');
  return at < 0 ? null : parseHeader(raw.slice(0, at));
}

/**
 * The JSON text of a body stored in format `version`: as it is for a plain format, unpacked for a
 * packed one. Null when a packed body does not unpack (damaged, or past MAX_UNPACKED_LENGTH).
 */
export function bodyText(body: string, version: number): string | null {
  return version < PACKED_FROM_VERSION ? body : unpackBody(body, MAX_UNPACKED_LENGTH);
}

/** Reads a stored save in the running format. Never throws: anything it cannot read gives the reason. */
export function readSave(raw: string | null): ReadResult {
  if (raw === null) return { ok: false, reason: 'missing', header: null };
  if (raw.length > MAX_SAVE_LENGTH) return { ok: false, reason: 'too long', header: null };
  const at = raw.indexOf('\n');
  const header = at < 0 ? null : parseHeader(raw.slice(0, at));
  if (header === null) return { ok: false, reason: 'not a save', header: null };
  if (header.version !== SAVE_VERSION) return { ok: false, reason: 'unsupported version', header };
  const body = raw.slice(at + 1);
  if (checksum(body) !== header.checksum) return { ok: false, reason: 'checksum mismatch', header };
  const text = bodyText(body, header.version);
  if (text === null) return { ok: false, reason: 'damaged body', header };
  const parsed = parseBody(text);
  if (!parsed.ok) return { ok: false, reason: 'damaged body', header };
  // The full schema (T24): unknown and prototype keys, missing fields and wrong kinds are all refused.
  const valid = validateState(parsed.value);
  if (!valid.ok || valid.state.clock.day !== header.day) return { ok: false, reason: 'wrong shape', header };
  return { ok: true, header, state: valid.state };
}
