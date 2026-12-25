# Half a Horse: views, actions, events

Written against `game.js`. Every example is real output (long repeats are shortened to `...`), but the examples come from different scenes and games.
Seats are 0 to 3. A beast is always a key: `horse camel cow ostrich crocodile moose` (this is also the fixed listing order) with a ready-made `name`.

## Order of play

| Phase | How long | Ends when |
|---|---|---|
| `intro` | up to 240 s | all four tap Got it |
| `scene` | 6 s | timer, or the Mac's `skip` |
| `haggle` | 45 s (once per game +30 s) | candle out, or four "Done talking" |
| `notes` | no hurry (240 s safety net) | fourth note |
| `orders` | no hurry (240 s safety net) | fourth lock |
| `curtain` | one timer per beat, about 12 to 35 s in all | last beat |
| `tally` | 20 s | four "Next", timer, or the Mac's `skip`; back to `scene`, or `call` after scene 8 |
| `call` | 6 s line-up, then 5 s per prize | (4 s if nobody is famous) |
| `patrons` | 2.6 s covered, then 4.2 s each | after the fourth |
| `programme` | the end | `over` is set as soon as this phase starts |

**`waiting`.** `intro`: seats that have not tapped Got it. `notes` and `orders`: **always all four seats**, because who has sent or locked is secret. Never print "waiting for Ben" there; use the counts `sent` and `locked`. On a phone use `sent` / `locked`, not `yourMove`, to choose the screen. All other phases: `[]` (Done talking and Next are optional).

## Table view

### In every phase

```json
{ "phase": "scene", "waiting": [], "scene": 2, "scenes": 8, "moths": false,
  "beasts": [
    {"beast":"horse","name":"Horse","owners":[0,1],"seam":5,"tonight":5,"fame":7,"mending":true,"pet":false},
    {"beast":"camel","name":"Camel","owners":[0,2],"seam":6,"tonight":6,"fame":0,"mending":false,"pet":false}, "... always six, in listing order" ],
  "players": [ {"seat":0,"hat":"top hat","applause":6,"tomatoes":1}, {"seat":1,"hat":"bonnet","applause":5,"tomatoes":1},
               {"seat":2,"hat":"bowler","applause":3,"tomatoes":1}, {"seat":3,"hat":"beret","applause":2,"tomatoes":1} ],
  "leaders": [0],
  "history": [ {"scene":1,"twist":"opening","gains":[6,5,3,2],
      "pairs":[{"beast":"horse","name":"Horse","head":0,"rear":1,"headStrut":4,"rearStrut":3,"total":7,"seam":7,"holds":true,"billing":true},
               {"beast":"moose","name":"Moose","head":2,"rear":3,"headStrut":3,"rearStrut":2,"total":5,"seam":5,"holds":true,"billing":false}],
      "loners":[], "throws":[]} ] }
```

- `scene` is 0 in `intro`, then 1 to 8.
- `seam` is the lasting seam (3 to 8). `tonight` includes a public twist (2 to 10, at least 4 with No Mumbling): show "Tonight: 5" when the two differ. A moth is never in it.
- `mending`: this costume was whole last scene (held or ripped) and is being mended, so nobody can use it, write a note about it or hit it this scene. At most two costumes at a time, never two of the same owner, so everybody always has at least two of their three. Always `false` in scene 1, with Union Rules, and in `intro`, `tally` and later. `pet`: this is the Director's Pet tonight (the least famous costume that can be used).
- `leaders`: seats with the most applause, `[]` while everybody has 0.
- `history`: finished scenes only, oldest first. A loner is `{"seat":3,"beast":"cow","name":"Cow","partner":0,"strut":3}`; a throw is `{"seat":2,"beast":"cow","name":"Cow","hit":true,"scored":true}`. `seam` in a pair is the seam after twist, moth and tomatoes. `gains` is by seat.

### `intro` adds
`"ready": 2` (how many tapped Got it). `moths` is the house switch, still changeable now. 
`"steps": ["You share one costume with each other player. ...", "..."]`: the seven How to Play sentences; turn through them on your own clock, 8 s each.

