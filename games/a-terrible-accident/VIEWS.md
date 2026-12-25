# A Terrible Accident: views, actions, events

Kept in step with `game.js` (a test checks that every key, action and event named by the code is described here). The `json` examples are real output.

- Seats are 0 to 3. The screens turn a seat into name, colour and shape.
- Warehouses are numbers `w` 0 to 35, row by row: `column = w % 6`, `row = floor(w / 6)`. Every place also comes with its `label` (`w` 0 is A1, 5 is F1, 6 is A2, 35 is F6).
- Neighbours are up, down, left, right. A keg on a square is just a number, 0 to 3 at rest.
- `null` means "not known to this screen yet". A fact appears in the table view at the moment the room may see it, never before. So you can always draw from the view alone.

## Order of play

| Phase | Steps (`step.kind`), each with its own timer | Ends when |
|---|---|---|
| `intro` | none | all four tap Ready (180 s safety net) |
| `dusk` | none | the fourth order is sealed. 45 s lantern, then `slow` turns true and a second 195 s timer runs; after that, missing orders become "stay home" |
| `blast` | `deliveries` 3.2 s (2.2 s if none), `hush` 1.6 s, and if anything burns: `origins` 2.4 s, `wave` 1.7 s each (1.1 s from wave 7), `report` 6.5 s | goes to `claims`, or to `quiet` if nothing burnt |
| `quiet` | `quiet` 7 s | goes to `dawn` (or `final` after night 5) |
| `claims` | none | the fourth envelope. 8 s asleep, 12 s awake, then `slow` for up to 180 s; after that, missing envelopes keep everything quiet, or file everything on an accident night (Decision 16) |
| `envelopes` | `envelope` x 4 in seat order, 2.4 s plus 0.9 s per filed claim | goes to `hearing`, or straight to `payout` on an accident night |
| `hearing` | none | 60 s, or four Ready, or the Mac's Vote now |
| `verdict` | none | the fourth vote (180 s; missing votes become Nobody) |
| `trial` | `ballot` x 4 in seat order 1.9 s, then either `noTrial` 4 s, or `dock` 2.8 s and `truth` 6 s | goes to `payout` |
| `payout` | `paid` 4 s plus 0.5 s per claim | goes to `dawn` (or `final` after night 5) |
| `dawn` | `dawn` 5 s (7 s when night 2 begins) | goes to `dusk` |
| `final` | `drawer` 2.6 s, then `held` 3.4 s per player with held claims, or one `empty` 3 s | goes to `confession` |
| `confession` | for each of the 5 nights: `dusk` 1.8 s, `orders` 5 s, `wave` 0.8 s each, `stamp` 2.6 s each (at least one) | about 60 to 75 s |
| `stashes` | first the coins for matches that got away (`getAwayPaid`), then poorest to richest: `chest` 2 s (the first one 4 s if any such coins were paid), `open` 2.6 s | goes to `result` |
| `result` | none | the end; `over` is set as soon as it starts |

**`waiting`.**
- `intro`: seats that have not tapped Ready.
- `dusk`, and `claims` once awake: **all four seats** until `slow` is true, then only the seats still missing. Who is quick is a clue, so before `slow` name nobody: at dusk show only the count `sealed`, and at claims show no progress at all (`sealed` stays 0 and there is no `sealed` event until `slow`). After `slow` the table may say "Still plotting: Max" or "Waiting for: Ivy".
- `verdict`: the seats that have not voted (this is public).
- Everything else: `[]`.
- On a phone use `sealed`, not `yourMove`, to choose between the form and "Sealed. Look innocent."

# Table view

## In every phase

```json
{
  "phase": "hearing",
  "waiting": [],
  "night": 3,
  "nights": 5,
  "step": null,
  "rules": {"nights":5, "burstAt":4, "matchesEach":3, "holdCost":2, "fine":2, "stashValue":10, "giftMax":5, "getAway":5},
  "players": [{"seat":0, "trade":"Tea", "emblem":"teapot", "coins":4},{"seat":1, "trade":"Rope", "emblem":"knot", "coins":18},{"seat":2, "trade":"Candles", "emblem":"candle", "coins":13},{"seat":3, "trade":"Pickles", "emblem":"jar", "coins":10}],
  "leaders": [1],
  "giftsOpen": true,
  "newTonight": false,
  "sealed": 0,
  "slow": false }
```

plus `harbour`, `tonight` and `history`:

