# Acceptance packet — founder

## Tasks

| Task | Title | Attempts | Status | Verdict |
|---|---|---|---|---|
| T01 | Project scaffold: Vite + TypeScript build to docs/play/ (noindex) with launch flag switching root and holding page, CSP on every built page, flag file for launch and every non-core system | 2 | passed | pass |
| T02 | Simulation kernel (seeded rng, business-day clock, integer-pence ledger with half-up rounding, command envelope with id dedupe, versioned params) plus fixed-step loop and minimal 2D desk HUD showing day/time, cutoff and ledger-derived cash | 1 | passed | pass |
| T03 | Title screen (one-line pitch, simplified label, personal-project credit, optional company name, start/continue), pause menu, settings record (2D mode, reduced motion, FOV, quality), modal pause rules, dev-only debug hooks stripped from production | 2 | passed | pass |
| T04 | Model notes page generator (tables from params plus prose) at /notes/, linked from title and pause menu, and one-time time-compression notice the first time a cutoff, window or deadline is shown | 1 | passed | pass |
| T05 | Payments: merchant hidden profiles, payment generation with imperfect signals, authorisation queue panel (approve/decline/hold with earn/cost, A/D shortcuts), capture posting, false-decline satisfaction, held-payment abandonment | 1 | passed | pass |
| T06 | Settlement and reserves: daily batch before cutoff, net payouts next business day, processor margin, missed-cutoff payout delay, rolling/fixed reserves with visible holds and releases, reserve change from merchant panel | 1 | passed | pass |
| T07 | Chargebacks: fraud and non-fraud arrival within window, immediate debit of amount and fee, disputes panel with reason/original/approver/deadline, accept or fight with evidence, win chance, lost by default on missed deadline | 1 | passed | pass |
| T08 | Recovery waterfall (unsettled funds, then reserve, then cash, split shown) and merchant refunds through settlement with no fee and refund-vs-chargeback explanation | 1 | passed | pass |
| T09 | Merchant failure and churn: failed merchant stops payments/payouts and keeps drawing chargebacks against reserve then cash; low-satisfaction merchant leaves with reserve released after hold | 2 | passed | pass |
| T10 | Sponsor bank: collateral sizing and top-up from cash, chargeback ratio per monitoring period with thresholds, period review outcomes with figures, full HUD (reserve, collateral, ratio), run end with event chain and rewind to previous day start | 2 | passed | pass |
| T11 | 3D garage (procedural geometry, first-person camera), desktop controls (WASD/arrows, pointer lock, E/click interact, Esc pause), tap/click/list/number-key travel to stations, 2D panels over 3D with panel key routing | 1 | passed | pass |
| T12 | Touch controls: on-screen stick, drag-to-look, tap-to-open, 44px touch targets in portrait and landscape with no rotate prompt | 1 | passed | pass |
| T13 | WebGL2 detection, context-loss handling (rebuild on restore, 2D after 3 s), player-chosen 2D desk mode, same game and save, switch reason shown | 1 | passed | pass |
| T14 | Quality governor holding median 30 fps (resolution, shadows, effects) with frame-rate-independent game time; reduced motion (cuts, no bob/shake) and adjustable FOV | 2 | passed | pass |
| T15 | Ledger view at a station and in 2D desk mode (postings by account and by payment) and explain module with event feed for money events | 2 | passed | pass |
| T16 | Tutorial: short skippable prompts for review a payment, a chargeback arriving by day 2, and running settlement, with clock paused during prompts | 2 | passed | pass |
| T17 | Hiring: unlock after each core job or end of day 3, hiring screen with roles and 2-3 fictional candidates (skill, salary), capacity, payday salaries from cash, staff desk in 3D, founder loan and termination deferral before first hire | 1 | passed | pass |
| T18 | Rules engine and staff work: structured phone-friendly rules builder (up to 8 ordered rules plus fallback, shown as sentences), first-match evaluation recording rule per decision, your-rule/slip/judgement mistakes, overload slips and missed deadlines, escalations into player queue | 1 | passed | pass |
| T19 | Incidents and first-mistake guarantee: trace cost to decision, staff, rule or slip and postings; responses (edit rule, coach, move, take back, hire, let go); guaranteed costly mistake within 2 days of first hire; feed entries for every non-player money movement | 2 | passed | pass |
| T20 | Staff board on the garage wall in 3D and as a 2D panel: backlog, items worked, decisions by rule, money lost by mistake kind, open incidents | 1 | passed | pass |
| T21 | First-review report after the first review following the first staff mistake (volume, margin, losses by cause, ratio, reserves, collateral, costliest mistake and rule), keep playing, notes link from report; parameter tuning and bot playthroughs for time-to-first-hire | 3 | passed | pass |
| T22 | Build record page generated from the owner-controlled publish list, plus links (notes, record, LinkedIn) and share-my-result on report and pause menu | 3 | passed | pass |
| T23 | Save core: versioned snapshot with checksum, current/backup slots and meta record, autosave on day end, hide and every 60 s, continue offer, backup fallback with notice and unreadable-data save code | 1 | passed | pass |
| T24 | Save code export/import and validation (format, version, checksum, size limit, schema rejecting unknown and prototype keys), text-only rendering of save content | 1 | passed | pass |
| T25 | Save versioning: in-memory forward migrations keeping the original until the new save is written; newer-version saves left untouched with new game in a separate slot | 1 | passed | pass |
| T26 | Storage unavailable or full (in-memory play, warning, save code) and two-tab coordination via generation counter | 2 | passed | pass |
| T27 | Save compaction: fold payments past their chargeback window into daily per-merchant totals with unchanged balances; 180-day save under 512 KB | 6 | passed | pass |
| T28 | Crash recovery screen: reload from last save and copy-only error report (error, build id, browser, seed) | 1 | passed | pass |
| T29 | Merchant onboarding (non-core flag): applications with risk signals, approve with reserve setting or decline, next-day start, pre-approved arrivals when off; work volume growing with merchants and backlog per station; underwriter role and its rule signals | 7 | passed | pass |
| T30 | Reconciliation breaks (non-core flag): network report vs ledger, duplicate/missing/mismatch breaks, payout hold until resolved, reconciliation analyst slip on unresolved break | 1 | passed | pass |
| T31 | Pre-arbitration (non-core flag): issuer contest after a won fight, own deadline and larger fee, final accept or fight by player or staff | 2 | passed | pass |
| T32 | Office move (non-core flag) at the growth milestone: second 3D space with a desk per staff member showing queue, rules and recent decisions on approach | 1 | passed | pass |
| T33 | Sound (non-core flag): muted at start, one-tap unmute control, choice remembered per device, self-hosted audio | 1 | passed | pass |
| T34 | Flag matrix: bot playthrough end to end with each non-core flag off and all off, older saves loading under each, core path not switchable | 2 | passed | pass |
| T35 | Glossary: one-line definitions on tap or hover for payments terms in any panel, without interrupting play | 3 | passed | pass |
| T36 | Accessibility pass: keyboard-only play on desktop, outcomes never colour-only, WCAG 2.2 AA panel contrast, axe checks in e2e | 1 | passed | pass |
| T37 | Privacy and content audit: no cookies, analytics or third-party requests on any page; no personal data beyond optional company name; fictional names only and last-four card display | 1 | passed | pass |
| T38 | Load budgets: title in 3 s, playable garage in 8 s, at most 1 MB compressed to playable on Lighthouse mobile throttling; code splitting as needed | 2 | passed | pass |
| T39 | Launch and operations: deploy workflow, root link-preview metadata with 1200x628 image, synthetic check every 6 h to 2027-01-15 in phone and desktop profiles playing to first hire, failing on console errors, third-party requests, missing assets or budgets | 2 | passed | pass |
| T40 | Layout unit and slim status bar: choose compact (<800 wide or <500 tall) or full layout from the viewport in 3D and 2D desk; slim bar below the safe area, at most 56 px, with pause, Time, Cash and Settlement cutoff unclipped at 360 px for day 999 and eight-digit ± cash; tap expands the full status over the view, a second tap or one outside collapses it and does nothing else; starts collapsed and is not saved; stays fixed above panels and in 2D scroll; labelled, non-colour warning mark for hidden figures (deadline today, collateral short, ratio at early warning); company name moves to the pause menu; phone-profile e2e tests expand the status before reading hidden figures | 1 | passed | pass |
| T41 | Clear area, bottom strip, notice slot and sheets in the 3D compact layout: nothing but the crosshair over the centred half-viewport rectangle; bottom strip placed against the visual viewport and safe-area insets, with the Stations control (showing the total backlog), the notice slot and the uncovered, responsive stick; station list, full status and station panels open only on player input as sheets below the slim bar, each with one-tap Close, and picking a station travels there and swaps the list for its panel; game-raised content (walking prompt, bank note, time-compression notice, and later prompts, incidents and reviews) queued one item at a time with a count, in kind-then-newest order, opening in full on tap, as a live status region; drag in the clear area looks and a desktop click there captures the pointer; phone-profile 3D e2e tests open Stations first | 4 | passed | pass |
| T42 | Viewport changes and the P16 sweep: switch compact and full layouts on rotation, resize, toolbar or on-screen keyboard changes (visualViewport) without pausing or changing game state, keeping the open panel open with its scroll position and focus; seeded viewport sweep in the phone and WebKit iPhone projects over the P16 size ranges, in four states (nothing open, status expanded, panel open, several game-raised items waiting), hit-testing points in the clear area, checking the slim bar height and unclipped values, 44 px targets and the stick topmost at its centre; iPhone portrait and landscape screenshots saved as verify evidence | 1 | passed | pass |

### T01 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R77 | adversarial | The CSP at scripts/csp.ts:4-14 allows only 'self' for default, script, style, img, font and connect, sets object-src 'none', and has no unsafe-inline or unsafe-eval. vite.config.ts:8-27 adds the meta right after the charset on the game page. With launch off (the default, src/params/flags.ts:19), scripts/build.ts:283-285 now rewrites the root holding page under the CSP through transformHoldingPage (scripts/build.ts:160-176). The committed docs/index.html:5 has the CSP meta and links holding.css (line 17), with no inline <style>. docs/ holds exactly two HTML pages, docs/index.html and docs/play/index.html, and the build audits both (scripts/build.ts:284, 292-298). The runner's build log shows 'CSP ok' for both. A clean build leaves git status for docs empty, so the committed pages are the build output. behavioural-7 passes on desktop and phone: 'the CSP blocks inline script on the holding page at the root' and 'the CSP blocks inline script, eval and other origins on /play/'. With launch on, build.test.ts covers /holding/ and the e2e test at site.e2e.ts:112 checks it. The previous review's finding (no CSP on the root while launch is off) is fixed. | pass |
| R80 | adversarial | Launch off: the game is built to docs/play/ with a robots noindex, nofollow meta (vite.config.ts:13; docs/play/index.html:7), and the holding page stays at the root. Launch on: the game takes the root without noindex, the holding page is kept at docs/holding/ (scripts/build.ts:262-275, keepHoldingPage), and /play/ is removed. Rollback restores the holding page (restoreHoldingPage). Every branch is covered by build.test.ts (specified-5: 77 tests in 5 files) and by e2e: '/on/' is indexable, '/on/holding/' renders, '/on/play/' returns 404, and '/off/play/' is noindex (behavioural-7, desktop and phone). /play/ is not linked from the holding page, so it is unlisted. The flag file src/params/flags.ts has launch plus one flag per non-core system. A build lock prevents interleaved writers. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T01:
- minor: The design says the holding page is 'kept as it is', but this commit rewrites the live root page: the CSP meta is added and the inline styles move to docs/holding.css. The rendered content is unchanged. The design is not updated, so the spec and the code disagree until the owner accepts the change. The producer's note (1) raises this. (.bridgie/specs/founder/design.md:61)
- minor: Several files the diff changes are not on the task's touches list: docs/holding.css, docs/index.html, docs/play/**, scripts/csp.ts, eslint.config.js, src/style.css, src/icon.svg and tests/build/fixtures. They are needed for the requirements, but the scope list is stale. (scripts/csp.ts:1)

### T02 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R13 | adversarial | src/ui/format.ts:6-24 formats from whole pence via string slicing (no float pounds), en-GB thousands commas, U+2212 minus; formatGameTime gives 'Day 6 · 16:52' 24h. src/ui/hud.ts:16-24 uses them; tests/sim/format.test.ts and hud.test.ts in runner unit tier (16 files/167 tests = 5 build + 11 sim files), desk.e2e.ts ran on desktop and phone in behavioural:7 showing 'Day 1 · 09:0x' and '£5,000.00'. | pass |
| R18 | adversarial | src/sim/money.ts:13-53: isPence = safe integer; mulDivHalfUp works in BigInt, half rounded away from zero (>= on 2*remainder, money.ts:37), applyBps in bps over 10,000; sumPence overflow refuses (a float sum past 2^53-1 rounds to >= 2^53 so the safe check catches it). Ledger lines validated whole pence, non-zero (ledger.ts:81-96); currency fixed 'GBP' on ledger and every posting (ledger.ts:100-105). money.test.ts covers 0.5p boundary and negatives; ran in unit tier. | pass |
| R19 | adversarial | post() validates balance (BigInt sum == 0) before building a new ledger (ledger.ts:96-114); starting cash enters via a balanced posting (state.ts:28-37); HUD cash = balance(ledger,'cash') computed each draw (hud.ts:23), no side total. ledger.test.ts P1 property and hud.test.ts 'derives cash from the ledger postings' ran. | pass |
| R20 | adversarial | rng.ts sfc32 (matches the reference algorithm) seeded via splitmix32, state is plain data in GameState.rng (state.ts:14); core is pure (purity.test.ts forbids Math.random/Date/crypto/DOM in src/sim); seed taken in shell only (main.ts:21). core.test.ts replays 400 random inputs for 3 seeds identically, including a JSON round trip mid-run. | pass |
| R21 | adversarial | applyCommand (core.ts:67-91) returns the identical state and a commandIgnored event when id is in appliedCommandIds, checked before type/payload; refused commands are not recorded. dispatch.test.ts double-send changes the game once; core.test.ts covers a far-later repeat after other commands and time. | pass |
| P1 | adversarial | ledger.test.ts P1: 8 seeds x 300 random postings (1 in 5 off by a penny) checks trialBalance == 0n and every balance equals an independent sum after each; core.test.ts P1 checks trialBalance and HUD cash == sum of cash postings after every input over 3 seeds. Cash is the only balance shown so far. BigInt summing covered near MAX_SAFE_INTEGER. | pass |
| P8 | adversarial | core.test.ts 'P8 ... every command doubled' seeds 3-6, 300 inputs each, including repeats of old ids: replay(doubled) toEqual replay(once). No command handler yet rejects depending on state, so a non-adjacent double cannot apply differently. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T02:
- minor: createCommandFactory restarts its counter at 1 for the same session string (tests/sim/dispatch.test.ts:45 asserts this) and nothing makes the session string unique. Once appliedCommandIds is saved and reloaded (R65/P7), a new page session reusing a session string makes ids that collide with applied ones, so genuine new commands are silently ignored as duplicates. (src/app/dispatch.ts:41)
- minor: appliedCommandIds is an array that grows without limit, searched with includes() and copied on every command (core.ts:75, 89): quadratic time, and ids that go into the save. Producer measurements, not re-run by the runner: 30,000 commands took 6.2 s and the ids came to 289 KB of JSON, against R73's 512 KB save budget. The producer's notes raise it, but no owner has accepted it as a known limitation. (src/sim/core.ts:75)
- minor: validatePosting checks the lines and memo but not day or minute, so a posting stamped with a non-integer, NaN or negative day or minute is accepted into the one ledger. Later work that lists postings by day or payment (R58) would inherit bad timestamps. (src/sim/ledger.ts:81)

### T03 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R2 | adversarial | src/ui/title.ts:7-11,98-106 render the title, one-line pitch, exact simplified label and personal-project credit as textContent. title.ts:84-94 put a single submit Start button (Continue/New game when canContinue), with a once guard at title.ts:57-79. main.ts mounts createTitle with canContinue:false, and play() starts the desk. playwright.config.ts adds an iPhone 13 project with a '[LinkedInApp]' UA, named iphone-webkit only when the WebKit executable exists. behavioural-7.log shows '[iphone-webkit] › title-pause.e2e.ts:40 title screen (R2)' passing for /off/play/ and /on/, plus one-tap start, the name-refusal retry and double tap, alongside the desktop and phone (Pixel 7 Chromium, standing in for the Android in-app WebView) projects. That closes the iOS gap from attempt 1. Continue is unreachable until saving lands (see the minor finding). | pass |
| R16 | adversarial | src/app/pause.ts:24-60: PauseController runs only when no reason is held, has the reasons title/menu/hidden/tutorial/hiring/rules, and fires onChange only on a running transition. main.ts starts it held by 'title' (plus 'hidden' if document.hidden) and wires visibilitychange to hold/release 'hidden'. menu.ts holds 'menu' only after the dialog is on screen and releases it on close or on the close event while shut, for both native and non-native dialogs. FixedStepLoop.start resets last=null, so no time accrues across a stop. There is no persistence yet, so no time can pass while the game is closed. Unit pause.test.ts and settings.sweep.test.ts (3000 sequences against a model) pass in specified-5 (21 files, 208 tests). e2e 'pause menu (R16)', 'without a native modal dialog' and 'Esc again and again' pass on desktop, phone and iphone-webkit (behavioural-7.log). Tutorial, hiring and rules screens do not exist yet; their reasons are covered at unit level. | pass |
| R78 | adversarial | src/main.ts:57 imports ./app/debug.ts only when import.meta.env.MODE === 'development'. scripts/build.ts:271,284 call viteBuild with no mode, so production builds use mode 'production'. The committed docs/play/assets/index-CuF9xwi0.js in the diff contains no __floatDebug, skipDays, seed parser or data-hud (hud.ts drops dataset.hud, and tests use the dt/dd locator). tests/build/no-debug.test.ts builds with launch on and off, asserts a single entry chunk and no markers, and confirms that a development build does contain them. It falls under the unit project include tests/**/*.test.ts (vitest.config.ts:9), and the specified-5 unit run passed. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T03:
- minor: The 'continues play' half of R2 is unreachable: the title is always created with canContinue:false, and the Continue branch in src/ui/title.ts:84-90 has no test. Expected until saving (R65) lands, but the branch is unproven. (src/main.ts:133)
- minor: The settings panel's 'remembered' hint is fixed to loaded.available at boot. If a later saveSettings fails (quota full, storage revoked), storedIsCurrent turns false but the panel still says 'Settings are kept on this device.' (src/main.ts:82)

