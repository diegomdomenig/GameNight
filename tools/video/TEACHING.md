# How a Game Night lesson teaches

One narrated video per game, 2 min 15 s to 3 min 30 s, watched by a family of four (aged 20 to 60) on the Mac just before they play. They have never seen the game. A family played one of these games and said: it looks great, but it is hard and confusing to understand at first, because the written rules are not that good. The video must cure exactly that: rules, aim, and example situations, shown rather than told.

The players in every lesson are Ana (seat 0, red circle), Ben (seat 1, blue square), Cleo (seat 2, yellow triangle) and Dov (seat 3, green diamond). Say "they" for all of them.

## Shape

1. **The aim** (15 to 25 s). What you are, what you want, how you win, in two or three short sentences. No numbers yet that do not matter.
2. **What you have** (15 to 25 s). The Mac is the shared table; your phone is secret. Name only the things needed for the first round.
3. **One round, step by step** (50 to 80 s). A real round with real people: what they say aloud, what they tap, what happens, who scores what and why. Introduce each rule at the moment it matters.
4. **Two or three situations** (50 to 70 s). Each starts with a title that is a question or a headline ("What if nobody turns up?"). Pick the ones a new player gets wrong or that show why the game is fun: the betrayal, the greedy mistake, the clever move. Always show the result in points or consequences.
5. **How it ends and who wins** (15 to 20 s).
6. **Remember three things** (10 to 15 s). The three sentences they need on the first turn. Last words: a warm send-off of a few words.

## Rules for the words

- Spoken language. Short sentences, one idea each, 6 to 16 words. Talk to "you". A friendly host at the table, a little dry wit, never silly, never hurried.
- Say the reason along with the rule ("so that nobody shares the same costume every time").
- Introduce a game word once, by showing the thing, then always use the same word: the one on the screen.
- Give an example with small numbers before, or instead of, a general formula. Do the sum aloud: "Three and two make five. The seam is six. It holds."
- Leave out what the screen tells you anyway when it happens, rare cases, tie-breaks and exact seconds. Teach at most about seven rules. Say "the Mac will tell you" when true.
- Every number and every claim must be true in `game.js` as it is now. meta.json and SPEC.json can be out of date.
- Other voices: let Ana, Ben, Cleo and Dov speak their table talk themselves, in short lines. It is the social heart of the game, so show bargaining, lying and accusing.
- Write for the ear: no brackets, slashes or symbols; numbers up to twenty as words.

## The example rounds are played through the real rules

`games/<slug>/lesson/plays.cjs` plays them, and the video shows the game's real table and phones from the snaps it takes. Methods are in `tools/video/plays.js`: `t.game(seed)`, `t.act(seat, action)`, `t.bot(seat)`, `t.until(test)`, `t.wait()` (let the timer run out), `t.edit(state => …)` (set up the situation you need: cards, scores, round number), `t.refused(…)`, `t.table()`, `t.phone(seat)`, `t.snap('label')`. Take a snap at every moment the video should show, including each step of a reveal. Check with `node tools/video/plays.js <slug>` and `node tools/video/plays.js <slug> <snap>`. After an edit the state must be one that could really happen, and all sums must come out of the rules.
