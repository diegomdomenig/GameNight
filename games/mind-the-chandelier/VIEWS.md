# Mind the Chandelier: views, actions, events

Kept in step with `game.js`. Seats are 0 to 3, clockwise: 0 top left, 1 top right, 2 bottom right, 3 bottom left.
**Views never contain player names, only seats.** A truth is always the string `"genuine"` or `"forgery"` (both 7 letters), or `null` for "not for your eyes".

## Order of play

| Phase | Time | Ends when |
|---|---|---|
| `intro` | 14 s | timer, four `ready`, or Mac `next` |
| `deal` | 10 s | timer, or Mac `next` |
| `pitch` | 15 s | seller's `donePitch`, or timer |
| `bid` | gentle 20 s | three bids locked |
| `tie` | gentle 15 s | seller picks. Only if 2 or 3 share the highest bid above 0 |
| `sold` | 4 s | timer |
| `letter` | gentle 15 s, then open 4 s, folded 2 s | skipped when unsold. Then `pitch` for the next lot, or `insure` after the fourth |
| `insure` | gentle 25 s | everyone who owns something has signed |
| `nominate` | gentle 40 s | four nominations locked |
| `draw` | steps `pins` 3.5 s, `candle` 4.5 s (only if a tie matters), `placed` 3 s | timer |
| `question` | 30 s per owner; 45 s once if one player owns both; 10 s if the owner is a robot | owner's `rest`, or timer |
| `ropes` | gentle 20 s | all voters locked |
| `fall` | steps `counts` 3 s, `hold` 1.5 s, `crash` 3 s | timer |
| `wreckage` | per smashed piece: `truth` 4 s, `policy` 3.5 s, `pay` 4 s | timer |
| `roundEnd` | 14 s | timer, four `ready`, or Mac `next`. Then `deal`, or `valuation` after round 3 |
| `valuation` | 3.2 s per lot, 2.2 s per heirloom | timer |
| `awards` | `swindle` 6 s, `disaster` 6 s, `envelopes` 6 s + 1 s per envelope (at most 18 s) | timer, or Mac `next` (one step) |
| `purses` | 9 s | timer |
| `results` | the end | `over` is set as soon as it starts |

**Gentle phases.** `patience` is in every table view.
- `0`: normal. The candle burns down.
- `1`: time is up but nothing is forced. The candle gutters; name the seats in `waiting`. Lasts 30 s.
- `2`: the Mac shows a **Carry on** button, `api.act({type:'carryOn'})`. After another 20 s it happens by itself.

Carry on gives everybody in `waiting` the default: bid 0, a random tied buyer, the letter stays shut (the truth is under Pieces), the free policy on a random piece, a random nomination, a random rope.

**`waiting`**: `bid`, `insure`, `nominate`, `ropes`: seats that have not locked (seals for the others; who has locked is public). `tie`: the seller. `letter`: the buyer while sealed. Everywhere else `[]`, including `pitch` and `question`, where the seller or owner *may* end early.

## Pieces (used by table and phones)

```json
{"id":"L5","kind":"lot","name":"The Porcelain Swan with a Monocle","short":"swan","base":"swan",
 "material":"porcelain","tint":"#EDE6D6","extra":"monocle","extraKind":"ornament",
 "estimate":10,"round":2,"lot":1,"seller":2,"owner":0,"price":7,"unsold":false,
 "state":"standing","truth":null,"insured":null,"collapse":null}
{"id":"H0","kind":"heirloom","name":"Grandmother's Gravy Boat","short":"gravy boat","base":"gravyboat",
 "material":null,"tint":null,"extra":null,"extraKind":null,
 "estimate":4,"round":0,"lot":0,"seller":null,"owner":0,"price":null,"unsold":false,
 "state":"standing","truth":"genuine","insured":null,"collapse":null}
```

