# Vanishing Ink: views, actions, events

Kept in step with `game.js`; `test.js` checks that the examples below have exactly the fields of the real views.

**Words used everywhere**
- Seats are 0 to 3. Places are **1 to 6**: 1 = seats 0,1 · 2 = seats 1,2 · 3 = seats 2,3 · 4 = seats 0,3 · 5 = seats 0,2 · 6 = seats 1,3.
- Table corners: seat 0 top left, 1 top right, 2 bottom right, 3 bottom left. "Clockwise" is 0, 1, 2, 3.
- Goods, always in this order: `silk tea spice amber wine`. Colours, letters and pictures are in SPEC `data`.
- A pile of cards is a sorted list of goods, repeats included: `["silk","silk","tea"]`. Cards of one good are identical.
- **Terms** (one side of a contract): `{"cards":["silk"],"coins":2}`. 0 to `limits.cards` cards and 0 to `limits.coins` coins, at least one thing.
- Ink is `"real"` or `"vanishing"`. On the table an ink is `null` until the step that reveals it.
- "What" is a good or `"coins"`.
- Views never contain names. Fill in names from `api.players`.

## Order of play

| Phase | Steps and time | Ends when | `waiting` |
|---|---|---|---|
| `patron` | 40 s | all four `ready`, or timer | seats that have not tapped Got it |
| `deal` | step `twist` 5 s, step `cards` 7 s | timer | none |
| `bargain` | 240 s in round 1, then 150 s (Mac: +60 s once a round) | timer, four "I am done", or six signed | seats whose "I am done" is off |
| `last` | 25 s | timer, or every live place signed or closed | seats that owe an answer |
| `candle` | 45 s | timer or four "I am done" | seats whose "I am done" is off |
| `show` | `place` 3 s, then per tested signature `flame` 1.5 s and `result` 3.5 s (4.8 s if the contract tears) | timer | none |
| `reveal` | per contract `lift` 1.6 s, `first` 1.6 s, `second` 1.6 s, `move` 3 s (4.5 s for a swindle) | timer | none |
| `market` | `sell` 2.5 s per seat, `debts` 3.5 s (only if any), `vials` 2 s, `wait` 20 s | four `next` or timer in `wait` | in `wait`: seats that have not tapped Next |
| `swindle` | 12 s (5 s if there was none) | timer | none |
| `unmask` | per player `envelope` 3.5 s, `patron` 3 s, `total` 2.5 s | timer | none |
| `end` | the end, `over` is set | | none |

`patron` once, then `deal` to `market` four times, then `swindle`, `unmask`, `end`.
Skipped: `last` if no offer is open; `candle`, `show` and `reveal` if nothing was signed; `show` if all four passed; `reveal` if every contract was torn.

## Table view

### The same fields in every phase

