# Four Traps for Uncle Reggie: views, actions, events

This is the whole contract between `game.js` and the screens. The examples follow the SPEC's worked game (seats 0 Ana, 1 Ben, 2 Maya, 3 Tom), with a few entries changed or shortened to show other cases.

## Conventions

- **Seats** are 0 to 3. Text never contains a player's name. It contains `{p0}` to `{p3}`: replace each with that player's name, for example `text.split(/\{p(\d)\}/)`, and set it in the player's colour with `token()` beside it if you like. This applies to every string in every view and event: `title`, `line`, `text`, `caption`. Only `over()` uses real names, because the shell prints it.
- **Hours** are integers: 0 = 9pm, 1 = 10pm, 2 = 11pm, 3 = midnight, 4 = 1am, 5 = 2am. Hour 0 is always the Dining Hall and is public. Nobody can trap or claim hour 0.
- **Rooms** are ids: `bedroom gallery observatory library dining conservatory cellar kitchen`. Names are in `house.rooms`.
- Every key listed below is always present. A key that does not apply is `null` (or `[]` / `false` where stated).
- `waiting` (table) and `yourMove` (phone) always agree.

## Order of phases

`intro` -> three nights of [ `nightIntro` -> `setTrap` -> `morning` -> `testimony` (round 1) -> `board` (1) -> `question` -> `argue` (1) -> `testimony` (2) -> `board` (2) -> `argue` (2) -> `ballot` -> `replay` -> `scores` ] -> `awards` -> `final`

| phase | step, in order | seconds (night 1 / later) | who is `waiting` | ends early when |
|---|---|---|---|---|
| `intro` | null | 7 per card, 4 cards | nobody (Skip is optional: `canReady`) | all four are `ready` |
| `nightIntro` | `portrait`, `doors` | 7, 5 | nobody | never |
| `setTrap` | null | 75 / 45 | everyone not locked | all four locked |
| `morning` | null | 40 / 25 | everyone who has not tapped Got it | all four ready |
| `testimony` | null | round 1: 60 / 40, round 2: 40 | everyone not locked | all four locked |
| `board` | `flip`, `trail`, `threads` (once per new thread), `banner` (only if `clash`), `hold` | 9, 3, 1.3 each (0.8 if more than 5), 3, 2 | nobody | never |
| `question` | null | 20 | the asked seat | they tap I have answered |
| `argue` | null | 90 (+30 once) | everyone not done talking | all four ready |
| `ballot` | null | 30 | everyone not locked | all four locked |
| `replay` | the beat's `type`, see below | 56 to 66 in all | nobody | never |
| `scores` | `count` (4 times), then `ready` | 3.5 each, then 32 | step `ready`: everyone who has not tapped Continue | all four ready |
| `awards` | the award's id | 4 each, 0 to 3 of them | nobody | never |
| `final` | null | the game is over | nobody | |

In `argue`, `waiting` means "has not tapped Done talking yet". It is a time for talk: the table should show it as a tick when done, not as nagging.

---

## Table view

### Always filled in

```json
{ "phase": "setTrap", "step": null, "waiting": [0, 1, 3],
  "night": 1, "nights": 3, "double": false, "round": 0,
  "title": "Set your traps", "line": "Aunt Prudence is still at the pudding. She sets off at 9pm.",
  "house": { "plan": 1,
    "rooms": [ { "id": "bedroom", "name": "Bedroom", "floor": 0, "place": 0 }, "... 8 in all" ],
    "doors": [ { "id": "bedroom-gallery", "a": "bedroom", "b": "gallery", "open": true, "kind": "door" }, "... 12 in all" ],
    "hours": [ { "hour": 0, "name": "9pm", "strikes": 9 }, "... 6 in all" ] },
  "victim": { "id": "prudence", "name": "Aunt Prudence", "he": "she", "him": "her", "his": "her",
    "insult": "Returned your wedding present and asked for the receipt.", "look": "Tall, black lace, tiny spectacles, enormous bun." },
  "habit": { "id": "noObservatory", "text": "Aunt Prudence never sets foot in the Observatory. Heights." },
  "players": [ { "seat": 0, "score": 0, "lies": 0, "done": false }, { "seat": 1, "score": 0, "lies": 0, "done": false },
               { "seat": 2, "score": 0, "lies": 0, "done": true }, { "seat": 3, "score": 0, "lies": 0, "done": false } ],
  "intro": null, "news": null, "paper": null, "board": null, "question": null, "notes": [], "moreTime": null,
  "replay": null, "scores": null, "history": [], "final": null }
```

