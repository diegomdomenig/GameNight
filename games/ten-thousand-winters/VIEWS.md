# Ten Thousand Winters: views, actions, events

Written for the people building `table.js`, `phone.js` and `art.js`. `game.js` is the only place with rules; everything a screen needs is below. Examples come from a real game. `"<Drawing>"` stands for a drawing (next section). Seats are 0 to 3; use `players[seat]` and `token()` for name, colour and shape.

**Null rule.** Every top-level field of a view is always present. A field that does not belong to the current phase is `null` (or an empty list). Examples below list only the fields worth looking at in that phase.

## Drawings

Stone space is 1000 by 1000, y pointing down. A drawing is a list of strokes, drawn in order:

```js
{ kind: 'carved' | 'graffiti' | 'gold', xy: [x0,y0, x1,y1, ...], f: '1111300011' }
```

`xy` holds whole numbers. `f` has one digit per point: `f[i] & 1` means the point still exists, `f[i] & 2` means it is not joined to the point before it. So:

```js
function pathOf(stroke) {           // SVG path or, with the same tests, canvas
  let p = '';
  for (let i = 0; i < stroke.f.length; i++) {
    const on = stroke.f[i] & 1, joined = on && i > 0 && (stroke.f[i - 1] & 1) && !(stroke.f[i] & 2);
    if (on) p += (joined ? 'L' : 'M') + stroke.xy[2 * i] + ' ' + stroke.xy[2 * i + 1] + (joined ? '' : 'l.1 0');
  }
  return p;                         // round caps and joins, width 16
}
```

- Points are about 8 apart, 1200 at most per stone. `carved` strokes come first; `graffiti` (the Descendant's face, the Shepherd's legs) are added at the end and look like any other groove.
- **Rewind.** The drawings in `open.reveal.states` all have the same carved strokes with the same number of points in the same order. To go from `states[k]` back to `states[k-1]`, slide each point's x and y, fade in points whose `f & 1` goes from 0 to 1, and fade out graffiti strokes that `states[k-1]` does not have.
- `gold` is the part a Memory brought back. It overlaps the surviving line by one point at each end. Draw it on top in Memory gold.
- Living points always lie within 80 to 920 (after a disaster) or 94 to 906 (untouched).

**The carving pad** uses a different, simpler form: a list of strokes, each a flat list `[x,y,x,y,...]` of numbers from 0 to 1000. A dot is `[x,y]`. See `saveStrokes`.

## Table view

Fields in every phase:

