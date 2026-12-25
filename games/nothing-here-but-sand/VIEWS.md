# Nothing Here But Sand! Views, actions and events

Kept in step with `game.js`. `test.js` checks that every view field, phase, action and event is named here.

- **Seats** are `0..3`. **Spots** are `0..11`: `spots[i].id === i`. **Days** are `1..3`. Look up names yourself: `api.players[seat].name`, `view.spots[spot].name`.
- Every field in the two tables below is **always present**. When it does not apply it is `null`, `false`, `0` or `[]`, never missing.
- The JSON examples are real, from one game (Ana 0, Ben 1, Cleo 2, Dan 3). To stay short they **leave out** fields that are empty at that moment and the shared fields of section 2.
- Player colour and shape come from `api.players` / `api.token()`, not from the SPEC's red, blue, yellow, purple.

## 1. Order of phases

| `phase` | Lasts | `waiting` | What the room sees |
|---|---|---|---|
| `harbour` | up to 60 s | seats not aboard | Captains come aboard, choose a voyage. Starts when all four are aboard or time is up |
| `island` | 8 s | none | Map unrolls, icons pop in, island number and value. Phones get their true clue |
| `bottle` | 45 s (75 s on day 1 of island 1), then 30 s with `grace: true` | seats not sealed | Quills scribble, bottles are corked |
| `delivery` | 6 s | none | Bottles float to their receivers, the parrot visits whoever got none |
| `gossip` | 6 s | none | The parrot squawks. Phones can now read their post |
| `scheme` | up to 60 s | seats not ready | Open talk. Ends early when all four are ready |
| `dig` | 20 s, then 15 s with `grace: true` | seats without a shovel | Everyone picks a spot in secret |
| `march` | 4 s | none | All four walk at once. Destinations only, **no outcome yet** |
| `dug` | 4.5 s (6 s when three or four places were dug, 7 s for a raised chest or monkeys) | none | What happened at every spot |
| `peek` | up to 15 s, then 1.6 s with all lamps lit | always all four, then none | Every phone holds the same hold-to-peek card. Skipped if nobody dug alone, or if the island is over |
| `spotlight` | 15 s to speak, then 4 s with the bubble up | the speaker, until spoken | Once per lone digger |
| `sunset` | 3 s | none | Day ends, then `bottle` of the next day |
| `inquest-chest` | 7 s | none | Where the chest was and who gets what |
| `inquest-clues` | 3 s per clue, 4.5 s for the last | none | Four true clues, one at a time |
| `inquest-bottles` | 10 s per day (3 s if no bottles that day) | none | Bottles uncorked, one day at a time |
| `inquest-lines` | 2.5 s to set the scene (5 s if there are `unspoken` holes to read), then 3.2 s per line | none | Spotlight lines beside the truth. Skipped if nobody dug alone on this island |
| `inquest-scores` | 7 s | none | Gold is added. Then the next `island`, or the ceremony |
| `ceremony` | 2.5 s, then 4.2 s per award | none | Four award scrolls, seat 0 to seat 3 |
| `crowned` | for ever | none | The Admiral. The game is over: the shell shows its result bar over the bottom 84px |

Day 3 and any island that has just ended go `dug` -> `inquest-chest` with no peek and no spotlight.
A phase string can repeat with new content (`bottle` turning to grace, each spotlight, each Inquest step). Compare the fields, not only `phase`.

## 2. Shared by table and phone (always present)

| Field | Meaning |
|---|---|
| `phase` | see above |
| `options` | `{long, tipsy}` booleans. `long`: 4 islands. `tipsy`: the parrot lies on day 1 or day 2 of each island |
| `voyage` | `{island, islands, value, values, finder, log}`. `island` counts from 1. `finder` is the finder's bonus on this island: 2, 3, then 6 (7 on a fourth). `log` has one entry per finished island: `{n, value, spot, outcome, day, gains}` with `outcome` and `gains` as in `inquest.chest` |
| `day`, `days` | today `1..3` (0 in the harbour) and the constant 3 |
| `captains` | four `{seat, epithet, gold}`. Show as "Captain Ana the Punctual". `gold` changes only on entering `inquest-scores` |
| `spots` | twelve `{id, name, x, y, side, coast, palm, skull, campfire, cannon}`. `x,y` is the centre of the plate on a 1600 x 1000 canvas. `side` is `"north"` or `"south"`, `coast` is `"shore"` or `"inland"`, the four icons are booleans (all false in the harbour, new for every island) |
| `stamps` | spots publicly known to be empty: `{spot, day}`. Red EMPTY stamp for the rest of the island |
| `holes` | every lone hole so far on this island, in public order: `{id, day, seat, spot, said}`. `said` is `null` (not spoken yet), `"sand"`, `"found"` or `"silent"`. A spot may have several holes, and may be stamped later |

Example (only the first two of twelve spots shown):

```json
{
  "options": {"long":false,"tipsy":false},
  "voyage": {"island":1,"islands":3,"value":6,"values":[6,9,12],"finder":2,"log":[]},
  "captains": [
    {"seat":0,"epithet":"the Suspiciously Calm","gold":0},
    {"seat":1,"epithet":"the Well Moisturised","gold":0},
    {"seat":2,"epithet":"the Moderately Feared","gold":0},
    {"seat":3,"epithet":"the Unsinkable So Far","gold":0}
  ],
  "stamps": [],
  "spots": [
    {"id":0,"name":"Crab's Elbow","x":200,"y":330,"side":"north","coast":"shore","palm":true,"skull":true,"campfire":false,"cannon":true},
    {"id":1,"name":"Widow's Bathtub","x":520,"y":170,"side":"north","coast":"shore","palm":true,"skull":true,"campfire":false,"cannon":true}
  ]
}
```

`voyage` at the end of a game:

```json
{
  "island": 3,
  "islands": 3,
  "value": 12,
  "values": [6,9,12],
  "finder": 6,
  "log": [
    {"n":1,"value":6,"spot":3,"outcome":"raised","day":2,"gains":[{"seat":1,"share":3,"bonus":0,"total":3},{"seat":2,"share":3,"bonus":2,"total":5},{"seat":3,"share":3,"bonus":0,"total":3}]},
    {"n":2,"value":9,"spot":0,"outcome":"monkeys","day":2,"gains":[]},
    {"n":3,"value":12,"spot":3,"outcome":"raised","day":2,"gains":[{"seat":0,"share":6,"bonus":0,"total":6},{"seat":2,"share":6,"bonus":0,"total":6},{"seat":3,"share":6,"bonus":0,"total":6}]}
  ]
}
```