- `title` and `line` are ready-made words for a sign or banner in every phase and step. In `question`, `line` is the question itself. In `replay`, `line` is the caption, and is an empty string during `freeze`.
- `double` is true on night 3. `round` is 0 before the first testimony, then 1 or 2.
- `house` never changes during a game. `floor` 0 is the top, 2 the bottom. `place` counts from the left; floors 0 and 1 have three rooms, floor 2 has two wide ones (Cellar left, Kitchen right). A door with `open: false` is bricked up. `kind` is `door` (same floor) or `stairs`. There are always exactly 10 open. `plan` is 1 to 6.
- `victim` and `habit` are `null` in `intro`. Victim ids: `prudence barnaby hortensia crispin wilhelmina mortimer philippa ignatius`, and `reggie` on night 3. Habit ids: `neverBack noCellar noObservatory noGallery pudding upstairs library kitchen`.
- `players[i].done`: locked in, or tapped the ready button. `null` in phases with no button. It never says what was chosen.
- `players[i].score` and `lies` are totals. `score` changes one player at a time during `scores`. `lies` counts LIE stamps, so saying nothing counts too. It is updated as `scores` begins, after every statement has been stamped.
- `history` has one entry per finished night (from the end of `scores` step `count`):

```json
{ "night": 1, "victim": "Aunt Prudence", "killers": [0],
  "route": ["dining", "library", "cellar", "dining", "kitchen", "conservatory"],
  "traps": [ { "hour": 3, "room": "dining" }, { "hour": 4, "room": "kitchen" }, { "hour": 2, "room": "conservatory" }, { "hour": 5, "room": "conservatory" } ],
  "points": [0, 3, -1, 3], "reasons": ["Hid it. Not very well.", "Caught the killer.", "Blamed the innocent.", "Caught the killer."], "lies": [2, 0, 0, 0] }
```
`route` is by hour; `traps`, `points` (already doubled on night 3), `reasons` and `lies` (that night only) are by seat.

### `intro`
`"intro": { "card": 0, "cards": ["He walks. One door every hour.", "You each set one trap. The first to catch him kills him.", "You each know a bit of the truth. Say what you like about it.", "Vote for the killer. It might be you."] }`. `card` is the one now showing, 0 to 3; `line` repeats its words. The victim does not exist yet, so draw a generic top-hatted relative.

### `nightIntro`
`news` is `null` on night 1, `"New tonight: sealed notes and confessions"` on night 2, `"All points count double"` on night 3. Step `portrait`: the victim swings in with name and insult. Step `doors`: the habit in large type while each open door lights up.

### `setTrap`
Only the common fields. Show each player as plotting or ready from `done`.

### `morning`
```json
"paper": { "headline": "AUNT PRUDENCE FOUND DEAD", "line": "Family says how sad.",
  "call": "Where? When? Whose trap? Between the four of you, you know everything.",
  "hint": "To catch a killer, find a trap that was in the same room as the victim at the same hour. Then check no earlier trap got there first." }
```
`hint` is `null` after night 1.

### `testimony`
In round 1 `board` is `null`. In round 2 it holds round 1's pins, walk and threads. Show four blank cards; a wax drip when `done`.

### `board` (the object)
Filled from the first `board` phase until the end of `scores` (so also in `question`, `argue`, `testimony` round 2, `ballot`, `replay`), then `null`.

