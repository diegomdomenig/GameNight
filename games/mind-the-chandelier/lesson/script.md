# Mind the Chandelier: the lesson

One whole game, seed 1165, played in `plays.cjs`. Every number comes out of the rules; nothing was edited.
Spoken words are in quotation marks after the speaker. A name in code type is a snap in `plays.cjs`; "table" is the Mac, "Ana's phone" is phone 0, Ben 1, Cleo 2, Dov 3. "Hold" means a finger held on the phone, which opens the secret card; lift it and the card closes.

## 1. The aim
On-screen title: **Sell. Insure. Smash.**

**1.1**
- Narrator: "You are four grand families without money."
- Screen: table `intro`, whole picture, then a slow push in on the four portraits.

**1.2**
- Narrator: "So you sell each other treasures. Half are forgeries."
- Screen: table `deal`. The four pieces stand in a row. Ring the line "Two are forgeries."

**1.3**
- Narrator: "A chandelier crashes down on somebody's treasure. The richest at the end wins."
- Screen: table `fall-crash-both` for a moment (the crash), then a simple picture: four purses, the fullest gets a crown.

## 2. What you have
On-screen title: **Your secret phone**

**2.1**
- Narrator: "The Mac is the auction room. Your phone is secret. Hold a finger on it for the truth."
- Screen: table `intro` on the left, Ana's phone `deal` on the right. A finger holds "Hold to see if it is real": the card opens (genuine). The finger lifts, it closes.

**2.2**
- Narrator: "You start with twenty coins."
- Screen: Ana's corner of table `intro`. Ring the 20. Small caption at the gravy boat: "One heirloom each, always genuine: 4".

## 3. Round one: the auction
On-screen title: **Would you buy this horse?**

**3.1**
- Narrator: "Each round, everyone sells one piece. Ben goes first."
- Screen: table `deal`, ring the first piece, then table `pitch-ben-sells-horse`: the crystal rocking horse on the stand.

**3.2**
- Narrator: "The estimate is twelve. If the horse is genuine, it pays twelve at the end. A forgery pays nothing."
- Screen: zoom on the plaque "Estimate 12". Drawing beside it: GENUINE = 12, FORGERY = 0.

**3.3**
- Narrator: "Only Ben knows which, and Ben may lie."
- Screen: Ben's phone `pitch-ben-sells-horse`, hold: FORGERY. Small label "Only Ben sees this".

**3.4**
- Ben: "The artist wept when he finished it. Loudly."
- Cleo: "Ben, it has human feet."
- Screen: table `pitch-ben-sells-horse`, speech bubbles from Ben's and Cleo's corners. Ring the feet.

**3.5**
- Narrator: "The others bid in secret. Ana bids the most, and pays Ben five."
- Screen: table `bid-horse-two-sealed` beside Ana's phone `bid-horse-two-sealed`: tap +5, tap "Bid 5". Then table `sold-horse-to-ana-5`; five coins fly to Ben. Ana 20 to 15, Ben 20 to 25.

**3.6**
- Narrator: "A letter tells Ana the truth. It is a forgery. Everyone watches Ana's face."
- Screen: table `letter-ana-sealed` beside Ana's phone `letter-ana-sealed`: tap "Open the letter". Then Ana's phone `letter-ana-open-forgery`: FORGERY.

**3.7**
- Ana: "Oh. How lovely."
- Screen: table `letter-ana-folded`, close on Ana's portrait.

**3.8**
- Narrator: "Three more sales. Cleo buys a birdcage."
- Screen: quick cuts, table `pitch-cleo-sells-bust`, `pitch-dov-sells-boot`, `pitch-ana-sells-birdcage`; then Cleo's shelf in table `insure-open`, ring the birdcage (6). Small tag on Cleo's riding boot (8): "also Cleo's".

## 4. Round one: the insurance
On-screen title: **Insure one piece**

