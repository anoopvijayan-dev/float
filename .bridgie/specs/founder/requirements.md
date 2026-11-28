# Requirements — Fintech founder: first-person payments tycoon

The living spec is empty, so every requirement here is new: no Changes lines and no Removed section. No real money moves anywhere. Every amount is simulated, so ledger correctness is tagged data, not money. Values called defaults live in the game's parameter file and are shown on the model notes page (R59); tests read them from there.

Groups: R1–R14 delivery, 3D and controls · R15–R21 clock and money model · R22–R43 the payments systems · R44–R56 hiring, rules and staff mistakes · R57–R64 teaching and the reader's next step · R65–R73 saving · R74–R78 privacy and security · R79–R83 hosting, flags and operations · R84–R88 the phone layout · P1–P16 properties.

## R1 · ubiquitous · risk: ux
THE SYSTEM SHALL be a free browser game served as static files from the project's GitHub Pages site, playable with no sign-up, no install, no payment and nothing to buy.

## R2 · event · risk: ux
WHEN a player opens the game's URL on a phone (including LinkedIn's in-app browser on iOS and Android) or in a desktop browser
THE SYSTEM SHALL show a title screen that says in one line what the game is, carries the label “Simplified: not any real processor's, card network's or bank's rules”, credits the game as a personal project by its maker with no employer or vendor behind it, and starts or continues play with one tap or click.

## R3 · ubiquitous · risk: ux
THE SYSTEM SHALL show the title screen within 3 s and the playable garage within 8 s of opening the link on the reference phone profile (Lighthouse mobile throttling: simulated slow 4G and 4x CPU slowdown), and the compressed transfer needed to reach the playable garage SHALL be at most 1 MB.

## R4 · state · risk: ux
WHILE the browser supports WebGL2 and 2D desk mode is off
THE SYSTEM SHALL render the garage, and later the office, as a 3D space seen in first person, which the player walks and looks around in.

## R5 · state · risk: ux
WHILE the device has a keyboard and mouse
THE SYSTEM SHALL walk with WASD or the arrow keys, look with the mouse once a click has captured the pointer, interact with E or a click on the station in view, and release the pointer and pause with Esc.

## R6 · state · risk: ux
WHILE the device is a touch device
THE SYSTEM SHALL walk with an on-screen stick, look by dragging anywhere else, and open a station by tapping it. Every touch target SHALL be at least 44 × 44 CSS px, in portrait and landscape, with no prompt to rotate the device.

## R7 · event · risk: ux
WHEN the player picks a station (by tapping or clicking it, from the station list, or with number keys on desktop)
THE SYSTEM SHALL move the player to that station and open its work panel, so that no job needs free walking.

## R8 · state · risk: ux
WHILE a station's work panel is open
THE SYSTEM SHALL show the work as a 2D panel over the 3D view, with body text at least 16 CSS px on a phone, and keys SHALL act as that panel's shortcuts (for example A approve, D decline) instead of moving the player.

## R9 · conditional · risk: ux
IF WebGL2 is unavailable, the WebGL context is lost and not restored within 3 s, or the player turns on 2D desk mode in settings
THEN THE SYSTEM SHALL continue the same game, with the same save, in a 2D desk mode that reaches every station's panel, and SHALL say why it switched when the switch was not the player's choice.

## R10 · state · risk: ux
WHILE rendering in 3D
THE SYSTEM SHALL keep the median frame rate at or above 30 fps on the reference phone by lowering render quality (resolution scale, shadows, effects) before it drops lower, and game time SHALL advance at the same rate whatever the frame rate.

## R11 · state · risk: ux
WHILE the device reports a reduced-motion preference or the player turns reduced motion on
THE SYSTEM SHALL replace camera glides with cuts and turn off head bob and camera shake. The field of view SHALL be adjustable in settings.

## R12 · ubiquitous · risk: ux
THE SYSTEM SHALL be fully playable by keyboard alone on desktop, SHALL never use colour as the only signal of an outcome, and SHALL give panel text at least WCAG 2.2 AA contrast.

## R13 · ubiquitous · risk: ux
THE SYSTEM SHALL use UK English, show money as pounds sterling with pence (for example £1,240.00), and show game time as day and 24-hour clock (for example Day 6 · 16:52).