```json
"board": {
  "pins": [ { "id": "r1s0", "round": 1, "seat": 0, "kind": "route", "about": null, "hour": 3, "room": "library", "text": "At midnight she was in the Library." },
            { "id": "r2s0", "round": 2, "seat": 0, "kind": "trap", "about": 2, "hour": 4, "room": "kitchen", "text": "{p2}'s trap: Kitchen, 1am." },
            { "id": "r2s1", "round": 2, "seat": 1, "kind": "none", "about": null, "hour": null, "room": null, "text": "{p1} says nothing. Loudly." } ],
  "claims": [ { "hour": 1, "room": "library", "seats": [3], "pins": ["r1s3"] }, { "hour": 3, "room": "library", "seats": [0], "pins": ["r1s0"] } ],
  "trapClaims": [ { "about": 2, "hour": 4, "room": "kitchen", "seats": [0], "pins": ["r2s0"] } ],
  "trail": [ { "from": { "hour": 0, "room": "dining" }, "to": { "hour": 1, "room": "library" }, "kind": "door" },
             { "from": { "hour": 1, "room": "library" }, "to": { "hour": 3, "room": "dining" }, "kind": "gap" },
             { "from": { "hour": 3, "room": "library" }, "to": { "hour": 4, "room": "kitchen" }, "kind": "broken" } ],
  "threads": [ { "id": "r1s0-r1s1", "a": "r1s0", "b": "r1s1", "label": "TWO PLACES AT ONCE", "seats": [0, 1], "round": 1 } ],
  "fresh": 1, "clash": false }
```

- `pins`: in the order pinned, four per round, id `r{round}s{seat}`. `kind` is `route`, `trap` or `none`. A trap pin about its own speaker reads `"My trap: Library, 11pm."`.
- `claims`: route pins stacked by hour and room, sorted by hour: a candle in that room and a chip in that clock slot, with everyone in `seats`. An hour without any claim gets the grey question mark.
- `trapClaims`: a trap chip on player `about`'s plaque, claimed by `seats`.
- `trail`: the claimed walk. `door` = gold footprints through that door. `gap` = possible, hours missing: grey dots and a question mark. `broken` = red zigzag with a cross. It always starts from 9pm in the Dining Hall. `from.room` and `to.room` can be the same in a gap.
- `threads`: only those shown so far; the last one is the newest. `b: null` means the thread goes to the 9pm Dining Hall marker (`id` ends in `-start`). Labels: `CHANGED THEIR STORY`, `TWO PLACES AT ONCE`, `NO WAY THROUGH`, `NOT WITH THAT HABIT`, `TWO DIFFERENT TRAPS`. Normally 0 to 5; the theoretical most is 28.
- `fresh`: in phase `board`, the round whose cards are being turned; otherwise `null`.
- `clash`: show the banner "These cannot all be true."

Steps of phase `board`: `flip` (new pins are in `pins`; `claims`, `trapClaims` and `trail` are still those of the round before, so `[]` in round 1), `trail` (they now include the new pins), `threads` (one more thread each time), `banner`, `hold`. A red thread never says who is lying, only that both cannot be true.

### `question`
`"question": { "seat": 0, "kind": "route", "hour": 3, "about": null, "text": "Where was she at midnight, {p0}? Not everything here agrees with you." }`
`kind`: `quiet` (said nothing), `route` (their route pin has a thread), `trap` (their trap pin has a thread: `about` is set, `hour` is `null`), `calm` (no thread).

### `argue`
`moreTime`: `true` while the table's More time button may still be used in this argument, `false` once used, `null` in other phases. `notes`: every sealed note sent tonight, `[ { "from": 0, "to": 1, "round": 1 } ]`. It stays filled until the next night. Never the contents.

### `ballot`
Only the common fields and `board`.