- `step`: `null`, or `{"kind", "wave"?, "seat"?, "stamp"?}` in the step by step phases. `wave` counts from 1. `seat` is the player this step is about.
- `rules`: the numbers to use in all player text. `getAway` is what each match you got away with pays after the Confession.
- `players[].trade` and `emblem`: a themed extra (seat 0 Tea teapot, 1 Rope knot, 2 Candles candle, 3 Pickles jar). Coins may be negative: show debt in red. Coins change exactly at the steps `truth`, `paid`, `held`, `open`, with a `gift`, and once when `stashes` begins (`getAwayPaid`).
- `leaders`: seats with the most coins, `[]` while all four are equal.
- `giftsOpen`: gifts are allowed now (dusk and hearing, from night 2). `newTonight`: show "New tonight: guards and gifts" (dawn and dusk of night 2).
- `sealed`: how many orders, envelopes or votes are in, during `dusk`, `claims` and `verdict`; otherwise 0. During `claims` it is 0 until `slow` is true, whatever has been posted. `slow`: see above.

`harbour`: always 36 squares in order of `w`; this is what to draw now. It changes step by step during `blast`, and it is the replayed harbour during `confession`.

```json
[{"w":0, "label":"A1", "kegs":2, "rubble":false, "burntOn":null},{"w":1, "label":"B1", "kegs":0, "rubble":true, "burntOn":3},{"w":2, "label":"C1", "kegs":0, "rubble":true, "burntOn":3},{"w":3, "label":"D1", "kegs":0, "rubble":true, "burntOn":3}]
```

`burntOn` is the night it burnt, only for rubble. During the step `deliveries` a square can hold **4 or more** (up to 6) for a moment; at `hush` guarded ones drop back to 3 and the others explode at `wave` 1. In the confession `burntOn` is also filled for rubble.

`tonight`: the public record of this night. It fills up as the night goes on; here is a finished one:

```json
{
  "night": 3,
  "kind": "arson",
  "boat": [],
  "deliveries": [],
  "saved": [{"w":28, "label":"E5"}],
  "origins": [{"w":21, "label":"D4", "kegs":1, "flag":1},{"w":32, "label":"C6", "kegs":1, "flag":2}],
  "burnt": [{"w":21, "label":"D4", "wave":1},{"w":32, "label":"C6", "wave":1},{"w":20, "label":"C4", "wave":2},{"w":33, "label":"D6", "wave":2},{"w":34, "label":"E6", "wave":3}],
  "report": {"matches":3, "fizzled":0},
  "headline": "BOOM. Merchants shocked, shocked.",
  "envelopes": [
    {"seat":0, "claims":[{"w":20, "label":"C4", "night":3, "original":6, "value":6},{"w":21, "label":"D4", "night":3, "original":4, "value":4}]},
    {"seat":1, "claims":[{"w":21, "label":"D4", "night":3, "original":7, "value":7},{"w":32, "label":"C6", "night":3, "original":8, "value":8}]},
    {"seat":2, "claims":[{"w":18, "label":"A4", "night":2, "original":8, "value":6},{"w":19, "label":"B4", "night":2, "original":4, "value":2},{"w":30, "label":"A6", "night":2, "original":5, "value":3}]},
    {"seat":3, "claims":[{"w":32, "label":"C6", "night":3, "original":8, "value":8}]} ],
  "gifts": [],
  "ballots": [{"seat":0, "vote":"nobody"},{"seat":1, "vote":0},{"seat":2, "vote":1},{"seat":3, "vote":1}],
  "trial": {
    "accused": 1,
    "votes": 2,
    "guilty": true,
    "line": "Even your own mother suspected.",
    "torn": [{"w":21, "label":"D4", "night":3, "original":7, "value":7, "filed":true},{"w":32, "label":"C6", "night":3, "original":8, "value":8, "filed":true}],
    "fines": [{"from":1, "to":2, "coins":2},{"from":1, "to":3, "coins":2}] },
  "payments": [
    {"seat":0, "claims":[{"w":20, "label":"C4", "night":3, "original":6, "value":6},{"w":21, "label":"D4", "night":3, "original":4, "value":4}], "total":10},
    {"seat":2, "claims":[{"w":18, "label":"A4", "night":2, "original":8, "value":6},{"w":19, "label":"B4", "night":2, "original":4, "value":2},{"w":30, "label":"A6", "night":2, "original":5, "value":3}], "total":11},
    {"seat":3, "claims":[{"w":32, "label":"C6", "night":3, "original":8, "value":8}], "total":8} ] }
```

