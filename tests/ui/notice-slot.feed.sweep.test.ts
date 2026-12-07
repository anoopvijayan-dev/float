// A seeded sweep of the feed's item in the notice slot (R57, R86), against a simple model written
// here: of the entries not yet seen and not raised by a notice of their own (the bank's top-ups and
// fines, and a staff mistake's first cost, which raises its incident), the newest (first, as the feed lists them) is offered, with the count of
// the others in words. Generated feeds have duplicate titles, every kind, empty and long lists, and
// seen sets that overlap them partly, wholly or not at all.
import { describe, expect, it } from 'vitest';
import { RAISED_ON_THEIR_OWN, feedNoticeView } from '../../src/ui/notice.ts';

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KINDS = [
  'chargebackArrived', 'chargebackWon', 'chargebackRecovered', 'reserveHeld', 'reserveReleased', 'refundMade',
  'collateralToppedUp', 'fined', 'payoutsDelayed', 'founderLoan', 'payroll', 'staffMistake',
];

describe('feedNoticeView over generated feeds (R57, R86)', () => {
  it('matches the model (seed 5786, 3000 feeds)', () => {
    const r = rng(5786);
    let ownOnly = 0;
    let offered = 0;
    let furtherCost = 0;
    for (let i = 0; i < 3000; i++) {
      const length = r() < 0.1 ? 0 : Math.floor(r() * (r() < 0.1 ? 60 : 8));
      const entries = Array.from({ length }, (_, n) => {
        const kind = KINDS[Math.floor(r() * KINDS.length)];
        // Titles repeat on purpose: the notice goes by key, never by title.
        // Staff mistakes are keyed '<incident>:<cost>', as explain.ts keys them; costs past the first join an open incident.
        const key = kind === 'staffMistake' ? `inc-${n}:${1 + Math.floor(r() * (r() < 0.2 ? 12 : 3))}` : `k${n}`;
        return { key, kind, title: `T${Math.floor(r() * 3)}`, text: `x${n}.` };
      });
      const seen = new Set(entries.filter(() => r() < [0, 0.5, 1][Math.floor(r() * 3)]).map((e) => e.key));
      if (r() < 0.1) seen.add('not-in-the-feed');
      const ownNotice = (e: { key: string; kind: string }) => ['collateralToppedUp', 'fined'].includes(e.kind) || (e.kind === 'staffMistake' && e.key.split(':')[1] === '1');
      const fresh = entries.filter((e) => !seen.has(e.key) && !ownNotice(e));
      const expected =
        fresh.length === 0
          ? null
          : {
              heading: fresh[0].title,
              text: fresh.length === 1 ? fresh[0].text : fresh.length === 2 ? `${fresh[0].text} 1 more new entry is in the event feed.` : `${fresh[0].text} ${fresh.length - 1} more new entries are in the event feed.`,
            };
      expect(feedNoticeView(entries, seen), `feed ${i}`).toEqual(expected);
      if (expected !== null) offered++;
      if (fresh.length === 0 && entries.some((e) => !seen.has(e.key) && RAISED_ON_THEIR_OWN.has(e.kind) && ownNotice(e))) ownOnly++;
      if (fresh.some((e) => e.kind === 'staffMistake')) furtherCost++;
    }
    // Both outcomes, and the case where only entries with their own notice are new, were reached.
    expect(offered).toBeGreaterThan(500);
    expect(ownOnly).toBeGreaterThan(50);
    // And a further cost of an open incident was offered.
    expect(furtherCost).toBeGreaterThan(100);
  });
});