### `replay`
```json
"replay": {
  "beat": { "type": "point", "hour": 3, "room": "dining", "seats": [0], "caption": "{p0} GOT HER!" },
  "index": 9, "count": 24,
  "ballots": [ { "from": 0, "choice": "accuse", "to": 2 }, { "from": 1, "choice": "accuse", "to": 0 }, { "from": 2, "choice": "natural", "to": null }, { "from": 3, "choice": "none", "to": null } ],
  "hour": 3, "room": "dining", "walked": ["dining", "library", "cellar", "dining"], "ghost": true,
  "sprung": [ { "hour": 2, "room": "conservatory", "seats": [2], "devices": [ { "id": "piano", "name": "Grand Piano", "from": "above" } ], "result": "nowhere" },
              { "hour": 3, "room": "dining", "seats": [0], "devices": [ { "id": "armour", "name": "Boxing-Glove Armour", "from": "side" } ], "result": "kill" } ],
  "killers": [0], "route": null, "stamps": [] }
```
Everything here is "so far", so the screen can be drawn from any beat. `index` is the beat now showing. `count` is the most beats there can be until the ghost points or shakes his head, and the exact number after that: the exact number earlier would give away whether anybody killed him. `choice` is `accuse`, `natural`, `confess` or `none`. `hour`, `room`: where the victim is now. `ghost`: he is dead. `sprung`: traps already gone off. `killers`: `null` until the ghost points or shakes his head, then the seats (`[]` for Natural Causes). `route`: `null` until beat `truth`, then all six rooms. `stamps`: `{ "pin": "r1s0", "seat": 0, "verdict": "LIE" }`, one more per beat (`framed` is only on the beat).

Beats, in order. Each one is `beat`, sets `step` to its `type`, and is sent as an event of the same name:

| `type` | seconds | data | what happens |
|---|---|---|---|
| `ballots` | 7 | | four envelopes open at once |
| `dark` | 3 | | lights down, one candle, 9pm in the Dining Hall |
| `walk` | 3.5 (ghost 2.3) | `hour, from, to, ghost` | the clock strikes, he walks `from` -> `to` |
| `trap` | 2.8 | `hour, room, seats, devices, result, ghost, caption` | a trap that does not kill. `result`: `justMissed`, `tooEarly`, `nowhere`, `tooLate` |
| `freeze` | 1.5 | `hour, room` | everything stops |
| `kill` | 3.5 | `hour, room, seats, devices` | the fatal trap (two seats = two traps together) |
| `rise` | 3.5 | `hour, room` | the ghost rises and looks round |
| `point` | 4 | `hour, room, seats, caption` | he points: `{p0} GOT HER!` or `A JOINT EFFORT: {p0} and {p1}.` |
| `natural` | 5.5 | `hour, room, caption` | nobody caught him: he laughs himself to death after 2am |
| `shake` | 4 | `hour, room, caption` | the ghost shakes his head at everyone |
| `truth` | 3 | | the true route in gold |
| `stamp` | 1.2 | `pin, seat, verdict, framed` | `TRUE` or `LIE`, in the order pinned. "Says nothing" is stamped `LIE` too, so there are always eight. `framed` is the innocent who was blamed because of this false trap (the speaker pays for it), else `null` |
| `rest` | 4.5 | | everything visible, time to laugh |

There is one `walk` for each hour 1 to 5. In each hour the misses come first, then the hit. After the kill the walks go on as a ghost, and traps that match are `tooLate`. `freeze kill rise point` happen once, or `natural shake` once after the last hour. Traps by two people in the same room at the same hour share one beat with two `seats` and two `devices` (same order). Device ids and where they come `from`: `chandelier piano moose` above, `trapdoor rug` below, `armour bookcase cannon` side.