| Field | Filled at | Meaning |
|---|---|---|
| `boat` | `dawn` | squares where last night's quiet brought the morning boat's keg; `[]` otherwise |
| `gifts` | at once | `{from, to, amount, ending, when}`: ribbon "Ben gives Max 2 coins. How generous."; `when` is `dusk` or `hearing` |
| `deliveries` | `deliveries` | anonymous kegs, `n` on each square; `[]` if none |
| `saved` | `hush` or a `wave` | squares where a guard stopped an explosion: "A guard saved B2". Never whose. An idle guard is not mentioned |
| `origins` | `origins` | fire origins, kegs held just before the blast, and flag number (1, 2, ...) |
| `burnt` | each `wave` | all burnt squares so far with their wave |
| `report` | `report` or `quiet` | matches found in all, and how many of them fizzled. Where a match fizzled is never public |
| `kind` | `report` or `quiet` | `arson` (hearing follows), `accident` (0 matches: no hearing) or `quiet` |
| `headline` | `quiet`; arson: start of `hearing`; accident: start of `payout` | newspaper headline. The first sentence is in capitals |
| `envelopes` | `envelopes` | opened envelopes so far, `{seat, claims}`; empty `claims` means "Nothing to declare" (also for a player who is holding some). `value` is what will be paid, `original` what it was worth when it burnt, `night` when that was |
| `ballots` | `ballot` | named ballots turned so far; `vote` is a seat or `"nobody"` |
| `trial` | `dock` or `noTrial` | `accused` seat or null. `guilty` and `line` are null in the dock and filled at `truth`. `torn` lists all destroyed claims (`filed` false means it was a held one nobody knew about). `fines` are coin flights. If nobody is tried: accused null, guilty null, and a `line` |
| `payments` | `paid` | `{seat, claims, total}` for each player who is paid; `[]` if nobody |

`history`: the finished nights, oldest first, each exactly like `tonight`.

## Extra fields by phase

**`intro`**: `cards` (four tutorial sentences; turn them on your own clock) and `ready` by seat.

```json
{
  "cards": ["A match blows up any warehouse with a keg. Four kegs need no match. The neighbours get a keg each.", "You are insured. Secretly. Fires pay.", "Claim fast and look guilty, or wait and lose 2 coins.", "Vote for the culprit. Wrong accusers pay. A match you get away with earns 5 coins at the end."],
  "ready": [false,false,false,false] }
```

**`dusk`**: nothing extra. Lantern = the running timer while `slow` is false.

**`blast`**: draw `harbour`, `step` and `tonight`. For example at a wave:

```json
{
  "step": {"kind":"wave", "wave":1},
  "harbour": "...36 squares after this wave...",
  "tonight": {
    "night": 3,
    "kind": null,
    "boat": [{"w":12, "label":"A3"}],
    "deliveries": [{"w":29, "label":"F5", "n":1}],
    "saved": [],
    "origins": [{"w":9, "label":"D2", "kegs":1, "flag":1},{"w":12, "label":"A3", "kegs":1, "flag":2},{"w":23, "label":"F4", "kegs":1, "flag":3}],
    "burnt": [{"w":9, "label":"D2", "wave":1},{"w":12, "label":"A3", "wave":1},{"w":23, "label":"F4", "wave":1}],
    "report": null,
    "headline": null,
    "envelopes": null,
    "gifts": [],
    "ballots": null,
    "trial": null,
    "payments": null } }
```

**`quiet`**: `tonight.headline`, `tonight.report`.

```json
{
  "step": {"kind":"quiet"},
  "tonight": {
    "night": 2,
    "kind": "quiet",
    "boat": [],
    "deliveries": [{"w":23, "label":"F4", "n":1}],
    "saved": [],
    "origins": null,
    "burnt": [],
    "report": {"matches":1, "fizzled":1},
    "headline": "DAMP NIGHT FOR CRIME. Guard modest about it.",
    "envelopes": null,
    "gifts": [],
    "ballots": null,
    "trial": null,
    "payments": null } }
```

**`claims`**: `awake` (true once envelopes can be sealed, 8 s in). `"awake": false, "sealed": 0, "slow": false`

**`envelopes`**: `step.seat` is the envelope being opened; it is already in `tonight.envelopes`.

**`hearing`**: `ready` by seat and `extensionsLeft` (how often "+30 seconds" still works, 4 per hearing).

```json
{"ready":[false,false,false,false], "extensionsLeft":4}
```

**`verdict`**: `voted` by seat, for the four ballot boxes.

```json
{"voted":[false,false,false,false], "waiting":[0,1,2,3], "sealed":0}
```