### `scene`, `haggle`, `notes`, `orders`, `curtain`, `tally` add

```json
{ "twist": {"key":"royal","name":"Royal Visit","text":"The Queen is watching. Your strut scores double."},
  "next":  {"key":"benefit","name":"Benefit Night","text":"Whoever has the least applause now scores 2 extra if their beast holds."},
  "silent": false, "benefit": [], "tomatoDamage": 2 }
```

- Twist keys: `opening` (scene 1, no twist), `royal damp love union silent star critics starch overripe fruit pity benefit mumbling pet`. In scene 8 `next.key` is `call` ("Curtain Call").
- `pet`: the text names the beast; as `next` it says "a beast to be named".
- `benefit`: the seats that qualify, on Benefit Night only. `silent`: Silent Film, so turn the picture sepia.

### `haggle` adds
`"direction":"Ask for 4. Settle for 3. Take 5."` (in a Silent Film: "SHH. Gestures only until the curtain rises."), `"done":2`, `"moreTime":{"used":false,"votes":1,"needed":2}`. The candle is `api.timeLeft()` out of 45 s, or up to 75 s after More time; `info.timer.dur` is the current full length.

### `notes` adds `"sent": 2`. `orders` adds `"locked": 3`.
Counts only.

### `curtain` adds `beat` and `beats`

`beats` holds every beat **so far**; `beat` is the index of the current one, always the last. Future beats are not sent, so nothing can be spoiled. Each has `kind` and `ms` (how long it stays before the next). On reload, draw earlier beats as finished and play the last. `players[].applause`, seams and fame are still the old ones; `players[].tomatoes` drops as soon as the `tomatoes` beat starts.

Order, leaving out whatever did not happen: `rise`, `loners`, `parade` or `empty`, `moth`, `tomatoes`, then for each complete beast (lower total first) `strain` and `verdict`, then `billing`.

```json
{"kind":"rise","ms":2600}
{"kind":"loners","ms":3500,"halves":[{"seat":3,"beast":"cow","name":"Cow","partner":0,"strut":3,"half":"front","caption":"A brave solo."}]}
{"kind":"parade","ms":5000,"pairs":[
  {"beast":"cow","name":"Cow","head":0,"rear":3,"headStrut":4,"rearStrut":3,"total":7,"seam":7,"coin":false,"caption":null},
  {"beast":"moose","name":"Moose","head":3,"rear":2,"headStrut":2,"rearStrut":2,"total":4,"seam":4,"coin":true,"caption":"A short scuffle over who gets the head."}]}
{"kind":"empty","ms":2400,"caption":"Not one whole animal. The orchestra plays louder."}
{"kind":"moth","ms":2600,"beast":"ostrich","name":"Ostrich","from":7,"to":6}
{"kind":"tomatoes","ms":2700,"throws":[{"seat":2,"beast":"cow","name":"Cow","hit":true}],"damage":2,
  "seams":[{"beast":"cow","name":"Cow","hits":1,"from":7,"to":5}]}
{"kind":"strain","ms":3700,"beast":"cow","name":"Cow","head":0,"rear":3,"headStrut":4,"rearStrut":3,"total":7,"seam":5}
{"kind":"verdict","ms":3000,"beast":"cow","name":"Cow","head":0,"rear":3,"headStrut":4,"rearStrut":3,"total":7,"seam":5,
  "holds":false,"over":2,"caption":"Two stars, one costume."}
{"kind":"billing","ms":2800,"beast":"moose","name":"Moose","seats":[3,2],"points":2,"why":"only"}
```

