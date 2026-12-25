# The Cathedral of Saint Nobody: views, actions, events

Written against `game.js`. Every example is real output (`"..."` marks shortened lists).
Seats are 0 to 3. Ornaments are always a key `kind`: `bell gargoyle window saint organ goat` (names Bell, Gargoyle, Window, Saint statue, Organ, Goat; plurals bells, gargoyles, windows, saint statues, organs, goats). Say "saint statue", because every storey is also named after a saint. Use `players[seat]` from the kit for name, colour and shape.
Never write a rule number into a screen by hand: read it from `rules` (or `me.patron`, `limit`, `worth`), so that tuning cannot leave wrong text.

## Order of play

| Phase | How long | Who is `waiting` | Goes to |
|---|---|---|---|
| `patron` | up to 180 s | seats that have not tapped "I have read it" | `teach` |
| `teach` | up to 180 s | seats that have not tapped "Got it" | `round` (also by the Mac's `skip`) |
| `round` | 4 s | nobody | `haggle` |
| `haggle` | 60 s | the three bribers who are not final | `build` |
| `build` | up to 120 s | Master Builder | `storey` |
| `storey` | 5.5 s | nobody | `sacks` |
| `sacks` | up to 120 s | seats that have not sent | `reveal` |
| `reveal` | 2.2 s cloth, 4 sacks of 1.3 s, count 4.5 s (miracle 5.5 s) | nobody | `collapse`, `inspect`, an inquest, or the next `round` |
| `collapse` | 6 s | nobody | `rubble` |
| `rubble` | up to 90 s | Master Builder | `rubbleFall` |
| `rubbleFall` | 3.5 s | nobody | `inspect`, or the inquest if all four sent sand |
| `inspect` | up to 90 s | Master Builder | `declare` |
| `declare` | up to 90 s | Master Builder | `announce` |
| `announce` | 5 s | nobody | the inquest after a collapse or round 8, otherwise the next `round` |
| `inquestTeach` | up to 150 s, first inquest only | seats that have not tapped "Got it" | `talk` |
| `talk` | 60 s | seats that have not tapped "Enough talk" | `vote` |
| `vote` | up to 120 s | seats that have not voted | `verdict` |
| `verdict` | votes 4.5 s, ledger 3 s + 0.9 s a round, stamp 4.5 s, coins 4.5 s | nobody | the next `round`, or `payday` after round 8 |
| `noSand` | 5 s (after round 8, if the ledger is empty) | nobody | `payday` |
| `payday` | 14 steps, about 65 to 80 s in all | nobody | `portrait` |
| `portrait` | the end; `over` is set as it starts | nobody | |

`api.timeLeft()` gives the time left of whatever is running, including the long safety limits. Show a candle in `haggle` and `talk` only; the shell shows its own small countdown everywhere.

## Actions

| Action | Who, when | Limits |
|---|---|---|
| `{type:'ready'}` | any seat, once each, in `patron`, `teach`, `inquestTeach`, `talk` | the button is "I have read it", "Got it", "Got it", "Enough talk" |
| `{type:'setBribe', ornament:'goat', amount:2}` | not the Master Builder, `haggle` | on offer; whole number from 1 to the phone's `limit`; not identical to the current one. Replaces the old bribe, cancels "final" |
| `{type:'withdrawBribe'}` | not the Master Builder, `haggle` | needs a standing bribe. Cancels "final" |
| `{type:'offerFinal'}` | not the Master Builder, `haggle` | once; allowed with no bribe. All three end the haggling at once. A changed offer by the only one who is not done makes the others undone again, so that they can answer |
| `{type:'build', a:'goat', b:'window'}` | Master Builder, `build` | two different ornaments on offer |
| `{type:'sack', side:'left'}` | every seat once, `sacks` | `left` or `right`. Send the side, never the content. Final |
| `{type:'rubble', ornament:'bell'}` | Master Builder, `rubble` | one of the phone's `choices` |
| `{type:'inspect', player:2}` | Master Builder, `inspect` | another seat |
| `{type:'declare', says:'sand'}` | Master Builder, `declare` | `mortar` or `sand`; may be a lie |
| `{type:'vote', player:1}` | every seat once, `vote` | another seat |
| `{type:'skip'}` | the table only (`api.act`), optional | ends the current beat in any phase where nobody is waiting, and `teach` ("We know this game") |

A refusal is a short sentence for that phone only.

**Stale taps:** any action may also carry `phase`, the phase of the view its button was drawn from, for example `{type:'ready', phase:'patron'}`. If the game has moved on, the move is refused. Always send it with `ready` and `skip`: the same `ready` answers four different questions, so without it a double tap by the last reader of `patron` also skips `teach` for them, and one on the last "Got it" of `inquestTeach` counts as "Enough talk".

**If time runs out:** reading is marked as read; bribes stay as posted; the two ornaments with the highest bribe totals are built (ties at random); missing sacks are mortar; the rubble choice is random; a random player is inspected and the announcement is `nothing`; missing votes are abstentions.

## Table view

### In every phase

```json
{ "phase": "haggle",
  "waiting": [1],
  "round": 5,
  "rounds": 8,
  "master": 3,
  "rules": {"lovePay":4,"loatheCost":2,"whimPay":6,"maxBribe":4,"plaquePay":3,"sandPay":2,"miraclePay":2,"miracleRepair":2,"collapseAt":8,"cracksAfterCollapse":2,"guiltyFine":3,"wrongfulFine":2,"tiedFee":2},
  "cracks": 5,
  "collapseAt": 8,
  "collapses": 0,
  "miracles": 1,
  "leanDir": 1,
  "storeys": [
    {"round":1,"name":"The Upstairs Crypt of Saint Norbert the Twice-Buried","wall":1,"ornaments":[{"kind":"saint","standing":true,"donors":[2]},{"kind":"goat","standing":true,"donors":[]}],"sand":0,"falling":false},
    "...",
    {"round":4,"name":"The Balcony of Saint Ermintrude the Unavailable","wall":0,"ornaments":[{"kind":"goat","standing":true,"donors":[1,3]},{"kind":"bell","standing":true,"donors":[]}],"sand":2,"falling":false} ],
  "players": [
    {"seat":0,"master":false,"done":true,"note":null,"provenSand":0,"condemned":0},
    {"seat":1,"master":false,"done":false,"note":{"round":4,"by":2,"says":"sand"},"provenSand":0,"condemned":0},
    {"seat":2,"master":false,"done":true,"note":{"round":3,"by":1,"says":"mortar"},"provenSand":0,"condemned":0},
    {"seat":3,"master":true,"done":true,"note":null,"provenSand":0,"condemned":0} ],
  "history": [
    "...",
    {"round":4,"master":2,"offer":["goat","organ","bell","window"],"name":"The Balcony of Saint Ermintrude the Unavailable","built":["goat","bell"],"bribes":[{"seat":0,"kind":"window","amount":2,"paid":false},{"seat":1,"kind":"goat","amount":2,"paid":true},{"seat":3,"kind":"goat","amount":2,"paid":true}],"sand":2,"miracle":false,"collapse":false,"lost":[],"said":{"by":2,"target":1,"says":"sand","honest":null},"exposed":false,"senders":null},
    "..." ],
  "inquests": [] }
```

- `round` is 0 and `master` null in `patron` and `teach`.
- `cracks` moves by itself in step with the reveal: +1 as each sand sack opens, down with the miracle, and to 2 when `collapse` ends. It can reach 11 for a moment. Lean = 0.9 degrees x `cracks` x `leanDir`; `leanDir` flips after each collapse.
- `storeys`: bottom to top, standing ones only. `round` is the stable id (use it as the key). `wall` 0 to 3 picks the pattern (brick, arcade, buttress, planks). `ornaments[0]` is the left bay, `[1]` the right; `standing:false` is a ragged hole. `donors`: the seats whose paid bribe put it there, `[]` if nobody paid. Draw their small `token()`s under the ornament: at payday it pays each of them `rules.plaquePay` coins if it still stands. `sand` is the storey's tag, null until counted. `falling:true` only on the top one during `collapse`; afterwards it is gone.
- `players[].done`: finished in a phase where several must act (`patron teach haggle sacks inquestTeach talk vote`), false elsewhere. The Master Builder counts as done in `haggle`.
- `players[].note`: the last announcement about this player since the last inquest, or null. `says` can be `mortar`, `sand` or `nothing`. `provenSand`: sand sacks already exposed by ledgers. `condemned`: times accused.
- **Purses are secret until `payday`, so nobody is known to be ahead.** Say so on the table instead of a score ("Purses: nobody's business"). The public tension is the crack meter, bribes, `provenSand` and `condemned`.
- `history`: every round so far, this one included and filled in as it happens (`name`, `built`, `sand`, `said` start as null). `lost` lists fallen ornaments as `{"round":3,"kind":"bell"}`, where `round` is the storey. `said` is `{"by":1,"target":2,"says":"mortar","honest":null}`: `honest` stays null until a ledger proves it (then true or false; always null for `nothing`). `senders` is null until `exposed`, then the seats that sent sand.
- `inquests`: finished ones: 
```json
{"afterRound":6,"rounds":[1,2,3,4,5,6],"votes":[3,3,1,1],"accused":null,"outcome":"tied","totals":[1,1,2,4],"change":[-2,-2,-2,-2]}
```
`accused` is null after a tie; `outcome` is `guilty`, `wrongful` or `tied`; a vote is a seat, or null for an abstention.

### `patron`
Nothing more. Four hooded patrons; lift a lantern where `players[seat].done`.

### `teach` adds
```json
{"phase":"teach","panels":[{"key":"haggle","title":"Haggle","text":"Offer up to 4 coins for one ornament. You pay only if it is built. Your name goes on it: 3 coins if it stands at the end."},{"key":"build","title":"Build","text":"The Master Builder picks two of the four. They become the next storey."},{"key":"sacks","title":"Sacks","text":"Sand: 2 coins for you, 1 crack for everybody. All mortar: 2 coins each, 2 cracks mended. At 8 cracks the top falls."},{"key":"open","title":"Open one","text":"The Master Builder looks inside one sack and tells us about it. Believe what you like."}]}
```

### `round`, `haggle`, `build`, `storey` add `offers`
Always four, in a fixed order for the round. `round` has no bribes yet. `haggle`:
```json
{"phase":"haggle","offers":[{"kind":"window","name":"Window","bribes":[],"total":0},{"kind":"goat","name":"Goat","bribes":[{"seat":1,"amount":2}],"total":2},{"kind":"gargoyle","name":"Gargoyle","bribes":[{"seat":3,"amount":2}],"total":2},{"kind":"organ","name":"Organ","bribes":[],"total":0}],"warning":null,"haggle":{"fullMs":60000,"lateMs":10000,"resetsLeft":3,"woken":[]},"deal":"You pay only if it is built. Then it carries your name: 3 coins at the end if it still stands."}
```
- `deal`: the donor plaque rule in one line, ready to show. The phones get the same line.
- `warning`: a line at 5, 6 or 7 cracks, otherwise null.
- `haggle.fullMs` is the full candle. An offer made, changed or taken back can always be answered, `resetsLeft` more times this round (event `moreTime`): in the last 10 seconds the clock goes back to `lateMs`; if both others were already done, they no longer are, and `woken` lists them until they act or are done again. Both at once cost one reset.
- A player with no bribe shows an unopened scroll. Never say why.

`build` adds, besides `offers` (now sealed), `"idleAfterMs":30000,"limitMs":120000,"idleLine":"The Master Builder is thinking expensively."`: show the line once `limitMs - api.timeLeft() > idleAfterMs`.

`storey`: the new storey is already the last of `storeys`. `income` is what the Master Builder received.
```json
{"phase":"storey","offers":[{"kind":"window","name":"Window","bribes":[],"total":0},{"kind":"goat","name":"Goat","bribes":[{"seat":1,"amount":2}],"total":2},{"kind":"gargoyle","name":"Gargoyle","bribes":[{"seat":0,"amount":1},{"seat":3,"amount":2}],"total":3},{"kind":"organ","name":"Organ","bribes":[],"total":0}],"landed":{"round":8,"name":"The Belvedere of Saint Pancake the Well-Upholstered","built":["goat","gargoyle"],"bribes":[{"seat":0,"kind":"gargoyle","amount":1,"paid":true},{"seat":1,"kind":"goat","amount":2,"paid":true},{"seat":3,"kind":"gargoyle","amount":2,"paid":true}],"income":5}}
```

### `sacks` adds
```json
{"phase":"sacks","sent":[false,true,false,false],"line":"Mortar, naturally."}
```

### `reveal` adds `reveal`
Six moments in one phase. First the cloth (`opened: []`), then a sack at a time, all mortar first; then the count.
```json
{"phase":"reveal","reveal":{"opened":["mortar","sand","sand"],"counted":false,"sand":null,"headline":null,"line":null,"miracle":false,"willCollapse":false}}
{"phase":"reveal","reveal":{"opened":["mortar","sand","sand","sand"],"counted":true,"sand":3,"headline":"3 SACKS OF SAND","line":"Three sacks of sand. One of you is very lonely.","miracle":false,"willCollapse":false}}
```
`miracle:true` has headline `A MIRACLE` and sand 0 (+2 coins to everybody, `cracks` already lower). `willCollapse:true`: hold your breath, `collapse` is next.

### `collapse` adds
```json
{"phase":"collapse","collapse":{"round":6,"line":"The good news is that there is more sky.","number":1}}
```
`number` counts collapses, this one included. `cracks` still shows the fatal number. The storey named by `round` is still in `storeys` with `falling:true`: play the scripted fall in 5 s; it is gone in the next view.

### `rubble` and `rubbleFall` add
`cracks` is now 2. The damaged storey is the last of `storeys`. `fell` is what went down with the top storey.
```json
{"phase":"rubble","rubble":{"round":5,"name":"The Oratory of Saint Bruno the Forgiven","ornaments":[{"kind":"gargoyle","standing":true,"donors":[0]},{"kind":"goat","standing":true,"donors":[1,3]}],"fell":[{"round":6,"kind":"gargoyle"},{"round":6,"kind":"window"}],"dropped":null,"line":"The good news is that there is more sky."}}
{"phase":"rubbleFall","rubble":{"round":5,"name":"The Oratory of Saint Bruno the Forgiven","ornaments":[{"kind":"gargoyle","standing":true,"donors":[0]},{"kind":"goat","standing":false,"donors":[1,3]}],"fell":[{"round":6,"kind":"gargoyle"},{"round":6,"kind":"window"}],"dropped":"goat","line":"The good news is that there is more sky."}}
```
In `rubble` say "One more has to go. Dan decides." `dropped` is null there and set in `rubbleFall`, where that ornament already has `standing:false` (animate it from standing to fallen).

### `inspect`, `declare`, `announce` add `inspection`
`{"by":2,"target":null,"says":null}`, then the target, then the words:
```json
{"phase":"declare","inspection":{"by":2,"target":1,"says":null}}
{"phase":"announce","inspection":{"by":2,"target":1,"says":"mortar"}}
```
In `announce` show "ANA SAYS: 'SAND'" with "So they say" beneath. `says:"nothing"`: "Ana says nothing at all." The table is never told whether it is true.

### `inquestTeach`, `talk`, `vote` add `inquest`
```json
{"phase":"inquestTeach","inquest":{"first":true,"final":false,"lines":["The cathedral fell down. Somebody must be blamed.","Argue. Then vote for whoever sent the most sand so far.","Right? They pay the other three 3 coins each.","Wrong? Everyone who voted for them pays them 2.","Votes tied? All four pay the church 2.","Then the sand book is wiped clean."],"evidence":[{"round":1,"master":3,"offer":["organ","saint","goat","window"],"name":"The Upstairs Crypt of Saint Norbert the Twice-Buried","built":["saint","goat"],"bribes":[{"seat":0,"kind":"window","amount":3,"paid":false},{"seat":1,"kind":"saint","amount":2,"paid":true},{"seat":2,"kind":"saint","amount":1,"paid":true}],"sand":0,"miracle":true,"collapse":false,"lost":[],"said":null,"exposed":false,"senders":null},"..."],"talkMs":60000}}
```
`lines` are ready to show, first line largest. After the last round the last line is `Then the purses are opened.` `evidence`: `history` entries since the last inquest, for the evidence strip. `first` is true for the whole first inquest. `vote` also has `"voted":[true,false,true,true]`: closed ballots.

### `verdict` adds `verdict`
`step` is `votes`, `ledger`, `stamp`, `coins`. What is not yet revealed is null. The four steps:
```json
{"phase":"verdict","verdict":{"step":"votes","final":true,"votes":[3,3,3,0],"tally":[1,0,0,3],"accused":3,"evidence":["..."],"ledger":null,"outcome":null,"stamp":null,"line":null,"transfers":null,"change":null}}
{"step":"ledger","ledger":{"rounds":[{"round":7,"sacks":["mortar","sand","mortar","sand"]},{"round":8,"sacks":["sand","mortar","sand","sand"]}],"totals":[1,1,1,2],"mostSand":[3],"beatMs":900},"outcome":null,"stamp":null,"line":null,"transfers":null,"change":null}
{"step":"stamp","ledger":{"rounds":[{"round":7,"sacks":["mortar","sand","mortar","sand"]},{"round":8,"sacks":["sand","mortar","sand","sand"]}],"totals":[1,1,1,2],"mostSand":[3],"beatMs":900},"outcome":"guilty","stamp":"GUILTY","line":"Guilty. There is sand in every pocket.","transfers":null,"change":null}
{"step":"coins","ledger":{"rounds":[{"round":7,"sacks":["mortar","sand","mortar","sand"]},{"round":8,"sacks":["sand","mortar","sand","sand"]}],"totals":[1,1,1,2],"mostSand":[3],"beatMs":900},"outcome":"guilty","stamp":"GUILTY","line":"Guilty. There is sand in every pocket.","transfers":[{"from":3,"to":0,"amount":3},{"from":3,"to":1,"amount":3},{"from":3,"to":2,"amount":3}],"change":[3,3,3,-9]}
```
- `votes[seat]` is who that seat accused. `tally` is votes received. `accused` null means a tie.
- `ledger.rounds[].sacks` is by seat. Let sand trickle in a round each `beatMs`. `mostSand`: seats with the highest total, `[]` if nobody sent any.
- `stamp` is `GUILTY`, `WRONGFULLY CONDEMNED` or `HOPELESSLY DIVIDED`. `transfers[].to` is -1 for the church. `change` is by seat.
- From `ledger` on, `history[]` and `evidence[]` of those rounds have `exposed:true`, `senders` and `said.honest`: a good moment to show who lied.

### `noSand` adds
`"line":"No sand was found. The bishop is bitterly disappointed."`

### `payday` adds `payday`
`steps` is 14: `purses`; then `patron` and `ornaments` for seat 0, 1, 2, 3; then `whim` for seat 0 to 3; then `totals`. `index` is the current step, `seat` whose it is (null for `purses` and `totals`). Everything not yet revealed is null. One `ornaments` step and one `whim` step:
```json
{"phase":"payday","payday":{"step":"ornaments","seat":1,"index":4,"steps":14,"beatMs":450,"glow":[{"round":1,"side":0,"kind":"saint","coins":4},{"round":1,"side":1,"kind":"goat","coins":4},{"round":4,"side":0,"kind":"goat","coins":4},{"round":7,"side":0,"kind":"goat","coins":4},{"round":8,"side":0,"kind":"goat","coins":4}],"rows":[{"seat":0,"purse":8,"patron":{"key":"grimace","name":"Lady Grimace","line":"She likes a building that frowns back.","loves":["gargoyle","window"],"loathes":"saint","whim":"A bell and an organ share a storey."},"loved":[{"kind":"gargoyle","count":5,"coins":20},{"kind":"window","count":0,"coins":0}],"loathed":{"kind":"saint","count":1,"coins":-2},"ornaments":18,"whim":null,"running":26},{"seat":1,"purse":20,"patron":{"key":"barnaby","name":"Brother Barnaby","line":"He is slightly deaf and will not admit it.","loves":["saint","goat"],"loathes":"window","whim":"Two storeys directly on top of each other both have a bell."},"loved":[{"kind":"saint","count":1,"coins":4},{"kind":"goat","count":4,"coins":16}],"loathed":{"kind":"window","count":0,"coins":0},"ornaments":20,"whim":null,"running":40},{"seat":2,"purse":17,"patron":null,"loved":null,"loathed":null,"ornaments":null,"whim":null,"running":17},{"seat":3,"purse":5,"patron":null,"loved":null,"loathed":null,"ornaments":null,"whim":null,"running":5}],"leaders":null}}
{"phase":"payday","payday":{"step":"whim","seat":1,"index":10,"steps":14,"beatMs":450,"glow":[],"rows":[{"seat":0,"purse":8,"patron":{"key":"grimace","name":"Lady Grimace","line":"She likes a building that frowns back.","loves":["gargoyle","window"],"loathes":"saint","whim":"A bell and an organ share a storey."},"loved":[{"kind":"gargoyle","count":5,"coins":20},{"kind":"window","count":0,"coins":0}],"loathed":{"kind":"saint","count":1,"coins":-2},"ornaments":18,"whim":{"text":"A bell and an organ share a storey.","paid":false,"coins":0},"running":26},{"seat":1,"purse":20,"patron":{"key":"barnaby","name":"Brother Barnaby","line":"He is slightly deaf and will not admit it.","loves":["saint","goat"],"loathes":"window","whim":"Two storeys directly on top of each other both have a bell."},"loved":[{"kind":"saint","count":1,"coins":4},{"kind":"goat","count":4,"coins":16}],"loathed":{"kind":"window","count":0,"coins":0},"ornaments":20,"whim":{"text":"Two storeys directly on top of each other both have a bell.","paid":true,"coins":6},"running":46},{"seat":2,"purse":17,"patron":{"key":"superior","name":"Mother Superior Superior","line":"She had a vision. It had horns.","loves":["bell","saint"],"loathes":"gargoyle","whim":"A goat stands on the top storey at the end."},"loved":[{"kind":"bell","count":3,"coins":12},{"kind":"saint","count":1,"coins":4}],"loathed":{"kind":"gargoyle","count":5,"coins":-10},"ornaments":6,"whim":null,"running":23},{"seat":3,"purse":5,"patron":{"key":"hubris","name":"Old Farmer Hubris","line":"Hates windows. Insists on having one.","loves":["gargoyle","goat"],"loathes":"window","whim":"All six kinds of ornament are standing."},"loved":[{"kind":"gargoyle","count":5,"coins":20},{"kind":"goat","count":4,"coins":16}],"loathed":{"kind":"window","count":0,"coins":0},"ornaments":36,"whim":null,"running":41}],"leaders":null}}
```
- **Not in the two examples above:** every payday has `plaqueGlow`, and every row has `plaques`, for example `"plaqueGlow":[{"round":4,"side":0,"kind":"goat","coins":3}]` and `"plaques":{"count":1,"coins":3}`.
- `plaqueGlow`: the ornaments that carry this player's name, to light after `glow`, one each `beatMs`; only in `ornaments`, otherwise `[]`. The step lasts long enough for both. An ornament can be in both lists.
- `rows[].plaques`: null until this player's `ornaments` step, like `ornaments`. `ornaments` does not contain these coins; `running` does, from the same step on, so `running` = `purse` + `ornaments` + `plaques.coins` + the wish. Show a line "Plaques +3".
- `wishGlow`: only in `whim`, otherwise `[]`: the standing ornaments the wish is about, for example `[{"round":4,"side":0,"kind":"goat"}]`. Light them while the wish is read. Always empty for wishes about cracks, miracles and collapses.
- `glow`: ornaments to light, in order, one each `beatMs`: loved first, bottom to top, then loathed. `round` is the storey, `side` the bay. Only in `ornaments`, otherwise `[]`.
- `running`: this player's total so far. It already includes the current step, so count up to it. `leaders` is null until `totals`, then the winning seats.

### `portrait` adds `final`
`history` is now completely exposed, for the eight columns. `rows` are best first and also have `plaques`, as in payday: `total` = `purse` + `ornaments` + `plaques.coins` + `whimCoins`. `tieBreak` is `"sand"` if equal totals were settled by less lifetime sand, otherwise null.
```json
{"winners":[1],"titles":["the Generous","the Extremely Approachable","the Suspiciously Quiet","the Sandy"],"tieBreak":null,"rows":[{"seat":1,"purse":20,"loved":[{"kind":"saint","count":1,"coins":4},{"kind":"goat","count":4,"coins":16}],"loathed":{"kind":"window","count":0,"coins":0},"ornaments":20,"whim":true,"whimCoins":6,"total":46,"lifetimeSand":2,"place":1,"title":"the Extremely Approachable","patron":{"key":"barnaby","name":"Brother Barnaby","line":"He is slightly deaf and will not admit it.","loves":["saint","goat"],"loathes":"window","whim":"Two storeys directly on top of each other both have a bell."}},"..."],"cathedral":"The Cathedral of Saint Ben the Extremely Approachable"}
```
The shell's result bar covers the bottom 84px with `cathedral` as its headline.

## Phone view

### In every phase

```json
{ "phase": "haggle",
  "yourMove": false,
  "round": 5,
  "rounds": 8,
  "master": 3,
  "isMaster": false,
  "rules": {"lovePay":4,"loatheCost":2,"whimPay":6,"maxBribe":4,"plaquePay":3,"sandPay":2,"miraclePay":2,"miracleRepair":2,"collapseAt":8,"cracksAfterCollapse":2,"guiltyFine":3,"wrongfulFine":2,"tiedFee":2},
  "cracks": 5,
  "collapseAt": 8,
  "collapses": 0,
  "said": [
    {"round":2,"by":0,"target":2,"says":"sand"},
    {"round":3,"by":1,"target":2,"says":"mortar"},
    {"round":4,"by":2,"target":1,"says":"sand"} ],
  "me": { "purse": 10,
    "patron": {"key":"grimace","name":"Lady Grimace","line":"She likes a building that frowns back.","loves":["gargoyle","window"],"loathes":"saint","whim":"A bell and an organ share a storey."},
    "whimNow": false,
    "wish": "open",
    "standing": [
      {"kind":"gargoyle","name":"Gargoyle","mark":"love","worth":4,"count":2},
      {"kind":"window","name":"Window","mark":"love","worth":4,"count":0},
      {"kind":"saint","name":"Saint statue","mark":"loathe","worth":-2,"count":1} ],
    "ornamentsNow": 6,
    "topTwoNow": 4,
    "sacks": [
      {"round":1,"sack":"mortar"},
      {"round":2,"sack":"mortar"},
      {"round":3,"sack":"sand"},
      {"round":4,"sack":"mortar"} ],
    "sandSinceInquest": 1,
    "condemnedLast": false,
    "seen": [
      {"round":2,"target":2,"truth":"sand","says":"sand","current":true} ] } }
```

- `me` is private: keep it under HOLD TO PEEK. `standing` counts the patron's three kinds (two loved, then the loathed). `ornamentsNow` is what the standing ornaments are worth now; `whimNow` is whether the whim is true now. `wish` is what the peek says about it, right at every moment: `sure` (true, and nothing can undo it), `now` (true so far), `open` (not yet), `lost` (it cannot come true any more). It uses only what the whole table knows and this player's own sack, never the offers still to come, so it gives nothing away. `me` also has `plaques`, the standing ornaments that carry this player's name, for example `[{"round":4,"kind":"goat"}]`, and `plaquesNow`, what they are worth now (3); `ornamentsNow` does not contain it. (`topTwoNow` and `condemnedLast` are only for robots.)
- `me.sacks`: the own sack for each round. The one just sent is in it at once, so do not show or hint at it outside the peek. `sandSinceInquest` is the own ledger total.
- `me.seen`: sacks this player opened as Master Builder: `truth` is private, `says` is what they announced. `current:false` is from before the last inquest.
- `said`: public announcements since the last inquest.
- `mark` is `love`, `loathe` or null for this player's own patron; `worth` is 4, -2 or 0.
- For every phase not listed below: the dark "watch the table" screen. Never put a result on a phone that the table is still revealing.

### Extra fields

| Phase | Fields |
|---|---|
| `patron`, `teach`, `inquestTeach`, `talk` | `ready`: this seat has tapped. `talk` also has `firstTrial` |
| `round` | `offers` with marks, no bribes |
| `haggle` | `offers`, `final`, `woken` (a late offer has cancelled this seat's "I'm done"), `myBribe` (null or `{kind, amount}`), `limit` (highest bribe allowed; 0: "Your purse is empty. Promise something instead."; always 0 for the Master Builder), `deal` (the plaque rule in one line) |
| `build` | `offers`, `myBribe`. `isMaster` decides the screen |
| `storey` | `paid`: own coin change from bribes (positive, negative or 0). `nameOn`: the ornament that now carries this player's name, for example `"goat"`, or null |
| `sacks` | `sealed`, `sides`. Label the left button with `sides.left`; `sides` is null once sealed |
| `rubble` | `choices` (null unless Master Builder), each with `donors`: the seats that lose their plaque if it falls, and `keeps`: what it is worth to this player if it stands, `worth` plus the own plaque. Show `keeps` |
| `inspect` | `targets` (null unless Master Builder) |
| `declare` | `target`, `beingOpened` (it is this player's sack), `truth` (Master Builder only, under HOLD TO LOOK; null for everybody else) |
| `announce` | `target`, `beingOpened` |
| `vote` | `voted`, `targets`, `firstTrial` (no trial before this one, so "so far" instead of "since the last trial"). The vote itself is not sent back, and the phone must not leave the name on the screen after the tap: it lies open until all four have voted |
| `verdict` | `change`: null until the coins move on the table, then for example -9. `outcome` (`guilty`, `wrongful`, `tied`) and `accused` (a seat; null after a tie) appear at the same moment, so that the phone can say why |
| `portrait` | `final`: own row, plus `winners`, `shared`, `cathedral` |

`haggle`, a briber and then the Master Builder:
```json
{"phase":"haggle","yourMove":true,"isMaster":false,"offers":[{"kind":"window","name":"Window","mark":"loathe","worth":-2,"bribes":[],"total":0},{"kind":"goat","name":"Goat","mark":"love","worth":4,"bribes":[{"seat":1,"amount":2}],"total":2},{"kind":"gargoyle","name":"Gargoyle","mark":"love","worth":4,"bribes":[{"seat":3,"amount":2}],"total":2},{"kind":"organ","name":"Organ","mark":null,"worth":0,"bribes":[],"total":0}],"final":false,"woken":false,"myBribe":{"kind":"gargoyle","amount":2},"limit":4}
{"phase":"haggle","yourMove":false,"isMaster":true,"offers":[{"kind":"window","name":"Window","mark":null,"worth":0,"bribes":[],"total":0},{"kind":"goat","name":"Goat","mark":null,"worth":0,"bribes":[{"seat":1,"amount":2}],"total":2},{"kind":"gargoyle","name":"Gargoyle","mark":"loathe","worth":-2,"bribes":[{"seat":3,"amount":2}],"total":2},{"kind":"organ","name":"Organ","mark":null,"worth":0,"bribes":[],"total":0}],"final":false,"woken":false,"myBribe":null,"limit":0}
```
`sacks` before and after:
```json
{"phase":"sacks","yourMove":true,"isMaster":true,"sealed":false,"sides":{"left":"sand","right":"mortar"}}
{"phase":"sacks","yourMove":false,"isMaster":true,"sealed":true,"sides":null}
```
`rubble` and `declare`, Master Builder:
```json
{"phase":"rubble","yourMove":true,"isMaster":true,"choices":[{"kind":"gargoyle","name":"Gargoyle","mark":"love","worth":4,"donors":[0],"keeps":4},{"kind":"goat","name":"Goat","mark":null,"worth":0,"donors":[1,3],"keeps":0}]}
{"phase":"declare","yourMove":true,"isMaster":true,"target":1,"beingOpened":false,"truth":"mortar"}
```
`portrait`, only `final` (it also has `plaques`, for example `{"count":1,"coins":3}`, already in `total`):
```json
{"seat":0,"purse":8,"loved":[{"kind":"gargoyle","count":5,"coins":20},{"kind":"window","count":0,"coins":0}],"loathed":{"kind":"saint","count":1,"coins":-2},"ornaments":18,"whim":false,"whimCoins":0,"total":26,"lifetimeSand":2,"place":4,"title":"the Generous","winners":[1],"shared":false,"cathedral":"The Cathedral of Saint Ben the Extremely Approachable"}
```

## Events (table only, for sound and movement)

All are public. Draw the state from the view; an event only says "this just happened".

| Event | Data |
|---|---|
| `ready` | `{seat}` |
| `round` | `{round, master, offer:[kinds]}` |
| `bribe` | `{seat, kind, amount, changed}` (`changed`: replaced an earlier one) |
| `withdraw`, `final` | `{seat}` |
| `moreTime` | `{left}`: a late offer may be answered (clock back to 10 s, or the others undone), `left` more times possible |
| `sealed` | `{}`: haggling over |
| `storey` | `{round, name, built:[kinds], bribes:[{seat, kind, amount, paid}]}` |
| `sealedSack` | `{seat}`: identical for both contents |
| `shuffle` | `{}`: all four sacks are in |
| `sack` | `{n:1 to 4, kind:'mortar' or 'sand', cracks}` |
| `count` | `{sand, cracks}` (1 to 4) |
| `miracle` | `{cracks}` (instead of `count`) |
| `collapse` | `{round}` |
| `rubble` | `{round, kind}`: the extra ornament falls |
| `inspect` | `{by, target}` |
| `announce` | `{by, target, says}` |
| `inquest` | `{final}` |
| `ballots` | `{}`: voting opens |
| `ballot` | `{seat}`: has voted |
| `votes` | `{votes:[by seat]}` |
| `ledger` | `{rounds}`: how many rounds are listed |
| `stamp` | `{outcome, accused}` |
| `coins` | `{transfers:[{from, to, amount}]}` |
| `noSand` | `{}` |
| `payday` | `{kind, seat}`: the step that starts |
| `portrait` | `{winners}` |

## Decisions

- **Four rules differ from the SPEC.** Two after the balance audit: donor plaques (`rules.plaquePay`), because never bribing won 47% of robot games, and Professor Pfeiff's wish needs two miracles instead of one. Everybody who paid for an ornament gets a plaque on it; a fallen ornament pays nobody and bribes are not returned. Some long examples above were recorded before this and leave the new fields out where the text says so.
- The kit replaces the spec's lobby, seat colours and emblems, pause overlay, STAND IN, seat approval, keys and optional variant. STAND IN's defaults are used when a decision's long limit runs out, so EDITS.json (which corrects the pause and STAND IN) needs nothing more.
- `ROUND_END` (1 second) has no phase of its own; the last beat of each round is long enough.
- Added `rubbleFall` so that everybody sees the chosen ornament fall. The reveals are a little longer than the spec's, to be followed from across the room.
- Everybody's sand coins are added when the fourth sack is in; miracle coins and fines only when the table shows them, so no phone spoils a reveal.
- A timed-out inspection opens nobody's sack: a random player is named, `says` is `nothing`, and the Master Builder learns nothing.
- In `haggle` and `talk` the seats still able to act count as `waiting`, although both clocks run out by themselves. Do not nag them.
- Without any vote for a clear leader (all abstain), the vote is tied.
- The final inquest's opening line is "The building is finished..." only if it is the first inquest and round 8 did not collapse.
- Places below first use the same tie-break: less lifetime sand is higher.
- Several players can be "the Suspiciously Quiet".
- A purse is never hinted at on the table, not even as "cannot bribe".
- **Balance, final review:** no constant was changed. `collapseAt` 7 was measured against 8 with sensible robots (900 careful, 600 sandy games each): collapses 0.67 to 0.79 and 1.61 to 1.85, Sister Glass 34% to 30% and 27% to 24% wins. Too little gain to leave the SPEC's 8.
- **Decided by the lead after the attack:**
  - Sister Immaculata Glass wishes "The cathedral collapsed exactly once." (SPEC: no more than once, true in 91% of careful games, 43% wins). Now, with sensible robots: 25% wins, wish 46% (700 careful games, about 230 deals of her).
  - A late offer can be answered. SPEC: only in the last 10 seconds. Now also when it comes from the only briber who is not done: the other two are no longer done. Taking an offer back counts too. Three times a round in all, both cases together. After the third, a last offer can again go unanswered.
  - Donor plaques (3 coins) and Professor Pfeiff's two miracles stay.
  - The tie-break (less sand) is in `howToPlay`.
- The mending of 2 cracks by a miracle was in the rules but told to nobody. It is now in `howToPlay`, in `teach` and on both sack screens.
- An ornament that a patron does not care about says "worth 0", no longer "no use": with a plaque it pays 3.
- With `resetsLeft` used up nothing wakes anybody, so haggling always ends within 60 seconds plus three times 10.