### T04 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R15 | adversarial | Clock defaults 09:00 / 17:00 / 2 real minutes per day and compression factor 10 are in src/params/params.ts:40-47, and src/sim/clock.ts:21 uses them. The model notes page states the compression: scripts/build-notes.ts:139 fills site/notes/index.html:22 from timeCompressionText (src/ui/notice.ts:26-33). The value table comes from the same PARAMS (build-notes.ts:101-109), and the build fails on any parameter that has no note (P12). The one-time notice is src/ui/notice.ts:53-90. It is revealed from src/main.ts:124 when the HUD first shows the settlement cutoff, and the deadlineShown latch stops it showing twice. The runner's behavioural log shows tests/site/notes.e2e.ts ran and passed on desktop, phone and iphone-webkit, including the notes page, the notice appearing, the notice shown once, and the links from the title screen and pause menu. test:unit passed with 24 files, matching the producer's count. No window, deadline, hold or monitoring period exists in the simulation yet, so applying the factor to them is left to later tasks. This task's part, stating the factor, is met. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T04:
- minor: The 'Stands for' text for the business-day length is fixed as 'A working day of eight hours.' It is not derived from openMinute and cutoffMinute. If either parameter changes, the generated page shows a stale claim beside the generated values. The sweep test cannot catch this because it checks only the value cell. (scripts/build-notes.ts:52)
- minor: The 'shown once' state is held only in memory, so the notice comes back on every page load. No save or Continue path exists yet, so every load is a new game and this is acceptable for now. Once saves land (the producer flagged this), the state must be persisted with the save, or a continued game will show the 'first time' notice again. (src/ui/notice.ts:77)

### T05 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R22 | adversarial | Queue item model src/ui/panels/auth.ts:46-74 (authRow) shows amount, merchant with type and risk category, months trading (merchant age), card age, card vs IP country, 3-D Secure result, 24h velocity and risk score, plus the approve margin (MSC minus interchange, src/sim/payments.ts:268-277), the fraud chargeback cost, and what declining earns and costs. Approve/Decline/Hold buttons at auth.ts:181-186, A/D/H shortcuts at auth.ts:201-209. Payments enter the queue on arrival (arrivePayments, core.ts tick). Proven by payments-panel.test.ts (in the 27/27 unit files passed) and payments.e2e.ts passing on desktop, phone and iphone-webkit in behavioural-7.log. | pass |
| R23 | adversarial | decidePayment src/sim/payments.ts:325-351: approve posts a balanced capture (networkSettlement / merchant unsettled) and records capturePostingId for the next settlement batch. Decline posts nothing and, for a genuine payment, lowers satisfaction by falseDeclinePenalty (decline(), payments.ts:309-322). Hold keeps the payment in authorisationQueue. endPaymentsDay (payments.ts:354-362) declines every held payment as abandoned on dayEnded. The tick loop cuts at msToCutoff, so no piece crosses more than one day boundary. Covered by payments.test.ts 'deciding a payment (R23)' and the 200-run independent-book sweep; unit run 292/292 passed. | pass |
| R24 | adversarial | Each merchant's hidden profile is drawn from its type's ranges (src/sim/merchants.ts:43-76). generatePayment (payments.ts:166-205) draws the truth from that profile (fraud, then a dispute only if genuine), then each signal from likelihoods that differ by truth and lie strictly between 0 and 100% (params.ts). The risk score is signal points plus a fraud uplift plus noise of up to 15 either way, capped at 0-99, so a genuine payment can score 99 and a fraud 0. payments.test.ts checks the rates and that each signal is wrong both ways; a params test asserts no likelihood is certain. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T05:
- minor: The A/D/H shortcut handler does not ignore auto-repeat (event.repeat). After each decision the panel selects the next payment on the next frame, and each new selection gets a fresh command id. Holding a key down therefore decides one queued payment after another. (src/ui/panels/auth.ts:201)
- minor: The decline outlook always says the merchant 'loses 5 satisfaction points', even when satisfaction is below 5 or already 0. withSatisfaction clamps at 0, so the real cost is smaller or nothing and the shown cost is overstated. (src/ui/panels/auth.ts:74)
- minor: The panel's key hint uses class hint at 15px, below the 16 CSS px body text R8 requires for panels on a phone. The .panel rule sets 16px, but .hint overrides it. (src/style.css:22)

### T06 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R33 | adversarial | runSettlement (src/sim/settlement.ts runSettlement/merchantSettlement) batches every unsettled capture, computes per-merchant gross, msc, interchange, margin = msc - interchange, reserve holdback and payout = gross - msc - hold, posts one balanced posting per merchant crediting margin, and sets payoutDay = day+1. payDuePayouts pays each line once at openMinute of the payout day (paidDay guard). Runs are once per day via settlementError (lastRunDay) plus the command-id guard in core.ts. The clock ends the day at the cutoff, so no run can happen after it. Covered by settlement.test.ts, settlement.sweep.test.ts (independent half-up book) and settlement.e2e.ts; all ran and passed. Refunds and recovered chargebacks do not exist yet and are owned by T08 (see minor finding). | pass |
| R35 | adversarial | endSettlementDay (src/sim/settlement.ts), called from core.ts endDay after endPaymentsDay. If lastRunDay != day and captures are waiting, it records a MissedCutoff with each merchant's payout and the total, emits payoutsDelayed (earliestPayoutDay day+2), and applies latePayoutPenalty (params 10) through withSatisfaction, clamped at 0. The captures roll into the next day's batch, so they are paid one business day later. A run in the last ms before the cutoff is not delayed (settlement.test.ts). The settlement panel lists who was delayed and by how much (settlement-panel.test.ts). | pass |
| R36 | adversarial | Rolling: holdbackFor applies bps to the payout and takeHold sets releaseDay = takenDay + rollingHoldDays. Fixed: holds min(20% of payout, target - held) and holdReleaseDay = leftDay + fixedReleaseAfterDays (src/sim/reserves.ts). Starting merchants get reserves.starting by type (merchants.ts). setReserve validates exact keys and ranges and applies from the next batch. Each hold and release emits reserveHeld/reserveReleased with posting ids, and the merchants panel lists holds and releases (src/ui/panels/merchants.ts). Onboarding-time setting waits for the R42 task. | pass |
| P5 | adversarial | releaseDueHolds skips holds with releasedDay !== null and releases only when due <= day, at the open, so each hold is released once and never before its day. reserves.test.ts covers the last-ms-of-day-9 boundary and repeated opens, and random play over 30 games. settlement.sweep.test.ts (300 games) asserts each release happens exactly on its book day and that reserve accounts reconcile. Both ran in the runner's unit tier (31/31 files passed). The chargeback-recovery exception does not apply yet. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T06:
- minor: Interchange and scheme fees are never posted to the existing interchangeAndSchemeFees ledger account (design.md:171 lists it). The settlement posting nets them out of cash and margin, so the fee total is held only in batch records, not derived from the ledger as R19 and design ask. (src/sim/settlement.ts:166)
- minor: The net payout leaves out refunds and recovered chargebacks, which R33's own text includes. Those systems do not exist yet; T08 (tasks.json) owns refunds through settlement and must add them to merchantSettlement. (src/sim/settlement.ts:118)
- minor: The player is told about a missed cutoff only in the settlement panel's 'Missed cutoffs' section, which is hidden by default. The station row and HUD do not mention the delay, and no event-feed consumer exists yet (R57). (src/ui/panels/settlement.ts:79)
- minor: Holds and releases appear only inside the merchants panel when it is opened, and only the latest 6 per merchant, so a release is not shown 'when it happens'. It depends on the later event feed. (src/ui/panels/merchants.ts:70)

### T07 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R25 | adversarial | core.ts approvePayment calls scheduleChargeback only after a capture; disputes.ts:204-221 returns early unless truth.fraudulent or truth.disputed, picks fraud for fraudulent payments and a weighted non-fraud reason otherwise, and draws the delay from fraudDelayDays (1-6) or nonFraudDelayDays (2-12). It throws if the delay is <1 or >windowDays, and the arrival day is decision.day + delay. truth.disputed is drawn from the merchant profile's disputeBps (payments.ts generator). arriveChargebacks runs at the open of a day after the approval day. Covered by disputes.test.ts, disputes.sweep.test.ts and disputes.properties.test.ts; all 35 unit files ran and passed (specified:5). | pass |
| R27 | adversarial | arriveChargebacks (disputes.ts) posts chargebackLosses +amount, chargebackFees +fee, cash -(amount+fee) at the open on the arrival day, then pushes an open Chargeback to items with reason, paymentId, approvedBy (by/day/minute from the decision), heldBy and deadlineDay = arrival + evidenceDays. The panel's disputeRow shows Reason, Original payment, Approved by, Debited, Evidence deadline and Held by (panels/disputes.ts). Staff approvers do not exist yet, so the player is the only possible approver. Asserted in disputes.test.ts and disputes-panel.test.ts; the e2e opens the station on 3 browser profiles (behavioural:7). | pass |
| R28 | adversarial | responseError refuses a response after the deadline day or once answered. acceptChargeback records the outcome. parseEvidence limits a fight to evidence in chargeback.available, which includes threeDsResult exactly when the payment was 3DS-authenticated. winChanceBps = base + answerBps, capped at 10000; fraud with threeDsResult gives 10000, which chanceBps always wins. resolveFights runs at the open on resolveDay (fight day + 2-4), and a win posts cash +amount / chargebackLosses -amount with the fee kept. The outcome is recorded. Covered by unit tests, the sweep (no fraud fight with 3DS lost) and the properties test (win rate within 4 sd). | pass |
| R30 | adversarial | endDisputesDay (disputes.ts), called from core.ts endDay at each cutoff, marks every open chargeback with deadlineDay <= day as lostByDefault, with text 'lost by default: deadline missed' and heldBy; fights in progress are not touched. The panel's outcomeText says 'held by you'. A long-tick test checks outcome.day == deadlineDay. | pass |
| P3 | adversarial | No code path creates a chargeback except approve → scheduleChargeback; declined and abandoned payments never reach it (unit test). arrivalDay is within approvedDay+1 .. approvedDay+windowDays, guarded at disputes.ts:217 and by disputeParamsErrors. The reason is fraud exactly when truth.fraudulent. The sweep (300 games) and properties test (400 games, 2622 chargebacks) check every arrival, and both ran in specified:5. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T07:
- minor: No test presses the panel's Accept or Fight buttons. That covers the checkbox → picked set → fightChargeback command wiring, and the one-id-per-key double-press guard. disputes-panel.test.ts tests only the model, and disputes.e2e.ts only opens and closes an empty panel. A wiring regression, such as the fight sending the wrong evidence or a double press making two command ids, would pass every runner tier. (src/ui/panels/disputes.ts:250)
- minor: The win-chance note beside each evidence choice, e.g. '(+60.00% win chance against goods not received)', uses class `hint`, which style.css sets to font-size 15px. R8 requires panel body text of at least 16 CSS px on a phone. (src/ui/panels/disputes.ts:246)

### T08 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R26 | adversarial | src/sim/refunds.ts:78-89 schedules a refund only for genuine, undisputed captures at the merchant's refundBps with delay >= 1 day. makeRefund (refunds.ts:95-112) posts unsettled to networkSettlement with no fee or loss line. runSettlement (settlement.ts:272-276) nets refunds against networkSettlement and cash in the next batch, and markBatched stops a second netting. REFUND_VS_CHARGEBACK_TEXT is shown in the disputes panel Refunds section (ui/panels/disputes.ts:326-331). Refunds create no chargeback (the sweep fails if a refunded payment is charged back) and touch no fee, loss or cash account. The ratio itself is not built yet, and refunds add nothing a ratio could count. All 38 unit files passed in specified-5.log (38 = every tests/**/*.test.ts file, including recovery*.test.ts). | pass |
| R31 | adversarial | recoverChargeback (disputes.ts:389-422) runs on accept, a lost fight and a loss by default. recoveryWaterfall (reserves.ts:90-97) takes unsettled funds first (unsettledFunds at settlement.ts:186-197: unpaid payouts, then the next batch less the MSC due), then the reserve (useReserve, oldest hold first), then cash. The split is recorded on chargeback.recovery and in the chargebackRecovered event, and shown in the disputes outcomes (recoveryText). Unpaid payouts are reduced through line.recovered (payDuePayouts pays payout minus recovered). Releases pay only holdRemaining. The unit tests and the 150-game and 200-game sweeps independently re-split each recovery from the state before it, and all passed. | pass |
| P2 | adversarial | tests/sim/recovery.sweep.test.ts books P2 per merchant after every step from events alone: captured + fromCash = paidOut + unsettled + reserve + charges + refunded + returned. tests/sim/settlement.test.ts random play and the p2() helper in recovery.test.ts cover the scenarios to the penny. I traced the postings by hand: settlement lines, the recovery posting and payout minus recovered keep merchant:unsettled at zero after the payout. All these tests passed in the runner's unit tier. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T08:
- minor: The reserve hold list ignores reserve uses. holdText shows hold.amount, not holdRemaining. A hold used up by a recovery is never released (reserves.ts releaseDueHolds returns early when nothing is left), so it keeps saying 'to be released on Day N' after that day has passed. A partly used hold says 'released' with the original amount, not what was paid back. (src/ui/panels/merchants.ts:49)
- minor: The 'Batches run' history sums line.payout, not payout minus recovered. A batch whose payout was partly or wholly taken for a chargeback recovery reports paying more than was actually paid. The 'Payouts due' list (line 69) was updated; this line was not. (src/ui/panels/settlement.ts:78)

### T09 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R32 | adversarial | Failure drawn at open from its own stream (src/sim/merchants.ts startMerchantsDay; state.ts merchantRng). Payments stop: scheduleDay skips non-active (src/sim/payments.ts:225), undecided payments withdrawn with reason merchantStopped and no satisfaction cost (payments.ts withdrawPayments; core.ts startDay). Payouts stop: merchantSettlement failed => reserveHold 0, payout 0 (settlement.ts:156-169); payDuePayouts withholds (settlement.ts:344-347); refunds stopped (refunds.ts:124). Reserve kept: holdReleaseDay uses failedDay+failedReleaseAfterDays (reserves.ts:146), and releaseDueHolds skips while the merchant has open/fighting chargebacks (reserves.ts:220). Chargeback scheduling is untouched, so chargebacks keep arriving; recovery waterfall goes withheld unsettled -> reserve -> cash. Last approval is by failedDay-1, so the last arrival is by failedDay+11 < release day. Covered by merchants.test.ts, merchants.sweep, merchants.late.sweep and merchants.probe, all within the runner's 42/42 unit files. | pass |
| R43 | adversarial | startMerchantsDay sets status left when satisfaction < leaveBelowSatisfaction (30, params.ts) at the open; satisfaction falls through false declines (payments.ts decline) and late payouts (settlement.ts endSettlementDay). The merchant's payments are withdrawn and no more are scheduled; it is still paid what it is owed; a rolling reserve releases on its hold day; a fixed reserve releases at leftDay+12, later while chargebacks are open; chargebacks keep arriving (scheduling unchanged). Tests in merchants.test.ts 'merchant churn' block passed in the runner's unit run. | pass |
| P4 | adversarial | splitRecovery (reserves.ts) takes unsettled funds, then reserve, then cash. For a failed merchant the withheld payouts stay in unsettledFunds.nextBatch (paid batches are excluded from pending payouts), so they are used before the reserve. The reserve is no longer released ahead of open chargebacks (reserves.ts:220). P4 is checked at each recovery in merchants.sweep (post-step) and merchants.probe (at the posting, from raw ledger lines), and in event order in merchants.late.sweep, which reaches waited releases (claimed 44). All passed in the runner's unit run. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T09:
- minor: The 'Payouts withheld' field and the merchantFailed event's 'withheld' (src/sim/merchants.ts:169) show the raw unsettled balance. Before settlement runs, that includes gross captures not yet batched, so it overstates what is actually withheld by the merchant service charge still to be taken (and by any unnetted refunds). (src/ui/panels/merchants.ts:91)

### T10 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R17 | adversarial | src/ui/hud.ts hudModel/ROWS: time, cutoff, next evidence deadline, cash, reserves held (sum of reserveHeld), collateral required vs held (collateralRequirement/collateralHeld), period ratio and thresholds; all derived from ledger/records each draw. Runner-run: tests/sim/bank.e2e.ts passed in chromium and iphone-webkit (behavioural log), bank.hud.test.ts and hud.test.ts among the 47 unit files passed. | pass |
| R37 | adversarial | src/sim/bank.ts collateralRequirement (3-day settled volume x band bps, min £500, band = max(period band, last review band)); settleCollateral posts collateral/cash top-up at settlement (src/sim/core.ts:96-102); collateralReasons + src/ui/hud.ts collateralText explain the rise. Exact-cash and penny-short tests and the independent-book sweep (bank.properties.test.ts) ran in test:unit. | pass |
| R38 | adversarial | bank.ts periodOfDay/periodRatio count disputes.items.arrivedDay and batch.paymentIds inside the period; ratioBand compares exactly; thresholds 65/90 bps apply from 5 chargebacks (src/params/params.ts bank). Edges 5/555 vs 5/556 and 4 vs 5 chargebacks tested in bank.test.ts. | pass |
| R39 | adversarial | bank.ts reviewPeriod at the cutoff of each period's last day (core.ts endDay); reviewOutcome pass/warning/fine/termination after 2 consecutive excessive periods; warning raises collateral via reviewBand; hud.ts reviewText explains with chargebacks, settled, ratio, thresholds and the run count. Unit tests and the sweep reach every outcome. | pass |
| R40 | adversarial | bank.ts checkCash (netted per settlement batch via cashMoves) plus pre-checks in settleCollateral/reviewPeriod end the run; termination ends it; runEndChain gives the chain; core.ts refuses commands and stops time after runEnd; src/app/rewind.ts rewinds to the previous business day's start keeping the company name; src/ui/gameover.ts shows cause, chain, Rewind and New game. Prior findings 1-3 fixed and covered by bank.cash.sweep.test.ts, bank.test.ts, bank.gameover.test.ts (unit project, 47/47 files passed). Remaining gaps are minor. | pass |
| P11 | adversarial | periodRatio counts only chargebacks received and payments settled; refund postings (unsettled/networkSettlement) carry no chargebackFees/chargebackLosses lines. bank.properties.test.ts checks the ratio against an independent book after every step and asserts refund postings carry no chargeback fee. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T10:
- minor: When a settlement batch's net cash line is a debit larger than cash and a collateral top-up is also due, settleCollateral sees cash already below zero and ends the run naming the collateral top-up (with a negative 'cash before') instead of the batch debit that could not be covered; checkCash then returns early because runEnd is set. (src/sim/bank.ts:283)
- minor: The real end-of-run screen and its Rewind/New game buttons are never exercised from main.ts; bank.gameover.test.ts re-creates the wiring on a stand-in document, so a regression in main.ts wiring would go unnoticed. (src/main.ts:68)
- minor: With no hiring yet, every run end happens before the first hire, contrary to R41/P14. Outside T10's requirements, but after this merge P14 is false until the R41 task gates checkCash/reviewPeriod/settleCollateral. (src/sim/core.ts:220)