**Clue object**, wherever a clue appears: `{id, feature, yes, text}`. `feature` is `river` (yes = north), `shore` (yes = shore), `palm`, `skull`, `campfire` or `cannon`. `text` is ready to print.

## 3. Table view, all fields

| Field | Meaning |
|---|---|
| `waiting` | seats that must act now |
| `canSkip` | true when `act({type:'next'})` works (Space, or a small button) |
| `grace` | true when the first time in `bottle` or `dig` has run out and the last few seconds are running |
| `shoreSeed` | integer, new for each island: seed for a wobbly coast |
| `lamps` | four booleans by seat in `harbour` (aboard), `bottle` (sealed), `scheme` (ready), `dig` (shovel up). In `peek` all four are `false`, then all four turn `true` at the same moment. Otherwise `null` |
| `lanes` | who wrote to whom, all days of this island, from `delivery` on: `{day, from, to}`. Today's are those with `day === view.day` |
| `blocked` | four entries by seat: the captain this seat may not write to today, or `null` |
| `fedUp` | pairs `[a, b]` fed up with each other today (0, 1 or 2 pairs) |
| `gossips` | parrot lines of this island: `{day, code, parts, text}`. `text` is the whole line. `parts` is the same line as strings, `{seat}` and `{spot}`, for tokens or highlights. The current line is the last one |
| `parrotTo` | seats that got no bottle today, from `delivery` on. What the parrot told them is secret |
| `rum` | seats whose bottle was never sealed today: "Captain NAME's bottle was full of rum." |
| `walks` | in `march` and `dug`: four `{seat, spot}`; `spot: null` means overslept and did not dig |
| `outcomes` | in `dug` only, see below |
| `ended` | from `dug` until the next island: `null`, `"raised"`, `"monkeys"` or `"tide"` |
| `speaker` | in `spotlight`: `{seat, spot, said, caption}`. `said` is `null` until they speak, then `"sand"`, `"found"` or `"silent"`. `caption` is random flavour and means nothing |
| `upNext` | in `peek` and `spotlight`: seats still to stand in the spotlight, in order |
| `inquest` | in the five `inquest-*` phases, see section 6 |
| `ceremony` | in `ceremony` and `crowned`: `{awards, winners, forgeries, trueClues}` |

`outcomes`: one entry per visited spot: `{spot, seats, outcome, gains}`.

| `outcome` | Picture |
|---|---|
| `hole` | one captain dug. **Always the same animation, length and sound. The view cannot tell sand from chest and neither may the screen** |
| `empty` | two or more, no chest: slam the EMPTY stamp. If exactly two, they are fed up tomorrow (`fedUp` shows it then) |
| `squabble` | a fed-up pair met alone: dust cloud, no hole, nobody learns anything |
| `raised` | two or three at the chest: coins. `gains` is `[{seat, share, bonus, total}]`, `bonus` being 0 or, for a captain who stood on the chest alone on an earlier day, `voyage.finder` |
| `monkeys` | all four at the chest: the ship is stolen, nobody scores |

## 4. Phone view, all fields

| Field | Meaning |
|---|---|
| `yourMove` | this seat is in `waiting` |
| `seat` | this phone's own seat |
| `clue` | own true clue (clue object) from `island` to `sunset`, otherwise `null` |
| `map` | the notebook map, twelve entries, from `island` to `sunset`, otherwise `[]`: `{spot, clueSaysNo, switchSaysNo, empty, pity, crossed, possible}`. `possible` is true when none of the others is |
| `spotsLeft` | number of `possible` spots ("7 spots left") |
| `contradiction` | true when switches are on and they leave nothing even without hand crosses: "These cannot all be true. Somebody is fibbing." |
| `bottlesIn` | bottles received on this island: `{id, day, from, spot, clue, on}`. `on` is the "If this is true" switch. Today's appear from `gossip` on. Never says whether a clue is genuine |
| `bottlesOut` | bottles sent: `{id, day, to, spot, clue, card, passedFrom}`. `card` is `"own"`, `"forged"` or `"passed"`; `passedFrom` is a seat only for `"passed"` |
| `pities` | the parrot's private tips: `{day, spot, text}`. Always true |
| `results` | "My digs": `{day, spot, code, text}`, today's from `peek` on. **Show only while held.** `code` and `text` as in `peek`; `spot` is `null` for a captain who overslept (code `beach`) |
| `postDue` | in `delivery`: `{bottles}`, how many are floating to you (public anyway). Otherwise `null` |
| `blocked` | the captain you may not write to today, or `null` |
| `fedUpWith` | the captain you are fed up with today, or `null` |
| `aboard` | this captain has tapped Aboard |
| `write` | in `bottle`, see below |
| `ready` | in `scheme`: four booleans by seat (yours is `ready[seat]`) |
| `dig` | in `dig`: `{spots, choice, grace}`. `spots` can be chosen; `choice` is your locked spot or `null` |
| `peek` | in `peek`: `{day, code, text, done}`. Codes and texts: `sand` "SAND. Only sand." / `chest` "CHEST. Too heavy." / `empty` "EMPTY. As stamped." / `squabble` "SQUABBLE. No dig." / `beach` "OVERSLEPT. No dig." All five must look alike: same place, size and colour. Never sound or vibrate. `done` may show on this phone, but nowhere else |
| `spotlight` | in `spotlight`: `{seat, spot, you, said}`. When `you` is true and `said` is `null`: two equal buttons, always "Nothing here but sand!" first and "I found it!" second |
| `island` | in `inquest-scores`: `{outcome, before, gain, after}`, your own gold |
| `award` | your own scroll, from the moment the table has shown it: `{seat, key, title, amount, because}` |
| `winners` | in `crowned`: winning seats, otherwise `null` |

`write` is `{step, captains, spots, to, spot, sealedCard, grace, tieNote, cards}`. `tieNote` is one ready sentence, always the same, to print small beside the captain's own true clue: "Sending it most often wins ties."

- `step: "address"`: choose from `captains` (allowed seats) and `spots` (allowed spots). Send both together with `address`. That locks them for good.
- `step: "card"`: `to` and `spot` are locked and `cards` is dealt: `{id, kind, clue, from, fits}`. `kind` is `"own"` ("Your true clue"), `"forged"` ("Forgery") or `"passed"` ("NAME told you this"). `from` lists the seats that sent you this same wording earlier. `fits: false` needs the note "Doesn't fit the spot you named." It can appear on a forgery too (decision 17).
- `step: "sealed"`: `sealedCard` is the id of the chosen card. "Your bottle is corked. Look innocent."