- `id`: `H0` to `H3` (heirloom of that seat), `L1` to `L12` in order of sale. Lots of later rounds are never sent.
- `state`: `lot` (this round, not sold yet, `owner` null), `standing`, `smashed`. An unsold piece has `unsold:true`, `owner` = `seller`, `price` null: "Unsold. Kept by ...".
- `truth`, `insured`, `collapse` are the PUBLIC knowledge: null until the wreckage or the valuation shows them. Heirlooms are publicly genuine from the start. `insured` is only ever public for smashed pieces. `collapse` (a revealed forgery only): `sawdust`, `springs`, `wool`, `deflate` (a rude but polite squeak). It is the `kind` of `wreck()` in art.js as it stands; a genuine piece uses `shards`. For `piece()` and `treasure()` pass `base`, `material`, `extra` as they are; for an heirloom pass the seat in its id (`H2` is seat 2).
- `base`: `swan teapot bust clock urn lute boot tureen elephant globe birdcage horse`, heirlooms `gravyboat trophy barometer pug`.
- `material`: `porcelain bronze jade marble walnut silver velvet amber pewter gilt terracotta crystal`.
- `extra`, kind `head`: `bishop goose admiral pug duchess trout uncle itself` ("a Smaller Version of Itself"). Kind `ornament`: `monocle antlers moustache wheels wings fez pearls feet`.
- Captions: "the " + `short`.

## Table view

### In every phase

```json
{"phase":"pitch","waiting":[],"patience":0,"next":false,"round":2,"rounds":3,
 "estates":[{"seat":0,"estate":"of Crumbling Manor","crest":"stag","pieces":["H0","L3"],"paper":14,"reckoned":27}, "... 4"],
 "pieces":["... every piece unveiled so far, heirlooms first, then L1, L2 ..."],
 "lots":["L5","L6","L7","L8"],"lot":"L5","turn":0,
 "history":[{"round":1,"lots":["L1","L2","L3","L4"],"pins":[{"piece":"L2","count":2},{"piece":"L1","count":1},{"piece":"L3","count":1}],
   "pulls":[{"piece":"L2","pulls":1},{"piece":"L1","pulls":1}],
   "fell":["... wreckage items, all fields filled, see below"],"envelopes":1}],
 "lastCall":null}
```

- `lastCall`: a line to show, or null in rounds 0 to 2. In round 3 it is "Last round: no envelopes once the ropes are pulled.", and from `fall` to the end "The last ropes are pulled. No more envelopes." Shown during `nominate`, `question` and `ropes` of round 3. The same line is in the phone's `envelopes.lastCall`.
- `next`: true when the Mac may show a Next button, `api.act({type:'next'})`. In the first second of a scene the press is refused (see Decisions).
- `round` is 0 in `intro`. `lots`: this round's four in selling order (`[]` in `intro`). `lot`: the one on the easel during `pitch`, `bid`, `tie`, `sold`, `letter`, else null. `turn`: 0 to 3 while selling, 4 afterwards (0 in `intro` and `deal`).
- `crest`: `stag key moth anchor`; estates `of Crumbling Manor`, `of Upper Debt`, `of Little Solvency`, `of Overdraft-on-Sea`. Decoration beside `token()`.
- `estates[].pieces`: standing pieces owned. `paper`: the sum of their estimates, "worth 14 on paper, if all is genuine". Forgeries inflate it, so it is a poor guide to who is ahead. `reckoned`: coins anybody could have counted (20 + sales - purchases + insurance paid out), "about 27 coins, as far as anyone knows". Use this for "who seems ahead". It leaves out second policies, rope money and envelopes, so it is not the true purse, which stays secret until `purses`; it can even be below 0 (show 0 then).
- `history`: finished rounds, oldest first; a round is added when its `roundEnd` starts. A piece's buyer, seller and price are on the piece.

### `intro`, `deal`, `pitch`
`intro` adds `"ready":[0,2]`. Four families, their heirlooms, 20 coins each.
`deal` adds `"forgeries":2,"first":3`: banner "Two of these are forgeries.", first seller seat 3.
`pitch` adds `"seller":2`.

