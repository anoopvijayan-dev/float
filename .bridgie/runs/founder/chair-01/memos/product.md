Score: 4 | Vote: FUND IF
## What is strong
- **The first action is proven.** Approving or declining one payment is the Papers, Please loop. Research puts that game at about 97% positive from about 72k reviews. The player has something to do in the first minute.
- **The order of play teaches the whole system.** The Idea says “do every job yourself… then hire staff who run the rules you set”. So the player does each stage by hand before handing it off. That is the end-to-end view research names as the gap: nobody shows “your own decisions through to their effect on reserves and settlement”. The games found are bank or crime themed, and the training “is lectures, not play” (research, Gap).
- **The hire mechanic answers the genre's loudest complaint.** Startup Company's late game becomes “micro-managing ad contracts… a monotonous cycle” (research, complaints). Staff who run your rules is the natural fix, but only if it is actually in the build.
- **The owner can make the consequences true.** A senior payments developer (D3) knows what really happens when a reserve drops. The bet's own chosen test for the player is that it “feels like a real business” (D2).
- **Being wrong is cheap.** The appetite is 2 weeks and $20.

## What would kill it
1. **The core idea doesn't ship.** There are six systems, a first-time game builder, two weeks and no cut line (D13). Staff running your rules depends on every other system, so it is built last and dropped first. What ships is an approve/decline game with a payments skin: half the idea, and the half Papers, Please already covers. *Test:* write the slice now and build the hire loop first. At day 7 of 14, check whether a cold player can get from their first payment to their first staff mistake in one sitting.
2. **Nobody was chosen.** The player is “a mix” (D1), research depth is “both equally” (D8), the real audience is a LinkedIn reader (D6), and the hoped-for action is freelance work (D6, D11). Each needs something different:
   - Gamers need payments explained.
   - Payments people need it not to be explained.
   - A hirer needs to see back-end judgement, not a toy (D11).

   One opening can't onboard all three. *Test:* one tycoon player with no payments background and one junior payments person each play the first ten minutes cold. Record where each one stalls or quits.
3. **The reader never reaches the idea.** The visitor who matters arrives from a LinkedIn feed, probably on a phone inside the in-app browser (D15). How long it takes to reach the first hire is unknown. If that's longer than someone scrolling a feed will give it, they never see the core idea. *Test:* run the D15 phone check, and time a cold player from opening the link to the first hire.
4. **After the hire, there's nothing left to do.** If staff run the rules, the player loses their actions and “setting rules” becomes a settings form. *Test:* sketch the post-hire screen on paper. What does the player click, and what goes wrong that they must react to?
5. **It reads as promotion.** The only payments-game review in the research calls Fraud Tycoon a “half-baked, messy, promotional tie-in”. A game built mainly as a profile showcase (D3, D6) risks the same reading if the payments inside it are shallow.

## Questions for the owner
- **Which player comes first?** Which single person must the 2026-12-11 version work for: the tycoon gamer, the junior payments person, or the LinkedIn reader who might hire you? The other two get what's left.
- **What does “first-person” mean?** A 3D first-person view, or “you, the founder, doing each job yourself”? The first doesn't fit two weeks for someone who has never built a game (D13).
- **What is the one path that counts as “playable end to end” (D5, D13)?** For example:
  1. One card payment, approved or declined.
  2. A chargeback that lands later and draws down the reserve.
  3. One settlement.
  4. One hire who applies one of your rules.
  5. One of their mistakes that you have to absorb.
- **What changes after the first hire?** What can the player do then that they couldn't before?
- **Who will test it?** You already know the pipeline (D3), so you won't be a weekly player. Who are the two named people who will play it cold before it's posted?
- **What happens after the slice?** When someone finishes, what is the next step you want: read the Bridgie record, follow you, or message you about work? Where does that step appear, in the game or in the post?
- **Desktop or phone (D15)?**

## Conditions
1. **Fill `non_goals`.** It is empty, so the bet hasn't decided what it is. At minimum, rule each of these in or out: a 3D view, phone support, content past the slice, a training or B2B version, and any real merchant or employer data.
2. **Pick one primary player.** Replace “mix” (D1) and “both equally” (D8) with one player, and write down what the other two give up.
3. **Write the cut line (D13).** Make it one playable path that includes the hire and a staff mistake. Order the build so the hire loop runs by day 7.
4. **Add a kill criterion that can actually fire.** `kill_criteria` is empty today. For example: if the hire loop doesn't run by day 7, ship approve → chargeback → reserve as a smaller slice and say so, or stop.
5. **Name two proxy players.** They play the slice cold before it's posted, and you record where they stall.
6. **Choose a delivery after the D15 phone check.** If it's desktop only, a phone visitor must get a screen that says so and shows something, such as a short clip, rather than a broken layout.
7. **Put the reader's next step in the slice.** That's the step from the “after the slice” question. Its target number comes from the D9 LinkedIn baseline, not from this memo.