### `scores`
```json
"scores": { "times": 1, "killers": [0],
  "lines": [ { "seat": 2, "killer": false, "accused": 1, "accusers": [0], "code": "blamed", "reason": "Blamed the innocent.", "base": -1, "framed": [], "fine": 0, "times": 1, "points": -1, "total": -1, "lies": 0 },
             { "seat": 0, "killer": true, "accused": 2, "accusers": [1, 3], "code": "hidMany", "reason": "Hid it. Not very well.", "base": 0, "framed": [], "fine": 0, "times": 1, "points": 0, "total": 0, "lies": 2 } ] }
```
`lines` grows by one with each `count` step, worst night first. `points` = (`base` + `fine`) x `times` (2 on night 3). `framed`: the innocent rivals whom somebody else blamed after this player pinned a false trap on them. `fine` is -1 if there are any, however many, else 0. `total` is the new total, `lies` tonight's lies. `accused` is whom that player blamed, or `null`. `code`: `hidClean hidOne hidMany ownedUp caught blamed naturalRight naturalWrong falseConfess noVote`.

### `awards` and `final`
```json
"final": { "totals": [9, 6, -1, -1], "lies": [5, 1, 2, 0],
  "awards": [ { "id": "harmless", "name": "Mostly Harmless", "why": "Most traps nobody walked into", "seats": [2], "count": 2 },
              { "id": "bloodhound", "name": "Bloodhound", "why": "Most killers caught", "seats": [1], "count": 2 },
              { "id": "shameless", "name": "Shameless", "why": "Most LIE stamps", "seats": [0], "count": 5 } ],
  "winners": [0], "tied": [0], "tieBreak": null, "order": [0, 1, 2, 3] }
```
In `awards` the list grows one at a time (the last is new) and `winners`, `tied`, `tieBreak` and `order` are `null`. In `final`: `tied` are all with the top score, `winners` those left after the tie-break, `order` all seats from first to last. `tieBreak` is `null` (no tie), `"lies"` (whoever told fewer lies won: "The butler was counting") or `"shared"` (several winners share the house). After `"lies"` there can still be two or three `winners`, equal in points and in lies: they share, so check `winners.length` before writing that one person won. The shell's result bar covers the bottom 84px about 2 seconds after `final` begins. The night-by-night table comes from `history`.

---

## Phone view

`phase, step, night, nights, double, round, title, line, house, victim, habit` are as on the table, except that in `replay` the phone gets `step: null` and `line: "Look at the mansion."`, so that it never runs ahead of the reveal.

Full example, Ana on the first morning (`house`, `victim`, `habit` as above):

```json
{ "phase": "morning", "step": null, "yourMove": true, "night": 1, "nights": 3, "double": false, "round": 0,
  "title": "Aunt Prudence found dead", "line": "Where? When? Whose trap? Between the four of you, you know everything.",
  "you": 0, "score": 0, "canReady": true, "ready": false, "locked": null,
  "scraps": { "torn": { "hour": 1, "rooms": ["library", "cellar", "conservatory"] }, "smudged": { "hour": 3, "rooms": ["dining", "bedroom"] } },
  "device": { "id": "armour", "name": "Boxing-Glove Armour", "from": "side" },
  "aim": null, "trap": { "hour": 3, "room": "dining" },
  "trapLine": "Your trap: Dining Hall, midnight. You are the killer if she was there then and no earlier trap caught her.",
  "dithered": false, "ditherLine": null,
  "facts": [ { "fact": 0, "kind": "trap", "about": 1, "hour": 4, "room": "kitchen", "text": "{p1}'s trap: Kitchen, 1am." },
             { "fact": 1, "kind": "route", "about": null, "hour": 2, "room": "cellar", "text": "At 11pm she was in the Cellar." },
             { "fact": 2, "kind": "route", "about": null, "hour": 5, "room": "conservatory", "text": "At 2am she was in the Conservatory." } ],
  "watchHint": "Someone knows your trap. It is not the person you are watching.",
  "diary": [ { "hour": 0, "status": "certain", "rooms": ["dining"], "source": "public", "from": null, "traps": [] },
             { "hour": 1, "status": "maybe", "rooms": ["library", "cellar", "conservatory"], "source": "torn", "from": null, "traps": [] },
             { "hour": 2, "status": "certain", "rooms": ["cellar"], "source": "fact", "from": null, "traps": [] },
             { "hour": 3, "status": "maybe", "rooms": ["dining", "bedroom"], "source": "smudged", "from": null, "traps": [ { "seat": 0, "room": "dining", "mine": true, "from": null } ] },
             { "hour": 4, "status": "unknown", "rooms": [], "source": null, "from": null, "traps": [ { "seat": 1, "room": "kitchen", "mine": false, "from": null } ] },
             { "hour": 5, "status": "certain", "rooms": ["conservatory"], "source": "fact", "from": null, "traps": [] } ],
  "pins": [], "statement": null, "question": null, "notes": [], "canNote": false, "noteSent": null,
  "ballot": null, "ballotOptions": null, "ifKiller": null, "result": null, "final": null }
```

