---
bet: founder
title: "Fintech founder: first-person payments tycoon"
decision: approved_with_conditions
approver: anoop
decided_at: "2026-12-12T20:20:56.508Z"
git_sha: defd04b18764270f5dc97eed475e44e3544b447c
conditions:
  - "1) Fix F1 (R64 leak: baseline lines and decision answers can publish LinkedIn figures on /record/) before recording the LinkedIn baseline anywhere on the publish list, or keep the figure off the list. 2) Fix F2 (limit Deploy's workflow_dispatch to refs/heads/main, or guard the push step) before the first hand-started deploy. 3) After merging to main, confirm a green Deploy run then a green Synthetic check in GitHub Actions (R82). 4) At the launch gate, before turning launch on: run the cold play test (R46), check fps on a real phone (R10), and decide F4 (no staff mistake can happen if the player declined every merchant before hiring)."
residual_uncertainty: []
cost:
  seat_runs: 372
  seconds: 425073
  attempts_total: 75
  retries: 33
  tokens: 963598700
  usd: 816.8157018999999
  runs_without_usage: 0
approvals:
  - { by: anoop, at: "2026-12-12T20:20:56.506Z", decision: approve with conditions, conditions: "1) Fix F1 (R64 leak: baseline lines and decision answers can publish LinkedIn figures on /record/) before recording the LinkedIn baseline anywhere on the publish list, or keep the figure off the list. 2) Fix F2 (limit Deploy's workflow_dispatch to refs/heads/main, or guard the push step) before the first hand-started deploy. 3) After merging to main, confirm a green Deploy run then a green Synthetic check in GitHub Actions (R82). 4) At the launch gate, before turning launch on: run the cold play test (R46), check fps on a real phone (R10), and decide F4 (no staff mistake can happen if the player declined every merchant before hiring).", sha: defd04b18764270f5dc97eed475e44e3544b447c, digest: 1d2ea8dea1feeab5f9567d0ae677950a826eedee19c7af05d068af5ddab328db, via: { channel: cli, agent: claude-code, os_user: root, host: vm, relayed: true } }
approvers_required: 1
risk: security
packaged_at: "2026-12-12T10:15:44.738Z"
packaged_sha: defd04b18764270f5dc97eed475e44e3544b447c
packaged_digest: 1d2ea8dea1feeab5f9567d0ae677950a826eedee19c7af05d068af5ddab328db
---

# Acceptance: founder (Fintech founder: first-person payments tycoon)

**Recommendation: accept with conditions.** Accepting doesn't launch: `launch: false` (`src/params/flags.ts:19`), so the holding page stays at the root and the game stays on the noindex `/play/` preview.

## 1. Bet and criteria
| | |
|---|---|
| Outcome | Launch post reaches **3× median impressions** of your last 10 LinkedIn posts, plus **3+ enquiries** about Bridgie or building work that mention the game |
| Kill | Launch post below **1× median impressions** after 7 days |
| Read by | 2027-01-15 (launch around 2027-01-08) |
| Baseline | **Not pulled yet.** It has to be pulled before posting, and see finding F1 for where to record it. |
| Scope | The full six-system game in 3D first person, on phone and desktop (D13, D22, D23); compact phone layout (D32 → R84–R88) |

No build evidence can prove the outcome. Only the launch post can. This page checks that what was built matches the signed spec, and that the launch gate can be run.

## 2. What changed and blast radius
> ⚠ **Gap:** the runner packet's change section reads `(no diff stat)`, and this seat wasn't allowed to compute one. The blast radius below comes from the design and a look at the repo, not a file-by-file diff.

- **Services:** GitHub Pages, serving `docs/`. Today it holds `index.html` (the holding page, now carrying a CSP and an external `holding.css`, so it is not "kept as it is" as the design says), `play/`, `notes/`, `record/`, `og/`, `og.jpg` and `garage.jpg`.
- **Public now, once merged:** the `/play/` preview (noindex) and the `/record/` build record (noindex). The record publishes the bet, the decision log, requirements, design, test results and acceptance, leaving out D14 and D21.
- **CI and permissions:**
  - `.github/workflows/deploy.yml` runs on a push to main and by hand. Its build job has **`contents: write`** and pushes the built `docs/` to `main` with the repository's own token.
  - `synthetic.yml` runs every 6 h until 2027-01-15 with `contents: read`.
- **Data:** only the player's own browser storage (`float.founder.*` keys: current and backup slots, a meta record, settings). There is no server, no account, no analytics and no personal data apart from an optional company name.
- **Config:** `src/params/flags.ts` holds `launch` plus 5 non-core flags (onboarding, reconciliation breaks, pre-arbitration, office move, sound). The save format moved past v1 (compressed save, D40), and migrations from every earlier format are in place (v1–v6 fixtures).
- **Build environment:** **none of the 149 runs that wrote code ran in a sandbox.** All 149 had the full access of the account that started Bridgie.

## 3. Evidence matrix

