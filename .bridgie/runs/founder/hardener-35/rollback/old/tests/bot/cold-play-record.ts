// Reads the hand-filled cold play test record (cold-play-test.md) and judges it against R46: the first
// hire within 8 minutes at the median and 12 at most, the first-review report within 25 for everyone,
// from at least 3 cold players of whom at least 3 have a payments background (design: Rollout, stage 3).
import { median } from './player.ts';

export interface ColdPlayer {
  player: string;
  payments: boolean;
  hireMin: number;
  reportMin: number;
}

export type ColdPlayJudgement =
  | { verdict: 'pending'; reasons: string[] }
  | { verdict: 'met' | 'missed'; medianHireMin: number; longestHireMin: number; longestReportMin: number; reasons: string[] };

const MIN_PLAYERS = 3;
const MIN_PAYMENTS_PEOPLE = 3;
const MEDIAN_HIRE_MIN = 8;
const LONGEST_HIRE_MIN = 12;
const LONGEST_REPORT_MIN = 25;

function minutes(cell: string, player: string, what: string): number {
  if (!/^\d+(\.\d+)?$/.test(cell)) throw new Error(`player ${player}: ${what} "${cell}" is not a number of minutes`);
  return Number(cell);
}

export function readColdPlayRecord(markdown: string): ColdPlayer[] {
  const rows = markdown.split('\n').filter((line) => /^\|\s*\d+\s*\|/.test(line));
  const players: ColdPlayer[] = [];
  for (const line of rows) {
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    const [player, device, payments, hire, report] = cells;
    if ([device, payments, hire, report].every((c) => c === '')) continue;
    if (payments !== 'y' && payments !== 'n') throw new Error(`player ${player}: payments background "${payments}" must be y or n`);
    players.push({ player, payments: payments === 'y', hireMin: minutes(hire, player, 'time to first hire'), reportMin: minutes(report, player, 'time to report') });
  }
  return players;
}

export function judgeColdPlay(players: readonly ColdPlayer[]): ColdPlayJudgement {
  if (players.length === 0) return { verdict: 'pending', reasons: ['no cold players recorded yet'] };
  const paymentsPeople = players.filter((p) => p.payments).length;
  if (players.length < MIN_PLAYERS || paymentsPeople < MIN_PAYMENTS_PEOPLE) {
    return { verdict: 'pending', reasons: [`${players.length} players recorded, ${paymentsPeople} with a payments background; need ${MIN_PLAYERS} and ${MIN_PAYMENTS_PEOPLE}`] };
  }
  const medianHireMin = median(players.map((p) => p.hireMin));
  const longestHireMin = Math.max(...players.map((p) => p.hireMin));
  const longestReportMin = Math.max(...players.map((p) => p.reportMin));
  const reasons: string[] = [];
  if (medianHireMin > MEDIAN_HIRE_MIN) reasons.push(`median time to first hire ${medianHireMin} min is over ${MEDIAN_HIRE_MIN}`);
  if (longestHireMin > LONGEST_HIRE_MIN) reasons.push(`longest time to first hire ${longestHireMin} min is over ${LONGEST_HIRE_MIN}`);
  if (longestReportMin > LONGEST_REPORT_MIN) reasons.push(`longest time to the report ${longestReportMin} min is over ${LONGEST_REPORT_MIN}`);
  return { verdict: reasons.length ? 'missed' : 'met', medianHireMin, longestHireMin, longestReportMin, reasons };
}