**`trial`, `payout`, `dawn`**: everything is in `step`, `tonight` and `players`. At `dawn` the `night` has already gone up and `tonight` is the new, empty record (with `boat`); last night is the last item of `history`.

```json
{
  "night": 3,
  "step": {"kind":"dawn"},
  "newTonight": false,
  "tonight": {"night":3, "kind":null, "boat":[{"w":12, "label":"A3"}], "deliveries":null, "saved":[], "origins":null, "burnt":[], "report":null, "headline":null, "envelopes":null, "gifts":[], "ballots":null, "trial":null, "payments":null} }
```

**`final`**: `drawer`, the held claims paid so far (`[]` during the step `drawer`, and at the step `empty`, when nobody held anything).

```json
{"step":{"kind":"held", "seat":0}, "drawer":[{"seat":0, "claims":[{"w":20, "label":"C4", "night":4, "original":5, "value":3}], "total":3}]}
```

**`confession`**: `confession` = the night being replayed. The harbour is whole again at the first `dusk`. `night` at the top level stays 5; use `confession.night`.

```json
{
  "step": {"kind":"stamp", "stamp":{"kind":"caught", "seat":0, "w":26, "label":"C5", "fizzled":false, "coins":0}},
  "confession": {
    "night": 1,
    "orders": [
      {"seat":0, "act":"strike", "w":26, "label":"C5", "fizzled":false},
      {"seat":1, "act":"deliver", "w":33, "label":"D6", "fizzled":false},
      {"seat":2, "act":"deliver", "w":7, "label":"B2", "fizzled":false},
      {"seat":3, "act":"deliver", "w":17, "label":"F3", "fizzled":false} ],
    "burnt": [{"w":26, "label":"C5", "wave":1},{"w":27, "label":"D5", "wave":2},{"w":28, "label":"E5", "wave":3},{"w":34, "label":"E6", "wave":4}],
    "stamps": [{"kind":"caught", "seat":0, "w":26, "label":"C5", "fizzled":false, "coins":0}],
    "record": "...the public record of that night, exactly like tonight..." } }
```

- `orders` is null at `dusk` and filled at `orders`: who did what. `act` is `deliver`, `strike`, `guard` or `home` (then `w` and `label` are null). `fizzled` is true for a match under a guard.
- `burnt` grows with each `wave`. At `orders` the harbour already includes that night's kegs.
- `stamps` grows with each `stamp`. Stamp kinds: `gotAway` ("GOT AWAY WITH IT: BEN, C2"), `caught` ("CAUGHT: BEN, C2"), `innocent` ("INNOCENT ALL ALONG: ROSA", `w` and `label` null). On a night without any, there is one `stamp` step with `"stamp": null`: say something like "An honest night. How odd."
- Each stamp also has `coins` (`rules.getAway` for `gotAway`, otherwise 0: print "GOT AWAY WITH IT +5") and `fizzled` (the match went out under a guard). A fizzled match that nobody was convicted for is `gotAway` and pays too, so do not call it wasted. The coins themselves land when `stashes` begins, not at the stamp.
- `record`: use it for the votes, claims and gifts of that night.

**`stashes`** and **`result`**: `getAwayPaid`, the coins just paid for matches that got away, by seat: `matches` x `rules.getAway` = `coins`. Players without any are left out; `[]` if there are none. They are already in `players[].coins` at the first `chest` step, which is 2 s longer to give them time to land: fly them first, then show the chest.

```json
{"getAwayPaid":[{"seat":1, "matches":3, "coins":15},{"seat":2, "matches":2, "coins":10}]}
```

Also `stashes`, the chests shown so far, poorest player first. In step `chest` the last one is still shut (`open` false, the rest null); in step `open` it shows gold (`coins` 10) or ash (0, with `burntOn`).

```json
{"step":{"kind":"open", "seat":2}, "stashes":[{"seat":2, "w":9, "label":"D2", "open":true, "standing":false, "burntOn":3, "coins":0}]}
```

**`result`**: `result`, ranking from richest to poorest.

```json
{
  "result": {
    "ranking": [
      {"seat":1, "coins":63, "struck":3, "unpunished":3, "wrongful":0, "books":{"start":10, "claims":34, "gifts":0, "fines":4, "stash":0, "getAway":15}, "place":1},
      {"seat":0, "coins":53, "struck":2, "unpunished":1, "wrongful":0, "books":{"start":10, "claims":28, "gifts":2, "fines":-2, "stash":10, "getAway":5}, "place":2},
      {"seat":3, "coins":43, "struck":3, "unpunished":3, "wrongful":0, "books":{"start":10, "claims":18, "gifts":-2, "fines":2, "stash":0, "getAway":15}, "place":3},
      {"seat":2, "coins":29, "struck":3, "unpunished":2, "wrongful":0, "books":{"start":10, "claims":13, "gifts":0, "fines":-4, "stash":0, "getAway":10}, "place":4} ],
    "winners": [1],
    "tieBreak": false } }
```