### Not proven by automation (yours to prove)
| ID | Tier | What's missing | When it gets proven |
|---|---|---|---|
| **R10**: 30 fps median on the reference phone | owner-checked | The container has no GPU, so only the governor's behaviour is tested (T14: median 45 fps on emulated software rendering) | Your real-phone checks plus the cold play test (gotcha 2026-11-28) |
| **R46**: first hire ≤ 8 min median (nobody over 12), report ≤ 25 min | owner-checked | Bot playthroughs only; the cold play test record sheet is blank | Launch gate, week 6: 3–5 cold players (gotcha 2026-12-05) |
| **R82**: live Deploy → Pages → Synthetic chain and the failure email | owner-checked | The synthetic check passes against a locally served build (T39); the live GitHub run hasn't happened | After merge: check the Actions tab shows a green Deploy, then a green Synthetic (gotcha 2026-12-12) |
| **R79**: LinkedIn shows the game's card | launch step | LinkedIn caches the holding page's card | Refresh the URL in Post Inspector before posting |

### Weak or partial evidence
| ID | Task | Concern |
|---|---|---|
| R46, R62, P12, P13 | [T21](.bridgie/runs/founder/) | Thin evidence text with no file or line references. The unit log shows only totals (85 files, 1411 tests), so these files passing is inferred. |
| R21 | T29 / D42 | **Accepted limitation:** the double-tap guard catches click events only, not touch. |
| R73 | T27, T29 | Passes at 17–20% of 512 KB, but by **compressing** the save (D40), not only by folding as R73's text says. The spec and design weren't updated. **Accepted limitation:** unreleased fixed-reserve holds aren't folded (an `it.fails` test is pinned). |
| R81 | T34 | Built-UI play with a flag off is tested only for onboarding and sound. Reconciliation breaks, pre-arbitration, office and all-off are proven at sim level only, and they are your D27 rollback lever. |
| R88 | T42 | Restoring the scroll position isn't tested in 3D: removing `keeper.restore()` still passes. |
| R9 | T13 | "Same save across the 2D switch" has no dedicated test. |
| R12 | T36 | Some outcome screens never get a contrast or colour-only check (game over, crash, breaks, board, the live R87 mark). Keyboard-only play is proven in 3D only. |

<details><summary>All rows: 88 requirements and 16 properties, each passing on mechanical, specified, contracts, behavioural and adversarial checks</summary>

| Task | Requirements | Attempts |
|---|---|---|
| T01 | R77, R80 | 2 |
| T02 | R13, R18, R19, R20, R21, P1, P8 | 1 |
| T03 | R2, R16, R78 | 2 |
| T04 | R15 | 1 |
| T05 | R22, R23, R24 | 1 |
| T06 | R33, R35, R36, P5 | 1 |
| T07 | R25, R27, R28, R30, P3 | 1 |
| T08 | R26, R31, P2 | 1 |
| T09 | R32, R43, P4 | 2 |
| T10 | R17, R37, R38, R39, R40, P11 | 2 |
| T11 | R4, R5, R7, R8 | 1 |
| T12 | R6 | 1 |
| T13 | R9 | 1 |
| T14 | R10*, R11 | 2 |
| T15 | R58 | 2 |
| T16 | R61 | 2 |
| T17 | R41, R45, P14 | 1 |
| T18 | R48, R49, R50, R51, R54, P6 | 1 |
| T19 | R52, R53, R57 | 2 |
| T20 | R55 | 1 |
| T21 | R46*, R59, R62, P12, P13 | 3 |
| T22 | R63, R64 | 3 |
| T23 | R65, R68, P7 | 1 |
| T24 | R66, R67, P10 | 1 |
| T25 | R69, R70, P9 | 1 |
| T26 | R71, R72 | 2 |
| T27 | R73, P15 | **6** |
| T28 | R83 | 1 |
| T29 | R42, R44, R47 | **7** |
| T30 | R34 | 1 |
| T31 | R29 | 2 |
| T32 | R56 | 1 |
| T33 | R14 | 1 |
| T34 | R81 | 2 |
| T35 | R60 | 3 |
| T36 | R12 | 1 |
| T37 | R74, R75, R76 | 1 |
| T38 | R3 | 2 |
| T39 | R1, R79, R82* | 2 |
| T40 | R84, R87 | 1 |
| T41 | R85, R86 | 4 |
| T42 | R88, P16 | 1 |

\* = owner-checked part (see above). Every task's checks passed: npm ci, lint, typecheck, build, test:unit, test:contracts and test:e2e. The last full e2e run had 530 passed and 0 failed (T35); after T29's fix, 448 passed, 0 failed and 62 skipped.
</details>

## 4. Findings
All findings were marked *minor* by the reviewers. These are the ones that bear on the bet's goal (LinkedIn, phone, a public record, security risk):

