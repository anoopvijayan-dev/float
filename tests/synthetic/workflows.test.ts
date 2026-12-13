// The deploy and synthetic-check workflows (R82), read as text: the check runs after every deploy and
// every 6 hours, in both profiles, with a read-only token, and the deploy builds and publishes docs/.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import config from './playwright.config.ts';

const read = (name: string) => readFileSync(resolve(import.meta.dirname, '../../.github/workflows', name), 'utf8');
const deploy = read('deploy.yml');
const synthetic = read('synthetic.yml');

describe('the synthetic check workflow', () => {
  it('runs every 6 hours, on every deploy (called by it) and by hand', () => {
    const cron = /cron: '([^']+)'/.exec(synthetic)?.[1] ?? '';
    const [minute, hour, ...rest] = cron.split(' ');
    expect(minute).toMatch(/^\d+$/);
    expect(hour).toBe('*/6');
    expect(rest).toEqual(['*', '*', '*']);
    expect(synthetic).toMatch(/^\s+workflow_call:/m);
    expect(synthetic).toMatch(/^\s+workflow_dispatch:/m);
    expect(deploy).toMatch(/synthetic:\n\s+needs: build\n\s+uses: \.\/\.github\/workflows\/synthetic\.yml/);
  });

  it('lets the plan decide whether a run is due and which page it plays, then plays it', () => {
    expect(synthetic).toContain('run: node tests/synthetic/plan.ts');
    expect(synthetic).toContain('run: npx playwright test -c tests/synthetic/playwright.config.ts');
    expect(synthetic).toContain('FLOAT_SYNTHETIC_URL: ${{ steps.plan.outputs.url }}');
    expect(synthetic.match(/if: steps\.plan\.outputs\.run == 'true'/g)).toHaveLength(2);
  });

  it('holds a read-only token and asks for nothing more', () => {
    expect(synthetic).toMatch(/^permissions:\n\s+contents: read\n/m);
    expect(synthetic).not.toMatch(/: write\b/);
  });

  it('plays in a phone and a desktop profile, with no retries to hide a failure', () => {
    expect(config.projects?.map((p) => [p.name, p.use?.isMobile ?? false])).toEqual([
      ['phone', true],
      ['desktop', false],
    ]);
    expect(config.retries).toBe(0);
    expect(config.testMatch).toBe('**/*.synthetic.ts');
  });
});

describe('the deploy workflow', () => {
  it('runs on every push to main, which GitHub Pages serves docs/ from', () => {
    expect(deploy).toMatch(/push:\n\s+branches: \[main\]/);
  });

  it('checks, builds, publishes docs/ and waits for Pages before the synthetic check', () => {
    const steps = ['npm ci', 'npm run lint', 'npm run typecheck', 'npm run test:unit', 'npm run test:contracts', 'tests/e2e/privacy.spec.ts', 'npm run build', 'git push origin HEAD:main', 'node tests/synthetic/wait-for-pages.ts'];
    const at = steps.map((s) => deploy.indexOf(s));
    expect(at.every((i) => i >= 0), JSON.stringify(Object.fromEntries(steps.map((s, i) => [s, at[i]])))).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(deploy).toContain('git add docs\n');
  });

  it('publishes only from main: a run started by hand on any other branch does nothing (F2)', () => {
    // The job pushes HEAD to main with a write token, so a hand-started run on another branch would
    // publish unreviewed code. The guard sits on the job, ahead of every step, and on the push itself.
    const job = deploy.slice(deploy.indexOf('\n  build:\n'), deploy.indexOf('\n    steps:'));
    expect(job).toMatch(/^\s+if: github\.ref == 'refs\/heads\/main'$/m);
    const push = deploy.slice(deploy.indexOf('- name: Push the built docs/ to main'), deploy.indexOf('git push origin HEAD:main'));
    expect(push).toContain('test "$GITHUB_REF" = refs/heads/main');
  });

  it('may write only the repository contents, in the build job; the rest of the workflow reads', () => {
    expect(deploy).toMatch(/^permissions:\n\s+contents: read\n/m);
    expect(deploy.match(/: write\b/g)).toEqual([': write']);
    expect(deploy).toMatch(/permissions:\n(\s+#.*\n)*\s+contents: write/);
  });
});
