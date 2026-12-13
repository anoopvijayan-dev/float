// The core boundary (design): src/sim never reads the DOM, the wall clock, storage or Math.random,
// and never imports the shell or the UI.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SIM = resolve(import.meta.dirname, '../../src/sim');
const FORBIDDEN = [
  /Math\.random/,
  /\bDate\b/,
  /\bperformance\b/,
  /\bdocument\b/,
  /\bwindow\b/,
  /\blocalStorage\b/,
  /\bsessionStorage\b/,
  /\bindexedDB\b/,
  /\bcrypto\b/,
  /\bsetTimeout\b/,
  /\bsetInterval\b/,
  /\brequestAnimationFrame\b/,
  /from '\.\.\/(app|ui|view3d|save)\//,
];

describe('the simulation core is pure', () => {
  const files = readdirSync(SIM).filter((f) => f.endsWith('.ts'));

  it('has its modules', () => {
    expect(files.sort()).toEqual(['bank.ts', 'clock.ts', 'core.ts', 'disputes.ts', 'explain.ts', 'ledger.ts', 'merchants.ts', 'money.ts', 'names.ts', 'onboarding.ts', 'payments.ts', 'prearb.ts', 'recon.ts', 'refunds.ts', 'reserves.ts', 'rng.ts', 'settlement.ts', 'state.ts', 'story.ts', 'tutorial.ts']);
  });

  for (const file of files) {
    it(`${file} uses nothing outside the core`, () => {
      // Comments may name what the code must not use, so only the code is checked.
      const source = readFileSync(join(SIM, file), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');
      for (const pattern of FORBIDDEN) expect(source, `${file} matches ${pattern}`).not.toMatch(pattern);
    });
  }
});