- `struck` matches struck, `unpunished` of them not convicted that night, `wrongful` times put on trial while innocent (that player is paid, and loses nothing).
- `books` always adds up to `coins`: starting coins, claims paid, gifts (in minus out), fines (in minus out), stash, `getAway` (`rules.getAway` for each of `unpunished`).
- `place` is shared on a full tie. `tieBreak` is true when equal coins were decided by unpunished matches.

# Phone view

## In every phase

```json
{
  "phase": "hearing",
  "yourMove": false,
  "night": 2,
  "nights": 5,
  "step": null,
  "rules": {"nights":5, "burstAt":4, "matchesEach":3, "holdCost":2, "fine":2, "stashValue":10, "giftMax":5, "getAway":5},
  "players": [{"seat":0, "trade":"Tea", "emblem":"teapot", "coins":13},{"seat":1, "trade":"Rope", "emblem":"knot", "coins":13},{"seat":2, "trade":"Candles", "emblem":"candle", "coins":13},{"seat":3, "trade":"Pickles", "emblem":"jar", "coins":1}],
  "coins": 13,
  "trade": "Rope",
  "emblem": "knot",
  "matches": 3,
  "policies": [{"w":8, "label":"C2", "value":7, "isNew":false},{"w":30, "label":"A6", "value":8, "isNew":false}],
  "stash": {"w":35, "label":"F6", "standing":true, "burntOn":null},
  "claims": [{"id":"c1", "w":26, "label":"C5", "night":2, "original":5, "value":5, "status":"filed"},{"id":"c2", "w":27, "label":"D5", "night":2, "original":4, "value":4, "status":"filed"}],
  "reports": [{"night":2, "w":35, "label":"F6", "saw":[{"seat":2, "w":28, "label":"E5"}]}],
  "order": {"act":"guard", "w":35, "label":"F6"},
  "giftsOpen": true,
  "giftMax": 5 }
```

- "My papers" = `policies`, `stash`, `matches` (matches left), `claims`, `reports`, plus `squares`. Private: keep it covered until tapped, and close it again after about 8 s.
- `claims`: all this player's claims. `status`: `new` (burnt tonight, not decided yet), `held`, `filed` (waiting for payment), `paid`, `torn`. `value` is the current value. Ids are private to this player.
- `reports`: guard reports, oldest first. `saw` lists every match struck on the guarded square or the 8 around it; `[]` means "saw nobody".
- `order`: this player's own order tonight, or null (null in `intro`, `dawn`, `result`). Keep it behind My papers.
- `stash.standing` false and `burntOn`: "Your stash is ash. Keep a straight face."
- `giftMax`: the most this player can still give now: at most `rules.giftMax` in one night, all gifts together, and never more than their coins (0 to 5; 0 when gifts are closed). With coins left and `giftsOpen`, 0 means tonight's limit is used up.
- `step`: as on the table, but always null in `confession` and `stashes`.
- **No spoilers:** during `blast` the squares, policies, stash, claims and reports stay as they were at dusk. They catch up when `claims` or `quiet` starts.

`squares`: always 36, in order of `w`. In `dusk` they also have `match` and `no`:

```json
[
  {"w":7, "label":"B2", "kegs":3, "rubble":false, "policy":{"value":4, "isNew":false}, "stash":false, "match":{"burns":[7,1,8,13], "coins":4, "stash":false}, "no":{"deliver":"Full enough already", "strike":null, "guard":null}},
  {"w":14, "label":"C3", "kegs":0, "rubble":false, "policy":null, "stash":true, "match":null, "no":{"deliver":null, "strike":"Nothing to burn", "guard":null}},
  {"w":26, "label":"C5", "kegs":0, "rubble":true, "policy":null, "stash":false, "match":null, "no":{"deliver":"Only rubble here", "strike":"Only rubble here", "guard":"Only rubble here"}} ]
```

