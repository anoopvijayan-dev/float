// The cold play test record (R46) is filled in by hand by the owner after real players have played.
// These tests check the scorer that reads it, and judge the committed record: while no player has
// been recorded the verdict is pending (the bots in playthrough.test.ts are only an estimate); once
// rows are filled, the record must meet R46 or this test fails.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { judgeColdPlay, readColdPlayRecord } from './cold-play-record.ts';

const HEADER = `| Player | Phone and browser | Payments background (y/n) | Time to first hire (min) | Time to report (min) | Where they stalled | What they learned about settlement or reserves | What they think is wrong |
|---|---|---|---|---|---|---|---|`;
const row = (n: number, payments: string, hire: string, report: string) => `| ${n} | iPhone, LinkedIn | ${payments} | ${hire} | ${report} | | | |`;
const table = (...rows: string[]) => `# Cold play test record (R46)\n\n## Record\n\n${HEADER}\n${rows.join('\n')}\n`;

describe('readColdPlayRecord', () => {
  it('skips blank rows and reads filled ones', () => {
    const md = table(row(1, 'y', '6.5', '19'), '| 2 | | | | | | | |', row(3, 'n', '7', '20.25'));
    expect(readColdPlayRecord(md)).toEqual([
      { player: '1', payments: true, hireMin: 6.5, reportMin: 19 },
      { player: '3', payments: false, hireMin: 7, reportMin: 20.25 },
    ]);
  });

  it('rejects a half-filled row rather than guessing', () => {
    expect(() => readColdPlayRecord(table(row(1, 'y', '6', '')))).toThrow(/player 1/);
    expect(() => readColdPlayRecord(table(row(1, 'y', 'six', '20')))).toThrow(/player 1/);
    expect(() => readColdPlayRecord(table(row(1, 'maybe', '6', '20')))).toThrow(/player 1/);
  });

  it('reads the committed record without error', () => {
    expect(() => readColdPlayRecord(readFileSync('tests/bot/cold-play-test.md', 'utf8'))).not.toThrow();
  });
});

describe('judgeColdPlay', () => {
  const ok = (hire: number, report = 20, payments = true) => ({ player: 'x', payments, hireMin: hire, reportMin: report });

  it('is pending with no players', () => {
    expect(judgeColdPlay([])).toEqual({ verdict: 'pending', reasons: ['no cold players recorded yet'] });
  });

  it('is pending below 3 players or 3 payments people', () => {
    expect(judgeColdPlay([ok(5), ok(5)]).verdict).toBe('pending');
    expect(judgeColdPlay([ok(5), ok(5), ok(5, 20, false)]).verdict).toBe('pending');
    expect(judgeColdPlay([ok(5), ok(5), ok(5), ok(5, 20, false)]).verdict).toBe('met');
  });

  it('meets R46 exactly at the limits', () => {
    expect(judgeColdPlay([ok(8), ok(8), ok(12, 25)])).toEqual({ verdict: 'met', medianHireMin: 8, longestHireMin: 12, longestReportMin: 25, reasons: [] });
  });

  it('misses on a median over 8 minutes', () => {
    const j = judgeColdPlay([ok(7), ok(8.01), ok(9)]);
    expect(j.verdict).toBe('missed');
    expect(j.reasons).toEqual(['median time to first hire 8.01 min is over 8']);
  });

  it('takes the median of an even count as the mean of the middle two', () => {
    expect(judgeColdPlay([ok(6), ok(8), ok(8.5), ok(9)])).toMatchObject({ verdict: 'missed', medianHireMin: 8.25 });
    expect(judgeColdPlay([ok(6), ok(7.5), ok(8.5), ok(9)])).toMatchObject({ verdict: 'met', medianHireMin: 8 });
  });

  it('misses when any player takes over 12 minutes to hire', () => {
    expect(judgeColdPlay([ok(5), ok(6), ok(12.01)]).reasons).toEqual(['longest time to first hire 12.01 min is over 12']);
  });

  it('misses when any player takes over 25 minutes to the report', () => {
    expect(judgeColdPlay([ok(5), ok(6), ok(7, 25.01)]).reasons).toEqual(['longest time to the report 25.01 min is over 25']);
  });
});

describe('the committed cold play test record (R46)', () => {
  it('meets R46 once players are recorded, and says so when none are', () => {
    const judged = judgeColdPlay(readColdPlayRecord(readFileSync('tests/bot/cold-play-test.md', 'utf8')));
    console.log(`R46 cold play test: ${judged.verdict}${judged.reasons.length ? ` (${judged.reasons.join('; ')})` : ''}`);
    expect(judged.verdict).not.toBe('missed');
  });
});
