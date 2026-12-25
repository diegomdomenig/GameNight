# Art direction: Four Traps for Uncle Reggie

**A witty old picture book, drawn in pen and ink and read by candlelight.** Every line comes from a small pen engine in `art.js`: it wobbles, swells, and is heavier on the shadow side. Shadows are cross-hatched. Never use CSS borders, border-radius or box-shadow on anything visible; take a drawing instead (`inkBox`, `chip`, `noteCard`, `scrap`).

**Light** always falls from the upper left; heavy ink, wash and hatching sit lower right. Outdoors is cold moonlight, indoors warm candle. The warm room is the one to look at.

| Colour | Hex | Only for |
|---|---|---|
| Ink | `#1C1524` lines, `#2B2230` words | all outlines; text on paper |
| Night, plum, aubergine | `#14121F` `#2A2140` `#43305C` | outdoors, dimming, dark buttons |
| Candle gold | `#F6C45A` | true route, footsteps, main button, titles on dark |
| Page, parchment, card | `#E6D3A6` `#F3E6C8` `#FFF8E6` | book page, phone, notes |
| Brass | `#D9A648` | name plates, frames |
| **Danger red** | `#D6363E` | contradictions only: threads, zigzags. Never a button, score or error |
| Ghost mint | `#BFF3DF` | the dead only |
| Wax plum | `#8E2F4C` | seals, small headings |
| TRUE / LIE | `#1F6E56` / `#6A1F6E` | stamps |

Seats use the kit's colour **and** `token()` or shape. Seat 0 is the Fox, 1 the Raven, 2 the Moth, 3 the Toad (extras, not identity). Seat red is close to danger red, so contradictions always carry a zigzag, cross or label too.

**Lettering.** Titles, room names, captions, scores: `lettering()`, our own hand-drawn capitals (paths, identical on every device; it is wide, so pass `maxW`). Player names and flavour lines: `Baskerville, "Hoefler Text", Georgia, serif` bold. Statements, facts, buttons with long words: `"Avenir Next", Avenir, "Segoe UI", Roboto, sans-serif` 600. Table: statements 25 to 26px, nothing under 20. Phone: 17px or more.

## The table, 1440 x 848: a book standing open on the mantelpiece
Layers, back to front: `bookSpread` > `mansion` > victim, traps, tokens > notes, threads > `mantel` > heirs and `plaque`s > `grain()`. All positions are in `LAYOUT`; scale the whole stage as one box. Keep moving things in their own absolutely placed layers, so the big still pictures are not repainted. Build `mansion` and `bookSpread` once.

- Left page: the house; under it six `hourTag`s. Right page, top: small `victimPortrait`, night number and habit (`LAYOUT.header`). Below: 8 notes, `LAYOUT.notes[seat][round]`.
- Shelf: four `heirPortrait`s with `plaque`s holding name, token, score, status and trap `chip`s. The `timerCandle` stands in the fold.

| Phase | Picture |
|---|---|
| INTRO | `hallScene` + `introCard(1..4)` about 1100 wide, words on a `ribbon` below |
| NIGHT_INTRO | `hallScene` (plum, green, red by night); `victimPortrait` 560 high, `is-swinging`, left; name in gold, insult, habit right. Then the house, doors lit in turn (`is-doorlit`) |
| SET_TRAP | `lightRoom(all,'moon')`, dining `'candle'`, victim at the pudding, `rain`. Heirs `need` or `ready` |
| MORNING | `bookSpread({sky:'dawn'})`, all rooms full, `newspaper` spins in. Heirs `shock` |
| TESTIMONY | notes `side:'back'`; `sealed` when in. Rooms at moon |
| BOARD | notes flip together (400ms), then `candleToken`s, links, threads |
| QUESTION | everything dimmed 60% except one heir (`spot`) and a large `noteCard` with the question |
| ARGUE | board stays; sent notes listed as small `envelope`s by the fold |
| BALLOT | `ballotBox` over the lower house; `envelope`s drop in |
| REPLAY | `ballot` cards and `accuseArrow`s; then `darkness` over the house, following the victim. Captions on a `ribbon` at y 560 |
| SCORES | plaques lift to the middle over the dimmed book, reasons on `chip`s |
| FINAL | `fireplace({winners})`; `ledger` at x 790 y 60, 600 x 520; `award`s under it. Keep the bottom 84px free |

Thread labels: pass `tag: LAYOUT.tags[i]` (six places in the gaps between notes, so no words are covered). More than six: `mark('cross')`. Run threads down the gutter between the columns, from the notes' inner edges.

## The phone: a note passed under the table
`phonePaper` behind everything, one lettered question on top. Set trap: two `scrap`s with `roomPicture` buttons (`fine:0`, `plateSize:24`), device drawing, gold `inkBox` button. Diary: six ruled lines with `clockFace`, `icon('tick')`, `icon('ask')`, `icon('trap')`. Room choice: `roomPicture`s placed by `HOUSE_GRID`. Selected: gold ring and `waxSeal({mark:'tick'})`. Waiting: `innocent(seat)`. Replay: `phonePaper({tone:'night'})` + `peekers`. Sealed note: `waxSeal` 200px, tap to crack.

