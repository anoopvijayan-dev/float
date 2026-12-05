// Bot playthroughs (R46, R62, P13) at the game's own parameters, over seeded random seeds, by the two
// scripted players in player.ts: one who only does what the on-screen prompts ask, and one who also
// works every queue nobody on staff works. Each must, for every seed:
// - be offered the first hire by the cutoff of business day 3 (R45);
// - see the first staff mistake within 2 business days of that hire (R52);
// - reach the first-review report, raised by the first review held at or after the cutoff of the
//   first mistake's day, with figures that agree with an independent read of the books (R62);
// - keep playing in the same run afterwards.
// And the time a cold player would take, game time plus the stated reading estimates, must meet
// R46: the first hire within 8 minutes at the median and 12 at most, the report within 25. The
// balance report (days survived, losses by cause, time to the first hire) is printed for the build log.
import { describe, expect, it } from 'vitest';
import { CHARGEBACK_REASONS, PARAMS } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { trialBalance } from '../../src/sim/ledger.ts';
import { COST_KIND } from '../../src/sim/staff/incidents.ts';
import { median, play, READING_MS, type Playthrough, type Style } from './player.ts';

const SEED = 20261205;
const GAMES = 1500;
const P = PARAMS;
const MINUTE = 60_000;

function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const seeds = (() => {
  const r = rand(SEED);
  return Array.from({ length: GAMES }, () => 1 + Math.floor(r() * (2 ** 32 - 2)));
})();

const games: Record<Style, Playthrough[]> = { prompted: seeds.map((s) => play(s, 'prompted', P)), diligent: seeds.map((s) => play(s, 'diligent', P)) };

/** An independent read of the books at the review's cutoff: every posting up to then, summed. */
function booksAt(p: Playthrough) {
  const r = p.state.story.firstReview!.review;
  const upTo = p.state.ledger.postings.filter((x) => x.day < r.day || (x.day === r.day && x.minute <= r.minute));
  const sum = (account: string) => upTo.reduce((t, x) => t + x.lines.filter((l) => l.account === account).reduce((a, l) => a + l.amount, 0), 0);
  const reserves = upTo.reduce((t, x) => t + x.lines.filter((l) => l.account.endsWith(':reserve')).reduce((a, l) => a - l.amount, 0), 0);
  const settledIds = p.state.settlement.batches.filter((b) => b.day < r.day || (b.day === r.day && b.minute <= r.minute)).flatMap((b) => b.paymentIds);
  const volume = settledIds.reduce((t, id) => t + p.state.payments.items.find((x) => x.id === id)!.signals.amount, 0);
  // Each chargeback's own postings (debit, recovery, win) up to then, by its reason.
  const byReason = Object.fromEntries(CHARGEBACK_REASONS.map((x) => [x, 0])) as Record<(typeof CHARGEBACK_REASONS)[number], number>;
  for (const c of p.state.disputes.items) {
    const ids = new Set([c.debitPostingId, c.recovery?.postingId, c.outcome?.returnPostingId].filter((x) => x != null));
    for (const x of upTo) if (ids.has(x.id)) for (const l of x.lines) if (l.account === 'chargebackLosses' || l.account === 'chargebackFees') byReason[c.reason] += l.amount;
  }
  // The incident whose lost and forgone costs up to then were greatest; the earlier on a tie.
  let costliest: { id: string; cost: number } | null = null;
  for (const inc of p.state.incidents.items) {
    const cost = inc.costs.filter((c) => (c.day < r.day || (c.day === r.day && c.minute <= r.minute)) && COST_KIND[c.cause] !== 'delayed').reduce((t, c) => t + c.amount, 0);
    if (cost > 0 && (costliest === null || cost > costliest.cost)) costliest = { id: inc.id, cost };
  }
  return { losses: sum('chargebackLosses') + sum('chargebackFees') + sum('fines'), byReason, costliest: costliest?.id ?? null, fines: sum('fines'), margin: 0 - sum('margin'), collateral: sum('collateral'), reserves, settled: settledIds.length, volume };
}

