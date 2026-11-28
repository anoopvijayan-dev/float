// Generates the model notes page at docs/notes/ (R15, R59, P12): the hand-written prose in
// site/notes/index.html, with its placeholders filled from the parameter file the simulation reads.
// Every parameter must have a note here, and every note a parameter, or the build fails, so the page
// can never show a value the game does not use. The page carries the site's CSP and, before launch,
// noindex like the preview it belongs to (R77, R80). Called by scripts/build.ts.

import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Flags } from '../src/params/flags.ts';
import type { Params } from '../src/params/params.ts';
import { formatClockTime, formatMoney } from '../src/ui/format.ts';
import { formatCompression, formatRealDuration, timeCompressionText } from '../src/ui/notice.ts';
import { CSP } from './csp.ts';

const SOURCE_DIR = resolve(import.meta.dirname, '..', 'site', 'notes');
export const NOTES_TEMPLATE = join(SOURCE_DIR, 'index.html');
const NOTES_CSS = 'notes.css';
const GAME_ICON = resolve(import.meta.dirname, '..', 'src', 'icon.svg');
export const NOTES_DIR = 'notes';

interface ParamNote {
  readonly name: string;
  readonly show: (value: unknown) => string;
  readonly standsFor: string;
  readonly simplified: string;
}

const CURRENCY_NAMES: Record<string, string> = { GBP: 'GBP (pounds sterling)' };

function whole(value: unknown, path: string): number {
  if (!Number.isSafeInteger(value)) throw new Error(`Parameter ${path} must be a whole number (got ${String(value)})`);
  return value as number;
}

/** One note per simulation parameter, in the order the page lists them. */
const NOTES: Readonly<Record<string, ParamNote>> = {
  'clock.openMinute': {
    name: 'Business day opens',
    show: (v) => formatClockTime(whole(v, 'clock.openMinute')),
    standsFor: 'The start of a working day at a payments company.',
    simplified: 'Every game day is a business day: no weekends or bank holidays.',
  },
  'clock.cutoffMinute': {
    name: 'Settlement cutoff, end of the business day',
    show: (v) => formatClockTime(whole(v, 'clock.cutoffMinute')),
    standsFor: 'The daily cutoff for sending the settlement batch to the card network.',
    simplified: 'One cutoff and one batch a day; the business day ends at the cutoff.',
  },
  'clock.realMsPerBusinessDay': {
    name: 'Length of a business day',
    show: (v) => formatRealDuration(whole(v, 'clock.realMsPerBusinessDay')),
    standsFor: 'A working day of eight hours.',
    simplified: 'The day runs at one fixed speed, and stops while the game is paused or hidden.',
  },
  'clock.compressionDaysPerGameDay': {
    name: 'Time compression of windows, deadlines, holds and monitoring',
    show: (v) => formatCompression(whole(v, 'clock.compressionDaysPerGameDay')),
    standsFor: 'Chargeback windows and evidence deadlines of weeks to months, reserve holds of months, and monthly monitoring.',
    simplified: 'One factor compresses them all alike; the working day itself is not compressed.',
  },
  'money.currency': {
    name: 'Currency',
    show: (v) => {
      const name = CURRENCY_NAMES[String(v)];
      if (name === undefined) throw new Error(`Unsupported currency ${String(v)}`);
      return name;
    },
    standsFor: 'A UK processor settling in sterling.',
    simplified: 'One currency: no foreign exchange. Amounts are whole pence, rounded half-up once per posting.',
  },
  'money.startingCashPence': {
    name: 'Founder’s starting cash',
    show: (v) => formatMoney(whole(v, 'money.startingCashPence')),
    standsFor: 'The founder’s own money put in at the start.',
    simplified: 'No outside funding; a founder loan covers shortfalls before the first hire.',
  },
};

export interface ParamRow {
  readonly path: string;
  readonly name: string;
  readonly value: string;
  readonly standsFor: string;
  readonly simplified: string;
}

/** Dotted paths of every leaf value in the parameter file, except its version. */
function leafPaths(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, inner]) => {
    if (prefix === '' && key === 'version') return [];
    return leafPaths(inner, prefix === '' ? key : `${prefix}.${key}`);
  });
}

function valueAt(params: Params, path: string): unknown {
  return path.split('.').reduce<unknown>((at, key) => (at as Record<string, unknown>)[key], params);
}

/** The parameter table's rows. Throws when a parameter has no note or a note has no parameter. */
export function paramRows(params: Params): ParamRow[] {
  const paths = new Set(leafPaths(params));
  for (const path of paths) if (!(path in NOTES)) throw new Error(`No model note for parameter ${path}`);
  return Object.entries(NOTES).map(([path, note]) => {
    if (!paths.has(path)) throw new Error(`Parameter ${path} has a model note but is not in the parameter file`);
    return { path, name: note.name, value: note.show(valueAt(params, path)), standsFor: note.standsFor, simplified: note.simplified };
  });
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function paramTable(params: Params): string {
  const rows = paramRows(params).map(
    (r) =>
      `<tr><th scope="row">${escapeHtml(r.name)}</th><td data-label="Value">${escapeHtml(r.value)}</td>` +
      `<td data-label="Stands for">${escapeHtml(r.standsFor)}</td><td data-label="Simplified">${escapeHtml(r.simplified)}</td></tr>`,
  );
  return [
    '<table class="params">',
    '<thead><tr><th scope="col">Parameter</th><th scope="col">Value</th><th scope="col">Stands for</th><th scope="col">Simplified or left out</th></tr></thead>',
    `<tbody>\n${rows.join('\n')}\n</tbody>`,
    '</table>',
  ].join('\n');
}

function fill(html: string, name: string, content: string): string {
  const placeholder = `<!-- notes:${name} -->`;
  if (!html.includes(placeholder)) throw new Error(`The notes template has no ${placeholder} placeholder`);
  return html.split(placeholder).join(content);
}

/** The notes page for these parameters and flags, from the template's prose. */
export function renderNotes(params: Params, template: string, flags: Flags): string {
  const charset = /<meta\s+charset=[^>]*>/i.exec(template);
  if (charset === null) throw new Error('The notes template needs <meta charset> first in <head>');
  const metas = [`<meta http-equiv="Content-Security-Policy" content="${CSP}">`, ...(flags.launch ? [] : ['<meta name="robots" content="noindex, nofollow">'])];
  const at = charset.index + charset[0].length;
  let html = `${template.slice(0, at)}\n${metas.join('\n')}${template.slice(at)}`;
  // The table first: it checks every value is whole, so a bad parameter fails with its name.
  const table = paramTable(params);
  html = fill(html, 'time', escapeHtml(timeCompressionText(params)));
  html = fill(html, 'params', table);
  html = fill(html, 'version', `Parameter file version ${whole(params.version, 'version')}.`);
  // The game is at /play/ before launch and at the root after it (R80).
  html = fill(html, 'back', `<a href="${flags.launch ? '../' : '../play/'}">Back to the game</a>`);
  return html;
}

/** Writes docs/notes/ afresh (page and stylesheet) and returns the page's path. */
export function writeNotes(docsDir: string, params: Params, flags: Flags): string {
  const dir = join(docsDir, NOTES_DIR);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const page = join(dir, 'index.html');
  writeFileSync(page, renderNotes(params, readFileSync(NOTES_TEMPLATE, 'utf8'), flags));
  copyFileSync(join(SOURCE_DIR, NOTES_CSS), join(dir, NOTES_CSS));
  // The game's own icon, so the browser never asks the host for a missing /favicon.ico.
  copyFileSync(GAME_ICON, join(dir, 'icon.svg'));
  return page;
}
