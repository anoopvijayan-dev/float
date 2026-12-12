// The synthetic check of the live site (R82), in a phone and a desktop profile, run by
// .github/workflows/synthetic.yml through tests/synthetic/playwright.config.ts. What it checks is in
// check.ts; this file fails the run on anything it found. The same check runs in test:e2e against
// the local launched build and a tampered copy (first-hire.e2e.ts).
import { expect, test } from '@playwright/test';
import { NO_PROBLEMS, runSyntheticCheck } from './check.ts';

const TARGET = process.env.FLOAT_SYNTHETIC_URL ?? '';

test('R82: the live game loads within its budgets and plays to the first hire with no console error, third-party request, missing asset or cookie', async ({ page, context, isMobile }) => {
  test.setTimeout(480_000);
  expect(TARGET, 'FLOAT_SYNTHETIC_URL').not.toBe('');
  const found = await runSyntheticCheck({
    page,
    context,
    isMobile,
    target: TARGET,
    annotate: (description) => test.info().annotations.push({ type: 'budgets', description }),
  });
  expect(found).toEqual(NO_PROBLEMS);
});
