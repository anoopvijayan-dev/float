// Save versioning (R69, R70, P9; design: Migration, Failure modes). Every save carries its format's
// version in its header. A save from an older format is brought forward one version at a time by a
// chain of migrations, in memory, on a parsed copy of its body: the stored text is never changed,
// and nothing is written until the game next saves, which goes to the other slot (slots.ts), so the
// original stays in storage until the migrated save has been written. A save from a newer format
// (a newer build, then a rollback) is never read past its version, so it is never changed.
//
// Each release keeps a migration from every earlier released format to the next. Format 1 is the
// first released format; format 2 added merchant onboarding (R42), so a build from before it reads
// a format 2 save as newer and leaves it be (R70) rather than as damaged. Format 3 packs the body
// (pack.ts; R73, D40): the state inside is the same as format 2's, so its migration changes nothing
// in it, and the body is unpacked before any migration runs. Format 4 added reconciliation breaks
// (R34): a format 3 game has none and keeps none, read as breaks off until the build's flag switches
// them on (recon.ts). Format 5 added pre-arbitration (R29): a format 4 game has no case and keeps
// none, read as pre-arbitration off until the build's flag switches it on (prearb.ts). Format 6 added
// the office move (R56): a format 5 game has no office, read as the move off with nothing offered
// until the build's flag switches it on (milestone.ts). A migration takes the body of
// one version as plain parsed JSON and returns the body of the next; it may throw, and a migration
// that throws, or a body that does not then match the running build's schema, fails the read as a
// whole, so a half-migrated game is never loaded.

import { MAX_SAVE_LENGTH, SAVE_FORMAT, SAVE_VERSION, bodyText, checksum, readHeader, type ReadFailure, type SaveHeader } from './serialise.ts';
import { parseBody, validateState } from './validate.ts';
import type { GameState } from '../sim/state.ts';