describe.each(['prompted', 'diligent'] as const)(`bot playthroughs, %s player (seed ${SEED}, ${GAMES} games)`, (style) => {
  const runs = games[style];

  it('is offered the first hire by the end of business day 3, for every seed (R45, P13)', () => {
    const late = runs.filter((g) => g.hiringOfferedDay === null || g.hiringOfferedDay > P.staff.unlockByDay).map((g) => g.seed);
    expect(late).toEqual([]);
  });

  it('sees the first staff mistake within 2 business days of the hire, for every seed (R52, P13)', () => {
    const missed = runs.filter((g) => g.hireDay === null || g.firstMistakeDay === null || g.firstMistakeDay - g.hireDay > 2).map((g) => g.seed);
    expect(missed).toEqual([]);
  });

  it('reaches the first-review report, raised by the first review on or after the first mistake’s day, for every seed (R62, P13)', () => {
    const missing = runs.filter((g) => g.reportMs === null).map((g) => `${g.seed}: ${g.state.bank.runEnd?.cause ?? `day ${g.state.clock.day}`}`);
    expect(missing).toEqual([]);
    for (const g of runs) {
      const report = g.state.story.firstReview!;
      const first = g.state.incidents.items[0];
      expect(report.firstIncidentId).toBe(first.id);
      expect(report.review).toBe(g.state.bank.reviews.find((r) => r.day >= first.day));
      expect(g.events.filter((e) => e.type === 'firstReviewReported')).toEqual([{ type: 'firstReviewReported', period: report.review.period, incidentId: first.id }]);
      // The report showed at the review's cutoff, before the next business day's first step.
      expect(g.reportDay! - report.review.day).toBeLessThanOrEqual(1);
    }
  });

  it('reports figures that agree with an independent read of the books at the review', () => {
    for (const g of runs) {
      const report = g.state.story.firstReview!;
      const books = booksAt(g);
      expect(report.totalLosses, `seed ${g.seed}`).toBe(books.losses);
      expect(CHARGEBACK_REASONS.reduce((t, r) => t + report.chargebackLosses[r], report.fines)).toBe(report.totalLosses);
      expect(report.fines).toBe(books.fines);
      expect(report.margin).toBe(books.margin);
      expect(report.collateralHeld).toBe(books.collateral);
      expect(report.reservesHeld).toBe(books.reserves);
      expect(report.settledPayments).toBe(books.settled);
      expect(report.settledVolume).toBe(books.volume);
      expect(report.chargebackLosses, `seed ${g.seed}`).toEqual(books.byReason);
      expect(report.costliest).not.toBeNull();
      expect(report.costliest!.incidentId, `seed ${g.seed}`).toBe(books.costliest);
      for (const r of CHARGEBACK_REASONS) expect(report.chargebackLosses[r]).toBeGreaterThanOrEqual(0);
    }
  });

  it('keeps playing in the same run after the report', () => {
    for (const g of runs) {
      expect(g.state.story.firstReview!.open).toBe(false);
      expect(g.state.bank.runEnd).toBeNull();
      expect(g.state.clock.day).toBeGreaterThan(g.reportDay!);
      expect(g.events.some((e) => e.type === 'commandApplied' && e.commandType === 'keepPlaying')).toBe(true);
      expect(trialBalance(g.state.ledger)).toBe(0n);
    }
  });

  it('meets the time targets for a cold player: first hire within 8 minutes at the median and 12 at most, the report within 25 (R46)', () => {
    const hires = runs.map((g) => g.hireMs!);
    const reports = runs.map((g) => g.reportMs!);
    const days = runs.map((g) => g.state.clock.day);
    const losses = Object.fromEntries(CHARGEBACK_REASONS.map((r) => [r, runs.reduce((t, g) => t + g.state.story.firstReview!.chargebackLosses[r], 0)]));
    console.log(
      `bot balance (${style}): first hire median ${(median(hires) / MINUTE).toFixed(2)} min, max ${(Math.max(...hires) / MINUTE).toFixed(2)}; ` +
        `report median ${(median(reports) / MINUTE).toFixed(2)} min, max ${(Math.max(...reports) / MINUTE).toFixed(2)}; ` +
        `days played ${Math.min(...days)}–${Math.max(...days)}; losses by cause at the report, all games (pence) ${JSON.stringify(losses)}`,
    );
    expect(median(hires)).toBeLessThanOrEqual(8 * MINUTE);
    expect(Math.max(...hires)).toBeLessThanOrEqual(12 * MINUTE);
    expect(Math.max(...reports)).toBeLessThanOrEqual(25 * MINUTE);
  });
});