```json table
{ "phase": "bargain", "waiting": [0,1,3], "round": 1, "rounds": 4, "lastRound": false,
  "twist": {"id":"quiet","name":"A quiet market","text":"Enjoy it.","good":null},
  "limits": {"cards":2,"coins":5},
  "pays": {"fake":3,"wrong":3,"honest":2,"basket":0},
  "prices": {"silk":[0,1,3,6,10],"tea":[0,1,3,6,10],"spice":[0,1,3,6,10],"amber":[0,1,3,6,10],"wine":[0,1,3,6,10]},
  "players": [
    {"seat":0,"coins":10,"cards":["silk","silk","tea","amber","wine"],"vials":2,"done":false,"promised":["tea","amber"],"promisedCoins":0,"twice":[],"record":{"real":0,"vanishing":0}},
    {"seat":1,"coins":10,"cards":["silk","tea","tea","spice","wine"],"vials":2,"done":false,"promised":["silk"],"promisedCoins":0,"twice":[],"record":{"real":0,"vanishing":0}},
    {"seat":2,"coins":10,"cards":["silk","spice","spice","amber","wine"],"vials":2,"done":true,"promised":["silk","silk"],"promisedCoins":0,"twice":["silk"],"record":{"real":0,"vanishing":0}},
    {"seat":3,"coins":10,"cards":["tea","spice","amber","amber","wine"],"vials":2,"done":false,"promised":["spice"],"promisedCoins":0,"twice":[],"record":{"real":0,"vanishing":0}} ],
  "leaders": [],
  "places": [
    {"place":1,"seats":[0,1],"status":"signed","rev":2,"live":false,"from":0,"to":1,"offers":1,"torn":false,"last":{"kind":"sign","by":1},
     "sides":[{"seat":0,"cards":["tea"],"coins":0,"signed":true,"twice":[],"tag":null,"ink":null},
              {"seat":1,"cards":["silk"],"coins":0,"signed":true,"twice":[],"tag":null,"ink":null}]},
    {"place":2,"seats":[1,2],"status":"empty","rev":2,"live":false,"from":null,"to":null,"offers":1,"torn":false,"last":{"kind":"takeBack","by":1},"sides":null},
    "... always six, in place order" ],
  "lines": [
    {"place":1,"seat":0,"what":"tea","card":2,"coins":0,"pencil":false,"twice":false},
    {"place":6,"seat":1,"what":"coins","card":null,"coins":3,"pencil":true,"twice":false} ],
  "log": [ {"n":7,"kind":"offer","by":1,"to":3,"place":6} ],
  "debts": [],
  "history": [],
  "deal": null, "bargain": {"minuteUsed":false}, "show": null, "reveal": null, "market": null, "swindle": null, "unmask": null, "final": null }
```

- `round` is 0 in `patron` (and `twist` is `null`), then 1 to 4.
- `limits`: what one side of a contract may give. In round 4 it is `{"cards":1,"coins":0}`: one card for one card. Print the rule there, and hide the coin buttons.
- `twist.id`: `quiet` (round 1), `gold rotten basket pockets insults judge leaky honesty` (`gold` and `pockets` never in round 4). `good` is set for `gold` and `rotten`. `text` is ready to show, with the good's name in it and, for Full Basket, the real prize (12 in round 4).
- `prices[good][n]`: what n cards of it sell for this round, twist and round 4 doubling included. `pays`: a caught faker pays `fake` to each accuser, a wrong accuser pays `wrong`, `honest` is the bonus for each signer of an honest swap, `basket` the Full Basket prize (0, 6 or 12).
- `players[].vials`: the **public** count, fixed from the deal until the market's `vials` step. `promised`: goods promised in signed contracts. `twice`: whats promised twice (red). `record`: how this player's signatures of finished rounds turned out (public memory, torn contracts included; fewer vanishing signatures win a tie). `cards` and `coins` are live, and change at the step where things move.
- `leaders`: most public coins, `[]` if all four are equal.
- **Place** `status`: `empty offered signed closed`. `rev` grows with every visible change. `live`: in `last`, this place may still be signed. `from` sent the offer, `to` must answer (both stay after signing). `offers`: offers written here this round. `sides` is `null` unless offered or signed, lower seat first. `side.signed`: in `offered` only the sender's side, in `signed` both. `side.twice`: whats on this side with a red line. `side.tag`: the number of the wax tag, 1 upwards over all signatures, in `candle` and `show` only. `last`: the latest thing that happened here this round, or `null`; kinds as in `log`.
- **`lines`**: one per promised card and one per promised coin sum, in `bargain last candle show` (else `[]`; none for torn contracts). `card` is the position in that player's `cards`. Promises are spread over equal cards and double up only when none is left. When a contract tears in `show`, its lines go and the others may move to a free equal card. `pencil`: offer only, draw dotted. `twice`: draw red, thick, dashed, with the tag PROMISED TWICE.
- **`log`**: up to 6 latest happenings this round, oldest first; `n` always grows. Kinds and words: `offer` "Ben sent Dan an offer" · `change` "Ben changed the offer to Dan" (own offer replaced) · `counter` "Dan wants other terms from Ben" · `refuse` "Dan refused Ben" · `takeBack` "Ben took it back" · `back` "Ben's offer to Dan came back" (Ben signed the same goods away elsewhere; logged just before that `sign`) · `sign` "Ben and Dan signed" (`by` agreed last) · `expire` "Dan never answered Ben" (end of `last`).
- `debts`: candle debts written down but not yet paid, `{"from":0,"to":2,"coins":3}`, one per pair and direction. Empty again once the market's `debts` step pays them.
- The blocks from `deal` to `final` are `null` outside their own phase, except as said below.