### `bid`, `tie`, `sold`, `letter`
```json
bid    {"seller":2,"bidders":[3,0,1],"locked":[0]}
tie    {"seller":2,"tied":[0,3],"price":6}
sold   {"sale":{"piece":"L5","seller":2,"buyer":0,"price":7,"tied":false,"unsold":false}}
sold   {"sale":{"piece":"L5","seller":2,"buyer":null,"price":0,"tied":false,"unsold":true}}
letter {"sale":{"...":"as above"},"buyer":0,"stage":"sealed"}
```
`stage`: `sealed`, `open`, `folded`. Picture and sound must be the same for every letter. During `sold` the piece already belongs to its owner, so it can slide home.

### `insure`
`{"signers":[0,1,2,3],"locked":[1],"allowed":2,"premium":2}`. `signers`: seats that own something. `allowed`: 1 in round 1, else 2.

### `nominate`
`{"locked":[1,3]}`

### `draw`
```json
{"step":"candle","pins":[{"piece":"L6","count":2},{"piece":"H1","count":1},{"piece":"L8","count":1}],
 "tie":{"among":["H1","L8"],"places":1,"picks":["L8"]},"threat":[]}
```
`pins` most first. `tie` is null if no draw is needed, and null in step `pins` (then `needsCandle` says whether a candle comes). In `candle` let the flame settle on `picks`. `threat` is `[]` until `placed`, then `["L6","L8"]` = left, right. Also has `"needsCandle":true`.

### `question`
`{"threat":["L6","L8"],"session":{"index":0,"of":2,"owner":1,"pieces":["L6"]},"voters":[2,3]}`. `voters`: who will pull a rope next. With one owner for both: `of` 1 and two pieces.

### `ropes`
`{"threat":["L6","L8"],"voters":[2,3],"locked":[2],"single":false}`. `single`: one player owns both, so there are 3 voters and only the piece with most pulls falls. Otherwise two voters: agree = one falls, split = both.

### `fall`
`{"step":"counts","threat":["L6","L8"],"pulls":[1,1],"falling":["L6","L8"],"single":false}`. `pulls` left, right. `falling` is `[]` in `counts` and `hold`. Pieces turn `smashed` in `crash`.

### `wreckage`
```json
{"threat":["L6","L8"],"index":1,"of":2,"step":"policy","items":[
 {"piece":"L6","owner":1,"estimate":8,"truth":"genuine","collapse":null,"insured":false,"payment":{"to":"pullers","each":4,"pullers":1}},
 {"piece":"L8","owner":0,"estimate":12,"truth":"forgery","collapse":"springs","insured":true,"payment":null}]}
```
`items` holds what is shown so far; the current one is last, and is filled in step by step: `truth` (then `insured` null), `policy`, `pay`.
`payment`: `{"to":"owner","seat":0,"amount":12}`, `{"to":"pullers","each":4,"pullers":1}` (never say who), or `{"to":"nobody"}` (forged and uninsured).

### `roundEnd`
`{"ready":[1],"last":{...}}`: `last` is the newest `history` entry. `envelopes` is the count when the phase began; envelopes sent during `roundEnd` (rounds 1 and 2 only) are not counted aloud.

### `valuation`
`{"order":["H0","H2","L1"],"index":1,"tapped":[{"piece":"H0","owner":0,"truth":"genuine","worth":4,"collapse":null},{"...":"current one last"}],"worth":[4,0,0,0]}`
`order` is every surviving piece, lowest estimate first. `worth`: treasure value so far by seat, including the current one. For a forgery: "Sold to [owner] by [seller] for [price]." (or unsold).

