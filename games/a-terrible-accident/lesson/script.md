# A Terrible Accident: the lesson

The exact words of the film and what is on screen. Snaps (in code type) come from `plays.cjs`; "table" is the Mac. Harbour, insurance and stashes were chosen for the lesson; every keg, coin and verdict comes out of the rules. Nights 4 and 5 are played by robots and not shown.

## 1. The aim

**1.1** Narrator: "This is A Terrible Accident. Four respectable merchants, and a harbour full of gunpowder."
- Screen: The box of the game, on the moonlit quay.

**1.2** Narrator: "Some of the warehouses are secretly insured in your name."
- Screen: Large insurance card "C3, 8" beside a warehouse with three kegs.

**1.3** Narrator: "When one burns, you get the money."
- Screen: The warehouse explodes and leaves rubble; a coin of 8 drops on the card.

**1.4** Narrator: "So you make it burn. Then you swear you were at home, asleep."
- Screen: Ana with a halo and a burning match.

**1.5** Narrator: "After five nights, the richest merchant wins."
- Screen: The four merchants, each with a smaller heap of coins.

## 2. What you have

**2.1** Narrator: "The Mac shows the harbour. The barrels are gunpowder: here, three kegs."
- Screen: Table `s1-dusk`, then close on the middle of the harbour. Ring on C3 and its three kegs.

**2.2** Narrator: "Your phone is secret. This is Ana’s. If C3 burns, Ana gets eight coins."
- Screen: Ana’s phone `intro`. Ring on the policy C3; the same card, large, beside it.

**2.3** Narrator: "Ana’s own gold is in F1: the stash. Keep yours standing, for ten coins at the end."
- Screen: Ring on "Keep F1"; large card: Ana’s stash in F1, 10 coins.

**2.4** Narrator: "And you have three matches, for all five nights."
- Screen: Ring on the matches; large card: 3 matches for five nights.

## 3. How does a fire spread?

**3.1** Narrator: "A match blows up any warehouse with a keg in it."
- Screen: Drawing: one warehouse with one keg, a match, an explosion.

**3.2** Narrator: "Then a keg flies to each neighbour: up, down, left and right."
- Screen: Four neighbours with 1, 0, 2 and 3 kegs. A keg flies to each.

**3.3** Narrator: "And four kegs blow up all by themselves. So the fire jumps on."
- Screen: "3 + 1 = 4 kegs!" on the right, and it explodes.

## 4. The first night

**4.1** Narrator: "Each night, everyone secretly picks one warehouse, and adds a keg, or strikes a match."
- Screen: Ana’s phone `s1-dusk`: a finger taps B3. Cards left and right: Add a keg, Strike a match.

**4.2** Narrator: "Ana looks at B3. A match there burns three warehouses. Eight coins for Ana!"
- Screen: Ring on the phone’s preview; card: a match burns B3 C3 D3, C3 is insured, 8 coins.

**4.3** Narrator: "So Ana strikes a match, and looks innocent."
- Screen: Taps Strike a match and Seal it, then `s1-sealed`.

**4.4** Narrator: "On the Mac, kegs roll in. Nobody knows who sent them."
- Screen: Table `s1-deliveries`: three kegs roll in, then close on "Three kegs were delivered. Nobody saw by whom."

**4.5** Narrator: "It began at B3."
- Screen: Close: `s1-origins`, flag 1 on B3.

**4.6** Narrator: "Bang!"
- Screen: `s1-wave1`.

**4.7** Narrator: "And the neighbour!"
- Screen: `s1-wave2`.

**4.8** Narrator: "And the next one."
- Screen: `s1-wave3`.

**4.9** Narrator: "The inspector looks around. One match! So one of you did this."
- Screen: `s1-report`, close on the ledger: 3 warehouses burnt, 1 match.

## 5. Claim it, or keep quiet?

**5.1** Narrator: "Now Ana can claim eight coins. But everybody will see it."
- Screen: Ana’s phone `s1-claims`, ring on Claim now; card: 8 coins, everybody sees it.

**5.2** Narrator: "Or Ana keeps quiet, and claims later. Every night of waiting costs two coins."
- Screen: Tap on Keep quiet; card: 6 coins later, nobody knows.

**5.3** Narrator: "The envelopes open. Ana has nothing to declare. But Cleo claims seven coins!"
- Screen: Table `s1-envelope0`: Ana, nothing to declare. Then `s1-envelope2`: Cleo claims 7.