`history`: finished rounds, oldest first, added at the market's `vials` step:

```json history
{ "round":1, "twist":{"id":"quiet","name":"A quiet market","text":"Enjoy it.","good":null},
  "contracts":[ {"place":5,"torn":false,"kind":"swindle","bonus":0,"faker":2,"victim":0,
      "sides":[{"seat":0,"cards":["amber"],"coins":0,"ink":"real"},{"seat":2,"cards":["silk"],"coins":0,"ink":"vanishing"}]} ],
  "tests":[ {"place":3,"signer":2,"testers":[0],"result":"real"} ],
  "sales":[7,8,10,6], "coins":[16,23,25,15], "vialsUsed":[0,0,1,1] }
```

`kind` is as in `reveal`, or `"torn"`.

### `deal`

`"deal": {"step":"twist"}`. In `twist` the new vials are already counted and hands are empty (`cards: []`): turn the twist card. In `cards` the 20 cards are there: fly them out. `lastRound` true: hang the ribbon "Last round. Everything sells for double."

### `bargain` and `last`

`"bargain": {"minuteUsed":false}` in `bargain` only. The Mac may send `{"type":"addMinute"}` once a round.
In `last`, dim every place whose `live` is false. A live place that was taken back, or whose offer came back, is `empty` and still `live`.

### `candle`

Nothing about picks, only `players[].done`. Say "Who is lying?" and the two amounts from `pays`.

### `show`: the candle show

```json show
{ "step":"result", "index":0, "total":2,
  "tests":[ {"place":3,"signer":2,"other":3,"tag":3,"testers":[0],"result":"real","debts":[{"from":0,"to":2,"coins":3}],"tears":false},
            {"place":6,"signer":3,"other":1,"tag":8,"testers":[1],"result":null,"debts":[],"tears":false} ] }
```

- Step `place` (index 0): all candles slide to their signatures with the testers' tokens. Then for each test: `flame` (rising, result still `null`) and `result`.
- `result`: `null`, `"real"` or `"fake"`. `debts` belong to this test. `tears`: this test tore the contract just now.
- After a tear the untested signature is shown too: read `places[].sides[].ink`. If that signature has its own candle still to come, its ink stays `null` until then.

### `reveal`

```json reveal
{ "step":"move", "index":2, "total":3, "order":[1,3,5], "place":5, "seats":[0,2], "red":true,
  "outcome":{"kind":"swindle","faker":2,"victim":0,"bonus":0,"moves":[{"from":0,"to":2,"cards":["amber"],"coins":0}]} }
```

- `order`: the surviving contracts, those without red first. `place`: the one in the middle now. `seats`: in the order the signatures are shown; `red`: whether it has a red line.
- `lift`: it rises. `first`: the ink of `seats[0]` appears in `places[].sides[].ink`. `second`: the ink of `seats[1]`. `move`: `outcome` is filled in, cards, coins and bonus have moved. `outcome` is `null` before `move`.
- Outcome kinds: `honest` "Honest work. 2 coins each." (use `bonus`) · `fair` both real, no bonus: "A fair swap, but no bonus." · `swindle` "Cleo pays Ana with fresh air." (`faker`, `victim`) · `liars` "Two liars, one contract. Nothing moves." `faker` and `victim` are `null` except in `swindle`.

### `market`

