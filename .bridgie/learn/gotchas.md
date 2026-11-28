# Gotchas

Dated one-line corrections learned in this project.

- 2026-11-28 Verify runs these npm scripts in every task worktree, so they must always exist and pass from T01 on: `lint`, `typecheck`, `build`, `test:unit` (Vitest, unit and property tests, `--passWithNoTests`), `test:contracts` (Vitest over tests/contracts: core boundary, params, save format, rules; `--passWithNoTests`), `test:e2e` (Playwright, `--pass-with-no-tests`). Commit package-lock.json: verify starts with `npm ci`.
- 2026-11-28 Playwright's Chromium is preinstalled at /opt/pw-browsers/chromium in the cloud container: when that path exists, set launchOptions.executablePath to it, and never run `playwright install`.
