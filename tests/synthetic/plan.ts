// The synthetic check of the live site (R82): when it runs, what it checks, and what counts as a
// failure. The workflow (.github/workflows/synthetic.yml) runs it on every deploy and every 6 hours;
// a scheduled run checks only from launch day (the root serves the game) to the read date. Before
// launch, a deploy's check plays the unlisted preview at /play/; after it, the root.
// As a script it writes run=true|false and url=<the page to check> for the workflow:
//   node tests/synthetic/plan.ts   (reads GITHUB_EVENT_NAME, FLOAT_SITE_URL, docs/index.html)
import { appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAME_MARKER } from '../../scripts/csp.ts';
import { GAME_URL } from '../../src/ui/share.ts';

/** The last day the scheduled check runs (UTC): the bet's read date. */
export const READ_DATE = '2027-01-15';

/** The load budgets (R3): title screen, playable garage, and compressed bytes to the playable garage. */
export const BUDGETS = Object.freeze({ titleMs: 3_000, playableMs: 8_000, bytes: 1_000_000 });

export type Measured = { readonly titleMs: number; readonly playableMs: number; readonly bytes: number };

/** Whether the deployed root page is the game, so the launch flag was on when it was built. */
export function isLaunched(rootHtml: string): boolean {
  return rootHtml.includes(GAME_MARKER);
}

/** The page the check plays: the root once launched, the unlisted preview before. */
export function checkUrl(siteUrl: string, launched: boolean): string {
  const base = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
  return launched ? base : `${base}play/`;
}

/** A scheduled run is due from launch day to the read date, inclusive, by the UTC calendar. */
export function scheduledRunDue(now: Date, launched: boolean): boolean {
  return launched && now.toISOString().slice(0, 10) <= READ_DATE;
}

export interface Plan {
  readonly run: boolean;
  readonly url: string;
  readonly reason: string;
}

/** Every deploy (or a run by hand) is checked; a scheduled run only while scheduledRunDue holds. */
export function planRun(event: string, now: Date, launched: boolean, siteUrl: string = GAME_URL): Plan {
  const url = checkUrl(siteUrl, launched);
  if (event !== 'schedule') return { run: true, url, reason: `${event}: check ${url}` };
  if (!launched) return { run: false, url, reason: 'schedule: not launched yet, so the root is still the holding page' };
  if (!scheduledRunDue(now, launched)) return { run: false, url, reason: `schedule: past the read date ${READ_DATE}` };
  return { run: true, url, reason: `schedule: check ${url}` };
}

const WEB = new Set(['http:', 'https:', 'ws:', 'wss:']);

/** A request to another origin than the site's (R74); data:, blob: and about: URLs fetch nothing. */
export function isThirdParty(url: string, siteOrigin: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return true;
  }
  return WEB.has(parsed.protocol) && parsed.origin !== siteOrigin;
}

/** A missing asset: a request to the site's own origin answered with a client or server error. */
export function isMissingAsset(url: string, status: number, siteOrigin: string): boolean {
  return status >= 400 && !isThirdParty(url, siteOrigin) && WEB.has(new URL(url).protocol);
}

/** A failed request that is not a missing asset: the page itself dropped it (navigation, a cancelled fetch). */
export function isAbortedRequest(errorText: string): boolean {
  return /ERR_ABORTED|cancell?ed/i.test(errorText);
}

/** Each budget missed, as a line of text; [] when every one is met (each budget is inclusive). */
export function budgetProblems(m: Measured, budgets: Measured = BUDGETS): string[] {
  const problems: string[] = [];
  if (!(m.titleMs <= budgets.titleMs)) problems.push(`title screen at ${Math.round(m.titleMs)} ms, budget ${budgets.titleMs} ms`);
  if (!(m.playableMs <= budgets.playableMs)) problems.push(`playable garage at ${Math.round(m.playableMs)} ms, budget ${budgets.playableMs} ms`);
  if (!(m.bytes <= budgets.bytes)) problems.push(`${m.bytes} compressed bytes to the playable garage, budget ${budgets.bytes}`);
  return problems;
}

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = readFileSync(resolve(import.meta.dirname, '../../docs/index.html'), 'utf8');
  const plan = planRun(process.env.GITHUB_EVENT_NAME ?? 'workflow_dispatch', new Date(), isLaunched(root), process.env.FLOAT_SITE_URL || GAME_URL);
  console.log(plan.reason);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `run=${plan.run}\nurl=${plan.url}\n`);
}