- `policy`: this player's own insurance here, or null; `isNew` means dealt this dawn. `stash`: their own stash is or was here.
- `match`: what one match here would burn with the kegs now showing, or null if there is nothing to burn: `burns` (squares in order, first the struck one), `coins` (own policies burnt), `stash` (own stash would burn). It ignores tonight's deliveries and guards: say so. For "A match at C2 burns 5: C2, C1, C3, B1, B2" use the length and the `label`s of the squares.
- `no.deliver`, `no.strike`, `no.guard`: null if the order is allowed, else the reason for the grey button: "Full enough already", "No matches left", "Nothing to burn", "Guards arrive on night 2", "Guarded last night" (this player guarded this same warehouse last night), "Only rubble here".

## Extra fields by phase

**`intro`**: `ready` (boolean). Show the papers for the first time here, and the Ready button.

**`dusk`**: `sealed` (boolean), `stayHome` (true if no order at all is possible: show one button "Stay home"), `newTonight` (night 2).

```json
{"yourMove":true, "sealed":true, "stayHome":false, "newTonight":true, "order":{"act":"strike", "w":9, "label":"D2"}, "giftsOpen":true, "giftMax":5}
```

**`claims`**: `awake`, `sealed`, `slips`, and `noVote` (true on an accident night: no match was found, so nobody can be convicted and every claim made now is paid; the table has already announced it, and it is the same on all four phones). The screen must look the same for everybody: always at least 4 slips, all starting on File, one envelope that wakes when `awake` turns true.

```json
{
  "awake": false,
  "noVote": false,
  "sealed": false,
  "slips": [
    {"id":"c2", "blank":false, "w":7, "label":"B2", "night":3, "file":4, "hold":2, "line":null, "filed":null},
    {"id":"c3", "blank":false, "w":9, "label":"D2", "night":3, "file":7, "hold":5, "line":null, "filed":null},
    {"id":"c4", "blank":false, "w":22, "label":"E4", "night":3, "file":7, "hold":5, "line":null, "filed":null},
    {"id":"blank3", "blank":true, "w":null, "label":null, "night":null, "file":null, "hold":null, "line":"Form 12B: nothing to see here.", "filed":null} ] }
```

- Real claims come first. `file` is the pay if filed, `hold` the value left if held. Blank slips have a funny `line` and a switch that does nothing: never send them.
- `filed` is null until sealed, then true or false for real slips.

**`hearing`**: `ready` (boolean) and `evidence`, which is the table's `tonight`.

**`verdict`**: `sealed`, `vote` (own vote: seat, `"nobody"` or null) and `evidence`.

```json
{"yourMove":true, "sealed":false, "vote":null}
```

**`result`**: `result`, this player's own line of the ranking, plus `won` and `winners`.

```json
{"result":{"seat":1, "coins":63, "struck":3, "unpunished":3, "wrongful":0, "books":{"start":10, "claims":34, "gifts":0, "fines":4, "stash":0, "getAway":15}, "place":1, "won":true, "winners":[1]}}
```

# Actions

Every phone action may also carry `"night"` (the night it was meant for); if it does not match, the move is refused. Refusals are friendly sentences and change nothing.

| Phone action | When | Notes |
|---|---|---|
| `{"type":"ready"}`, `{"type":"ready","on":false}` | `intro`, `hearing` | `on` optional boolean; four Ready ends the phase |
| `{"type":"order","act":"deliver","w":8}` | `dusk` | `act`: `deliver`, `strike`, `guard`; `w` 0 to 35; the square's `no[act]` must be null. Sending another order before the fourth seal replaces the first |
| `{"type":"order","act":"home"}` | `dusk` | only if `stayHome` |
| `{"type":"undo"}` | `dusk`, `verdict` | takes back the sealed order or vote, until the fourth is in |
| `{"type":"claims","file":["c1","c3"]}` | `claims`, once awake | ids of the real slips to file; every other real slip is held. `[]` is fine. Cannot be taken back |
| `{"type":"gift","to":3,"amount":2}` | while `giftsOpen` | `amount` 1 to `giftMax`, `to` another seat. As often as you like, up to 5 coins a night in total |
| `{"type":"vote","for":1}`, `{"type":"vote","for":"nobody"}` | `verdict` | not yourself |

| Table action (optional buttons) | When | Effect |
|---|---|---|
| `{"type":"more"}` | `hearing` | 30 s more (while `extensionsLeft` > 0); clears the Ready marks |
| `{"type":"voteNow"}` | `hearing` | ends the hearing |
| `{"type":"next"}` | `confession` | jumps to the next night, or on to the stashes |

# Events (table only)