- `loners`: 1 to 4 halves (3500 to 7400 ms). `half` is only for show. `partner` is who did not come.
- `parade`: 1 or 2 pairs in listing order. `seam` is tonight's seam before moth and tomatoes. The higher strut is the `head`; `coin` means the struts were equal.
- `moth`: only if the moth's beast is complete. `from`/`to` may be equal (the floor is 2, or 4 with No Mumbling).
- `tomatoes`: `hit:false` means it flew at an empty costume or a lone half and was wasted. `seams` lists only the complete beasts that were hit. `to` never goes below 2 (4 with No Mumbling).
- `strain`: `ms` is 1000 + 450 for each point counted, and the count stops at `seam + 1`. Count one point every 450 ms towards `seam`; **do not show the result yet**, although `total` and `seam` give it away.
- `verdict`: `over` is how far past the seam (0 if it holds).
- `billing`: only if at least one beast held. `why`: `only`, `biggest`, or `tie` (then `beast` is null, `seats` is `[]`, `points` 0). `points` is for each half: 2, or 4 with Star Vehicle.

### `tally` adds

Everything in the common part is now up to date. `twist` and `next` still belong to the scene just played.

```json
{ "gains": [
    {"seat":0,"from":6,"gained":6,"to":12,"chips":[{"kind":"strut","points":4,"label":"+4 strut"},{"kind":"billing","points":2,"label":"+2 Top Billing"}],"alone":false,"tomatoesFrom":1,"tomatoesTo":1},
    {"seat":2,"from":3,"gained":2,"to":5,"chips":[{"kind":"tomato","points":2,"label":"+2 tomato"}],"alone":true,"tomatoesFrom":1,"tomatoesTo":1}, "... four, in seat order" ],
  "wardrobe": [
    {"beast":"horse","name":"Horse","outcome":"rested","fameFrom":7,"fameTo":7,"seamFrom":5,"seamTo":6,"note":"+1"},
    {"beast":"cow","name":"Cow","outcome":"ripped","fameFrom":0,"fameTo":0,"seamFrom":7,"seamTo":7,"note":"re-sewn: 7"}, "... six" ],
  "nexted": 1 }
```

- Chip kinds: `strut royal love billing pet benefit tomato pity`. They always add up to `gained`; `chips` may be `[]`.
- `outcome`: `held ripped half rested` (`half` = one lone half was in it). `note`: `+1`, `-2`, `-1`, `no change` or `re-sewn: 7`.

### `call` adds

```json
{ "step": "first", "prizes": [
    {"place":2,"amount":3,"beasts":[{"beast":"cow","name":"Cow","fame":10,"owners":[0,3]}],"gains":[3,0,0,3]},
    {"place":1,"amount":6,"beasts":[{"beast":"horse","name":"Horse","fame":15,"owners":[0,1]},{"beast":"moose","name":"Moose","fame":15,"owners":[2,3]}],"gains":[6,6,6,6]} ] }
```

`step`: `lineup`, then `second` (left out if there is no second prize), then `first`. If no beast has any fame: `lineup`, then `none`. `prizes` holds only those announced so far, in that order. `gains` is by seat. `players[].applause` already includes the announced prizes.

### `patrons` adds

```json
{ "now": 0, "portraits": [ {"seat":1,"covered":false,"beast":"moose","name":"Moose","paid":true,"points":5}, {"seat":2,"covered":true}, {"seat":0,"covered":true}, {"seat":3,"covered":true} ] }
```

In unveiling order: least applause first. `now` is the portrait just unveiled, -1 while all four are covered. Say "Ben was secretly backing the Moose: +5" (or "+0"). Applause includes what has been unveiled.

### `programme` adds (and keeps `portraits` and `now`)

```json
{ "winners": [3], "tieBreak": null, "bows": [{"seat":3,"beast":"moose","name":"Moose","partner":2}],
  "honours": [{"key":"poison","name":"Poison Pen","text":"Named one beast in a note, then climbed into another","count":4,"seats":[2]}, "... up to six" ],
  "final": [{"seat":3,"place":1,"applause":33,"fromScenes":24,"fromBeasts":9,"fromPatron":0,"rear":2,"tomatoes":1}, "... four, best first" ] }
```