**4.1**
- Narrator: "Next, secretly insure one piece you own, for free. Smashed this round? You get its full estimate, even for a forgery."
- Screen: table `insure-open`, then Ana's phone `insure-open`. Drawing: shield + smashed piece = full estimate.

**4.2**
- Narrator: "Ana insures the horse. Standing, it pays nothing. Smashed, twelve."
- Screen: Ana's phone `insure-open`, hold the rocking horse: ring "Survives to the end 0" and "Smashed, insured 12". Then tick it and tap "Insure the rocking horse"; phone `insure-ana-signed-horse`.

## 5. Round one: the chandelier
On-screen title: **Who gets smashed?**

**5.1**
- Narrator: "Everyone secretly nominates somebody else's piece. The two named most go under the chandelier."
- Screen: Ben's phone `nominate-open`: tap the birdcage, tap "Nominate the birdcage". Then table `draw-pins`: two pins on the horse, two on the birdcage.

**5.2**
- Narrator: "Ana's horse and Cleo's birdcage. Question the owners. They may lie."
- Screen: table `draw-placed`, ring left, then right. Then table `question-1`.

**5.3**
- Dov: "Did you insure it, Ana?"
- Ana: "Please, not my horse!"
- Narrator: "Ana is acting. Ana wants it smashed."
- Screen: table `question-1`, bubbles from Dov and Ana. On the last line Ana's phone `question-1`, hold: "Insured this round: yes. Smashed this round: 12."

**5.4**
- Cleo: "Please, not my birdcage!"
- Narrator: "Cleo means it."
- Screen: table `question-2`, bubble from Cleo. Then Cleo's phone `insure-cleo-signed-boot` for a moment ("You insured the riding boot"), and Cleo's phone `question-2`, hold the birdcage: "Insured this round: no. Smashed this round: 0."

**5.5**
- Narrator: "The other two, Ben and Dov, each secretly pull a rope. Same rope, one falls. Different ropes, both fall."
- Screen: table `ropes-open`, ring Ben and Dov between the pieces. Drawing: two hands on one rope, one crash; two hands on two ropes, two crashes.

**5.6**
- Narrator: "A rope pays you half the estimate, if the piece is genuine and not insured."
- Screen: Dov's phone `ropes-open`, ring "Pays you 6 if genuine and not insured, else 0". Drawing: GENUINE + no shield = half for the rope.

**5.7**
- Narrator: "Ben knows the horse is a forgery, and picks the birdcage. Dov believes Ana, and picks the horse."
- Screen: Ben's phone `ropes-open`, hold "You sold the rocking horse": FORGERY; then tap birdcage, "Smash the birdcage", phone `ropes-ben-pulled-birdcage`. Dov's phone `ropes-ben-pulled-birdcage`: tap rocking horse, "Smash the rocking horse".

**5.8**
- Narrator: "One each. Both fall."
- Screen: table `fall-counts-one-each` (1 and 1), `fall-hold` (silence), `fall-crash-both`. Leave a second for the crash.

**5.9**
- Narrator: "The horse: a forgery, but insured. Ana paid five and collects twelve. Dov gets nothing."
- Screen: table `wreck-1-truth`, `wreck-1-policy`, `wreck-1-pay`. Sum: 12 - 5 = +7 for Ana. Then "Dov 0".

**5.10**
- Narrator: "The birdcage: genuine, not insured. Half of six is three, for Ben. Cleo gets nothing."
- Screen: table `wreck-2-truth`, `wreck-2-policy`, `wreck-2-pay`. Sum: 6 / 2 = 3 for Ben, "Cleo 0". Ben's phone `wreck-2-pay`, purse held: 28 (25 + 3). The Mac never says who pulled; only the lesson does.

## 6. Situation one
On-screen title: **Should yours stand or fall?**

**6.1**
- Narrator: "A genuine piece? Keep it standing."
- Screen: drawing with three rows, filled in one at a time. Row 1: GENUINE, no shield: "Stand: full estimate. Smashed: 0."