| Event | When | Data (real example) |
|---|---|---|
| `sealed` | an order or vote went in, or an envelope once `slow` is true; never says whose | `{"sealed":1}` |
| `dusk` | dusk begins | `{"night":1}` |
| `deliveries` | step `deliveries`: wooden roll and knock | `{"deliveries":[{"w":20,"label":"C4","n":1},{"w":27,"label":"D5","n":1},{"w":28,"label":"E5","n":1}]}` |
| `hush` | step `hush`; `match` true: a match scratches | `{"match":true,"saved":[]}` |
| `origins` | step `origins` | `{"origins":[{"w":16,"label":"E3","kegs":1,"flag":1},{"w":23,"label":"F4","kegs":2,"flag":2}]}` |
| `wave` | step `wave`; `thrown` = kegs flying from `from` to `to` (shortened here) | `{"wave":1,"burnt":[{"w":16,"label":"E3"},{"w":23,"label":"F4"}],"thrown":[{"from":16,"to":10},{"from":16,"to":15}],"saved":[]}` |
| `report` | step `report`; wet hiss if `fizzled` > 0 | `{"matches":1,"fizzled":0,"burnt":4}` |
| `quiet` | quiet night | `{"headline":"MATCH FOUND, FIRE NOT. Somebody is very annoyed.","fizzled":1}` |
| `claims` | claims begin | `null` |
| `awake` | the envelopes can be sealed | `null` |
| `envelope` | step `envelope` | `{"seat":0,"claims":[{"w":27,"label":"D5","night":1,"original":7,"value":7}]}` |
| `hearing` | hearing begins | `{"headline":"WAREHOUSE LOST. Paperwork already filled in."}` |
| `gift` | a gift, at once | `{"from":3,"to":0,"amount":2,"ending":"The inspector raises an eyebrow.","when":"dusk"}` |
| `verdict` | voting begins | `null` |
| `ballot` | step `ballot` | `{"seat":0,"vote":"nobody"}` |
| `noTrial` | step `noTrial` | `{"line":"Nobody tried. Somebody relieved."}` |
| `dock` | step `dock`: 2 second drum roll | `{"accused":0,"votes":2}` |
| `truth` | step `truth` | `{"accused":3,"guilty":true,"line":"The soot was a clue.","torn":[{"w":0,"label":"A1","night":1,"original":8,"value":8,"filed":true},{"w":6,"label":"A2","night":1,"original":4,"value":4,"filed":true}],"fines":[{"from":3,"to":0,"coins":2},{"from":3,"to":1,"coins":2},{"from":3,"to":2,"coins":2}]}` |
| `paid` | step `paid` | `{"payments":[{"seat":2,"claims":[{"w":24,"label":"A5","night":1,"original":5,"value":5}],"total":5},{"seat":3,"claims":[{"w":31,"label":"B6","night":1,"original":4,"value":4}],"total":4}]}` |
| `dawn` | step `dawn`; `newTonight` true when night 2 begins | `{"night":2,"boat":[],"newTonight":true}` |
| `drawer` | step `drawer` | `null` |
| `held` | step `held` | `{"seat":0,"claims":[{"w":21,"label":"D4","night":5,"original":7,"value":5},{"w":30,"label":"A6","night":5,"original":7,"value":5}],"total":10}` |
| `confessNight` | confession step `dusk` | `{"night":1}` |
| `confessOrders` | confession step `orders` | `{"night":1,"orders":[{"seat":0,"act":"deliver","w":20,"label":"C4","fizzled":false},{"seat":1,"act":"deliver","w":27,"label":"D5","fizzled":false},{"seat":2,"act":"deliver","w":28,"label":"E5","fizzled":false},{"seat":3,"act":"strike","w":13,"label":"B3","fizzled":false}]}` |
| `confessWave` | confession step `wave` | `{"wave":1,"burnt":[{"w":16,"label":"E3"},{"w":23,"label":"F4"}]}` |
| `stamp` | step `stamp`; `stamp` can be null | `{"stamp":{"kind":"gotAway","seat":2,"w":16,"label":"E3","fizzled":false,"coins":5}}` |
| `getAway` | `stashes` begins, just before the first `chest` event; not sent if nobody gets any | `{"paid":[{"seat":1,"matches":3,"coins":15},{"seat":2,"matches":2,"coins":10}]}` |
| `chest` | step `chest` | `{"seat":2,"w":33,"label":"D6"}` |
| `chestOpen` | step `open` | `{"seat":2,"w":33,"label":"D6","open":true,"standing":true,"burntOn":null,"coins":10}` |
| `result` | the end | `{"winners":[1]}` |

# Decisions