## R14 · event · risk: ux
WHEN the game starts
THE SYSTEM SHALL start with sound muted, unmute it with one tap or click on a sound control, and remember the choice on that device.

## R15 · ubiquitous · risk: ux
THE SYSTEM SHALL run a clock of business days from 09:00 to a 17:00 settlement cutoff, by default at 2 real minutes per business day. It SHALL compress chargeback windows, evidence deadlines, reserve hold periods and the monitoring period by one stated factor (default: one game day stands for 10 real days), and say so on the model notes page and the first time a window or deadline is shown.

## R16 · state · risk: data
WHILE the game is paused, its page is hidden, or a menu, a tutorial prompt, the hiring screen or the rules builder is open
THE SYSTEM SHALL stop game time, and no game time SHALL pass while the game is closed.

## R17 · ubiquitous · risk: ux
THE SYSTEM SHALL show during play, at most one tap or click away, the day and time, the next cutoff or deadline, cash, total reserve held, collateral required against collateral held, and this period's chargeback ratio against the sponsor bank's thresholds. In the full layout all of them SHALL show at once. In the compact layout (R84), the slim status bar SHALL always show the day and time, cash and the settlement cutoff, and the rest SHALL show when the player expands it.

## R18 · ubiquitous · risk: data
THE SYSTEM SHALL hold every amount as a whole number of pence with currency GBP, express rates in basis points, round each computed fee or percentage half-up to the penny once per posting, and never use floating-point numbers for amounts.

## R19 · ubiquitous · risk: data
THE SYSTEM SHALL record every movement of money as a balanced double-entry posting in one ledger. Every balance the game shows (cash, merchant funds, reserves, collateral, margin, losses) SHALL be derived from that ledger.

## R20 · ubiquitous · risk: data
THE SYSTEM SHALL draw all randomness from a seeded generator held in the game state, so that the same seed and the same sequence of player commands always produce the same game.

## R21 · event · risk: data
WHEN a player command (approve, decline, fight, run settlement, hire or any other) arrives with an id that has already been applied
THE SYSTEM SHALL ignore it, so a double tap or a repeated click changes the game only once.

## R22 · event · risk: ux
WHEN a payment enters the authorisation queue and no staff member handles it
THE SYSTEM SHALL show it to the player with the amount, the merchant and the merchant's age, the card's age, card country against IP country, the 3-D Secure result, recent card velocity and a risk score, together with what approving and declining stand to earn or cost. It SHALL offer approve, decline or hold for review.

## R23 · event · risk: data
WHEN a payment is decided
THE SYSTEM SHALL do the following. An approved payment is captured into the next settlement batch. A declined payment earns nothing and, if it was genuine, lowers that merchant's satisfaction as a false decline. A held payment stays in the queue until the end of the business day and is then declined as abandoned.

## R24 · ubiquitous · risk: ux
THE SYSTEM SHALL decide each payment's hidden truth (genuine or fraudulent, and whether a genuine one will be disputed) from its merchant's hidden profile, and SHALL generate the visible signals so that they point to the truth imperfectly and no single signal is always right.

## R25 · conditional · risk: data
IF an approved payment was fraudulent
THEN THE SYSTEM SHALL raise a fraud chargeback on it after a delay drawn from the parameters, never on the day of approval and never after the chargeback window closes. Genuine payments SHALL draw non-fraud chargebacks (goods not received, not as described, duplicate processing, credit not processed) at their merchant's rates.

## R26 · event · risk: data
WHEN a merchant refunds a payment
THE SYSTEM SHALL return the amount to the cardholder through the next settlement, with no chargeback fee and no effect on the chargeback ratio, and its explanation SHALL say how a refund differs from a chargeback.

## R27 · event · risk: data
WHEN a chargeback arrives
THE SYSTEM SHALL debit the disputed amount and the chargeback fee at once and add the chargeback to the disputes queue. It SHALL show the reason category, the original payment, who approved it (the player, or which staff member under which rule) and the evidence deadline.

## R28 · event · risk: data
WHEN the player or a staff member responds to a chargeback before its deadline
THE SYSTEM SHALL let them accept it, or fight it with evidence chosen from what the merchant can supply. A fight resolves after a delay, with a win chance set by how well the evidence answers the reason (a fraud chargeback on a payment authenticated with 3-D Secure is won with that result). A win returns the amount but not the fee, and the outcome is recorded.

