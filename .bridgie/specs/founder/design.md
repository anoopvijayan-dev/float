# Design — Fintech founder: first-person payments tycoon

## Context
- **What exists.** The repository has no game code. `docs/` is the GitHub Pages site. It holds a phone-first holding page (`docs/index.html`, which promises no sign-up, no cookies and no tracking) at the root URL the E-panel mock post links to. `marketing/mock-post/scene.html` is a staged Three.js garage built from procedural boxes and canvas textures, and it stays frozen for the interviews. No living spec exists yet.
- **Who it is for.** Payments and fintech people in the owner's UK/EU LinkedIn network: peers and hiring managers (D10, D17). They arrive from the feed, often on a phone inside LinkedIn's in-app browser (D15, D23), and many only skim. Hiring managers want to see back-end judgement, not a toy (D11, D18). Tycoon gamers are a non-goal (D17).
- **What it must do.** It must be the full six-system game in real 3D first person, playable on phone and desktop (D13, D22, D23). The payments realism is the proof, not the pitch (Expected outcome). It is free, needs no sign-up, collects nothing personal and is labelled simplified (board).
- **The core the board says gets cut first.** Staff who run your rules is the idea and the only edge (board, shared risk 1). This design names a core path that no flag can turn off, and orders the build around it: review a payment → a chargeback lands and draws on the reserve → run settlement → hire someone who runs your rule → absorb their mistake → sponsor bank review → first-review report.
- **Limits.** 6 weeks and $150 of tokens; launch around 2027-01-08; read on 2027-01-15. Static hosting only: no server, no accounts, no telemetry.

## Options considered
### 1. Where the game's rules live
- **A. In the scene.** Game state lives in Three.js objects and per-station scripts. This gives the fastest first frame. **Lost:** money and rules cannot be tested without a browser, a 2D fallback would mean writing the game twice, and nobody could check the realism, which is the claim the post rests on.
- **B. A deterministic simulation core with two thin presentations (chosen).** A pure TypeScript core owns the clock, ledger, payments, disputes, settlement, reserves, sponsor bank, merchants and staff. It takes commands and elapsed time and returns state and events. It never touches the DOM, the wall clock or Math.random. The 3D world and the 2D desk mode both read its state and send it commands.
- **C. A full game engine with an editor (Babylon.js or PlayCanvas).** **Lost:** a bigger first download on a phone, an editor-centred workflow that agents cannot drive or test well, and the owner's chosen stack in the mock is Three.js.

### 2. Moving around on a phone
- **A. Free movement only, with two on-screen sticks.** **Lost:** awkward in an in-app browser and slow to reach the first hire, so the phone clicker who bounces leaves (customer.yaml).
- **B. A fixed camera at each station, with no walking.** **Lost:** the owner chose walking around the garage and office in 3D (D13, D22).
- **C. Free walking plus tap-to-travel to any station (chosen).** Everyone can walk, but no job needs it.

### 3. Where the work is shown
- **A. On in-world screens drawn as canvas textures, as in the mock.** **Lost:** unreadable at phone sizes, tiny touch targets, and no accessibility.
- **B. DOM panels over the 3D view, with the in-world monitor showing a low-detail mirror (chosen).** The same panels serve the 2D desk mode, so each job has one UI.

### 4. How progress is saved
- **A. An append-only event log, replayed on load.** **Lost:** it grows without limit, loads slowly on a phone, and every rule change breaks old logs.
- **B. A versioned snapshot with a backup slot, plus an exportable save code (chosen).** Seeded replay of commands is kept for tests and error reports only.

### 5. How we know it works in production
- **A. A cookieless third-party counter of a few events.** **Lost by default:** it breaks the holding page's no-tracking promise and adds a third-party origin. It is left to the owner as a question.
- **B. No telemetry in the page (chosen).** Instead: a scheduled synthetic check of the live URL, the LinkedIn post analytics for the outcome, and cold play tests before posting.

### 6. Hosting and preview
- **A. A new host with per-branch previews (Netlify, Cloudflare Pages).** **Lost:** a new account and a new third party, and a move away from the URL already sent in mock-post DMs.
- **B. Keep GitHub Pages serving docs/ (chosen).** The game builds to an unlisted preview path, and a flag switches the root over at launch.

