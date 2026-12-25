# Room for Two: views, actions, events

Seats are 0 to 3. The order of a round is `write` > `reveal` > `same` (> `vote` > `same`) > `board` > `score`, twelve times, then `end`.

## Table view

Always there: `phase, waiting:[seats], round:1-12, rounds:12, question, scores:[4], sent:[4 booleans], answers:[4], groups, vote, outcome`.
`answers[seat]`: `null` = suitcase still closed, `""` = opened, but nothing was written, otherwise the text (at most 24 characters).

| Phase | Lasts | What is new |
|---|---|---|
| `write` | up to 45 s, ends when all four sent | `waiting` = seats still writing. All `answers` null. |
| `reveal` | 1.5 s closed, then one suitcase every 1.8 s | `answers` fill up one by one, in random order |
| `same` | 9 s, passes by itself (left out if there are not two different answers) | `groups`: matching seats together. "Same thing? Say so on your phone." |
| `vote` | up to 20 s, then 2.5 s with the result | `vote`. `waiting` = seats still to vote |
| `board` | 5.5 s | `outcome`: who walks up the gangplank, who falls in, who stays in the rain. Scores are still the OLD ones |
| `score` | 3.5 s | `scores` are the new ones; `outcome` stays |
| `end` | - | The shell's result bar. Everything of round 12 stays |

`groups` is null in `write` and `reveal`. `vote` is null outside `vote`. `outcome` is null before `board`.

```json
{"phase":"write","waiting":[2],"round":3,"rounds":12,"question":"Something you should never put in a dishwasher","scores":[2,1,0,1],"sent":[true,true,false,true],"answers":[null,null,null,null],"groups":null,"vote":null,"outcome":null}
```
`reveal`: `"answers":[null,"a cat",null,"knife"]`, `waiting:[]`
`same`: `"answers":["cat","a cat","kitten","knife"], "groups":[[0,1],[2],[3]]` (a blank seat is in no group)
`vote`: `"vote":{"by":3,"a":[0,1],"b":[2],"texts":["cat","kitten"],"voted":[0,3],"votes":null,"result":null}`. The proposer has already voted yes. When it is decided: `waiting:[]`, `"votes":[true,false,true,true],"result":true` (at least 3 of 4 yes; no vote counts as no). If true, `groups` are already joined.
`board`, `score`, `end`: `"outcome":{"pairs":[[0,1]],"crowd":[],"alone":[2,3],"blank":[],"gained":[1,1,0,0]}`. There can be two `pairs`. `crowd` = 3 or 4 seats with the same answer. `blank` = wrote nothing.

## Phone view

Always there: `phase, yourMove, round, rounds, question, score, mine` (own answer; null = not sent, "" = nothing written).

- `write`: `yourMove:true` until sent. Text field with `maxlength=24` and one Send button. An answer cannot be changed once sent. Please send what is typed by itself when `api.timeLeft()` drops under about 1.5 s.
- `reveal`, `board`: look at the table. Nothing is told here.
- `same`: `yourMove:false`, `"groups":[{"seats":[0,1],"text":"cat"},{"seats":[2],"text":"kitten"},{"seats":[3],"text":"knife"}]`, `"pairs":[[0,2],[0,3],[2,3]]` = pairs that may be proposed, each named by the FIRST seat of its group. Doing nothing is fine.
- `vote`: `"vote":{"by":3,"texts":["cat","kitten"],"mine":null,"result":null}`; `mine` true or false once voted. The proposer has `mine:true`.
- `score`, `end`: `"fate":"pair"|"crowd"|"alone"|"blank"`, `"with":[1]` (the others with the same answer).

```json
{"phase":"write","yourMove":true,"round":3,"rounds":12,"question":"Something you should never put in a dishwasher","score":2,"mine":null}
```

## Actions (phones only)

| Action | When |
|---|---|
| `{"type":"answer","text":"a cat"}` | `write`, once |
| `{"type":"same","a":0,"b":2}` | `same`, any phone; `[a,b]` is one of `pairs` (either order) |
| `{"type":"vote","yes":true}` | `vote`, if `yourMove` |

## Events (table)

`question {round}` · `sent {seat}` · `open {seat, blank}` one per suitcase · `propose {by, texts}` · `verdict {same}` · `board {pairs, crowd, alone, blank}` · `score {gained}` · `finish {winners}`
