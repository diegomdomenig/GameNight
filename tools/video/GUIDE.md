# Making a lesson

Read `TEACHING.md` first (what a lesson must do), then look at `games/half-a-horse/lesson/` (plays.cjs, lesson.js, lesson.css): the finished model. A film shows the **real** table and phones of the game, fed with snaps from `plays.cjs`, plus drawings, people talking and words. Files, all in `games/<slug>/lesson/`:

- `plays.cjs`: the example rounds, played through the real rules (`tools/video/plays.js`).
- `lesson.js`: the film. `lesson.css` (optional): your own styles; prefix your classes.

`export GN_VOICE=…` as given to you, then:
- `node tools/video/make.js <slug> --check` (10 to 20 s): length, problems, and one picture at the end of every beat in `.shots/<slug>-lesson/sheet-N.jpg`. Look at every sheet with Read. `--chapter=3` checks one chapter only.
- `node tools/video/make.js <slug> --at=41.5,44` large pictures at those seconds: use it to see what happens in the middle of a beat, and small text.
- `node tools/video/make.js <slug>` the whole film (a few minutes, one film at a time on this Mac).

## lesson.js

```js
export default {
  theme: { font: "Rockwell,Georgia,serif", bg: '#..', ink: '#..', accent: '#..', dark: '#..' }, // default: colours of meta.json
  backdrop: (s) => svgElement,        // the painted world behind everything, dimmed (from the game's art.js: s.A)
  avatar: (seat, s) => svgElement,    // the four people, if the game has characters. Default: a wooden pawn in the seat's colour
  effects: 0.4,                       // loudness of the game's own sounds
  pronounce: { Reggie: 'Redgy' },     // only for words the voice says wrongly
  chapters: [ { title: 'What if…?', kicker: 'Example', beats: [ beat, beat ] } ],   // a title card (1.7 s) opens every chapter but the first; card: false leaves it out
}
beat = {
  say: 'Three and two make five. {sum} The seam is six.',  // spoken and shown as a caption, sentence by sentence
  by: 'Ana',            // leave out for the narrator. If people() are on stage the words appear in a speech bubble
  show(s) {},           // runs when the beat begins. May be async: await s.wait(600), await s.tap(…)
  on: { sum(s) {} },    // runs when the voice reaches {sum}
  hold: 4000,           // the beat lasts at least this long (ms); needed when a reveal on the table plays longer than the words
  gap: 420, lead: 120,  // silence after and before the words
  keep: true,           // do not remove the sum() of the beat before
}
```

**Every chapter begins with an empty stage** (chapters are filmed separately), so its first beat must bring in what it needs. Within a chapter screens, people, drawings and lists stay until you remove them; rings and sums go away with the next beat.

| Call | What it does |
|---|---|
| `s.table('snap')`, `s.phone(seat, 'snap')` | Show the real table, or somebody's phone, or give a shown one its next snap; the page animates as in the game, sounds included. Layout is automatic (table alone, table + 1 or 2 phones, 1 to 4 phones). Snaps in the order of plays.cjs animate from one to the next; when you jump, the page is opened afresh (`{fresh: true/false}` to decide yourself) |
| `s.hide()`, `s.hide('table', 0)`, `s.only('table')` | Take screens away |
| `s.look('table', '.css' or 'text=…' or {x,y,w,h}, {zoom: 1.6})`, `s.look('table')` | Move the camera closer on that screen, and back. Rectangles are in the screen's own pixels: table 1440 x 900 (its top bar is 52 high), phone 390 x 844 |
| `s.ring(who, target, 'Label', {n: 1, spot, up, stay, pad})` | A glowing ring that follows its target. `n`: the n-th match (0 is the first). `spot` darkens the rest. `up` puts the label above |
| `await s.tap(seat, target, {n, hold: 1500})` | A finger taps a real button (or keeps it pressed). The page reacts by itself, but the game goes on only when you give the next snap |
| `s.page(seat, (win, doc) => {})` | Do something on the page that a tap cannot (sliders, drawing) |
| `s.people({seats: [0, 2]})`, `s.nobody()` | The four players; whoever speaks gets a bubble. Beside screens only the caption is shown, with the name |
| `s.put('id', element or 'text', {x, y, w, from, over})`, `s.move('id', {x, y, scale, rotate, opacity, ms})`, `s.drop('id')` | Drawings; x, y is the centre in 1920 x 1080. Free part: y 70 to 950. `from`: pop fade left right up drop. `over: true`: in front of screens |
| `s.svg('<path …/>', '0 0 100 100')`, `s.h('div.cls', …)`, `s.A`, `s.token(player, size)` | Make drawings. `s.A` is the game's own art.js: use its pictures |
| `s.sum([{t: 3, by: 0}, '+', {t: 2, by: 'Ben'}, '=', 5, {t: 'It holds', good: true}], {at: 'top' or 'center' or 'bottom'})` | A sum in large figures. Never cover the place where the table itself shows the same thing: zoom in there instead |
| `s.big('Words', 'smaller words', {y})`, `s.list('Title', ['one', 'two'])` | Large words; the closing list (call again with one line more) |
| `s.cover()`, `s.sound('good' 'bad' 'pop' 'thud' 'end')`, `s.wait(ms)`, `s.clear()` | The box of the game; small sounds; clear() removes drawings, people, words |

Good to know
- Tables play their reveals over time. If a ring or tap says "not found", the thing is not on screen yet (`await s.wait(900)` first) or its words differ: read the page code.
- When the words and the picture disagree at any moment, the lesson fails. Check with `--at` in the middle of longer beats.
- One thing to look at per beat. Zoom in when the detail that matters is small: the family sits two metres away.
- The film is watched before the first game: do not show screens full of unexplained things for long.