| Field | Meaning |
|---|---|
| `phase` | see the list below |
| `waiting` | seats that must act now |
| `locked` | seats that have locked in `choose`, `firstGuess` or `compare`; never what they locked |
| `late` | `true` once the guide clock has run out and the game is only being patient (name who is missing) |
| `chapter`, `chapters`, `chapterLine` | 1 or 2; always 2; "Winter 1. Everyone is very optimistic." |
| `flames`, `maxFlames` | fire now (starts at 5), and 8. Changes when phase `fire` begins, and when carving ends with an unfinished stone (see `unfinished`) |
| `unfinished` | in `grid` (and `ending`, if that put the fire out) when somebody never finished their stone, else `null`: `{seats, change, from, to, line, sum}`. Each such stone costs 2 flames, and its disaster still strikes the others (see `strike`) |
| `stakes` | what the stone being opened or read can do to the fire: `{final, changes, ranks, need, line}`. Filled in from `opening` (for a chapter's last stone from its `strike`) until `reveal` ends, else `null`. `changes[n]` is the flame change for n right answers; on the last stone `changes[0]` is minus all the flames there are, because then the fire always goes out. `ranks` is `null`, except on the last stone of the game: then `ranks[n]` is the rank the family would end with, so that everybody sees what playing safe gives up. `need` is how many right answers keep the fire alive (0, 1 or 2); `line` says so in words, or is `null` when the fire cannot go out |
| `keeper` | seat with the torch: begs first and breaks ties |
| `final` | `true` while the last stone of the game is struck and read (counts double) |
| `stonesRead`, `stonesTotal` | for example 3 of 8 (fewer than 8 only if a stone was Lost) |
| `disasters` | the 4 slots of the strip: `{slot, state:'past'\|'now'\|'coming', id, name, kind, text, short}` or, face down, only `{slot, state:'hidden'}` |
| `words` | `null` before the grid, then 12 `{word, crossed, carver}` in fixed order; `carver` is the seat whose stone it was, once crossed |
| `stones` | 4, by seat: `{seat, status, marks, word, correct, picture}`. `status`: `blank`, `covered`, `open`, `read`, `lost`. `marks`: disasters so far, in order. `word`, `correct` (0 to 3) and `picture` (the clean original) only once `read` |
| `cloaksLeft`, `memoriesLeft` | seats that, as far as the table knows, still have theirs. A Cloak leaves this list only when the strike reveals it |
| `history` | every finished reading, oldest first (same shape as `fire`) |

Fields for certain phases: `carve`, `strike`, `next`, `plead`, `choose`, `opening`, `open`, `fire`, `ending`, `gallery`, `awards`.

A **disaster** is `{id, name, kind:'loss'|'move'|'meddler', text, short}`; `text` is the full effect, `short` a few words. Ids: `flood frost rockfall sandstorm earthquake landslide glacier restorer descendant shepherd`. A **mark** is a disaster plus `{blocked, cloakers:[seats]}`; `blocked: true` means a Cloak saved the stone.

## Phone view

| Field | Meaning |
|---|---|
| `phase`, `chapter`, `flames`, `keeper`, `late`, `waiting`, `locked`, `final` | as on the table (`final` only while a stone is open) |
| `stakes` | as on the table |
| `yourMove` | this seat must act |
| `cloak` | `{state:'ready'\|'placed'\|'spent', on: seat or null, returned}`. `returned: true` after your Cloak came back because its stone was opened, until you vote again. Private: nobody else may see it |
| `memory` | `true` while you still have your Memory |
| `secret` | `{word, lookalikes:[3]}` from `carve` until your stone has been read, else `null`. Show only while a button is held |
| `stone` | your own stone: `{status, marks}`. `lost` means it was never finished |
| `preview` | while your stone is covered: `{now, after, next}` = drawing now, drawing after the next disaster, that disaster. `after` and `next` are `null` in `grid` and `strike`. `after` ignores Cloaks. Show only while held |
| `disasters` | the announced disasters of this chapter, in order |
| `carve`, `plead`, `choose`, `reading`, `carver`, `gallery`, `end` | see the phases |

If nothing below applies to a phone: "Look at the table.", with `cloak` and `memory` as small icons.

## Phases in order

`chapterOpen` > `carve` > `grid` > then for each stone: `strike` > `warn` > `plead` (one per speaker) > `choose` > `opening` > `uncover` > `firstGuess` > `compare` > `reveal` (several steps) > `fire`. The last stone of a chapter goes `strike` > `uncover` directly. After chapter 2, or when the fire dies: `ending` > `gallery` (one page per chapter) > `awards`.

### `chapterOpen`
10 s. The first two disasters are face up, two are face down.
```json table
{
  "phase": "chapterOpen",
  "waiting": [],
  "locked": [],
  "late": false,
  "chapter": 1,
  "chapters": 2,
  "chapterLine": "Winter 1. Everyone is very optimistic.",
  "flames": 5,
  "maxFlames": 8,
  "unfinished": null,
  "stakes": null,
  "keeper": 2,
  "final": false,
  "stonesRead": 0,
  "stonesTotal": 8,
  "disasters": [
    {
      "slot": 1,
      "state": "coming",
      "id": "rockfall",
      "name": "Rockfall",
      "kind": "loss",
      "text": "Punches a hole in the middle.",
      "short": "Hole in the middle"
    },
    {
      "slot": 2,
      "state": "coming",
      "id": "frost",
      "name": "Bitter Frost",
      "kind": "loss",
      "text": "Flakes off the top quarter.",
      "short": "Top quarter gone"
    },
    {"slot": 3, "state": "hidden"},
    {"slot": 4, "state": "hidden"}
  ],
  "words": null,
  "stones": [
    {"seat": 0, "status": "blank", "marks": [], "word": null, "correct": null, "picture": null},
    {"seat": 1, "status": "blank", "marks": [], "word": null, "correct": null, "picture": null},
    {"seat": 2, "status": "blank", "marks": [], "word": null, "correct": null, "picture": null},
    {"seat": 3, "status": "blank", "marks": [], "word": null, "correct": null, "picture": null}
  ],
  "cloaksLeft": [0, 1, 2, 3],
  "memoriesLeft": [0, 1, 2, 3],
  "carve": null,
  "strike": null,
  "next": null,
  "plead": null,
  "choose": null,
  "opening": null,
  "open": null,
  "fire": null,
  "history": [],
  "ending": null,
  "gallery": null,
  "awards": null
}
```
```json phone
{
  "phase": "chapterOpen",
  "yourMove": false,
  "waiting": [],
  "locked": [],
  "late": false,
  "chapter": 1,
  "flames": 5,
  "stakes": null,
  "final": false,
  "keeper": 2,
  "cloak": {"state": "ready", "on": null, "returned": false},
  "memory": true,
  "secret": null,
  "stone": {"status": "blank", "marks": []},
  "preview": null,
  "carve": null,
  "disasters": [
    {"id": "rockfall", "name": "Rockfall", "kind": "loss", "text": "Punches a hole in the middle.", "short": "Hole in the middle"},
    {"id": "frost", "name": "Bitter Frost", "kind": "loss", "text": "Flakes off the top quarter.", "short": "Top quarter gone"}
  ],
  "plead": null,
  "choose": null,
  "reading": null,
  "carver": null,
  "gallery": null,
  "end": null
}
```

### `carve`
75 s guide clock (`stage:'clock'`), then 30 s of "Last touches, please" (`'grace'`), then unfinished but good enough carvings are handed in, and anyone with too little on the stone gets 60 s more (`'waiting'`). After that the stone is Lost and costs 2 flames, and its disaster strikes the others all the same; if the fire goes out, `ending` follows at once. `cost` and `warning` say so on the table and the phones. `done` lists who has handed in. The table never learns anything about strokes.
```json table
{"phase": "carve", "waiting": [0, 1], "late": false, "carve": {"stage": "clock", "done": [2, 3], "cost": 2, "warning": "An unfinished stone costs 2 flames and spares the others nothing."}}
```
Phone. `strokes` and `revision` are what the Mac has saved; on a fresh page load use whichever of this and the phone's own copy has the higher revision. Keep the phone's own copy under `copyKey`, which is different for every game, chapter and seat; without it a drawing left over from an earlier game could come back. After handing in, `carve.done` is `true` and `strokes` is empty.
```json phone
{
  "phase": "carve",
  "yourMove": true,
  "carve": {
    "stage": "clock",
    "done": false,
    "strokes": [[500.2, 219.4, 547.4, 234, 593.8, 252.3], [407.4, 331.6, 421.7, 335, 440.8, 344.9]],
    "revision": 1,
    "copyKey": "481516234-1-0",
    "maxStrokes": 7,
    "maxStrokeLength": 2400,
    "cost": 2,
    "warning": "An unfinished stone costs 2 flames and spares the others nothing."
  },
  "secret": {"word": "Owl", "lookalikes": ["Cat", "Rabbit", "Fox"]},
  "disasters": [
    {"id": "rockfall", "name": "Rockfall", "kind": "loss", "text": "Punches a hole in the middle.", "short": "Hole in the middle"},
    {"id": "frost", "name": "Bitter Frost", "kind": "loss", "text": "Flakes off the top quarter.", "short": "Top quarter gone"}
  ]
}
```

### `grid`
7 s. The 12 words appear for the first time and `stones` turn `covered`.
```json table
{
  "phase": "grid",
  "words": [
    {"word": "Owl", "crossed": false, "carver": null},
    {"word": "Rabbit", "crossed": false, "carver": null},
    {"word": "Car", "crossed": false, "carver": null},
    {"word": "House", "crossed": false, "carver": null},
    {"word": "Present", "crossed": false, "carver": null},
    {"word": "Cat", "crossed": false, "carver": null},
    {"word": "Fox", "crossed": false, "carver": null},
    {"word": "Skateboard", "crossed": false, "carver": null},
    {"word": "Pram", "crossed": false, "carver": null},
    {"word": "Birdcage", "crossed": false, "carver": null},
    {"word": "Envelope", "crossed": false, "carver": null},
    {"word": "Tractor", "crossed": false, "carver": null}
  ],
  "stones": [
    {"seat": 0, "status": "covered", "marks": [], "word": null, "correct": null, "picture": null},
    {"seat": 1, "status": "covered", "marks": [], "word": null, "correct": null, "picture": null},
    {"seat": 2, "status": "covered", "marks": [], "word": null, "correct": null, "picture": null},
    {"seat": 3, "status": "covered", "marks": [], "word": null, "correct": null, "picture": null}
  ]
}
```
If a stone was never finished, its `status` is `lost`, `flames` has already dropped, and `unfinished` explains it (otherwise it is `null`):
```json table
{
  "phase": "grid",
  "flames": 3,
  "unfinished": {"seats": [1], "change": -2, "from": 5, "to": 3, "line": "An empty stone feeds no fire.", "sum": "1 unfinished stone: 5 - 2 = 3 flames"}
}
```
Phone: `preview.now` is the enlarged, centred stone.

### `strike`
6 s. `hits` lists every covered stone. `lastStone: true` means there is no vote and it will be opened next; then `line` is "One stone left. No vote. No mercy." `again: true` means the next phase is another `strike`, without a warning or a vote, because a stone was never finished: a chapter always has four disasters, one for each empty stone first, so the last stone always takes all four. Then `line` is "An empty stone cannot be read: the next disaster strikes at once." and a disaster that was still face down may strike unannounced. Otherwise `line` is null. If `cloakers` has more than one seat, the table itself writes "Two Cloaks, one stone. Very cosy." (or three).
```json table
{
  "phase": "strike",
  "strike": {
    "id": "earthquake",
    "name": "Earthquake",
    "kind": "move",
    "text": "Splits it down the middle and drops one half.",
    "short": "One half dropped",
    "number": 3,
    "hits": [{"seat": 1, "blocked": true, "cloakers": [2]}, {"seat": 3, "blocked": false, "cloakers": []}],
    "lastStone": false,
    "again": false,
    "line": null
  },
  "disasters": [
    {
      "slot": 1,
      "state": "past",
      "id": "rockfall",
      "name": "Rockfall",
      "kind": "loss",
      "text": "Punches a hole in the middle.",
      "short": "Hole in the middle"
    },
    {
      "slot": 2,
      "state": "past",
      "id": "frost",
      "name": "Bitter Frost",
      "kind": "loss",
      "text": "Flakes off the top quarter.",
      "short": "Top quarter gone"
    },
    {
      "slot": 3,
      "state": "now",
      "id": "earthquake",
      "name": "Earthquake",
      "kind": "move",
      "text": "Splits it down the middle and drops one half.",
      "short": "One half dropped"
    },
    {"slot": 4, "state": "hidden"}
  ],
  "cloaksLeft": [0, 1, 3]
}
```
Phone: `preview.now` already shows the damage; `cloak.state` is `spent` if it was used.

### `warn`
6 s. `next` is the disaster that hits everything not opened now. It stays in the view through `plead`, `choose` and `opening`.
```json table
{
  "phase": "warn",
  "next": {"id": "frost", "name": "Bitter Frost", "kind": "loss", "text": "Flakes off the top quarter.", "short": "Top quarter gone"}
}
```
```json phone
{
  "phase": "warn",
  "yourMove": false,
  "stone": {
    "status": "covered",
    "marks": [
      {
        "id": "rockfall",
        "name": "Rockfall",
        "kind": "loss",
        "text": "Punches a hole in the middle.",
        "short": "Hole in the middle",
        "blocked": false,
        "cloakers": []
      }
    ]
  },
  "preview": {
    "now": "<Drawing>",
    "after": "<Drawing>",
    "next": {"id": "frost", "name": "Bitter Frost", "kind": "loss", "text": "Flakes off the top quarter.", "short": "Top quarter gone"}
  }
}
```

### `plead`
12 s for each speaker, who can end it early. `waiting` is `[speaker]`.
```json table
{
  "phase": "plead",
  "waiting": [3],
  "next": {"id": "frost", "name": "Bitter Frost", "kind": "loss", "text": "Flakes off the top quarter.", "short": "Top quarter gone"},
  "plead": {"order": [2, 3, 0, 1], "index": 1, "speaker": 3}
}
```
```json phone
{"phase": "plead", "yourMove": true, "plead": {"speaker": 3, "order": [2, 3, 0, 1], "yours": true}}
```

### `choose`
20 s guide clock, then 40 s more with `late: true`. After that the missing people simply have no vote.
```json table
{
  "phase": "choose",
  "waiting": [0, 1],
  "locked": [2, 3],
  "late": false,
  "keeper": 2,
  "next": {"id": "frost", "name": "Bitter Frost", "kind": "loss", "text": "Flakes off the top quarter.", "short": "Top quarter gone"},
  "choose": {"stones": [0, 1, 2, 3]}
}
```
Phone. `stones` can be voted for; `cloakStones` are allowed for the Cloak (empty when it is gone). `mine` is your locked choice or `null`.
```json phone
{
  "phase": "choose",
  "yourMove": true,
  "locked": [2, 3],
  "cloak": {"state": "ready", "on": null, "returned": false},
  "choose": {"stones": [0, 1, 2, 3], "cloakStones": [1, 2, 3], "mine": null},
  "preview": {
    "now": "<Drawing>",
    "after": "<Drawing>",
    "next": {"id": "frost", "name": "Bitter Frost", "kind": "loss", "text": "Flakes off the top quarter.", "short": "Top quarter gone"}
  }
}
```

### `opening`
5 s. `votes[seat]` is the stone each seat voted for, or `null`. If `tied` is not empty the Keeper decided: `decider` is the seat whose vote counted, and `keeper` inside `opening` is who held the torch for this vote. The top-level `keeper` has already moved on. No Cloak is mentioned here, ever. The phone whose Cloak came back sees `cloak.returned: true`.
```json table
{
  "phase": "opening",
  "opening": {"votes": [2, 3, 3, 2], "stone": 2, "tied": [2, 3], "decider": 3, "keeper": 3},
  "keeper": 0,
  "flames": 3,
  "stakes": {"final": false, "changes": [-3, -1, 0, 1], "ranks": null, "need": 1, "line": "If nobody reads this one, the fire goes out."}
}
```

### `uncover`
5 s. The stone in `open.seat` is bare: "[Name] must now say nothing." How much of the drawing is left is not told here: it comes with the result (`fire.survived`). Until `reveal`, `drawing` (and `reading.picture` on the phones) holds only what can still be seen: every unbroken piece is a `carved` stroke of its own with `f` all 1. Lost parts, the number of lines and the difference between carving and graffiti are not sent. From `reveal` on, `drawing` is the full drawing with its lost points. From here until `fire`, `open` is filled in. `number` counts stones over the whole game (1 to 8).
```json table
{
  "phase": "uncover",
  "final": false,
  "open": {
    "seat": 2,
    "readers": [3, 0, 1],
    "number": 2,
    "final": false,
    "marks": [
      {
        "id": "rockfall",
        "name": "Rockfall",
        "kind": "loss",
        "text": "Punches a hole in the middle.",
        "short": "Hole in the middle",
        "blocked": false,
        "cloakers": []
      },
      {
        "id": "frost",
        "name": "Bitter Frost",
        "kind": "loss",
        "text": "Flakes off the top quarter.",
        "short": "Top quarter gone",
        "blocked": false,
        "cloakers": []
      }
    ],
    "drawing": "<Drawing>",
    "gold": null,
    "memory": null,
    "first": null,
    "reveal": null
  }
}
```

### `firstGuess`
20 s guide clock, then 40 s more. The three readers lock in silence. `open` is as in `uncover`; use `locked` for lock marks.
```json table
{"phase": "firstGuess", "waiting": [2, 3], "locked": [1]}
```
Reader's phone. Words are in table order. `own: true` is your own word: tapping it selects nothing ("Not that one. You know why."). `picture` and `marks` are the public stone, for robots; please do not show them, eyes belong on the table.
```json phone
{
  "phase": "firstGuess",
  "yourMove": false,
  "reading": {
    "role": "reader",
    "carver": 0,
    "words": [
      {"word": "Owl", "crossed": false, "own": false},
      {"word": "Rabbit", "crossed": false, "own": false},
      {"word": "Car", "crossed": false, "own": false},
      {"word": "House", "crossed": false, "own": false},
      {"word": "Present", "crossed": false, "own": false},
      {"word": "Cat", "crossed": false, "own": false},
      {"word": "Fox", "crossed": false, "own": false},
      {"word": "Skateboard", "crossed": false, "own": false},
      {"word": "Pram", "crossed": false, "own": false},
      {"word": "Birdcage", "crossed": false, "own": false},
      {"word": "Envelope", "crossed": false, "own": false},
      {"word": "Tractor", "crossed": false, "own": true}
    ],
    "firstGuess": "Owl",
    "firstGuesses": null,
    "vote": null,
    "canVote": false,
    "carverThinking": false,
    "picture": "<Drawing>",
    "marks": [{"id": "rockfall", "blocked": false}]
  }
}
```
Carver's phone: `reading.role` is `'carver'` and `carver` holds both pictures.
```json phone
{"phase": "firstGuess", "yourMove": false, "carver": {"original": "<Drawing>", "ruin": "<Drawing>", "memory": null, "options": null}}
```

### `compare`
45 s guide clock, then 60 s more. `open.first` shows the first guesses (`word: null` if somebody never answered). `open.memory`: `'thinking'` (only the carver is in `waiting` and nobody can vote yet), `'used'` (`open.drawing` has the stroke back and `open.gold` is the restored part), `'kept'`, or `'none'` (spent earlier). If the carver has not answered when the guide clock ends, the Memory is kept. After an answer, the readers always have at least 20 s.
```json table
{
  "phase": "compare",
  "waiting": [0, 3],
  "locked": [2],
  "open": {
    "seat": 1,
    "readers": [2, 3, 0],
    "number": 5,
    "final": false,
    "marks": [
      {
        "id": "flood",
        "name": "Flood",
        "kind": "loss",
        "text": "Washes away the bottom third.",
        "short": "Bottom third gone",
        "blocked": false,
        "cloakers": []
      }
    ],
    "drawing": "<Drawing>",
    "gold": "<gold stroke>",
    "memory": "used",
    "first": [{"seat": 2, "word": "Umbrella"}, {"seat": 3, "word": "Umbrella"}, {"seat": 0, "word": "Doughnut"}],
    "reveal": null
  }
}
```
Reader's phone. `canVote` is `false` while `carverThinking`. `vote` is your locked vote; it can be changed by voting again until the third vote is in.
```json phone
{
  "phase": "compare",
  "yourMove": false,
  "reading": {
    "role": "reader",
    "carver": 1,
    "words": [
      {"word": "Fish", "crossed": false, "own": false},
      {"word": "Eye", "crossed": false, "own": false},
      {"word": "Wheel", "crossed": false, "own": false},
      {"word": "Fried egg", "crossed": false, "own": false},
      {"word": "Submarine", "crossed": false, "own": false},
      {"word": "Whale", "crossed": false, "own": false},
      {"word": "Lamp", "crossed": false, "own": false},
      {"word": "Leaf", "crossed": false, "own": true},
      {"word": "Tree", "crossed": false, "own": false},
      {"word": "Doughnut", "crossed": false, "own": false},
      {"word": "Mushroom", "crossed": false, "own": false},
      {"word": "Umbrella", "crossed": false, "own": false}
    ],
    "firstGuess": "Umbrella",
    "firstGuesses": [{"seat": 2, "word": "Umbrella"}, {"seat": 3, "word": "Umbrella"}, {"seat": 0, "word": "Doughnut"}],
    "vote": "Doughnut",
    "canVote": true,
    "carverThinking": false,
    "picture": "<Drawing>",
    "marks": [{"id": "flood", "blocked": false}]
  }
}
```
Carver's phone while thinking. `options` has one entry per stroke carved: `missing` is the percentage gone; `0` means "still there" and cannot be chosen. Draw `gold` over `ruin`, only while held.
```json phone
{
  "phase": "compare",
  "yourMove": true,
  "carver": {
    "original": "<Drawing>",
    "ruin": "<Drawing>",
    "memory": "thinking",
    "options": [
      {"stroke": 0, "missing": 41, "gold": "<gold stroke>"},
      {"stroke": 1, "missing": 31, "gold": "<gold stroke>"},
      {"stroke": 2, "missing": 73, "gold": "<gold stroke>"},
      {"stroke": 3, "missing": 72, "gold": "<gold stroke>"},
      {"stroke": 4, "missing": 51, "gold": "<gold stroke>"},
      {"stroke": 5, "missing": 29, "gold": "<gold stroke>"},
      {"stroke": 6, "missing": 51, "gold": "<gold stroke>"}
    ]
  }
}
```

### `reveal`
Moves by itself, one timer per step. `open.reveal.step`, in order:
1. `hush` (1.5 s): silence, the ruin on show.
2. `rewind`, once per mark, newest first (1.6 s, final stone 2.2 s, 0.9 s if blocked): `undoing` is the mark being undone. Animate from `states[at + 1]` to `states[at]`. A blocked mark changes nothing: flash a Cloak.
3. `word` (2.6 s): `word` is filled in.
4. `vote`, once per reader (1.5 s, final stone 2.2 s): the entries in `votes` turn `shown: true` one at a time, clockwise from the carver.

`index` and `count` give the step number and how many there are. `states[0]` is the clean original and the last state is the ruin as uncovered (before any Memory).
```json table
{
  "phase": "reveal",
  "open": {
    "seat": 2,
    "readers": [3, 0, 1],
    "number": 2,
    "final": false,
    "marks": [
      {
        "id": "rockfall",
        "name": "Rockfall",
        "kind": "loss",
        "text": "Punches a hole in the middle.",
        "short": "Hole in the middle",
        "blocked": false,
        "cloakers": []
      },
      {
        "id": "frost",
        "name": "Bitter Frost",
        "kind": "loss",
        "text": "Flakes off the top quarter.",
        "short": "Top quarter gone",
        "blocked": false,
        "cloakers": []
      }
    ],
    "drawing": "<Drawing>",
    "gold": null,
    "memory": "kept",
    "first": [{"seat": 3, "word": "Fox"}, {"seat": 0, "word": "Fox"}, {"seat": 1, "word": "Fox"}],
    "reveal": {
      "step": "vote",
      "index": 5,
      "count": 7,
      "states": ["<Drawing>", "<Drawing>", "<Drawing>"],
      "at": 0,
      "undoing": null,
      "word": "Fox",
      "votes": [
        {"seat": 3, "shown": true, "word": "Fox", "right": true},
        {"seat": 0, "shown": true, "word": "Fox", "right": true},
        {"seat": 1, "shown": false, "word": null, "right": null}
      ]
    }
  }
}
```
Phones show only "Look at the table.": they are told nothing about the word or the votes.

### `fire`
5 s, final stone 6.5 s. `flames` has changed and the word is crossed off. `open` is still there with everything shown (`reveal.step` is `'done'`). `line` is the comment, `sum` the arithmetic, `extra` is "The fire can hold no more." or `null`. `first` and `votes` are indexed by seat; the carver's entry is `null`. On phones, `reading.words` still shows the word just read as not crossed off; the table shows it.
```json table
{
  "phase": "fire",
  "flames": 0,
  "fire": {
    "number": 2,
    "chapter": 1,
    "seat": 2,
    "word": "Scarf",
    "final": false,
    "first": ["Tortoise", "Scarf",null, "Tortoise"],
    "votes": ["Tortoise", "Scarf",null, "Tortoise"],
    "correct": 1,
    "change": -1,
    "from": 1,
    "to": 0,
    "disasters": [{"id": "frost", "blocked": false}, {"id": "sandstorm", "blocked": false}],
    "survived": 65,
    "memory": false,
    "line": "Only one. The fire shrinks.",
    "sum": "1 right: 1 - 1 = 0 flames",
    "extra": null
  }
}
```

### `ending`
8 s. The Mac may send `next`.
```json table
{"phase": "ending", "ending": {"win": true, "rank": "Bonfire", "flames": 5, "stonesRead": 8, "line": "Ten thousand winters, and still warm."}}
```
```json phone
{"phase": "ending", "end": {"win": true, "rank": "Bonfire", "flames": 5, "awards": null, "stones": null}}
```

### `gallery`
25 s per page, sooner when all four phones have tapped `ready` or the Mac sends `next`. `page` starts at 1. `pages[page - 1]` is a chapter with 4 stones in the order they were read. `status`: `read`, `unread` (show the current ruin, "Never read") or `lost` (both pictures `null`).
```json table
{
  "phase": "gallery",
  "gallery": {
    "page": 1,
    "ready": [0, 2],
    "pages": [
      {
        "chapter": 1,
        "line": "Winter 1. Everyone is very optimistic.",
        "stones": [
          {
            "seat": 2,
            "word": "Jellyfish",
            "status": "read",
            "number": 1,
            "correct": 3,
            "survived": 74,
            "marks": [
              {
                "id": "sandstorm",
                "name": "Sandstorm",
                "kind": "loss",
                "text": "Buries every dot and the shortest line or two.",
                "short": "Dots and short lines gone",
                "blocked": false,
                "cloakers": []
              }
            ],
            "original": "<Drawing>",
            "ruin": "<Drawing>",
            "label": "3 of 3 read it"
          },
          {
            "seat": 0,
            "word": "Pencil",
            "status": "read",
            "number": 2,
            "correct": 3,
            "survived": 72,
            "marks": [
              {
                "id": "sandstorm",
                "name": "Sandstorm",
                "kind": "loss",
                "text": "Buries every dot and the shortest line or two.",
                "short": "Dots and short lines gone",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "rockfall",
                "name": "Rockfall",
                "kind": "loss",
                "text": "Punches a hole in the middle.",
                "short": "Hole in the middle",
                "blocked": true,
                "cloakers": [2]
              }
            ],
            "original": "<Drawing>",
            "ruin": "<Drawing>",
            "label": "3 of 3 read it"
          },
          {
            "seat": 1,
            "word": "Ice cream",
            "status": "read",
            "number": 3,
            "correct": 3,
            "survived": 58,
            "marks": [
              {
                "id": "sandstorm",
                "name": "Sandstorm",
                "kind": "loss",
                "text": "Buries every dot and the shortest line or two.",
                "short": "Dots and short lines gone",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "rockfall",
                "name": "Rockfall",
                "kind": "loss",
                "text": "Punches a hole in the middle.",
                "short": "Hole in the middle",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "landslide",
                "name": "Landslide",
                "kind": "move",
                "text": "Tips it on its side.",
                "short": "Tipped on its side",
                "blocked": false,
                "cloakers": []
              }
            ],
            "original": "<Drawing>",
            "ruin": "<Drawing>",
            "label": "3 of 3 read it"
          },
          {
            "seat": 3,
            "word": "Octopus",
            "status": "read",
            "number": 4,
            "correct": 2,
            "survived": 56,
            "marks": [
              {
                "id": "sandstorm",
                "name": "Sandstorm",
                "kind": "loss",
                "text": "Buries every dot and the shortest line or two.",
                "short": "Dots and short lines gone",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "rockfall",
                "name": "Rockfall",
                "kind": "loss",
                "text": "Punches a hole in the middle.",
                "short": "Hole in the middle",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "landslide",
                "name": "Landslide",
                "kind": "move",
                "text": "Tips it on its side.",
                "short": "Tipped on its side",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "shepherd",
                "name": "Bored Shepherd",
                "kind": "meddler",
                "text": "Adds four little legs.",
                "short": "Four legs added",
                "blocked": false,
                "cloakers": []
              }
            ],
            "original": "<Drawing>",
            "ruin": "<Drawing>",
            "label": "2 of 3 read it"
          }
        ]
      },
      {
        "chapter": 2,
        "line": "Winter 5,000. Mistakes have been made.",
        "stones": [
          {
            "seat": 3,
            "word": "Dog",
            "status": "read",
            "number": 5,
            "correct": 3,
            "survived": 70,
            "marks": [
              {
                "id": "flood",
                "name": "Flood",
                "kind": "loss",
                "text": "Washes away the bottom third.",
                "short": "Bottom third gone",
                "blocked": false,
                "cloakers": []
              }
            ],
            "original": "<Drawing>",
            "ruin": "<Drawing>",
            "label": "3 of 3 read it"
          },
          {
            "seat": 0,
            "word": "Snail",
            "status": "read",
            "number": 6,
            "correct": 0,
            "survived": 53,
            "marks": [
              {
                "id": "flood",
                "name": "Flood",
                "kind": "loss",
                "text": "Washes away the bottom third.",
                "short": "Bottom third gone",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "frost",
                "name": "Bitter Frost",
                "kind": "loss",
                "text": "Flakes off the top quarter.",
                "short": "Top quarter gone",
                "blocked": false,
                "cloakers": []
              }
            ],
            "original": "<Drawing>",
            "ruin": "<Drawing>",
            "label": "0 of 3 read it"
          },
          {
            "seat": 1,
            "word": "Igloo",
            "status": "read",
            "number": 7,
            "correct": 2,
            "survived": 53,
            "marks": [
              {
                "id": "flood",
                "name": "Flood",
                "kind": "loss",
                "text": "Washes away the bottom third.",
                "short": "Bottom third gone",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "frost",
                "name": "Bitter Frost",
                "kind": "loss",
                "text": "Flakes off the top quarter.",
                "short": "Top quarter gone",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "descendant",
                "name": "Proud Descendant",
                "kind": "meddler",
                "text": "Adds a smiling face, to help.",
                "short": "Smiling face added",
                "blocked": false,
                "cloakers": []
              }
            ],
            "original": "<Drawing>",
            "ruin": "<Drawing>",
            "label": "2 of 3 read it"
          },
          {
            "seat": 2,
            "word": "Bridge",
            "status": "read",
            "number": 8,
            "correct": 3,
            "survived": 53,
            "marks": [
              {
                "id": "flood",
                "name": "Flood",
                "kind": "loss",
                "text": "Washes away the bottom third.",
                "short": "Bottom third gone",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "frost",
                "name": "Bitter Frost",
                "kind": "loss",
                "text": "Flakes off the top quarter.",
                "short": "Top quarter gone",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "descendant",
                "name": "Proud Descendant",
                "kind": "meddler",
                "text": "Adds a smiling face, to help.",
                "short": "Smiling face added",
                "blocked": false,
                "cloakers": []
              },
              {
                "id": "earthquake",
                "name": "Earthquake",
                "kind": "move",
                "text": "Splits it down the middle and drops one half.",
                "short": "One half dropped",
                "blocked": true,
                "cloakers": [3]
              }
            ],
            "original": "<Drawing>",
            "ruin": "<Drawing>",
            "label": "3 of 3 read it"
          }
        ]
      }
    ]
  }
}
```
```json phone
{"phase": "gallery", "gallery": {"page": 1, "ready": true, "readyCount": 2}}
```

### `awards`
The game is over here (the shell shows the result bar over the bottom 84px). `awards` lists prizes with shared winners; `value` may be `null`. `gallery.pages` stays available, so the table may keep showing stones. The phone's `end` now has its own prizes and its own pictures.
```json table
{
  "phase": "awards",
  "ending": {"win": true, "rank": "Ember", "flames": 1, "stonesRead": 8, "line": "Ten thousand winters, and still warm."},
  "awards": [
    {"key": "sturdiest", "title": "Sturdiest Carver", "seats": [2], "value": 88, "detail": "88 percent of the drawing survived"},
    {"key": "clearest", "title": "Clearest Carver", "seats": [2], "value": 6, "detail": "6 right answers received"},
    {"key": "reader", "title": "Best Reader", "seats": [1], "value": 5, "detail": "5 right answers given"},
    {"key": "cloaked", "title": "Most Cloak-Worthy", "seats": [1], "value": 2, "detail": "sheltered by 2 Cloaks"},
    {"key": "trusted", "title": "Should Have Trusted Yourself", "seats": [2], "value": 1, "detail": "right first, then wrong, once"},
    {"key": "excuse", "title": "Keeper of the Good Excuse", "seats": [0, 3], "value": null, "detail": "it was the weather"}
  ]
}
```
```json phone
{
  "phase": "awards",
  "end": {
    "win": true,
    "rank": "Ember",
    "flames": 1,
    "awards": [{"key": "excuse", "title": "Keeper of the Good Excuse", "seats": [0, 3], "value": null, "detail": "it was the weather"}],
    "stones": [
      {"chapter": 1, "word": "Bicycle", "label": "1 of 3 read it", "original": "<Drawing>"},
      {"chapter": 2, "word": "Lighthouse", "label": "1 of 3 read it", "original": "<Drawing>"}
    ]
  }
}
```

## Actions

Send with `api.act({type, ...})`. Refusals come back as a friendly sentence.

| Action | When | Fields |
|---|---|---|
| `saveStrokes` | `carve`, not handed in | `chapter` (1 or 2), `revision` (whole number, higher than the last one saved; the very same carving with the same number again is accepted and changes nothing), `strokes`: the whole carving, 0 to 7 strokes, each `[x,y,x,y,...]` with 1 to 3000 points, numbers 0 to 1000. Send when the finger lifts, after Undo and after Start again |
| `finishCarving` | `carve`, not handed in | none, or `chapter`, `revision`, `strokes` as above to save and finish in one go (safest: use this). Refused below 250 units of line in total or if the larger side is under 120. Cannot be taken back |
| `begged` | `plead`, the speaker | none |
| `choose` | `choose`, all four | `stone`: a seat from `choose.stones`; `cloak`: a seat from `choose.cloakStones`, or `null`. Send again to change it until the fourth person locks |
| `firstGuess` | `firstGuess`, readers | `word`. Once only |
| `memory` | `compare`, the carver while `thinking` | `stroke`: a number from `carver.options` with `missing` above 0, or `null` to keep the Memory |
| `finalVote` | `compare`, readers when `canVote` | `word`. Send again to change it until the third vote |
| `ready` | `gallery`, any phone (never in `waiting`) | none |
| `next` | `ending`, `gallery`, only from the Mac | none |

A stroke longer than 2400 units is cut at 2400, so the pad should end the stroke there itself ("The chisel needs a rest."). Skip points closer than about 3 units to keep messages small.

## Events (public, for sound and movement on the table)

| Event | Data | When |
|---|---|---|
| `chapter` | `{chapter}` | a chapter opens |
| `carving` | none | carving starts |
| `lastTouches` | none | the carving clock reached 0 |
| `carved` | `{seat}` | somebody handed in |
| `lost` | `{seat}` | a stone was never finished |
| `unfinished` | `{seats, from, to}` | those stones cost flames, right after the `lost` events |
| `grid` | none | the words appear |
| `strike` | `{id, hits:[{seat, blocked, cloakers}]}` | a disaster hits |
| `warn` | `{id}` | the next disaster is announced |
| `speaker` | `{seat}` | somebody starts to beg |
| `choose` | none | voting starts |
| `locked` | `{seat}` | a first lock of a stone vote, first guess or final vote. Never says what; changes are silent |
| `late` | `{waiting}` | a guide clock ran out |
| `opening` | `{stone, votes, tied}` | the stone vote is shown |
| `uncover` | `{seat, final}` | the cloth comes off |
| `guesses` | none | the first guesses appear |
| `memory` | `{seat, used}` | the carver answered |
| `hush` | `{final}` | the reveal begins |
| `rewind` | `{id, blocked}` | one disaster is undone |
| `word` | `{word}` | the true word appears |
| `vote` | `{seat, word, right}` | one final vote flips |
| `fire` | `{from, to, correct, final}` | the flames change |
| `ending` | `{win, flames}` | the game is decided |
| `gallery` | `{page}` | a gallery page opens |
| `awards` | none | the prizes |

Draw every state from the view alone; events are extras and are not repeated after a reload.

## Decisions

- **Left to the shell, as the kit says:** lobby, how-to-play, reconnecting, pausing, keyboard control, and the optional switches (fire strength, relaxed clock, Proud Ancestors). The game uses the 75 s clock.
- **The fire differs from the SPEC** after balance tests (`audit/balance.md`): it starts with 5 flames instead of 4 and holds 8 as in the SPEC, and "nobody right" on the last stone always puts it out, however high it burns (SPEC: minus 6). For a while it held only 6. Then one good stone filled it, and in a middling family more than half of all "3 right" results earned nothing (54 to 60 percent). Now it is 26 to 33 percent, and wins stay the same within chance: strong 81 to 86, now 82 to 87 percent; middling 55 to 56, now 57 to 60; weak 33 to 39, now 33 to 41 (213 simulated games per family and rule, in two runs). Confirmed with 364 fresh games per family: 91, 65 and 37 percent wins against 90, 62 and 35 with a limit of 6 (on the same readings), and "3 right" earns nothing in 44, 29 and 6 percent of cases instead of 71, 56 and 25. So a strong family still meets a full fire often. A start of 4 lost chapter 1 too often for weak families (26 to 27 percent). An unfinished stone costs 2 flames (SPEC: nothing) and spares the others nothing; see Lost stones. Ranks: 1 Ember, 2 or 3 Kindling, 4 or 5 Hearth, 6 or 7 Bonfire, 8 Eternal Fire, as in the SPEC.
- **Clocks.** The SPEC lets the game wait for ever; the kit asks that nobody can freeze it. So each guide clock is followed by 40 to 60 s of patience, then the SPEC's own "carry on" rules apply: no stone vote, a blank first guess, the Memory kept, the first guess used as final vote (a blank is wrong), an unfinished stone Lost. Somebody who let one of these long waits run out gets only the guide clock from then on, as long as others are ready, so that an abandoned phone does not cost the family a minute at every step. Any move from that phone gives the patience back; a carver's Memory question and an unfinished stone keep it always. If nobody at all votes for a stone, the next covered stone clockwise from the Keeper is opened.
- **Changing your mind** needs no unlock message: `choose` and `finalVote` can simply be sent again. If everyone else locks while you hesitate, your earlier choice stands. A first guess cannot be changed.
- **A Memory with nothing to restore** is kept automatically and the readers can vote at once. A crack from the Earthquake does not count as missing line; a restored stroke does have its cracks closed.
- **Lost stones.** Their words stay in the grid, and the carver still may not vote for that word. The last stone really read in chapter 2 counts double. If no stone was read in the whole game, the family loses. Three empty stones put the fire out unless 7 or 8 flames burn; four always do.
- **An empty stone spares the others nothing: its disaster strikes all the same, without a vote** (new; SPEC: fewer stones, fewer disasters). So every chapter has four disasters and its last stone always takes all four, exactly as if the empty stones had been read first. Before, leaving stones empty on purpose helped, because the last stone, which must not fail, was hit less often: in chapter 2 with 8 flames one empty stone changed the wins of a strong, middling and weak family by +7, +9 and +16 points, two by +1, +9 and +19 (74 pairs of games, give or take 3 to 7), and even a cost of 3 left +7, +9 and +16. Now one empty stone changes them by -7, -8 and -1 points and two by -11, -13 and -10 (364 pairs, give or take 2 to 4); with fewer flames it is worse, or for one empty stone in a weak family with 7 flames makes no difference. Why it still costs 2 and not 1: at 1, leaving three empty from 8 flames would win as often as carving them all. The price: a stone left empty by an honest mistake in chapter 1 now lowers the wins from 91, 65, 37 to 79, 44, 24 percent. That is rare, because anything with a usable amount of line on it is handed in by itself after 105 seconds.
- **Reveal and announcement times** are a little longer than in the SPEC, following the kit's advice never to hurry readers.
- **Point spacing** is 8 units, or wider for very dense scribbles so that a stone never has more than about 1200 points. Coordinates are rounded to whole units.
- **Your secret word arrives when carving starts**, not while the disasters are being shown, so that everyone looks up.
- **Gallery** pages come before the final result bar, because the game stops once the result is in.
- **Clearest Carver and Best Reader** are left out if nobody had a single correct vote. "Keeper of the Good Excuse" has no number (`value: null`).
- **Word families** of the last 3 games are remembered while the Mac's server runs (SPEC: 4). Four games use 24 of the 30, which leaves exactly 6, so from the sixth game on the same sets came round in a fixed cycle. With 3, twelve are left to draw 6 from, and no family comes back within three games.
- **Never say your own word aloud, not even to rule it out; no letters, no numbers, no agreed signals on the stone.** The SPEC had both rules, but the players were not told all of it. Now `howToPlay` says so, the table and the phones say it while carving, when the words appear, while the carver thinks about a Memory and while everybody argues. The game cannot check it.
- **Last stone: the ranks stand beside the flames** (`stakes.ranks`). Three different answers never win clearly more often there (95, 81, 61 percent against 93, 79, 62 when the family plays as usual), but they bring Bonfire or better much less often (76, 50, 11 against 92, 74, 34 percent; 351, 286 and 193 last stones reached with 3 or more flames, counting the three first guesses as the three answers). Now everybody sees what playing safe gives up.
- **The share of the drawing that is left** is sent only with the result; no screen used it before.
- **"Out" on the last stone** stands for every result that puts the fire out, not only for none right: with 1 or 2 flames also for one right (`fate` in `table.js`).