/** Brings a save body from format `from` to format `from + 1`. */
export interface Migration {
  readonly from: number;
  readonly migrate: (body: unknown) => unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Format 1 to 2: onboarding added `onboarding` to the state. A format 1 game has none and keeps
 * none: the game reads its absence as onboarding on with nothing applied yet (onboardingOf), so
 * only the state version changes.
 */
const addOnboarding: Migration = {
  from: 1,
  migrate: (body) => {
    if (!isRecord(body) || body.stateVersion !== 1) throw new Error('not a format 1 game state');
    if (Object.hasOwn(body, 'onboarding')) throw new Error('format 1 has no onboarding');
    return { ...body, stateVersion: 2 };
  },
};

/**
 * Format 2 to 3: format 3 stores the body packed (pack.ts), unpacked before migrations run. The
 * game state inside is format 2's (state version 2), so it passes through unchanged.
 */
const packBodies: Migration = {
  from: 2,
  migrate: (body) => {
    if (!isRecord(body) || body.stateVersion !== 2) throw new Error('not a format 2 game state');
    return body;
  },
};

/**
 * Format 3 to 4: reconciliation breaks added `recon` to the state, and the fields that record them
 * (a held payout, a decision run over a break, an incident paid over one). A format 3 game has none
 * of them and keeps none: the game reads the absent `recon` as breaks off with none found yet
 * (reconOf), so only the state version changes.
 */
const addRecon: Migration = {
  from: 3,
  migrate: (body) => {
    if (!isRecord(body) || body.stateVersion !== 2) throw new Error('not a format 3 game state');
    if (Object.hasOwn(body, 'recon')) throw new Error('format 3 has no reconciliation');
    return { ...body, stateVersion: 3 };
  },
};

/**
 * Format 4 to 5: pre-arbitration added `prearb` to the state and a case to a won chargeback. A
 * format 4 game has none of them and keeps none: the game reads the absent `prearb` as
 * pre-arbitration off with no case opened yet (prearbOf), so only the state version changes.
 */
const addPrearb: Migration = {
  from: 4,
  migrate: (body) => {
    if (!isRecord(body) || body.stateVersion !== 3) throw new Error('not a format 4 game state');
    if (Object.hasOwn(body, 'prearb')) throw new Error('format 4 has no pre-arbitration');
    return { ...body, stateVersion: 4 };
  },
};

/**
 * Format 5 to 6: the office move added `office` to the state. A format 5 game has none and keeps
 * none: the game reads the absent `office` as the move off with nothing offered (officeOf), so only
 * the state version changes.
 */
const addOffice: Migration = {
  from: 5,
  migrate: (body) => {
    if (!isRecord(body) || body.stateVersion !== 4) throw new Error('not a format 5 game state');
    if (Object.hasOwn(body, 'office')) throw new Error('format 5 has no office');
    return { ...body, stateVersion: 5 };
  },
};

/** The migrations from each released format to the next, oldest first. */
export const MIGRATIONS: readonly Migration[] = Object.freeze([addOnboarding, packBodies, addRecon, addPrearb, addOffice]);

/** The format a build writes, and how it reads every older one. */
export interface Versioning {
  readonly version: number;
  readonly chain: readonly Migration[];
}

export const CURRENT_VERSIONING: Versioning = Object.freeze({ version: SAVE_VERSION, chain: MIGRATIONS });

/**
 * What is wrong with a chain, or null when it is whole: exactly one migration from each format
 * 1 to `version - 1`, in order, and none from `version` or beyond.
 */
export function chainProblem(versioning: Versioning): string | null {
  const { version, chain } = versioning;
  if (!Number.isSafeInteger(version) || version < 1) return `version ${version} is not a format`;
  if (chain.length !== version - 1) return `${chain.length} migrations for format ${version}: expected ${version - 1}`;
  for (let i = 0; i < chain.length; i++) if (chain[i].from !== i + 1) return `migration ${i} is from ${chain[i].from}: expected ${i + 1}`;
  return null;
}

export type MigrateResult = { readonly ok: true; readonly body: unknown } | { readonly ok: false; readonly problem: string };

/**
 * Runs the chain on `body`, read as format `from`, up to `versioning.version`. The caller passes a
 * body it has just parsed, so the stored text is untouched whatever a migration does. Never throws.
 */
export function migrateBody(body: unknown, from: number, versioning: Versioning = CURRENT_VERSIONING): MigrateResult {
  const broken = chainProblem(versioning);
  if (broken !== null) return { ok: false, problem: broken };
  if (!Number.isSafeInteger(from) || from < 1) return { ok: false, problem: `format ${from} is not a format` };
  if (from > versioning.version) return { ok: false, problem: `format ${from} is newer than ${versioning.version}` };
  let current = body;
  for (let v = from; v < versioning.version; v++) {
    try {
      current = versioning.chain[v - 1].migrate(current);
    } catch (error) {
      return { ok: false, problem: `migration from format ${v} failed: ${error instanceof Error ? error.message : String(error)}` };
    }
  }
  return { ok: true, body: current };
}

/**
 * The format version stored text says it was written in, read as loosely as can be: the first line
 * as JSON with this game's save format and a whole version, whatever else a newer header holds.
 * Null when the text does not say. Used only to tell a newer save from data that cannot be read.
 */
export function statedVersion(raw: string | null): number | null {
  // Not refused for the whole text's length: a newer build may allow longer saves than this one, and
  // its save must still be told apart, or the first save here would write over it (R70). Only the
  // first line is looked at, and only up to 4,096 characters of it.
  if (raw === null) return null;
  const at = raw.indexOf('\n');
  if ((at < 0 ? raw.length : at) > 4096) return null;
  const line = at < 0 ? raw : raw.slice(0, at);
  try {
    const value: unknown = JSON.parse(line);
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
    const { format, version } = value as Record<string, unknown>;
    return format === SAVE_FORMAT && Number.isSafeInteger(version) && (version as number) >= 1 ? (version as number) : null;
  } catch {
    return null;
  }
}

export type StoredFailure = ReadFailure | 'newer version' | 'migration failed';

export type StoredRead =
  | {
      readonly ok: true;
      readonly header: SaveHeader;
      readonly state: GameState;
      /** The older format the save was migrated from, or null when it was written in the running one. */
      readonly migratedFrom: number | null;
    }
  | { readonly ok: false; readonly reason: StoredFailure; readonly version: number | null };

/**
 * Reads a stored save of any format up to the running one, migrating an older one in memory. Checks
 * as serialise.ts readSave does, in the same order: length, header, version, checksum over the body
 * as stored, JSON without prototype keys, then (after any migration) the full schema of the state
 * and the header's day. Never throws, and never changes `raw`.
 */
export function readStoredSave(raw: string | null, versioning: Versioning = CURRENT_VERSIONING): StoredRead {
  if (raw === null) return { ok: false, reason: 'missing', version: null };
  if (raw.length > MAX_SAVE_LENGTH) return { ok: false, reason: 'too long', version: null };
  const stated = statedVersion(raw);
  // A newer build may write a header this one cannot parse: its version alone says to leave it be.
  if (stated !== null && stated > versioning.version) return { ok: false, reason: 'newer version', version: stated };
  const header = readHeader(raw);
  if (header === null) return { ok: false, reason: 'not a save', version: stated };
  const body = raw.slice(raw.indexOf('\n') + 1);
  if (checksum(body) !== header.checksum) return { ok: false, reason: 'checksum mismatch', version: header.version };
  const text = bodyText(body, header.version);
  if (text === null) return { ok: false, reason: 'damaged body', version: header.version };
  const parsed = parseBody(text);
  if (!parsed.ok) return { ok: false, reason: 'damaged body', version: header.version };
  const migrated = migrateBody(parsed.value, header.version, versioning);
  if (!migrated.ok) return { ok: false, reason: 'migration failed', version: header.version };
  const valid = validateState(migrated.body);
  if (!valid.ok || valid.state.clock.day !== header.day) return { ok: false, reason: 'wrong shape', version: header.version };
  return { ok: true, header, state: valid.state, migratedFrom: header.version === versioning.version ? null : header.version };
}