During the Inquest and the ceremony, phones only say "Eyes on the table" and show the public gold.

## 5. Phases with examples

### harbour
Table:
```json
{"phase":"harbour","waiting":[0,1,2,3],"lamps":[false,false,false,false]}
```
Phone:
```json
{"phase":"harbour","yourMove":true,"seat":0}
```

### island
Table:
```json
{"phase":"island","canSkip":true,"shoreSeed":2904}
```
Phone (the first 3 of the 12 `map` entries are shown once, here; `map` is left out of the other examples):
```json
{"phase":"island","seat":0,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"spotsLeft":7,"aboard":true}
```
```json
[
  {"spot":0,"clueSaysNo":true,"switchSaysNo":false,"empty":false,"pity":false,"crossed":false,"possible":false},
  {"spot":1,"clueSaysNo":true,"switchSaysNo":false,"empty":false,"pity":false,"crossed":false,"possible":false},
  {"spot":2,"clueSaysNo":false,"switchSaysNo":false,"empty":false,"pity":false,"crossed":false,"possible":true}
]
```

### bottle
Table, day 2:
```json
{
  "phase": "bottle",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "waiting": [0,1,2,3],
  "shoreSeed": 2904,
  "lanes": [{"day":1,"from":0,"to":3},{"day":1,"from":1,"to":3},{"day":1,"from":2,"to":0},{"day":1,"from":3,"to":2}],
  "blocked": [3,3,0,2],
  "gossips": [{"day":1,"code":"G7","parts":["Somebody has a forged clue about skulls!"],"text":"Somebody has a forged clue about skulls!"}],
  "lamps": [false,false,false,false]
}
```
Phone, step `address`:
```json
{
  "phase": "bottle",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "yourMove": true,
  "seat": 0,
  "clue": {"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},
  "spotsLeft": 7,
  "bottlesIn": [{"id":12,"day":1,"from":2,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"on":false}],
  "bottlesOut": [{"id":10,"day":1,"to":3,"spot":7,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"card":"own","passedFrom":null}],
  "results": [{"day":1,"spot":6,"code":"sand","text":"SAND. Only sand."}],
  "blocked": 3,
  "aboard": true,
  "write": {"step":"address","captains":[1,2],"spots":[0,1,2,3,4,5,6,7,8,9,10,11],"to":null,"spot":null,"sealedCard":null,"grace":false,"tieNote":"Sending it most often wins ties.","cards":[]}
}
```
Phone, step `card`:
```json
{
  "phase": "bottle",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "yourMove": true,
  "seat": 0,
  "clue": {"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},
  "spotsLeft": 7,
  "bottlesIn": [{"id":12,"day":1,"from":2,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"on":false}],
  "bottlesOut": [{"id":10,"day":1,"to":3,"spot":7,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"card":"own","passedFrom":null}],
  "results": [{"day":1,"spot":6,"code":"sand","text":"SAND. Only sand."}],
  "blocked": 3,
  "aboard": true,
  "write": {
    "step": "card",
    "captains": [1,2],
    "spots": [0,1,2,3,4,5,6,7,8,9,10,11],
    "to": 2,
    "spot": 7,
    "sealedCard": null,
    "grace": false,
    "tieNote": "Sending it most often wins ties.",
    "cards": [
      {"id":"own","kind":"own","clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"from":[],"fits":true},
      {"id":"forged1","kind":"forged","clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"from":[],"fits":true},
      {"id":"forged2","kind":"forged","clue":{"id":3,"feature":"shore","yes":false,"text":"It is inland."},"from":[],"fits":true},
      {"id":"passed12","kind":"passed","clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"from":[2],"fits":false}
    ]
  }
}
```

