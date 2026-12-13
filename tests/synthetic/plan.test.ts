// When the synthetic check runs and what fails it (R82), with each boundary checked on both sides.
import { describe, expect, it } from 'vitest';
import { GAME_MARKER } from '../../scripts/csp.ts';
import { GAME_URL } from '../../src/ui/share.ts';
import { BUDGETS, READ_DATE, budgetProblems, checkUrl, isAbortedRequest, isLaunched, isMissingAsset, isThirdParty, planRun, scheduledRunDue } from './plan.ts';

const SITE = 'https://owner.github.io/float/';
const ORIGIN = 'https://owner.github.io';

describe('when the check runs', () => {
  it('reads the launch from the deployed root page: the game marker, not the holding page', () => {
    expect(isLaunched(`<head>${GAME_MARKER}</head>`)).toBe(true);
    expect(isLaunched('<head><title>Holding</title></head>')).toBe(false);
  });

  it('checks the root once launched and the preview before', () => {
    expect(checkUrl(SITE, true)).toBe(SITE);
    expect(checkUrl(SITE, false)).toBe(`${SITE}play/`);
    expect(checkUrl('https://owner.github.io/float', true)).toBe(SITE);
    expect(checkUrl('https://owner.github.io/float', false)).toBe(`${SITE}play/`);
  });

  it('schedules runs from launch to the read date 2027-01-15, inclusive, in UTC', () => {
    expect(READ_DATE).toBe('2027-01-15');
    expect(scheduledRunDue(new Date('2027-01-08T00:00:00Z'), true)).toBe(true);
    expect(scheduledRunDue(new Date('2027-01-15T23:59:59Z'), true)).toBe(true);
    expect(scheduledRunDue(new Date('2027-01-16T00:00:00Z'), true)).toBe(false);
    expect(scheduledRunDue(new Date('2027-01-15T12:00:00Z'), false)).toBe(false);
  });

  it('checks every deploy and every run by hand, launched or not; a scheduled run only while due', () => {
    const before = new Date('2027-01-01T06:00:00Z');
    const after = new Date('2027-01-16T00:00:00Z');
    expect(planRun('push', before, false, SITE)).toEqual({ run: true, url: `${SITE}play/`, reason: `push: check ${SITE}play/` });
    expect(planRun('workflow_dispatch', after, true, SITE)).toEqual({ run: true, url: SITE, reason: `workflow_dispatch: check ${SITE}` });
    expect(planRun('schedule', before, true, SITE)).toEqual({ run: true, url: SITE, reason: `schedule: check ${SITE}` });
    expect(planRun('schedule', before, false, SITE).run).toBe(false);
    expect(planRun('schedule', after, true, SITE)).toEqual({ run: false, url: SITE, reason: 'schedule: past the read date 2027-01-15' });
    expect(planRun('schedule', new Date('2027-01-15T18:00:00Z'), true, SITE).run).toBe(true);
  });

  it("checks the game's own site by default", () => {
    expect(planRun('push', new Date('2027-01-10T00:00:00Z'), true).url).toBe(GAME_URL);
  });
});

describe('what fails the check', () => {
  it('a request to any other origin is third-party; the site itself, data:, blob: and about: are not', () => {
    expect(isThirdParty(`${SITE}assets/index-abc.js`, ORIGIN)).toBe(false);
    expect(isThirdParty('https://owner.github.io/other/x.js', ORIGIN)).toBe(false);
    expect(isThirdParty('https://fonts.example.com/a.woff2', ORIGIN)).toBe(true);
    expect(isThirdParty('http://owner.github.io/float/', ORIGIN)).toBe(true);
    expect(isThirdParty('https://owner.github.io:8443/float/', ORIGIN)).toBe(true);
    expect(isThirdParty('wss://socket.example.com/', ORIGIN)).toBe(true);
    expect(isThirdParty('data:image/png;base64,AAAA', ORIGIN)).toBe(false);
    expect(isThirdParty(`blob:${ORIGIN}/0f3c`, ORIGIN)).toBe(false);
    expect(isThirdParty('about:blank', ORIGIN)).toBe(false);
    expect(isThirdParty('not a url', ORIGIN)).toBe(true);
  });

  it('a same-origin answer of 400 or more is a missing asset; 399 and below are not, nor other origins', () => {
    expect(isMissingAsset(`${SITE}og/card.jpg`, 404, ORIGIN)).toBe(true);
    expect(isMissingAsset(`${SITE}x.js`, 400, ORIGIN)).toBe(true);
    expect(isMissingAsset(`${SITE}x.js`, 500, ORIGIN)).toBe(true);
    expect(isMissingAsset(`${SITE}x.js`, 399, ORIGIN)).toBe(false);
    expect(isMissingAsset(`${SITE}x.js`, 304, ORIGIN)).toBe(false);
    expect(isMissingAsset(`${SITE}x.js`, 200, ORIGIN)).toBe(false);
    expect(isMissingAsset('https://cdn.example.com/x.js', 404, ORIGIN)).toBe(false);
    expect(isMissingAsset('data:text/plain,x', 404, ORIGIN)).toBe(false);
  });

  it('a request the page itself cancelled is not a missing asset; a refused or reset one is', () => {
    expect(isAbortedRequest('net::ERR_ABORTED')).toBe(true);
    expect(isAbortedRequest('cancelled')).toBe(true);
    expect(isAbortedRequest('net::ERR_CONNECTION_REFUSED')).toBe(false);
    expect(isAbortedRequest('net::ERR_CONNECTION_RESET')).toBe(false);
  });

  it('the R3 budgets: 3 s to the title screen, 8 s to the playable garage, 1 MB to get there', () => {
    expect(BUDGETS).toEqual({ titleMs: 3000, playableMs: 8000, bytes: 1_000_000 });
  });

  it('a budget met exactly passes; one unit over fails, each budget on its own', () => {
    expect(budgetProblems({ titleMs: 3000, playableMs: 8000, bytes: 1_000_000 })).toEqual([]);
    expect(budgetProblems({ titleMs: 3000.4, playableMs: 8000, bytes: 1_000_000 })).toEqual(['title screen at 3000 ms, budget 3000 ms']);
    expect(budgetProblems({ titleMs: 3001, playableMs: 8000, bytes: 1_000_000 })).toEqual(['title screen at 3001 ms, budget 3000 ms']);
    expect(budgetProblems({ titleMs: 3000, playableMs: 8001, bytes: 1_000_000 })).toEqual(['playable garage at 8001 ms, budget 8000 ms']);
    expect(budgetProblems({ titleMs: 3000, playableMs: 8000, bytes: 1_000_001 })).toEqual(['1000001 compressed bytes to the playable garage, budget 1000000']);
    expect(budgetProblems({ titleMs: 9000, playableMs: 9000, bytes: 2_000_000 })).toHaveLength(3);
    expect(budgetProblems({ titleMs: Number.NaN, playableMs: 0, bytes: 0 })).toEqual(['title screen at NaN ms, budget 3000 ms']);
  });

  it('takes other budgets when given', () => {
    expect(budgetProblems({ titleMs: 11, playableMs: 21, bytes: 31 }, { titleMs: 10, playableMs: 20, bytes: 30 })).toHaveLength(3);
    expect(budgetProblems({ titleMs: 10, playableMs: 20, bytes: 30 }, { titleMs: 10, playableMs: 20, bytes: 30 })).toEqual([]);
  });
});