| field | filled in | meaning |
|---|---|---|
| `you`, `score` | always | your seat; your total. It changes only after the table has shown your line |
| `canReady`, `ready` | `intro`, `morning`, `argue`, `scores` step `ready` | show the button (Skip / Got it / Done talking / Continue); `ready` says whether you have tapped it, `null` elsewhere |
| `locked` | `setTrap`, `testimony`, `ballot` | your choice is in. Show "Locked in. Look up and look innocent." and a held Peek button. `null` elsewhere |
| `scraps`, `device`, `diary` | `setTrap` to `replay` | your two scraps (3 rooms and 2 rooms; the true room is always among them), your trap's look, your six diary rows |
| `aim` | `setTrap`, unlocked | the place you last sent with `aim`, or `null` |
| `trap`, `trapLine` | from locking to the end of `replay` | your trap and the permanent line |
| `dithered` | `morning` to `replay` | `true` if time ran out before you locked a trap |
| `ditherLine` | the same, only if `dithered` | the words to show: "You dithered, so the butler set it for you.", or "... set it where you were pointing." if your last `aim` was used. Else `null` |
| `facts` | `morning` to `replay` | your three certain facts. `fact` is the number to send in a sealed note. Fact 0 is always a rival's trap |
| `watchHint` | `morning`, night 1 | the extra line |
| `pins` | `setTrap` to `replay`, else `[]` | tonight's public statements, same shape as `board.pins`. In `board` step `flip` the new round's four are still missing, so the cards turn over on the table first; they arrive with step `trail` |
| `statement` | `testimony`, once locked, and `board` step `flip` | your own card, for Peek and for reading aloud (`kind: "none"` if you pinned nothing): `{ "kind": "route", "about": null, "hour": 3, "room": "library", "text": "At midnight she was in the Library." }` |
| `question` | `question` | same object as the table. If `question.seat === you`, show "I have answered"; otherwise "Watch their face." |
| `notes` | from arrival to the end of `replay`, else `[]` | sealed notes sent to you: `{ "from": 0, "round": 1, "opened": false, "text": "At 11pm she was in the Cellar.", "kind": "route", "about": null, "hour": 2, "room": "cellar" }`. While `opened` is false show the wax seal, then send `openNote`. An opened fact also joins the diary |
| `canNote` | `argue`, nights 2 and 3 | you still have your seal |
| `noteSent` | until the end of `replay` | `{ "to": 1, "fact": 0 }` once used, else `null` |
| `ballot` | `ballot`, once locked | for Peek: `{ "choice": "accuse", "seat": 2 }` |
| `ballotOptions` | `ballot` | the buttons with the points to print, already doubled on night 3: `[ { "choice": "accuse", "seat": 1, "right": 3, "wrong": -1, "same": false }, "... two more", { "choice": "natural", "seat": null, "right": 3, "wrong": 0, "same": false }, { "choice": "confess", "seat": null, "right": 2, "wrong": -2, "same": false } ]`. `same` is `true`, and `right` is 0, for a rival whose trap this phone knows for certain to be in the same room at the same hour as your own: if they did it, so did you, and a killer's own vote earns nothing. `confess` is missing on night 1 |
| `ifKiller` | `ballot` | `{ "nobody": 5, "one": 2, "more": 0 }`: points if it was you and you do not confess (10, 4, 0 on night 3) |
| `result` | `scores`, step `ready` | `{ "points": 0, "base": 0, "times": 1, "reason": "Hid it. Not very well.", "code": "hidMany", "framed": [], "fine": 0, "killer": true, "killers": [0], "accused": 2, "accusers": [1, 3], "total": 0, "lies": 2 }`. In step `count` it is `null`: say "Look at the mansion" |
| `final` | `final` (`shared` is true only for those who share the win) | `{ "place": 1, "winner": true, "shared": false, "total": 9, "lies": 5, "awards": ["Shameless"] }`. In `awards` it is `null` |