### `awards`
```json
{"step":"envelopes","swindle":{"piece":"L3","seller":2,"buyer":0,"price":8,"round":1},
 "disaster":{"piece":"L1","owner":1,"amount":12,"round":1},
 "envelopes":[{"round":1,"when":"question","from":1,"to":2,"amount":2,"note":"Pull the other rope."}]}
```
Later awards are missing (undefined) until their step: `disaster` from step `disaster`, `envelopes` from step `envelopes`. `swindle: null`: "No swindles. How disappointing." `disaster: null`: "The insurers had a lovely evening." `envelopes: []`: "Not one envelope. Suspicious."

### `purses`, `results`
```json
{"purses":[{"seat":0,"coins":35,"treasures":10,"genuine":2,"total":45,"place":1}, "... by seat"],
 "winners":[0],"swindle":null,"disaster":null,"envelopes":[]}
```
`winners`, `swindle`, `disaster`, `envelopes` only in `results`. `purses` in the `purses` phase have no `place`. `genuine`: number of genuine standing pieces (first tie-break; after that a shared win). Equal players share a place.

## Phone view

### In every phase

```json
{"phase":"nominate","yourMove":true,"can":["nominate","envelope"],"patience":0,"round":1,"rounds":3,
 "estate":"of Upper Debt","crest":"key","coins":13,
 "waiting":[1,3],
 "owned":[{"...":"piece","truth":"forgery","unread":false,"insured":true,
   "consequence":"If it survives: 0. If it is smashed this round: you collect 12. You want it smashed. Beg them not to.",
   "ifInsured":"...","ifUninsured":"..."}],
 "sold":[{"...":"piece","truth":"genuine"}],
 "pieces":["... the same public list as the table"],
 "lots":["L1","L2","L3","L4"],"lot":null,"myLot":null,
 "ledger":[{"round":1,"why":"bought","amount":-7,"piece":"L1","seat":0}],
 "envelopes":{"open":true,"lastCall":null,"left":3,"max":3,"room":5,"limit":5,"notes":["Pull the other rope.","... 6, or 8 in question and ropes"],
   "received":[{"id":4,"round":1,"when":"pitch","from":2,"amount":2,"note":"With thanks."}],
   "sent":[{"id":2,"round":1,"when":"insure","to":0,"amount":0,"note":"No reason at all."}]}}
```

- `can`: every action type this seat may send right now, compulsory or not. **Use it to decide which buttons exist.**
- `coins`, `truth`, `insured`, `consequence`, `ledger`, `received`: SECRET. Show only while a finger is held down.
- `owned`: standing pieces you own, with the truth you know. `unread:true` (and `truth` null) while your letter is still sealed. `insured`: null before you sign this round, then true or false, null again from `roundEnd`. `consequence` fits the current state (null while unread; before you sign it is the uninsured one). `ifInsured` / `ifUninsured` help while choosing.
- `myLot`: the lot you still have to sell this round, `{"piece":"L2","order":2,"truth":"forgery","line":"..."}`, in every phase from `deal` until its hammer falls (so also while others sell, and during your own `bid` and `tie`), then null. SECRET. Show it under Pieces, held down: it tells you how many fakes are left among the others. After the sale the piece is in `sold`, or in `owned` if nobody bid.
- `sold`: everything you sold to others, still standing or smashed, with its truth. `sold` pieces' insurance is unknown to you.
- `ledger.why`: `sold bought premium insurance rope sent received`; `amount` signed; `piece` or `seat` null where not relevant. At `roundEnd`, filter on the current round for "what changed in your purse".
- `envelopes.open` is true in `pitch insure nominate question ropes roundEnd`, **except `roundEnd` of round 3**: after the last fall no envelope can be sent. `envelopes.lastCall`: the same line as on the table, for the envelope screen. `envelopes.left` counts envelopes, `envelopes.room` the coins they may still hold this round (of `limit`, 5). Ids only grow: compare with the last one seen for the "new" dot.

### Added per phase