- `bows`: one for each winner; the winner is the head, `partner` the rear.
- `tieBreak`: `null`, `rear`, `tomatoes` or `shared` (several winners). Equal players share a `place`.
- Honour keys: `poison rear alone ripped marksman strutted`. Omitted when the count is 0; several `seats` if tied.
- `over`: `{"headline":"Dan takes the bow as the front half of the Moose","detail":"33 applause, with Ana next on 31.","winners":[3]}`. The shell prints it over the bottom 84 px.

## Phone view

Always: `phase`, `yourMove`, `you` (seat), `hat`.

### `intro`

```json
{ "phase":"intro","yourMove":true,"you":0,"hat":"top hat",
  "patron":{"beast":"crocodile","name":"Crocodile","text":"You score 5 if the Crocodile ends first or second for fame."},
  "mine":[{"beast":"horse","name":"Horse","partner":1,"seam":7,"tonight":7,"fame":0,"pet":false,"mending":false}, "... three" ],
  "ready":false,"readyCount":1,"moths":false }
```

### `scene`, `haggle`, `notes`, `orders` (not locked)

```json
{ "phase":"haggle","yourMove":false,"you":1,"hat":"bonnet","scene":2,"scenes":8,"applause":5,"tomatoes":1,
  "patron":{"beast":"moose","name":"Moose","text":"You score 5 if the Moose ends first or second for fame."},
  "twist":{"key":"royal","name":"Royal Visit","text":"The Queen is watching. Your strut scores double."},"silent":false,
  "mine":[{"beast":"horse","name":"Horse","partner":0,"seam":5,"tonight":5,"fame":7,"pet":false,"mending":true},
          {"beast":"ostrich","name":"Ostrich","partner":2,"seam":7,"tonight":7,"fame":0,"pet":false,"mending":false},
          {"beast":"crocodile","name":"Crocodile","partner":3,"seam":5,"tonight":5,"fame":0,"pet":false,"mending":false}],
  "beasts":["... all six, same shape as on the table"],
  "strutMin":1,"strutMax":5,"tomatoDamage":2,"standings":[6,5,3,2],"history":["... same as the table"],
  "moth":null,
  "done":false,"doneCount":0,"moreTime":{"available":true,"asked":false,"votes":0} }
```

- `patron` goes behind "Hold to see Patron".
- `mending`: nobody can use it this scene. Show it, but closed, in haggle, notes and orders.
- `strutMin` is 2 with No Mumbling: disable the 1 buttons in notes and orders. `tonight` is then never below 4.
- `moth`: `null`, or for one player only `{"beast":"camel","name":"Camel","text":"There is a moth in the Camel. Its seam is really 1 weaker."}`. Seams shown do not include it.
- `done`, `doneCount`, `moreTime` are in `haggle` only.

`notes` adds `"sent": false`. After sending it is `true` and the note is not repeated: "Posted. Look innocent."

`orders` adds `"locked": false` and the notes you received, 0 to 3, in seat order:

```json
"notes":[{"from":1,"beast":"ostrich","name":"Ostrich","theyTake":3,"youTake":4,"total":7,"seam":7}]
```

`seam` is tonight's seam: warn in red if `total` is higher. Tomato targets are the three of `beasts` that you do not own; one that is `mending` is shown closed.

`orders` (not locked) also adds `prompted`: normally `null`. If the 4-minute safety net wrote this player's note, it is that note, `{"to":2,"beast":"camel","name":"Camel","iTake":2,"youTake":3}`, because its owner has never seen it. Say so privately: "You were away, so the prompter wrote to Cleo: Camel. You take 3, I take 2." It is only on that phone; never tell the reader or the table whose note it was.

### `orders`, locked (nothing secret, on purpose)

```json
{ "phase":"orders","yourMove":true,"you":1,"hat":"bonnet","scene":2,"scenes":8,"applause":5,"tomatoes":1,"locked":true }
```

`yourMove` stays true until all four have locked. Taking it back returns the full form, empty, with the notes.

### `curtain`, `call`, `patrons`