## Decision
### Shape
- `src/sim/` is the core. Each unit has one reason to change:
  - `clock`, `rng` and `ledger`;
  - `payments` (generation and the authorisation queue);
  - `disputes` (chargebacks, representment, pre-arbitration, refunds);
  - `settlement` (batch, reconciliation, payouts);
  - `reserves` (merchant reserves and the recovery waterfall);
  - `bank` (collateral, monitoring, reviews, game over);
  - `merchants` (profiles, onboarding, churn, failure);
  - `staff` (hiring, rule evaluation, mistakes, incidents, escalations);
  - `story` (tutorial beats and the first-mistake guarantee);
  - `explain` (cause records for the event feed).
  
  Systems are plain modules that share one event type. There is no plugin framework.
- `src/params/` is one versioned parameter file holding every balance and realism value. The core and the model notes generator both read it, so the notes cannot drift from the game (P12). Balance tuning churns here and nowhere else.
- `src/app/` is the shell: command dispatch with ids (R21), the fixed-step loop, pause rules, flags, autosave, and the error boundary and crash screen.
- `src/ui/` is the DOM layer: HUD, station panels, rules builder, event feed and explanations, glossary, menus, settings, the first-review report and share. Both presentations use it.
- `src/view3d/` is the Three.js layer:
  - the garage and office, built from procedural geometry and canvas textures (the mock's look, with a small download);
  - stations, staff avatars and the first-person camera;
  - keyboard, mouse and touch input, and tap-to-travel;
  - the quality governor and WebGL context-loss handling.
- `src/save/` handles serialising, validating, checksums, migrations, compaction, save codes and coordination between tabs.
- `site/` holds the static pages built with the game: the model notes page (tables generated from params, plus hand-written prose), the build record page (rendered from the publish list), and the holding page, kept as it is.
- `tests/` holds:
  - unit and property tests on the core;
  - bot playthroughs;
  - Playwright end-to-end runs: desktop, phone emulation with touch, 2D mode, 3D on SwiftShader (as `marketing/mock-post/shot.cjs` already does), the network and cookie audit, and load budgets.

### The payments model
The player runs a small payment facilitator backed by a fictional sponsor bank. Every value is a default in params and is shown on the model notes page.

| Concept | In the game | Stands for | Simplified or left out |
|---|---|---|---|
| Authorisation | approve, decline or hold; approving captures at once | authorisation and capture | no separate capture timing, no partial or incremental captures, no reversals |
| Pricing | the merchant service charge by merchant type, minus interchange and scheme fees, is your margin | blended pricing | single blended rates, no card-type tables |
| Settlement | one daily batch, run before the 17:00 cutoff; merchants paid the next business day | clearing, settlement and merchant funding | one network, one currency, net settlement |
| Reconciliation | the network's report against your ledger: duplicate, missing or mismatched captures | settlement reconciliation | three break types only |
| Chargebacks | five reason categories; amount and fee debited at once; evidence deadline; fight or accept; pre-arbitration | the network dispute cycle | categories, not network reason codes; no retrieval requests; ends at pre-arbitration |
| 3-D Secure | a signal at review; authenticated fraud is won with that result | liability shift | no exemptions or challenge flows |
| Refunds | started by the merchant, go through settlement, no fee, not counted in the ratio | refunds | none |
| Recovery | unsettled funds first, then the merchant's reserve, then your cash | the facilitator carries merchant credit risk | no collections |
| Merchant reserves | rolling (a share held for a period) or fixed (held up to an amount) | merchant reserves | no combined reserves |
| Collateral | held with the sponsor bank, sized by volume and ratio band | sponsor bank collateral | one bank, one formula |
| Monitoring | chargebacks over settled payments, counted per period; warning and excessive thresholds; reviews, fines, termination | network dispute monitoring programmes | game thresholds, not any network's; no fraud-amount ratio |
| Merchants | a hidden profile (fraud, dispute, refund and failure rates) that the application only hints at | underwriting | no KYC, AML or sanctions screening |
| Time | a business day is about 2 real minutes; windows, deadlines, holds and the monitoring period are compressed by one factor (×10) | calendar time | stated wherever a window first appears |

### Staff, rules and mistakes
- **Roles map to stations:** payments analyst (authorisation queue), disputes analyst, settlement and reconciliation analyst, and underwriter. Each hire has a skill from 1 to 5, a salary and a daily capacity, and sits at a desk.
- **Rules are data, not code.** Each staff member has an ordered list of up to 8 rules, and the first match wins. Conditions are joined by AND over the signals that station shows; OR is written as two rules. A fallback covers items no rule matches. The core evaluates the rules, shows them as sentences and records the rule behind every decision (P6). This is the inspectable rules model a back-end reader can check.
- **Mistakes have three names, used the same way in copy and code:** your rule (it did what it said, and that cost money), slip (the rule was misapplied, at a rate set by skill and workload) and judgement (a wrong call on a “use your judgement” item). Two of the slips are failures practitioners describe (research, LinkedIn source): refunding a payment that has already been charged back, and losing a chargeback by default when its deadline is missed.
- **After the hire, the player still has work.** Escalations land in their own queue, incidents need a response, rules need editing, unstaffed stations still need doing, reviews come round, and the next hire and the office move open up. This answers the board's risk that there is nothing to do after the hire.

### The arc of a run
1. Day 1, in the garage, alone. Short prompts walk the player through reviewing payments. Tutorial prompts pause the clock.
2. By day 2, a chargeback arrives on a day-1 payment. The player responds and sees the waterfall reach the reserve. At 17:00 they run settlement.
3. Hiring unlocks once each job has been done, or at the end of day 3 (R45). The player makes the first hire and sets the first rules.
4. Within 2 business days, the hire makes a costly mistake (R52). The incident traces it to the rule or the slip.
5. The next sponsor bank review judges the period. The first-review report follows, with links and share (R62, R63). Target: about 20 minutes, 25 at most (R46).
6. Keep playing: more merchants through onboarding, more hires, the office move at the third hire, and reviews that can end the run.

### Requirement map
| Requirements | Where |
|---|---|
| R1–R3, R74, R77, R79, R80 | build, `site/`, hosting |
| R4–R7, R9–R11, R56 (3D space) | `view3d/` |
| R8, R12–R14, R17, R44, R48, R55, R57, R58, R60–R63, R83 | `ui/` (both presentations) |
| R15, R16, R20, R21 | `sim/clock`, `sim/rng`, `app/` |
| R18, R19 | `sim/ledger` |
| R22–R24 | `sim/payments` |
| R25–R30 | `sim/disputes` |
| R31–R36 | `sim/settlement`, `sim/reserves`, `sim/merchants` |
| R37–R41 | `sim/bank` |
| R42, R43 | `sim/merchants` |
| R45, R47, R49–R54, R56 (milestone) | `sim/staff`, `sim/story` |
| R46 | `params/` tuning, bot tests, the cold play test |
| R59, R64 | `site/` generators |
| R65–R73 | `save/` |
| R75, R76, R78 | content generators, build config |
| R81 | `params/` flags, `app/` |
| R82 | CI workflow |

No requirement is unmapped. R46 has no single module: tuning meets it, and only the play test proves it.

### Words with one meaning
These words mean the same thing in copy and in code: payment, authorisation, capture, settlement batch, payout, chargeback, representment (fight), pre-arbitration, refund, chargeback ratio, monitoring period, review and incident, plus the three mistake kinds. Two need care:
- **reserve** is always the merchant's money, held by you;
- **collateral** is always your money, held by the sponsor bank.

### Out of scope
- Tycoon gamers as an audience (D17).
- Any money, ads or purchases.
- Accounts, cloud saves, leaderboards and multiplayer.
- Analytics, unless the owner answers otherwise.
- Real card data, and real company, bank or network names.
- Languages other than UK English, and currencies other than GBP.
- Native apps and app stores.
- A training or B2B version (a later bet).
- Controllers and VR.
- Arbitration, partial captures, FX, and KYC and AML detail.

## Consequences
- **Gains.** The money model can be tested without a browser, so the invariants (P1–P15) run in milliseconds and a bot can play thousands of days. The 2D desk mode comes almost free and covers WebGL failures, accessibility and the synthetic check. The notes page cannot drift from the game. A hiring manager can read the rules engine, the ledger and the record.
- **Costs.** Two presentations must stay in step. This is limited because both use the same `ui/` panels, and the 3D layer only adds walking and atmosphere. DOM panels over 3D feel less part of the world than the mock's monitor. Procedural art looks plain, which we accept because it is the mock's look. Without telemetry, we learn where players stall only from play tests. The ×10 time compression will draw comments. It is stated openly, and the post already invites corrections (pitch.md).
- **Build order to protect the core.**
  - Week 1: the core path in the simulation with the 2D desk mode, and a grey-box garage on the preview path for the D15 phone check from a LinkedIn DM.
  - Weeks 2–3: the full core path playable in 3D on a phone, first hire and mistake included, with a checkpoint at the end of week 3 (see Rollout).
  - Weeks 4–5: onboarding, reconciliation breaks, pre-arbitration, the office, the notes and record pages, and polish.
  - Week 6: cold play tests, budgets and the launch gate.
- **Duplication.** The garage geometry repeats the mock scene's ideas. The mock stays frozen for the interviews (founder-mock-post.md, Keep it as is), so the two share no code.
- **Tests.**
  - Property tests for P1–P15.
  - Unit tests for rule evaluation, fee rounding, the waterfall, reserve releases and migrations.
  - Bot playthroughs for balance, and for P13. A bot that approves everything goes under after its first hire; a bot with sensible rules survives the first review.
  - Playwright for controls, the 2D fallback, saves, budgets, and the network and cookie audit.
- **What someone will misunderstand in six months:**
  - First-person means a real 3D view (D13), not just that you do every job.
  - A and D move the player except while a panel is open (R8).
  - Game days are not real days, and only windows, deadlines, holds and the monitoring period are compressed (R15).
  - Reserve and collateral are different money.
  - A mistake is always one of the three named kinds.
- **Most likely wrong:** the time numbers (2 minutes a day, ×10, 8 minutes to the first hire). The cheapest check is the bot timings in week 1 and the D15 phone check on the grey-box preview, before any art.
- **Perspective check:** the security, platform, staff, clean-code and data-intensive questions are answered in Security notes, Rollout and flag, Observability, the build order and Shape above, and Data changes and Failure modes below.

## Data changes
- **No server data.** Everything lives in the player's browser.
- **Storage keys,** namespaced to the game:
  - a current slot;
  - a backup slot holding the previous good save;
  - a small meta record (format version, build id, generation counter, last saved game day);
  - a separate settings record (sound, reduced motion, field of view, quality, 2D mode).
- **Save contents:** seed and generator state, params version, clock, the flags at save time, ledger accounts and postings (compacted), open payments still inside their window, disputes, merchants with their hidden profiles, staff and rules, incidents, escalations, tutorial progress, and the company name.
- **Ledger accounts:** your cash; network settlement; each merchant's unsettled funds; each merchant's reserve; sponsor bank collateral; margin; interchange and scheme fees; chargeback fees; chargeback losses; fines; salaries; the founder loan; amounts returned to cardholders.
- **Size:** under 512 KB for 180 business days (R73), by folding payments whose window has closed into daily totals per merchant.
- **Save code:** a versioned prefix, the compressed body in URL-safe base64 and a checksum, with a hard length limit.
- **Repository:**
  - new: a root package.json and lockfile, `src/`, `tests/`, `site/`, and a root .gitignore for node_modules and build caches;
  - build output goes to `docs/play/` (preview) or `docs/` (launched), and the build keeps `.nojekyll`;
  - at launch, the holding page moves to `docs/holding/`.

## Interfaces and contracts
- **URLs** (base /float/):
  - `/` is the holding page until launch, then the game;
  - `/play/` is the preview, marked noindex;
  - `/notes/` is the model notes page;
  - `/record/` is the build record;
  - `/holding/` is the holding page after launch.
- **Link-preview metadata** on the root page: title, description, a 1200 × 628 image at an absolute URL on the same site, and a large-image card. The consumer is LinkedIn's link-preview crawler, which caches.
- **The core boundary:** commands go in, each with an id, a type and a payload, along with elapsed game time. New state and domain events come out. State is plain serialisable data. The core never reads the DOM, the wall clock, storage or Math.random.
- **Params:** versioned, and read by both the core and the notes generator.
- **Save format:** v1 and every later version, with a migration from each released version to the next. The save code wraps the same body.
- **Rules:** stored as data inside the save. The builder, the core and the notes page share one list of signals, comparisons and actions per station.
- **Flags:** build-time configuration: `launch`, plus one flag per non-core system (R81).
- **Publish list:** a file naming which .bridgie files go into the record page.
- **UI test contract:** the end-to-end tests and the synthetic check drive the game through accessible roles and labels in 2D mode. Production therefore carries no test hooks (R78), and every run also checks the accessibility work.
- **Built assets** have content-hashed names, so a cached page never mixes versions.

## Failure modes
| What goes wrong | What the game does | Req |
|---|---|---|
| No WebGL2 (old phone, blocked GPU); current three.js releases need WebGL2 | starts in 2D desk mode and says why | R9 |
| iOS drops the WebGL context when the in-app browser goes to the background | rebuilds the scene from state on restore; switches to 2D mode after 3 s; game state untouched | R9 |
| Slow phone, falling frame rate | the quality governor lowers resolution and turns off shadows; game time is unaffected | R10 |
| Player double-taps Approve, or a click repeats | the second command has the same id and is ignored | R21, P8 |
| Tab killed mid-save (phones kill background tabs without an unload event) | saves on hide; each save is one write to the other slot, then the meta record points at it; a torn write leaves the previous save as the backup | R65, R68 |
| Saved data is corrupt or hand-edited | checksum and schema checks fail, the backup loads and the player is told | R67, R68 |
| Migration fails halfway | migration runs in memory; nothing is written until it succeeds; the original is kept | R69 |
| A rollback build meets a save from the newer build | the save is left untouched; a new game starts in another slot | R70 |
| Private mode, or an in-app browser with storage off or full | plays in memory, warns, and offers the save code | R71 |
| In-app browser storage is cleared later, or the player moves to desktop | the save code carries the game across | R66 |
| Same save open in two tabs | a generation counter means only the latest active tab saves | R72 |
| A crafted save code is shared in the comments | size limit, checksum, schema and refused unknown keys; text is shown only as text | R67, R77 |
| Device sleeps and the clock jumps | time stops while the page is hidden; each frame's step is capped | R16 |
| Player declines everything, or approves everything, before the first hire | no game over before the hire; a founder loan goes on the books; hiring still unlocks by day 3 | R41, R45 |
| No mistake happens to show the core idea | first-mistake guarantee within 2 business days | R52, P13 |
| A system is broken at the week-3 checkpoint or after launch | turn its flag off and redeploy; saves still load | R81 |
| A third-party request sneaks in (a web font, a CDN copy of three.js) | the end-to-end network audit fails the build; the synthetic check fails on the live site | R74, R82 |
| The GitHub Pages deploy fails, or Pages is down | the previous version keeps serving; the synthetic check fails and the owner is notified | R82 |
| LinkedIn shows the holding page's old card after launch | refresh the URL in LinkedIn's Post Inspector before posting (a launch step) | R79 |
| Unhandled exception | recovery screen, reload from the last save, copy error report | R83 |
| A payments reader finds a modelling error after launch | fix it in params or the core and redeploy; the notes page and its list of simplifications update in the same build | R59, P12 |

## Migration
- No players or data exist yet, so there is nothing to backfill.
- Saves start at format v1 with the migration chain in place from the first release. Every release keeps migrations from all earlier released versions. Migrations run in memory, forward only, and keep the original until the new save is written.
- The site moves in two reversible steps. First, the preview at `/play/` is added beside the live holding page. At launch, the holding page moves to `/holding/` and the game takes the root. Each step is a single commit, undone by a revert.
- `marketing/mock-post/` is not touched. Any mock-post DM already sent will open the game after launch, which is intended.

## Rollout and flag
- **Flags.** `launch` decides whether the root serves the holding page or the game, at build time. Each non-core system has its own flag: onboarding (off means merchants arrive pre-approved), reconciliation breaks, pre-arbitration, the office move and sound. The core path has no flag (R81).
- **Stage 1, end of week 1.** A grey-box garage and the 2D core path go up at `/play/`. The owner runs the D15 phone check: open it from a LinkedIn DM on an iPhone and on an Android phone, and check input, layout and saving.
- **Stage 2, end of week 3: the checkpoint.** The core path to the first-review report must be playable in 3D on a phone at `/play/`, and timed by bot and by hand. If it is not, the owner's answer to the checkpoint question applies. The recommendation is to switch the non-core systems off and protect the core.
- **Stage 3, week 6: the launch gate.**
  - 3–5 cold players, at least 3 of them payments people outside the owner's team, each open the link from a LinkedIn DM on a phone.
  - Record their time to the first hire against R46, where they stall, what they learned about settlement or reserves, and what they think is wrong.
  - Until the gate passes, the copy claims only that the model is simplified.
  - The load budgets (R3) and the network and cookie audit must pass on the live preview.
- **Stage 4, launch (about 2027-01-08).** Turn `launch` on, deploy, confirm the synthetic check passes, refresh the link preview, then post.
- **Rollback.**
  - Bad launch: revert the launch commit, and the holding page is back at the root once Pages redeploys, within minutes.
  - Bad build: revert to the previous build commit. Saves written by the newer build are kept untouched (R70).
  - Broken system: turn its flag off and redeploy.
  - No data repair is ever needed, because there is no server data.

## Observability
- **Proof that it works in production:** the synthetic check (R82), on every deploy and every 6 hours until 2027-01-15. It loads the live root in a phone profile and a desktop profile, renders a 3D frame, and plays the scripted path to the first hire in 2D mode. It checks for zero console errors, zero third-party requests, no cookies, and the load budgets. A failed run is a failed GitHub Actions workflow, which emails the owner.
- **Proof that the bet worked:** the outcome metric, read by hand. Before posting, pull the median impressions of the last 10 posts. At day 7, compare the launch post's impressions with that median, and count DMs and comments about Bridgie or building work that mention the game. Kill the bet if impressions are below 1x the median.
- **Quality signals:** the cold play-test notes; comments that correct the model (each one becomes a params or notes fix); and share-my-result texts posted in comments.
- **Build-time signals:** bundle size against R3, a Lighthouse mobile run on the preview, and the bot balance report on every build (days survived, losses by cause, time to the first hire). A balance change shows up there before any player sees it.
- **In the page:** nothing is sent. The crash screen's report leaves the device only if the player copies it.

## Security notes
- **Who can call it:** anyone with the URL. There is no server, API or account, so there is nothing to authorise. The page itself is the whole attack surface.
- **What crosses a trust boundary:**
  - save codes pasted by a player, possibly crafted by someone else;
  - stored saves, which the player can edit;
  - URL parameters.
  
  All are validated on the receiving side: a size limit, a checksum, the version, and a schema that rejects unknown keys and prototype keys. URL parameters are on an allowlist, and debug ones are absent in production (R78). Every piece of text from a save, such as the company name, is shown as text and never as markup (R67).
- **Secrets, tokens and PII:** there are none in the page. Deploys use the repository's own GitHub credentials, and the synthetic-check workflow uses the default token with read-only permissions. The game collects no personal data (R75). The company name stays on the device and leaves only in a share the player starts.
- **Risk paths:**
  - Payments are simulated only. There is no real card data, card numbers are masked to four digits, and every company, bank and network has a fictional name (R76).
  - There is no identity path.
  - Infra: the GitHub Pages source setting stays unchanged.
  - Governance does not require a human ack before build, and the bet's risk is ux.
- **Supply chain:** few dependencies (three.js, the build tool and the test tools), pinned in a lockfile. All assets are self-hosted, so no CDN runs code in the page, and the CSP limits everything to the site's own origin (R77).
- **Worst case with this deployed:** a crafted save code that tries script injection or tries to hang the game. Validation, the length limit, text-only rendering and the CSP block it. A copy of the game hosted elsewhere is outside our control and out of scope.

## Consumer trace
Every consumer of a changed shared contract, with the command that produced the list.

- **The root URL and the docs/ site.** Command: `rg -n -F -e github.io/float -e garage.jpg -e og.jpg --glob '!.bridgie/runs/**'`, run on 2026-11-27 through the Grep tool with the same patterns. It found:
  - `docs/index.html:11`: the og:image at the absolute site URL. It must keep working until launch and move with the holding page.
  - `docs/index.html:64`: garage.jpg. It must not be deleted while the holding page uses it.
  - `marketing/mock-post/founder-mock-post.md:20`: the post link to the root. It stays unchanged and opens the game after launch.
- **`ls docs/`** lists index.html, garage.jpg, og.jpg and .nojekyll. The build keeps .nojekyll and never cleans the whole folder.
- **External consumers that no command can list:**
  - LinkedIn's cached link preview for the root URL;
  - mock-post DMs already sent to E-panel interviewees;
  - the GitHub Pages source setting (docs/ on the default branch), which stays as it is.
- **The three.js import.** Command: `rg -n -F node_modules/three marketing` finds `marketing/mock-post/scene.html:47`, an import map into its own folder. A root package.json does not change that path, and the mock stays frozen.
- **New contracts** (core boundary, params, save format, rules, flags, publish list, UI test contract) have only internal consumers, listed under Interfaces and contracts.
- **Living spec:** none yet, so there are no Changes lines and no Removed section.
