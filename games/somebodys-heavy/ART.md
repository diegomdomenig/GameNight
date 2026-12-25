# Somebody's Heavy: art guide

A linocut adventure poster lit by four lanterns. Everything is a flat colour under a black key block, cut with a knife. Drawings live in `art.js`; assemble them, do not redraw. A working layout of the main table and one phone is in `.shots/somebodys-heavy/mock.html` (picture: `mock.png`): copy its coordinates.

## Palette (`PAL`, `LANTERNS`)
| Use | Hex |
|---|---|
| Ink: every outline, deepest dark | `#14121F` |
| Night: sunken panels, phone background | `#1C1829` |
| Rock, three steps | `#2A2436` `#3B3047` `#574661` |
| Bone: text on dark, highlights. Bone 2: its shade | `#F1E4C8` `#CDB993` |
| Ochre: treasure and the load number | `#E0A13A` |
| Floors 1 to 4: clay, bronze, silver, gold | `#C4532D` `#B07A35` `#B9C3CC` `#F5C842` |
| Clues, always with the word: calm, creaking, screaming | `#5FAE7B` `#E0A13A` `#D9412B` |
| Wood, dark, light | `#8A4F2B` `#5B3222` `#C07F45` |
| Daylight only: sky, leaf | `#F0B35A` `#F9DFA0` `#2E5E50` `#4C8767` |
| Seats 0 to 3: Sun, Moon, Fish, Key | `#E8604C` `#7C9DF2` `#F2B134` `#3DBB93` |

**Seats.** Emblems follow the SPEC and VIEWS.md: seat 0 Sun, 1 Moon, 2 Fish, 3 Key. Their colours are not the SPEC's four: they are the shell's seat colours (red, blue, yellow, green) in this game's ink, so nobody changes colour when the game starts. The shell's shape (circle, square, triangle, diamond) is cut into each lantern's foot. Use `who` = seat or `lantern` from the view, never your own table of colours.

## Lettering
- **Big words and all key numbers:** `lettering()` / `carvedNumber()`, drawn as shapes, identical on every device. Bone for claims, ochre for load. Capitals, figures and `' . , ! ? - + : / &` only.
- **Everything else:** `FONT` = Rockwell, Roboto Slab, Georgia, serif; bold. Table at least 22px, prompt 30px. Phone at least 18px, question 26px.
- Text on paper is ink; text on wood or rock is bone. Never text straight on the rock or sky.

## Light, line, material
Light comes from the **upper left**. Highlights are thin tapered cuts on the left and top; shade is thick wedges biting in from the right and bottom; hard shadows fall right and down. No gradients, blur, glow filters, `box-shadow` blur or rounded corners. Outlines 3 to 5px. Edges wobble by about 1px. Relics have a shape for weight, a colour **and** a pattern for floor (clay triangles, bronze dots, silver slashes, gold diamonds). CSS shadows, if needed: hard, `6px 7px 0 #14121F`.

## The table, 1440x848
Build one 1440x848 stage and scale it by `min(width/1440, height/848)`, centred. Ask scenes for `{bleed: 120}` and place them at `left:-120px`, which fills the sides at 1280x668 and 1920x1000.

**Main table** (DEAL, DESCEND, TALK, ARGUE, HOLD): `shaftScene({floor})`, then rope, glow, cage, panels.
- Left `stonePanel` 346x706 at 24,20: "TOTAL LOAD" at y 44, number 128 high at y 80. Below it the cage's contents as a 5 by 4 rack: column = weight (put `pips` over it at y 206), row = floor, x = 46 + 60 per column, y = 226 + 120 per row, `relic` 58 with a `coin` 38 underneath. Absent ones are `state:'ghost'`. No list to read, no owners, holds all 20.
- Right `stonePanel` at 1070,20: "CLAIMS ADD UP TO" and number, then four `plaque` 308x108 at x 1086, y = 226 + 116 per seat: lantern, name, banked `coin`, `searchToken`, claim 60 high.
- Paper tags on the two temples: "Fresh rope 12 to 28" (168x92 at 376,30) and the three `clue` faces with 6+, 2-5, 0-1 (172x96 at 894,28). Ring or enlarge the last result.
- `plank` 1392x98 at 24,742: phase title carved 58 high, instruction 30px, ready count. The result bar covers this at the end, so hide it then.