**5.4** Ana: "Seven coins, Cleo! What a lucky night for you."
- Screen: The four people, speech bubble.

**5.5** Cleo: "I was at home! In bed!"
- Screen: Speech bubble.

**5.6** Narrator: "Then you vote. Whoever gets the most, two at least, goes on trial."
- Screen: Ana’s and Dov’s phones `s1-verdict`: both tap Cleo.

**5.7** Narrator: "Did Cleo strike the match?"
- Screen: Table `s1-dock`.

**5.8** Narrator: "No! Cleo is innocent. The three wrong accusers each pay Cleo two coins."
- Screen: `s1-truth`: INNOCENT. Ana, Ben and Dov go from 10 to 8, Cleo from 10 to 16.

**5.9** Narrator: "Cleo’s claim is paid. And Ana got away with it!"
- Screen: Close on `s1-paid`: Cleo +7. Then Ana, smug, with the stamp GOT AWAY WITH IT.

## 6. What if somebody sees you? (example)

**6.1** Narrator: "From night two, you can post a guard instead. He protects one warehouse."
- Screen: Ben’s phone `s2-dusk`: taps E2, Post a guard. The nine warehouses around E2, large.

**6.2** Narrator: "And he sees who strikes a match there, or right around it."
- Screen: A dashed line appears around all nine.

**6.3** Narrator: "Dov does not know that, and strikes a match at E3."
- Screen: Dov’s phone: taps E3, Strike a match, Seal it (`s2-dov`). A match burns at E3 inside the line.

**6.4** Narrator: "Three more warehouses burn."
- Screen: Table `s2-wave1`, `s2-wave2`.

**6.5** Narrator: "Ana now claims C3, for six coins. And Dov claims eight."
- Screen: `s2-envelope0` (Ana, C3, 6) and `s2-envelope3` (Dov, E4, 8).

**6.6** Narrator: "But Ben’s phone knows who struck the match."
- Screen: Ben’s phone `s2-hearing`: opens the papers. Ring on the guard’s report; the same on a large card.

**6.7** Ben: "Dov, it was you. My guard saw everything."
- Screen: Ben and Dov, speech bubble.

**6.8** Dov: "Your guard drinks! It was Ana!"
- Screen: Speech bubble.

**6.9** Narrator: "Guilty! Dov’s unpaid claims are torn up, and Dov pays each accuser two coins."
- Screen: Table `s2-truth`: GUILTY, the claim E4 torn up, Dov from 8 to 2.

## 7. Can it burn without a match? (example)

**7.1** Ana: "Ben, E5 has two kegs. Shall we each add one?"
- Screen: Ana and Ben, speech bubble.

**7.2** Ben: "Two, three, four. What a terrible accident."
- Screen: Speech bubble.

**7.3** Narrator: "So each secretly adds a keg. Now there are four."
- Screen: Table `s3-deliveries`, close: two kegs roll into E5. Ring: 4.

**7.4** Narrator: "Bang!"
- Screen: `s3-origins`, `s3-wave1`, `s3-wave2`.

**7.5** Narrator: "No match, so nobody is guilty. No vote, and every claim is paid."
- Screen: Close on `s3-paid`: No match was struck. Ana +7, Ben +8.

## 8. How it ends

**8.1** Narrator: "After night five, the harbour confesses. Every match you got away with pays five coins."
- Screen: Table `conf-orders`, close: who did what on night 1. Then `conf-stamp-gotAway`: Ana, +5 coins.

**8.2** Narrator: "Then the stashes open. Ana’s still stands: ten coins!"
- Screen: `chest0`, then `open0`: Ana’s stash is gold, 57 becomes 67.

**8.3** Narrator: "But Cleo’s has burnt. Nothing!"
- Screen: `chest2`, then `open2`: ash. Cleo stays on 62.

**8.4** Narrator: "So Ana wins, by five coins."
- Screen: `end`: Ana 67, Cleo 62, Ben 53, Dov 33.

## 9. Remember three things

**9.1** Narrator: "One: burn what is insured, but not your stash."
- Screen: List, line 1.

**9.2** Narrator: "Two: claim now and look guilty, or wait and lose two coins."
- Screen: List, line 2.

**9.3** Narrator: "Three: wrong accusers pay. So be sure!"
- Screen: List, line 3.

**9.4** Narrator: "Good night, merchants. And mind the gunpowder!"
- Screen: The four merchants, all with halos.
