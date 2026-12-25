# Somebody's Heavy: views, actions, events

Written from `game.js`; every example below is printed by the real code playing the SPEC's worked example (0 Ana, 1 Ben, 2 Carla, 3 Dan).
Players are always seats 0 to 3. Turn a seat into a name, colour and shape with `api.players[seat]` and `api.token()`.

**Shorthand in this file only:** `R(2-5)` stands for a full relic object. The views always contain the whole object:

```js
{ id: '2-5', name: 'Bronze Idol', floor: 2, material: 'bronze', shape: 'idol', weight: 5, value: 14 }
```

- `id` is `"floor-weight"`. `shape`: `cup mask drum urn idol` (weight 1 to 5). `material`: `clay bronze silver gold` (floor 1 to 4).
- Lists of relics are always sorted by weight, then floor. The order never hints at an owner.
- Clue objects: `{ key: 'calm', word: 'Calm', range: '6 or more to spare', line: 'Barely noticed you.' }`, likewise `creaking` and `screaming`.

## The flow

| phase | steps, in order (length) | who is waiting | what the room does |
|---|---|---|---|
| `deal` | no timer | seats that have not posted | look at your strand, post a first claim |
| `claims` | 5 s | nobody | four claims flip together |
| `descend` | 3 s | nobody | cage drops to `floor`, its 5 relics light up |
| `haggle` | 15 s, or all Ready | seats not Ready | who takes what |
| `reach` | no timer | seats not locked | pick a relic in secret |
| `grab` | `dark` 1.5 s, `taken` 2.4 s, `crumble` 2.8 s (left out if nothing crumbled), `load` 3.6 s | nobody | lanterns dim, relics go, dust, load counts up |
| `talk` | 30 s, or all Ready (not on floor 4) | seats not Ready | deeper or up? |
| `vote` | no timer | seats not locked | secret vote |
| `voteReveal` | `dark` 1.2 s, `count` 3.6 s | nobody | the count, no names; then `descend` or `argue` |
| `argue` | 40 s, or 15 s if `certain`, or all Ready | seats not Ready | who is heavy, who is lying |
| `throw` | no timer | seats not locked | throw, nothing or Search |
| `throwReveal` | `dark` 1.2 s, `fall` 5 s | nobody | what fell |
| `search` | for each Search: `name` 1.9 s, `open` 2.8 s, `verdict` 4.6 s | nobody | a bag opens |
| `haul` | `strain0` `strain1` `strain2` `strain3` 1.25 s each, `silence` 2 s | nobody | the same every time |
| `hold` | `clue` 4.8 s, `fray` 4.5 s (no `fray` when the surface is reached) | nobody | up one floor; then `argue` or `surface` |
| `snap` | `crack` 2.4 s, `strand0` to `strand3` 1.7 s each, `sum` 2.6 s, `bags` 4.5 s, `losses` 6 s | nobody | the truth |
| `surface` | `light` 2.2 s, `bags` 5 s | nobody | everything is banked |
| `confession` | `strands`, `hands`, `throws`: 25 s each, or all Ready | seats not Ready | who did what |
| `scores` | 20 s, or all Ready | seats not Ready | then `deal`, or `final` after expedition 3 |
| `final` | the game is over | nobody | winner and awards |

`argue` to `hold` repeats once per floor. If the cage is empty when `argue` would start, or after throws and searches, the game jumps to `surface` with `show.empty: true`.
In the three timed talk phases, `confession` and `scores`, a seat is "waiting" until it taps Ready, but the timer moves the game on without it. In `deal`, `reach`, `vote` and `throw` there is **no timer at all**: the game never chooses for a player.

## Table view

The complete view, during `argue`:

```js
{
  phase: 'argue',
  step: null,
  waiting: [ 0, 1, 2, 3 ],
  done: 0,
  turn: 22,
  title: 'Argue',
  line: 'Who is heavy? Who is lying? Last chance to change your number.',
  darkShaft: false,
  expedition: 1,
  expeditions: 3,
  times: 1,
  floor: 1,
  depth: 2,
  direction: 'up',
  haulsLeft: 1,
  certain: false,
  load: 18,
  claimSum: 17,
  rope: {
    min: 12,
    max: 28,
    clues: [
      { key: 'calm', word: 'Calm', range: '6 or more to spare', line: 'Barely noticed you.' },
      { key: 'creaking', word: 'Creaking', range: '2 to 5 to spare', line: 'It is thinking about it.' },
      { key: 'screaming', word: 'Screaming', range: '0 or 1 to spare', line: 'That was far too close.' }
    ]
  },
  lastHaul: { load: 18, clue: { key: 'creaking', word: 'Creaking', range: '2 to 5 to spare', line: 'It is thinking about it.' } },
  cage: [ R(2-2), R(2-3), R(1-4), R(2-4), R(2-5) ],
  shaft: [
    {
      floor: 1,
      material: 'clay',
      visited: true,
      relics: [ R(1-1, status: 'left'), R(1-2, status: 'left'), R(1-3, status: 'taken'), R(1-4, status: 'taken'), R(1-5, status: 'crumbled') ]
    },
    {
      floor: 2,
      material: 'bronze',
      visited: true,
      relics: [ R(2-1, status: 'left'), R(2-2, status: 'taken'), R(2-3, status: 'taken'), R(2-4, status: 'taken'), R(2-5, status: 'taken') ]
    },
    {
      floor: 3,
      material: 'silver',
      visited: false,
      relics: [ R(3-1, status: 'there'), R(3-2, status: 'there'), R(3-3, status: 'there'), R(3-4, status: 'there'), R(3-5, status: 'there') ]
    },
    {
      floor: 4,
      material: 'gold',
      visited: false,
      relics: [ R(4-1, status: 'there'), R(4-2, status: 'there'), R(4-3, status: 'there'), R(4-4, status: 'there'), R(4-5, status: 'there') ]
    }
  ],
  players: [
    { seat: 0, lantern: 'sun', claim: 4, banked: 0, searchUsed: false, past: null },
    { seat: 1, lantern: 'moon', claim: 2, banked: 0, searchUsed: false, past: null },
    { seat: 2, lantern: 'fish', claim: 3, banked: 0, searchUsed: false, past: null },
    { seat: 3, lantern: 'key', claim: 8, banked: 0, searchUsed: false, past: null }
  ],
  history: {
    floors: [
      {
        floor: 1,
        taken: [ R(1-3), R(1-4) ],
        crumbled: [ R(1-5) ],
        left: [ R(1-1), R(1-2) ],
        vote: { deeper: 3, up: 1, goes: 'deeper', line: 'Down we go.' }
      },
      {
        floor: 2,
        taken: [ R(2-2), R(2-3), R(2-4), R(2-5) ],
        crumbled: [],
        left: [ R(2-1) ],
        vote: { deeper: 1, up: 3, goes: 'up', line: 'Up. Hold on to something.' }
      }
    ],
    hauls: [ { haul: 1, from: 2, loadFrom: 21, loadTo: 18, fell: 1, relics: [ R(1-3) ], nothing: 3, searches: [], result: 'creaking' } ]
  },
  show: null
}
```

| field | meaning |
|---|---|
| `phase`, `step` | see the flow. `step` is `null` for phases without steps |
| `waiting`, `done` | seats still needed; `done` is how many of 4 are locked or Ready (`null` when nobody has to act). Show "3 of 4 done" |
| `turn` | goes up with every phase, confession page and Search. Use it to know that a new round began |
| `title`, `line` | ready-made phase title and one line of instruction |
| `darkShaft` | the Dark Shaft twist is on, see below |
| `expedition`, `expeditions` | 1 to 3, and 3 |
| `times` | 2 on the last trip, otherwise 1: everything banked on this trip is multiplied by it. Coins shown before banking (relics, `thanks`, `spoils`, `coins`) are never doubled; `banked`, `gained` and `total` always are |
| `floor` | where the cage is, 0 is the surface. Drops at `descend`, climbs at the start of `hold` |
| `depth` | deepest floor reached in this expedition |
| `direction` | `'down'` or `'up'` |
| `haulsLeft` | hauls to daylight (equals `floor`) |
| `certain` | in `argue` and `throw`: this lift cannot snap. Show the banner |
| `load` | TOTAL LOAD. It changes at `grab:load`, `throwReveal:fall`, `search:verdict`. 0 from `confession` on |
| `claimSum` | CLAIMS ADD UP TO. `null` until the first claims are shown |
| `rope` | the small print: `min`, `max`, and the three clue ranges |
| `lastHaul` | `null`, or `{load, clue}` of the last haul that held in this expedition. Highlight this clue |
| `cage` | every relic in the cage without owners; `null` in Dark Shaft |
| `shaft` | the four floors, each `{floor, material, visited, relics}`. Each relic has all relic fields plus `status`: `there`, `taken`, `crumbled`, `left`, or `unknown` (Dark Shaft only) |
| `players` | `{seat, lantern, claim, banked, searchUsed, past}`. `claim` is `null` in `deal`. `banked` is the game total. `lantern` is `sun moon fish key`. `past` is `null` in expedition 1, later `{threw, lies}`: total weight thrown and lies told in the finished expeditions, which the Confession has made public |
| `history` | everything public in this expedition, see below |
| `show` | what this phase shows, see each phase. `null` when there is nothing extra |