### delivery
Table:
```json
{
  "phase": "delivery",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "shoreSeed": 2904,
  "lanes": [
    {"day":1,"from":0,"to":3},
    {"day":1,"from":1,"to":3},
    {"day":1,"from":2,"to":0},
    {"day":1,"from":3,"to":2},
    {"day":2,"from":0,"to":2},
    {"day":2,"from":1,"to":0},
    {"day":2,"from":2,"to":3},
    {"day":2,"from":3,"to":1}
  ],
  "blocked": [3,3,0,2],
  "gossips": [{"day":1,"code":"G7","parts":["Somebody has a forged clue about skulls!"],"text":"Somebody has a forged clue about skulls!"}]
}
```
Phone (today's post is not in `bottlesIn` yet):
```json
{
  "phase": "delivery",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "seat": 0,
  "clue": {"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},
  "spotsLeft": 7,
  "bottlesIn": [{"id":12,"day":1,"from":2,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"on":false}],
  "bottlesOut": [
    {"id":10,"day":1,"to":3,"spot":7,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"card":"own","passedFrom":null},
    {"id":20,"day":2,"to":2,"spot":7,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"card":"forged","passedFrom":null}
  ],
  "results": [{"day":1,"spot":6,"code":"sand","text":"SAND. Only sand."}],
  "postDue": {"bottles":1},
  "blocked": 3,
  "aboard": true
}
```

### gossip
Table:
```json
{
  "phase": "gossip",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "canSkip": true,
  "shoreSeed": 2904,
  "lanes": [
    {"day":1,"from":0,"to":3},
    {"day":1,"from":1,"to":3},
    {"day":1,"from":2,"to":0},
    {"day":1,"from":3,"to":2},
    {"day":2,"from":0,"to":2},
    {"day":2,"from":1,"to":0},
    {"day":2,"from":2,"to":3},
    {"day":2,"from":3,"to":1}
  ],
  "blocked": [3,3,0,2],
  "gossips": [
    {"day":1,"code":"G7","parts":["Somebody has a forged clue about skulls!"],"text":"Somebody has a forged clue about skulls!"},
    {"day":2,"code":"G4","parts":["Somebody's bottle says ",{"spot":7},"!"],"text":"Somebody's bottle says Lost Trousers!"}
  ]
}
```
Phone:
```json
{
  "phase": "gossip",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "seat": 0,
  "clue": {"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},
  "spotsLeft": 7,
  "bottlesIn": [
    {"id":12,"day":1,"from":2,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"on":false},
    {"id":21,"day":2,"from":1,"spot":10,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"on":false}
  ],
  "bottlesOut": [
    {"id":10,"day":1,"to":3,"spot":7,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"card":"own","passedFrom":null},
    {"id":20,"day":2,"to":2,"spot":7,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"card":"forged","passedFrom":null}
  ],
  "results": [{"day":1,"spot":6,"code":"sand","text":"SAND. Only sand."}],
  "blocked": 3,
  "aboard": true
}
```

### scheme
Table:
```json
{
  "phase": "scheme",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "waiting": [0,1,2,3],
  "canSkip": true,
  "shoreSeed": 2904,
  "lanes": [
    {"day":1,"from":0,"to":3},
    {"day":1,"from":1,"to":3},
    {"day":1,"from":2,"to":0},
    {"day":1,"from":3,"to":2},
    {"day":2,"from":0,"to":2},
    {"day":2,"from":1,"to":0},
    {"day":2,"from":2,"to":3},
    {"day":2,"from":3,"to":1}
  ],
  "blocked": [3,3,0,2],
  "gossips": [
    {"day":1,"code":"G7","parts":["Somebody has a forged clue about skulls!"],"text":"Somebody has a forged clue about skulls!"},
    {"day":2,"code":"G4","parts":["Somebody's bottle says ",{"spot":7},"!"],"text":"Somebody's bottle says Lost Trousers!"}
  ],
  "lamps": [false,false,false,false]
}
```
Phone:
```json
{
  "phase": "scheme",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "yourMove": true,
  "seat": 0,
  "clue": {"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},
  "spotsLeft": 7,
  "bottlesIn": [
    {"id":12,"day":1,"from":2,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"on":false},
    {"id":21,"day":2,"from":1,"spot":10,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"on":false}
  ],
  "bottlesOut": [
    {"id":10,"day":1,"to":3,"spot":7,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"card":"own","passedFrom":null},
    {"id":20,"day":2,"to":2,"spot":7,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"card":"forged","passedFrom":null}
  ],
  "results": [{"day":1,"spot":6,"code":"sand","text":"SAND. Only sand."}],
  "blocked": 3,
  "aboard": true,
  "ready": [false,false,false,false]
}
```

### dig
Table:
```json
{
  "phase": "dig",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "waiting": [0,1,2,3],
  "shoreSeed": 2904,
  "lanes": [
    {"day":1,"from":0,"to":3},
    {"day":1,"from":1,"to":3},
    {"day":1,"from":2,"to":0},
    {"day":1,"from":3,"to":2},
    {"day":2,"from":0,"to":2},
    {"day":2,"from":1,"to":0},
    {"day":2,"from":2,"to":3},
    {"day":2,"from":3,"to":1}
  ],
  "blocked": [3,3,0,2],
  "gossips": [
    {"day":1,"code":"G7","parts":["Somebody has a forged clue about skulls!"],"text":"Somebody has a forged clue about skulls!"},
    {"day":2,"code":"G4","parts":["Somebody's bottle says ",{"spot":7},"!"],"text":"Somebody's bottle says Lost Trousers!"}
  ],
  "lamps": [false,false,false,false]
}
```
Phone:
```json
{
  "phase": "dig",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "yourMove": true,
  "seat": 0,
  "clue": {"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},
  "spotsLeft": 7,
  "bottlesIn": [
    {"id":12,"day":1,"from":2,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"on":false},
    {"id":21,"day":2,"from":1,"spot":10,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"on":false}
  ],
  "bottlesOut": [
    {"id":10,"day":1,"to":3,"spot":7,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"card":"own","passedFrom":null},
    {"id":20,"day":2,"to":2,"spot":7,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"card":"forged","passedFrom":null}
  ],
  "results": [{"day":1,"spot":6,"code":"sand","text":"SAND. Only sand."}],
  "blocked": 3,
  "aboard": true,
  "dig": {"spots":[0,1,2,3,4,5,6,7,8,9,10,11],"choice":null,"grace":false}
}
```

### march
Table:
```json
{
  "phase": "march",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "shoreSeed": 2904,
  "lanes": [
    {"day":1,"from":0,"to":3},
    {"day":1,"from":1,"to":3},
    {"day":1,"from":2,"to":0},
    {"day":1,"from":3,"to":2},
    {"day":2,"from":0,"to":2},
    {"day":2,"from":1,"to":0},
    {"day":2,"from":2,"to":3},
    {"day":2,"from":3,"to":1}
  ],
  "blocked": [3,3,0,2],
  "gossips": [
    {"day":1,"code":"G7","parts":["Somebody has a forged clue about skulls!"],"text":"Somebody has a forged clue about skulls!"},
    {"day":2,"code":"G4","parts":["Somebody's bottle says ",{"spot":7},"!"],"text":"Somebody's bottle says Lost Trousers!"}
  ],
  "walks": [{"seat":0,"spot":10},{"seat":1,"spot":3},{"seat":2,"spot":3},{"seat":3,"spot":3}]
}
```
Phone (nothing new; "Eyes on the table"):
```json
{
  "phase": "march",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "seat": 0,
  "clue": {"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},
  "spotsLeft": 7,
  "bottlesIn": [
    {"id":12,"day":1,"from":2,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"on":false},
    {"id":21,"day":2,"from":1,"spot":10,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"on":false}
  ],
  "bottlesOut": [
    {"id":10,"day":1,"to":3,"spot":7,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"card":"own","passedFrom":null},
    {"id":20,"day":2,"to":2,"spot":7,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"card":"forged","passedFrom":null}
  ],
  "results": [{"day":1,"spot":6,"code":"sand","text":"SAND. Only sand."}],
  "blocked": 3,
  "aboard": true
}
```

### dug
Table, nothing raised, one shared empty hole:
```json
{
  "phase": "dug",
  "holes": [{"id":11,"day":1,"seat":1,"spot":1,"said":null},{"id":12,"day":1,"seat":2,"spot":8,"said":null}],
  "shoreSeed": 97294,
  "lanes": [{"day":1,"from":0,"to":1},{"day":1,"from":1,"to":0},{"day":1,"from":2,"to":1},{"day":1,"from":3,"to":0}],
  "gossips": [{"day":1,"code":"G9","parts":[{"seat":1}," or ",{"seat":2}," sent a forged clue. Maybe both!"],"text":"Ben or Cleo sent a forged clue. Maybe both!"}],
  "parrotTo": [2,3],
  "walks": [{"seat":0,"spot":2},{"seat":1,"spot":1},{"seat":2,"spot":8},{"seat":3,"spot":2}],
  "outcomes": [{"spot":1,"seats":[1],"outcome":"hole","gains":[]},{"spot":2,"seats":[0,3],"outcome":"empty","gains":[]},{"spot":8,"seats":[2],"outcome":"hole","gains":[]}]
}
```
Table, chest raised:
```json
{
  "phase": "dug",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"},
    {"id":20,"day":2,"seat":0,"spot":10,"said":null}
  ],
  "shoreSeed": 2904,
  "lanes": [
    {"day":1,"from":0,"to":3},
    {"day":1,"from":1,"to":3},
    {"day":1,"from":2,"to":0},
    {"day":1,"from":3,"to":2},
    {"day":2,"from":0,"to":2},
    {"day":2,"from":1,"to":0},
    {"day":2,"from":2,"to":3},
    {"day":2,"from":3,"to":1}
  ],
  "blocked": [3,3,0,2],
  "gossips": [
    {"day":1,"code":"G7","parts":["Somebody has a forged clue about skulls!"],"text":"Somebody has a forged clue about skulls!"},
    {"day":2,"code":"G4","parts":["Somebody's bottle says ",{"spot":7},"!"],"text":"Somebody's bottle says Lost Trousers!"}
  ],
  "walks": [{"seat":0,"spot":10},{"seat":1,"spot":3},{"seat":2,"spot":3},{"seat":3,"spot":3}],
  "outcomes": [
    {"spot":3,"seats":[1,2,3],"outcome":"raised","gains":[{"seat":1,"share":3,"bonus":0,"total":3},{"seat":2,"share":3,"bonus":2,"total":5},{"seat":3,"share":3,"bonus":0,"total":3}]},
    {"spot":10,"seats":[0],"outcome":"hole","gains":[]}
  ],
  "ended": "raised"
}
```
Phone (the lone result is **not** here yet; "Eyes on the table"):
```json
{
  "phase": "dug",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"},
    {"id":20,"day":2,"seat":0,"spot":10,"said":null}
  ],
  "seat": 0,
  "clue": {"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},
  "spotsLeft": 7,
  "bottlesIn": [
    {"id":12,"day":1,"from":2,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"on":false},
    {"id":21,"day":2,"from":1,"spot":10,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"on":false}
  ],
  "bottlesOut": [
    {"id":10,"day":1,"to":3,"spot":7,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"card":"own","passedFrom":null},
    {"id":20,"day":2,"to":2,"spot":7,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"card":"forged","passedFrom":null}
  ],
  "results": [{"day":1,"spot":6,"code":"sand","text":"SAND. Only sand."}],
  "blocked": 3,
  "aboard": true
}
```

### peek
Table (never shows who is done; when `lamps` turns to four `true`, `waiting` is empty and the spotlight follows):
```json
{
  "phase": "peek",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":null},
    {"id":10,"day":1,"seat":0,"spot":6,"said":null},
    {"id":11,"day":1,"seat":1,"spot":7,"said":null},
    {"id":13,"day":1,"seat":3,"spot":10,"said":null}
  ],
  "waiting": [0,1,2,3],
  "shoreSeed": 2904,
  "lanes": [{"day":1,"from":0,"to":3},{"day":1,"from":1,"to":3},{"day":1,"from":2,"to":0},{"day":1,"from":3,"to":2}],
  "gossips": [{"day":1,"code":"G7","parts":["Somebody has a forged clue about skulls!"],"text":"Somebody has a forged clue about skulls!"}],
  "parrotTo": [1],
  "lamps": [false,false,false,false],
  "upNext": [2,3,0,1]
}
```
Phone:
```json
{
  "phase": "peek",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":null},
    {"id":10,"day":1,"seat":0,"spot":6,"said":null},
    {"id":11,"day":1,"seat":1,"spot":7,"said":null},
    {"id":13,"day":1,"seat":3,"spot":10,"said":null}
  ],
  "yourMove": true,
  "seat": 0,
  "clue": {"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},
  "spotsLeft": 7,
  "bottlesIn": [{"id":12,"day":1,"from":2,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"on":false}],
  "bottlesOut": [{"id":10,"day":1,"to":3,"spot":7,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"card":"own","passedFrom":null}],
  "results": [{"day":1,"spot":6,"code":"sand","text":"SAND. Only sand."}],
  "aboard": true,
  "peek": {"day":1,"code":"sand","text":"SAND. Only sand.","done":false}
}
```

### spotlight
Table, waiting for the line:
```json
{
  "phase": "spotlight",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":null},
    {"id":10,"day":1,"seat":0,"spot":6,"said":null},
    {"id":11,"day":1,"seat":1,"spot":7,"said":null},
    {"id":13,"day":1,"seat":3,"spot":10,"said":null}
  ],
  "waiting": [2],
  "shoreSeed": 2904,
  "lanes": [{"day":1,"from":0,"to":3},{"day":1,"from":1,"to":3},{"day":1,"from":2,"to":0},{"day":1,"from":3,"to":2}],
  "gossips": [{"day":1,"code":"G7","parts":["Somebody has a forged clue about skulls!"],"text":"Somebody has a forged clue about skulls!"}],
  "parrotTo": [1],
  "speaker": {"seat":2,"spot":3,"said":null,"caption":"A likely story."},
  "upNext": [3,0,1]
}
```
Table, spoken:
```json
{
  "phase": "spotlight",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":null},
    {"id":11,"day":1,"seat":1,"spot":7,"said":null},
    {"id":13,"day":1,"seat":3,"spot":10,"said":null}
  ],
  "canSkip": true,
  "shoreSeed": 2904,
  "lanes": [{"day":1,"from":0,"to":3},{"day":1,"from":1,"to":3},{"day":1,"from":2,"to":0},{"day":1,"from":3,"to":2}],
  "gossips": [{"day":1,"code":"G7","parts":["Somebody has a forged clue about skulls!"],"text":"Somebody has a forged clue about skulls!"}],
  "parrotTo": [1],
  "speaker": {"seat":2,"spot":3,"said":"sand","caption":"A likely story."},
  "upNext": [3,0,1]
}
```
Phone of the speaker:
```json
{
  "phase": "spotlight",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":null},
    {"id":10,"day":1,"seat":0,"spot":6,"said":null},
    {"id":11,"day":1,"seat":1,"spot":7,"said":null},
    {"id":13,"day":1,"seat":3,"spot":10,"said":null}
  ],
  "yourMove": true,
  "seat": 2,
  "clue": {"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},
  "spotsLeft": 7,
  "bottlesIn": [{"id":13,"day":1,"from":3,"spot":10,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"on":false}],
  "bottlesOut": [{"id":12,"day":1,"to":0,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"card":"own","passedFrom":null}],
  "results": [{"day":1,"spot":3,"code":"chest","text":"CHEST. Too heavy."}],
  "aboard": true,
  "spotlight": {"seat":2,"spot":3,"you":true,"said":null}
}
```

### sunset
Table:
```json
{
  "phase": "sunset",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "canSkip": true,
  "shoreSeed": 2904,
  "lanes": [{"day":1,"from":0,"to":3},{"day":1,"from":1,"to":3},{"day":1,"from":2,"to":0},{"day":1,"from":3,"to":2}],
  "gossips": [{"day":1,"code":"G7","parts":["Somebody has a forged clue about skulls!"],"text":"Somebody has a forged clue about skulls!"}],
  "parrotTo": [1]
}
```
Phone:
```json
{
  "phase": "sunset",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"}
  ],
  "seat": 0,
  "clue": {"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},
  "spotsLeft": 7,
  "bottlesIn": [{"id":12,"day":1,"from":2,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"on":false}],
  "bottlesOut": [{"id":10,"day":1,"to":3,"spot":7,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"card":"own","passedFrom":null}],
  "results": [{"day":1,"spot":6,"code":"sand","text":"SAND. Only sand."}],
  "aboard": true
}
```

## 6. The Inquest

`inquest` always has `{step, chest, clues, days, lines, linesTotal, unspoken, scores}`. It fills up as the steps go by and never holds more than has been revealed. (`linesTotal` only counts the lines, for a tidy layout.)

- `step`: 1 to 5.
- `chest`: `{spot, outcome, day, gains, sympathy, missed}`. `outcome` is `"raised"`, `"monkeys"` or `"tide"`; `gains` as in `outcomes`; `sympathy` is the seat standing alone on the chest when the tide took it, or `null`. `missed` is usually `[]`; otherwise `[{day, seats:[a, b]}]`: a fed-up pair squabbled right on the chest that day and never noticed. Only told here: "On day 2 Ana and Ben stood on the chest, arguing."
- `clues`: revealed so far, in seat order: `{seat, clue, crossed, left}`. `crossed` are the spots this clue strikes off, `left` those that remain. After the fourth, `left` is the chest alone. Sometimes three clues are already enough: then `left` holds one spot after the third and the fourth crosses off nothing.
- `days`: revealed so far: `{day, bottles, pities, gossip}`. A bottle is `{id, day, from, to, spot, clue, passedFrom, stamp, rightSpot}`. `stamp`: `"genuine"` GENUINE, `"forged"` FORGED in red, `"accident"` FORGED BUT TRUE BY ACCIDENT. If `passedFrom` is a seat, add PASSED ON FROM NAME beside the stamp. `rightSpot`: it named the chest's spot. `pities` is `[{seat, spot}]`. `gossip` is `{text, parts, hic}`; `hic: true` gets the stamp HIC! (tipsy parrot only).
- `lines`: revealed so far: `{id, day, seat, spot, said, truth, lie}`. `truth` is `"sand"` or `"chest"`. Gong when `lie` is true.
- `unspoken`: lone holes from the last day, which had no spotlight: same shape with `said: null`. All shown at once when `inquest-lines` begins, while `lines` is still empty.
- `scores`: four `{seat, before, gain, after}`, only in step 5.

The other table fields (`holes`, `stamps`, `lanes`, `gossips`) stay available so that the map can remain; the examples leave them out.

### inquest-chest
```json
{
  "phase": "inquest-chest",
  "canSkip": true,
  "ended": "raised",
  "inquest": {
    "step": 1,
    "chest": {"spot":3,"outcome":"raised","day":2,"gains":[{"seat":1,"share":3,"bonus":0,"total":3},{"seat":2,"share":3,"bonus":2,"total":5},{"seat":3,"share":3,"bonus":0,"total":3}],"sympathy":null,"missed":[]},
    "clues": [],
    "days": [],
    "lines": [],
    "linesTotal": 4,
    "unspoken": [],
    "scores": null
  }
}
```
### inquest-clues (first clue)
```json
{
  "phase": "inquest-clues",
  "canSkip": true,
  "ended": "raised",
  "inquest": {
    "step": 2,
    "chest": {"spot":3,"outcome":"raised","day":2,"gains":[{"seat":1,"share":3,"bonus":0,"total":3},{"seat":2,"share":3,"bonus":2,"total":5},{"seat":3,"share":3,"bonus":0,"total":3}],"sympathy":null,"missed":[]},
    "clues": [{"seat":0,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"crossed":[0,1,4,5,9],"left":[2,3,6,7,8,10,11]}],
    "days": [],
    "lines": [],
    "linesTotal": 4,
    "unspoken": [],
    "scores": null
  }
}
```
### inquest-bottles (first day)
```json
{
  "phase": "inquest-bottles",
  "canSkip": true,
  "ended": "raised",
  "inquest": {
    "step": 3,
    "chest": {"spot":3,"outcome":"raised","day":2,"gains":[{"seat":1,"share":3,"bonus":0,"total":3},{"seat":2,"share":3,"bonus":2,"total":5},{"seat":3,"share":3,"bonus":0,"total":3}],"sympathy":null,"missed":[]},
    "clues": [
      {"seat":0,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"crossed":[0,1,4,5,9],"left":[2,3,6,7,8,10,11]},
      {"seat":1,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"crossed":[2,8,11],"left":[3,6,7,10]},
      {"seat":2,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"crossed":[7,10],"left":[3,6]},
      {"seat":3,"clue":{"id":2,"feature":"shore","yes":true,"text":"It is on the shore."},"crossed":[6],"left":[3]}
    ],
    "days": [
      {"day":1,"bottles":[{"id":10,"day":1,"from":0,"to":3,"spot":7,"clue":{"id":8,"feature":"campfire","yes":true,"text":"There is a campfire."},"passedFrom":null,"stamp":"genuine","rightSpot":false},{"id":11,"day":1,"from":1,"to":3,"spot":6,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"passedFrom":null,"stamp":"genuine","rightSpot":false},{"id":12,"day":1,"from":2,"to":0,"spot":1,"clue":{"id":4,"feature":"palm","yes":true,"text":"There is a palm tree."},"passedFrom":null,"stamp":"genuine","rightSpot":false},{"id":13,"day":1,"from":3,"to":2,"spot":10,"clue":{"id":6,"feature":"skull","yes":true,"text":"There is a skull."},"passedFrom":null,"stamp":"accident","rightSpot":false}],"pities":[{"seat":1,"spot":1}],"gossip":{"text":"Somebody has a forged clue about skulls!","parts":["Somebody has a forged clue about skulls!"],"hic":false}}
    ],
    "lines": [],
    "linesTotal": 4,
    "unspoken": [],
    "scores": null
  }
}
```
### inquest-lines (second line)
Only the new parts of `inquest`:
```json
{
  "step": 4,
  "lines": [{"id":12,"day":1,"seat":2,"spot":3,"said":"sand","truth":"chest","lie":true},{"id":10,"day":1,"seat":0,"spot":6,"said":"found","truth":"sand","lie":true}],
  "linesTotal": 4,
  "unspoken": [{"id":20,"day":2,"seat":0,"spot":10,"said":null,"truth":"sand","lie":false}]
}
```
### inquest-scores
Only the new part of `inquest`:
```json
{
  "step": 5,
  "scores": [{"seat":0,"before":0,"gain":0,"after":0},{"seat":1,"before":0,"gain":3,"after":3},{"seat":2,"before":0,"gain":5,"after":5},{"seat":3,"before":0,"gain":3,"after":3}]
}
```
Phone in `inquest-scores` (the other four phases are the same without `island`):
```json
{
  "phase": "inquest-scores",
  "holes": [
    {"id":12,"day":1,"seat":2,"spot":3,"said":"sand"},
    {"id":10,"day":1,"seat":0,"spot":6,"said":"found"},
    {"id":11,"day":1,"seat":1,"spot":7,"said":"sand"},
    {"id":13,"day":1,"seat":3,"spot":10,"said":"found"},
    {"id":20,"day":2,"seat":0,"spot":10,"said":null}
  ],
  "seat": 0,
  "aboard": true,
  "island": {"outcome":"raised","before":0,"gain":0,"after":0}
}
```

## 7. Ending

`ceremony.awards` holds the scrolls shown so far, in seat order (0 when the phase begins, then 1 to 4): `{seat, key, title, amount, because}`. `key` is `liar`, `forger`, `fool`, `crasher`, `monkeys`, `postmaster`, `inspector` or `parrot`, for the picture on the scroll. `because` is one ready sentence. `amount` is seconds for `liar`, otherwise a count. `winners` stays `[]` until `crowned`. `forgeries` is the number of forged bottles by seat. `trueClues` is the number of times each seat sent its own true clue (passed-on clues do not count), which breaks ties for the most gold. (The `trueClues` numbers in the examples are made up; the rest is from the real game.)

### ceremony (second award)
```json
{
  "phase": "ceremony",
  "canSkip": true,
  "ended": "raised",
  "ceremony": {
    "awards": [
      {"seat":0,"key":"fool","title":"Most Trusting Fool","amount":1,"because":"Followed a forged bottle once, full of hope."},
      {"seat":1,"key":"monkeys","title":"Friend of the Monkeys","amount":1,"because":"Left the ship to the monkeys once."}
    ],
    "winners": [],
    "forgeries": [2,0,3,2],
    "trueClues": [4,6,2,4]
  }
}
```
### crowned
Table:
```json
{
  "phase": "crowned",
  "ended": "raised",
  "ceremony": {
    "awards": [
      {"seat":0,"key":"fool","title":"Most Trusting Fool","amount":1,"because":"Followed a forged bottle once, full of hope."},
      {"seat":1,"key":"monkeys","title":"Friend of the Monkeys","amount":1,"because":"Left the ship to the monkeys once."},
      {"seat":2,"key":"liar","title":"Longest Time Spent Lying About Sand","amount":59,"because":"Stood by a barefaced lie for 59 s."},
      {"seat":3,"key":"forger","title":"Most Shameless Forgery","amount":1,"because":"One forgery sent a captain exactly where it said."}
    ],
    "winners": [2],
    "forgeries": [2,0,3,2],
    "trueClues": [4,6,2,4]
  }
}
```
Phone:
```json
{
  "phase": "crowned",
  "holes": [{"id":11,"day":1,"seat":1,"spot":1,"said":"sand"},{"id":12,"day":1,"seat":2,"spot":8,"said":"sand"},{"id":21,"day":2,"seat":1,"spot":8,"said":null}],
  "seat": 0,
  "aboard": true,
  "award": {"seat":0,"key":"fool","title":"Most Trusting Fool","amount":1,"because":"Followed a forged bottle once, full of hope."},
  "winners": [2]
}
```
Result for the shell:
```json
{"headline":"Admiral Cleo, by a whisker!","detail":"Gold: Ana 6, Ben 3, Cleo 11, Dan 9.","winners":[2]}
```

## 8. Actions

A refused action returns a friendly sentence, which the shell shows.

| Action | From | When | Limits |
|---|---|---|---|
| `{type:'aboard'}` | phone | `harbour` | once |
| `{type:'options', long, tipsy}` | phone or table | `harbour` | both booleans, always send both |
| `{type:'address', to, spot}` | phone | `bottle`, step `address` | `to` in `write.captains`, `spot` in `write.spots`. Final |
| `{type:'seal', card}` | phone | `bottle`, step `card` | `card` is an `id` from `write.cards`. Final |
| `{type:'ready', on}` | phone | `scheme` | boolean, can be undone until all four are ready |
| `{type:'dig', spot}` | phone | `dig` | `spot` in `dig.spots`. Final, so ask with a Confirm button |
| `{type:'peekDone'}` | phone | `peek` | offer after the first hold. Repeating it is harmless |
| `{type:'speak', line}` | phone | `spotlight`, when `you` | `line` is `'sand'` or `'found'`. Final |
| `{type:'switch', bottle, on}` | phone | `island` to `sunset` | `bottle` is an `id` from `bottlesIn` |
| `{type:'cross', spot, on}` | phone | `island` to `sunset` | any spot: cross it out by hand or restore it |
| `{type:'next'}` | table only | when `canSkip` | moves on at once |

## 9. Events (table only, for sound and movement)

All are public and safe to act on straight away. The view that arrives with them is already up to date.

| Event | Data | Suggested sound |
|---|---|---|
| `aboard` | `{seat}` | soft bell |
| `island` | `{n, value}` | concertina, map unrolling |
| `sealed` | `{seat}` | cork pop |
| `bell` | `{phase}`: `bottle` or `dig` has gone into grace, or `scheme` ran out | one soft ship's bell |
| `deliver` | `{lanes:[{day, from, to}], parrotTo:[seat], rum:[seat]}` | bloop per bottle |
| `squawk` | `{day}` | rude two-note squawk |
| `ready` | `{seat, on}` | tick |
| `shovels` | `{day}`: the `dig` phase begins | |
| `shovel` | `{seat}` | shovel raised |
| `march` | `{walks}` as in the view | snare |
| `dug` | `{outcomes, ended}` as in the view | the same shovel for every `hole`; stamp, tin clatter, fanfare or monkeys for the others |
| `peek` | `{day}` | |
| `lamps` | `{day}`: all four peek lamps light together | soft bell |
| `spotlight` | `{seat, spot}` | drum roll, then held silence |
| `speak` | `{seat, spot, said}` | never different for truth and lie |
| `sunset` | `{day}` | waves |
| `chest` | `{spot, outcome}`: the Inquest begins | |
| `clue` | `{n}`: 1 to 4 | pencil |
| `bottles` | `{day}` | cork, then a stamp thump per forgery |
| `line` | `{n, seat, lie}` | gong if `lie` |
| `scores` | `{gold:[4]}` | coins |
| `ceremony` | `null` | |
| `award` | `{seat}` | scroll |
| `crown` | `{winners:[seat]}` | fanfare |

## 10. Decisions

Where the SPEC left room, or did not fit the kit:

1. **Lobby.** The shell already does joining, names, colours, pause and rules, so those SPEC screens are not rebuilt. What is left (epithets, Standard or Long, Tipsy Parrot) is the short `harbour` phase. Phones may flip the switches too.
2. **MARCH** is split into `march` (walking) and `dug` (outcome) so that a reload lands on the right picture.
3. **PEEK** lists all four seats as waiting until it ends, because the shell shows who is still needed and nobody should be seen to stare. The four lamps light together once all are done or time is up (EDITS.json).
4. **Spotlight bubble** stays 4 s after speaking.
5. **Own lone sand** is not marked on the notebook map, because that would undo hold-to-peek for anyone glancing over. Players can cross it out by hand. Bots do use it.
6. **Same wording twice** among the clue cards is one card, in the order own clue, forgery, earliest passed on (EDITS.json). So choosing a forgery that you also received counts as your own forgery; `from` still shows who else sent it. The dealer avoids such forgeries when it can (decision 18).
7. **Awards** use game time (pauses excluded) for "Longest Time Spent Lying About Sand", counted from the first such lie on each island, and need at least one second.
8. **Ties for the most gold** go to the captain who sent their own true clue most often; if that is level too, they share the crown. The SPEC gave ties to the most forgeries, but then always forging won 37% of games (audit/balance.md). A passed-on clue never counts, even if it turns out genuine: one card, "Your true clue", is the whole rule. **Everybody on 0 gold** still follows the tie-break, so someone commands an empty ship.
9. **Party Crasher** counts raisings by two or three, not monkey thefts.
10. **A tipsy parrot with no bottles to talk about** says "Nobody wrote a word. Squawk!", which is true, so that day has no HIC! On the lying day it never says "Somebody is recommending a spot they KNOW is wrong!" when a writer had been told so by the parrot, or had stood on the chest somewhere else: that would be true.
11. **Parrot's Pity with three or fewer spots left** prefers a spot the parrot has not already named to that captain.
12. **Unsealed bottle** with a locked address: nothing is sent and the address stays secret.
13. **Skipping.** `next` works in talk, gossip, sunset, Inquest and ceremony, never while someone still owes a secret choice or a spotlight line. In the first 1.5 s of `island`, `scheme` and `inquest-scores` it is refused ("Not just yet."), so that a double press cannot swallow the talk or the scores.
14. **"Nobody has stood on the chest yet!"** is never said once a fed-up pair has squabbled on the chest, because they did stand there. Nothing else gives the squabble away until the Inquest (`chest.missed`): that spot still shows only `squabble`.
15. **Lost phones.** A game cannot see connections, so the pause rules of the SPEC and EDITS.json belong to the shell. Every phase has its own time limit and a harmless default (no bottle, no dig, "..."), so a sleeping phone never blocks the game.
16. **The map does not give the chest away.** With the SPEC's `PAIR_MIN` 4 and `TRIPLE_MIN` 2 only one spot on a public map could usually hold the chest, and it could be spotted by eye: a captain who noticed won 59% of games. Now `PAIR_MIN` is 3, `TRIPLE_MIN` is 1 and a map is used only if at least 6 spots could hold the chest (`CHESTS_MIN`). The same trick now wins about 10% (fair is 25%). Two true clues leave at least 3 spots, three leave at least 1. A chest may return to a spot used on an earlier island: avoiding those spots, as the SPEC asks, would be a hint nobody is told about.
17. **A clue that does not fit its spot proves nothing.** The SPEC makes both forgeries fit the named spot, so on day 1 a clue that did not fit was certainly the sender's true clue. Now, when the sender's own clue does not fit the spot, one of the two forgeries does not fit it either.
18. **Forgeries avoid wordings the sender was already sent,** unless fewer than two others remain, so that a received clue stays on offer as "NAME told you this".
19. **A tie shows its numbers:** the result line lists the own true clues sent by each captain who is level on gold.
20. **The finder's bonus grows: 2, 3, then 6** (7 on a fourth island), instead of the SPEC's 2 everywhere (decision of the lead). Everybody who lifts gets the same share, so with 2 a captain more than 2 behind each of the others could not win the last island whatever happened. Measured, 1,000 games each: somebody out before the last island 50.6% of games with 2, 46.6% with a last island worth 15, **7.7% with 2, 3, 6**; winner was last or equal last 3.5%, 3.5%, 6.4%. No strategy gains from it (audit/balance.md). The island sign, the scroll and howToPlay name the bonus. The SPEC's worked example therefore ends 10, 22, 8, 19.
21. **Monkeys stay as they are.** With thinking robots they come on 20% of islands: half of all games see no theft, 41% one, 9% two or more. That is a threat, not the usual end.
22. **Clue cards on small phones** (under 700 px high): the copy of the chosen clue on the letter is hidden, and so is the line about forgeries once there are more than three cards. Notes on a card fit one line.