| Phase | Fields |
|---|---|
| `intro` | `ready` (bool, yours) |
| `deal`, `pitch` | `seller` (`pitch` only), `selling` (bool: you are on now), `yourLot`: `{"piece":"L2","order":2,"truth":"forgery","line":"In the family since Tuesday."}`. In `deal` always your lot of this round; in `pitch` only when you are the seller, else null |
| `bid` | `role` `"bidder"` or `"seller"`, `max` (your coins), `locked` (your bid, or null; 0 is a bid!) |
| `tie` | `seller`, `tied`, `price` |
| `sold` | `sale` as on the table |
| `letter` | `buyer`, `stage`, `letter`: null for others; for the buyer `{"piece":"L1","price":7,"truth":null}`, with `truth` only while `stage` is `open` |
| `insure` | `allowed` (0 if you own nothing: "You own nothing. How freeing."; 1; or 2), `premium` 2, `locked` (list of ids, free one first, or null) |
| `nominate` | `targets` (ids), `locked` (id or null) |
| `draw` | `threat` (`[]` until `placed`) |
| `question` | `restWhen`: milliseconds left on the clock from which `rest` is allowed (20000, 35000 for one owner of both, 0 for a robot), `session` and `voters` as on the table, `role` `"owner"` or `"asker"`, `excuse` (owner, else null), `suggestion` (a question to ask, askers, else null) |
| `ropes` | `threat`, `single`, `role` `"voter"` or `"owner"`, `ropes` (voters; else `[]`): `[{"piece":"L2","owner":3,"pays":4,"truth":"genuine"},{"piece":"L1","owner":1,"pays":6,"truth":null}]` (truth only if you sold it, or an heirloom), `locked` (id or null) |
| `fall`, `wreckage`, `valuation`, `awards`, `purses` | nothing: "Eyes on the chandelier." Money arrives in `coins` only at the `pay` step |
| `roundEnd` | `ready` (bool), `pulled`: the id of the piece whose rope YOU pulled this round, null if you had no vote. SECRET, yours only |
| `results` | `final`: your own row of `purses` with `place`; `purses`; `winners` |

## Actions

| Action | Who, when | Limits |
|---|---|---|
| `{type:"ready"}` | any phone, `intro`, `roundEnd` | once |
| `{type:"donePitch"}` | seller, `pitch` | |
| `{type:"bid",amount:7}` | bidders, `bid` | whole number, 0 to your coins; locks |
| `{type:"chooseBuyer",seat:3}` | seller, `tie` | one of `tied` |
| `{type:"openLetter"}` | buyer, `letter` while `sealed` | |
| `{type:"insure",pieces:["L1"]}` or `["L1","H1"]` | owners, `insure` | 1 to `allowed` different pieces you own; the first is free, the second costs 2, taken at once; locks |
| `{type:"nominate",piece:"L2"}` | all, `nominate` | one of `targets`; locks |
| `{type:"rest"}` | the owner being questioned | refused during the first 10 s of a session (`TIME.restAfter`) |
| `{type:"pull",piece:"L2"}` | voters, `ropes` | one of the two; locks |
| `{type:"envelope",to:2,amount:3,note:0}` | any phone while `envelopes.open` | not yourself, 0 to your coins and at most `envelopes.room`, `note` is an index into `envelopes.notes`; 3 envelopes and 5 coins in all per round |
| `{type:"next"}` | Mac (seat -1) when `next` is true | refused in the first second of a scene (`TIME.nextAfter`) |
| `{type:"carryOn"}` | Mac (seat -1) when `patience` is 2 | |

Every lock is final: put a second tap on it. Choices before locking live on the phone only. If somebody has ticked a paid second policy, the envelope screen should remind them to keep 2 coins back.

## Events (table only, all public)