`history`, here at the end of expedition 1. `vote` is `null` until counted. A haul appears at `throwReveal:fall`; its `loadTo` is `null` until the haul starts and its `result` (`calm creaking screaming snap`) is `null` until known.

```js
{
  floors: [
    {
      floor: 1,
      taken: [ R(1-3), R(1-4) ],
      crumbled: [ R(1-5) ],
      left: [ R(1-1), R(1-2) ],
      vote: { deeper: 3, up: 1, goes: 'deeper', line: 'Down we go.' }
    },
    {
      floor: 2,
      taken: [ R(2-2), R(2-3), R(2-4), R(2-5) ],
      crumbled: [],
      left: [ R(2-1) ],
      vote: { deeper: 1, up: 3, goes: 'up', line: 'Up. Hold on to something.' }
    }
  ],
  hauls: [
    { haul: 1, from: 2, loadFrom: 21, loadTo: 18, fell: 1, relics: [ R(1-3) ], nothing: 3, searches: [], result: 'creaking' },
    {
      haul: 2,
      from: 1,
      loadFrom: 18,
      loadTo: 14,
      fell: 0,
      relics: [],
      nothing: 3,
      searches: [ { searcher: 0, target: 2, correct: true, payer: 2, relic: R(1-4) } ],
      result: 'creaking'
    }
  ]
}
```

### What `show` holds in each phase

`deal`, `claims`, `descend`, `haggle`, `reach`, `argue`, `throw`: `show` is `null`. Use the common fields (the current floor is `shaft[floor - 1]`; claims are in `players`).

**`grab`**: `taken` is null in `dark`, `crumbled` until `crumble`, `left` and `loadTo` until `load`. `loadTo` minus `loadFrom` is the count-up. `lines` are ready to show, one for each crumbled relic.

```js
// taken
{ taken: [ R(1-3), R(1-4) ], crumbled: null, left: null, lines: [], loadFrom: 0, loadTo: null }
// load
{
  taken: [ R(1-3), R(1-4) ],
  crumbled: [ R(1-5) ],
  left: [ R(1-1), R(1-2) ],
  lines: [ 'Hands met on the Clay Idol! It crumbles.' ],
  loadFrom: 0,
  loadTo: 7
}
```

**`talk` and `vote`**: the signpost.

```js
// talk
{ deeper: { floor: 2, bonus: 3, hauls: 2 }, up: { hauls: 1 } }
```

**`voteReveal`**: `null` in `dark`.

```js
// count
{ deeper: 3, up: 1, goes: 'deeper', line: 'Down we go.' }
```

**`throwReveal`**: `null` in `dark`. `searching` means at least one Search follows.

```js
// fall
{ fell: 1, relics: [ R(1-3) ], nothing: 3, searching: false, loadFrom: 21, loadTo: 18, line: 'One thing fell. Three of you threw nothing.' }
```

**`search`**: `index` of `count`. `bag` and `weight` are null in `name`, `verdict` is null before `verdict`. `payer` loses `relic` (which may be null); `already` means the target was caught by an earlier Search and pays nothing more. `coins` is what this Search will pay the searcher in daylight: the value of the relic that being caught cost the target, for every seat that was right, otherwise 0.

```js
// name
{ index: 1, count: 1, searcher: 0, target: 2, bag: null, weight: null, gone: [], verdict: null }
// verdict
{
  index: 1,
  count: 1,
  searcher: 0,
  target: 2,
  bag: [ R(2-3), R(1-4) ],
  weight: 7,
  gone: [],
  verdict: { correct: true, payer: 2, relic: R(1-4), already: false, coins: 8 }
}
```

**`haul`**: `strain` is the seat whose strand is pulled, `null` in `silence`.

```js
// strain2
{ strain: 2, load: 18 }
```

**`hold`**: `frayed` turns true in `fray`.

```js
// fray
{ clue: { key: 'creaking', word: 'Creaking', range: '2 to 5 to spare', line: 'It is thinking about it.' }, load: 18, frayed: true }
```

**`snap`**: `strands` fill up one at a time, `running` is their total so far, `rope` comes at `sum`, `bags` at `bags`. In `bags`, each `lost`, `thanks`, `spoils` and `banked` is still `null`. After a snap `thanks` and `spoils` are always 0.