1. **Left to the shell:** lobby, joining, seat choice, pause, rejoin, "play again", and the Long Memory switch (the kit asks for no variant switches). With it off, the correction in EDITS.json never applies: a match is unpunished if its owner was not convicted on the night it was struck.
2. **Safety timers.** The SPEC never forces a choice; the kit advises a long timer so that one distracted person cannot freeze the game. Orders become "stay home" after 4 minutes, envelopes are posted for you after about 3 minutes 20 (Decision 16), votes become Nobody after 3 minutes.
3. **Constants tuned.** The SPEC's starting values had not been simulated. With them the average game burnt about 30 of 36 warehouses and only a third of the stashes survived. Now the harbour starts with twelve 0s, seven 1s, five 2s and twelve 3s (53 kegs instead of 63): the empty warehouses act as fire breaks. Measured over 5000 games with the SPEC's robots: 72% of single-match fires burn 2 to 6 (target 75%), 61% of stashes survive (40 to 60), 22.2 warehouses are rubble (12 to 22), 21% quiet nights (at most 25), a lone GREEDY won 23% and a lone HOLDER 30.5% (at most 30) before point 11 was added; with it they win about 33% and 37%. At least 11 good matches are required instead of 8, and the morning boat brings 1 keg instead of 3. Everything else is as in the SPEC. The reserve harbour keeps the SPEC's kegs (it is the fixture of the example night) and is used only after 5000 failed shuffles.
4. **Repeats.** A second envelope from the same player is silently ignored. A new order or vote before the fourth seal replaces the old one, with or without "Take it back".
5. **Quiet nights** also publish the number of matches found, all of which fizzled; the headline gives it away anyway.
6. **A guard who saves nothing is not mentioned**, not even when a match fizzled there; only the fizzled count is public.
7. **Torn claims** are shown in full, with a mark for those that had been held secretly.
8. **Payment** happens for everybody in one step, not one by one, to keep the pace.
9. **"+30 seconds"** works at most 4 times per hearing and clears the Ready marks.
10. **Whole harbour burnt:** players without any legal order get "Stay home"; the night is then quiet.
11. **Matches you got away with pay 5 coins (not in the SPEC).** `audit/balance.md` found that never striking was the best strategy. Now, after the Confession, every match whose owner was not convicted that night pays its owner 5: the same matches as the GOT AWAY WITH IT stamps and the tie-break, so there is one definition to explain, and a fizzled match counts. Paid once, for everybody, when `stashes` begins, because the Mac's Next night button can skip stamps. All coins now add up to 40 + claims paid + 10 per standing stash + 5 per unpunished match. The price: the SPEC's simple robots GREEDY and HOLDER now win more than the 30% it asked for (see point 3). Those robots vote without counting matches; against players who do, striking and not striking are close to level.
12. **Gifts: at most 5 coins per giver per night, all gifts together** (decided by the lead; the SPEC sets no limit). Without it a player who could not win could hand over everything on night 5 and crown somebody. In 4594 robot games the last player could do that in 67% without the limit and in 22% with it; two friends who pool win 56% together (without the limit 78%, fair is 50%). Dusk and hearing count as one night. Coins received give no new allowance.
13. **Fines are 2 coins, not 3** (the SPEC says 3), both for the guilty and for wrong accusers. A player who never strikes but always accuses won 40% against three sensible robots, because fines brought in 10 coins a game. Now every price of the trial and of keeping quiet is the same number: 2.
14. **Nobody guards the same warehouse two nights running** (not in the SPEC). A stash guarded whenever it was in danger stood in 93% of games, and one fire on night 1 followed by guarding was the best plan at mixed tables (35%). With points 13 and 14 the best two plans win 33% and 32%, the players who never strike 25%, and nobody has to strike every night (1.5 of 3 matches each when good plans are copied, before 1.1). The figures and what else was tried are in `audit/balance.md`. The price: the SPEC's robots, who vote without counting matches, let GREEDY win 38% and HOLDER 40%.
15. **The 5 coins for every match you got away with** (point 11) are confirmed by the lead.
16. **Too slow at the claims:** everything is kept quiet, so that nobody is exposed by not looking at the phone; it costs the usual 2 coins per claim. After an accident nobody can be blamed, so there everything is claimed. It depends only on what the room knows, never on who struck: otherwise the empty envelope would be a clue.
17. **An accident night has no vote,** and phones (`noVote`) and table say so on the claims screen, before any envelope is sent.
18. **Double taps.** A phone ignores taps for 0.45 s after a new screen, slip or folder appears or closes, and after its Ready button at the hearing turns into Not ready; the Mac's buttons ignore a second click for 0.6 s.