| Phase | Picture |
|---|---|
| DEAL | Main table, cage at floor 0, four `?` claims in `lettering`; they flip together. "Expedition 1 of 3" on a `banner` over the shaft |
| HAGGLE, REACH | `chamber(floor)` 760x430 opened over the shaft at 340,150. Relics 128 on `CHAMBER.slots`; pips and coin on the plinth fronts. The panels stay visible |
| GRAB REVEAL | Same chamber. Lanterns to `dim`. Taken relics shoot to the cage; crumbled ones `cracked`, then `dust` |
| TALK, VOTE | `signpost` over the shaft; words on `SIGNPOST.up` and `.deeper` |
| ARGUE | Main table. Certain haul: calm `banner` across the shaft |
| THROW | Main table darkened to 55% ink, only the lanterns lit |
| THROW REVEAL | `relic`s tumble down the channel past the cage; line on `paper` |
| SEARCH REVEAL | Darkened table, two `hunter`s facing each other (searcher `sly`, target `innocent`), `bag` open between them, relics rising out, verdict on a `banner` |
| HAUL | `haulScene`, four `strand`s at `HAUL.x`, `haulClamps()` on top, claims on `paper` in the middle of the gaps |
| HOLD | Main table, big `clue` and its word beside the rope |
| SNAP | `ropeEnd` pair, then `pitScene` with the tumbling `cage` (`shock`), then truths on `paper`, then bags |
| SURFACE | `dawnScene`, `bag`s 200 wide standing on `DAWN.x`, `DAWN.y` |
| CONFESSION | `templeWall`, all writing inside `WALL`; `stamp('Lie')` |
| SCORES | `vaultScene({order})`, `treasurePile` on `VAULT.x`, `VAULT.y` (its foot is at 94% of its height); amounts carved in the arches, names on the ledge below |
| FINAL | `winnerScene(who)`, `hunter` 380 wide at 530,190 `smug`, other three small below, `award`s left and right. Keep the bottom 84px clear |

## The phone
`phoneBackdrop(you)` behind everything. Header: own lantern 44, "Your strand" and its number carved in ochre; `icon('hide')` button. One question at 26px. Choices are `relicCard` and `choiceCard`, 104 wide, three across: five relics and Nothing fit at 360x640. Main button is a `plank` with `tone:'#B9742E'`, 72 high. **Same card size, frame and brightness for every option and every result.** Waiting: own `hunter`, looking up (`innocent`), with "Eyes on the table." Never tint the screen by outcome.

## Motion
Heavy things, slow starts, firm stops: `cubic-bezier(.5,0,.2,1)`, 300 to 700ms. Wrap a drawing in a `div` or `g` and move the wrapper.
- **Cage:** `cageAt(n)` accepts fractions; 3s per floor. `cageLean(load)` gives sag and tilt, always about the centre. Lanterns (`.sh-swing`) sway 2 degrees over 4s.
- **Rope:** calm still; creaking sways 3px over 1.6s; screaming shakes 2px at 80ms. Snap: 60ms white flash, ends whip apart in 250ms, hold 1s of nothing.
- **Relics:** taken 450ms into the cage; crumbled 250ms shake, then `dust` t 0 to 1 over 900ms; thrown fall 1.4s with one full turn.
- **Haul:** each strand goes from `strain` 0 to 1 in 1.25s, identical for all four and every time; then 2s with nothing moving.
- **Claims and cards:** 350ms flip. Numbers count one unit per 60ms. **LIE stamp:** from 180% to 100% in 160ms with a thud and a 2px table shake.
- **Winner:** rays turn once in 90s; hunter rises 80px.
- Reduced motion: no sway, shake or turning; swap states with a 200ms fade.

## `art.js` exports
All drawings return an `<svg>` and accept `{size, x, y, cls, label}`: `size` is the width in px, height follows, `x`/`y` place it inside another svg. `who` is a seat 0 to 3 or `'sun' 'moon' 'fish' 'key'`. `floor` is 1 to 4 or the material; `type` is weight 1 to 5 or `'cup' 'mask' 'drum' 'urn' 'idol'`. Ids are unique per call. Build static things once; `cssUrl(svg)` freezes any drawing into a CSS background.