```js
// strand1
{ line: 'Gravity sends its regards.', load: 18, strands: [ 6, 3, null, null ], running: 9, rope: null, bags: null }
// losses
{
  line: 'Gravity sends its regards.',
  load: 18,
  strands: [ 6, 3, 3, 4 ],
  running: 16,
  rope: 16,
  bags: [
    { seat: 0, weight: 5, value: 14, heaviest: false, relics: [ R(2-5, lost: true) ], thanks: 0, spoils: 0, banked: 0 },
    { seat: 1, weight: 4, value: 11, heaviest: false, relics: [ R(2-4, lost: true) ], thanks: 0, spoils: 0, banked: 0 },
    { seat: 2, weight: 7, value: 16, heaviest: true, relics: [ R(2-3, lost: true), R(1-4, lost: true) ], thanks: 0, spoils: 0, banked: 0 },
    { seat: 3, weight: 2, value: 6, heaviest: false, relics: [ R(2-2, lost: true) ], thanks: 0, spoils: 0, banked: 0 }
  ]
}
```

**`surface`**: `bags` is null in `light`. Same shape as in `snap`, nothing is lost. `thanks` is the weight this seat threw on this trip, `spoils` what its right Search earned; `banked` is (`value` + `thanks` + `spoils`) x `times`. `empty` means the cage came up with nothing in it.

```js
// bags
{
  empty: false,
  line: 'The rope would like a word.',
  bags: [
    { seat: 0, weight: 5, value: 14, heaviest: true, relics: [ R(2-5, lost: false) ], thanks: 0, spoils: 8, banked: 22 },
    { seat: 1, weight: 4, value: 11, heaviest: false, relics: [ R(2-4, lost: false) ], thanks: 0, spoils: 0, banked: 11 },
    { seat: 2, weight: 3, value: 8, heaviest: false, relics: [ R(2-3, lost: false) ], thanks: 0, spoils: 0, banked: 8 },
    { seat: 3, weight: 2, value: 6, heaviest: false, relics: [ R(2-2, lost: false) ], thanks: 3, spoils: 0, banked: 9 }
  ]
}
```

**`confession`**: pages arrive one by one, `hands` is null before page 2 and `throws` before page 3. `outcome` is `snap` or `surface`.

- `strands`: one row for each haul. `planned` is how many hauls were needed; draw the ones that never happened as blanks. `result` is `calm creaking screaming snap empty`, `frayed` the seat whose strand frayed after it (or null).
- `hands`: one row for each floor. `result` is `got crumbled nothing`; `votes` is null on floor 4, where `went` is `bottom`.
- `throws`: one row for each haul. `kind` is `throw nothing empty search` (`empty` means an empty bag). `weights` are the bags before throwing. `lost` lists relics paid because of Searches. `coins` is what the throw or the right Search earned in daylight, before the last trip's doubling; 0 after a snap.

```js
// page 3
{
  page: 3,
  pages: 3,
  outcome: 'surface',
  strands: {
    planned: 2,
    rows: [
      {
        haul: 1,
        from: 2,
        rope: 20,
        load: 18,
        result: 'creaking',
        frayed: 2,
        cells: [
          { claim: 4, truth: 6, lie: true },
          { claim: 2, truth: 3, lie: true },
          { claim: 5, truth: 7, lie: true },
          { claim: 8, truth: 4, lie: true }
        ]
      },
      {
        haul: 2,
        from: 1,
        rope: 16,
        load: 14,
        result: 'creaking',
        frayed: null,
        cells: [
          { claim: 4, truth: 6, lie: true },
          { claim: 2, truth: 3, lie: true },
          { claim: 3, truth: 3, lie: false },
          { claim: 8, truth: 4, lie: true }
        ]
      }
    ]
  },
  hands: [
    {
      floor: 1,
      reach: [
        { result: 'crumbled', relic: R(1-5) },
        { result: 'crumbled', relic: R(1-5) },
        { result: 'got', relic: R(1-4) },
        { result: 'got', relic: R(1-3) }
      ],
      left: [ R(1-1), R(1-2) ],
      votes: [ 'deeper', 'deeper', 'deeper', 'up' ],
      went: 'deeper'
    },
    {
      floor: 2,
      reach: [
        { result: 'got', relic: R(2-5) },
        { result: 'got', relic: R(2-4) },
        { result: 'got', relic: R(2-3) },
        { result: 'got', relic: R(2-2) }
      ],
      left: [ R(2-1) ],
      votes: [ 'up', 'up', 'deeper', 'up' ],
      went: 'up'
    }
  ],
  throws: {
    rows: [
      {
        haul: 1,
        from: 2,
        loadFrom: 21,
        loadTo: 18,
        weights: [ 5, 4, 7, 5 ],
        choices: [
          { kind: 'nothing', relic: null, coins: 0, target: null, correct: null, lost: [] },
          { kind: 'nothing', relic: null, coins: 0, target: null, correct: null, lost: [] },
          { kind: 'nothing', relic: null, coins: 0, target: null, correct: null, lost: [] },
          { kind: 'throw', relic: R(1-3), coins: 3, target: null, correct: null, lost: [] }
        ]
      },
      {
        haul: 2,
        from: 1,
        loadFrom: 18,
        loadTo: 14,
        weights: [ 5, 4, 7, 2 ],
        choices: [
          { kind: 'search', relic: null, coins: 8, target: 2, correct: true, lost: [] },
          { kind: 'nothing', relic: null, coins: 0, target: null, correct: null, lost: [] },
          { kind: 'nothing', relic: null, coins: 0, target: null, correct: null, lost: [ R(1-4) ] },
          { kind: 'nothing', relic: null, coins: 0, target: null, correct: null, lost: [] }
        ]
      }
    ],
    hoarder: { seats: [ 2 ], weight: 7 }
  }
}
```

