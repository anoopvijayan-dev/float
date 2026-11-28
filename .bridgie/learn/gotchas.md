# Gotchas

Dated one-line corrections learned in this project.

- 2026-11-28 Verify runs these npm scripts in every task worktree, so they must always exist and pass from T01 on: `lint`, `typecheck`, `build`, `test:unit` (Vitest, unit and property tests, `--passWithNoTests`), `test:contracts` (Vitest over tests/contracts: core boundary, params, save format, rules; `--passWithNoTests`), `test:e2e` (Playwright, `--pass-with-no-tests`). Commit package-lock.json: verify starts with `npm ci`.
- 2026-11-28 Playwright browsers live in /opt/pw-browsers (PLAYWRIGHT_BROWSERS_PATH) in the cloud container: Chromium is preinstalled, and WebKit for @playwright/test 1.65.1 is installed by the environment's setup script. Don't install Chromium; if WebKit is missing, `npx playwright install --with-deps webkit` works (cdn.playwright.dev is allowed). Requirements that name iOS are proven by the WebKit iPhone project, not by Chromium emulation.
- 2026-11-28 The owner's visual target for the phone (compact) layout is in design/phone/ (four 390x844 screens and a README). Match it for the slim status bar, bottom-sheet station panels, plain-English stat explanations, the notice slot and the controls; the requirements (R84-R88) win where they differ.