`{ "phase":"curtain","yourMove":false,"you":1,"hat":"bonnet" }` and nothing else: "Look up!"

### `tally`

```json
{ "phase":"tally","yourMove":false,"you":2,"hat":"bowler","scene":2,"scenes":8,"applause":5,"tomatoes":0,
  "patron":{"beast":"horse","name":"Horse","text":"You score 5 if the Horse ends first or second for fame."},
  "gained":2,"chips":[{"kind":"tomato","points":2,"label":"+2 tomato"}],"alone":false,"tomatoesFrom":1,"nexted":false,"nextedCount":0 }
```

`tomatoes` is the new number. Show Next while `nexted` is false.

### `programme`

```json
{ "phase":"programme","yourMove":false,"you":1,"hat":"bonnet","place":4,"applause":28,"won":false,"shared":false,
  "fromScenes":17,"fromBeasts":6,"fromPatron":5,"patron":{"beast":"moose","name":"Moose"} }
```

## Actions

Every action may carry `"scene": view.scene`; if it does not match, it is refused as late. Send it always.

| Action | Who, when | Fields and limits |
|---|---|---|
| `{type:"gotIt"}` | phone, `intro` | once |
| `{type:"moths", on:true}` | Mac or phone, `intro` | `on` true or false |
| `{type:"doneTalking", on:true}` | phone, `haggle` | `on` true or false; may be switched back, but repeating the same answer is refused |
| `{type:"moreTime"}` | phone, `haggle` | two different players in the same haggle, once per game |
| `{type:"sendNote", beast:"camel", iTake:2, youTake:4}` | phone, `notes` | `beast` one of `mine` and not `mending`; both numbers whole, `strutMin` to 5; any total. Once |
| `{type:"lockOrder", beast:"camel", strut:2, tomato:"cow"}` | phone, `orders` | `beast` one of `mine` and not `mending`; `strut` whole, `strutMin` to 5; `tomato` null or left out, or one of the three beasts you do not own and not `mending`, and only if `tomatoes` > 0 |
| `{type:"unlockOrder"}` | phone, `orders` | while locked, until the fourth lock |
| `{type:"next"}` | phone, `tally` | once |
| `{type:"skip"}` | Mac only, `scene` and `tally` | the Space key |

## Events (table only)

| Event | Data | Sound idea |
|---|---|---|
| `ready` | `{ready:2}` | tap |
| `scene` | `{scene:2, twist:"royal"}` | card drops on ropes |
| `haggle` | `{silent:false}` | murmur, or tinkly piano |
| `done` | `{done:3}` | tick |
| `moreTime` | `{seconds:30}` | a fresh candle |
| `bell` | `{why:"agreed"}` or `"candle"` | handbell; `notes` begins |
| `note` | `{sent:2}` | paper flick, always identical |
| `delivered` | `null` | all envelopes leave at once; `orders` begins |
| `lock` / `unlock` | `{locked:3}` | wooden latch, always identical |
| `prompter` | `{count:1}` | the safety net filled in this many notes or orders |
| `beat` | exactly the new entry of `beats` | by `kind` |
| `tally` | `{gains:[6,5,3,2]}` | applause, louder for more |
| `call` | `{step:"lineup"}` | drum, then fanfare at `first` |
| `patrons` | `null` | cloths rustle |
| `patron` | `{seat:1, beast:"moose", paid:true, points:5}` | good or bad |
| `programme` | `{winners:[3]}` | fanfare |

The view alone is enough to draw everything; events are for sound and one-off flourishes. The fourth note sends `note` and `delivered` together; the fourth lock sends `lock` and the first `beat` together.

## Decisions