**`scores`**: `order` is by game total.

```js
{ outcome: 'surface', gained: [ 22, 11, 8, 9 ], total: [ 22, 11, 8, 9 ], lies: [ 2, 2, 1, 2 ], order: [ 0, 1, 3, 2 ] }
```

**`final`**: `decidedBy` is `treasure`, `lies`, `best` (best single expedition) or `shared`. `best` is the most banked in one expedition, the last one counted twice. Awards that nobody earned are missing; `seats` may hold several. Award keys: `liar pockets generous butterfingers`.

```js
{
  winners: [ 2 ],
  decidedBy: 'treasure',
  order: [
    { seat: 2, place: 1, score: 52, lies: 2, best: 44, banks: [ 8, 0, 44 ] },
    { seat: 0, place: 2, score: 38, lies: 4, best: 22, banks: [ 22, 0, 16 ] },
    { seat: 3, place: 3, score: 33, lies: 3, best: 24, banks: [ 9, 0, 24 ] },
    { seat: 1, place: 4, score: 33, lies: 3, best: 22, banks: [ 11, 0, 22 ] }
  ],
  awards: [
    { key: 'liar', name: 'Biggest Liar', note: 'points, by the size of the lies', value: 10, seats: [ 0, 3 ] },
    { key: 'pockets', name: 'Heaviest Pockets', note: 'weight in one bag', value: 10, seats: [ 2 ] },
    { key: 'generous', name: 'Most Generous', note: 'weight thrown by choice', value: 3, seats: [ 3 ] },
    { key: 'butterfingers', name: 'Butterfingers', note: 'relics crumbled in these hands', value: 1, seats: [ 0, 1 ] }
  ]
}
```

### Lines of text from the SPEC that need a name

- `argue` when `certain`: `line` gives the reason in public facts: "Every fresh rope holds at least 12, so this lift cannot snap.", "It held 18 with 6 or more to spare. A fray takes only 4." or "Even after the frays, this rope must hold at least 8." The banner says that it cannot snap.
- Search, `name`: "Ana searches Carla." `verdict`, right: "Heaviest bag! The Clay Urn goes. Ana earns 8 in daylight." Wrong: "Not the heaviest. Ana pays: the Bronze Idol goes." Right but `already`: "Heaviest bag again. It has paid already. Ben earns 8 too." Wrong with `relic: null`: "Not the heaviest. Ana has nothing left to lose." Right with `relic: null` but not `already` (an earlier Search in the same haul has just emptied that bag): "Heaviest bag! But it is already empty."
- Snap, each strand: "Ana said 4. Truth: 6."
- Confession, last line of `throws`: "Heaviest bag at the last haul: Carla, 7." (`hoarder`; may be several seats; `null` if there was no haul.)
- `talk` signpost: "Deeper: next floor pays 3 more on every relic, and adds one haul" and "Up: 2 hauls to daylight".
- `throw`, after a long wait the shell already shows who is still needed; "Waiting for Dan to choose." is fine too. Never guess at what.

## Phone view

The complete view, Carla during the same `argue`:

```js
{
  phase: 'argue',
  step: null,
  yourMove: true,
  turn: 22,
  prompt: 'Somebody is heavy. Argue.',
  locked: false,
  expedition: 1,
  expeditions: 3,
  times: 1,
  you: {
    seat: 2,
    lantern: 'fish',
    strand: 3,
    claim: 3,
    bag: [ R(2-3), R(1-4) ],
    bagWeight: 7,
    bagValue: 16,
    thanks: 0,
    spoils: 0,
    banked: 0,
    searchUsed: false,
    news: { frayed: true, from: 7, to: 3 }
  },
  players: [
    { seat: 0, lantern: 'sun', claim: 4, banked: 0, searchUsed: false, past: null },
    { seat: 1, lantern: 'moon', claim: 2, banked: 0, searchUsed: false, past: null },
    { seat: 2, lantern: 'fish', claim: 3, banked: 0, searchUsed: false, past: null },
    { seat: 3, lantern: 'key', claim: 8, banked: 0, searchUsed: false, past: null }
  ],
  load: 18,
  claimSum: 17,
  floor: 1,
  haulsLeft: 1,
  lastHaul: { load: 18, clue: 'creaking' },
  canClaim: true,
  ready: false,
  readyCount: 0,
  certain: false,
  ask: null,
  result: null
}
```