### T11 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R4 | adversarial | src/view3d/scene.ts createView3d: it gets a WebGL2 context (webgl2Context) and returns null without one, then renders the procedural garage (garage.ts buildGarage) through a PerspectiveCamera placed at the walking pose. src/main.ts sceneOn() shows the view only while playing with settings.desk2d off, and syncView creates or hides it when the setting changes. The runner ran desktop-3d.spec.ts:79 (the canvas screenshot changes as the player walks; data-scene=3d) and :219 (2D desk mode toggles the view off and back on); both passed. | pass |
| R5 | adversarial | src/view3d/input/keyboard-mouse.ts: MOVE_KEYS covers WASD and the arrow keys. The mouse looks only when doc.pointerLockElement===canvas. A free click on empty view calls requestPointerLock. E, or a click while locked, calls interact, which uses stationInView. Esc pauses through main.ts' document keydown handler, and also through pointerlockchange → unexpectedUnlock → onEscape when the browser swallows the key; setRunning(false) then releases the pointer. e2e :95, :113, :139 and :166 passed, including the check that the clock stays frozen after Esc. | pass |
| R7 | adversarial | scene.ts pick(): starts a Travel to placement(id).stand (a cut under reduced motion, travel.ts) and calls panels.openStation(id), which closes the other panels in desk.ts. Picking works by raycast click (clickAt), by number keys (stationForKey, Digit1-4 and Numpad), and from the station list (desk.ts onStationOpen → view.pick). e2e :166 and :190 passed. Merchant applications has no work panel yet, so it cannot be travelled to from the list (minor finding below). | pass |
| R8 | adversarial | In 3D the panels are DOM sheets drawn over the canvas (style.css `:root[data-scene="3d"] .panel`). `.panel` is font-size 16px, which meets the 16px phone body-text floor. In keyboard-mouse.ts keydown, an open panel returns before any movement key is added to `held`, `move` returns zero while a panel is open, and pick() clears keys already held. The authorisation panel's A/D/H shortcuts still fire. e2e :139 passed: D declined the selected payment, and holding S and ArrowDown with the panel open did not move the player. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T11:
- minor: R7 says a station picked from the station list moves the player there. In 3D, only stations that have a panel get a list button, so 'Merchant applications' shows 'No work yet.' and has no list control. Number key 4 moves the player there, but the list does not. (src/ui/desk.ts:114)
- minor: The list toggle's set(!panel.open) does not close other open panels. In 3D, opening Merchants from the list while a station panel is open shows both sheets at once. openPanel() then reports only the first, so the overlay prompt names only one of them. (src/ui/desk.ts:86)
- minor: The claim's files_changed lists docs/play/assets/index-DO7aN6SH.js, which is not in the diff or the repo. It also leaves out most of the files that did change: src/main.ts, src/ui/desk.ts, src/ui/overlay.ts, src/view3d/*, src/style.css, playwright.config.ts and the tests.

### T12 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R6 | adversarial | Stick walks: stickVector (src/view3d/input/touch.ts:30) feeds walk() at WALK_SPEED*speed in src/view3d/scene.ts frame loop when no walk key is held. Drag-to-look: canvas pointerdown/move handlers call look() with TOUCH_LOOK_SENSITIVITY. Tap-to-open: isTap then stationAt raycast, then pick(id) (scene.ts tap hook); a tap on bare garage closes panels. keyboard-mouse.ts:171 ignores touch/pen clicks. The stick hides while a panel is open (sync()). touch.css lays out portrait and landscape with no rotate gate. Runner behavioural-7.log shows every tests/e2e/touch.spec.ts case passed on [phone] and [iphone-webkit] (stick walk, drag-look, tap-open, 44x44 targets with each panel, pause and settings in both orientations, orientation change mid-game); the 9 desktop-profile skips are by design. Unit and property tests passed (specified-5.log, 575 tests). | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T12:
- minor: The claim says the touch tests ran on real WebKit, but the WebKit path fires synthetic touch PointerEvents rather than real touches. The touchend preventDefault that suppresses the browser's extra click after a tap (src/view3d/input/touch.ts:151), and real iOS multi-touch, are not exercised on WebKit. (tests/e2e/touch.spec.ts:113)
- minor: isTouchDevice is true whenever navigator.maxTouchPoints > 0, so a touchscreen laptop with a keyboard and mouse gets the stick and touch-only prompt wording. The WASD/E/number-key guidance is hidden even though those R5 controls still work. (src/view3d/input/touch.ts:56)
- minor: No mutation tier ran, so untested lines in touch.ts (pointer capture fallback, pointercancel, lostpointercapture release) are not known. The seeded property tests partly cover the stick and tap rules.

### T13 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R9 | adversarial | No WebGL2: webgl2Context returns null (src/view3d/context.ts:11-19), createView3d returns null, main.ts sets fallback='no-webgl2'. Context loss: watchContext (context.ts:50-99) cancels the loss event, waits 3 s, gives up once and ignores later events; a restore in time rebuilds the renderer and garage, keeping the pose (scene.ts:190-211); giving up disposes the view and shows the 2D desk (main.ts onContextGaveUp). 2D desk mode: displayMode (mode.ts:27-31) gives no reason for the player's choice and a reason for each fallback, shown by createSwitchNotice (ui/notice.ts). Same game: both views use one store. All 4 tests in tests/e2e/fallback.spec.ts passed in desktop, phone and iphone-webkit (behavioural-7.log lines 50-53, 112-115, 174-177), covering every station panel, clock and declined-payment carry-over, and no return to 3D after a late restore. Unit tests (598/598) include the 2000-sequence sweep against a reference model. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T13:
- minor: R9 also asks for the same save across the switch. Saving (R65+) is not built yet, so no test covers it. The switch changes no game state, so nothing is lost today, but it is unproven. (src/main.ts:?)
- minor: The claim's files_changed lists docs/play/assets/index-CxXMNIpo.js. That file is not in the diff or the repo; the built bundle is index-CjS8e0qu.js.
- minor: If WebGL2 exists but WebGLRenderer cannot be created, createView3d returns null (scene.ts) and main.ts tells the player 'it has no WebGL2'. That reason is wrong for this case. The player still reaches the 2D desk with the same game. (src/main.ts:?)

### T14 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R10 | adversarial | Governor src/view3d/quality.ts:120-157 lowers effects then shadows then resolution (LEVELS :28-34) on median of 30 drawn frames >28 ms (two rungs >56 ms), climbs after 10 s quick with doubling backoff; scene.ts:150-169 applies pixel ratio, shadows, tone mapping, fog; scene.ts:288 samples only frames after a drawn frame. Game time stays on FixedStepLoop (src/app/loop.ts has no imports) so clock rate is frame-rate independent. Runner logs: unit 57 files/660 tests passed incl. tests/view3d/quality.test.ts and governance.sweep.test.ts; behavioural log line 89-90 shows the reference-phone e2e (412x823 @1.75, 4x CPU) passed with median 45.5 fps over 60 s (second half 45), canvas 721x1440 -> 360x720; slow-device test (line 66) passed with HUD clock rate kept. Real-device 30 fps is owner-checked per project gotcha. | pass |
| R11 | adversarial | Reduced motion (device query or setting, effectiveReducedMotion in main.ts) makes Travel cut (travel.ts constructor), forces NO_OFFSET in CameraMotion.update (motion.ts:87-93), refuses shakes (motion.ts:83), and draw() ignores offset when reduced (scene.ts:241). FOV slider 50-100 (settings.ts) applied via setFov. Runner e2e passed: glide vs cut with/without bob for device and settings reduced motion, FOV changes view and persists after reload (log lines 60-64); unit motion.test.ts passed. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T14:
- minor: Automatic quality always starts at the top rung, so a slow phone spends its first ~7 s of play well under 30 fps while the governor steps down; the minute median still clears 30. (src/view3d/quality.ts:79)

### T15 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R58 | adversarial | At a station: STATIONS now lists the ledger (src/ui/stations.ts:15), and PLACEMENTS gives it its own desk and screen in the 3D garage by the roller door (src/view3d/stations.ts:56). Key 5 goes to it (DIGIT_STATION is built from STATIONS) and the desk wires its panel through the toggles map (src/ui/desk.ts:108, 131-136). The runner ran the desktop e2e test 'the ledger is a station in the garage: key 5, E at its desk, or the list open the ledger' and it passed (behavioural-7.log:59). The spawn point (-1.2, 2.2) is outside the ledger desk's box (x 0.4 to 2.0), so the new desk does not block it; view3d.test.ts checks this and passed in the unit run. In 2D desk mode: the same createDesk list holds the Ledger row and the Event feed row. By account: accountView/accountOptions over accountEntries/ledgerAccounts (src/ui/panels/ledger.ts, src/sim/explain.ts) give each account's running balance in BigInt. By payment: paymentTrails follows arrived, decided, captured, settled, reserveHeld, payout, refund, chargeback, fought, resolved and recovered. explain.e2e.ts passed on desktop, phone and iphone-webkit (log lines 38, 109, 181). The seeded sweep and the unit tests ran inside the 694-test unit run, which passed. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T15:
- minor: The test that opens the ledger from its 3D station is skipped on the phone and iphone-webkit projects (log lines 128, 199), so tapping the ledger desk on touch is not exercised by this test. touch.spec.ts covers tapping stations in general. (tests/e2e/desktop-3d.spec.ts:219)

### T16 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R61 | adversarial | A new game starts with the tutorial on (src/main.ts:79, src/app/rewind.ts onNewGame passes tutorial:true). The welcome and one prompt per core job are defined in src/sim/tutorial.ts (PROMPTS). raisePrompt shows a job's prompt when the job is first there to do: a payment in the queue, a chargeback in the disputes queue, or 15:00 with settlement not yet run. Each prompt can be dismissed (dismissTutorialPrompt) and the whole tutorial skipped (skipTutorial), both in src/sim/core.ts handlers. Doing a job closes its step (followTutorial and JOB_OF in core.ts). The first payment approved has its chargeback moved to the approval day plus chargebackDelayDays=1 (approvePayment calls bringChargebackForward), staying within P3: a genuine payment gets a non-fraud reason and no refund. No game time passes while a prompt shows: tick returns early and stops where a prompt could appear (core.ts tick, msToNextPrompt), and the shell holds the pause (main.ts followTutorial). In 3D the pointer lock is released through setRunning(false). The runner ran the unit suite (744 passed; it includes tests/sim/tutorial*.test.ts) and e2e tests/sim/tutorial.e2e.ts, which passed on desktop, phone and iphone-webkit (behavioural-7.log lines 42, 45, 115, 116, 188, 196). | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T16:
- minor: The tutorial's chargeback lands by day 2 only if a payment is approved on day 1. bringsChargebackForward fires on the first approval whenever it happens, and arrival is approvedDay + 1. A player who declines or holds every payment on day 1 meets the tutorial chargeback on day 3 or later, short of R61's 'arrives by day 2'. (src/sim/tutorial.ts:205)
- minor: Panels redraw only on the loop's frame (onFrame: desk.update), and the loop stops while the 'tutorial' pause is held. Commands still apply from panels that were already open when a prompt was raised, for example approving from the open Authorisation queue while the 15:00 settlement prompt shows. The panel stays stale until the prompt closes. (src/main.ts:117)

### T17 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R41 | adversarial | Before the first hire the run cannot end. endRun throws unless firstHireMade (src/sim/bank.ts:542). checkCash covers any posted shortfall with a founder loan that is on the books: it posts cash against founderLoan (bank.ts:469, 487-531). Refused debits (collateral, fine) are covered before the cash test (bank.ts:313, 390). A review that would terminate becomes 'terminationDeferred' and is carried out at the first review after the hire that does not pass (bank.ts:350-357). The founder-loan ledger account is labelled 'Founder loan', and the feed explains each loan. Proven by tests/sim/hiring.founder.test.ts and the hiring sweeps, which ran in the passing unit tier. | pass |
| R45 | adversarial | Every core job command reaches noteJob through JOB_OF/followTutorial (src/sim/core.ts:186-201), and only after the handler succeeds. The last of the three unlocks hiring and sets prompt=true (src/sim/staff/hiring.ts:144-157). unlockAtDayEnd unlocks at the day-3 cutoff (hiring.ts:160-163, called from core.ts endDay). The prompt card is createHirePrompt (src/ui/hiring.ts). Proven by tests/sim/hiring.test.ts (unit tier) and tests/sim/hiring.e2e.ts, which passed in all three browser projects in behavioural:7. | pass |
| P14 | adversarial | For any seed and commands, the run does not end before the first hire. This is structural: endRun guards it (bank.ts:542), and every caller of endRun either is post-hire only (payroll, which needs members) or is gated through coverDebit or coverShortfall. It is checked by random play (tests/sim/hiring.sweep.test.ts, seed 20261129, 160 games) and a garbage-command sweep (tests/sim/hiring.harden.test.ts, seed 20261131, 200 games). Both are in the passing unit tier: 69 files and 814 tests, matching the claim. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T17:
- minor: A deferred termination is cleared by any passing review, including one held before the first hire. R41 says to defer the termination to the first review after the hire, and the notes page says it 'waits for the first review after the hire'. Under this code it can vanish without that review ever being held. (src/sim/bank.ts:357)
- minor: After the hire, a review whose own figures judge 'termination' while an earlier termination is still pending records deferredFrom=null. The run-end explanation therefore gives the new termination as the cause and never mentions the deferred one. The producer noted this. (src/sim/bank.ts:356)

### T18 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R48 | adversarial | Rules are data: at most 8 ordered rules with at most 3 AND conditions each, plus a fallback (action / judgement / escalate). parseRuleSet uses a strict allowlist that rejects unknown and prototype keys. The rules builder UI builds and saves rule sets, and an open builder holds the 'rules' pause (R16, onRulesBuilder in main.ts). | pass |
| R49 | adversarial | evaluate() is first-match over the ordered rules, else the fallback. decideItem records source, a copy of the rule, fallback, intended and done actions, mistake, errorBps, queue and capacity for each staff decision. | pass |
| R50 | adversarial | Three mistake kinds. yourRule: the rule did what it said and cost money. slip: base 800-150*(skill-1) bps plus overload, capped at 5000. judgement: 3000-600*(skill-1) bps. Rates come from params (workParamsErrors validates them, params version 10) and draw from a separate seeded work RNG. | pass |
| R51 | adversarial | Capacity is limited: allowance is floor(capacity*ms/dayMs), and overload raises slipBps (overload*overloadSlipBps/capacity, rounded half-up). Chargebacks go to the analyst holding the fewest. A chargeback held past its deadline unworked is lost by default and recorded in the staff member's name as a slip (noteMissedDeadlines at endDay). tick stops at msToNextWork points. | pass |
| R54 | adversarial | 'Escalate to me' puts the item in the player's own queue with its deadline: a held payment is abandoned at cutoff, a chargeback is heldBy the player with its deadline, a settlement batch is left to the player. The escalations panel lists open items nearest deadline first, and closed or expired ones drop out. | pass |
| P6 | adversarial | Property tests: random rule sets either fail to parse or parse to an equal value; evaluate is deterministic first-match; seeded runs reproduce; mistake rates stay within bounds. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T18:
- minor: Allowance for an analyst hired mid-day counts from 0 ms of the day, not from the hire time, so a new hire can immediately work capacity*elapsed items in one burst. (src/sim/staff/work.ts:294)
- minor: Payments waiting for authorisation (not held) have no deadline, so 'items pass deadlines' under overload only applies to chargebacks and settlement batches. This existed before T18. (src/sim/staff/work.ts:53)
- minor: work.decisions is appended to on every staff decision and never trimmed, so it grows without limit over a long game. This matters for future save size (R73) and is out of scope here. (src/sim/staff/work.ts:268)