## R29 · event · risk: data
WHEN a fought chargeback is won and the issuer contests it again (at the parameter rate)
THE SYSTEM SHALL open a pre-arbitration case with its own deadline and a larger fee at stake. The player or staff can accept it or fight it once more, and that outcome SHALL be final.

## R30 · conditional · risk: data
IF a chargeback or pre-arbitration case reaches its deadline with no response
THEN THE SYSTEM SHALL resolve it as lost, record it as “lost by default: deadline missed”, and name who held it.

## R31 · event · risk: data
WHEN a lost chargeback's amount and fee must be recovered
THE SYSTEM SHALL take them from the merchant's unsettled funds first, then from that merchant's reserve, and only the rest from the player's cash, and SHALL show the split.

## R32 · event · risk: data
WHEN a merchant fails (at its profile's failure rate)
THE SYSTEM SHALL stop its payments and payouts, keep its reserve, and keep raising chargebacks on its past payments, recovering them from its reserve and then from the player's cash.

## R33 · event · risk: data
WHEN the player or a staff member runs settlement for the day before the cutoff
THE SYSTEM SHALL batch that day's captures, refunds and recovered chargebacks and compute each merchant's net payout (captures minus refunds, recoveries, fees and reserve holdback). It SHALL credit the processor's margin (merchant service charge minus interchange and scheme fees) and pay merchants out on the next business day.

## R34 · event · risk: data
WHEN settlement runs
THE SYSTEM SHALL compare the card network's settlement report with the ledger, show any breaks (duplicate capture, missing capture, amount mismatch) at the parameter rates, and hold each affected merchant's payout until its break is resolved.

## R35 · conditional · risk: data
IF settlement has not run by the cutoff
THEN THE SYSTEM SHALL move that day's payouts one business day later, lower the affected merchants' satisfaction, and tell the player which merchants were delayed and by how much money.

## R36 · ubiquitous · risk: data
THE SYSTEM SHALL hold a reserve for each merchant, either rolling or fixed. A rolling reserve holds a percentage of each payout for a hold period and then releases it. A fixed reserve holds money until it reaches a set amount and releases it after the merchant leaves and its window has closed. The reserve is set at onboarding and can be changed later, and the game SHALL show each hold and release when it happens.

## R37 · event · risk: data
WHEN the collateral the fictional sponsor bank requires (sized by recent volume and the chargeback ratio band) exceeds the collateral the player holds
THE SYSTEM SHALL take the difference from cash at the next settlement and explain why the requirement rose.

## R38 · ubiquitous · risk: data
THE SYSTEM SHALL compute the chargeback ratio for each monitoring period as the number of chargebacks received in the period divided by the number of payments settled in the period. It SHALL compare the ratio with the sponsor bank's early-warning and excessive thresholds (defaults 0.65% and 0.9%, applied once at least 5 chargebacks arrive in the period).

## R39 · event · risk: data
WHEN a monitoring period ends
THE SYSTEM SHALL hold a sponsor bank review that gives one outcome — pass, warning with higher collateral, fine, or termination after consecutive excessive periods (default 2) — and explain it with the figures that produced it.

## R40 · conditional · risk: ux
IF cash cannot cover a required debit (a loss, a collateral top-up, a fine or payroll) or the sponsor bank terminates
THEN THE SYSTEM SHALL end the run, show the chain of events that led there, and offer a new game or a rewind to the start of the previous business day.

## R41 · unwanted · risk: ux
IF the player has not yet made their first hire
THEN THE SYSTEM SHALL NOT end the run. It SHALL cover any cash shortfall with a founder loan shown on the books, and defer any termination to the first review after the hire.

## R42 · event · risk: ux
WHEN a merchant applies to take payments
THE SYSTEM SHALL show the application: business type and its risk category, months trading, website and stock check, director check, expected monthly volume and average ticket. It SHALL let the player approve the merchant with a reserve setting or decline it. An approved merchant starts sending payments the next business day.

## R43 · conditional · risk: ux
IF a merchant's satisfaction falls below the parameter threshold (through false declines, late payouts or held payouts)
THEN THE SYSTEM SHALL have the merchant leave, release its reserve after the hold period, and keep raising chargebacks on its past payments while their windows are open.

## R44 · state · risk: ux
WHILE playing
THE SYSTEM SHALL show the backlog at each station. The volume of work SHALL grow with the merchants taken on, until one person cannot clear every queue in a business day.

## R45 · event · risk: ux
WHEN the player has reviewed a payment, responded to a chargeback and run a settlement, or at the end of business day 3 at the latest
THE SYSTEM SHALL unlock hiring and prompt the first hire.

## R46 · ubiquitous · risk: ux
THE SYSTEM SHALL let a cold player who follows the on-screen prompts make their first hire within 8 minutes of opening the link (median across the cold play test, no player over 12), and reach the first-review report within 25 minutes. The owner confirmed these targets on 2026-11-28 (D26).

## R47 · event · risk: ux
WHEN the player hires
THE SYSTEM SHALL let them pick a role (payments analyst for the authorisation queue, disputes analyst, settlement and reconciliation analyst, underwriter for applications) and one of 2–3 fictional candidates, each with a visible skill level and salary. The hire SHALL sit at a desk in the 3D world and work that station's queue at a daily capacity, and salaries SHALL be paid from cash on each payday.

## R48 · event · risk: ux
WHEN the player sets a staff member's rules
THE SYSTEM SHALL let them build, with a structured picker usable on a phone, an ordered list of up to 8 rules of the form IF [signal] [comparison] [value] (AND more conditions) THEN [action]. It SHALL add a fallback for items no rule matches (an action, “use your judgement” or “escalate to me”), and SHALL show the rules as plain sentences.

## R49 · state · risk: data
WHILE a staff member works a queue
THE SYSTEM SHALL decide each item by the first rule that matches, or by the fallback, subject to the mistakes in R50. It SHALL record against every decision which rule or fallback produced it and whether it was a mistake.

## R50 · ubiquitous · risk: ux
THE SYSTEM SHALL produce staff mistakes of three named kinds:
- **your rule:** the rule did what it said and that cost money, such as declining every cross-border card;
- **slip:** the staff member misapplied a rule, at a rate set by skill and workload, such as approving what the rule declines, missing an evidence deadline, refunding a payment already charged back, or running settlement over an unresolved break;
- **judgement:** a wrong call on a “use your judgement” item, at a rate set by skill.

## R51 · state · risk: ux
WHILE a staff member's queue is larger than their daily capacity
THE SYSTEM SHALL raise their slip rate with the overload and let items pass their deadlines unworked, so chargebacks can be lost by default.

## R52 · event · risk: ux
WHEN the first hire starts work
THE SYSTEM SHALL make sure their first costly mistake happens within 2 business days, choosing a kind the player's own setup makes possible: a “your rule” mistake when a rule is broad enough to cost money, otherwise a slip.

## R53 · event · risk: ux
WHEN a staff decision later costs money
THE SYSTEM SHALL raise an incident that traces the cost to the decision, the staff member, the rule or slip behind it, and the ledger postings. It SHALL offer responses: edit the rule, coach them (skill rises over days at a cost), move them to another station, take the queue back, hire more help, or let them go.

## R54 · event · risk: ux
WHEN a staff member escalates an item, through an “escalate to me” rule or fallback
THE SYSTEM SHALL put it in the player's own queue with its deadline, so delegating less means more work for the player.

## R55 · state · risk: ux
WHILE at least one station is staffed
THE SYSTEM SHALL offer a board (on the wall in 3D, and as a panel in 2D desk mode) showing, for each staffed station, its backlog, items worked today, decisions by rule, money lost by mistake kind, and open incidents.

## R56 · event · risk: ux
WHEN the company reaches the growth milestone (default: the third hire)
THE SYSTEM SHALL offer a move from the garage to an office: a second 3D space with a desk for each staff member, where walking up to a staff member shows their queue, rules and recent decisions.

## R57 · event · risk: ux
WHEN money moves for a reason the player did not just choose (a chargeback, recovery, reserve hold or release, collateral change, fee, fine, payout delay or staff mistake)
THE SYSTEM SHALL add an entry to an event feed with a short explanation that names the cause, the original decision and who made it, the amounts, and the accounts affected.

## R58 · ubiquitous · risk: ux
THE SYSTEM SHALL offer a ledger view, at a station and in 2D desk mode, that lists postings by account and by payment, so a player can follow any payment from authorisation through settlement and payout to any chargeback and recovery.

## R59 · ubiquitous · risk: ux
THE SYSTEM SHALL publish a model notes page, readable in about 10 minutes, that lists every modelled concept with the value the game uses, the real-world practice it stands for, and what is simplified or left out. The page SHALL be reachable from the title screen, the pause menu and the first-review report without losing progress.

## R60 · event · risk: ux
WHEN a payments term appears in a panel
THE SYSTEM SHALL offer a one-line definition on tap or hover without leaving the panel, and SHALL NOT interrupt play to explain terms the player did not ask about.

## R61 · event · risk: ux
WHEN a new game starts
THE SYSTEM SHALL guide the player through each core job once with short, skippable prompts: review a payment, respond to a chargeback that arrives by day 2, and run a settlement.

## R62 · event · risk: ux
WHEN the first sponsor bank review after the first staff mistake ends
THE SYSTEM SHALL show the first-review report and offer to keep playing in the same run. The report covers volume, margin, losses by cause, the chargeback ratio, reserves and collateral held, and the costliest staff mistake with the rule behind it.

## R63 · ubiquitous · risk: ux
THE SYSTEM SHALL put on the first-review report and the pause menu:
- links to the model notes, the build record and the maker's LinkedIn profile;
- a “share my result” action that copies a short text result with the game's link, or opens the device's share sheet. The text SHALL contain nothing personal beyond the company name the player typed.

## R64 · ubiquitous · risk: security
THE SYSTEM SHALL publish a readable build record on the same site. The record is generated at build time from the Bridgie files on a publish list the owner controls (by default the bet, decision log, requirements, design, test results and acceptance), and leaves out anything not on the list. Within the files it publishes, it SHALL leave out the questions about and answers to the owner's employer policy (D14, D21) and any LinkedIn analytics figures (D29), and the build SHALL fail rather than publish a record that still contains one of them.

## R65 · event · risk: data
WHEN a business day ends, the page becomes hidden, or 60 s of play have passed since the last save
THE SYSTEM SHALL save the game in this browser's storage. WHEN the player returns in the same browser, it SHALL offer to continue where they left off.

## R66 · event · risk: data
WHEN the player asks to export or import their game
THE SYSTEM SHALL give them a text save code they can copy, and SHALL accept a pasted code in another browser or on another device to continue the same game, for example moving from LinkedIn's in-app browser to a desktop.

## R67 · conditional · risk: security
IF a save code or a stored save fails validation (format, version, checksum, size limit or schema)
THEN THE SYSTEM SHALL reject it with a plain message and leave the current game untouched. No content of any save SHALL ever be run as code or inserted as markup.

## R68 · conditional · risk: data
IF the current save cannot be read
THEN THE SYSTEM SHALL load the backup made at the previous successful save and say so. If that also fails, it SHALL offer a new game and a copy of the unreadable data as a save code.

## R69 · event · risk: data
WHEN a newer version of the game loads a save written by an older one
THE SYSTEM SHALL migrate it in memory and keep the original until the migrated save has been written successfully.

## R70 · conditional · risk: data
IF the running version finds a save written by a newer version (after a rollback)
THEN THE SYSTEM SHALL leave that save untouched, say that it comes from a newer version, and offer a new game in a separate slot without overwriting it.

## R71 · conditional · risk: data
IF browser storage is unavailable or full
THEN THE SYSTEM SHALL keep the game playable in memory, say that progress will not survive closing the page, and offer the save code.

## R72 · conditional · risk: data
IF the same save is open in two tabs
THEN THE SYSTEM SHALL let only the most recently active tab save. The other tab SHALL say so and stop saving.

## R73 · ubiquitous · risk: data
THE SYSTEM SHALL keep a save under 512 KB for at least 180 business days of play, by folding payments whose chargeback window has closed into daily totals while keeping every ledger balance unchanged.

## R74 · unwanted · risk: security
IF any page of the site loads
THEN THE SYSTEM SHALL NOT set cookies, run analytics or tracking, or itself request any resource from an origin other than the site's own. Links the player chooses to open are not requests the game makes.

## R75 · unwanted · risk: security
IF the player plays
THEN THE SYSTEM SHALL NOT ask for or collect personal data. The only text a player types is an optional company name, kept on their device.

## R76 · unwanted · risk: ux
IF the game shows a merchant, cardholder, staff member, bank, card network or processor
THEN THE SYSTEM SHALL NOT use a real one's name or branding, and SHALL NOT show a full card number (last four digits only).

## R77 · ubiquitous · risk: security
THE SYSTEM SHALL declare a content security policy on every page that allows scripts, styles, images, fonts and connections from the site's own origin only, with no inline scripts and no eval.

## R78 · unwanted · risk: security
IF the build is a production build
THEN THE SYSTEM SHALL NOT include debug or cheat features (seed override, time skip, state editing, test hooks).

## R79 · ubiquitous · risk: infra
THE SYSTEM SHALL serve the launched game at the site root URL that the mock post and holding page already use, with link-preview metadata (title, description, and a 1200 × 628 image) so that a LinkedIn post shows a card.

## R80 · state · risk: infra
WHILE the launch flag is off
THE SYSTEM SHALL keep serving the holding page at the site root and serve the game at an unlisted preview path marked noindex. WHEN the flag is turned on, the root SHALL serve the game and the holding page SHALL stay available at a fixed path for rollback.

## R81 · ubiquitous · risk: infra
THE SYSTEM SHALL let each non-core system (merchant onboarding, reconciliation breaks, pre-arbitration, the office move, sound) be switched off by build configuration, keeping the game playable end to end and older saves loadable. The core path (payment review, chargebacks, reserves, settlement, hiring with rules, staff mistakes, sponsor bank review) SHALL NOT be switchable off.

## R82 · event · risk: infra
WHEN the site is deployed, and every 6 hours from launch day to the read date (2027-01-15)
THE SYSTEM SHALL run an automated check against the live URL in a phone and a desktop browser profile. The check loads the game and plays the scripted path to the first hire. It fails, and notifies the owner, on any console error, third-party request, missing asset or missed load budget, and, in the phone profile, when anything but the crosshair is drawn over the clear area of the 3D view (R85).

## R83 · conditional · risk: ux
IF an unhandled error stops the game
THEN THE SYSTEM SHALL show a recovery screen that reloads from the last save and offers a “copy error report” button. The report holds only the error, build id, browser name and version, and seed, and nothing is sent anywhere.

## R84 · state · risk: ux
WHILE the viewport is less than 800 CSS px wide or less than 500 CSS px tall (the compact layout), in the 3D view and in the 2D desk mode
THE SYSTEM SHALL show the status as one slim bar along the top edge, below the device's safe area and at most 56 CSS px tall, holding the day and time, cash and the settlement cutoff. On a viewport 360 CSS px wide the three SHALL show in full without clipping, for any day up to 999 and any cash balance of up to eight digits of pounds, positive or negative. Tapping or clicking the bar outside its pause control SHALL expand the full status (R17) over what lies beneath, and a second tap or click on the bar, or one outside the full status, SHALL collapse it and do nothing else. The bar SHALL stay in view while a panel is open. The status SHALL start collapsed whenever a game is started or continued, and whether it is expanded SHALL NOT be saved.

## R85 · state · risk: ux
WHILE the 3D view is shown in the compact layout and nothing the player opened (R86) is showing
THE SYSTEM SHALL keep the world visible and usable. Nothing but the crosshair SHALL be drawn over the clear area, which is the centred rectangle half the viewport's width and half its height. Outside it, only the slim bar, the control that opens the station list, one notice slot and, on a touch device, the on-screen stick SHALL be drawn over the view. A drag in the clear area on a touch device SHALL look around (R6), as SHALL a click there that captures the pointer on desktop (R5), and the stick SHALL be uncovered and respond to touch.

## R86 · state · risk: ux
WHILE the 3D view is shown in the compact layout
THE SYSTEM SHALL cover the clear area only with what the player opened: the station list, the full status, a station panel, the event feed, the ledger, the staff board, the hiring screen or the rules builder. Each SHALL open only on the player's tap, click or key, and SHALL close with one tap or click. The control that opens the station list SHALL be in reach whenever nothing is open, and SHALL show the total of the backlogs the list shows. Content the game raises itself (a notice, an event feed entry, a sponsor bank review or collateral top-up, a tutorial prompt, the hiring prompt or an incident) SHALL appear in the notice slot, outside the clear area and off the stick, one item at a time with a count of the others, and SHALL open in full on tap. Only the screens that replace play (the title screen, the pause menu and settings, the end of a run, the first-review report and the crash recovery screen) MAY cover the view without the player opening them.

## R87 · state · risk: ux
WHILE the full status is collapsed in the compact layout and a figure it hides is in a warning state (an evidence deadline falls before the end of the current business day, collateral held is below collateral required, or the chargeback ratio is at or above the early-warning threshold while the thresholds apply)
THE SYSTEM SHALL mark the slim bar with a warning that has a text label (the figure's name, or how many figures when more than one), does not rely on colour alone (R12), and does not make the bar taller.

## R88 · event · risk: ux
WHEN the viewport changes size or orientation during play (a rotation, a window resize, or the browser's toolbars or on-screen keyboard showing or hiding)
THE SYSTEM SHALL switch between the compact and full layouts at the limits R84 sets, without pausing or changing the game, and SHALL keep the open panel open with its scroll position and keyboard focus.

## P1 · property
For any seed and any sequence of player commands, the postings in the ledger SHALL sum to zero after every event, and every balance shown SHALL equal the sum of its account's postings.
Validates: R18, R19

## P2 · property
For any merchant at any point, the total captured for it plus any amount covered from the player's cash for it SHALL equal, to the penny, the sum of: its payouts, its unsettled funds, its reserve still held, the processor margin and the interchange and scheme fees on its payments, and the amounts returned to its cardholders.
Validates: R31, R33, R36

## P3 · property
For any seed and command sequence, no chargeback SHALL arrive for a declined or uncaptured payment, on the day of approval, or after its chargeback window has closed, and no fraud chargeback SHALL arrive for a genuine payment.
Validates: R15, R25, R27

## P4 · property
For any chargeback loss, the amount taken from the player's cash SHALL be zero unless that merchant's unsettled funds and reserve are both exhausted.
Validates: R31, R32

## P5 · property
For any reserve hold, the money SHALL be released exactly once and not before its hold period ends, unless it is first used to recover a chargeback.
Validates: R36

## P6 · property
For any queue item and rule set, a staff decision not recorded as a mistake SHALL equal the action of the first matching rule, or the fallback when none matches. Every staff decision SHALL record the rule or fallback that produced it.
Validates: R49, R50

## P7 · property
For any seed and command sequence, two runs SHALL produce identical state, and a run that is saved, reloaded and continued SHALL reach the same state as one that was never interrupted.
Validates: R20, R65

## P8 · property
For any player command applied twice with the same id, the state SHALL equal the state after applying it once.
Validates: R21

## P9 · property
For any save written by an earlier released version, migrating and loading it SHALL keep the same ledger balances, day, merchants, staff and rules.
Validates: R69

## P10 · property
For any game state, exporting a save code and importing it SHALL give the same state. For any string that is not a valid save code, importing SHALL leave the current game unchanged.
Validates: R66, R67

## P11 · property
For any monitoring period, the chargeback ratio shown SHALL equal the chargebacks received in the period divided by the payments settled in the period, counted from the game's records. Refunds SHALL never change the ratio or carry a chargeback fee.
Validates: R26, R38

## P12 · property
For any parameter shown on the model notes page, the value shown SHALL equal the value the simulation uses in the same build.
Validates: R59

## P13 · property
For any seed, a scripted player who does each core job once when prompted SHALL be offered the first hire by the end of business day 3, see the first staff mistake within 2 business days of that hire, and reach the first-review report.
Validates: R45, R52, R62

## P14 · property
For any seed and command sequence, the run SHALL NOT end before the first hire.
Validates: R41

## P15 · property
For any save, compacting it SHALL leave every ledger balance and every open chargeback window unchanged.
Validates: R73

## P16 · property
For any viewport from 360 to 799 CSS px wide and 560 to 1,200 tall, or from 640 to 1,000 wide and 280 to 499 tall, and any point in a seeded run, the slim bar SHALL be at most 56 CSS px tall below the safe area with its three values unclipped, and every control the compact layout draws over the view SHALL be at least 44 × 44 CSS px. In the 3D view, with nothing the player opened showing and any number of game-raised items waiting, no element but the crosshair SHALL be drawn over the clear area, only the elements R85 names SHALL be drawn over the rest of the view, and on a touch device the stick SHALL be the topmost element at its centre. After any rotation or resize, the panel that was open SHALL still be open, with the same focus.
Validates: R6, R17, R84, R85, R86, R88