```json market
{ "step":"wait", "seat":null, "note":null,
  "sums":[ {"seat":0,"start":10,"contracts":0,"bonus":2,"sales":{"sets":[{"good":"silk","count":3,"coins":6},{"good":"wine","count":1,"coins":1}],"basket":0,"total":7},"debts":-3,"end":16},
           "... four, by seat" ],
  "payments":[ {"from":0,"to":2,"owed":3,"paid":3}, {"from":3,"to":1,"owed":3,"paid":3} ],
  "vialsUsed":[0,0,1,1], "ready":[2] }
```

- `sell`: `seat` is selling now; its `sales` and coins are already in. Sellers to come have `sales: null`. Coins in `sales` include twist and doubling, so sets plus basket is the total. Sold cards stay lying there until the next deal.
- `debts`: `payments` filled in (else `[]`). `paid` below `owed` means the rest is forgiven. `sums[].debts` is what came in minus what went out; it is `null` until the debts are settled. `contracts` is coins received minus coins paid through contracts.
- `vials`: `vialsUsed` by seat (else `null`), public vials drop, round goes into `history`.
- `wait`: `end` is filled in (else `null`); `ready` lists seats that tapped Next.
- `note`: `"Nobody trusted anybody. Fair enough."` if nothing was signed, `"Every contract went up in smoke."` if all were torn, else `null`.
- All inks of the round stay visible in `places`.

### `swindle`

```json swindle
{ "none":false, "round":1, "place":5, "faker":2, "victim":0, "promised":{"cards":["silk"],"coins":0}, "got":{"cards":["amber"],"coins":0}, "size":3 }
```

`{"none":true}` alone if there was none: "No swindles tonight. Deeply suspicious."

### `unmask`

```json unmask
{ "step":"patron", "index":1, "seat":0, "order":[3,0,2,1],
  "rows":[ {"seat":3,"coins":49,"patron":{"good":"tea","name":"Colonel Steep","line":"Civilisation is a hot drink."},"cards":7,"patronCoins":14,"vials":3,"total":66},
           {"seat":0,"coins":52,"patron":{"good":"silk","name":"Madame Ruffle","line":"I shall not be seen in cotton."},"cards":9,"patronCoins":18,"vials":null,"total":70},
           {"seat":2,"coins":58,"patron":null,"cards":null,"patronCoins":null,"vials":null,"total":58},
           {"seat":1,"coins":61,"patron":null,"cards":null,"patronCoins":null,"vials":null,"total":61} ],
  "ranking":[0,3,1,2] }
```

- `order`: fewest public coins first. `rows` are in that order. `total` is what is on the table so far; `ranking` sorts seats by it, best first.
- `envelope`: drum roll, nothing new. `patron`: patron, cards sold and patron coins in. `total`: unused vials in.

### `end`

```json final
{ "rows":[ {"seat":0,"place":1,"coins":52,"patron":{"good":"silk","name":"Madame Ruffle","line":"I shall not be seen in cotton."},"cards":9,"patronCoins":18,"vials":1,"total":71,"lies":1},
           "... four, best first" ],
  "winners":[0], "tieBreak":null, "orphan":"spice",
  "awards":{"trustworthy":{"seats":[0],"real":8,"signed":9},"shameless":{"seats":[3],"count":4}},
  "swindle":{"none":false,"round":3,"place":2,"faker":1,"victim":2,"promised":{"cards":["tea"],"coins":2},"got":{"cards":["wine","wine"],"coins":0},"size":6} }
```

- `tieBreak`: `null`, `"lies"` (level on coins, decided by fewer signatures in vanishing ink) or `"shared"`. `rows[].lies` is that number. `place` can repeat for a shared place. `orphan`: the good no patron wanted.
- `shameless.seats` is `[]` if nobody used any: "Nobody. We do not believe it." `trustworthy.seats` is `[]` only if nobody signed anything.

## Phone view

### The same fields in every phase

`phase yourMove round rounds lastRound twist limits pays prices players` as on the table (`yourMove` instead of `waiting`), and:

```json phone
{ "phase":"bargain", "yourMove":true, "round":1, "rounds":4, "lastRound":false,
  "twist":{"id":"quiet","name":"A quiet market","text":"Enjoy it.","good":null}, "limits":{"cards":2,"coins":5},
  "pays":{"fake":3,"wrong":3,"honest":2,"basket":0}, "prices":{"silk":[0,1,3,6,10],"...":[]},
  "players":[ {"seat":0,"coins":10,"cards":["silk","silk","tea","amber","wine"],"vials":2,"done":false,"promised":["tea"],"promisedCoins":0,"twice":[],"record":{"real":0,"vanishing":0}}, "... four" ],
  "you":2, "done":false,
  "secrets":{ "patron":{"good":"amber","name":"Professor Resin","line":"The gnat inside is called Gerald."},
    "patronCards":0, "patronCoins":0, "vials":1, "spare":1,
    "free":{"silk":0,"tea":0,"spice":2,"amber":1,"wine":1,"coins":10},
    "locked":[{"what":"silk","count":1,"with":[3]}],
    "inks":[{"place":3,"with":3,"ink":"real","status":"signed"},{"place":5,"with":0,"ink":"vanishing","status":"signed"}] },
  "deals":[
    {"place":3,"with":3,"status":"signed","tile":"signed","rev":2,"live":false,"from":2,"offers":1,"last":{"kind":"sign","by":3},
     "give":{"cards":["silk"],"coins":0},"get":{"cards":["spice"],"coins":0},"giveTwice":["silk"],"getTwice":[],
     "mine":{"ink":"real","returned":null}},
    {"place":5,"with":0,"status":"signed","tile":"signed","rev":2,"live":false,"from":2,"offers":1,"last":{"kind":"sign","by":0},
     "give":{"cards":["silk"],"coins":0},"get":{"cards":["amber"],"coins":0},"giveTwice":["silk"],"getTwice":[],
     "mine":{"ink":"vanishing","returned":null}},
    {"place":2,"with":1,"status":"empty","tile":"write","rev":0,"live":false,"from":null,"offers":0,"last":null,
     "give":null,"get":null,"giveTwice":[],"getTwice":[],"mine":{"ink":null,"returned":null}} ],
  "ready":false, "candle":null, "market":null, "result":null }
```

- **`secrets` and every `deals[].mine` may only be drawn while a finger holds the button** (`mine.returned` is the exception: everybody saw that offer). `vials` is what you have left, `spare` what is not in one of your open offers. `free` is what real ink can still promise. `locked[].with`: the partners of the contracts that locked it. `inks`: signed contracts and own open offers of this round. `patronCoins` grows at your own turn of the market's `sell` step.
- `deals`: always three, clockwise from you: `with` = you+1, you+2, you+3. `[]` in `patron`, `swindle`, `unmask`, `end`. `give` is your side, `get` the other's.
- `tile`: `write` "Write a deal" · `answer` "Wants your answer" · `waiting` "Waiting for them" · `signed` · `closed`.
- `last` by the other player gives the notices: `takeBack` "Ben's offer is off the table.", `back` "Ben promised the same to somebody else, so the offer went back.", `refuse` "Ben refused.", `change` or `counter` "Ben changed the deal. Look again."
- `mine.returned`: after your offer was taken back or came back: `{"give":{...},"get":{...},"why":null}`. Prefill the builder with it. `why` is `null` if you took it back yourself, else `{"with":1,"what":["silk"]}`: you have just promised your silk to seat 1 and do not own enough for both. Gone after the next offer here.
- `ready`: you have tapped Got it (`patron`) or Next (`market`).
- **Which inks work for a draft** (same check as the server): REAL if every good in `give.cards` occurs at most `free[good]` times and `give.coins <= free.coins`. VANISHING if `secrets.spare > 0`, or if your own open offer at this place is already in vanishing ink. Neither: "Change what you give."

### `candle`

```json phonecandle
{ "choices":[ {"place":1,"signer":0,"other":1,"tag":1,"cards":["tea"],"coins":0,"twice":[],"vials":2} ], "pick":{"place":1,"signer":0} }
```