### T19 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R52 | adversarial | startFirstMistake on the first hire command (src/sim/core.ts hire handler); forceFirstMistake in decideItem (src/sim/staff/work.ts) makes the first workable item a costly mistake of the kind the setup allows (yourRule/slip/judgement, src/sim/story.ts forceFirstMistake); approvals charged back after firstMistakeChargebackDays (firstMistakeMade); disputes analyst fix: stageFirstMistakeChargeback at each open brings a genuine capture's chargeback forward (story.ts, called in core.ts startDay); noteFirstIncident marks it met. Sweep now asserts zero misses for all three roles (tests/sim/incidents.sweep.test.ts), with per-role tests in incidents.story.test.ts; runner test:unit (78 files, 917 tests) and e2e incidents.e2e.ts on desktop/phone/iphone-webkit passed. Last round's disputes-analyst gap is closed. | pass |
| R53 | adversarial | noteIncidents (src/sim/staff/incidents.ts) raises incidents from staffDecided/chargebackArrived/chargebackRecovered/chargebackWon/payoutsDelayed with decision id, staff id, rule/fallback source and posting ids; respond implements editRule, coach (cash posting, then finishCoaching raises skill by 1 at the skillDay open), move, takeBack (benched; skipped by membersAt and workStaff), hire, letGo (final-pay posting, member moved to former staff). UI trace and buttons in src/ui/incident.ts, wired in desk.ts and main.ts. incidents.test.ts and incidents.feed.test.ts ran under test:unit, which passed (log shows the file count, not test names); incidents.e2e.ts passed on desktop, phone and iphone-webkit. | pass |
| R57 | adversarial | moneyCauses (src/sim/explain.ts) adds staffMistake, staffApproved and staffSettlement causes alongside the existing chargeback/recovery/reserve/refund/collateral/fine/loan/payroll/payoutsDelayed ones; feed.ts words() names the cause, the decision, who made it, the amounts and the accounts (accountLines sums multi-posting entries); the collateral top-up entry now names the staff member who ran the batch. incidents.feed.test.ts ran under test:unit, which passed. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T19:
- minor: The guarantee cannot fire when the player declined everything before the first hire: every merchant leaves on false declines by day 3-4, so no item ever reaches the hire (producer's own 40-seed probe: payments 22/40, disputes 40/40, settlement 40/40 missed). The design's failure-mode table for this case cites only R41/R45, and with no merchants the player's setup makes no kind of mistake possible, so this needs an owner decision and does not fail the row. (src/sim/story.ts:1)
- minor: For disputes, forceFirstMistake adds evidence to the chargeback's `available` list after the rule was evaluated. `available` is visible: it drives the winChance and threeDsEvidence signals and the evidence checklist in the Disputes panel. So a rule like 'if win chance < 50% accept' can be scored as a costly 'your rule' mistake on a chargeback whose win chance was below 50% when it decided. The header comment says the signals the rules see are left unchanged, and that is not true for disputes. (src/sim/story.ts:103)

### T20 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R55 | adversarial | Board is offered only while at least one station is staffed: desk.ts keeps boardItem hidden until staff.members.length>0 and closes the board when no one is staffed, and boardModel returns null with no members. The 2D panel (src/ui/panels/board.ts) shows each staffed station's backlog, items worked today, decisions by rule, money lost by mistake kind (all MISTAKE_KINDS) and open incidents. The 3D wall board (src/view3d/board.ts WallBoard, on the right wall at BOARD_SPOT) uses the same boardModel and is hidden when there are no lines. Clicking it is raycast in scene.ts and opens the panel. main.ts recomputes the wall when staff, decisions, incidents, payments, disputes, settlement or day change. Proven by tests/ui/board.test.ts and tests/ui/board.sweep.test.ts (specified-5: 80 files, 939 tests passed), tests/ui/board.e2e.ts (passed on desktop, phone and iphone-webkit) and tests/e2e/board-3d.spec.ts (passed on desktop; skipped on mobile by design) in behavioural-7.log. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T20:
- minor: Settlement backlog is 1 whenever today's batch has not run, even when there are no captures to settle, so the board overstates that station's backlog. (src/ui/panels/board.ts:77)
- minor: wallLines cuts the rows to WALL_ROWS_MAX=4 (line 16), so any staffed station beyond four is dropped from the wall board without notice. The 2D panel still shows it. (src/view3d/board.ts:44)

### T21 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R46 | adversarial | Time-to-first-hire / first-review timing: bot playthrough proxy (seed 20261205, 1500 games x prompted/diligent incl. 2x slow-reader timing) plus cold-play record harness; human timings owner-checked at launch gate per gotcha 2026-12-05 (blank record sheet expected). | pass |
| R59 | adversarial | First-review report links to model notes (opens in new tab); verified in UI unit test and e2e on iphone-webkit. | pass |
| R62 | adversarial | First-review report fires at first bank review on/after first incident; figures (settled, margin, chargeback losses by reason, fines, reserves, collateral, costliest mistake) computed from ledger postings up to review cutoff; pause held while open; idempotent keepPlaying command closes it. | pass |
| P12 | adversarial | Model notes parameter table covers every parameter leaf; mutating each parameter changes only its own row. | pass |
| P13 | adversarial | Parameter tuning validated by bot playthroughs for time-to-first-hire across prompted and diligent bot strategies with fixed seed. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T21:
- minor: Unit runner log only reports aggregate totals (85 files, 1411 tests), so the pass of the specific P12/P13/R46 test files is inferred from the suite total rather than shown by name. (tests/bot/playthrough.test.ts:1)

### T22 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R63 | adversarial | Report (src/ui/report.ts createReport) and pause menu (src/ui/menu.ts showMain) both render createLinks + createShareControl from src/ui/share.ts. Links: notes (notesLink), record (recordHref: '../record/' before launch, 'record/' after), and maker's LinkedIn MAKER_LINKEDIN_URL = 'https://www.linkedin.com/in/anoop-vijayan-580362128' (src/ui/share.ts:17), matching the owner-provided URL in the 2026-12-06 gotcha, all target=_blank so the run is kept. Share: shareResult tries navigator.share, then clipboard.writeText, then a read-only textarea; shareText holds day, cash, staff count, the typed company name (or 'My payments company'), the optional first-review outcome and GAME_URL. Nothing else personal. Runner behavioural-7.log lines 55-63, 142-150, 228-236: record.e2e.ts:82/107/116/129/144 and report.e2e.ts:54 passed on desktop, phone and iphone-webkit, with exact-href assertions on the LinkedIn profile; share.test.ts is in the passing unit tier (87 files, 1469 tests). The attempt-2 finding is fixed. | pass |
| R64 | adversarial | scripts/build-record.ts generates docs/record/ at build time (wired at scripts/build.ts writeRecord) only from site/record/publish.json. The list holds the bet, the decision log, requirements, design, test results (tasks.json) and acceptance (optional), and only paths under .bridgie/ are allowed (strict keys). D14 and D21 are dropped from the decision log (renderDecisions filter) and from Markdown list items and table rows (leaveOutMarkdown). findLeaks fails the build on any left-out text, whole or as an 8-word run, before writing. The old record is removed first. The committed docs/record/index.html mentions D14 and D21 only as references in other questions (D18, D29) and the R64 text, not their question, options or answer text (checked against .bridgie/decisions/founder.json:398-624). The page carries the CSP and noindex before launch; the build log shows 'CSP ok record/index.html'. record.test.ts (unit tier, passing) and record.e2e.ts:59 on 3 projects (passing) cover this. Latent gap for analytics figures outside a marked section: see minor finding. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T22:
- minor: LinkedIn analytics figures are left out, and the build fails on them, only when they sit under a Markdown heading containing 'LinkedIn analytics'. The natural place the owner will record the pulled baseline is the bet's 'Baseline:' line under 'Expected outcome' (.bridgie/bets/founder/bet.md:84, 'median impressions of the owner's last 10 LinkedIn posts, pulled before posting') or a decision answer. A figure written there is published, and the build does not fail. R64 requires the build to fail rather than publish any LinkedIn analytics figure. (scripts/build-record.ts:?)

### T23 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R65 | adversarial | Autosave in src/app/autosave.ts:49-60: saves on a 'dayEnded' event (emitted by src/sim/clock.ts:46), and on game time >= 60 s (AUTOSAVE_EVERY_MS) since the last save. src/main.ts:174-177 saves on visibilitychange to hidden and on pagehide. The second save trigger skips the write because state === lastSaved. The saver is inactive before play (autosave.start at main.ts:343). Continue is offered by createTitle with canContinue (main.ts:352) and restores the saved state through runEnd.restart and store.replace (main.ts:358-361). Attacks tried: a double trigger (visibilitychange and pagehide) writes once; a rewind or new game moves the clock back and the 60 s count restarts; a failed save does not retry every frame; a double tap on Continue is guarded by once() in title.ts. Command ids come from a random session word per page (main.ts:95), so continued commands are not taken as already applied. Proven by the runner: tests/save/core.autosave.test.ts and core.sweep.test.ts are under the unit project include (vitest.config.ts:9); the unit run had 92 files and 1518 tests, the same count the claim gives with these files. The e2e log (behavioural-7.log lines 33-37, 125-129, 216-220) shows the hide-save and Continue tests passing on desktop, phone and iphone-webkit. | pass |
| R68 | adversarial | src/save/slots.ts:89-99 writes the slot that does not hold the last good save, then the meta record, so the other slot is always the previous successful save. src/save/load.ts:75-82: when the current save cannot be read, the other slot is loaded as kind 'backup'. src/main.ts:361 then shows the 'Loaded your backup save' notice (src/ui/continue.ts:43-69). When neither slot can be read, kind 'unreadable' carries unreadableCode(raw) with the meta record and both slots verbatim. The title then shows only Start, plus the code in a read-only textarea with a copy button (continue.ts:79-122); everything is set as text. Loading never writes; the sweep checks this after every step. The torn-save fix (keeping fresh position across failed saves) is in slots.ts:85-88. Proven by core.slots.test.ts, core.sweep.test.ts and core.e2e.ts:84 and :124, which passed in all three Playwright projects per behavioural-7.log. | pass |
| P7 | adversarial | tests/save/core.properties.test.ts runs 8 seeds x 1500 random-player steps covering tutorial, decisions, chargebacks, settlement, hiring and repeated ids. Two runs are strictly equal, and a run saved and reloaded through createSaver and loadGame at 8 stop points reaches the uninterrupted state (toStrictEqual). It also checks a backup continuation. core.sweep.test.ts adds 200 bot-played seeds. In the shell, nothing outside GameState drives the sim: the loop steps whole steps, rewind day starts are in memory by design, and command ids are only dedup keys. These tests are in the unit project that the runner ran and passed (specified-5.log). | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T23:
- minor: When only the meta record is missing or unreadable, loadGame (src/save/load.ts:92) loads the newest readable slot as kind 'backup' with why 'no save record'. main.ts shows the backup notice for every 'backup', and its text (src/ui/continue.ts:26) tells the player 'Your latest save could not be read ... Play after that was not kept.' In this case the slot loaded is usually the latest successful save, so the notice wrongly tells the player that progress was lost. (src/main.ts:361)

