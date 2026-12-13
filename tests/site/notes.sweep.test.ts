// Seeded sweep over the model notes generator and the time-compression wording (R15, R59, P12).
// Each case draws a parameter set and works out what the page must show with its own simple
// oracle (integer arithmetic, no call into the formatters under test), then checks the rendered
// page: every value row, the shared time sentence, the site audit and no unfilled placeholder.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { auditHtml } from '../../scripts/build.ts';
import { NOTES_TEMPLATE, renderNotes } from '../../scripts/build-notes.ts';
import { DEFAULT_FLAGS } from '../../src/params/flags.ts';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { formatRealDuration, timeCompressionText } from '../../src/ui/notice.ts';

const SEED = 20261128;
const CASES = 1500;
const template = readFileSync(NOTES_TEMPLATE, 'utf8');

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
const int = (rand: Rand, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
const pick = <T>(rand: Rand, list: readonly T[]): T => list[Math.floor(rand() * list.length)];

// Independent oracles.
const hhmm = (m: number) => `${Math.floor(m / 60) < 10 ? '0' : ''}${Math.floor(m / 60)}:${m % 60 < 10 ? '0' : ''}${m % 60}`;
function groups(n: number): string {
  const s = String(n);
  let out = '';
  for (let i = 0; i < s.length; i++) out += (i > 0 && (s.length - i) % 3 === 0 ? ',' : '') + s[i];
  return out;
}
const unit = (n: number, u: string) => `${groups(n)} ${u}${n === 1 ? '' : 's'}`;
function duration(ms: number): string {
  if (ms % 60000 === 0) return unit(ms / 60000, 'real minute');
  if (ms % 1000 === 0) return unit(ms / 1000, 'real second');
  return unit(ms, 'real millisecond');
}
function money(p: number): string {
  const pounds = Math.floor(Math.abs(p) / 100);
  const pence = Math.abs(p) % 100;
  return `${p < 0 ? '−' : ''}£${groups(pounds)}.${pence < 10 ? '0' : ''}${pence}`;
}

function drawParams(rand: Rand): Params {
  const open = pick(rand, [0, 1, 59, 60, 540, 599, int(rand, 0, 1438)]);
  const cutoff = pick(rand, [open + 1, 1439, 1020, int(rand, open + 1, 1439)]);
  const ms = pick(rand, [1, 999, 1000, 1001, 59_000, 60_000, 90_000, 120_000, 3_600_000, 7_200_000, int(rand, 1, 10_000_000), int(rand, 1, 200) * 60_000, int(rand, 1, 5000) * 1000]);
  const factor = pick(rand, [1, 2, 10, 999, 1000, 1001, 123_456, int(rand, 1, 10_000_000)]);
  const cash = pick(rand, [0, 1, 9, 10, 99, 100, 101, 99_999, 100_000, 500_000, -1, -100, -123_456, Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER, int(rand, -1e12, 1e12)]);
  return {
    version: int(rand, 1, 999),
    clock: { openMinute: open, cutoffMinute: cutoff, realMsPerBusinessDay: ms, compressionDaysPerGameDay: factor },
    money: { currency: 'GBP', startingCashPence: cash },
    payments: PARAMS.payments,
    merchants: PARAMS.merchants,
    reserves: PARAMS.reserves,
    disputes: PARAMS.disputes,
    refunds: PARAMS.refunds,
    bank: PARAMS.bank,
    tutorial: PARAMS.tutorial,
    staff: PARAMS.staff,
    work: PARAMS.work,
    incidents: PARAMS.incidents,
    onboarding: PARAMS.onboarding,
    recon: PARAMS.recon,
    prearb: PARAMS.prearb,
  };
}

function shownValues(html: string): Record<string, string> {
  const table = /<table class="params">([\s\S]*?)<\/table>/.exec(html);
  if (table === null) throw new Error('no parameter table');
  return Object.fromEntries([...table[1].matchAll(/<tr><th scope="row">([^<]*)<\/th><td[^>]*>([^<]*)<\/td>/g)].map((m) => [m[1], m[2]]));
}

describe(`notes generator sweep (seed ${SEED}, ${CASES} cases)`, () => {
  it('shows every drawn value exactly as an independent oracle formats it, and the page always passes the audit', () => {
    const rand = mulberry32(SEED);
    const failures: string[] = [];
    for (let i = 0; i < CASES && failures.length < 5; i++) {
      const p = drawParams(rand);
      const launch = rand() < 0.5;
      const c = p.clock;
      const html = renderNotes(p, template, { ...DEFAULT_FLAGS, launch });
      const expected = {
        'Business day opens': hhmm(c.openMinute),
        'Settlement cutoff, end of the business day': hhmm(c.cutoffMinute),
        'Length of a business day': duration(c.realMsPerBusinessDay),
        'Time compression of windows, deadlines, holds and monitoring': `1 game day = ${unit(c.compressionDaysPerGameDay, 'real day')}`,
        Currency: 'GBP (pounds sterling)',
        'Founder’s starting cash': money(p.money.startingCashPence),
      };
      const sentence =
        `Game time is compressed. A business day runs from ${hhmm(c.openMinute)} to the ${hhmm(c.cutoffMinute)} settlement cutoff in ` +
        `${duration(c.realMsPerBusinessDay)}. Chargeback windows, evidence deadlines, reserve hold periods and the monitoring period are all ` +
        `compressed by one factor: one game day stands for ${unit(c.compressionDaysPerGameDay, 'real day')}.`;
      const problems = [
        // The clock and money rows, drawn here; the payments and merchants rows are checked in notes.test.ts.
        JSON.stringify(Object.fromEntries(Object.entries(shownValues(html)).filter(([k]) => k in expected))) === JSON.stringify(expected)
          ? ''
          : `values ${JSON.stringify(shownValues(html))}`,
        timeCompressionText(p) === sentence ? '' : `sentence ${timeCompressionText(p)}`,
        html.includes(`<p class="compression">${sentence}</p>`) ? '' : 'page sentence differs from notice',
        html.includes(`Parameter file version ${p.version}.`) ? '' : 'version',
        /<!--\s*notes:/.test(html) ? 'unfilled placeholder' : '',
        ...auditHtml(html, { noindex: !launch }),
      ].filter((x) => x !== '');
      if (problems.length > 0) failures.push(`case ${i} ${JSON.stringify(p)}: ${problems.join('; ')}`);
    }
    expect(failures).toEqual([]);
  });

  it('says every duration so it reads back to the same milliseconds', () => {
    const rand = mulberry32(SEED + 1);
    for (let i = 0; i < CASES; i++) {
      const ms = pick(rand, [int(rand, 1, 100_000_000), int(rand, 1, 10_000) * 1000, int(rand, 1, 10_000) * 60_000]);
      const m = /^([\d,]+) real (minute|second|millisecond)s?$/.exec(formatRealDuration(ms));
      expect(m, `case ${i}: ${ms}`).not.toBeNull();
      const n = Number(m![1].replace(/,/g, ''));
      expect(n * { minute: 60_000, second: 1000, millisecond: 1 }[m![2] as 'minute']).toBe(ms);
    }
  });

  it('refuses a parameter that is not a whole number rather than print it', () => {
    for (const bad of [1.5, NaN, Infinity, -Infinity, '540', null, undefined, 2 ** 53]) {
      for (const key of ['openMinute', 'cutoffMinute', 'realMsPerBusinessDay', 'compressionDaysPerGameDay'] as const) {
        const p = { ...PARAMS, clock: { ...PARAMS.clock, [key]: bad } } as unknown as Params;
        expect(() => renderNotes(p, template, DEFAULT_FLAGS), `${key}=${String(bad)}`).toThrow(/must be a whole number/);
      }
    }
  });
});