## Motion (call `useArtCSS()` once; classes work inside the game root)
| Thing | Movement |
|---|---|
| Flames, halos | always, by themselves |
| Victim walks | `is-walking` on a wrapper; move the wrapper along `walkPath(a,b)`, 2s. `lookAt(mansion, dx, dy)` turns the Gallery portraits after him |
| Trap | `is-springing` on the trap svg, by family: falls 550ms, pops 500ms, thrusts 500ms; swap `set` for `sprung` first. Miss: `state:'sad'` |
| Kill | hold 1.5s, still flame, push in 1.06; trap + `dustPuff.is-on` + `victimHat.is-on` + `is-shaking` once; ghost rises 3s, pose `point` or `both` |
| Notes, stamps, seals | flip 400ms; `is-on` slams them down in 300ms, 0.7s apart |
| Threads, arrows, steps | draw themselves when added; threads 0.8s apart |
| Newspaper | `is-on`, 950ms spin |
| Natural Causes | `armchair({sitter})` with `is-laughing` |

Reduced motion is handled in `ART_CSS`; skip the push-in too.

## Exports of art.js
Every drawing takes `w` or `h` (size), `x`, `y`, `cls`, `as:'g'` (bare group) and returns an `<svg>`. Native size in brackets.

- **People** `victim(id,{frame 0|1, ghost, pose 'point'|'both', look:[dx,dy], flip, fine:0 when small, shadow:false})` [240x340, feet at y 332]; `victimHat(id)` [180x110]; `victimPortrait(id,{state:'dead', wire, ghost, look})` [300x380]; `armchair({sitter,ghost})` [260x260]. `id` may be the full name; `VICTIM_IDS`, `victimKey(name)`.
- **Heirs** `heir(seat,{color, mood calm|smug|sly|shock|wince|innocent, look})` [160x180]; `heirPortrait(seat,{color, state calm|need|ready|wince|shock|spot, look})` [150x170]; `innocent(seat,{color})` [300x260]; `peekers({look})` [320x140]; `HEIRS`. `lookAt(node,dx,dy)` turns all eyes in a drawing.
- **House** `mansion({plan 0-5, closed:[doorKeys], light 'full'|'moon', plates})` [900x640]; `lightRoom(house, id|'all', full|candle|moon|dark)`; `roomPicture(id,{light, plate, plateSize, fine, crop})` [264x154]; `brassPlate(text,{size,lit})`; `darkness({r,o})` [2600 square, its middle is the light]; `rain({vw,vh})`. Data: `ROOMS` (x y w h stand marks), `ROOM_IDS`, `roomKey(name)`, `DOORS`, `doorKey(a,b)`, `FLOOR_PLANS` (closed doors), `walkPath(a,b)`, `HOUSE_GRID`.
- **Traps** `trap(id,{state set|sprung|sad, flip, fine})` [200x160, floor at y 156]; `dustPuff()` [240x160]; `TRAP_IDS`, `TRAP_INFO` (name, family above|below|side), `trapKey(name)`.
- **Scenes** `bookSpread({sky night|dusk|dawn})`, `hallScene({tone plum|green|red})`, `fireplace({winners:[{seat,color}], ghost})` [1440x848]; `mantel()` [1440x146]; `introCard(1-4,{players})` [1240x600]; `LAYOUT`.
- **Board** `noteCard({w,h,side face|back|silent, color, sealed, mark, seed, pin:false})`; `stamp(text,{color,tilt,paper})`; `threadTag(text,{size})`; `hourTag('10pm',{state empty|claimed|clash|now})` [138x66, write the room in the lower half]; `candleToken({color,shape})` [44x74]; `timerCandle({left 1-0})` [100x220]; `clockFace(hour)` [100]; `chip({w,h,color,f})`; `plaque({w,h,color,tone brass|lit|dim})`; `ledger({w,h,rows,cols,top})`; `pushPin({color})`; `newspaper({victim,head,line2})` [760x500]; `ribbon(text,{size,maxW,color,ink})`; `flourish({color})`.
- **Lines** (return a `<g>` in the coordinates of your svg; points are `{x,y}`) `redThread(a,b,{label,tag,bend,sag})`, `footprints(points,{scale,step,color})`, `maybeDots(a,b)`, `badLink(a,b)`, `accuseArrow(a,b,{color,lift})`.
- **Post** `envelope({color,mark,open})` [180x120]; `ballotBox({in:0-4})` [260x220]; `ballot(accuse|natural|confess|none,{color})` [200x130]; `tombstone()` [120]; `waxSeal({color, mark circle|square|triangle|diamond|tick|cross|ask|eye|hat|skull, drip})` [80].
- **Phone** `phonePaper({w,h,tone day|night})`; `scrap({kind torn|smudged,w,h,seed})`; `inkBox({w,h,tone paper|page|gold|dark|wax|sage|moon,color,pressed})`; `icon(id)` [90], ids in `ICONS`; `mark(id,{color})` [48].
- **Prizes** `award(shameless|bloodhound|harmless)` [160x170].
- **Tools** `lettering(text,{size,color,weight,spacing,maxW,edge,shade,jitter})`; `asURL(svg)` for `background-image`; `grain({o})` paper tooth, a div; `useArtCSS()`, `ART_CSS`; `PAL`, `mix(a,b,t)`.