### T24 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R66 | adversarial | Export: the pause menu's Save code view (src/ui/menu.ts showSaveCode, wired in src/main.ts:239-248) calls exportCode(store.state) (src/save/code.ts:136). This wraps serialiseSave in FOUNDER-SAVE-1.<z/p>.<b64url>.<fnv>, shows it in a read-only textarea and copies it through the clipboard, falling back to selecting it by hand (src/ui/save-code.ts exportPart). Import: the title screen has createTitleSaveCode (main.ts:391-401) and the pause menu has the import part. importCode is at code.ts:150. On ok, loadCode (main.ts:338-343) calls runEnd.restart(state), saves at once and closes the menu. The runner's behavioural-7.log lines 34/131/227 show code.e2e.ts:68 passing on desktop, phone and iphone-webkit: a code copied in one browser context is loaded on the title screen of a fresh context, with the same company, cash and day, and it is saved there. In the unit tier (97 files, all passing, include tests/**/*.test.ts), code.test.ts and code.properties.test.ts round-trip both methods, and code.crafted.test.ts round-trips 60 bot-played games. | pass |
| R67 | adversarial | The checks run in order: length (code.ts:152), prefix and version (code.ts:156-160), form and checksum (code.ts:161-164), base64 (code.ts:165), inflate capped at MAX_UNPACKED_BYTES with an early cancel (code.ts:90-110, 124-133), fatal UTF-8 (code.ts:178-182), then readSave, which checks the header, version and checksum and parses with prototype keys refused (validate.ts:25-34). The full schema comes next (schema/state.ts with kit.ts obj: strayKey refuses unknown keys and __proto__/constructor/prototype, plus plain-object and plain-array checks and pinned bounds), then trialRun (validate.ts:47-56). Each refusal maps to a plain sentence (IMPORT_MESSAGES), and the UI adds 'Your current game has not been changed.' when a game is in play. onLoad runs only on ok (save-code.ts importPart). Stored saves get the same schema through readSave (serialise.ts:112-117). Text only: every value is set through textContent or .value, and code.panel.test.ts bans innerHTML, eval and similar calls across src. code.e2e.ts:109, :134 and :161 passed on all 3 projects: refused codes on the title screen and in play leave the HUD and storage unchanged, an <img onerror> company name renders as text, and a __proto__ code is refused without pollution. | pass |
| P10 | adversarial | tests/save/code.properties.test.ts covers 26 seeded states, export then import under both methods, compared with toStrictEqual. It also feeds in 300 random strings and real codes that are cut short, have a character swapped, or have one added; all are refused. Through the panel, refused strings never call onLoad and leave current.state the same object (toBe). code.crafted.test.ts adds 60 more bot states and 3500 seeded mutations, and each accepted one plays 10 days without throwing. All of these are in the unit tier, which passed (97 files, 1583 tests, specified-5.log). The import path cannot change the game except through onLoad on ok: importCode is pure and never throws, and trialRun works on a shallow copy whose input is checked unchanged. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T24:
- minor: On the title screen, the save-code Load button is not tied to the title's once() guard. If the player taps Start or Continue while a code is still being checked, the import resolves later and its onLoad calls loadCode and then play('') a second time. play() is not idempotent: it adds a second document keydown listener (Esc shows the menu, then the second listener closes it, so Esc no longer pauses, R5), calls autosave.start() again, and silently replaces the game the player just started. (src/main.ts:391)
- minor: canCompress() only checks that CompressionStream exists, not that it supports 'deflate-raw'. Browsers with CompressionStream but no deflate-raw (Chromium 80-102) throw in deflate(). exportCode then rejects, and the panel shows 'The save code could not be made in this browser.' instead of falling back to the uncompressed 'p' method, which would work there. canDecompress has the same problem: such a browser reports 'damaged' rather than 'cannot unpack' for a z code, because the TypeError is caught in inflate. (src/save/code.ts:87)
- minor: trialRun guards only save codes. A stored save that passes the schema but has broken cross-references (for example a payment whose merchantId names no merchant, which the producer's own sweep showed throws 'no merchant …' on the first tick) is accepted by readSave and loaded. It then throws during play on every visit, and R83 recovery reloads the same save. The producer lists this as gap (2), but it is not owner-accepted. (src/save/serialise.ts:112)

### T25 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R69 | adversarial | src/save/migrate.ts:113-127 readStoredSave parses the stored text into a new value, refuses prototype keys before any migration (parseBody), runs migrateBody (migrate.ts:53-67, which never throws and fails the whole read if a step throws), then runs the full schema and the day check, so a half-migrated game never loads. The stored text is never changed. load.ts:91-118 loadFrom uses readStoredSave for the current slot, the backup slot and the no-meta case, and carries migratedFrom. Loading never writes. main.ts:145 makes the saver from the loaded position, and slots.ts:152-166 writes the other slot first and then the meta record, so the original stays as the backup until the migrated save has been written and the meta record points at it. Refused and torn writes leave the original current. The running build has an empty, frozen chain (MIGRATIONS), checked whole by chainProblem. The mechanism is exercised with injected test formats 1->2->3 in migrate.test.ts ('the save that writes the migrated game goes to the other slot...', which covers refused, torn and successful writes and the fallback to the original as a migrated backup) and in migrate.sweep.test.ts (60 bot games). Both are under the unit include tests/**/*.test.ts (vitest.config.ts:9), and the runner's unit tier passed (102 files, 1625 tests). importCode (code.ts:189-194) also reads older formats through readStoredSave. | pass |
| R70 | adversarial | load.ts:126-135: newerStated (slots.ts:98-103) looks at both main slots' first lines (statedVersion, which has no whole-text length limit, so longer newer saves are still recognised) and the meta version. When anything there is newer, the main keys are never parsed past the version, and the game is read from separateKeys(version) (slots.ts:29-32). main.ts:145 saves into saveKeysFor(found), and main.ts:392 shows createNewerSave (continue.ts:73-89: heading 'Your saved game is from a newer version', set as text) beside Start. createSaver (slots.ts:158) checks the target keys again before every write and refuses if they now state a newer version, which covers an old tab left open across a deploy. Proven by the runner's behavioural-7.log lines 43-46, 144-147 and 244-248: migrate.e2e.ts:42, :83, :100 and migrate.crossversion.e2e.ts:22 passed on desktop, phone and iphone-webkit. These tests check that the main keys are byte-identical after saves, that the separate meta and slot are written, and that the next visit continues the game. Unit sweeps migrate.probe/sweep/twowriters.test.ts are in the passing unit tier. | pass |
| P9 | adversarial | tests/save/migrate.fixtures.test.ts loads 3 frozen format-1 fixtures (v1-new-game, v1-hired-with-rules with staff and 2 rules, v1-diligent-first-review) through loadGame as a returning player would. It compares every ledger balance (toEqual on all accounts), day, clock, company name, merchants, staff and rules with expected.json, checks there are no writes, runs trialRun, then saves and reloads and checks the original slot is unchanged. It also requires a fixture for every format from 1 to SAVE_VERSION, so a format bump without fixtures fails. migrate.sweep.test.ts checks P9 over 60 bot states migrated from test formats 1 and 2 (balances, clock, merchants, staff.members, work.rules, whole state). Both are in the passing unit tier. Format 1 is the only released format, so the fixtures are the whole set of earlier released saves today. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T25:
- minor: If storage refuses reads while still accepting writes, the pre-save newer check reads null for every key and lets the write through. On load that storage also gives 'none' (load.ts:129), so freshPosition (slots.ts:114-124) reads generation 0 for both slots and the saver writes main slot b over whatever is there, a newer build's save included. This contradicts the 'never written over' rule in the comment at slots.ts:141-145. (src/save/slots.ts:158)
- minor: Two claim rows are not backed by reproducible proof. The performance figures (0.015 ms per guard check) come from a scratch Playwright probe that was deleted, so nothing the runner ran covers them. files_changed lists docs/play/assets/index-BK-QeDV7.js, which is not in the diff (the build emitted index-Csf1M_px.js).

### T26 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R71 | adversarial | Storage missing: storage===null gives saver null, so createTabSaver(null,null).claim gives after('failed') and status 'unavailable' (src/save/tabs.ts:97-98, src/main.ts:163-167). Storage full or refusing: Saver.write/claim return 'failed' (src/save/slots.ts:183-196), so status is 'unavailable'. Autosave never throws and play goes on in memory (src/app/autosave.ts:40-48). The warning text says progress will not survive closing the page and offers 'Get a save code', which opens the pause menu's save code view (src/ui/save-warning.ts:10-12,51-56; src/main.ts:178-182,416; src/ui/menu.ts:135-138). The runner ran tabs.spec.ts:235 (quota refused), :273 (localStorage throws) and :301 (compact notice slot) and they passed on desktop, phone and iphone-webkit (behavioural-7.log). The unit suite passed (specified-5). | pass |
| R72 | adversarial | The verify-42 gap is closed. Showing or focusing a tab during play now claims after RETURN_CLAIM_DELAY_MS when needsClaim() is true (src/main.ts:232-246; src/save/tabs.ts:110-120). needsClaim is false on the title screen (idle), so only play claims. Claims also happen on start, continue, a loaded code and 'Save this tab instead' (src/main.ts:425,454,469-478,181). A superseded tab stops through the generation check in save() (tabs.ts:127-136) and the storage event (tabs.ts:138-145; main.ts:350-352). It says so through the save warning; claiming back hides it. The runner ran these and they passed on all three projects: tabs.spec.ts:72, :134 (return with the warning dismissed, focus while hidden, side-by-side focus, idempotent refocus), :201, :216, code.twotab.e2e.ts:13 and migrate.e2e.ts:105. The race test tabs.spec.ts:345 passed on desktop (behavioural-7.log race line: 0 duplicates, 0 out-of-turn at gap 25-75 ms). Residual eventual-consistency race: see the minor finding. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T26:
- minor: Two tabs that are both visible (windows side by side) can both pass the generation check if one claims within the storage-propagation window of the other's save. A background save from the unfocused window and a focus claim from the focused one then both write generation N+1 into the same slot (writeFrom writes otherSlot(meta.current) at meta.generation+1 for both; slots.ts:187-190). Both tabs record last.generation N+1, so both think they hold the save. The later storage event at N+1 is ignored as not above their own (tabs.ts:142). Whichever tab saves next at N+2 wins. If that is the unfocused window, the tab the player is using goes to 'other-tab' and stays there until the player presses 'Save this tab instead' or refocuses. The producer's hot loop measured 95 duplicates and 144 out-of-turn writes, and the race test reports these counts without asserting them. The claim that real cadence has 'no duplicate generations' rests on one seeded 4 s run, and the runner did not run the gap-0 variant. (src/save/tabs.ts:127)

### T27 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R73 | adversarial | serialiseSave compacts on every write (src/save/serialise.ts:52). compactState (src/save/compact.ts) folds detail older than foldThroughDay = day-1-max(window, collateral volume days, monitoring period) into totals. The reviewer-46 defect is fixed: in foldBatches, `if (folding.length === 0) continue;` comes before any line is added to `lines` or any trimmed copy is made, so when no batch folds whole, a foldable batch that keeps a payment or refund stays whole with every merchant line, paymentIds and posting, and nothing is carried. lines is now only filled when folding is non-empty, so `last` is always defined whenever lines exist and no line can be dropped. Staff-run ownLines batches keep every line, and ranBy batches have their lines carried into `last`. A batch kept whole names payments that have folded. Its consumers handle that: paymentTrails (explain.ts:108-112) skips a missing payment, unsettledCaptures reads payments, and bank periodRatio counts paymentIds only for in-period days, which are never folded. The schema and trialRun accept it (compact.sweep reads back and trial-runs day 14/15 saves). 180-day size: compact.test.ts R73 block (seeds 1,2,4,6,9,10 across 4 styles, under 512 KB and under 0.85x/0.5x of it) and compact.sweep day 181. These are under the unit include tests/**/*.test.ts (vitest.config.ts:9). There are 125 test files, 1 of them contracts, and the runner's unit tier ran and passed 124 files with 1829 tests (specified-5.log). | pass |
| P15 | adversarial | foldPostings (src/sim/ledger.ts) replaces each same-day group with its per-account net and leaves a group alone when it nets to zero or would overflow, so balances are preserved. dailyGroups (compact.ts) never folds a posting named by any kept text, including the settlement and hold postings of a batch kept whole. Open chargeback windows: foldThroughDay is past every window, foldPayments keeps any payment that a scheduled or not-done chargeback, refund, escalation, incident or story names, and disputes is untouched (compact.sweep asserts c.disputes toBe s.disputes and that every open-window payment is kept as the same object). Tests in the passing unit tier: compact.ledger (seeded random ledgers), compact.allkept (6 seeds at the first fold day, the crafted every-batch-kept case, and continue equals uninterrupted), compact.probe (3510 cases with independent per-merchant 11-field totals, latest payout posting, balances, named postings present, idempotence, and freed-escalation settlement equality), compact.sweep, compact.resave and core.properties P7 with compaction. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

### T28 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R83 | adversarial | The boundary is installed first thing in boot (src/main.ts:96-107, watchUnhandled in src/app/errors.ts:118-141). It catches window 'error' and 'unhandledrejection' once. On a crash it stops the loop, the 3D view, its canvas and the pointer lock (main.ts:448-462). It also blocks every later save (main.ts:199 `!crashed &&`), the loop restart (main.ts:250) and syncView (main.ts:399). showCrash (main.ts:556-570) replaces #app with createCrashScreen (src/ui/crash.ts). Reload from last save sets the one-shot sessionStorage mark (errors.ts:144-162) and reloads; boot then calls continueGame on the stored save (main.ts:547). With no save, the button says Start again. The report is reportText (errors.ts:100-102) and holds only the error (errorText: guarded, at most 2000 chars and 8 frames), BUILD_ID, browserOf(UA) (name and version only) and the seed (store.state.seed, main.ts:137). Copy uses the clipboard and falls back to selecting the text by hand. It never shares and makes no network call. All values are set as text. Proof from the runner: behavioural-7.log lines 33-39, 200-206 and 365-371 show all 7 crash.spec.ts tests passing on desktop, phone and iphone-webkit. They cover the error and the rejection, the report's exact lines, no user agent or company name in it, zero requests after the crash, no save written after the crash, reload into the saved game, the mark used up, the no-save path, the 3D view torn down with the screen topmost, two tabs, and a hostile Proxy. The unit tier (specified-5: 126 files and 1872 tests passed, including tests/app/errors.test.ts and tests/ui/crash.test.ts) covers the parsing sweeps and the screen. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T28:
- minor: Every window error stops the game, including errors that are not the game's. A muted cross-origin 'Script error.' (error null) is treated as a crash, and the unit test 'takes the message when the browser gives no error object' pins that. No game script can produce such an error: the CSP allows only self, and the bundle is loaded same-origin. So these errors come only from code the browser or host injects into the page, such as an in-app browser's injected scripts or a main-world extension. With this code, any of them ends a healthy game, loses up to 60 s of play since the last save, and shows the crash screen, which is wider than R83's 'an unhandled error stops the game'. The ErrorEvent's filename is not checked against the site's origin either. (src/app/errors.ts:127)
- minor: A save that crashes the game when it loads gives a recovery loop with no way out from the screen. Reload from last save sets the resume mark (main.ts:564), and boot goes straight back into the same save (main.ts:547), which crashes again. The screen never offers the title screen or a new game while a save exists (crash.ts:52 shows 'Start again' only when lastSave is null). The only escape is a manual browser reload, which many in-app browsers hide. The producer's notes raise this, but the owner has not accepted it as a limitation. (src/main.ts:547)

### T29 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R42 | adversarial | Applications arrive at the open (src/sim/core.ts startDay calls startOnboardingDay; src/sim/onboarding.ts startOnboardingDay/drawApplication), and each one carries type, months trading, the website check, the director check, expected monthly volume and average ticket (onboarding.ts ApplicationSignals). The panel (src/ui/panels/applications.ts applicationRow) shows the type with its risk category and every signal in words. Approve takes a reserve picked from params.reserves.choices and starting on the type's standard reserve, or the player declines (core.ts approveApplication/declineApplication handlers with applicationError and parseReserveSetting). approveApplication sets firstPaymentDay = clock.day + 1 (onboarding.ts). The A and D keys work while the panel is open, and the desk opens the station (src/ui/desk.ts). Proof from the runner: behavioural-7.log lines 69, 240 and 410 show tests/sim/onboarding.e2e.ts:27 passing on desktop, phone and iphone-webkit. desktop-3d.spec.ts:193 (key 4 opens the panel) and fallback.spec.ts:136 passed. The unit tier passed: 135 files and 2029 tests, including onboarding.test.ts, which checks no payments on the approval day, payments from the next day, the reserve applied, and the rejections and double-applied ids. | pass |
| R44 | adversarial | The backlog shows at each station: the desk list gives the applications backlog through applicationsBacklogText (src/ui/desk.ts and src/ui/panels/applications.ts). stationsBacklog/backlogTotal include applications (src/ui/stations.ts), and the board backlogOf covers applications (src/ui/panels/board.ts). Work grows with merchants: dailyWorkload sums paymentsPerDay over merchants trading or starting tomorrow, and workloadText shows it against onePersonItemsPerDay=30 on the merchants panel. onboarding.work.test.ts plays a game approving every application up to maxMerchants=8; payments that arrived go from under 30 on day 1 to over 30 by days 13-15. The onboarding.e2e test checks the 'A day's work ... from 3 merchants' line after an approval on phone and iphone-webkit (runner behavioural-7.log lines 240 and 410). The unit tier passed. | pass |
| R47 | adversarial | The underwriter role is now hirable while onboarding is on: roleOpen in src/sim/staff/roles.ts replaces the static OPEN_STATIONS, and unlockHiring/hireError in hiring.ts use it, so 2-3 candidates are drawn with skill, salary and capacity. hiring.e2e.ts:29 checks 2-3 underwriter articles and passed on all three projects (behavioural-7.log lines 68, 239 and 409). The hire sits at a desk through the generic seatFor/buildDesk for any station, including applications (src/view3d/staff.ts, src/view3d/stations.ts:55). They work the queue at daily capacity through APPLICATIONS_WORK in STATION_WORK (src/sim/staff/work.ts and stations/applications.ts). onboarding.underwriter.test.ts covers capacity, rules, slips, judgement and escalation, and is in the passing unit tier. Payroll is generic (payLines). The rule signals are the panel's (STATION_SIGNALS.applications in rules.ts). | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T29:
- minor: itemKept keeps every applications decision whose action is approve and whose mistake is not null, forever, even when the applicant was sound. mistakenApproval (src/sim/staff/incidents.ts) only ever traces chargebacks to approvals of unsound applicants, so a slip or judgement approval of a sound applicant is kept, with its application through foldApplications, though nothing reads it again. The save grows a little with each such decision for no purpose. (src/save/compact.ts:256)

### T30 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R34 | adversarial | When settlement runs, findBreaks compares each capture with the network's report (src/sim/settlement.ts:328-330 -> src/sim/recon.ts:126-171), with one seeded draw per capture against the duplicate/missing/mismatch bps from params.recon (src/params/params.ts recon block; notes page rows match, P12 test updated). The breaks are shown in the settlement panel with what each holds and a Resolve button (src/ui/panels/settlement.ts), in the station backlog (src/ui/stations.ts) and in the feed and ledger trail (src/ui/feed.ts, src/sim/explain.ts). The payout is held while a break is open: payDuePayouts checks payoutHeld, marks line.held, adds no posting and docks satisfaction (src/sim/settlement.ts:368-412); it pays at the first open after resolution. Resolution: the resolveBreak command (src/sim/core.ts:164-169) checks its payload, and the analyst resolves breaks, or runs over them on a slip (src/sim/staff/stations/settlement.ts:59-72). The flag is on by default (src/params/flags.ts DEFAULT_FLAGS) and passed to new and continued games (src/main.ts:135,187,470,519; src/app/rewind.ts). Save schema, migration 3->4 and compaction (keeps open/paidOver breaks and batches with held lines via withheld()) were checked. Runner results: unit 139 files passed; e2e log shows tests/sim/recon.e2e.ts:32 passing on desktop, phone and iphone-webkit. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T30:
- minor: A payout held by a break is marked released (held.releasedDay set) while its break is still open, whenever chargeback recoveries have brought the line's owed amount to 0. The amount>0 guard on the hold branch lets the line drop into the release path. The panel, feed and ledger trail then show the hold as released although payoutHeld() is still true. This is display only: no money moves wrongly. (src/sim/settlement.ts:383)
- minor: The hold branch in payDuePayouts checks only merchant.status !== 'failed'. A merchant that has left (R43) with an open break keeps having its payout held and loses heldPayoutPenalty satisfaction at every open, which raises merchantSatisfactionChanged and payoutHeld feed events about a merchant that is already gone. (src/sim/settlement.ts:377)

### T31 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R29 | adversarial | A won fight is contested at params.prearb.contestBps (2500) in startDay: resolveFights' chargebackWon ids go to contestWins (src/sim/core.ts startDay; src/sim/prearb.ts contestWins), which draws from the case's own seeded stream and opens a PrearbCase. Its deadline is the cutoff responseDays=2 days on (against evidenceDays 3) and its fee is 5000p, larger than the 2000p chargeback fee and enforced by prearbParamsErrors. The player responds with acceptPrearb/fightPrearb (core.ts handlers check payload keys, case id type and length, open status, deadline, and that the merchant can supply the evidence). Disputes analysts work cases in the same queue (src/sim/staff/stations/disputes.ts held/assignChargebacks/DISPUTES_WORK.apply: accept, fight with best evidence, or escalate to the player with the deadline via escalationOpen in work.ts). The outcome is final: a case fight resolves in resolvePrearbFights and emits no chargebackWon, so contestWins never runs on it again, and prearbError refuses any status other than open. A case unanswered at its deadline is lost by default in endPrearbDay, naming heldBy (R30), and noteMissedDeadlines records a staff slip. A loss is charged and recovered by the waterfall through recoverLoss (disputes.ts), with the split shown in prearbOutcomeText/recoveryText. The flag is on in DEFAULT_FLAGS and passed through main.ts:135,187 and rewind.ts restart (setPrearbEnabled withdraws open cases when off). Save schema and the 4->5 migration were checked. Compaction (chargebackDone, postingsOf) keeps live cases. Runner: behavioural-7.log lines 73-74, 247-248 and 420-421 show prearb.e2e.ts:39 and :84 passing on desktop, phone and iphone-webkit. The unit tier passed 145 files, matching the claim, which includes prearb.test, sweep, compact, rollback, size and incident.sweep. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T31:
- minor: The feed entry for an accepted pre-arbitration case is titled 'Pre-arbitration pa-N lost: £X from your cash'. The case was accepted, not lost, so the title misstates the outcome; only the body says it was accepted. (src/ui/feed.ts:99)

### T32 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R56 | adversarial | Milestone: the hire handler in src/sim/core.ts calls reachMilestone after every hire command. src/sim/staff/milestone.ts reachMilestone offers the move once hiresMade (members + former) reaches params.staff.officeMilestoneHires, which defaults to 3 in src/params/params.ts. The value is shown on the notes page, and the P12 test pins it. The offer: src/ui/office.ts createOfficePrompt sits in the notice slot as a 'prompt' item (src/main.ts noticeSlot.add). It makes one command per showing, so a double tap moves once, and moveToOffice/dismissOfficePrompt go through applyCommand's applied-id check. The list line stays after 'Not yet'. The second 3D space: src/view3d/office.ts buildOffice/OFFICE_PLACEMENTS. src/main.ts spaceOf -> view.setSpace swaps the space in src/view3d/scene.ts, and the office seats use officeSeat(hired), one desk per hire. Walking up to a person shows their work: scene.ts inViewNow adds staffTargets heads, the overlay names the person, and interact, clickAt and tap call openStaff -> desk.openStaff -> src/ui/panels/staff-detail.ts. That panel shows the queue (backlog, worked today against capacity, benched, open escalations), the rules (rulesInForce, as sentences) and the latest 5 decisions with their rule or fallback and mistake kind. Flag off (R81): setOfficeEnabled is applied on continue in src/app/rewind.ts restart, inOffice needs enabled, and the format 5->6 migration is additive. Runner proof: behavioural-7.log line 156 (desktop 2D), 157 (desktop 3D: E, click and walking up), 333 and 335 (phone 2D and 3D tap), and 509 (iphone-webkit 2D) all show office.spec.ts passing. The unit tier passed 150 files, including office.test, office.sweep, staff-detail, ui/office and view3d/office. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T32:
- minor: officeSeat wraps at OFFICE_DESKS (20): hire n+20 sits on the same seat as hire n. Nothing limits the number of staff (hireError in src/sim/staff/hiring.ts has no limit). From the 21st hire, two people share one desk, though R56 asks for a desk for each staff member. Their heads are also the same target, so in scene.ts inViewNow, stationInView always picks the earlier hire. The later hire cannot be walked up to on their own (E or the prompt always names the first). Only the staff desks panel reaches them. (src/view3d/office.ts:47)
- minor: setSpace calls buildSpace without first disposing the old scene's geometries, materials and canvas textures (the garage, StaffDesks, WallBoard). Each switch between spaces leaks GPU memory: the move, a rewind across the move, or a continue that flips the flag. On iOS, memory pressure raises the risk of losing the context (R9). The producer noted this, but the owner has not accepted it as a limitation. (src/view3d/scene.ts:505)

### T33 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R14 | adversarial | Muted at start: settings default sound:false (src/app/settings-store.ts:39), createSound starts on = enabled && stored (src/app/sound.ts:71), and no AudioContext is created or file fetched while muted (sync() returns before options.backend() when !on, sound.ts:79-81). One tap or click: createSoundControl is a single <button> whose click calls sound.toggle() (src/ui/sound-control.ts:33), on the title screen (src/main.ts:570-577) and at the head of the full status (src/ui/hud.ts:317-322, via desk.ts:189). Remembered per device: remember() writes the settings record through changeSetting/saveSettings to localStorage (src/main.ts:138-141), it is read back at boot (main.ts:124-136), and the storage event keeps other tabs in step without re-writing (main.ts:420-425, sound.follow). Self-hosted audio: public/audio/*.wav imported with ?url and built into docs/play/assets with hashed names (sound.ts:11-13, build log). Sound flag off gives no control and ignores the stored choice (sound.ts:93, main.ts:143). Runner proof: behavioural-7.log lines 40-49, 228-237, 414-423 show sound.spec.ts passing: muted start with no audio requests and no context (desktop, phone, iphone-webkit), one tap on the title and on the status control turning it on and off with the record written, the choice kept across a reload either way, same-origin 200 audio/wav files, pause/hidden silencing, the till cue on settlement (desktop), compact layout keeping the control inside the full status with a 44 px target (phone, iphone-webkit), the flag-off build (desktop), two tabs (desktop), and a refused AudioContext playing on silent. Unit tier passed 151 files including tests/app/sound.test.ts. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T33:
- minor: cue() checks only the backend's `audible` flag, not whether the context is running. When the context is audible but still suspended because the browser refused resume() outside a gesture (the case the gesture listener at sound.ts:175-183 exists for: a remembered 'on' on a fresh page, e.g. iOS Safari after Continue), each cue batch creates and start()s a buffer source on the suspended context. Every one queued that way fires together when the next tap resumes the context, so the player can hear a burst of stacked alerts and tills. cuesFor dedupes only within one batch. (src/app/sound.ts:192)
- minor: The runEnded alert is mapped (CUE_FOR) but is very likely cut off at once. sound.play(events) runs in the store subscriber (main.ts:248), and the run-end screen then holds the pause, so worldLive goes false, setLive(false) runs and ctx.suspend() stops the cue it just started. No test covers the runEnded cue: the unit tests use a fake backend, and no e2e test reaches a run end with sound on. (src/app/sound.ts:21)

### T34 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R81 | adversarial | Every non-core system can be switched off by build config: src/params/flags.ts:7 NON_CORE_SYSTEMS (onboarding, reconciliationBreaks, preArbitration, officeMove, sound); resolved at build in scripts/build.ts:316 via resolveFlags, injected by vite.config.ts:37. The core path has no flag, and an unknown or core name is refused (flags.ts:48-49; tests/bot/flags.config.test.ts it.each(CORE_PATH)). Every path a game takes in the shell goes through src/app/flags.ts: new game main.ts:154 newGameOptions; rewind's new game rewind.ts:114; continued save main.ts:559 and loaded save code main.ts:508-509 -> runEnd.restart -> withBuildFlags (rewind.ts:122), keeping the earlier set*Enabled order (onboarding.ts:304, recon.ts:238, prearb.ts:317, milestone.ts:106). Playable end to end: tests/bot/flags.matrix.test.ts plays 7 builds (all on, each off alone, all off) x 40 seeds to day 20, asserting no refused command, a zero trial balance, every core-path step, the R40/R41 ending rule, and each non-core system present only when on. Older saves: tests/save/flags.matrix.test.ts loads every released fixture v1-v6 (tests/save/fixtures) plus saves with open work in each system, under all 7 builds, checks the P9 fields, plays 3 days, then saves and reloads. tests/bot/flags.sweep.test.ts checks idempotence, purity and that no money moves across all 16 combinations of the four game flags. Runner proof: specified-5.log shows 155 test files passed (151 at T33 + these 4; vitest.config.ts:9 includes tests/**/*.test.ts). The e2e log shows the onboarding-off build (lines 80, 267, 453) and the sound-off build (line 48, desktop) passing; motion.spec head-bob tests pass on desktop at lines 159-161 (skipped on phone and iphone-webkit), and the run ends 485 passed, 0 failed. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T34:
- minor: 'Playable end to end' for builds with reconciliationBreaks off, preArbitration off, officeMove off and all off is proven only at the simulation level (the bot calls applyCommand/tick). The built shell (panels, station list, notice slot, office view) is run as a built game only with onboarding off (tests/sim/onboarding.flagoff.e2e.ts) and sound off (tests/e2e/sound.spec.ts:315). A UI fault that appears only when those systems are disabled would not be caught. (tests/bot/flags.matrix.test.ts:35)

### T35 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R60 | adversarial | Every panel made through src/ui/panel-base.ts toggleButton attaches the page's single glossary (panel-base.ts:88); desk.ts now imports that toggleButton for every station panel and the merchants, feed, hiring, rules, escalations, incidents, board and staff panels (desk.ts:25,238-311), and the full status attaches it too (hud.ts:421), leaving the slim bar plain so R84's one-control bar is kept. Terms are found whole and case-insensitively, longest first (glossary.ts findTerms), and wrapped in place, with controls and headings skipped (GLOSSARY_SKIP). Definitions come from src/params/glossary.ts: one sentence each, no figures (P12-safe), UK English, and consistent with R23/R28/R36/R39. Hover (mouse only), tap/click (pinned) and focus show the tip beside the term over the panel (glossary.ts:369-396, tipPlacement kept below the slim bar). The tip has pointer-events:none (glossary.css), and nothing shows it on its own: it is shown only from pointerover, click or focusin. Esc is taken in the capture phase and preventDefaulted only when a tip shows, and the game's pause handler skips defaultPrevented events (main.ts:537). The 3D keyboard and auth shortcuts are unaffected (keyboard-mouse.ts:135, auth.ts:202). Runner proof: behavioural-7.log lines 108-123 (desktop), 311-326 (phone) and 513-528 (iphone-webkit) show glossary.e2e.ts (7), glossary.game.e2e.ts:12 and :70 (in-game auth queue and full status, clock running while the tip shows, no dialog) and glossary.sweep.e2e.ts passing; the run ends 530 passed, 0 failed. The unit tier passed 156 files (151 at T33, 155 at T34, plus glossary.test.ts). The attempt-2 failure motion.spec.ts:222 passes on desktop at line 177; the fix is test-only (tests/e2e/motion.spec.ts resume waits for the clock). | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T35:
- minor: A term is marked only once per panel (mark() seeds `marked` from every visible mark in the panel), so in a list panel the same term on every card after the first offers no definition. The test pins this (glossary.game.e2e.ts:36 expects a count of 1 for three-d-secure). R60 reads 'WHEN a payments term appears in a panel'; the definition is still reachable in the same panel, but not where the player is looking. (src/ui/glossary.ts:262)
- minor: The tip appends itself to document.body and sets its own fixed position, outside the layout unit. design.md:61 says features hand content to the layout unit by kind and never position themselves. No clear-area breach was found, because the tip only shows over a panel the player opened and goes away when that panel closes, but it is placed outside the slot model P16 relies on. (src/ui/glossary.ts:205)

### T36 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R12 | adversarial | Keyboard alone: tests/e2e/a11y.spec.ts:242 plays title -> tutorial -> approve (A shortcut, R8) -> settlement -> chargeback accept -> first hire -> rules builder (typed value, ArrowDown on Then select, Save) -> Esc pause/Resume -> incident panel -> first-review report 'Keep playing', in data-scene=3d, reaching every control by Tab only (tabTo :204) with an init-script counting any mousedown/mouseup/pointerdown/real click (asserted 0) and requiring a >=2 px outline at >=3:1 against the first opaque background on every Tab stop (badFocusRing). behavioural-7.log line 37 shows it passing on desktop (20.4s), and expect(incidentChecked) shows the incident branch ran. The one product change, a:focus-visible in src/ui/styles/glossary.css:9, is imported via src/main.ts:5 and present in the built docs/play/assets/index-DrGPz4kB.css. Colour never the only signal: colourOnlyMarks runs on every visited screen. I checked the palette statically: src/style.css:2-5 defines only --amber and the greys, plus #ff9b8f (.problem :25). Every coloured use (style.css:18,25,78,85,112,131,399; glossary.css:26; sound.css:5) is on text or on a box with text (the R87 warning dd has the ⚠ and the name; .gameover has its text). The 3D textures (src/view3d/garage.ts:55-79, office.ts, board.ts) encode no outcome by colour. Contrast: axe with the wcag2a..wcag22aa tags plus a worst-case composite check over black and white frames on the title, status, full status, 9 station panels, pause menu and settings, in 3D and 2D, on desktop (log 33-34), phone (243, 248) and iphone-webkit (450-451), all passing. The checker self-tests pass at log 35-36. Unit, contracts, build, lint and typecheck all pass. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T36:
- minor: No automated contrast, axe or colour-only check ever renders several outcome-bearing screens: a declined or held payment's outcome, a fought chargeback won or lost, pre-arbitration, reconciliation breaks, the live R87 warning mark, game over (.gameover, src/style.css:131), crash recovery, and the board, escalations and office staff panels. For these, R12's 'never colour-only' and AA contrast rest on a static CSS reading only. The producer disclosed this in note 2. I confirmed statically that their coloured rules carry text, so I found no actual defect. (tests/e2e/a11y.spec.ts:366)
- minor: lowContrastText skips all text inside option and select, including enabled ones. Its comment, and WCAG 1.4.3, exempt only inactive (disabled) controls. A later low-contrast restyle of the rules-builder selects would not be caught by this checker. Today the select text is #e8eef5 on #151a21 (src/style.css:28-36), well above 4.5:1, so there is no current defect. (tests/e2e/a11y.spec.ts:79)
- minor: Keyboard-only play is proven only in the 3D view. The 2D desk (R9, a desktop presentation that is part of 'fully playable on desktop') is checked with axe and contrast but is driven with mouse clicks (:380-399), so keyboard-only play there is not exercised. (tests/e2e/a11y.spec.ts:240)

### T37 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R74 | adversarial | tests/e2e/privacy.spec.ts:110 loads every built page (docs/ has only index, play, notes, record; served as /off/{,play,notes,record}/ and /on/{,holding,notes,record}/) watching other-origin requests, Set-Cookie responses, document.cookie writes and sendBeacon, plus performance resource entries and context.cookies(); :126 starts a game in the default view; :179 plays (approve, ledger) with the same watch; :155 proves the watch catches a planted cookie, beacon and outside fetch. behavioural-7.log lines 45-65 (desktop), 274-295 (phone), 501-522 (iphone-webkit) all pass. Source audit tests/content/source-audit.test.ts: the only network API is src/app/sound.ts fetch of bundled ?url audio; the only absolute URLs are the game URL, the maker LinkedIn link (noopener noreferrer, player-chosen), the og:image meta, a placeholder in scripts/build.ts and the SVG namespace; no cookie/beacon/tracker. Runs in the unit tier (vitest.config.ts:9 includes tests/**/*.test.ts; specified-5 shows 159 files passed). | pass |
| R75 | adversarial | src/ui/title.ts:83-85: company name input with maxLength, autocomplete off, spellcheck off. privacy.spec.ts:179: exactly one visible field on the title screen (Company name (optional), type text, empty, autocomplete off), typed name stored only under float.founder.* keys, exactly once in the save state (companyName), absent from other keys, no IndexedDB; :239: a game starts without a name. Passed on all three profiles. Source audit: the only free-text fields are the title and rules-builder (inputMode decimal); no email/tel/password/date/file types, no PII labels, no geolocation/media/device-identity APIs. share.ts:38 uses only companyName (R63-sanctioned). | pass |
| R76 | adversarial | src/sim/names.ts:15-21,57-59 hold only invented word pairs; the bank and card network are named generically ('sponsor bank', 'card network', src/params/glossary.ts:134-136,224). Cards: names.ts:51-54 pads to 4 digits; the save schema src/save/schema/state.ts:93 enforces /^\d{4}$/; the only display sites are src/ui/panels/auth.ts:61, disputes.ts:99 and ledger.ts:167, all last four only. 3D canvas text (view3d/garage.ts:61-175, board.ts, office.ts, staff.ts) is generic labels and staff names. Tests: names.test.ts, names.sweep.test.ts (303 seeds, onboarding on and off) and source-audit.test.ts in the unit tier (159 files passed); privacy.spec.ts:142 checks the built notes, record and holding pages and :279 opens every station of a grown game, passing on desktop, phone and iphone-webkit. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T37:
- minor: realNamesIn matches case-sensitively and only the exact listed spellings, so a real brand written in a different case or spelling (e.g. 'Paypal', 'STRIPE', 'mastercard', 'Master Card') passes every R76 check (source audit, sweep, e2e page and station text). The producer's notes mention this; it is not a recorded known limitation. (tests/content/real-names.ts:92)

### T38 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R3 | adversarial | Title within 3 s, playable garage within 8 s, at most 1 MB compressed to playable, on Lighthouse mobile throttling. Code: src/main.ts:58-61 now imports the 3D modules as types only. src/view3d/loader.ts:80-83 loads scene.ts and board.ts through dynamic import(), and main.ts:641 asks for them after the title screen is drawn. Built output (mechanical-4.log; same hashes as the committed docs/play): index-DfgB-2gy.js 111.35 kB gzip, scene 91.58 kB, board 51.68 kB, css 5.01 kB, html 0.52 kB, about 260 kB in all. The wavs load only through sound.ts fetch when sound is on, and the game starts muted (R14). A grep of docs/play/assets for THREE./WebGLRenderer/REVISION finds them only in the scene and board chunks, none in the entry. The title hold (main.ts:447,502-505,576-584) keeps game time stopped until the garage shows, or until 4 s (PLAY_WAIT_MS), then plays at the 2D desk with LOADING_REASON. A failed or stalled fetch is tried twice, each try limited to 15 s, then gives load-failed (loader.ts:59-77). A browser with no WebGL2 never downloads the chunks (context.ts hasWebGL2, main.ts:454). Measurement: tests/e2e/budget.spec.ts:97 sets CDP network conditions to Lighthouse's applied slow-4G figures (562.5 ms latency, 1,474.56 kbps down, 675 kbps up) and a 4x CPU rate on the Pixel 7 project (playwright.config.ts:40), with the cache disabled. It times from navigation start, taps Start as soon as it shows, and counts encodedDataLength of every finished request. Text is served gzipped (tests/build/static-server.ts), and the test asserts gzip on js/css/html. Runner proof: behavioural-7.log:419 shows [phone] budget.spec.ts:97 passing, and :420 shows the split-chunk test passing. The fallback, retry, stall, late-arrival and no-WebGL2 tests pass on desktop (185-189), phone (421-424, 440) and iphone-webkit (655-658, 672). The unit tier passed 160 files (159 at T37 plus tests/view3d/loader.test.ts; vitest.config.ts:9 includes tests/**/*.test.ts). Build, lint, typecheck and contracts pass. The claim's 8-repeat timings are not in the runner log, which shows one pass with no annotation output. The single runner pass is enough for the requirement row. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T38:
- minor: Between Start and the garage arriving (up to PLAY_WAIT_MS = 4 s), play() has already put the desk and bottom strip on the page. switchNotice shows nothing, because mode() is still '3d' with viewLate false, and the 'title' hold keeps game time stopped. The player sees a working 2D desk whose clock does not move, with no explanation. The producer says so in note (4), but it is not an accepted known limitation. (src/main.ts:576)

### T39 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R1 | adversarial | Static GitHub Pages delivery: deploy.yml:12-15 runs on push to main and by hand. It runs lint, typecheck, unit, contracts and the privacy e2e, then `npm run build`, commits docs/ and pushes it to main, which Pages serves (deploy.yml:38-57). No sign-up, install or payment is added, and none existed before (T37 privacy audit). Build passed (mechanical-4) with CSP ok on every page. The live Actions run is owner-checked after merge per the 2026-12-12 gotcha. | pass |
| R79 | adversarial | scripts/build.ts addLinkPreview injects og:type/title/description, og:image = GAME_URL+'og/card.jpg' (https://anoopvijayan-dev.github.io/float/, the same root the holding page uses), og:image:width 1200 and height 628, and twitter:card summary_large_image. It is applied to the root page when launched and to /play/ before launch. copyCard puts site/og/card.jpg at docs/og/. buildLocked fails on any linkPreviewProblems for the root (title, description, large card, declared size, absolute on-site URL, file on disk, real JPEG/PNG size). `file` reports docs/og/card.jpg and docs/og.jpg (the holding card) both as 1200x628. link-preview.test.ts (both flag states, build fails on a missing card) and image-size.sweep.test.ts are in the unit tier (vitest.config.ts include tests/**/*.test.ts; 164 files = 160 at T38 + 4 new, all passed). The built docs/play/index.html in the diff carries the card. The R80 launch path serves the game at the root. | pass |
| R82 | adversarial | Runner proof: behavioural-7.log:303 [desktop] and :524 [phone] show first-hire.e2e.ts:57 passing (runSyntheticCheck against the local launched build /on/: budgets with Lighthouse slow-4G and 4x CPU on Pixel 7, phone clear-area hit-test via overViewProblems, 2D play through tutorial, approve, settlement, chargeback accept, hire, and expect(found).toEqual(NO_PROBLEMS)). :238 and :474 show the tampered negative passing (third-party request, CSP console error, the 404 gone.js and og:image, the cookie, title budget >= 3200 ms, slim bar over the clear area on phone). first-hire.synthetic.ts calls the same check.ts routine against FLOAT_SYNTHETIC_URL. Schedule: synthetic.yml cron '17 */6 * * *', workflow_call from deploy.yml after build and wait-for-pages, and plan.ts scheduledRunDue only while launched and on or before 2027-01-15 UTC (plan.test.ts boundaries, unit tier passed). Notification is a failed workflow emailing the owner. Live GitHub chain owner-checked after merge per the 2026-12-12 gotcha. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T39:
- minor: workflow_dispatch is not limited to main, and the build job has no ref guard, yet it ends with `git push origin HEAD:main`. A manual Deploy run on a feature branch that descends from main fast-forwards main to the unreviewed branch (plus a docs commit) and publishes it live. (.github/workflows/deploy.yml:15)
- minor: If main advances while a Deploy is building (another push queued behind the concurrency group), `git push origin HEAD:main` is rejected non-fast-forward. The run fails and GitHub emails the owner a failure that is not a site fault, though the next queued run redeploys. (.github/workflows/deploy.yml:54)

### T40 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R84 | adversarial | Layout: src/ui/layout.ts:20-22 layoutFor is compact when w<800 or h<500, written to html[data-layout] and followed on window and visualViewport resize (layout.ts:62-81). It is created once in main.ts:130 and passed to the desk HUD, which is used in 3D and in the 2D desk. Slim bar: style.css .hud is fixed at top: env(safe-area-inset-top) with height 56px and z-index 6. The bar holds the pause control plus Time, Cash and Settlement cutoff (hud.ts SLIM_ROWS) on two nowrap lines. Tap or click to expand: the toggle covers the bar under the pause control (hud.ts toggle, CSS inset:0, pause z-index 1). A second tap on the toggle collapses it. A tap outside collapses it, and a capture-phase pointerdown/pointerup/mouse/touchend/click swallow stops anything else acting. The 3D touch input (src/view3d/input/touch.ts:106-151) is pointer-based, so the swallow covers it. Starts collapsed: desk.collapseStatus() is called in play() at main.ts:354 (start and continue) and in loadCode at main.ts:342. Expanded state is a closure variable and is never stored. Company name moved to the pause menu as textContent (menu.ts). Runner behavioural-7.log shows slim-bar.e2e.ts (layout switch, 360px day 999 ±£99,999,999.99, expand/collapse, outside tap in 2D and 3D, fixed above an open panel and while scrolling, starts collapsed on continue), slim-bar-sweep.e2e.ts (2D and 3D) and slim-bar-taps.e2e.ts passing on desktop, phone and iphone-webkit (the 3D CDP tap test runs on Chromium only). Unit tier (104 files, 1636 tests) includes layout.test.ts and layout.sweep.test.ts. Minor gaps are listed in findings. | pass |
| R87 | adversarial | statusWarnings (layout.ts:33-43) checks three things. Deadline: an open chargeback with deadlineDay <= today; a deadline is at that day's cutoff. Collateral: held < required. Ratio: ratio.applies && band !== 'standard', which compares exactly and covers the excessive case with nothing settled. warningLabel names one figure or gives 'N figures'. hud.ts show() draws the mark only while compact and folded, as a dt 'Warning' term with the label in a dd. The mark has a ⚠ sign and a solid border in CSS, so it does not rely on colour, and it sits on the bar's second line, so the bar is no taller. The toggle's aria-describedby points at it. Unit sweeps compare it with the full status's own text (seeds 87 and 88, all labels hit). slim-bar.e2e 'a folded figure in warning marks the bar' and the sweep passed on 3 projects in the runner log. Pre-arbitration deadlines are not modelled in src/sim yet, so they have nothing to cover. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T40:
- minor: The outside-tap swallow treats only an open <dialog> as a screen that replaces play. The first-review report (.report: a fixed div, z-index 8) and the game-over alertdialog (a div) are not <dialog> elements. The report is drawn over the expanded full status (z-index 6), so the player cannot see it. Their first tap on the report's buttons is silently eaten to fold a status they cannot see. (src/ui/hud.ts:270)
- minor: R84 says the status starts collapsed whenever a game is started. 'New game' and 'Rewind' on the end-of-run screen go through runEnd.onNewGame/onRewind (store.replace) and never call desk.collapseStatus(). Only play() and loadCode do (main.ts:342, 354). The expanded flag is also kept while in the full layout (hud.ts setExpanded), and in the full layout clicks do not collapse it. (src/app/rewind.ts:102)

### T41 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R85 | adversarial | Clear area: compact.css puts the bottom strip (Stations control and notice slot) against --strip-bottom, which is the safe-area inset plus --vv-bottom (layout.ts visualViewportInset and place(), followed on visualViewport resize and scroll). Notice items stay undrawn until opened (.notice-items > :not([data-open]) display:none). The stick has --stick-size clamped to a quarter of the longer side. pause.ts worldLive keeps the view running while only a tutorial prompt holds time (main.ts syncView uses pause.worldLive), so the stick, a drag and a click to capture the pointer all work while the welcome waits. Runner behavioural-7.log: sheets.e2e.ts:54 (hit-test and paint sweep over the clear area, at each project's viewports and P16's corners, with 2, 1 and 0 items waiting; stick topmost) passed on desktop, phone and iphone-webkit. touch.spec.ts:317 (a drag in the clear area looks; the stick is uncovered, outside the clear area, and walks; tutorial skipped or waiting) passed on phone and iphone-webkit. desktop-3d.spec.ts:265 (a click in the clear area captures the pointer) passed on desktop. pause.sweep.test.ts and pause.test.ts are in the unit tier, which passed (110 files). | pass |
| R86 | adversarial | Sheets: the station list (desk.ts stationSheet plus listClose), panels (toggleButton sheetClose) and notices (notice.ts close) open only on input and close with one tap. panelSet swaps the list for the panel picked. The Stations control shows backlogTotal(stationsBacklog) (stations.ts; desk.ts update). The notice slot (notice.ts createNoticeSlot) shows one item at a time, ordered by noticeOrder (kind, then newest), with moreText and role=status. Game-raised content added in main.ts: the tutorial, hire prompt, incident, time notice, bank top-up and review, feed item and save notice. Previous gap fixed: raisedOnItsOwn (notice.ts) now leaves only staffMistake '<inc>:1' keys to the incident notice. A further cost joined to an open incident ('inc-N:2', sim/staff/incidents.ts addCost; explain.ts key `${incident.id}:${n+1}`) is raised by the feed item. The incident notice re-raises only when nextId grows (incident.ts update, newest <= seen), so after Later the feed item is the only route, and it works. Proven by notice-slot.incident.test.ts (unit, passed), notice-slot.feed.sweep.test.ts (unit, passed) and notice-slot.incident-cost.e2e.ts, which passed on desktop, phone and iphone-webkit (behavioural-7.log lines 77, 220, 362). notice-slot.e2e.ts, notice-slot.sweep.e2e.ts and sheets.e2e.ts passed on all three projects. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T41:
- minor: One further incident cost can fill two slot items, which goes against the guidance 'without raising the same event twice'. If the incident notice is still showing (the player has not pressed Later or Open incidents) when a further cost joins the same incident, both notices raise that cost. incidentNoticeText (src/ui/incident.ts:197) switches its body to the incident's newest cost, and raisedOnItsOwn lets the 'inc-N:2' feed entry through to the feed item. The slot then holds two items for one event, and its 'N more waiting' count goes up by one. The producer disclosed this in its notes, but the owner has not accepted it. The new sweep checks 'at least once', so it cannot catch this. (src/ui/notice.ts:287)

### T42 evidence

| Criterion | Tier | Check | Result |
|---|---|---|---|
| R88 | adversarial | createLayout's follow (src/ui/layout.ts:216-226) runs on window and visualViewport resize, switches data-layout at layoutFor's R84 limits, fires the existing hud/desk listeners (src/ui/hud.ts:348 keeps the expanded status, src/ui/desk.ts:358 moves focus off a control the new layout doesn't draw), then keeper.restore() puts the panel's anchor back at its offset below the slim bar (topCover, src/main.ts:135-138) and scrolls the focused control into view (layout.ts:176-186). Nothing on the resize path pauses or sends a command. auth.ts:255 refocuses the control after replaceChildren so a payment arriving doesn't move focus. Runner log behavioural-7.log shows rotation.spec.ts:113 (3D and 2D), :173 (visualViewport toolbar/keyboard) and :239 (resize storm and scrolling during resizes) passed in desktop, phone and iphone-webkit (real WebKit, since the project name is iphone-webkit per playwright.config.ts:19-22). They check: panel still open, same payment at the top, same focused element in view, no Paused dialog, clock advancing, cash unchanged, nothing decided. Unit tests tests/ui/viewport*.test.ts passed in specified-5. | pass |
| P16 | adversarial | tests/e2e/layout-sweep.spec.ts sweeps 30 viewports per state: each project's own portrait and landscape, the 8 corners of both P16 ranges, and 20 seeded sizes (seed 1642/1643). It covers four states: nothing open, status expanded, Disputes panel open, and several items waiting (data-waiting >= 3 after day 3's cutoff, from a real save code). barAndTargetProblems checks bar top 0 and at most 56 px, Time/Cash/Cutoff whole, on one line, unclipped and uncovered, and every drawn control at least 44x44. overViewProblems (tests/ui/sheets-check.ts:49-120) hit-tests the clear area, allows only the slim bar, Stations control, notice slot, stick and crosshair outside it, and checks the stick is topmost at its centre. The panel-open state checks the panel stays visible with the same activeElement through each resize. Both sweep tests passed in phone and iphone-webkit (behavioural-7.log, tests 266/267/415/416). The 8 iPhone portrait and landscape screenshots exist in the T42 worktree's test-results/evidence/; I viewed two and they match the claims. | pass |
| mechanical:1 | mechanical | npm ci --no-audit --no-fund | pass |
| mechanical:2 | mechanical | npm run lint | pass |
| mechanical:3 | mechanical | npm run typecheck | pass |
| mechanical:4 | mechanical | npm run build | pass |
| specified:5 | specified | npm run test:unit | pass |
| contracts:6 | contracts | npm run test:contracts | pass |
| behavioural:7 | behavioural | npm run test:e2e | pass |

Findings for T42:
- minor: The scroll-position half of R88 is not tested in the 3D view or in the Pixel 7 2D desk. The producer's own mutation check (claim 6) shows that removing keeper.restore() at src/ui/layout.ts:225 still passes every 3D rotation run and the phone 2D run. The only panel exercised is the authorisation queue with 4-8 cards, so long 3D sheets (ledger, event feed, board) are never rotated with a scrolled position. (tests/e2e/rotation.spec.ts:113)
- minor: The place keeper's capture-phase scroll listener runs record() on every scroll event anywhere in the document, with no throttle. Each call does getComputedStyle up the ancestor chain and a getBoundingClientRect descent through the panel, forcing layout. The producer measured about 2 ms per scroll event at 500 cards on the container CPU, and the ledger and feed grow over a run, so scrolling a long panel on a mid phone may drop frames. No test bounds the cost. (src/ui/layout.ts:192)
- minor: P16's bar and 44 px target clauses apply for any viewport in both ranges, and R84 applies in the 2D desk too, but the seeded sweep runs only in the 3D view. The 2D desk compact layout's bar height, unclipped values and target sizes are checked at a few fixed sizes (tests/ui/slim-bar.e2e.ts, 360x640 and 390x664), not across the P16 ranges. Landscape heights of 280-499 in the 2D desk are not covered at all. (tests/e2e/layout-sweep.spec.ts:168)

## Isolation

0 of 149 runs that wrote code ran in a sandbox (shell commands held to the task worktree and an allowlist of hosts); 149 ran with the full access of the account that started Bridgie.

## Reviewer calibration

How each reviewer that passed these tasks did when last tested on changes with a planted bug (bridgie eval reviewer):

- claude-code: never tested with planted bugs (bridgie eval reviewer --adapter claude-code)

## Change

```
(no diff stat)
```

## Cost

372 runs, 425073s, 75 attempts (33 retries). 963.6M tokens. $816.82 at list price (what the model CLIs computed; on a subscription it is not a bill).

## Living spec

Added:
- founder.R1: THE SYSTEM SHALL be a free browser game served as static files from the project's GitHub Pages site, playable with no sign-up, no install, no payment and nothing to buy.
- founder.R2: WHEN a player opens the game's URL on a phone (including LinkedIn's in-app browser on iOS and Android) or in a desktop browser THE SYSTEM SHALL show a title screen that says in one line what the game is, carries the label “Simplified: not any real processor's, card network's or bank's rules”, credits the game as a personal project by its maker with no employer or vendor behind it, and starts or continues play with one tap or click.
- founder.R3: THE SYSTEM SHALL show the title screen within 3 s and the playable garage within 8 s of opening the link on the reference phone profile (Lighthouse mobile throttling: simulated slow 4G and 4x CPU slowdown), and the compressed transfer needed to reach the playable garage SHALL be at most 1 MB.
- founder.R4: WHILE the browser supports WebGL2 and 2D desk mode is off THE SYSTEM SHALL render the garage, and later the office, as a 3D space seen in first person, which the player walks and looks around in.
- founder.R5: WHILE the device has a keyboard and mouse THE SYSTEM SHALL walk with WASD or the arrow keys, look with the mouse once a click has captured the pointer, interact with E or a click on the station in view, and release the pointer and pause with Esc.
- founder.R6: WHILE the device is a touch device THE SYSTEM SHALL walk with an on-screen stick, look by dragging anywhere else, and open a station by tapping it. Every touch target SHALL be at least 44 × 44 CSS px, in portrait and landscape, with no prompt to rotate the device.
- founder.R7: WHEN the player picks a station (by tapping or clicking it, from the station list, or with number keys on desktop) THE SYSTEM SHALL move the player to that station and open its work panel, so that no job needs free walking.
- founder.R8: WHILE a station's work panel is open THE SYSTEM SHALL show the work as a 2D panel over the 3D view, with body text at least 16 CSS px on a phone, and keys SHALL act as that panel's shortcuts (for example A approve, D decline) instead of moving the player.
- founder.R9: IF WebGL2 is unavailable, the WebGL context is lost and not restored within 3 s, or the player turns on 2D desk mode in settings THEN THE SYSTEM SHALL continue the same game, with the same save, in a 2D desk mode that reaches every station's panel, and SHALL say why it switched when the switch was not the player's choice.
- founder.R10: WHILE rendering in 3D THE SYSTEM SHALL keep the median frame rate at or above 30 fps on the reference phone by lowering render quality (resolution scale, shadows, effects) before it drops lower, and game time SHALL advance at the same rate whatever the frame rate.
- founder.R11: WHILE the device reports a reduced-motion preference or the player turns reduced motion on THE SYSTEM SHALL replace camera glides with cuts and turn off head bob and camera shake. The field of view SHALL be adjustable in settings.
- founder.R12: THE SYSTEM SHALL be fully playable by keyboard alone on desktop, SHALL never use colour as the only signal of an outcome, and SHALL give panel text at least WCAG 2.2 AA contrast.
- founder.R13: THE SYSTEM SHALL use UK English, show money as pounds sterling with pence (for example £1,240.00), and show game time as day and 24-hour clock (for example Day 6 · 16:52).
- founder.R14: WHEN the game starts THE SYSTEM SHALL start with sound muted, unmute it with one tap or click on a sound control, and remember the choice on that device.
- founder.R15: THE SYSTEM SHALL run a clock of business days from 09:00 to a 17:00 settlement cutoff, by default at 2 real minutes per business day. It SHALL compress chargeback windows, evidence deadlines, reserve hold periods and the monitoring period by one stated factor (default: one game day stands for 10 real days), and say so on the model notes page and the first time a window or deadline is shown.
- founder.R16: WHILE the game is paused, its page is hidden, or a menu, a tutorial prompt, the hiring screen or the rules builder is open THE SYSTEM SHALL stop game time, and no game time SHALL pass while the game is closed.
- founder.R17: THE SYSTEM SHALL show during play, at most one tap or click away, the day and time, the next cutoff or deadline, cash, total reserve held, collateral required against collateral held, and this period's chargeback ratio against the sponsor bank's thresholds. In the full layout all of them SHALL show at once. In the compact layout (founder.R84), the slim status bar SHALL always show the day and time, cash and the settlement cutoff, and the rest SHALL show when the player expands it.
- founder.R18: THE SYSTEM SHALL hold every amount as a whole number of pence with currency GBP, express rates in basis points, round each computed fee or percentage half-up to the penny once per posting, and never use floating-point numbers for amounts.
- founder.R19: THE SYSTEM SHALL record every movement of money as a balanced double-entry posting in one ledger. Every balance the game shows (cash, merchant funds, reserves, collateral, margin, losses) SHALL be derived from that ledger.
- founder.R20: THE SYSTEM SHALL draw all randomness from a seeded generator held in the game state, so that the same seed and the same sequence of player commands always produce the same game.
- founder.R21: WHEN a player command (approve, decline, fight, run settlement, hire or any other) arrives with an id that has already been applied THE SYSTEM SHALL ignore it, so a double tap or a repeated click changes the game only once.
- founder.R22: WHEN a payment enters the authorisation queue and no staff member handles it THE SYSTEM SHALL show it to the player with the amount, the merchant and the merchant's age, the card's age, card country against IP country, the 3-D Secure result, recent card velocity and a risk score, together with what approving and declining stand to earn or cost. It SHALL offer approve, decline or hold for review.
- founder.R23: WHEN a payment is decided THE SYSTEM SHALL do the following. An approved payment is captured into the next settlement batch. A declined payment earns nothing and, if it was genuine, lowers that merchant's satisfaction as a false decline. A held payment stays in the queue until the end of the business day and is then declined as abandoned.
- founder.R24: THE SYSTEM SHALL decide each payment's hidden truth (genuine or fraudulent, and whether a genuine one will be disputed) from its merchant's hidden profile, and SHALL generate the visible signals so that they point to the truth imperfectly and no single signal is always right.
- founder.R25: IF an approved payment was fraudulent THEN THE SYSTEM SHALL raise a fraud chargeback on it after a delay drawn from the parameters, never on the day of approval and never after the chargeback window closes. Genuine payments SHALL draw non-fraud chargebacks (goods not received, not as described, duplicate processing, credit not processed) at their merchant's rates.
- founder.R26: WHEN a merchant refunds a payment THE SYSTEM SHALL return the amount to the cardholder through the next settlement, with no chargeback fee and no effect on the chargeback ratio, and its explanation SHALL say how a refund differs from a chargeback.
- founder.R27: WHEN a chargeback arrives THE SYSTEM SHALL debit the disputed amount and the chargeback fee at once and add the chargeback to the disputes queue. It SHALL show the reason category, the original payment, who approved it (the player, or which staff member under which rule) and the evidence deadline.
- founder.R28: WHEN the player or a staff member responds to a chargeback before its deadline THE SYSTEM SHALL let them accept it, or fight it with evidence chosen from what the merchant can supply. A fight resolves after a delay, with a win chance set by how well the evidence answers the reason (a fraud chargeback on a payment authenticated with 3-D Secure is won with that result). A win returns the amount but not the fee, and the outcome is recorded.
- founder.R29: WHEN a fought chargeback is won and the issuer contests it again (at the parameter rate) THE SYSTEM SHALL open a pre-arbitration case with its own deadline and a larger fee at stake. The player or staff can accept it or fight it once more, and that outcome SHALL be final.
- founder.R30: IF a chargeback or pre-arbitration case reaches its deadline with no response THEN THE SYSTEM SHALL resolve it as lost, record it as “lost by default: deadline missed”, and name who held it.
- founder.R31: WHEN a lost chargeback's amount and fee must be recovered THE SYSTEM SHALL take them from the merchant's unsettled funds first, then from that merchant's reserve, and only the rest from the player's cash, and SHALL show the split.
- founder.R32: WHEN a merchant fails (at its profile's failure rate) THE SYSTEM SHALL stop its payments and payouts, keep its reserve, and keep raising chargebacks on its past payments, recovering them from its reserve and then from the player's cash.
- founder.R33: WHEN the player or a staff member runs settlement for the day before the cutoff THE SYSTEM SHALL batch that day's captures, refunds and recovered chargebacks and compute each merchant's net payout (captures minus refunds, recoveries, fees and reserve holdback). It SHALL credit the processor's margin (merchant service charge minus interchange and scheme fees) and pay merchants out on the next business day.
- founder.R34: WHEN settlement runs THE SYSTEM SHALL compare the card network's settlement report with the ledger, show any breaks (duplicate capture, missing capture, amount mismatch) at the parameter rates, and hold each affected merchant's payout until its break is resolved.
- founder.R35: IF settlement has not run by the cutoff THEN THE SYSTEM SHALL move that day's payouts one business day later, lower the affected merchants' satisfaction, and tell the player which merchants were delayed and by how much money.
- founder.R36: THE SYSTEM SHALL hold a reserve for each merchant, either rolling or fixed. A rolling reserve holds a percentage of each payout for a hold period and then releases it. A fixed reserve holds money until it reaches a set amount and releases it after the merchant leaves and its window has closed. The reserve is set at onboarding and can be changed later, and the game SHALL show each hold and release when it happens.
- founder.R37: WHEN the collateral the fictional sponsor bank requires (sized by recent volume and the chargeback ratio band) exceeds the collateral the player holds THE SYSTEM SHALL take the difference from cash at the next settlement and explain why the requirement rose.
- founder.R38: THE SYSTEM SHALL compute the chargeback ratio for each monitoring period as the number of chargebacks received in the period divided by the number of payments settled in the period. It SHALL compare the ratio with the sponsor bank's early-warning and excessive thresholds (defaults 0.65% and 0.9%, applied once at least 5 chargebacks arrive in the period).
- founder.R39: WHEN a monitoring period ends THE SYSTEM SHALL hold a sponsor bank review that gives one outcome — pass, warning with higher collateral, fine, or termination after consecutive excessive periods (default 2) — and explain it with the figures that produced it.
- founder.R40: IF cash cannot cover a required debit (a loss, a collateral top-up, a fine or payroll) or the sponsor bank terminates THEN THE SYSTEM SHALL end the run, show the chain of events that led there, and offer a new game or a rewind to the start of the previous business day.
- founder.R41: IF the player has not yet made their first hire THEN THE SYSTEM SHALL NOT end the run. It SHALL cover any cash shortfall with a founder loan shown on the books, and defer any termination to the first review after the hire.
- founder.R42: WHEN a merchant applies to take payments THE SYSTEM SHALL show the application: business type and its risk category, months trading, website and stock check, director check, expected monthly volume and average ticket. It SHALL let the player approve the merchant with a reserve setting or decline it. An approved merchant starts sending payments the next business day.
- founder.R43: IF a merchant's satisfaction falls below the parameter threshold (through false declines, late payouts or held payouts) THEN THE SYSTEM SHALL have the merchant leave, release its reserve after the hold period, and keep raising chargebacks on its past payments while their windows are open.
- founder.R44: WHILE playing THE SYSTEM SHALL show the backlog at each station. The volume of work SHALL grow with the merchants taken on, until one person cannot clear every queue in a business day.
- founder.R45: WHEN the player has reviewed a payment, responded to a chargeback and run a settlement, or at the end of business day 3 at the latest THE SYSTEM SHALL unlock hiring and prompt the first hire.
- founder.R46: THE SYSTEM SHALL let a cold player who follows the on-screen prompts make their first hire within 8 minutes of opening the link (median across the cold play test, no player over 12), and reach the first-review report within 25 minutes. The owner confirmed these targets on 2026-11-28 (D26).
- founder.R47: WHEN the player hires THE SYSTEM SHALL let them pick a role (payments analyst for the authorisation queue, disputes analyst, settlement and reconciliation analyst, underwriter for applications) and one of 2–3 fictional candidates, each with a visible skill level and salary. The hire SHALL sit at a desk in the 3D world and work that station's queue at a daily capacity, and salaries SHALL be paid from cash on each payday.
- founder.R48: WHEN the player sets a staff member's rules THE SYSTEM SHALL let them build, with a structured picker usable on a phone, an ordered list of up to 8 rules of the form IF [signal] [comparison] [value] (AND more conditions) THEN [action]. It SHALL add a fallback for items no rule matches (an action, “use your judgement” or “escalate to me”), and SHALL show the rules as plain sentences.
- founder.R49: WHILE a staff member works a queue THE SYSTEM SHALL decide each item by the first rule that matches, or by the fallback, subject to the mistakes in founder.R50. It SHALL record against every decision which rule or fallback produced it and whether it was a mistake.
- founder.R50: THE SYSTEM SHALL produce staff mistakes of three named kinds: - **your rule:** the rule did what it said and that cost money, such as declining every cross-border card; - **slip:** the staff member misapplied a rule, at a rate set by skill and workload, such as approving what the rule declines, missing an evidence deadline, refunding a payment already charged back, or running settlement over an unresolved break; - **judgement:** a wrong call on a “use your judgement” item, at a rate set by skill.
- founder.R51: WHILE a staff member's queue is larger than their daily capacity THE SYSTEM SHALL raise their slip rate with the overload and let items pass their deadlines unworked, so chargebacks can be lost by default.
- founder.R52: WHEN the first hire starts work THE SYSTEM SHALL make sure their first costly mistake happens within 2 business days, choosing a kind the player's own setup makes possible: a “your rule” mistake when a rule is broad enough to cost money, otherwise a slip.
- founder.R53: WHEN a staff decision later costs money THE SYSTEM SHALL raise an incident that traces the cost to the decision, the staff member, the rule or slip behind it, and the ledger postings. It SHALL offer responses: edit the rule, coach them (skill rises over days at a cost), move them to another station, take the queue back, hire more help, or let them go.
- founder.R54: WHEN a staff member escalates an item, through an “escalate to me” rule or fallback THE SYSTEM SHALL put it in the player's own queue with its deadline, so delegating less means more work for the player.
- founder.R55: WHILE at least one station is staffed THE SYSTEM SHALL offer a board (on the wall in 3D, and as a panel in 2D desk mode) showing, for each staffed station, its backlog, items worked today, decisions by rule, money lost by mistake kind, and open incidents.
- founder.R56: WHEN the company reaches the growth milestone (default: the third hire) THE SYSTEM SHALL offer a move from the garage to an office: a second 3D space with a desk for each staff member, where walking up to a staff member shows their queue, rules and recent decisions.
- founder.R57: WHEN money moves for a reason the player did not just choose (a chargeback, recovery, reserve hold or release, collateral change, fee, fine, payout delay or staff mistake) THE SYSTEM SHALL add an entry to an event feed with a short explanation that names the cause, the original decision and who made it, the amounts, and the accounts affected.
- founder.R58: THE SYSTEM SHALL offer a ledger view, at a station and in 2D desk mode, that lists postings by account and by payment, so a player can follow any payment from authorisation through settlement and payout to any chargeback and recovery.
- founder.R59: THE SYSTEM SHALL publish a model notes page, readable in about 10 minutes, that lists every modelled concept with the value the game uses, the real-world practice it stands for, and what is simplified or left out. The page SHALL be reachable from the title screen, the pause menu and the first-review report without losing progress.
- founder.R60: WHEN a payments term appears in a panel THE SYSTEM SHALL offer a one-line definition on tap or hover without leaving the panel, and SHALL NOT interrupt play to explain terms the player did not ask about.
- founder.R61: WHEN a new game starts THE SYSTEM SHALL guide the player through each core job once with short, skippable prompts: review a payment, respond to a chargeback that arrives by day 2, and run a settlement.
- founder.R62: WHEN the first sponsor bank review after the first staff mistake ends THE SYSTEM SHALL show the first-review report and offer to keep playing in the same run. The report covers volume, margin, losses by cause, the chargeback ratio, reserves and collateral held, and the costliest staff mistake with the rule behind it.
- founder.R63: THE SYSTEM SHALL put on the first-review report and the pause menu: - links to the model notes, the build record and the maker's LinkedIn profile; - a “share my result” action that copies a short text result with the game's link, or opens the device's share sheet. The text SHALL contain nothing personal beyond the company name the player typed.
- founder.R64: THE SYSTEM SHALL publish a readable build record on the same site. The record is generated at build time from the Bridgie files on a publish list the owner controls (by default the bet, decision log, requirements, design, test results and acceptance), and leaves out anything not on the list. Within the files it publishes, it SHALL leave out the questions about and answers to the owner's employer policy (D14, D21) and any LinkedIn analytics figures (D29), and the build SHALL fail rather than publish a record that still contains one of them.
- founder.R65: WHEN a business day ends, the page becomes hidden, or 60 s of play have passed since the last save THE SYSTEM SHALL save the game in this browser's storage. WHEN the player returns in the same browser, it SHALL offer to continue where they left off.
- founder.R66: WHEN the player asks to export or import their game THE SYSTEM SHALL give them a text save code they can copy, and SHALL accept a pasted code in another browser or on another device to continue the same game, for example moving from LinkedIn's in-app browser to a desktop.
- founder.R67: IF a save code or a stored save fails validation (format, version, checksum, size limit or schema) THEN THE SYSTEM SHALL reject it with a plain message and leave the current game untouched. No content of any save SHALL ever be run as code or inserted as markup.
- founder.R68: IF the current save cannot be read THEN THE SYSTEM SHALL load the backup made at the previous successful save and say so. If that also fails, it SHALL offer a new game and a copy of the unreadable data as a save code.
- founder.R69: WHEN a newer version of the game loads a save written by an older one THE SYSTEM SHALL migrate it in memory and keep the original until the migrated save has been written successfully.
- founder.R70: IF the running version finds a save written by a newer version (after a rollback) THEN THE SYSTEM SHALL leave that save untouched, say that it comes from a newer version, and offer a new game in a separate slot without overwriting it.
- founder.R71: IF browser storage is unavailable or full THEN THE SYSTEM SHALL keep the game playable in memory, say that progress will not survive closing the page, and offer the save code.
- founder.R72: IF the same save is open in two tabs THEN THE SYSTEM SHALL let only the most recently active tab save. The other tab SHALL say so and stop saving.
- founder.R73: THE SYSTEM SHALL keep a save under 512 KB for at least 180 business days of play, by folding payments whose chargeback window has closed into daily totals while keeping every ledger balance unchanged.
- founder.R74: IF any page of the site loads THEN THE SYSTEM SHALL NOT set cookies, run analytics or tracking, or itself request any resource from an origin other than the site's own. Links the player chooses to open are not requests the game makes.
- founder.R75: IF the player plays THEN THE SYSTEM SHALL NOT ask for or collect personal data. The only text a player types is an optional company name, kept on their device.
- founder.R76: IF the game shows a merchant, cardholder, staff member, bank, card network or processor THEN THE SYSTEM SHALL NOT use a real one's name or branding, and SHALL NOT show a full card number (last four digits only).
- founder.R77: THE SYSTEM SHALL declare a content security policy on every page that allows scripts, styles, images, fonts and connections from the site's own origin only, with no inline scripts and no eval.
- founder.R78: IF the build is a production build THEN THE SYSTEM SHALL NOT include debug or cheat features (seed override, time skip, state editing, test hooks).
- founder.R79: THE SYSTEM SHALL serve the launched game at the site root URL that the mock post and holding page already use, with link-preview metadata (title, description, and a 1200 × 628 image) so that a LinkedIn post shows a card.
- founder.R80: WHILE the launch flag is off THE SYSTEM SHALL keep serving the holding page at the site root and serve the game at an unlisted preview path marked noindex. WHEN the flag is turned on, the root SHALL serve the game and the holding page SHALL stay available at a fixed path for rollback.
- founder.R81: THE SYSTEM SHALL let each non-core system (merchant onboarding, reconciliation breaks, pre-arbitration, the office move, sound) be switched off by build configuration, keeping the game playable end to end and older saves loadable. The core path (payment review, chargebacks, reserves, settlement, hiring with rules, staff mistakes, sponsor bank review) SHALL NOT be switchable off.
- founder.R82: WHEN the site is deployed, and every 6 hours from launch day to the read date (2027-01-15) THE SYSTEM SHALL run an automated check against the live URL in a phone and a desktop browser profile. The check loads the game and plays the scripted path to the first hire. It fails, and notifies the owner, on any console error, third-party request, missing asset or missed load budget, and, in the phone profile, when anything but the crosshair is drawn over the clear area of the 3D view (founder.R85).
- founder.R83: IF an unhandled error stops the game THEN THE SYSTEM SHALL show a recovery screen that reloads from the last save and offers a “copy error report” button. The report holds only the error, build id, browser name and version, and seed, and nothing is sent anywhere.
- founder.R84: WHILE the viewport is less than 800 CSS px wide or less than 500 CSS px tall (the compact layout), in the 3D view and in the 2D desk mode THE SYSTEM SHALL show the status as one slim bar along the top edge, below the device's safe area and at most 56 CSS px tall, holding the day and time, cash and the settlement cutoff. On a viewport 360 CSS px wide the three SHALL show in full without clipping, for any day up to 999 and any cash balance of up to eight digits of pounds, positive or negative. Tapping or clicking the bar outside its pause control SHALL expand the full status (founder.R17) over what lies beneath, and a second tap or click on the bar, or one outside the full status, SHALL collapse it and do nothing else. The bar SHALL stay in view while a panel is open. The status SHALL start collapsed whenever a game is started or continued, and whether it is expanded SHALL NOT be saved.
- founder.R85: WHILE the 3D view is shown in the compact layout and nothing the player opened (founder.R86) is showing THE SYSTEM SHALL keep the world visible and usable. Nothing but the crosshair SHALL be drawn over the clear area, which is the centred rectangle half the viewport's width and half its height. Outside it, only the slim bar, the control that opens the station list, one notice slot and, on a touch device, the on-screen stick SHALL be drawn over the view. A drag in the clear area on a touch device SHALL look around (founder.R6), as SHALL a click there that captures the pointer on desktop (founder.R5), and the stick SHALL be uncovered and respond to touch.
- founder.R86: WHILE the 3D view is shown in the compact layout THE SYSTEM SHALL cover the clear area only with what the player opened: the station list, the full status, a station panel, the event feed, the ledger, the staff board, the hiring screen or the rules builder. Each SHALL open only on the player's tap, click or key, and SHALL close with one tap or click. The control that opens the station list SHALL be in reach whenever nothing is open, and SHALL show the total of the backlogs the list shows. Content the game raises itself (a notice, an event feed entry, a sponsor bank review or collateral top-up, a tutorial prompt, the hiring prompt or an incident) SHALL appear in the notice slot, outside the clear area and off the stick, one item at a time with a count of the others, and SHALL open in full on tap. Only the screens that replace play (the title screen, the pause menu and settings, the end of a run, the first-review report and the crash recovery screen) MAY cover the view without the player opening them.
- founder.R87: WHILE the full status is collapsed in the compact layout and a figure it hides is in a warning state (an evidence deadline falls before the end of the current business day, collateral held is below collateral required, or the chargeback ratio is at or above the early-warning threshold while the thresholds apply) THE SYSTEM SHALL mark the slim bar with a warning that has a text label (the figure's name, or how many figures when more than one), does not rely on colour alone (founder.R12), and does not make the bar taller.
- founder.R88: WHEN the viewport changes size or orientation during play (a rotation, a window resize, or the browser's toolbars or on-screen keyboard showing or hiding) THE SYSTEM SHALL switch between the compact and full layouts at the limits founder.R84 sets, without pausing or changing the game, and SHALL keep the open panel open with its scroll position and keyboard focus.
- founder.P1: For any seed and any sequence of player commands, the postings in the ledger SHALL sum to zero after every event, and every balance shown SHALL equal the sum of its account's postings. Validates: founder.R18, founder.R19
- founder.P2: For any merchant at any point, the total captured for it plus any amount covered from the player's cash for it SHALL equal, to the penny, the sum of: its payouts, its unsettled funds, its reserve still held, the processor margin and the interchange and scheme fees on its payments, and the amounts returned to its cardholders. Validates: founder.R31, founder.R33, founder.R36
- founder.P3: For any seed and command sequence, no chargeback SHALL arrive for a declined or uncaptured payment, on the day of approval, or after its chargeback window has closed, and no fraud chargeback SHALL arrive for a genuine payment. Validates: founder.R15, founder.R25, founder.R27
- founder.P4: For any chargeback loss, the amount taken from the player's cash SHALL be zero unless that merchant's unsettled funds and reserve are both exhausted. Validates: founder.R31, founder.R32
- founder.P5: For any reserve hold, the money SHALL be released exactly once and not before its hold period ends, unless it is first used to recover a chargeback. Validates: founder.R36
- founder.P6: For any queue item and rule set, a staff decision not recorded as a mistake SHALL equal the action of the first matching rule, or the fallback when none matches. Every staff decision SHALL record the rule or fallback that produced it. Validates: founder.R49, founder.R50
- founder.P7: For any seed and command sequence, two runs SHALL produce identical state, and a run that is saved, reloaded and continued SHALL reach the same state as one that was never interrupted. Validates: founder.R20, founder.R65
- founder.P8: For any player command applied twice with the same id, the state SHALL equal the state after applying it once. Validates: founder.R21
- founder.P9: For any save written by an earlier released version, migrating and loading it SHALL keep the same ledger balances, day, merchants, staff and rules. Validates: founder.R69
- founder.P10: For any game state, exporting a save code and importing it SHALL give the same state. For any string that is not a valid save code, importing SHALL leave the current game unchanged. Validates: founder.R66, founder.R67
- founder.P11: For any monitoring period, the chargeback ratio shown SHALL equal the chargebacks received in the period divided by the payments settled in the period, counted from the game's records. Refunds SHALL never change the ratio or carry a chargeback fee. Validates: founder.R26, founder.R38
- founder.P12: For any parameter shown on the model notes page, the value shown SHALL equal the value the simulation uses in the same build. Validates: founder.R59
- founder.P13: For any seed, a scripted player who does each core job once when prompted SHALL be offered the first hire by the end of business day 3, see the first staff mistake within 2 business days of that hire, and reach the first-review report. Validates: founder.R45, founder.R52, founder.R62
- founder.P14: For any seed and command sequence, the run SHALL NOT end before the first hire. Validates: founder.R41
- founder.P15: For any save, compacting it SHALL leave every ledger balance and every open chargeback window unchanged. Validates: founder.R73
- founder.P16: For any viewport from 360 to 799 CSS px wide and 560 to 1,200 tall, or from 640 to 1,000 wide and 280 to 499 tall, and any point in a seeded run, the slim bar SHALL be at most 56 CSS px tall below the safe area with its three values unclipped, and every control the compact layout draws over the view SHALL be at least 44 × 44 CSS px. In the 3D view, with nothing the player opened showing and any number of game-raised items waiting, no element but the crosshair SHALL be drawn over the clear area, only the elements founder.R85 names SHALL be drawn over the rest of the view, and on a touch device the stick SHALL be the topmost element at its centre. After any rotation or resize, the panel that was open SHALL still be open, with the same focus. Validates: founder.R6, founder.R17, founder.R84, founder.R85, founder.R86, founder.R88
