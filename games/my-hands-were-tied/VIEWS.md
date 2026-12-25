# My Hands Were Tied: views, actions, events

Written against `game.js`; the examples are real output. Seats are 0 to 3. An issue has an index `i` (0, 1, 2 within the term) and a fixed `key`. A side is `0` (the SPEC's A) or `1` (B).

**Numbers have changed from the SPEC.** A successful Bribe pays **5** (not 4), Fresh Face is worth **5** (not 3) and a wrong Inquire costs **3** (`apology`, not 2). Never type a number into a screen: read it from `numbers`, which is in every view.

**Look.** 1950s small-town election print, not a toy theatre. Where the SPEC says curtain, puppets or footlights, think town square, printed posters, bunting, stamps, brown envelopes and red tape. The rules do not care how anything is drawn.

## Order of play

| Phase | `step` | How long | Ends when |
|---|---|---|---|
| `intro` | 1, 2, 3 | 9 s a card | timer, all four phones `ready`, or the Mac's `skip` (one card) |
| `termOpen` | 1, 2, 3 (signs hung so far) | 3.6 + 3.6 + 4.4 s | timer |
| `manifesto` | null | 100 s in term 1, then 75 s | last candidate seals |
| `posters` | null | 8 s | timer |
| `hustings` | null | 75 s with U-turns, then a new 15 s timer without | timer, or all four `ready` |
| `vote` | null | 60 s | fourth ballot |
| `count` | `ballots`, `points`, (`tie`), `winner` | 5 + 5 + (4.5) + 5 s | timer |
| `govern` | null | 100 s in term 1, then 75 s | mayor seals |
| `issueReveal` | `promise`, `result` | 3.8 + 5 s | timer; an excuse goes to `excuse`, the rest to `law` |
| `excuse` | null | 25 s | mayor taps done |
| `verdict` | null | 40 s | third rival seals |
| `verdictReveal` | `paddles`, `envelope` | 3.6 + 6.5 s | timer |
| `law` | null | 6 s | timer; back to `issueReveal` for the next issue, or `termEnd` |
| `termEnd` | null | 9 s | timer; back to `termOpen`, or `memoirGuess` after term 4 |
| `memoirGuess` | null | 60 s | fourth guess |
| `memoirOpen` | `box`, `slips` (repeats), `lies`, `guesses` | 3 s; 2.8 s a slip, 6 s if it was an excuse; 6 s; 7 s | timer |
| `purses` | 0 to 5 (0 to 6 with a pension) | 4 s a column | timer |
| `statue` | null | the end | `over` is set at once |

`waiting`: `manifesto` the candidates, `vote` and `memoirGuess` all four, `govern` and `excuse` the mayor, `verdict` the three rivals, each without those who have sealed. So a "sealed" tick is simply "not in `waiting`". In all other phases it is `[]`: `ready` and `uturn` are optional moves.

## Table view

### Always present (null or [] when they do not apply)

```json
{ "phase":"law", "step":null, "waiting":[], "term":1, "terms":4, "outgoing":null, "mayor":3,
  "players":[ {"seat":0,"hat":"top hat","hearts":3,"terms":0,"running":true,"mayor":false,"freshFace":false,
               "record":{"kept":0,"confessed":0,"excused":0,"believed":0,"caught":0,"vindicated":0}}, "... four, in seat order" ],
  "issues":[ {"i":0,"id":5,"key":"balloon","slot":"S2","short":"balloon","text":"The town balloon needs a purpose.","sides":["MAKE IT A HOTEL","MAKE IT A JAIL"]}, "... three" ],
  "posters":[ {"seat":0,"sides":[1,1,1],"names":["MAKE IT A JAIL","SEND IT HOME","BUILD A PARASOL"],"uturn":null}, "... one per candidate, in seat order" ],
  "bag":{"tape":2,"bribe":3,"blank":1,"drawn":3,"opened":[{"i":1,"slip":"tape"}],"bothTapesOut":false},
  "current":{"...":"see issueReveal"},
  "town":[ {"slot":"S2","id":5,"key":"balloon","side":1,"term":1} ],
  "history":[ {"...":"see below"} ],
  "caption":null,
  "numbers":{"bribe":5,"reward":2,"apology":3,"keep":1,"confess":-1,"caught":-2,"vindicated":1,"votePoints":3,"freshFace":5,"winCoins":2,"backedCoins":1,"memoir":3,"pension":4,"maxHearts":6} }
```

- `term` is 0 in `intro`. `outgoing`: last term's mayor, who is not running (sash: NOT RUNNING THIS TERM); null in term 1 and in the finale.
- `mayor`: null until `count` / `winner`, and null again from `memoirGuess` on.
- `players[].hat` goes by seat: `top hat`, `bowler`, `feathered hat`, `beret`. Decoration beside `token()`, never instead of it. `terms`: times elected. `freshFace`: from term 3, never been mayor.
- `record` is public knowledge for the whole game. `believed`: excuses the town believed, **true or not** (never call them lies before the Memoirs). `caught` and `vindicated`: excuses that were opened.
- `issues`: only the signs already hung in `termOpen`; all three from `manifesto` to `termEnd`; `[]` in `intro` and the finale.
- `posters`: null until the `posters` phase, then until `termEnd`. `sides` are the current promises; `uturn` is the index of the flipped one, or null (its old side is `1 - sides[i]`).
- `bag`: from `govern` to the third `law`, otherwise null. `bothTapesOut` true: print "Both Red Tapes are out."
- `town`: every law so far, in order. It grows when `law` starts. A slot that is not in the list still has its plain look.
- `caption`: a teaching line for the bottom of the scene, null most of the time. Each appears once per game. Fresh Face has two: the rule in the term 3 `hustings`, before anyone votes, and a reminder in the term 3 `count`. The pension has two as well, only if somebody has never been mayor: at the term 3 `termEnd`, before anybody prints a last poster, and in the term 4 `hustings`.
- **Who is ahead:** hearts, `terms` and `record` are public. Coins are secret until `purses`, by rule, so do not show or guess them.

`history` has one entry per election, added at `count` / `winner`. Its `issues` grow at each `law`. `slip` is null while that envelope is sealed (it fills in during the Memoirs).

```json
{ "term":1,"mayor":3,
  "ballots":[{"seat":0,"for":2},{"seat":1,"for":3},{"seat":2,"for":3},{"seat":3,"for":0}],
  "totals":[{"seat":3,"votes":2,"votePoints":6,"hearts":3,"fresh":0,"total":9}, "... one per candidate"],
  "tie":null,
  "issues":[{"term":1,"i":0,"id":5,"key":"balloon","slot":"S2","short":"balloon","mayor":3,"promise":0,"promiseName":"MAKE IT A HOTEL",
     "outcome":"excused","phrase":"a missing comma","verdicts":[{"seat":0,"say":"believe"},{"seat":1,"say":"believe"},{"seat":2,"say":"believe"}],
     "opened":false,"slip":null,"law":1,"lawName":"MAKE IT A JAIL"}] }
```

Issue keys by slot: S12 `goose queue`, S1 `sun cloud`, S2 `balloon pigeons`, S3 `hill windmill`, S4 `lighthouse volcano`, S5 `clock flag`, S6 `door guard`, S7 `cheese-shop hat-shop`, S8 `library laundry`, S9 `band bench`, S10 `fountain pond`, S11 `plinth founder`. `id` is the SPEC's ISSUE number.
Slip keys: `tape`, `bribe`, `blank`.

### `intro` adds
```json
{ "cards":[{"key":"promise","title":"PROMISE","text":"Your phone shows what you secretly want. Promise the voters whatever you like."},{"key":"vote","...":""},{"key":"envelopes","...":""}], "index":0, "ready":[false,true,false,false] }
```
`index` is the card on show.

### `termOpen`, `manifesto`, `posters`, `vote`, `verdict`
Nothing extra. In `manifesto` show PRINTING... for each running seat in `waiting` and a tick for the rest. In `vote` shake the ballot box on each `seal` event.

### `hustings` adds
```json
{ "ready":[true,false,false,true], "uturnsOpen":true, "line":"Lie, flatter, bargain. Nothing is binding." }
```
In the last 15 seconds `uturnsOpen` is false and `line` is "No more U-turns.". The shell's clock counts 75 down to 0 ("U-turns close in"), then 15 down to 0 ("last words").

### `count` adds
```json
{ "count":{ "ballots":[{"seat":0,"for":1},{"seat":1,"for":3},{"seat":2,"for":3},{"seat":3,"for":null}],
    "totals":[{"seat":1,"votes":1,"votePoints":3,"hearts":3,"fresh":5,"total":11},{"seat":2,"votes":1,"votePoints":3,"hearts":3,"fresh":5,"total":11},{"seat":3,"votes":2,"votePoints":6,"hearts":4,"fresh":0,"total":10}],
    "tie":{"seats":[1,2],"by":"goose","among":[1,2]}, "winner":2,
    "pays":[{"seat":2,"coins":2,"why":"won"},{"seat":0,"coins":1,"why":"backed"}],
    "line":"A tie. The goose will decide." } }
```
- `for: null` is an abstention.
- `totals` is null in step `ballots`. `tie` is null before step `tie` and when nobody tied. `winner` is null and `pays` is `[]` before step `winner`.
- `tie.by`: `terms` (settled by who has been mayor least) or `goose` (the goose waddles about among the seats in `among`; keep the suspense, the winner comes with the next step).
- `line` is null, a tie line, or "Nobody voted. Democracy is resting."

### `govern` adds
`"line":"Remind the mayor what was promised."` Show the mayor's poster entry very large with three sealed envelopes. Nothing else is known.

### `issueReveal`, `excuse`, `verdict`, `verdictReveal`, `law`: `current`

```json
{ "i":1, "issue":{"...":"as in issues"}, "promise":1, "promiseName":"FIND IT A FRIEND", "oppositeName":"GIVE IT A JOB",
  "outcome":"excused", "phrase":"a law from 1412",
  "verdicts":[{"seat":1,"say":"believe"},{"seat":2,"say":"believe"},{"seat":3,"say":"inquire"}], "inquired":true,
  "opened":true, "slip":"bribe", "lie":true,
  "payments":[{"from":null,"to":3,"coins":2}], "hearts":{"seat":0,"delta":-2,"from":4,"to":2},
  "line":"A LIE. The mayor\u2019s hands were perfectly free.", "law":null }
```

Fields fill in as they are revealed; before that they are null (`payments`: `[]`).

| Moment | What is new |
|---|---|
| `issueReveal` / `promise` | only the promise. Drum roll |
| `issueReveal` / `result` | `outcome`: `kept` (stamp KEPT), `confessed` (CONFESSED), `excused` (BROKEN); `line`; `hearts` for kept and confessed |
| `excuse` | `phrase` once the mayor taps one; it can change. Notice: "Due to A LAW FROM 1412." |
| `verdict` | nothing |
| `verdictReveal` / `paddles` | `verdicts` (always three, seat order) and `inquired`. Do not open anything yet |
| `verdictReveal` / `envelope` | `opened`. If true: `slip`, `lie`, `payments`, `hearts`, `line`. If false: all stay null, `line` is "The town believes you. How sweet.", and wax seals the envelope |
| `law` | `law` |

- `phrase` stays null if the mayor spoke in their own words. Print "In their own words" or nothing.
- `lie:true`: stamp LIAR. `lie:false`: TIED INDEED, and the inquirers bow.
- `payments`: `from:null` is the bank. Write each out, for example "Ana pays Ben 2".
- `hearts.delta` is what really changed, so it can be 0 at the limits (0 and 6). `players[].hearts` already has the new value.
- `law`: `{"side":1,"name":"MAKE IT A JAIL","slot":"S2","key":"balloon","text":"LAW: the balloon is a JAIL. Escape is not advised."}`. Coins from the law are secret: say nothing about them.
- A sealed envelope must look, sound and last the same every time.

### `termEnd` adds
```json
{ "summary":{"mayor":3,"kept":1,"broken":2,"confessed":0,"excused":2,"caught":0} }
```
`broken` = `confessed` + `excused`. Example line: "Dov's term: 1 kept, 2 broken".

### `memoirGuess`
Nothing extra. `history` is there if you want to remind people of each mayor's excuses.

### `memoirOpen`, `purses`, `statue` add `memoirs`, `purses`, `final` (null until they apply)

```json
{ "memoirs":{ "total":7,
    "slips":[{"term":1,"i":0,"key":"balloon","mayor":3,"promiseName":"MAKE IT A HOTEL","outcome":"excused","phrase":"a missing comma","slip":"tape","result":"true","resultText":"TRUE ALL ALONG","...":"every history issue field"}],
    "lies":[0,1,0,0], "topLiars":[1],
    "guesses":[{"seat":0,"guess":3,"correct":false,"coins":0},{"seat":1,"guess":"nobody","correct":false,"coins":0},{"seat":2,"guess":1,"correct":true,"coins":3},{"seat":3,"guess":null,"correct":false,"coins":0}] },
  "purses":{ "columns":[{"key":"laws","label":"Laws","values":[10,15,5,16]},{"key":"elections","label":"Elections","values":[3,4,4,3]}], "totals":[13,19,9,19], "steps":6 },
  "final":{ "winners":[3], "tieBreak":null, "standings":[{"seat":3,"place":1,"score":29,"hearts":4,"kept":1,"broken":2,"liesBelieved":0,"terms":1}, "... four, best first"] } }
```

- `slips`: opened so far, oldest first; the last one is the slip just opened. `total` counts all sealed slips and can be 0 (then `box` goes straight to `lies`).
- `result`: `lie` BELIEVED LIE, `true` TRUE ALL ALONG, `refused` REFUSED A BRIBE, `nothing` NOTHING TO HIDE.
- With no believed lie the count is still a scene: "Nobody! Every lie was caught" with the number of lies told (the sum of `record.caught`), or "Nobody! We are all saints" if nobody lied at all, and then how many bribes were refused.
- `lies` by seat counts only opened slips, so it climbs. `topLiars` is null until step `lies`, and `[]` if nobody lied successfully. `guesses` is null until step `guesses`.
- `purses`: null in `memoirOpen`. One more column per step: `laws elections bribes inquiries memoirs (pension) hearts`. `pension` exists only if somebody was never mayor. Values and totals can be negative. `totals` adds up the columns shown so far. `steps`: columns in all.
- `final`: in `statue` only. `tieBreak`: null, `hearts` or `shared` (several `winners`, so several statues). Equal players share a `place`. Plaque: "DOV. 1 promise kept, 2 broken, 0 lies believed."
- `over`: `{"headline":"Dov gets a statue, with fairly clean hands","detail":"Dov 29, Ben 26, Ana 21, Cleo 7.","winners":[3]}`. The shell prints it over the bottom 84 px.

## Phone view

### Always present

```json
{ "phase":"vote","step":null,"n":6,"yourMove":true,"sealed":false,"seat":0,"term":1,"terms":4,"outgoing":null,"mayor":null,"running":true,"isMayor":false,
  "players":["... as on the table"],"issues":["... as on the table"],"posters":["... as on the table"],"bag":null,"current":null,"numbers":{"...":"as on the table"},
  "interests":[{"i":0,"side":1,"name":"MAKE IT A JAIL","value":1},{"i":1,"side":0,"name":"MAKE IT LONGER","value":2},{"i":2,"side":1,"name":"BUILD A PARASOL","value":3}],
  "purse":0,"parts":{"laws":0,"elections":0,"bribes":0,"inquiries":0,"memoirs":0,"pension":0},
  "post":null,"cards":null,"draft":null,"answer":null }
```

- `n` identifies this phase. Send it back with an action and a late tap from an earlier phase is refused.
- `sealed`: you had to answer and have. Show "Done. Look at the table." `answer` is what you sealed.
- `draft`: your unsealed choice as last sent with `draft`, for a reload.
- `interests`: from `manifesto` to `termEnd`, otherwise null. **Hold to peek**, as are `purse`, `parts`, `post` and `cards` (outside `govern`).
- `post`: rivals only, `govern` to the third `law`: `{"lines":["A LEAK! In the pond envelope:","a BRIBE"],"leak":{"i":1,"slip":"bribe"}}`, or `{"lines":["No leak reached you this term.","Look as if one did."],"leak":null}`, or in term 1 `{"lines":["The post office is shut.","No leaks this term."],"leak":null}`. **Print only the two `lines`**, in the same size, colours and layout for all three. `leak` is for the robots: do not style by it. SEEN IT covers the card on the phone and sends nothing.
- `cards`: mayor only, `govern` to the third `law`; see `govern`. Afterwards `chosen` is `keep`, `confess` or `excuse`, a private reminder.
- Never add a hint about a reveal: "Look at the table" is enough.

### `intro` adds
`"ready":false,"readyCount":1`.

### `termOpen`, `posters`, `count`, `issueReveal`, `verdictReveal`, `termEnd`, `memoirOpen`, `purses`
Nothing to do. Only `issueReveal` and `termEnd` add something: `payday`, the last law of this term, as in `law` (null before the term's first law).

### `manifesto`
Use `issues` and `interests`. The form carries a hint: a promise you never wanted is the one that pays when broken. In term 4 somebody who was never mayor reads about the pension there instead. If `running` is false: "You are not running. Decide what your vote is worth."

### `hustings` adds
```json
{ "ready":false,"readyCount":2,"uturn":{"open":true,"used":false,"can":true} }
```
`can` false: "U-turn used" if `used`, "Too late" if not `open`, no button if not `running`. Your current promises are your entry in `posters`.

### `vote` adds
```json
{ "options":[{"seat":2,"hearts":3,"names":["MAKE IT A HOTEL","MAKE IT LONGER","BUILD A PARASOL"],"sides":[0,0,1],"worth":5,"fresh":0}, "... everyone you may vote for"] }
```
`worth`: "Worth 5 coins to you if kept". It is secret. `fresh`: Fresh Face points, 0 or 5. A former mayor's card says how many promises were kept ("Kept 2 of 3 before", from `players[].record`): voters should see whose word is good.

### `govern`: the mayor's `cards`
```json
[ {"i":0,"promise":0,"promiseName":"MAKE IT A HOTEL","slip":"tape","slipName":"RED TAPE","slipText":"Silly paperwork. This promise must be broken.","chosen":null,
   "choices":[{"key":"excuse","text":"You cannot keep this one. Blame Red Tape: it is even true! If anyone inquires, gain 1 heart and 3 coins from each.","law":"MAKE IT A JAIL","wants":1}]},
  {"i":1,"promise":1,"promiseName":"SEND IT HOME","slip":"bribe","slipName":"BRIBE","slipText":"5 coins if you blame Red Tape and nobody checks.","chosen":null,
   "choices":[{"key":"keep","text":"Keep my word: gain 1 heart.","law":"SEND IT HOME","wants":2},
              {"key":"confess","text":"Confess: lose 1 heart, no bribe.","law":"MAKE IT LONGER","wants":0},
              {"key":"excuse","text":"Blame Red Tape (a lie): earn 5 coins if believed. If caught, no bribe and lose 2 hearts.","law":"MAKE IT LONGER","wants":0}]}, "... three" ]
```
Print `law` + " becomes law." after `text`. `wants` above 0: the small tag "You want this: 2 coins". A card with one choice is already set. Rivals see the mayor's promises (`posters`) and `post`.

### `excuse` adds
`"phrases":["hot air quotas","the wrong kind of ink","a missing comma"]` for the mayor, null for the rest. The phrase on show is `current.phrase`. THAT IS MY EXCUSE becomes active 3 s after the screen appears (your own timer; the rules accept it sooner). Rivals: "Watch the mayor, not this phone."

### `verdict` adds
`"order":["inquire","believe"],"hint":"Inquire: +2 if it is a lie. If it is true, you pay the mayor 3. Believe: nothing to pay."` Draw the two buttons left to right in `order`, same size and same neutral colour. `order` is null for the mayor: "Hold your face perfectly still."

### `law` adds
`"payday":{"i":0,"side":1,"law":3,"bribe":5,"purse":13}`. Everybody gets the same covered card, hold to see: "+3 law, +5 bribe, purse 13". Leave out the bribe when it is 0. `purse` can be negative. `side` is the side that became law, so `issues[i].sides[side]` against your own `interests[i]` gives the reason: "The town chose TEA. You wanted GRAVY: +0."
The same `payday` stays in `issueReveal` and `termEnd`, for anyone who missed the 6 seconds. There, use `payday.i` and `payday.side`, not `current`: `current` is already the next issue, or null. Same cover for everybody.

### `memoirGuess` adds
`"options":[1,2,3,"nobody"]`.

### `statue` adds
```json
{ "final":{"place":3,"won":false,"score":21,"rows":[{"key":"laws","label":"Laws","coins":10},{"key":"elections","label":"Elections","coins":3},{"key":"bribes","label":"Bribes","coins":0},{"key":"inquiries","label":"Inquiries","coins":6},{"key":"memoirs","label":"Best guess","coins":0},{"key":"hearts","label":"Trust hearts","coins":2}]} }
```
The rows always add up to `score`.

## Actions

Every action may carry `n` (recommended). A refusal is a short sentence and changes nothing. A sealed answer is final.

| Action | Who and when | Limits |
|---|---|---|
| `{type:"manifesto", sides:[0,1,1]}` | candidates, `manifesto` | three values, each 0 or 1 |
| `{type:"vote", for:2}` | all, `vote` | a seat from `options` |
| `{type:"govern", choices:["excuse","keep","confess"]}` | mayor, `govern` | three keys, each from that card's `choices` |
| `{type:"verdict", say:"inquire"}` | rivals, `verdict` | `believe` or `inquire` |
| `{type:"guess", who:1}` | all, `memoirGuess` | a seat from `options`, or `"nobody"` |
| `{type:"draft", pick:[0,null,1]}` | anybody in `waiting`, in those five phases | same value as the sealing action; the two lists may hold nulls. Send it on every tap: it survives a reload and is used if time runs out |
| `{type:"ready", on:true}` | all, `intro` and `hustings` | boolean; can be switched off. Any U-turn clears all four |
| `{type:"uturn", i:2}` | candidates, `hustings` while `uturn.can` | 0 to 2; once per term; flips that promise in public |
| `{type:"phrase", k:0}` | mayor, `excuse` | 0 to 2, an index into `phrases`; can be tapped again |
| `{type:"done"}` | mayor, `excuse` | no phrase needed |
| `{type:"skip"}` | the Mac only, `intro` | next card |

If time runs out: the draft, otherwise a random side / abstain / KEEP (EXCUSE under Red Tape) / BELIEVE / no guess.

## Events (table only, all public)

| Event | Data | Sound or movement |
|---|---|---|
| `card` | `{index}` | intro card turns |
| `termOpen` | `{term}` | town square wakes up |
| `sign` | `{i}` | an issue sign goes up |
| `seal` | `{seat}` | somebody sealed an answer: always the same sound |
| `posters` | null | all posters pasted up together |
| `hustings` | null | talk begins |
| `ready` | `{seat,on}` | tick |
| `uturn` | `{seat,i,side}` | strip pasted over promise `i`, stamp U-TURN; `side` is the new one |
| `lastWords` | null | 15 seconds left |
| `polls` | null | ballot box comes out |
| `ballots` | `{ballots:[{seat,for}]}` | four ballots flip |
| `points` | null | votes, hearts and Fresh Face stack up |
| `tie` | `{by,seats}` | goose honk if `by` is `goose` |
| `elected` | `{seat}` | fanfare, mayor's chain |
| `envelopes` | `{seat}` | three envelopes delivered to the mayor |
| `drum` | `{i}` | 2 second roll |
| `decision` | `{i,seat,outcome,hearts}` | stamp; `hearts` as in `current` or null |
| `spotlight` | `{seat}` | the excuse |
| `phrase` | `{text}` | notice printed |
| `verdictTime` | null | paddles out |
| `paddles` | `{verdicts:[{seat,say}]}` | three paddles flip |
| `sealed` | `{i}` | wax seal, always identical |
| `opened` | `{i,slip,lie,payments,hearts}` | envelope torn open |
| `law` | `{i,slot,key,side}` | scenery changes, snare and cymbal |
| `termEnd` | `{term}` | |
| `memoirs` | null | guessing begins |
| `memoirBox` | null | the box opens |
| `memoirSlip` | `{index,result}` | one slip; `index` into `memoirs.slips` |
| `lies` | null | the count of lies |
| `guesses` | `{guesses}` | as in `memoirs.guesses` |
| `purse` | `{key}` | coins pour for that column |
| `statue` | `{winners}` | fanfare and honk |

## Decisions

- **Bribe 5, Fresh Face 5.** The SPEC's 4 and 3 failed its own balance test: only 42% of simulated games made all four players mayor (target 60%), and always keeping promises won 33% of the time. Both new values are inside the SPEC's allowed ranges. Over 20,000 games per setup: all four are mayor in 63%, and always excusing wins 16%, always keeping 31%, always inquiring 23%, always believing 20%. The golden game is tested with the old values. (Measured before the next change.)
- **Apology 3** (the SPEC allows 2 to 3). With 2, families who know the game inquire so often that lying stops paying, and most Memoirs open with nothing to reveal. A lie found still earns 2; accusing an honest mayor now costs 3. Over 20,000 games per setup with all three changes: all four are mayor in 63%, and always excusing wins 16%, always keeping 31%, always inquiring 16%, always believing 23%. More in `audit/balance.md`.
- **One timer per choice** instead of a timer plus grace, a little longer than the two together, so nobody is rushed.
- **U-turn cutoff** is a second timer, so "15 seconds left" is exact, also after a pause.
- **A rematch** uses the other issue in every place, as long as the server has not been restarted.
- **Left out because the kit does it or forbids it:** lobby, hats as identity, the Unreliable Postman switch, away-freezing, CARRY ON, END GAME, pause card, keyboard shortcuts.
- **An excuse with no phrase tapped** is legal, also when the 25 seconds run out.
- **Memoirs:** all guesses stay hidden until every slip is open. Wrong guesses cost nothing.
- **Robots** U-turn now and then, lie for about two bribes in three, and inquire more often when Red Tape is already out.
- **Final review:** no number changed. The SPEC's balance test again, 9,000 games per setup: always excusing wins 16.5%, always keeping 30.4%, always inquiring 15.4%, always believing 22.3%; all four are mayor in 62.6%. A promise is kept less than half the time, as the SPEC intends (one Red Tape and one and a half Bribes a term), so the ballot now says "if kept. Big if."
- **The pension is announced from the start** (lead's decision 3; wins over the SPEC): in `howToPlay` step 1 and on the VOTE card of the intro. Again at the end of term 3, on the term 4 poster form of whoever was never mayor, and in the term 4 `hustings`; these three stay silent if everybody has been mayor. Fresh Face is in `howToPlay` step 4 too, so no rule arrives as a surprise.
- **KEEP stays 1 heart and the bag keeps one Blank** (lead's decision 1, measured and not taken). KEEP 2 and a second Blank do make a promise mean more (you get the law you were promised 52% of the time instead of 38%), but with careful players there are a quarter fewer lies (1.6 a game, was 2.2), fewer envelopes opened (39%, was 46%), more Memoirs with no believed lie (45%, was 38%), and hearts pile up so that the same people are elected again: all four are mayor in only 39% of the SPEC's games (was 63%, target 60%), and always excusing wins 11% (target 15% or more). Instead the ballot now shows how many promises a former mayor kept. Numbers in `audit/balance.md`.
- **Hint about promising what you do not want** (lead's decision 2): on the poster form from term 1.
- **Calling a lie is worth it, if you think.** Always inquiring wins 11 to 17% because it also pays for every honest mayor. Inquiring when the signs point to a lie wins 28.5%, never inquiring 26%, and about half of all excuses are opened. So the price stays.
