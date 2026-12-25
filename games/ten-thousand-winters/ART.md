# Ten Thousand Winters: art guide

A sandstone cave at night, lit by one village fire, with a small blue window onto the snow. Everything important is carved stone, everything temporary is firelight, everything private is under red cloth. The joke is time: chapter 1 is mammoths, chapter 2 has a gift shop. Pass `era: view.chapter` to `cave()` and `ancestor()`.

## Palette (`PAL`)
| Use | Hex |
|---|---|
| Cave black, warm shadow, umber | `#14100E` `#2A1D17` `#4A2E20` |
| Sandstone light, mid, dark, deep (objects, buttons) | `#D8C19C` `#B89B78` `#8A6D50` `#5E4532` |
| Groove and its lit edge (carving only) | `#4A3626` `#EBD9B8` |
| Fire: ember, flame, yellow, white-hot (alive, urgent, title) | `#D9481C` `#F28C28` `#FFD166` `#FFF1C9` |
| Memory gold (Memory, Cloak at work, right answer; nothing else) | `#FFC83D` |
| Cloth red, light, dark | `#7A2E2B` `#A4443A` `#4C1917` |
| Ochre wall paint, bone text on dark, ink text on stone | `#C8702B` `#F0DFC0` `#24160E` |
| Winter night, ice, water (window and cold disasters only) | `#1B3350` `#BFD9E0` `#54788A` |

Player colours come only from `players[i].color` and always travel with the shape. The headdress (0 Sun, 1 Mountain, 2 Wave, 3 Moon) is costume, not identity.

## Lettering
- **Titles, prompts, big numbers:** `carvedText()`, an alphabet drawn in code, so it is the same on every device. Tones: `groove` on sandstone, `bone` on dark, `flame` for the title and gains, `gold` for the true word, `ash` for losses. Table 38 to 72px, phone 24 to 30px. One short line only (it does not wrap).
- **Words, names, instructions:** `FONT.text`: "Avenir Next", Avenir, "Segoe UI", Roboto, system-ui, sans-serif, weight 600 to 700. Table 24px or more, grid words 30px, phone 16px or more. `FONT.display` (Herculanum, Copperplate, Optima, serif) is for long titles that must wrap.

## Material, light, line
- Stone: wobbly outline, two-step thickness below, light sliver at top left, dark sliver at bottom right, speckle, faint cracks. Never a CSS rounded box: put `plaque()` behind it.
- Key light from the upper left, as if from a torch just out of frame (lit from below, grooves would look like ridges). The fire adds only an orange rim at the foot of things.
- Flat layered shapes, no outlines on people; dark outlines only on player shapes. Carved line is 16 units wide in the 1000 space: light edge down and right, dark edge up and left. Cracks stay far fainter.

## Table, 1440 x 848: one stage that never moves
`cave({flames, era, mode, fireAt:[475,760]})` fills it. Three fixed zones: **left stage** x 24 to 914; **lintel** (`plaque` 890 x 88 at 24,10, with the prompt cut in, two lines at most); **right wall** x 950 to 1416 (four `disasterChip` 104 wide on top, then 12 `wordTablet` 228 x 100, 2 columns by 6 rows, from y 125, pitch 238 x 117). The fire (270 wide at 345,585) is the score: one tongue per flame and the number on its front stone. Stones stand on the ledge (foot at y 470), four of 200px, pitch 225, from x 34. Ancestors of 205px sit in front of their stones, x 10, 175, 570, 735, y 580, with names under the stones on the ledge face (y 480 to 520, bone). `ancestorShadow` 300px at y 120 behind the stones.

| Phase | Picture |
|---|---|
| chapterOpen | Left: chapter title in flame `carvedText`, two `disasterTablet` 300px face up. Right wall: two face down. Fire low in front |
| carve | `slab` blank for each seat, `ancestor` pose `carve` until done, then `sit` with a `handprint`. Right wall: D1 and D2 tablets 225px side by side, tips below. `burnStick` under the lintel |
| grid | Cloths drop on, word tablets land on the right wall one by one |
| strike | `coveredStone` with class `is-hit`; `disasterFx(id)` over the whole stage but under the word wall; then hit marks stamp on. Cloaked stones wear the cloak |
| warn, plead | Next disaster tablet 220px in front of the cave window. Speaker pose `beg` with `speaking`, others `think`; dim other stones to 55%. `torch` beside the Keeper. Short `burnStick` for the 12 s |
| choose, opening | `handprint` open or locked beside each name. Then `pebble` drops on the chosen stones; winner glides to the centre |
| uncover, firstGuess, compare | One `slab` 560px at 195,100. Suffered disasters as chips down x 24 to 185, few words each. Carver bottom left, pose `hush`. Readers' handprints at x 770 to 930. First guesses: `pebble` 40px on the word tablets |
| reveal | Same stone, `rewind()` per step with `disasterFx(id,{stone})`. True word in gold on a plaque across the foot of the stone, then three `voteTablet` |
| fire | `fire({state:'leap'})` or `'shrink'`, sum on the lintel. All cheer, or pose `doom` |
| final stone | `cave({mode:'final'})`, banner in flame lettering, +2 0 -2 -6 on four small plaques |
| ending | Win: `mode:'dawn'`, everybody `cheer`, rank in flame. Loss: `mode:'cold'`, `fire({flames:0})`, `doom`, rank in ash |
| gallery, awards | `mode:'gallery'`, four `galleryPair` 560px, 2 by 2, labels on small plaques; then `award` medals 180px with names. Keep the bottom 84px clear on awards |