**6.2**
- Narrator: "Genuine and insured? Safe either way."
- Screen: row 2: GENUINE with shield: full estimate both ways. Example beside it: Cleo's phone `insure-open`, hold the riding boot: 8, 8, 0; ring the two 8s.

**6.3**
- Narrator: "A forgery, insured? You want it smashed. So beg them not to."
- Screen: row 3: FORGERY with shield: "Stand: 0. Smashed: full estimate." Ana's horse beside it.

**6.4**
- Narrator: "Insurance lasts one round."
- Screen: table `round-1-end`, ring "All insurance ends now." The shields in the drawing fade.

## 7. Situation two
On-screen title: **Can you buy a friend?**

**7.1**
- Narrator: "Round two. Ben sells Dov a genuine lute, estimate ten."
- Screen: table `round-2-sold-lute-to-dov-5`, then Dov's phone `round-2-letter-dov-genuine`: GENUINE.

**7.2**
- Narrator: "Insuring a second piece now costs two coins. Dov insures only a swan."
- Screen: Dov's phone `round-2-insure-open`: tick the swan (estimate 12, free), ring "2 coins" beside the lute, tap "Insure the swan". Phone `round-2-insure-dov-swan-only`.

**7.3**
- Narrator: "The lute and Cleo's boot are in danger. Dov secretly sends Ben three coins to smash the boot."
- Screen: table `round-2-draw-placed`, then `round-2-question-dov`, ring "Ana and Ben pull the ropes". Dov's phone `round-2-question-dov`: Envelopes, to Ben, 3 coins, note "Smash the riding boot.", send. Ben's phone `round-2-envelope-dov-to-ben-3`, Envelopes held: from Dov, 3 coins, "Smash the riding boot." Last, table `round-2-question-cleo` with its ribbon "An envelope has changed hands."; caption "Whose? The Mac tells at the very end."

**7.4**
- Narrator: "Ben takes the coins, and smashes the lute anyway. So does Ana, so only the lute falls."
- Screen: Ben's phone `round-2-ropes-open`: tap the lute, "Smash the lute"; phone `round-2-ropes-ben-pulled-lute`. Table `round-2-fall-counts-two-none` (2 and 0), `round-2-fall-hold`, `round-2-fall-crash-lute`.

**7.5**
- Dov: "Ben! We had a deal!"
- Ben: "And I enjoyed it."
- Screen: table `round-2-wreck-truth`, bubbles from Dov and Ben.

**7.6**
- Narrator: "Genuine, not insured: five coins each. With the bribe, Ben makes eight. Dov gets nothing."
- Screen: table `round-2-wreck-policy`, `round-2-wreck-pay`. Sums: Ben 3 + 5 = 8, Ana 5. Dov: "insuring the lute: 2 coins" small, "it would have paid 10" large.

## 8. How it ends
On-screen title: **Who is the richest?**

**8.1**
- Narrator: "After three rounds, whatever still stands is tested. Dov's bust, a forgery: nothing. Dov's swan, genuine: twelve."
- Screen: table `value-bust-forgery` (the bust collapses, 0), then `value-swan-genuine` (+12 for Dov).

**8.2**
- Narrator: "Add your coins. Ben has thirty-four, plus sixteen in treasure. Fifty. The richest wins."
- Screen: table `purses`, then `results`. Sum: 34 + 16 = 50. The others: Ana 46, Cleo 34, Dov 29.

## 9. Remember three things
On-screen title: **Remember three things**

**9.1**
- Narrator: "One. Each round, two of the four are forgeries."
- Screen: line 1 appears, with four pieces, two of them stamped FORGERY.

**9.2**
- Narrator: "Two. Insure a treasure you would miss, or a forgery you want smashed."
- Screen: line 2 appears, with the shield.

**9.3**
- Narrator: "Three. Smash what is genuine and not insured."
- Screen: line 3 appears, with the rope and "half".

**9.4**
- Narrator: "Good luck. Mind the chandelier."
- Screen: table `intro`, the title under the swinging chandelier.