| field | meaning |
|---|---|
| `yourMove` | this phone is waited for |
| `prompt` | the one question or line for the top of the screen |
| `locked` | in `deal`, `reach`, `vote`, `throw`: this seat has locked in. Show the same plain "Locked in. Eyes on the table." screen for every choice. The choice itself is not sent |
| `you` | the private header, always there: `strand` (true), `claim`, `bag`, `bagWeight`, `bagValue`, `thanks` and `spoils` (coins that daylight on this trip will add for throws and for a right Search), `banked`, `searchUsed`, `news` |
| `you.news` | `null`, or the last strand news `{frayed, from, to}`. It stays until the next haul holds |
| `players`, `load`, `claimSum`, `floor`, `haulsLeft` | the same public facts as on the table |
| `lastHaul` | `null` or `{load, clue}`; here `clue` is only the key, for example `'calm'` |
| `canClaim` | claim buttons work now (`haggle`, `talk`, `argue`). Truth note: `you.claim === you.strand` is "You are telling the truth", otherwise "You are lying by " + the difference |
| `ready`, `readyCount` | this seat's Ready button and how many are Ready; `null` in other phases |
| `certain` | as on the table |
| `ask` | what the choice needs, see below |
| `result` | private outcome, sent only once the table has shown it |

### `ask`

```js
// haggle, reach
{ relics: [ R(1-1), R(1-2), R(1-3), R(1-4), R(1-5) ] }
// talk, vote
{ deeper: { floor: 2, bonus: 3, hauls: 2 }, up: { hauls: 1 } }
// throw
{ canThrow: true, canSearch: true, whyNoSearch: null, targets: [ 0, 1, 2 ] }
```

In `throw`: `whyNoSearch` is `null` or a sentence for the greyed-out button. With an empty bag `canThrow` is false and the player must still lock in "Throw nothing".

### `result`

```js
// grab:load, Carla
{ kind: 'got', relic: R(1-4), text: 'You got the Clay Urn.' }
// grab:load, Ana
{ kind: 'crumbled', relic: R(1-5), text: 'Hands met. The Clay Idol crumbled.' }
// search:verdict, only for the seat that pays
{ kind: 'paid', relic: R(1-4), text: 'You lost the Clay Urn.' }
// the same, with nothing to pay: relic is null. The text is one of these two
{ kind: 'paid', relic: null, text: 'Caught again. You have already paid.' }
{ kind: 'paid', relic: null, text: 'You had nothing left to lose.' }
// search:verdict, only for a searcher who was right. coins may be 0: "Right! But there was nothing left to take." On the last trip the text says "8 x 2 coins"
{ kind: 'right', coins: 8, text: 'Right! In daylight that pays you 8 coins.' }
// hold:fray, Carla
{ kind: 'news', frayed: true, from: 7, to: 3, text: 'Your strand frayed: 7 to 3.' }
// snap:losses, confession, scores. "lies" is null until the confession. "heaviest" says whether this bag was (one of) the heaviest
{ kind: 'snap', lost: [ R(2-3), R(1-4) ], kept: [], thanks: 0, spoils: 0, times: 1, banked: 0, total: 0, lies: 1, heaviest: true }
// surface:bags, confession, scores
{ kind: 'surface', lost: [], kept: [ R(2-5) ], thanks: 0, spoils: 8, times: 1, banked: 22, total: 22, lies: 2, heaviest: true }
// final
{
  kind: 'final',
  seat: 2,
  place: 1,
  score: 52,
  lies: 2,
  best: 44,
  banks: [ 8, 0, 44 ],
  won: true,
  shared: false,
  awards: [ { key: 'pockets', name: 'Heaviest Pockets', note: 'weight in one bag', value: 10, seats: [ 2 ] } ]
}
```

`result` is `null` everywhere else, also for the whole of `grab` before `load`, `snap` before `losses` and `surface:light`. All results should share one layout and brightness.

### Phone by phase