| Export | Options |
|---|---|
| `relic(type, floor, o)` | `state` normal, ghost, dark (left behind), cracked, unknown; `shadow`, `shine` |
| `relicName(type, floor)` | text |
| `relicCard(type, floor, o)`, `choiceCard(kind, o)` | `state` normal, selected, off; `value`. Kinds nothing, deeper, up, search |
| `cardBack(o)` | `who` (blank = bag back) |
| `dust(o)` | `floor`, `t` 0 to 1 |
| `coin(value, o)`, `pips(n, o)` | coin `tone:'dim'`; pips `layout` row or dice, `of` (empty places), `color` |
| `lantern(who, o)` | `state` lit, dim, unlit, asleep; `rays`, `ring` |
| `symbol(who, o)` | `color`, `bg`, `outline` |
| `hunter(who, o)` | `mood` sly, innocent, shock, smug; `look` -1 or 1 |
| `cage(o)` | `load`, `hunters`, `mood` (one or an array by seat), `lit` (array), `halo`, `sacks`, `hunterSize`. Parts `.sh-h0`-`3`, `.sh-swing` |
| `cageAt(n)`, `cageLean(load)` | `{x,y,width,rope}`, `{sag,deg}` |
| `rope(length, o)` | `width`, `strain` 0 to 1, `state` calm, creaking, screaming |
| `ropeEnd(o)` | `dir` 1 hangs down, -1 stands up; `width` |
| `strand(who, o)` | `length`, `strain` 0 to 1, `state` whole or snapped (`.sh-upper`, `.sh-lower`) |
| `bag(o)` | `who`, `state` closed, open, empty |
| `searchToken(o)`, `clue(name, o)`, `stamp(text, o)` | `spent`; calm, creaking, screaming; `color`, `tilt` |
| `award(kind, o)` | liar, pockets, generous, butter. Name goes on the blank ribbon |
| `icon(name, o)` | `ICON_NAMES`: deeper up hand nothing throw search lock eye hide ready load rope haul lie crown glass fray sleep; `color` |
| `treasurePile(amount, o)` | `max` (90) |
| `reachingHand(o)`, `sack(o)`, `winch(o)`, `glow(o)` | `who`; none; none; `color`, `strength` |
| `lettering(text, o)`, `carvedNumber(n, o)`, `title(o)` | `height` or `size`, `color`, `shade`, `ink`, `depth`, `edge`, `cuts`, `warp(u,y)` |
| `stonePanel` `plank` `paper` `banner` `(w, h, o)`, `plaque(who, w, h, o)` | `tone` (banner: `color`), `seed`; panel `face`, `rim`; plank `rope`, `nails` |
| `signpost(o)`, `chamber(floor, o)`, `rulesPicture(1-4, o)` | places in `SIGNPOST`, `CHAMBER` |
| `shaftScene(o)` | `floor` lit (0 = all), `captions`, `bleed`. Groups `.sh-floor-1`-`4`, each with a `.sh-dark` cover to fade |
| `haulScene` `haulClamps` `pitScene` `dawnScene` `templeWall` `vaultScene` `winnerScene(who)` `(o)` | `bleed`; pit `color`; wall `tint`; vault `order` |
| `phoneBackdrop(who, o)` | `size`, `height` |
| Numbers | `STAGE SHAFT CHAMBER SIGNPOST HAUL DAWN WALL VAULT WINNER PAL FONT LANTERNS SEAT_LANTERNS MATERIALS TYPES ROPE_COLORS` |
| Tools | `lanternOf mix cut gouge wedge rays frond cssUrl` |

**Dark Shaft** (editor's correction): GRAB REVEAL covers all five plinths with ink at once, then uncovers only crumbled relics; taken and left-behind look the same. THROW REVEAL drops identical `sack()`s, one per relic, same size, speed and thud. The rack on the left becomes one large `relic('cup', 1, {state:'unknown'})` under the load, with no ghosts and no count.

**Secrecy in pictures:** sacks in the cage follow the total load only, the lean never picks a side, and strands must never look different when one has frayed.

`cover.svg` is a stand-alone export of the same drawings with no fonts inside.
