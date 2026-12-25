# The Cat Decides: views

Seats 0 to 3 sit round the rug; seat i is opposite seat (i + 2) % 4. All arrays of four are by seat.

## Phases

`deal` 4 s, then for each round `pick` (up to 45 s, ends when all four cards are down), then the reveal:
`flip` 2.8 s (cards turn over) -> `cancel` 2.8 s (only if numbers are equal) -> `call` 2.6 s (the highest left rings its bell, the cat considers) -> `move` 2.8 s or `lap` 5 s.
If all four cancel: `flip` -> `cancel` -> `yawn` 3.4 s.
Round 7 has `last` (3 s, "the last card plays itself") instead of `pick`. After 7 rounds comes `deal` again; after 3 hands, `end`.

Somebody is waiting only in `pick`. Whoever is too slow plays a random card.

## Table view (same keys in every phase)

```json
{ "phase": "call", "waiting": [], "hand": 1, "hands": 3,
  "steps": [0, 0, 1, 0], "lap": null, "laps": [1, 0, 0, 0],
  "left": [[1,2,3,4,5,6], [1,2,3,4,5,6], [1,2,3,4,6,7], [1,3,4,5,6,7]],
  "down": [true, true, true, true], "cards": [7, 7, 5, 2], "cancelled": [0, 1], "caller": 2 }
```

| Key | Meaning |
|---|---|
| `hand`, `hands` | this hand, 1 to 3, and how many there are |
| `steps` | how many steps the cat is towards each seat (0 or 1). Two neighbours can both have 1: the cat is then between them. Opposite seats never both have one. All 0: the middle |
| `lap` | the seat whose lap the cat is on (`lap`, and `end`: the winner), or null. `steps` is all 0 meanwhile |
| `laps` | the score |
| `left` | cards each seat can still play, public. In `pick` and `last` it still holds the card lying face down |
| `down` | who has put a card down. False for all in `deal` and `end` |
| `cards` | the four cards, from `flip` to the end of the round; null in `deal`, `pick`, `last`, `end` |
| `cancelled` | seats whose number is cancelled: filled from `cancel` on, `[]` before or if there are none |
| `caller` | the seat that calls the cat: filled from `call` on, else null |

By phase: `deal` cards null, steps kept from the last hand. `pick` waiting holds the seats still to play. `last` down all true, cards null. `flip` cards shown, nothing judged yet. `cancel` + `cancelled`. `call` + `caller`, `steps` still old. `move` `steps` new. `lap` `lap` set and `laps` already counted. `yawn` caller null, steps unchanged. `end` the shell shows the result.

## Phone view (same keys in every phase)

```json
{ "phase": "pick", "yourMove": true, "hand": [1,2,4,6,7], "mine": null, "news": null,
  "steps": [0, 0, 1, 0], "laps": [1, 0, 0, 0], "left": [[1,2,4,6,7], [1,2,3,4,6], [1,3,4,6,7], [1,3,5,6,7]] }
```

| Key | Meaning |
|---|---|
| `hand` | your cards left. In `pick` and `last` it still holds the card you put down (`mine`); from `flip` on it does not |
| `mine` | the card you put down this round, or null. A card cannot be taken back |
| `news` | null until the table has shown it. In `move`, `yawn`, `lap`: `"step"` (the cat came one step to you), `"lap"` (it is on your lap), `"cancelled"` (your number was equal to another), `"none"` (somebody else called louder) |
| `steps`, `laps`, `left` | as on the table |

`pick` with `yourMove` true: choose a card. `pick` with `yourMove` false: `mine` is down, wait for the others. All other phases: look at the table.

## Action (phones only)

`{ "type": "play", "card": 5 }` in `pick`, a whole number from `hand`, once per round.

## Events (to the table)

| Event | Data | When |
|---|---|---|
| `deal` | `{ "hand": 2 }` | a hand begins |
| `down` | `{ "seat": 1 }` | somebody put a card face down |
| `flip` | `{ "cards": [7, 7, 5, 2] }` | the cards turn over |
| `cancel` | `{ "seats": [0, 1] }` | equal numbers are crossed out |
| `call` | `{ "seat": 2 }` | the highest left calls |
| `move` | `{ "seat": 2 }` | the cat takes one step towards that seat |
| `lap` | `{ "seat": 2 }` | the cat jumps onto that lap |
| `yawn` | null | everything cancelled, the cat stays |
| `end` | `{ "winners": [2] }` | the game is over (all four seats if the cat never sat on anybody) |
