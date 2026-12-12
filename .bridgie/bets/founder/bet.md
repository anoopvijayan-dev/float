---
id: founder
title: "Fintech founder: first-person payments tycoon"
lane: product
risk: security
owner: anoop
status: delivered
confidence: opinion
appetite: { time: 6w, tokens_usd: 150 }
kill_criteria: [Launch post below my usual reach (1x median impressions) after 7 days]
non_goals: []
created: 2026-11-27
outcome_metric:
  name: Launch post reach and work enquiries
  baseline: median impressions of my last 10 LinkedIn posts (pulled before posting); 0 work enquiries from posts
  target: 3x usual impressions and 3+ enquiries about Bridgie or building work that mention the game
  read_by: 2027-01-15
sign_track: launch
signed_at: "2026-11-27T23:01:22.168Z"
signed_by: anoop
governance:
  at: "2026-11-28T10:06:47.791Z"
  rules:
    tiers:
      - mechanical
      - specified
      - contracts
      - adversarial
      - behavioural
    approvers: 1
    cross_family: false
    auto_accept: false
    human_ack_before_build: false
    humans_only: [accept, governance]
    relay: true
    owner_override: true
    floor_risk: data
    sizes:
      small: { harden: false, skip_tiers: [behavioural, dual_run] }
      medium: { harden: null, skip_tiers: [] }
      large: { harden: true, skip_tiers: [] }
    commands: 5e893e4ecf6a
    sandbox: auto
    sandbox_network: [api.nuget.org, files.pythonhosted.org, pypi.org, registry.npmjs.org]
    drift_check: true
  accepted_by: anoop
---

# Fintech founder: first-person payments tycoon

## Who

A junior payments-operations or risk analyst, about 6–18 months into a job at a payment processor or fintech. They handle one stage all day, such as reviewing flagged payments or working disputes, and have never seen how onboarding, settlement or reserves fit together. They'd play in a browser on a lunch break or after work. (assumption)

The likely alternative is a player of management and tycoon games with no payments background, looking for a setting that isn't a theme park or a factory. (assumption)

## Problem in their words

We have no quotes from real people, so every line here is assumed.

- "I approve or decline disputes all day, but I've no idea why finance panics when the reserve drops, or what settlement actually does." (assumption)
- "Every team blames another team's rules, and nobody has the whole picture." (assumption)
- For the gamer alternative: "Tycoon games all feel the same; I want one where the business is the hard part." (assumption)

## Why now

Nothing that we know of changed on the player's side. (assumption)

The only candidate trigger is on the builder's side. A playable browser game is now cheap enough to build in a 2-week appetite. That explains why it's possible, not why anyone needs it now.

## What they do today

- **Payments staff:** read internal onboarding docs, shadow other teams, ask colleagues, and read public write-ups from payments companies, newsletters and social media threads. The understanding comes in pieces and is rarely hands-on. (assumption)
- **Gamers:** play existing sims with similar mechanics. Papers, Please has the document-checking, approve-or-deny loop. Startup Company and Game Dev Tycoon have the garage-to-company arc. None of them is set in payments. (assumption)
- No game we know of covers payments from approving individual payments through to settlement and managing staff who apply your rules. Nobody has checked this yet.

## Expected outcome

Set by the owner on 2026-11-27 (relayed through Claude Code). This replaces the framer's assumed targets (200 players, a 2026-12-11 ship date).