Diary rows: `status` is `certain`, `maybe` or `unknown`. `source` is `public`, `fact`, `note` (then `from` is the sender), `torn`, `smudged` or `null`. `traps` are the traps you know of at that hour: `mine`, or a rival's from your fact (`from: null`) or from a note (`from` = sender).

**Testimony preview.** The exact sentence, with `{he}` from `victim.he` and the hour's `name`: `At {hour} {he} was in the {room}.` / `{p2}'s trap: {room}, {hour}.` / about yourself `My trap: {room}, {hour}.` The three "Tell the truth" buttons are `facts`: send their `kind, about, hour, room`. Give no warning when a claim is impossible.

---

## Actions

Phones send these with `api.act(action)`. A refusal is a short sentence, which the shell shows.

| action | when | limits |
|---|---|---|
| `{ "type": "ready", "on": true }` | `canReady` | `on` is a boolean; `false` undoes it |
| `{ "type": "aim", "hour": 3, "room": "dining" }` | `setTrap`, not locked | optional, may be sent for every tap. If time runs out this place is used instead of a random smudged room. The table cannot see it |
| `{ "type": "setTrap", "hour": 3, "room": "dining" }` | `setTrap`, not locked | one of your own five places; final |
| `{ "type": "testify", "kind": "route", "hour": 3, "room": "library" }` | `testimony`, not locked | `hour` 1 to 5, any of the 8 rooms; final |
| `{ "type": "testify", "kind": "trap", "about": 2, "hour": 4, "room": "kitchen" }` | the same | `about` any seat, yourself too |
| `{ "type": "answered" }` | `question`, if you are `question.seat` | ends the question |
| `{ "type": "note", "fact": 0, "to": 1 }` | `canNote` | `fact` 0 to 2 of your own facts, `to` a rival; once a night; cannot be recalled |
| `{ "type": "openNote", "from": 0 }` | you have a note from that seat, before `replay` | turns `opened` to true |
| `{ "type": "ballot", "choice": "accuse", "seat": 2 }` | `ballot`, not locked | a rival; final |
| `{ "type": "ballot", "choice": "natural" }` or `"confess"` | the same | `confess` only on nights 2 and 3 |

The table may send only `{ "type": "moreTime" }`, while `moreTime` is `true`: 30 more seconds.

## Events (table only)

| event | data | moment |
|---|---|---|
| `introCard` | `{ card }` | an intro card appears |
| `night` | `{ night, victim }` (victim id) | a night begins |
| `doors` | null | the walk along the open doors |
| `setTrap` | null | trap setting begins |
| `lock` | `{ seat }` | somebody locked a trap, statement or ballot (paper rustle) |
| `ready` | `{ seat, on }` | somebody tapped the ready button |
| `morning` | `{ victim }` | sunrise, scream, newspaper |
| `testimony` | `{ round }` | blank cards appear |
| `flip` | `{ round }` | all new cards turn over |
| `trail` | `{ links }` (= `board.trail`) | the claimed walk is drawn |
| `thread` | one object of `board.threads` | a red thread (sour violin) |
| `groupClash` | null | the banner "These cannot all be true." |
| `question` | `{ seat }` | the spotlight |
| `argue` | `{ round }` | talk begins |
| `moreTime` | null | 30 seconds added |
| `note` | `{ from, to }` | an envelope flies |
| `ballot` | null | the vote begins |
| `ballots` | {} | replay beat |
| `dark` | {} | replay beat |
| `walk` | as in the beats table | replay beat |
| `trap` | as in the beats table | replay beat |
| `freeze` | as in the beats table | replay beat |
| `kill` | as in the beats table | replay beat |
| `rise` | as in the beats table | replay beat |
| `point` | as in the beats table | replay beat |
| `natural` | as in the beats table | replay beat |
| `shake` | as in the beats table | replay beat |
| `truth` | {} | replay beat |
| `stamp` | as in the beats table | replay beat |
| `rest` | {} | replay beat |
| `scoreLine` | `{ seat, points, total }` | one player's points |
| `scoresReady` | null | phones now show Continue |
| `award` | one object of `final.awards` | an award |
| `final` | `{ winners }` | the portrait goes up |

---

## Decisions

- **Left to the shell (kit wins over SPEC):** lobby, emblems as identity, ready-up, pause, keyboard, mute, End game, reconnect screens, the 60-second hold for sleeping phones, play again. "Not the plan used last game" is dropped because a game knows nothing of the one before. The optional twist "The Butler Saw You" is left out.
- **Intro:** the four cards stay as a short themed opening, 7 seconds each instead of 12, because the shell has just shown the rules.
- **Waiting:** `morning`, `argue` and the end of `scores` list whoever has not tapped yet. Nothing depends on it except ending early; the timer always moves on.
- **Aiming:** the SPEC wants a selected but unconfirmed trap to count, so phones may send `aim`. Unconfirmed statements and ballots are thrown away.
- **Scores** come one plaque at a time (4 x 3.5 seconds, because a name, a reason and a total take that long to read), and phones show their own points only after that.
- **Replay** is sent beat by beat rather than all at the start, so the page never holds the ending early. Stamps take 1.2 seconds, not 0.7, so each lie gets its laugh. The total stays within 45 to 85 seconds.
- **Awards** are read out one by one before the winner. "Mostly Harmless" counts traps that did not match the route; a matching trap that came too late does not count.
- **Threads** come 1.3 seconds apart (0.8 if there are more than five), then a 2-second hold.
- **An impossible claim** made by two people gives each pin its own thread to the 9pm marker.
- **A question about an hour nobody has mentioned** uses round 1's pins, the only ones that exist then.
- **Trap sentences** in facts always use the owner's name; only a pin about your own trap reads "My trap".
- **Final places:** players tied outside first place share the higher place.
- **Balance:** no old point value was changed. Over 24,000 dealt nights there is one killer on 81.1%, two on 9.7% and nobody on 9.3%, all inside the SPEC's targets. The numbers for each strategy are in `audit/balance.md`.
- **The fewest lies win a tie, and saying nothing counts as a lie** (the lead's decision 1; wins over the SPEC, where the most lies won). "Says nothing. Loudly." is therefore stamped LIE, so that the count can be checked on the table.
- **If your false trap gets an innocent blamed, you lose 1 point** (new; the one further step that decision 1 allowed). Exactly: you pinned a false trap on a rival who did not do it, and somebody other than you then blamed them. Once a night, doubled on night 3, and a killer pays it too. Free: every other lie, a false trap about the real killer or about yourself, one that nobody falls for, and anything only said aloud.
- **The trap screen recommends neither scrap** (decision 2). Two rooms are easier to hit, three come earlier. "You want to be the killer" is gone as well, because at an honest table it is bad advice; the table says what getting away with it pays.
- **Two killers and the killer's own vote** (decision 3): in the rules, on the table during the vote, under the vote buttons, and on both score cards. A rival known to have your own trap shows 0 instead of +3 (`same`).
- **Words, final judge:** "your own vote earns nothing" was not quite true from night 2, when a killer's confession pays +2. The rules and the vote screen now say "If it was you, blaming others earns nothing", and the rules name the confession. "Any lie is free" about your own trap became "costs no points", because it still counts against you in a tie.
- **A sealed note still unopened when the replay starts** stays shut: `openNote` is refused from then on, so the phone no longer offers it.