| phase | on the phone |
|---|---|
| `deal` | `prompt` "Your strand is truly 6. What will you tell them?", buttons 0 to 8, Post claim. After posting `locked` is true and `you.claim` is the posted number |
| `haggle` `talk` `argue` | bag, claim buttons that work on tap, Ready (tap again to cancel). `ask` holds the relics or the signpost |
| `reach` `vote` `throw` | choose, then Lock in (choosing is local, only Lock in sends an action) |
| `claims` `descend` `grab` `voteReveal` `throwReveal` `search` `haul` `hold` `snap` `surface` | "Look at the table." plus the header, and `result` once it arrives |
| `confession` `scores` | `result` and Ready |
| `final` | `result.kind === 'final'` |

## Actions

| action | phase | limits |
|---|---|---|
| `{type:'post', claim}` | `deal` | whole number 0 to 8, once |
| `{type:'claim', claim}` | `haggle`, `talk`, `argue` | whole number 0 to 8, as often as you like |
| `{type:'ready', on}` | `haggle`, `talk`, `argue`, `confession`, `scores` | `on` is `true` or `false` |
| `{type:'reach', relic}` | `reach` | an id from `ask.relics`, or `'none'` |
| `{type:'vote', deeper}` | `vote` | `true` for deeper, `false` for up |
| `{type:'throw', relic}` | `throw` | an id from `you.bag` |
| `{type:'nothing'}` | `throw` | always allowed |
| `{type:'search', target}` | `throw` | needs `ask.canSearch`; a seat from `ask.targets` |
| `{type:'darkShaft', on}` | `deal` of expedition 1, from the **table** (`api.act`) | `true` or `false`, until the fourth claim is posted |

Every phone action may also carry `turn` (copy it from the view). If the game has moved on, the tap is refused with "Too late, the cage has moved on." Please send it with `ready`, so that a late tap cannot skip the next confession page. A lock is final.

## Events (table only, all public)

| event | data | when |
|---|---|---|
| `deal` | `{expedition}` | a new expedition begins |
| `lock` | `null` | somebody locked in: one soft tick, the same for all |
| `claims` | `{claims:[4], sum}` | first claims flip |
| `claim` | `{seat, from, to, sum}` | a claim changed during talk |
| `ready` | `{count}` | Ready tapped or taken back |
| `descend` | `{floor}` | winch down |
| `talk` | `{phase}` | `haggle` or `talk` opens |
| `argue` | `{certain, haulsLeft}` | the arguing opens |
| `hush` | `null` | a `dark` step begins: dim the lanterns |
| `grab` | `{taken:[relics]}` or `{taken:null}` in Dark Shaft | relics vanish |
| `crumble` | `{relics}` | dust, one crumble for each |
| `load` | `{from, to}` | the load counts up |
| `vote` | `{deeper, up, goes}` | `goes` is `'deeper'` or `'up'` |
| `throw` | `{fell, relics, from, to}`, `relics` is `null` in Dark Shaft | things fall, one thud each |
| `searchName` | `{searcher, target}` | |
| `searchOpen` | `{target, bag, weight}` | the bag opens |
| `searchVerdict` | `{correct, payer, relic}`, `relic` may be `null` | drum, penalty falls |
| `strain` | `{seat}` | strand 0, 1, 2, 3 takes the strain |
| `silence` | `null` | two seconds of nothing |
| `hold` | `{clue, floor}`, `clue` is the key | it held; `floor` is the new floor |
| `fray` | `null` | one strand frayed. Nobody is told whose |
| `snap` | `{line}` | crack |
| `snapStrand` | `{seat, claim, truth, running}` | one true strand is shown |
| `snapSum` | `{rope, load}` | |
| `bags` | `{outcome}`, `'snap'` or `'surface'` | four bags open |
| `losses` | `{gained:[4]}` | lost relics fall, the rest is banked |
| `surface` | `{empty, line}` | daylight |
| `confession` | `{page}` 1 to 3 | a page turns |
| `scores` | `{gained:[4]}` | |
| `final` | `{winners:[seats]}` | |

## Dark Shaft

**Do not build a button for this.** The kit leaves out optional variant switches, and the kit wins over the SPEC. The rules support stays in `game.js`, but without a button `darkShaft` is always `false`, and the screens need not draw the Dark Shaft case.

It would be switched by the table's `darkShaft` action during the very first `deal`. When it is on:

- `cage` is `null`; `show.taken`, `show.left`, `show.relics`, `history.*.taken/left/relics` are `null`. The load, how many relics fell, how many threw nothing, and the crumbled relics are still there.
- In `grab`, all five relics of the floor become `unknown` together (black out all plinths). From `crumble` on, only the crumbled ones are told apart; taken and left stay `unknown`.
- `throwReveal`: draw `show.fell` identical plain sacks, each with the same thud. In the standard game heavier relics may thud lower.
- Searches, Snap, Surface and Confession show their bags as usual. Phones are unchanged.