- **Goal:** the game is a LinkedIn showcase that brings people to the owner's profile and sells Bridgie and the owner's ability to build products (freelance). This replaces the payments back-end offer in D11 and D18 and the payments-expertise angle in D19. The payments realism is the proof, not the pitch.
- **How it's decided:** by launching. The launch post is the test, not interviews.
- **Metric:** launch post reach and work enquiries.
- **Baseline:** median impressions of the owner's last 10 LinkedIn posts, pulled before posting; 0 work enquiries from posts today.
- **Target:** 3x usual impressions and 3+ enquiries about Bridgie or building work that mention the game.
- **Read by:** 2027-01-15 (7 days after a launch around 2027-01-08, the end of the 6-week appetite).
- **Kill:** the launch post is below the owner's usual reach (1x median impressions) after 7 days.
- **Scope:** the full six-system game, in real 3D first person, playable on phone and desktop (D13, D22, D23).
- **Budget, revised 2026-11-28 by the owner (relayed through Claude Code):** keep building past the signed $150 appetite. At T09 (9 of 39 tasks passed), the build had used 5h19m of agent and check time and $100 at list price, a projection of about $430 and 23 hours for all 39 tasks. The signed appetite field can't be changed after signing, so this note records the decision.

## Open questions

Questions raised by the grill. Answer them on the decision surface (`bridgie open`).
- D1: Who is the primary player? The idea doesn't say, and the answer changes how real the game must be, where it gets posted and what success means. I assumed a junior payments-ops or risk person.
- D2: Which problem does the game solve, in the player's own words? No quotes or evidence exist, so the 'Problem in their words' section is assumed.
- D3: Why now? I wrote 'nothing we know of changed', and the only candidate is that the game is now cheap to build.
- D4: What does the player do today instead? I assumed onboarding docs, shadowing and public write-ups for payments staff, and existing sims for gamers.
- D5: What result would make this bet a success, and on what date is it read? I proposed at least 200 players, 30% hiring their first staff member and 10% returning within 7 days, read on 2026-12-25.
- D6: What is the baseline? Without an existing audience or a place to post, any player-count target is a guess.
- D7: Training prices differ by region (UK £, US $, EU €). Steam game prices are in US dollars. Which geography should the price comparison and any posting plan target?
- D8: There are two competitor sets with different price bands. Payments staff can get training that costs $0–$2,495, often paid for by their employer. Tycoon gamers can buy $10–$15 Steam games. Which segment should the next research pass go deeper on?
- D9: Success metric and baseline. Your stated goal (D6) is attention, a LinkedIn audience and possibly freelance work, but the recorded metric (D5) is 'shipped and playable by 2026-12-11'. That passes even if nobody notices, so the bet can't fail on its own goal. Before choosing, pull a baseline from LinkedIn analytics: the median impressions, comments and profile views across your last 10 posts. What number, read on which date, says the showcase worked?
- D10: Who is the bet actually for? The Who and Problem sections describe players (a junior payments-ops analyst, tycoon gamers), but D3 and D6 make the customer a LinkedIn reader and the game a sample. Tycoon gamers with no payments background are mostly not in your LinkedIn network, so D1's 'mix' and D8's 'both equally' spend effort on a group the chosen channel can't reach. Check who engages with you today: the job-title and industry breakdown of your recent posts' viewers in LinkedIn analytics. Which reader has to act, and what action counts?
- D11: What should the attention turn into, and does a game prove it? You're a senior back-end payments developer, but a browser game mostly shows front-end and game work plus AI-assisted building. Someone hiring for payments back-end work may see it as a toy. Test it: show a mock post (a screenshot plus a two-line pitch) to 3–5 people who have hired a freelancer or contractor, and ask what they would hire you for after seeing it. Which offer is the showcase selling?
- D12: Why will this post stand out? By 2026, 'I built a game with AI' is a common LinkedIn post, and the only why-now (D3) is that building got cheap, which is just as true for everyone else posting one. If the novelty is gone, the angle has to carry the post, and nobody has checked which angle works. Scan 10 similar posts from the last 90 days: record reactions and comments relative to each author's follower count, and note which angle drew comments. Which angle are you betting on?
- D13: What does 'playable end to end' mean on 2026-12-11? The idea has at least six systems (approving payments, chargebacks, settlement, reserves, hiring staff who run your rules, staff mistakes). You have never made a game, and the appetite is 2 weeks and $20 of tokens. Without a cut line, the core idea (staff running your rules) is the last thing built and the first thing dropped. Which slice must work for the bet to count as shipped?
- D14: Is your employer OK with this? You work in payments and plan to publish a game that models risk rules, reserves and settlement, plus a public record of the decisions behind it. Many employment contracts and social-media or outside-activity policies cover side projects and public content in the employer's field. Answering this needs the contract or policy text, or an answer from your manager or HR, not memory. The bet's risk is tagged 'money', but the game handles no real money; the real exposure is your job and reputation. What does the policy say?
- D15: Can LinkedIn readers play it? A large share of LinkedIn reading happens on phones, inside LinkedIn's in-app browser, and posts with outbound links are widely reported to get less reach (unverified). A desktop-only management game opened from a phone feed may lose most visitors on the first screen. Test it: open a one-screen prototype from a LinkedIn post or a DM to yourself on a phone, and check that input, layout and saving work. Which delivery do you commit to?
- D17: Who must the 2026-12-11 version work for? Your answers so far are 'a mix' (D1) and 'both equally' (D8), but LinkedIn (D6) mostly reaches payments people, and all three lenses say one opening can't serve gamers, payments people and hirers. Check the D10 job-title and industry breakdown of your recent viewers in LinkedIn analytics before answering.
- D18: What should a reader who likes the post hire you for? A browser game mostly shows front-end and game work (D11). Answer after showing a mock post (a screenshot and a two-line pitch) to 3–5 people who have hired a freelancer, and after the D14 check confirms outside work is allowed.
- D19: Which angle carries the post? Cheap building is just as true for everyone else (D3, D12), so novelty won't carry it, and the board leans away from making the tool the headline. Run the D12 scan of 10 similar posts from the last 90 days first, and note which angle drew comments relative to each author's follower count.
- D20: What result, read on which date, says the showcase worked? 'Shipped and playable' (D5) passes even if nobody notices (D9). First pull the median impressions, comments and profile views across your last 10 posts; the target has to sit above that baseline.
- D21: What does your employer's policy say about side projects and public content in your field (D14)? This needs the contract or policy text, or a written answer from your manager or HR, not memory. It decides whether you can publish at all and whether freelance work can be offered.
- D22: Which slice must work by 2026-12-11 for the bet to count as shipped (D13)? Every lens wants the first hire inside it. 'First-person' is read as you, the founder, doing each job yourself, not a 3D view, unless you say otherwise.
- D23: Which delivery will you commit to, and how many minutes from opening the link to the first hire? A LinkedIn reader probably opens the link on a phone inside the in-app browser (D15). Run the one-screen phone check from a LinkedIn DM first, and set the minute target before any player test.
- D24: E-panel asks to confirm 'the price range' (the panel's Van Westendorp result was £1–10). The game is free and the goal is attention on LinkedIn (D5, D6, D9). Asking people what they would pay for something you'll never charge for gets made-up answers. What they actually give a free post is time: do they leave the feed, and how long do they stay. Which version of the price part should the interviews test?
- D25: Who goes on the recruitment list? The plan needs 5–8 people from your UK/EU network covering the D17 audience: payments engineers, product or ops peers, junior ops, risk or disputes analysts, and at least 1 hiring manager (D10, D18). At least 2 should be people who rarely react to your posts, because the objection being tested comes from feed skimmers. Interviewing only fans who already comment would bias the result towards 'yes'.
- D26: D23 left the time target open, and the board wants it in the acceptance test before any play test. The design assumes about 2 real minutes per business day and windows compressed ×10, so the first hire lands around day 2. Which targets go into R46?
- D27: The week-3 checkpoint is the kill criterion the board asked for, scaled from day 7 of 14 to week 3 of 6. If the core path (payment → chargeback and reserve → settlement → first hire → their mistake → bank review) isn't playable in 3D on a phone at the preview URL by the end of week 3, what gives?
- D28: The holding page promises no sign-up, no cookies and no tracking, and the design keeps that promise with no telemetry in the page. The cost: you'll only learn where players stall from the play tests. The alternative is a cookieless third-party counter of three events (opened, first hire, first-review report), disclosed on the title screen. Which do you want?
- D29: The game links to the public build record (D5). The record holds your employer-policy answers (D14, D21) and, once you pull it, your LinkedIn baseline. The design builds a readable record page from a publish list you control. What goes on it?
- D33: On a phone, which screens may cover the 3D view without the player opening them? Your D32 note says no panel covers the world unless the player opened it. The end of a run and the first-review report are raised by the game, but play has stopped while they show. R86 currently lets them take the screen, along with the title screen, the pause menu, settings and the crash recovery screen.
- D34: Collapsing the status hides the evidence deadline, collateral and the chargeback ratio, so a phone player could miss the warning before a bad sponsor bank review. R87 adds a labelled mark to the slim bar while one of them needs attention (a deadline today, collateral short, the ratio at early warning). It adds no height to the bar. Keep it?

## Evidence tasks

Things that need real-world evidence before signing.
- [ ] E-panel: confirm the panel's top reason to pass ("I'd read it on my phone and maybe like it, but I don't open links out of the feed. 'Built by a payments engineer' doesn't tell me whose engineer, so in two seconds it looks like another vendor's recruiting or marketing gimmick.") and the price range with at least 5 real buyers (interviews or a priced landing page)

## Decision log

Every answer and decision, dated.
- 2026-11-27 D1 (question): other — A mix of the first two: payments or fintech people who want to understand the whole pipeline, and tycoon game players with no payments background. → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D3 (question): other — It is cheap to build now, but the real reason is the showcase. I am a senior back-end developer (with front-end and platform experience) working in payments, active on LinkedIn, and I have never built a game. The point is to show how Bridgie builds something for a person who has the business knowledge and knows what to build, but has zero background in the domain being built (games). → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D5 (question): Personal: a shipped, playable portfolio piece, with no external metric — Shipped showcase: shipped and playable end to end by 2026-12-11, with the Bridgie record (decisions, tests, acceptance) public alongside it. → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D6 (question): other — LinkedIn. Actual player numbers are not the point: it is a portfolio piece to bring attention and an audience to my profile, and possibly freelance work. → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D8 (question): Both equally → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D2 (question): "Tycoon games are all theme parks and factories; I want something that feels like a real business" → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D4 (question): other — Internal onboarding docs, shadowing other teams, asking colleagues; and reading payments-company blogs, newsletters and social media threads. → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D7 (question): UK/EU → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D13 (question): Every stage in the idea — Full six-system game. First person means a real 3D first-person view (Three.js): you walk around the garage and office in 3D, not a 2D reading of 'you do each job yourself'. → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D22 (question): The full six-system game — Full six-system game. First person means a real 3D first-person view (Three.js): you walk around the garage and office in 3D, not a 2D reading of 'you do each job yourself'. → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D10 (question): Payments and fintech peers and hiring managers: follow, comment, refer or message → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D17 (question): Payments and fintech people in my UK/EU network; tycoon gamers become a non-goal → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D11 (question): Payments back-end or architecture consulting: the game must model real flows (authorisation, chargeback windows, settlement, reserves) correctly and visibly → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D18 (question): Payments back-end or platform work → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D12 (question): Insider realism: a payments person shows what reserves and settlement really do → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D19 (question): Payments expertise: a payments engineer's honest model of the pipeline → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D9 (question): Reach: impressions at least 3x my last-10-post median, read 7 days after the post (baseline pulled first) → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D20 (question): other — Reach: impressions at least 3x my last-10-post median, read 7 days after the post (baseline pulled first) → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D14 (question): Checked the contract and policy: side projects and posts in this field are allowed without approval → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D21 (question): Allowed; I have read the text → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D15 (question): other — Both phone and desktop: fully playable on both, including touch controls for the 3D view. → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D23 (question): Both phone and desktop → recorded [anoop through claude-code (relayed)]
- 2026-11-27 risk money → ux: Owner's correction before signing: a free game with no real money (risk was picked by the agent, not the owner); owner was the container's git name; appetite resized for the full six-system 3D game on phone and desktop (by anoop through claude-code (relayed))
- 2026-11-27 owner Claude → anoop: Owner's correction before signing: a free game with no real money (risk was picked by the agent, not the owner); owner was the container's git name; appetite resized for the full six-system 3D game on phone and desktop (by anoop through claude-code (relayed))
- 2026-11-27 appetite 2w/$20 → 6w/$150: Owner's correction before signing: a free game with no real money (risk was picked by the agent, not the owner); owner was the container's git name; appetite resized for the full six-system 3D game on phone and desktop (by anoop through claude-code (relayed))
- 2026-11-27 D24 (question): Drop the price part from E-panel entirely → recorded [anoop through claude-code (relayed)]
- 2026-11-27 D25 (question): Use the mix above: 2 peers, 2 junior ops or risk analysts, 1–2 hiring managers, and at least 2 quiet connections who rarely react → recorded [anoop through claude-code (relayed)]
- 2026-11-27 outcome metric → Launch post reach and work enquiries; baseline median impressions of my last 10 LinkedIn posts (pulled before posting); 0 work enquiries from posts; target 3x usual impressions and 3+ enquiries about Bridgie or building work that mention the game; read by 2027-01-15: Owner chose to decide by launching: this is a low-risk portfolio piece and the launch post is the real test; interviews about feed clicks would not measure the goal (by anoop through claude-code (relayed))
- 2026-11-27 kill criterion added: Launch post below my usual reach (1x median impressions) after 7 days: Owner chose to decide by launching: this is a low-risk portfolio piece and the launch post is the real test; interviews about feed clicks would not measure the goal (by anoop through claude-code (relayed))
- 2026-11-27 D16 (sign): sign → bet signed [anoop through claude-code (relayed)]
- 2026-11-28 D26 (question): First hire within 8 minutes (median of the cold play test, nobody over 12); first-review report within 25 minutes (recommended) → recorded [anoop through claude-code (relayed)]
- 2026-11-28 D27 (question): Protect the core: switch off onboarding, reconciliation breaks, pre-arbitration and the office move by flag, and ship them after launch if at all (recommended) → recorded [anoop through claude-code (relayed)]
- 2026-11-28 D28 (question): No analytics: keep the promise, and use LinkedIn analytics, the synthetic check and play tests (recommended) → recorded [anoop through claude-code (relayed)]
- 2026-11-28 D29 (question): Bet, decision log, requirements, design, test results and acceptance, leaving out D14, D21 and any LinkedIn analytics numbers (recommended) → recorded [anoop through claude-code (relayed)]
- 2026-11-28 D30 (approve_design): approve → design approved [anoop through claude-code (relayed)]
- 2026-11-28 D31 (governance): accept the change → the bet is now held to the current policy [anoop through claude-code (relayed)]
- 2026-11-28 D32 (approve_design): request changes — Owner's phone check at the week-1 checkpoint (iPhone, 2026-11-28, after T12): in portrait the stats panel (time, cutoff, deadline, cash, reserves, collateral, chargeback ratio, bank thresholds) covers almost the whole screen, so the 3D garage behind it can't be seen or used; on a laptop it is usable. Add a requirement: on a phone, the 3D view stays visible and usable; the stats collapse to a slim bar (time, cash, settlement cutoff) that expands on tap and collapses again, and no panel covers the world unless the player opened it. The on-screen stick and look area must stay reachable whenever no panel is open. → changes requested: Owner's phone check at the week-1 checkpoint (iPhone, 2026-11-28, after T12): in portrait the stats panel (time, cutoff, deadline, cash, reserves, collateral, chargeback ratio, bank thresholds) covers almost the whole screen, so the 3D garage behind it can't be seen or used; on a laptop it is usable. Add a requirement: on a phone, the 3D view stays visible and usable; the stats collapse to a slim bar (time, cash, settlement cutoff) that expands on tap and collapses again, and no panel covers the world unless the player opened it. The on-screen stick and look area must stay reachable whenever no panel is open.; re-run bridgie shape founder [anoop]
- 2026-11-28 D33 (question): Only the screens that replace play: title, pause menu and settings, end of a run, first-review report, crash recovery (recommended) → recorded [anoop through claude-code (relayed)]
- 2026-11-28 D34 (question): Keep the warning mark (recommended) → recorded [anoop through claude-code (relayed)]
- 2026-11-28 D35 (approve_design): approve → design approved [anoop through claude-code (relayed)]
- 2026-12-07 D36 (unblock): retry with guidance — Raise the notice in the notice slot when a further cost joins an incident that is already open (the event feed entry such as inc-N:2 must reach the slot, as R86 requires), without raising the same event twice (keep the collateral top-up de-duplication). Keep every other fix from attempts 2 and 3 and change nothing else. → task T41 gets one more attempt [anoop through claude-code (relayed)]
- 2026-12-07 D37 (unblock): retry with guidance — The last two attempts failed only because hardener-47 left a node_modules symlink to this worktree in its run folder, so the test cache counted as a write to Bridgie state; that link is now removed. Keep the R73 work from the last attempt (implementer-62) if it is still in the worktree, re-run the checks, and do not leave any symlink or node_modules copy anywhere under .bridgie/. → task T27 gets one more attempt [anoop through claude-code (relayed)]
- 2026-12-08 D38 (unblock): retry with guidance — Keep the R73 work, which passed. Make tests/e2e/rotation.spec.ts:239 (desktop, 2D desk resize storm, R88/P16) reliable by fixing its cause in the game or the test, never by skipping, retrying or loosening it; it failed in every verify since T26. And keep who ran each settlement batch through compaction, so after Continue the event feed still names the settlement analyst who ran a folded batch rather than 'you' (R57). Leave no symlink or node_modules copy under .bridgie/. → task T27 gets one more attempt [anoop through claude-code (relayed)]
- 2026-12-08 D39 (unblock): retry with guidance — Fix only this: in src/save/compact.ts foldBatches, when every foldable batch keeps a payment or refund (folding is empty, so last is undefined), the merchant lines trimmed from those batches must still be carried into the save, so no settled merchant line (captures, gross, msc, margin, payout, payoutPostingId) is lost and a continued game compacts to what the uninterrupted game does. Add a test for that case. Keep everything else from the last attempt, which passed (R73, P15, the rotation test fix, batch attribution). Leave no symlink or node_modules copy under .bridgie/. → task T27 gets one more attempt [anoop through claude-code (relayed)]
- 2026-12-10 D40 (unblock): retry with guidance — Owner's decision: compress the stored save. Keep maxMerchants=8, keep R73's 512 KB budget for 180 business days, and keep P15 (do not fold settled in-window payments). Add a new save format (bump SAVE_VERSION, with a migration from format 1 through the T25 save-versioning path, so existing saves load and an older build still treats a newer save as newer, not corrupt) that stores the save compressed. The game already compresses save codes with deflate-raw in src/save/code.ts; reuse that approach. The stored save goes through synchronous localStorage, so use a compressor that fits that path (for example a bundled synchronous deflate, or an async write that cannot lose or tear a save), and measure the 512 KB against the exact string written to storage, after any base64 or text encoding. If a browser cannot compress, its fallback must still keep a save under 512 KB or be stated as a disclosed limitation. Also fold unreleased fixed-reserve holds and bank.reviews past the fold horizon so nothing grows without bound. tests/sim/onboarding.size.test.ts must pass with onboarding on and off, across seeds, with margin. Also fix the minor R47 finding: a hired underwriter must not stay on payroll with no queue when a save loads with onboarding off. → task T29 gets one more attempt [anoop through claude-code (relayed)]
- 2026-12-10 D41 (unblock): retry with guidance — Owner's decision: keep the compressed save as built (17-20% of 512 KB). Fix only the iPhone double-tap bug: on iphone-webkit, a double tap on 'Take Authorisation queue back' in the incident panel opens the Ledger, because the new 'Move ... to Merchant applications' response shifts the layout and the first tap closes the incident and re-renders, so the second tap lands on a control that moved under the finger. A double tap must change the game once and never act on a different control (R21); tests/sim/incidents.e2e.ts:92 must pass on desktop, phone and iphone-webkit. The phone landscape stick-walk test (tests/e2e/touch.spec.ts:240) also failed in reviewer-31 before this change, so treat it as an existing timing flake: re-run it and do not change gameplay for it. Accepted known limitation for now: unreleased fixed-reserve holds are not yet folded past the fold horizon (saves stay well under the limit); leave the it.fails pin in tests/sim/onboarding.pack.sweep.test.ts and do not spend this attempt on it. → task T29 gets one more attempt [anoop through claude-code (relayed)]
- 2026-12-10 D42 (unblock): retry with guidance — Owner's decision: keep T29's game code as built (the compressed save and the double-tap guard pass). Spend this attempt only on making tests/e2e/touch.spec.ts:240 ('landscape (R6) shows a stick that walks', phone project) robust. It passed 12 of 12 when run alone on T29's code (--repeat-each=6), but failed in the last two full npm run test:e2e runs (verify-52, verify-53), where the prompt never reached 'Authorisation queue: tap it to open it.' within 15 s under heavy load. Find why the walk stalls under load, for example frame-rate-dependent movement, a walk budget measured in wall time, or startup work T29 added, and fix the cause in the test's setup or waits so it is fair on a slow software-rendered machine. Do not weaken what it checks, do not skip, quarantine or add retries to it, and do not change gameplay. If the cause is in game code that T29 added (for example extra work per frame with more merchants), fix that instead, minimally. Prove it with the full behavioural tier passing, and with the test repeated under parallel load. The reviewer's note that the double-tap guard only intercepts click events is out of scope for this attempt; record it as a known limitation. → task T29 gets one more attempt [anoop through claude-code (relayed)]
- 2026-12-10 D43 (unblock): retry with guidance — Owner's decision: the work is done; this attempt only re-confirms it. The worktree already holds the fix for tests/e2e/touch.spec.ts:240 (implementer-73), and hardener-57 ran the full behavioural tier on it: 448 passed, 0 failed, 62 skipped (see .bridgie/runs/founder/hardener-57/behavioural-full.log and load-repeat.log). Hardener-57 was lost only because its final message answered a late notice from its own background watcher and had no json claim block (the T16 trap in gotchas). Do not redo or widen the work. Re-check briefly in the foreground: run the fixed test repeated under load and the unit tier; run no background jobs or watchers; then end the final message with the ```json claim block, even if it repeats an earlier one. Keep the earlier decisions (D40-D42): the compressed save as built; the click-only double-tap guard and the not-yet-folded unreleased fixed-reserve holds stay known limitations. → task T29 gets one more attempt [anoop through claude-code (relayed)]
- 2026-12-12 D44 (accept): approve with conditions — 1) Fix F1 (R64 leak: baseline lines and decision answers can publish LinkedIn figures on /record/) before recording the LinkedIn baseline anywhere on the publish list, or keep the figure off the list. 2) Fix F2 (limit Deploy's workflow_dispatch to refs/heads/main, or guard the push step) before the first hand-started deploy. 3) After merging to main, confirm a green Deploy run then a green Synthetic check in GitHub Actions (R82). 4) At the launch gate, before turning launch on: run the cold play test (R46), check fps on a real phone (R10), and decide F4 (no staff mistake can happen if the player declined every merchant before hiring). → approved_with_conditions; bet delivered. Merge bridgie/founder when you are ready. [anoop through claude-code (relayed)]

## Idea

A first-person browser game where you start a payments company in a garage, do every job yourself (approve payments, fight chargebacks, run settlement), then hire staff who run the rules you set, and survive their mistakes

## Risk log

- 2026-11-28 risk ux → data: requirement R16 is tagged risk: data
- 2026-11-28 risk data → security: requirement R67 is tagged risk: security
