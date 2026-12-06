Uncovered requirements (plan new tasks for these only): R84, R85, R86, R87, R88, P16

The plan so far. Keep it as it is: do not repeat, renumber or change these tasks. New tasks take ids after the highest one here and may depend on any of them.

```json
[
  {
    "id": "T01",
    "title": "Project scaffold: Vite + TypeScript build to docs/play/ (noindex) with launch flag switching root and holding page, CSP on every built page, flag file for launch and every non-core system",
    "requirements": [
      "R77",
      "R80"
    ],
    "depends_on": [],
    "status": "passed"
  },
  {
    "id": "T02",
    "title": "Simulation kernel (seeded rng, business-day clock, integer-pence ledger with half-up rounding, command envelope with id dedupe, versioned params) plus fixed-step loop and minimal 2D desk HUD showing day/time, cutoff and ledger-derived cash",
    "requirements": [
      "R13",
      "R18",
      "R19",
      "R20",
      "R21",
      "P1",
      "P8"
    ],
    "depends_on": [
      "T01"
    ],
    "status": "passed"
  },
  {
    "id": "T03",
    "title": "Title screen (one-line pitch, simplified label, personal-project credit, optional company name, start/continue), pause menu, settings record (2D mode, reduced motion, FOV, quality), modal pause rules, dev-only debug hooks stripped from production",
    "requirements": [
      "R2",
      "R16",
      "R78"
    ],
    "depends_on": [
      "T02"
    ],
    "status": "passed"
  },
  {
    "id": "T04",
    "title": "Model notes page generator (tables from params plus prose) at /notes/, linked from title and pause menu, and one-time time-compression notice the first time a cutoff, window or deadline is shown",
    "requirements": [
      "R15"
    ],
    "depends_on": [
      "T03"
    ],
    "status": "passed"
  },
  {
    "id": "T05",
    "title": "Payments: merchant hidden profiles, payment generation with imperfect signals, authorisation queue panel (approve/decline/hold with earn/cost, A/D shortcuts), capture posting, false-decline satisfaction, held-payment abandonment",
    "requirements": [
      "R22",
      "R23",
      "R24"
    ],
    "depends_on": [
      "T03"
    ],
    "status": "passed"
  },
  {
    "id": "T06",
    "title": "Settlement and reserves: daily batch before cutoff, net payouts next business day, processor margin, missed-cutoff payout delay, rolling/fixed reserves with visible holds and releases, reserve change from merchant panel",
    "requirements": [
      "R33",
      "R35",
      "R36",
      "P5"
    ],
    "depends_on": [
      "T05"
    ],
    "status": "passed"
  },
  {
    "id": "T07",
    "title": "Chargebacks: fraud and non-fraud arrival within window, immediate debit of amount and fee, disputes panel with reason/original/approver/deadline, accept or fight with evidence, win chance, lost by default on missed deadline",
    "requirements": [
      "R25",
      "R27",
      "R28",
      "R30",
      "P3"
    ],
    "depends_on": [
      "T06",
      "T04"
    ],
    "status": "passed"
  },
  {
    "id": "T08",
    "title": "Recovery waterfall (unsettled funds, then reserve, then cash, split shown) and merchant refunds through settlement with no fee and refund-vs-chargeback explanation",
    "requirements": [
      "R26",
      "R31",
      "P2"
    ],
    "depends_on": [
      "T07"
    ],
    "status": "passed"
  },
  {
    "id": "T09",
    "title": "Merchant failure and churn: failed merchant stops payments/payouts and keeps drawing chargebacks against reserve then cash; low-satisfaction merchant leaves with reserve released after hold",
    "requirements": [
      "R32",
      "R43",
      "P4"
    ],
    "depends_on": [
      "T08"
    ],
    "status": "passed"
  },
  {
    "id": "T10",
    "title": "Sponsor bank: collateral sizing and top-up from cash, chargeback ratio per monitoring period with thresholds, period review outcomes with figures, full HUD (reserve, collateral, ratio), run end with event chain and rewind to previous day start",
    "requirements": [
      "R17",
      "R37",
      "R38",
      "R39",
      "R40",
      "P11"
    ],
    "depends_on": [
      "T09"
    ],
    "status": "passed"
  },
  {
    "id": "T11",
    "title": "3D garage (procedural geometry, first-person camera), desktop controls (WASD/arrows, pointer lock, E/click interact, Esc pause), tap/click/list/number-key travel to stations, 2D panels over 3D with panel key routing",
    "requirements": [
      "R4",
      "R5",
      "R7",
      "R8"
    ],
    "depends_on": [
      "T05"
    ],
    "status": "passed"
  },
  {
    "id": "T12",
    "title": "Touch controls: on-screen stick, drag-to-look, tap-to-open, 44px touch targets in portrait and landscape with no rotate prompt",
    "requirements": [
      "R6"
    ],
    "depends_on": [
      "T11"
    ],
    "status": "passed"
  },
  {
    "id": "T13",
    "title": "WebGL2 detection, context-loss handling (rebuild on restore, 2D after 3 s), player-chosen 2D desk mode, same game and save, switch reason shown",
    "requirements": [
      "R9"
    ],
    "depends_on": [
      "T11"
    ],
    "status": "passed"
  },
  {
    "id": "T14",
    "title": "Quality governor holding median 30 fps (resolution, shadows, effects) with frame-rate-independent game time; reduced motion (cuts, no bob/shake) and adjustable FOV",
    "requirements": [
      "R10",
      "R11"
    ],
    "depends_on": [
      "T13"
    ],
    "status": "in_progress"
  },
  {
    "id": "T15",
    "title": "Ledger view at a station and in 2D desk mode (postings by account and by payment) and explain module with event feed for money events",
    "requirements": [
      "R58"
    ],
    "depends_on": [
      "T10"
    ],
    "status": "todo"
  },
  {
    "id": "T16",
    "title": "Tutorial: short skippable prompts for review a payment, a chargeback arriving by day 2, and running settlement, with clock paused during prompts",
    "requirements": [
      "R61"
    ],
    "depends_on": [
      "T15"
    ],
    "status": "todo"
  },
  {
    "id": "T17",
    "title": "Hiring: unlock after each core job or end of day 3, hiring screen with roles and 2-3 fictional candidates (skill, salary), capacity, payday salaries from cash, staff desk in 3D, founder loan and termination deferral before first hire",
    "requirements": [
      "R41",
      "R45",
      "P14"
    ],
    "depends_on": [
      "T16",
      "T11"
    ],
    "status": "todo"
  },
  {
    "id": "T18",
    "title": "Rules engine and staff work: structured phone-friendly rules builder (up to 8 ordered rules plus fallback, shown as sentences), first-match evaluation recording rule per decision, your-rule/slip/judgement mistakes, overload slips and missed deadlines, escalations into player queue",
    "requirements": [
      "R48",
      "R49",
      "R50",
      "R51",
      "R54",
      "P6"
    ],
    "depends_on": [
      "T17"
    ],
    "status": "todo"
  },
  {
    "id": "T19",
    "title": "Incidents and first-mistake guarantee: trace cost to decision, staff, rule or slip and postings; responses (edit rule, coach, move, take back, hire, let go); guaranteed costly mistake within 2 days of first hire; feed entries for every non-player money movement",
    "requirements": [
      "R52",
      "R53",
      "R57"
    ],
    "depends_on": [
      "T18",
      "T15"
    ],
    "status": "todo"
  },
  {
    "id": "T20",
    "title": "Staff board on the garage wall in 3D and as a 2D panel: backlog, items worked, decisions by rule, money lost by mistake kind, open incidents",
    "requirements": [
      "R55"
    ],
    "depends_on": [
      "T19"
    ],
    "status": "todo"
  },
  {
    "id": "T21",
    "title": "First-review report after the first review following the first staff mistake (volume, margin, losses by cause, ratio, reserves, collateral, costliest mistake and rule), keep playing, notes link from report; parameter tuning and bot playthroughs for time-to-first-hire",
    "requirements": [
      "R46",
      "R59",
      "R62",
      "P12",
      "P13"
    ],
    "depends_on": [
      "T19",
      "T04"
    ],
    "status": "todo"
  },
  {
    "id": "T22",
    "title": "Build record page generated from the owner-controlled publish list, plus links (notes, record, LinkedIn) and share-my-result on report and pause menu",
    "requirements": [
      "R63",
      "R64"
    ],
    "depends_on": [
      "T21"
    ],
    "status": "todo"
  },
  {
    "id": "T23",
    "title": "Save core: versioned snapshot with checksum, current/backup slots and meta record, autosave on day end, hide and every 60 s, continue offer, backup fallback with notice and unreadable-data save code",
    "requirements": [
      "R65",
      "R68",
      "P7"
    ],
    "depends_on": [
      "T19"
    ],
    "status": "todo"
  },
  {
    "id": "T24",
    "title": "Save code export/import and validation (format, version, checksum, size limit, schema rejecting unknown and prototype keys), text-only rendering of save content",
    "requirements": [
      "R66",
      "R67",
      "P10"
    ],
    "depends_on": [
      "T23"
    ],
    "status": "todo"
  },
  {
    "id": "T25",
    "title": "Save versioning: in-memory forward migrations keeping the original until the new save is written; newer-version saves left untouched with new game in a separate slot",
    "requirements": [
      "R69",
      "R70",
      "P9"
    ],
    "depends_on": [
      "T24"
    ],
    "status": "todo"
  },
  {
    "id": "T26",
    "title": "Storage unavailable or full (in-memory play, warning, save code) and two-tab coordination via generation counter",
    "requirements": [
      "R71",
      "R72"
    ],
    "depends_on": [
      "T25"
    ],
    "status": "todo"
  },
  {
    "id": "T27",
    "title": "Save compaction: fold payments past their chargeback window into daily per-merchant totals with unchanged balances; 180-day save under 512 KB",
    "requirements": [
      "R73",
      "P15"
    ],
    "depends_on": [
      "T25"
    ],
    "status": "todo"
  },
  {
    "id": "T28",
    "title": "Crash recovery screen: reload from last save and copy-only error report (error, build id, browser, seed)",
    "requirements": [
      "R83"
    ],
    "depends_on": [
      "T23"
    ],
    "status": "todo"
  },
  {
    "id": "T29",
    "title": "Merchant onboarding (non-core flag): applications with risk signals, approve with reserve setting or decline, next-day start, pre-approved arrivals when off; work volume growing with merchants and backlog per station; underwriter role and its rule signals",
    "requirements": [
      "R42",
      "R44",
      "R47"
    ],
    "depends_on": [
      "T18",
      "T24"
    ],
    "status": "todo"
  },
  {
    "id": "T30",
    "title": "Reconciliation breaks (non-core flag): network report vs ledger, duplicate/missing/mismatch breaks, payout hold until resolved, reconciliation analyst slip on unresolved break",
    "requirements": [
      "R34"
    ],
    "depends_on": [
      "T29"
    ],
    "status": "todo"
  },
  {
    "id": "T31",
    "title": "Pre-arbitration (non-core flag): issuer contest after a won fight, own deadline and larger fee, final accept or fight by player or staff",
    "requirements": [
      "R29"
    ],
    "depends_on": [
      "T30"
    ],
    "status": "todo"
  },
  {
    "id": "T32",
    "title": "Office move (non-core flag) at the growth milestone: second 3D space with a desk per staff member showing queue, rules and recent decisions on approach",
    "requirements": [
      "R56"
    ],
    "depends_on": [
      "T31",
      "T20"
    ],
    "status": "todo"
  },
  {
    "id": "T33",
    "title": "Sound (non-core flag): muted at start, one-tap unmute control, choice remembered per device, self-hosted audio",
    "requirements": [
      "R14"
    ],
    "depends_on": [
      "T10"
    ],
    "status": "todo"
  },
  {
    "id": "T34",
    "title": "Flag matrix: bot playthrough end to end with each non-core flag off and all off, older saves loading under each, core path not switchable",
    "requirements": [
      "R81"
    ],
    "depends_on": [
      "T32",
      "T33",
      "T25"
    ],
    "status": "todo"
  },
  {
    "id": "T35",
    "title": "Glossary: one-line definitions on tap or hover for payments terms in any panel, without interrupting play",
    "requirements": [
      "R60"
    ],
    "depends_on": [
      "T31",
      "T19"
    ],
    "status": "todo"
  },
  {
    "id": "T36",
    "title": "Accessibility pass: keyboard-only play on desktop, outcomes never colour-only, WCAG 2.2 AA panel contrast, axe checks in e2e",
    "requirements": [
      "R12"
    ],
    "depends_on": [
      "T35",
      "T22",
      "T32",
      "T28"
    ],
    "status": "todo"
  },
  {
    "id": "T37",
    "title": "Privacy and content audit: no cookies, analytics or third-party requests on any page; no personal data beyond optional company name; fictional names only and last-four card display",
    "requirements": [
      "R74",
      "R75",
      "R76"
    ],
    "depends_on": [
      "T22",
      "T29",
      "T33"
    ],
    "status": "todo"
  },
  {
    "id": "T38",
    "title": "Load budgets: title in 3 s, playable garage in 8 s, at most 1 MB compressed to playable on Lighthouse mobile throttling; code splitting as needed",
    "requirements": [
      "R3"
    ],
    "depends_on": [
      "T14",
      "T27",
      "T36"
    ],
    "status": "todo"
  },
  {
    "id": "T39",
    "title": "Launch and operations: deploy workflow, root link-preview metadata with 1200x628 image, synthetic check every 6 h to 2027-01-15 in phone and desktop profiles playing to first hire, failing on console errors, third-party requests, missing assets or budgets",
    "requirements": [
      "R1",
      "R79",
      "R82"
    ],
    "depends_on": [
      "T38",
      "T37",
      "T34"
    ],
    "status": "todo"
  }
]
```