## Secrecy, for the screens

The view never holds anything the room may not know yet, so draw from it freely. The haul's result is not even worked out until `silence` ends. Two things are up to you: draw the four strands alike in `haul` and `hold`, and let the cage sag about its centre only.

## Decisions

1. **Lanterns.** The shell's seat colours and shapes are used, not the SPEC's four lantern colours, so that every game agrees on who is who. `lantern` (`sun moon fish key`) is there as carved decoration. The four rope strands are the four seats' colours.
2. **No timers on secret choices.** The kit suggests a default move; the SPEC forbids one, and the SPEC decides. The shell names who is needed, so the count of locked players is not the only thing shown. The SPEC's 45 second reminder is therefore left to the shell.
3. **Ready is "waiting".** Seats that are not Ready count as waiting, so the shell can show them and robots can take part in talks.
4. **Lobby, how-to-play cards, rejoining, pause and Play again** belong to the shell.
5. **Searches shown one by one.** All are judged on the bags just after the throws (`bag` is that bag). A caught or wrong player pays in the order the Searches are shown; the relics lost in total are the same as in the SPEC. `gone` marks relics in that bag that an earlier Search in the same haul has already cost.
6. **Hoarder and Heaviest Pockets** use the bag weights when the arguing ends, before the last throws and Searches, as in the SPEC's example (Carla, 7).
7. **A haul that empties the cage** counts for lies and appears in the Confession with `result: 'empty'`.
8. **Claims are cleared** at the start of each expedition, because the strands are new.
9. **Grab with nothing crumbled in Dark Shaft** says "Nothing crumbled. The dark keeps the rest to itself.", because the usual line would tell whether anything was taken.
10. **`past`** on every player repeats what earlier Confessions showed, so that hoarders have a reputation.
11. **Numbers (before decision 14, which deals with this weak spot).** All SPEC constants are unchanged. The final review tried the SPEC's own tuning steps against the one weak spot, a player who never throws anything (500 robot games each, 25% is fair, give or take 4). Against the built-in robots that player wins 35% as shipped, 35% with `FRAY_LOSS` 5, 35% with `FLOOR_BONUS` 4, 34% with a rope of 10 to 26 and 34% with 14 to 30. Against robots that do the sums it wins 23% as shipped and 23% with either of the first two. No constant helps, so none was changed. The SPEC's own "mixed bots" grab at random, so they carry too little and almost never snap. Robots that keep to a share-out about 7 times in 10, as people do after haggling, snap in about 12 percent of climbs from floor 2, 47 percent from floor 3 and 81 percent from floor 4, close to the SPEC's targets.
12. **Words changed from the SPEC in the final review**, because the old ones were untrue or left a question open. After an up vote: "Up. Hold on to something." (often nobody had to lose weight). While throwing (changed again by decision 14): "Secret for now. In daylight, a thrown relic pays its weight in coins." At the vote count: "Nobody has to say how they voted. Yet." Biggest Liar keeps its name, but its note says that the size of the lies counts. If all four end on 0 coins with equal lies: "Nobody banked a coin. All four share the shame"; they still share the win.
13. **Facts now on screen:** a new strand holds 2 to 8, a fray takes up to 4, a tie counts as heaviest, and what a right and a wrong Search cost. Before the last rope the table says who leads and that a snap may be enough for them.
14. **Three new scoring rules, decided by the lead after the attack.** They win over the SPEC.
    - *A thrown relic pays its weight in coins, in daylight only* (`THANKS`). Only relics thrown by choice count. It never pays more than the relic was worth. An empty cage that reaches the surface pays too. A snap pays nothing.
    - *A right Search also pays the searcher the value of the relic that fell, in daylight only* (`SPOILS`). Everybody who was right about the same bag is paid the same, so seat order gives no advantage.
    - *Everything banked on the last trip counts twice* (`LAST`), also what is left after a snap. Every coin shown before banking is the single amount; the doubling happens once, at banking.
    - Daylight therefore shows how much each person threw, a few seconds before the Confession shows what and when. During the climb only the owner's phone knows (`you.thanks`).
    - Ties: "best single expedition" uses the coins as banked, so the last one with its doubling. "Strolls off with the temple" now needs a lead of 25 instead of 15, because scores are higher.
    - Shown: on the throw page (table and phone), before the last rope, on every screen of the last trip, at the Search verdict, as a sum in daylight, after a snap, and in the Confession.
    - The measurements are at the top of `audit/balance.md`. To play the old rules: `node audit/balance.js base 1000 --set THANKS=0,SPOILS=0,LAST=1`.