| # | Finding | Why it matters here |
|---|---|---|
| **F1** | **R64 leak (T22):** LinkedIn analytics figures are removed, and fail the build, only under a heading containing "LinkedIn analytics". A figure written on the bet's `Baseline:` line or in a decision answer gets **published on `/record/` without the build failing.** | The bet tells you to pull the baseline before posting. Writing it in the natural place publishes it, against D29 and R64. |
| **F2** | **Deploy can publish any branch (T39):** `workflow_dispatch` isn't limited to main, and the job ends `git push origin HEAD:main`. A hand-started run on a branch descended from main moves main forward and **publishes unreviewed code live**. | Security-risk bet, and the job has `contents: write`. |
| F3 | Crash handling (T28): any script error in the window, including scripts the in-app browser or an extension injects, ends the game. A save that crashes on load loops with no way out from the crash screen. | LinkedIn's in-app browser is the main way in, and it hides the reload button. |
| F4 | First-mistake guarantee (T19): it can't fire if the player declined everything before hiring, because every merchant has left. **No owner decision recorded.** | The core idea (staff mistakes) can go missing for an adversarial cold player. |
| F5 | Phone tap handling (T40): with the status expanded, the first tap on the first-review report is swallowed to fold a status that can't be seen. "New game" and "Rewind" don't collapse the status. | Friction at the moment that leads to sharing. |
| F6 | 3D memory (T32): switching between garage and office leaks GPU memory, which raises the risk of losing the WebGL context on iOS. With 21+ staff, two people share a desk. | iPhone, a long session. |
| F7 | Saves: storage that refuses reads but accepts writes can overwrite a newer save (T25); two visible tabs can race (T26); the title-screen Load can run `play()` twice (T24). | Edge cases; no evidence that players hit them. |
| F8 | Spec drift: the holding page was changed (T01), R73 is now met by compression (D40), and the design's save section still says folding. | The published record shows a design that doesn't match the code. |
| F9 | Other minor items: duplicate notice for a further incident cost (T41); a deferred termination cleared by a review passed before hiring (T17); the real-brand name check is case-sensitive (T37); the scroll listener isn't throttled on long panels (T42). | Low. |

## 5. Rollback and alerts
- **Rollback:**
  - Before launch, rolling back means reverting the merge. There is no server data, so nothing needs repair.
  - After launch, revert the launch commit and the holding page comes back from `docs/holding/` within minutes.
  - A broken non-core system: switch its flag off and redeploy. Be aware that the built UI is tested with flags off only for onboarding and sound (T34).
  - A save from a newer build stays untouched after a rollback (R70).
- **Alerts:** a failed synthetic check is a failed Actions run, and GitHub emails you. It runs on every deploy and every 6 h until 2027-01-15, on phone and desktop. It fails on console errors, third-party requests, missing assets, missed budgets, or anything drawn over the clear area. **The live chain hasn't run yet (R82).**
- **In-page telemetry:** none, by choice (D28). Where players stall shows up only in play tests.

## 6. Residual uncertainty (what you're carrying on judgement)
1. R10, R46 and R82 are owner-checked by design: you prove them at the launch gate and after merge, not here.
2. **Reviewers are uncalibrated:** claude-code has never been tested on planted bugs, and `cross_family: false`, so the same model family built and reviewed the code.
3. **No sandbox:** 0 of 149 runs that wrote code were isolated; they had the full access of the account that started Bridgie.
4. **No diff stat** in the packet, so nobody has listed which files changed outside the design's map.
5. The cold play test and real-phone checks after D32 aren't on record here (the T42 screenshots are emulated WebKit).
6. The outcome itself (3× reach, 3+ enquiries) is untested until the post goes out. The baseline hasn't been pulled.
7. Open owner decision: F4 (no mistake can happen if the player declined everything before hiring).
8. **Cost is a fragility signal:** 372 runs, about 118 h of agent and check time, 963.6M tokens, **$816.82 at list price, 5.4× the signed $150 and 1.9× the $430 projected on 2026-11-28.** 75 attempts, 33 of them retries; T29 took 7 attempts and T27 took 6; 8 owner unblocks (D36–D43), 4 of them for test-harness or flake problems rather than product defects.

## 7. Decision
**Accept with conditions:**
1. Before you record the LinkedIn baseline anywhere on the publish list, fix F1 (leave out baseline lines and decision answers by pattern) or keep the figure off the list.
2. Before the first hand-started deploy, fix F2 (limit `workflow_dispatch` to `refs/heads/main`, or guard the push step).
3. After merge, confirm a green Deploy then a green Synthetic in Actions (R82).
4. At the launch gate, run the cold play test (R46) and a real-phone fps check (R10) before turning `launch` on, and decide F4.

<details><summary>Raw files</summary>

- Bet: `.bridgie/bets/founder/bet.md`
- Requirements: `.bridgie/specs/founder/requirements.md`
- Design: `.bridgie/specs/founder/design.md`
- Tasks: `.bridgie/specs/founder/tasks.json`
- Run logs: `.bridgie/runs/founder/` (322 run folders; e.g. `hardener-57/behavioural-full.log`)
- Workflows: `.github/workflows/deploy.yml`, `.github/workflows/synthetic.yml`
- Flags: `src/params/flags.ts`
</details>

## Spec changes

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