1. **Lobby, QR code, pausing, reconnecting, Play again and Back to games** belong to the Game Night shell, so the game starts at `intro`. The Moths switch therefore sits in `intro`, off by default; the Mac or any phone may change it. Escape, M, F and H are the shell's business too.
2. **Player colours and shapes are the shell's** (`api.token`), not the spec's marigold, teal, violet and sky blue, so that nobody has two colours in one evening. Hats go by seat: 0 top hat, 1 bonnet, 2 bowler, 3 beret. Seats A to D in the spec are 0 to 3.
3. **All four seats count as `waiting` in `notes` and `orders`.** The kit wants the seats that must act, the spec forbids showing who has. Naming all four until the phase ends satisfies both.
4. **Safety net.** The spec lets notes and orders wait for ever. The kit asks that one absent person cannot freeze the game, so after 4 minutes the prompter writes an even split for a random own beast, or an order that keeps the player's own note, with no tomato. It never picks a costume that is being mended, and its two struts never pass tonight's seam, so its promise can always hold (a moth or a tomato can still spoil it, as for anybody). The shell will show this countdown; the game never mentions it. The player finds a prompter's note in `prompted` during orders, and notes written by the prompter never count towards Poison Pen. Got it has the same 4 minutes.
5. **Curtain length.** The spec aims for 20 to 35 s. With four lone halves there is less to see and it takes 12.4 s.
6. **Moths and Wardrobe.** A moth in a costume that is not complete is never mentioned. "-2" becomes "-1" or "no change" when the limit of 3 cuts it short; likewise at 8.
7. **Extras in the theatre's voice:** scene 1 has a card, "Opening Night: No surprises yet. Those are up to you."; a scene without a complete beast has the caption shown above; honours have a one-line reason.
8. **Patron order** is fixed when `patrons` begins and does not change as the bonuses land.
9. **EDITS.json** (a sleeping phone): the candle never stops for a dropped phone, and notes and orders wait only for what is missing. The rules cannot see connections, so somebody who tapped Done talking before dropping still counts as done. The shell greys out disconnected players in every phase alike, which reveals nothing; the game sends nothing about it.
10. **Balance.** The spec's Opportunist is described loosely. Read so that it ignores the timetable it is told about, it loses to two Rotators, and the spec's own remedies (Top Billing 3, wear 3) do not change that. Read so that it trusts people mainly where they are expected, it wins, so that study changed no constant (one was changed later, see 16). `test.js` prints both.
11. **Mending (rule added by the lead).** A costume that was whole last scene, held or ripped, is being mended and rests for one scene, in every scene. It replaces the spec's Union Rules bar, which could shut a player out, and it is the cure for a couple who always share one costume. Everybody always keeps at least two usable costumes and two costumes to throw at. A note about a mending costume is refused too, because nobody could keep it.
12. **Union Rules** now means the opposite of the spec's card: the menders are on strike, so nothing rests that scene and even last scene's costumes can be used again.
13. **No Mumbling** also says "No seam goes below 4", after moth and tomatoes too. The floor of a scene is always two of the smallest struts (1 + 1, or 2 + 2), so no costume is ever hopeless.
14. **Tomatoes** can only be thrown at the three costumes you do not own. The spec allowed your own other two, which could never score.
15. **How to Play** in `meta.json` is worded differently from the spec, says where the rules differ (11 and 14), and names the end prizes, 6 and 3, and the Patron's 5. The table repeats the prizes on the scene 8 card, and the tie-break at the line-up. After every scene the wardrobe sign says what goes to be mended, and that seams stay from 3 to 8.
16. **A ripped costume comes back at seam 7** (the spec says 5). It helps the pairs who got hurt, and it is one number on the wardrobe sign. All other constants are the spec's. A couple who share whenever they can now win about 55 to 63% between them against ordinary simulated players, depending on what they do while their costume rests (74 to 82% before; fair is 50%). What is left is not the marriage but keeping one's word: two strangers who simply always keep it win 64%, and a couple against two others who keep theirs win 49%. See `audit/balance.md`.
17. **The last scene is not doubled** (lead). Before scene 8 the last player could still win in about 4 of 10 simulated games, if everything went right.
18. **The spec's full game** in `test.js` and `audit/referee.js` swaps its last two twists and moves one wasted tomato, because it used the Moose twice running.