| Event | Data |
|---|---|
| `deal` | `{"round":1}` |
| `lot` | `{"piece":"L1","seller":0}` a pitch begins |
| `bidding` | `{"piece":"L1"}` |
| `sealed` | `{"seat":2,"what":"bid"}` (`bid`, `policy`, `nomination`, `rope`) |
| `gutter` | `{"seats":[1]}` a gentle timer ran out |
| `tie` | `{"tied":[0,3],"price":6}` |
| `hammer` | same as `sale` |
| `letter` | `{"stage":"sealed","buyer":0}` (also `open`, `folded`) |
| `insure`, `nominate`, `ropes` | null, the phase begins |
| `pins` | `{"pins":[...]}` |
| `candle` | `{"among":[...],"picks":[...]}` |
| `placed` | `{"threat":["L6","L8"]}` |
| `question` | `{"owner":1,"pieces":["L6"]}` |
| `counts` | `{"pulls":[1,1]}` |
| `hold` | null: silence |
| `crash` | `{"pieces":["L6","L8"]}` |
| `truth`, `policy`, `pay` | the current wreckage item |
| `roundEnd` | `{"round":1}` |
| `valued` | the current `tapped` item |
| `award` | `{"step":"swindle"}` |
| `purses`, `results` | null |
| `envelope` | `{"wait":5200}` |

**`envelope`: the table must wait `wait` ms (3 to 8 s) before showing "An envelope has changed hands." and rustling,** and still show it if the phase has changed meanwhile. Otherwise the ribbon points at whoever just tapped. Nothing else on the table changes when an envelope is sent.

## Decisions

- Lobby, rules, pause, rejoin and Play again belong to the shell. The Crooked Season variant is left out because the kit has no optional switches, so every round has exactly 2 forgeries.
- The spec wants gentle timers to wait for ever; the kit wants no freezes. So Carry on is offered 30 s after time is up and happens by itself 20 s later (it was 60; one absent person made a game last 49 minutes).
- Premiums are paid at the moment a player signs (EDITS).
- A nomination may name any standing piece of somebody else, heirlooms included. If only one piece was named (only possible when one player owns everything), the second is drawn from the other standing pieces.
- The deck, questions and excuses are dealt without looking at any truth. Suggestions that make no sense for public reasons are skipped (no "I paid good money for it" about an heirloom or an unsold piece).
- Envelopes sent in `roundEnd` belong to the round that just ended. In round 3 envelopes stop when the last ropes are pulled: by then nothing is left to bribe for, and a loser could hand over a whole purse and choose the winner. So a debt in round 3 must be paid before the fall.
- Reveals are a little slower than in the spec so that everybody can read them.
- **Notes 6 and 7** exist only in `question` and `ropes`: "Smash the swan." for the left piece and the right piece, as in `threat`. The SPEC's "Pull the other rope." names no rope, and rivals who wanted opposite things sent the same words. The six keep their numbers; in those two phases the phone offers the two new ones instead of notes 0 and 2, which make no sense there.
- **"I rest my case" works only after 10 seconds.** The SPEC lets the owner end a session early; without a minimum, two taps removed the liveliest minute of the round.
- Result headlines must be true: "A most profitable disaster" only for the winner of that award who also collected the most insurance (otherwise "Saved by the insurers"), "The finest collection still standing" only if nobody has more genuine treasure.
- Balance (final review): no constant was changed. Audit figures: the best simple habit, hunting the piece you sold as genuine, wins 34% against the house robots but 26% once the others do it too; never bidding wins 27% and 15%. All SPEC targets are met.
- **At most 5 coins in envelopes per player per round** (decision of the lead, measured). A loser could hand over a whole purse and choose the winner: done just before the last ropes, or already at the end of round 2, it changed the winner in most robot games. Five is enough for a bribe, since the best rope pays 6. The limit is the same in every round, because a limit in round 3 alone would leave the end of round 2 open, and one rule is easier to say. Figures in audit/balance.md, change 4.
- **A robot on trial** gets a session of exactly the 10 seconds after which a person could rest their case. Nobody waits for a robot, and the clock tells the truth from the start.
- **Next on the Mac** is refused in the first second of every scene, so a double click, or a click just after the fourth Ready, never skips a scene.
- Awards come before the purses, so that the winner is the last thing revealed.