`choices`: every signature on the table except yours, in `tag` order; `cards`/`coins` is what the signer promised to `other`. `vials` is the signer's public count; at 0 the signature must be real. `pick` is `null` for "Trust everyone" (also the default). It can be changed until the phase ends, even after "I am done".

### `market`

`market` is `null` until the step `wait`, then your own row of the table's `sums` plus the fines you paid or won: `{"seat","start","contracts","bonus","sales","debts","end","payments","fooledBy"}`. `payments` has the shape of the table's, only those from or to you (the table has shown them all by then). `debts` is their net and can be 0 although you both paid and won. `fooledBy`: seats whose vanishing ink gave you nothing for your real ink this round (all shown on the table by then). Show Next while `yourMove`. In round 4 the button leads to the final reckoning.

### `end`

```json phoneresult
{ "place":1, "won":true, "shared":false, "coins":52, "patronCoins":18, "vials":1, "total":71, "vanishing":1, "thanks":"Thank you for your business." }
```

`shared`: you won together with somebody. `vanishing`: how many you signed. `thanks` is "Thank you for your honesty." if none.

### `deal`, `show`, `reveal`, `swindle`, `unmask`

"Eyes on the table." The held secrets still work.

## Actions

| Action | Phases | Who and limits |
|---|---|---|
| `{"type":"ready"}` | `patron` | once |
| `{"type":"offer","place":3,"rev":0,"give":{"cards":["silk"],"coins":0},"get":{"cards":["spice"],"coins":0},"ink":"real"}` | `bargain`, `last` (live) | either player of an empty or offered place. On an offered place it replaces the offer: "Change it" for both sides. `give` is always the sender's own side |
| `{"type":"agree","place":3,"rev":1,"ink":"real"}` | same | the one who must answer |
| `{"type":"refuse","place":3,"rev":1}` | same | the one who must answer; in `last` it closes the place |
| `{"type":"takeBack","place":3,"rev":1}` | same | the sender |
| `{"type":"changeInk","place":3,"rev":1,"ink":"vanishing"}` | same | the sender; nobody else notices, `rev` stays |
| `{"type":"setDone","on":true,"phase":"bargain"}` | `bargain`, `candle` | any time. `phase` is optional: the phase the button was drawn in, so that a tap just after the bell does not count for the next phase. In `bargain` offer, agree, refuse and takeBack switch your own off again |
| `{"type":"candlePick","place":3,"signer":2}` | `candle` | a signature that is not yours |
| `{"type":"candlePick","pass":true}` | `candle` | "Trust everyone" |
| `{"type":"next"}` | `market`, step `wait` | once |
| `{"type":"addMinute"}` | `bargain` | the Mac only, once a round |

- `rev` is the `rev` of the deal as shown. If it is out of date the move is refused with words to show: "Ana's offer got here first.", "Ben changed the deal. Look again.", "Too late. It is signed."
- **Crossing offers**: if `offer` is refused and the deal is now `offered` from the other side, keep the draft and add a button "Send mine instead". It opens the builder with the draft and a fresh ink panel and sends `offer` with the new `rev`.
- **Signing can hand offers back**: whoever signs something away gets back every other open offer of theirs that promises the same good (or coins), if they do not own enough for both. Those places are then `empty` with `last.kind` `back`, and the offer may be sent again. An `agree` that is not refused always signs.
- Refusal words never mention an ink, a vial or a lock, so they are safe to show at rest.

## Events (table only)

