// P12 over every parameter: for any value in the parameter file the simulation reads, the model notes
// page shows that value, in the row that covers it, and follows it when it changes. Checked by
// walking the parameter file itself (not the notes' own list), so a parameter the page forgot, or a
// row that prints fixed text instead of reading its value, fails here:
// - each leaf value appears in its row in one of the game's own display formats (whole number,
//   money, percentage from basis points, clock time, real duration, text), read independently;
//   One shape is by omission: the evidence weights list, under each chargeback reason, only the
//   evidence that adds to the win chance, so a weight of 0 is checked as that evidence being absent
//   from that reason's list;
// - changing any one numeric leaf changes its row's value, and no other row's.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NOTES_TEMPLATE, paramRows, renderNotes, type ParamRow } from '../../scripts/build-notes.ts';
import { DEFAULT_FLAGS } from '../../src/params/flags.ts';
import { PARAMS, type ChargebackReason, type EvidenceKind, type Params } from '../../src/params/params.ts';
import { EVIDENCE_LABELS, REASON_LABELS } from '../../src/sim/disputes.ts';

const template = readFileSync(NOTES_TEMPLATE, 'utf8');

/** Every leaf of the parameter file but its version, as a dotted path and its value. */
function leaves(value: unknown, prefix = ''): [string, unknown][] {
  if (typeof value !== 'object' || value === null) return [[prefix, value]];
  return Object.entries(value).flatMap(([key, inner]) => (prefix === '' && key === 'version' ? [] : leaves(inner, prefix === '' ? key : `${prefix}.${key}`)));
}

/** The row covering `path`: its own, or the nearest group's above it. */
function rowFor(rows: readonly ParamRow[], path: string): ParamRow | undefined {
  for (let at = path; at !== ''; at = at.includes('.') ? at.slice(0, at.lastIndexOf('.')) : '') {
    const row = rows.find((r) => r.path === at);
    if (row !== undefined) return row;
  }
  return undefined;
}

// Independent formatters: the shapes a value can take on the page.
const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const money = (p: number) => `£${grouped(Math.floor(p / 100))}.${String(p % 100).padStart(2, '0')}`;
const percent = (bps: number) => `${grouped(Math.floor(bps / 100))}.${String(bps % 100).padStart(2, '0')}%`;
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function duration(ms: number): string {
  if (ms % 60_000 === 0) return `${grouped(ms / 60_000)} real minute`;
  if (ms % 1_000 === 0) return `${grouped(ms / 1_000)} real second`;
  return `${grouped(ms)} real millisecond`;
}

/** Whether `shown` carries `value` as a whole token in one of the page's formats. */
function carries(shown: string, value: unknown): boolean {
  if (typeof value === 'string') return shown.includes(value);
  if (typeof value !== 'number') return false;
  const forms = [grouped(value), money(value), percent(value), clock(value), duration(value)];
  // A whole token: not part of a longer number (so 5 is not found inside 50 or 0.05%).
  return forms.some((f) => new RegExp(`(^|[^0-9.,£])${f.replace(/[.*+?^${}()|[\]\\£]/g, '\\$&')}(?![0-9]|[.,][0-9])`).test(shown));
}

function withLeaf(path: string, value: unknown): Params {
  const copy = structuredClone(PARAMS) as unknown as Record<string, unknown>;
  const keys = path.split('.');
  let at = copy;
  for (const key of keys.slice(0, -1)) at = at[key] as Record<string, unknown>;
  at[keys[keys.length - 1]] = value;
  return copy as unknown as Params;
}

const rows = paramRows(PARAMS);
const all = leaves(PARAMS);
const numeric = all.filter(([, v]) => typeof v === 'number') as [string, number][];

describe('every parameter the simulation uses is shown with its value (P12)', () => {
  it('walks a parameter file with values in every group', () => {
    expect(all.length).toBeGreaterThan(100);
    expect(new Set(all.map(([p]) => p.split('.')[0]))).toEqual(new Set(Object.keys(PARAMS).filter((k) => k !== 'version')));
  });

  it.each(all)('%s is shown in the row that covers it', (path, value) => {
    const row = rowFor(rows, path);
    expect(row, `no row covers ${path}`).toBeDefined();
    const answer = /^disputes\.answerBps\.(\w+)\.(\w+)$/.exec(path);
    if (answer !== null && value === 0) {
      const reason = REASON_LABELS[answer[1] as ChargebackReason];
      const segment = row!.value.split('; ').find((part) => part.startsWith(`${reason}: `));
      expect(segment, `no list for ${reason}`).toBeDefined();
      expect(segment).not.toContain(EVIDENCE_LABELS[answer[2] as EvidenceKind]);
      return;
    }
    expect(carries(row!.value, value), `${path} = ${String(value)} not found in “${row!.value}”`).toBe(true);
  });

  it('lists a piece of evidence under a reason exactly when it adds to the win chance', () => {
    const row = rowFor(rows, 'disputes.answerBps')!;
    for (const [reason, weights] of Object.entries(PARAMS.disputes.answerBps)) {
      const segment = row.value.split('; ').find((part) => part.startsWith(`${REASON_LABELS[reason as ChargebackReason]}: `))!;
      for (const [kind, bps] of Object.entries(weights)) {
        expect(segment.includes(`${EVIDENCE_LABELS[kind as EvidenceKind]} +${percent(bps)}`), `${reason}.${kind}`).toBe(bps > 0);
      }
    }
  });

  it('carries the parameter version on the page', () => {
    expect(renderNotes(PARAMS, template, DEFAULT_FLAGS)).toContain(`Parameter file version ${PARAMS.version}.`);
  });

  it('finds a value only as a whole token, so the check cannot pass by accident', () => {
    expect(carries('£50.00 at the start', 5)).toBe(false);
    expect(carries('0.05%', 5)).toBe(true);
    expect(carries('rolling 10.00%', 100)).toBe(false);
    expect(carries('rolling 10.00%', 1_000)).toBe(true);
    expect(carries('12 business days', 2)).toBe(false);
  });
});

describe('the page follows every parameter it shows (P12)', () => {
  const before = new Map(rows.map((r) => [r.path, r.value]));

  it.each(numeric)('changing %s changes its row, and only its row', (path, value) => {
    const changed = new Map(paramRows(withLeaf(path, value + 1)).map((r) => [r.path, r.value]));
    const own = rowFor(rows, path)!.path;
    const moved = [...before].filter(([p, v]) => changed.get(p) !== v).map(([p]) => p);
    expect(moved).toEqual([own]);
  });
});