At 1280x668 and 1920x1000 scale the whole stage as one piece and let the cave fill the rest.

## Phones
`phoneCave` behind everything, darker than the table, no animation. Question on top in bone; one `vignette` when idle; controls are `plaque` stones (sand = choice, `warm` = selected, `gold` = lock in, `dark` = disabled). Pad: blank `slab` under the canvas. Hold buttons: dark plaque with the `hold` icon; the secret shows on a slab only while held. Small `cloakToken` and `memoryToken` in a corner.

## Motion (put `artStyles()` in the page once; it supplies the classes)
Tablets drop 300ms and settle; chips swing in 400ms; pebbles fall 350ms with a small bounce; handprints stamp 280ms; vote tablets flip on X 450ms after a hold. Strike 4 s (`--fx` sets it): in, hold, out. Uncover: hold 600ms, cloth pulled down and away 950ms (`is-uncovering`), then `cloth` heap at the foot. Rewind 1.2 s a step (1.6 final), ease in-out, returning lines arrive gold and cool to groove. True word: 1 s of silence first. Fire leaps or shrinks 900ms and the wall glow follows by cross-fading two caves. Reduced motion: fades only.

**In the air** (`burst`, `carry`, `shake` in `table.js`): dust when a stone is hit, the cloth lands or the word is stamped; gold sparks for a right answer, ash for a wrong one; three flames carried into the fire when it grows; the cave shakes for Earthquake, Rockfall, Landslide. All off with reduced motion. The cave window never cross-fades to a new place: it goes through the dark.

## Exports of `art.js`
Each returns an SVG element. `size` is the width in px; without it the drawing fills its parent, which must have a width and height. `player` is `{seat,color,shape}`.
- **Tools:** `PAL`, `FONT`, `rng(seed)`, `mix(hex,hex,t)`, `artStyles()`, `motionCSS`, `DISASTERS`, `disasterKey(id)`, `AWARDS`, `RANKS` (by flames), `SAMPLE_HORSE`, `smileStrokes(cx,cy)`, `strokePath(stroke,{all})`
- **Places:** `cave({w,h,flames,era:1|2,mode:'night'|'final'|'cold'|'dawn'|'gallery',fireAt,mouth})`, `phoneCave({w,h,variant:'idle'|'carve'|'dim',player})`, `museumRope({size})`, `galleryPair({variant,original,ruin,never,size})`
- **Lettering:** `carvedText(text,{size (height),tone:'groove'|'bone'|'flame'|'gold'|'ash'|'blood',weight,spacing})`, `titleArt({size,tone})`
- **Stone:** `plaque({w,h,tone:'sand'|'warm'|'dark'|'cold'|'gold',seed,chipped,stretch,thick})`, `wordTablet(word,{w,h,state:'open'|'picked'|'crossed'|'answer'|'mine',size (font)})`, `voteTablet(player,{w,h,face:'back'|'plain'|'right'|'wrong',word})`
- **The four stones** (viewBox `-90 -90 1180 1230`, carving space 0 to 1000; `variant` = seat): `slab({variant,size,tone,strokes,shadow,children})`, `cloth(player,{size,state:'on'|'heap'})`, `coveredStone(player,{size,hits:[id or mark or 'cloak'],cloaked,state:'covered'|'open',strokes})`, `cloakDrape({size})`
- **Carving** (a `<g>` to append to a slab; takes the drawings of VIEWS.md, including `gold`, and the pad's flat lists): `carving(strokes,{gold:[index],highlight,width,tone:'groove'|'gold'|'chalk',ghost})`, `rewind(from,to,{width})` with `.setProgress(0..1)`. When it reaches 1, replace it with `carving(to)`
- **Fire:** `fire({flames,size,number,glow,state:'leap'|'shrink',seed})`, `flameToken({size,state:'lit'|'out'})`, `torch({size,lit})`, `burnStick({w,h,progress})` with `.setProgress(0..1)` (1 = burnt)
- **People:** `ancestor(player,{pose:'sit'|'beg'|'hush'|'carve'|'think'|'cheer'|'doom'|'point'|'hold',size,era,flip,speaking,silhouette})`, `ancestorShadow(player,{pose,size,color})`, `emblem(seat,{size,color})`, `vignette(kind:'look'|'hush'|'beg'|'museum'|'carved'|'sealed'|'cloak',player,{size,era})`
- **Disasters** (`id` as in VIEWS.md): `disasterTablet(id,{size,state:'up'|'down'|'spent',slot})`, `disasterPicture(id,{size})`, `disasterChip(id,{size,state:'up'|'now'|'spent'|'down',slot})`, `disasterFx(id,{w,h,stone,seed})` (`stone` = seat clips it to that slab)
- **Pieces:** `handprint(player,{size,state:'locked'|'open'})`, `pebble(player,{size})`, `cloakToken({size,state:'ready'|'spent'})`, `memoryToken({size,state:'ready'|'spent'})`, `chisel({size})`, `award(key,{size})` (keys as in VIEWS.md, plus `grand`)
- **Icons:** `icon(name,{size,color})`: the ten disaster ids, `cloak memory torch flame hand tick cross undo restart eye hush beg chisel museum hold`

Contact sheets and the script that builds `cover.svg` from these drawings are in `.shots/ten-thousand-winters/` (`sheet.html`, `build-cover.mjs`).