describe('how the bots measure time', () => {
  it('counts game time from the parameter file plus the stated reading estimates', () => {
    const g = games.prompted[0];
    const hire = g.state.staff.members[0] ?? g.state.staff.former[0];
    const gameMs = (hire.hiredDay - 1) * P.clock.realMsPerBusinessDay + Math.ceil(((hire.hiredMinute - P.clock.openMinute) * P.clock.realMsPerBusinessDay) / (P.clock.cutoffMinute - P.clock.openMinute));
    // The title, four tutorial prompts at most (welcome and three jobs) and the hiring screen.
    const reading = g.hireMs! - gameMs;
    expect(reading).toBeGreaterThanOrEqual(READING_MS.title + READING_MS.hiring);
    expect(reading).toBeLessThanOrEqual(READING_MS.title + 4 * READING_MS.prompt + READING_MS.hiring + P.clock.realMsPerBusinessDay / (P.clock.cutoffMinute - P.clock.openMinute));
    expect(minuteOfDay({ day: hire.hiredDay, msIntoDay: 0 }, P.clock)).toBe(P.clock.openMinute);
  });

  // The reading times are estimates, and a cold human may read slower than they say. These bots take
  // twice as long on every screen that stops the clock, and must still meet the targets. Only the
  // owner's cold play test proves R46; this is the margin it starts with.
  it('still meets the R46 targets when every screen takes twice as long to read', () => {
    const slow = { title: 2 * READING_MS.title, prompt: 2 * READING_MS.prompt, hiring: 2 * READING_MS.hiring, report: 2 * READING_MS.report };
    const runs = seeds.slice(0, 200).flatMap((s) => [play(s, 'prompted', P, 20, slow), play(s, 'diligent', P, 20, slow)]);
    const hires = runs.map((g) => g.hireMs!);
    const reports = runs.map((g) => g.reportMs!);
    console.log(`slow readers: first hire median ${(median(hires) / MINUTE).toFixed(2)} min, max ${(Math.max(...hires) / MINUTE).toFixed(2)}; report max ${(Math.max(...reports) / MINUTE).toFixed(2)}`);
    expect(median(hires)).toBeLessThanOrEqual(8 * MINUTE);
    expect(Math.max(...hires)).toBeLessThanOrEqual(12 * MINUTE);
    expect(Math.max(...reports)).toBeLessThanOrEqual(25 * MINUTE);
    // The slow readers are slower than the stated estimates by exactly the extra reading time.
    expect(play(seeds[0], 'prompted', P, 20, slow).hireMs! - games.prompted[0].hireMs!).toBeGreaterThanOrEqual(READING_MS.title + READING_MS.hiring);
  });

  it('would miss the target if a business day were much longer: the timing follows the parameters', () => {
    const slow = { ...P, clock: { ...P.clock, realMsPerBusinessDay: 6 * MINUTE } };
    const g = play(seeds[0], 'prompted', slow, 6);
    expect(g.hireMs!).toBeGreaterThan(games.prompted[0].hireMs!);
  });
});
