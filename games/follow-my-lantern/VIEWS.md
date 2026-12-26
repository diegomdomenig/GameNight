# Follow My Lantern: the contract between rules and screens

All parts are built at the same time from this page. It is fixed. Word positions are always 0 to 11.
Teams: 0 = Moths (seats 0, 2), 1 = Hedgehogs (seats 1, 3).

## Phases
`clue` (90 s) -> `guess` (60 s) -> `show` turn 0 (6.5 s) -> `show` turn 1 (6.5 s) -> `score` (7 s) -> next round `clue`, or `over`.
If no team has a clue, `guess` is skipped. A `show` turn of a team without picks is skipped.

## Table view
```js
{ phase: 'show', waiting: [], round: 3, rounds: 8,
  words: ['candle', ... 12 strings, lower case],
  teams: [ { name: 'Moths', seats: [0, 2], giver: 0, guesser: 2, score: 5, clue: 'wax', ready: true }, { name: 'Hedgehogs', ... } ],
  turn: 0,                       // team being lit in `show`, otherwise null
  picks: [[0, 4, 7], null],      // per team, in the order picked; null until that team's `show` turn; stays through `score`
  owners: [0, null, 1, ...],     // `show`: only for words lit so far, others are 'dark'. `score` and `over`: all 12 (0, 1 or null)
  gain: [2, 1],                  // `score` and `over`: points won this round by each team, otherwise null
  winners: null }                // `over`: [0], [1] or [0, 1] (teams)
```
- `clue` stays null in phase `clue` (even when one giver is ready: only `ready` turns true). From `guess` on both clues are public; null if none was given.
- `ready`: in `clue` the giver has sent, in `guess` the guesser has sent, otherwise false.
- In `clue` and `guess`: picks [null, null], owners null, gain null. `score` in teams changes only when `score` begins.

## Phone view
```js
{ phase: 'clue', yourMove: true, round: 3, rounds: 8, team: 0, teamName: 'Moths', partner: 2,
  role: 'giver',                 // or 'guesser'
  words: [12 strings],
  own: [0, 4, 7], rivals: [2, 5, 9],   // giver only, during `clue` and `guess`; otherwise null
  clue: null,                    // own team's clue: giver sees it once sent; guesser from `guess` on
  picks: null,                   // guesser only, once sent; both partners from the team's own `show` turn on
  scores: [5, 4],
  gain: null, winners: null }    // as on the table
```

## Actions
- `{ type: 'clue', word: 'wax' }`: giver in `clue`, once.
- `{ type: 'pick', picks: [0, 4, 7] }`: guesser in `guess`, exactly three different positions, once.

## Events (table only)
`round {round}`, `clues {}` (both clues appear), `show {team}`, `score {gain}`, `over {winners}`.

## words.js
`module.exports = [{ w: 'candle', t: ['wax', 'light', 'birthday'] }, ...]`: `w` the word, `t` 4 to 7 one-word associations, used only by the robot players. `bot(phoneView, seat, rng)` looks words up here.
