# Cold play test record (R46)

Only this test proves R46. The bot playthroughs (`playthrough.test.ts`) give an estimate before it runs:
- bots that read at the stated estimates take a median of 4.67 min to the first hire, at most 8.33, and at most 15.67 to the report;
- bots that read twice as slowly take a median of 7.33 min, at most 10.67, and at most 19.33 to the report.

A player who reads twice as slowly and also loses 30 s finding each job's station takes a median of 9.33 min, which misses the 8-minute target. So the game time to the first hire leaves little slack, and only real players can show whether it is enough.

## How to run it (design: Rollout, stage 3)
- 3–5 cold players, at least 3 of them payments people outside the owner's team.
- Each opens the `/play/` link from a LinkedIn DM on their own phone and has not seen the game before.
- Say nothing beyond "follow what the game tells you". Start a stopwatch when they tap the link.
- Note the time when the hire is made (the hiring screen closes) and when the first-review report shows.

## Targets
- First hire: median at most 8 min, nobody over 12.
- First-review report: everybody within 25 min.

## Record

| Player | Phone and browser | Payments background (y/n) | Time to first hire (min) | Time to report (min) | Where they stalled | What they learned about settlement or reserves | What they think is wrong |
|---|---|---|---|---|---|---|---|
| 1 | | | | | | | |
| 2 | | | | | | | |
| 3 | | | | | | | |
| 4 | | | | | | | |
| 5 | | | | | | | |

Fill a row only with what a real player did; leave unplayed rows blank. Times are decimal minutes (7.5, not 7:30). `npx vitest run tests/bot/cold-play-record.test.ts` then computes the median and longest times and fails if R46 is missed; while fewer than 3 players (3 with a payments background) are recorded it prints `pending`.

Median time to first hire: ____ min · Longest: ____ min · Longest to report: ____ min · R46 met (y/n): ____

If the median misses, the first values to tune are `clock.realMsPerBusinessDay` and `staff.unlockByDay` in `src/params/params.ts`. Re-run `npx vitest run tests/bot` after any change.
