# The Last Dumpling: views

12 rounds. Each round: `claim` > `grab` > `hands` > `lid` > `eat`. After the last `eat`: `end`.
There are 8 to 14 dumplings (always read `min` and `max` from the view, draw up to 14). A grab is 1 to 5 (`most`).

| Phase | Who acts | Time | What happens |
|---|---|---|---|
| `claim` | the cook | 40 s | Cook sees the true number on the phone and announces one. Too slow: a random number |
| `grab` | everybody without a grab | 45 s | Talk and secretly grab. Can be changed until all four are in, then it ends at once. Too slow: grabs 1 |
| `hands` | nobody | 4 s | All grabs and their total are shown. Lid still on |
| `lid` | nobody | 2 s + 0.3 s per dumpling | Lid lifts, `truth` appears: count them one by one, about 0.3 s each |
| `eat` | nobody | 5 s | `enough`, `ate` and new `scores` |
| `end` | nobody | game over | Shell shows the result |

## Table view

Always the same fields. Not known yet means `null`.

```json
{ "phase": "eat", "waiting": [], "round": 1, "rounds": 12, "cook": 0, "min": 8, "max": 14, "most": 5,
  "claim": 8, "in": [true, true, true, true],
  "grabs": [3, 2, 1, 4], "total": 10, "truth": 9,
  "enough": false, "greedy": [3], "ate": [3, 2, 1, 0], "scores": [3, 2, 1, 0] }
```

- `claim`: from `grab` on. `in[seat]`: has grabbed (never how many).
- `grabs`, `total`: from `hands` on. `truth`: from `lid` on.
- `enough`, `greedy` (seats that got nothing), `ate`: from `eat` on. `scores` change at `eat`.
- `end` keeps the last round's fields, like `eat`.

## Phone view

```json
{ "phase": "grab", "yourMove": true, "round": 1, "rounds": 12, "cook": 0, "youCook": true, "min": 8, "max": 14, "most": 5,
  "truth": 9, "claim": 8, "mine": null, "canChange": false,
  "enough": null, "ate": null, "score": 0 }
```

- `truth`: the cook always, the others only from `eat` on (else `null`).
- `mine`: your own grab or `null`. `canChange`: you have grabbed but may still pick another number.
- `enough`, `ate` (your dumplings this round, 0 if you were too greedy): from `eat` on. `score`: your total.
- In `hands` and `lid` say "Look at the table".

## Actions (phones only)

- `{ "type": "claim", "number": 8 }`: the cook, in `claim`, `min` to `max`.
- `{ "type": "grab", "number": 3 }`: anybody, in `grab`, 1 to `most`. Send again to change it.

## Events (table)

- `round` `{ "round": 1, "cook": 0 }`
- `claim` `{ "cook": 0, "claim": 8 }`
- `grab` `{ "seat": 2 }`: a hand is ready (first time only)
- `hands` `{ "grabs": [3, 2, 1, 4], "total": 10 }`
- `lid` `{ "truth": 9 }`
- `eat` `{ "enough": false, "greedy": [3], "ate": [3, 2, 1, 0] }`
- `end` `{ "winners": [0] }`