| Event | Data | When |
|---|---|---|
| `ready` | `{seat}` | Got it, wax seal on the envelope |
| `deal` | `{round,twist}` (twist id) | twist card turns |
| `cards` | `{round}` | cards fly out |
| `market` | `{round}` | bargaining opens |
| `offer` | `{place,by,to,kind}` kind `offer change counter` | quill |
| `refuse` | `{place,by,to,auto}` | paper crumple; `auto` at the end of `last` |
| `takeBack` | `{place,by,to}` | also when an offer comes back, just before the `sign` that caused it |
| `sign` | `{place,by,to}` | wax stamp; `by` agreed |
| `twice` | `{seat,what}` | a red glow begins |
| `done` | `{seat,on}` | |
| `minute` | `{}` | one minute added |
| `bell` | `{to}` = `last candle market` | bargaining is over |
| `dark` | `{}` | candle phase begins |
| `trust` | `{}` | nobody tested anything |
| `candles` | `{tests:[{place,signer,testers}]}` | candles slide |
| `flame` | `{place,signer}` | |
| `verdict` | `{place,signer,result,testers,coins,tears}` | coins per tester |
| `lift` | `{place}` | |
| `ink` | `{place,seat,ink}` | a signature glows or fades |
| `move` | `{place,kind,moves,bonus,faker,victim}` | goods fly, or dust |
| `sale` | `{seat,sets,basket,total}` | |
| `payments` | `{payments}` | |
| `vials` | `{used}` | |
| `next` | `{seat}` | |
| `swindle` | the `swindle` block | |
| `envelope` | `{seat}` | drum roll |
| `unmask` | `{seat,good,patronCoins}` | |
| `total` | `{seat,vials,total}` | |
| `finish` | `{winners}` | fanfare |

## Decisions

1. **Kit over SPEC**: no lobby, rules page, pause, rejoin or variant switch (Patron Hunt is left out). Message ids are not needed: `rev` and explicit on/off values make repeats harmless.
2. **Red after a tear**: torn contracts no longer count towards double promises. What stays red still holds at least one fake.
3. **Second candle on a torn contract**: its ink stays covered until its own flame, for the drama.
4. **An Agree never bounces** (the lead's decision, against the SPEC's SNAG rule and its LOCKS and VIALS tests). A bounced Agree told the agreer that another signature of the sender was real, or that all of them were fake. Now two rules make it impossible: (a) signing something away hands back at once your other open offers of the same thing, if you do not own enough for both. Only public facts decide this, so it tells nobody anything, and you may send the offer again as a deliberate double promise; (b) an open offer in vanishing ink holds one of your inks until it is answered. Only you are told. The tile "Needs another look" is gone with it.
5. **`rev` never starts again**, so a late tap from an earlier round cannot hit a new offer.
6. Reveal steps run slightly longer than in the SPEC, so the room can follow.
7. A place that was taken back in `last` stays open until the 25 seconds are over.
8. After round 4 the market also waits for Next (or 20 s), then the swindle follows.
9. **The honest bonus is 2, not 1** (and 4 in Honesty Week, not 3). With 1, always-honest robots won only about one game in ten; the SPEC's own tuning order says to raise this first. Always print `pays.honest` or `outcome.bonus`, never a fixed number. The SPEC's worked example therefore ends 1 coin higher for everybody: 16, 23, 25, 15. Measured again in the final review with the SPEC's four robot types, 220 games each: with 2, honest 22%, mixed 21%, always fake 18%, saver 39%; with 1, honest 17%, mixed 26%, always fake 21%, saver 36%. All are inside the SPEC's 12% to 40%, so the 2 is a choice, not a need: it keeps honesty worthwhile at a table that rarely accuses. No constant was changed. After Decisions 4, 10 and 11 (1,051 games): saver 31%, honest 26%, mixed 25%, always fake 18%.
10. **Tie-break: fewer signatures in vanishing ink**, then the win is shared. The SPEC counted contracts in which both were honest, which could favour the bigger liar. The rules, the last deal and the last envelope say it before the end.
11. **Round 4: one card for one card, no coins** (against kingmaking). Before, one present from the last-placed to the second-placed player in round 4 lifted the second from 24% to 78% of wins (444 games); now from 21% to 38% (809 games). The price is a slightly safer lead: the player who is truly ahead after round 3 wins about 75% instead of 70%. Tried and not used: "the same number of cards each way, no coins" (21% to 46%). Deep Pockets can therefore not come in round 4.
12. **"Saved by the ink never used"** is the headline when the winner was not richest on the table but would have won without any patron coins, tie-break included; "The patron made the difference" only when the patrons really did.
