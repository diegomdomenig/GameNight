# Nothing Here But Sand! Art direction

A sunny, hand-inked treasure map from a picture book. Pompous captains, enormous hats, tiny legs. Everything is drawn by `art.js`; screens place it and do not redraw it.

## Palette (`PALETTE`)
| Name | Hex | For |
|---|---|---|
| paper / paperDeep / cream | `#F7E8C4` `#E9D09B` `#FFF8E4` | phone page and scrolls / rolled edges, shade / plates, notes, light areas |
| ink / inkSoft | `#4A3423` `#8A6A48` | every outline and all main text / rules, small notes. Never pure black |
| sea / seaDeep / seaLight | `#4FB9C4` `#2B97A8` `#93DBD9` | water, card back / wave lines / shallows |
| beach / beachLight / beachShade | `#F2CE7A` `#FBE5A8` `#DBAA54` | shore, sand |
| green / greenLight / greenDeep | `#A9C77B` `#C6DC98` `#7DA354` | inland |
| river / riverLight | `#3E93C9` `#8CC8EA` | the river only |
| gold / goldLight / goldDeep | `#F6B92F` `#FFE48A` `#C8820F` | coins, the chosen thing, light |
| wood / woodLight / woodDeep | `#B97B41` `#D9A268` `#7F4B24` | jetty, signs, chest, ship |
| stamp / honest / second | `#BF2F1C` `#2F6B4A` `#2A5C8A` | EMPTY, FORGED, LIE / GENUINE / second-hand |
| coral, cannon, night | `#EA7358` `#4C6176` `#1C2E3C` | ribbons, iron, spotlight dark |

Player colours come from `api.players`; the art mixes in a little brown ink. Always show the shape too (`badge`, hats and flags do).

## Lettering (`FONTS`)
- `title`: Superclarendon Black, then Cooper Black, Bookman Old Style, Rockwell, Georgia, serif. Names, signs, numbers, prompts. Mixed case; capitals only for signs and stamps.
- `text`: Gill Sans, Avenir Next, Segoe UI, Roboto, sans-serif. Sentences and all phone reading text.
- Table: prompts 30 or more, names 23 to 26, nothing under 18 (except jokes on props). Phone: question 24 to 28, buttons 18 to 20, body 17, map labels 13 to 14.
- Android lacks Superclarendon: put long phone text in HTML, not inside SVG. `titleLogo` is outlines, so it is always right.
- `fitSize(text, width, max)` gives a size that fits. `wrap(text, letters)` breaks lines. `lettering(text, x, y, size, {fill, halo, anchor, font, weight, rotate})` draws them.

## Material, light, line
Flat printed colour, light from the **top left**: highlight upper left, one darker shape lower right, short soft ink shadow down-right (about 4, 6). Ink is a brush pen: two passes slightly out of register, heavier on the shadow side, 2 to 3.6 units. Nothing is quite straight; no blur, no gradients on objects, no glossy effects, no CSS rounded white cards. Panels are paper, wood or cloth.
**Scenery never contains a palm, skull, campfire or cannon.** Those four are clues and appear only on plates, cards and letters.

## The table, 1440 x 848
One root `<svg viewBox="0 0 1440 848">`, `preserveAspectRatio="xMidYMid meet"`, `overflow: visible`, filling the stage; scenes bleed 240 units, so wide windows show more sea. Build the static scene once per island and day; replace only what changed.

Order, back to front: `mapScene` > `daylight` > lanes > signs and ship > `digMark`s > `spotPlate`s > captains and effects > `dock` > `captainBay`s > `gossipCorner` > spotlight, letters. Dig marks go **before** plates so holes sit behind the names. Exceptions, in `markPlace` and `holeAt` of `table.js`: at Mutton Hill and Hermit's Hammock they stand right of the plate and in front of it, at Cook's Mistake in front and smaller, and two at Widow's Bathtub in front of the bath.

| Where | What |
|---|---|
| top left, `at:[172,70]` | `islandSign` island number, chest value and finder's bonus (`finder`) |
| top centre, `at:[720,100]` | `scroll({w:296,h:150})` with the prompt, two lines at 28 to 30 (baselines 92 and 126) |
| top right, `at:[1268,70]` | `daySign` three suns |
| middle | twelve plates at `SPOTS[id].x, y` (use these, not the 1600 x 1000 numbers in the view) |
| bottom left | `gossipCorner({text})` parrot and today's line |
| bottom right, `at:[1230,712]`, scale .72 | `ship` |
| bottom, y 722 to 848 | `dock()` and four `captainBay` at `[BAY_X[seat], 848]`: name, gold, today's address, status |

| Phase | Picture |
|---|---|
| harbour | `harbourScene`, `dock`, `titleLogo` at (560,150) scale 1.22, a `note` with the four titles. No bays: each captain stands on the jetty (`HARBOUR.jetty`, .78) above a name board. Aboard: hops to `HARBOUR.deck` (.5) and leaves a lit lantern behind |
| island | Rolled scroll opens to uncover the map, plates pop in from the west, icons last. Big sign: island and value |
| bottle | Bays: `writing` with `notTo` (blocked captain crossed out), then `sealed` |
| delivery | `seaLane` between bays, lift 90 to 170; a `floating` bottle rides each lane's `d`. Parrot (`whisper`) lands by whoever got none; `rum` in the bay. Afterwards thin lanes behind the plates, plus `wroteTo` in the bay |
| gossip | `parrot({pose:'squawk'})` at scale 1.9 with a big `speech`, then it shrinks into `gossipCorner` |
| scheme | Map, marks, stamps, clouds (`fedUp`), lamps `lamp` / `lit` |
| dig | `daylight` plus a 15% night wash; bay `shovel`, captain raises it |
| march, dug | Captains (`walk`, class `walking`, scale .46) go from the beach to a place beside or below the plate (`BESIDE` in `table.js`), never on a name or icon. Then `hole`, `stamp('empty')`, `squabble`, `chest('open')` with `goldPile`, or `ship('stolen')` sailing off right |
| peek | "Captains, inspect your holes" on the scroll; four lanterns, all dark, then all lit together |
| spotlight | `spotlight({x,y,r:272})` (300 at Mutton Hill and Hermit's Hammock) round the hole, then redraw that plate, its mark and the captain (scale .56) **above** the dark; `speech` 36 or larger |
| sunset | `daylight` cross-fades to the next day; day 3 draws dashed old coastline and higher water |
| inquest-chest | `chest('glow')` at the spot. Tide: `chest('tide')`. Monkeys: `ship('stolen')` |
| inquest-clues | Clue cards in a row over the jetty; ruled-out plates turn `dim`, the last one `glow` |
| inquest-bottles | Up to four `openLetter` at x 190 + 353 i, y 300; stamps slam one by one |
| inquest-lines | Two columns per line: speaker with `speech`, then `hole` or `chest`, then `stamp('lie')` or `stamp('truth')` |
| inquest-scores | Map, a wide `scroll`, one `goldPile` per captain that grows |
| ceremony, crowned | `ceremonyScene`, `bunting`, `throne` at (720,650) scale 1.2. Awards: `scroll` with `award(key)`. Crowned: winner `bare:true` at (720,628), `admiralHat` lowered to (720,470) scale .9, the others at the sides. Joint winners share the carpet, one hat each at half size. Keep the bottom 84 free |

## The phone
A page from the same book: `phonePage` behind, plain cream and brown, thin player-coloured edge only. One question on top, drawn map in the middle, one big wooden or paper button at the bottom, three `tabIcon` tabs. `phoneMap({w,h})` plus an HTML `<button>` for each spot at `phoneSpotRect(id + 1, w, h)`: name, then `featureIcon`s of 19 to 20 px. Captain choice: `bust` at 90 to 120 px. Clues: `clueCard` or `clueIcon` with text, and `clueTag` for the origin (sender only). Idle: `lookUp({player})` and "Eyes on the table".
**Secrecy in pictures:** `peekCard()` shut and `peekCard({open:true})` are the same for all five results. Lay the words on top in one place, one size, ink colour. No picture, sound or colour per result. `hole()` on the table has no variants on purpose.

## Movement
Add `MOTION` once as a `<style>`. It has idle loops (waves, foam, bob, sway, rays, quill) and these classes, given through the `class` option: `walking`, `talking`, `slam`, `pop`. Move a piece with CSS on a wrapper `<g>` of your own: groups with a `transform` attribute lose it when CSS transforms them.

| Piece | Motion |
|---|---|
| plate, letter, card | pops from its bottom edge, 460 ms, 60 ms apart; cards flip in 420 ms |
| captain | waddles, 300 ms a step; all start and arrive together |
| bottle | cork drops in, 250 ms; floats 2.8 s with a bob |
| hole | shovel dips three times, sand flies, 2.5 s. **Identical every time** |
| stamp | slams from 2.6 times size in 320 ms, page jolts 3 units, thud |
| chest raised | ground shakes 700 ms, hold 500 ms, chest bursts up, lid open, coins fly to the bays |
| spotlight | dark closes in over 900 ms, held silence, bubble pops |
| monkeys | ship leaves over 4 s; captains `shock` |
| crowning | hat comes down slowly over 2 s, last bit drops with a bump |

Reduced motion: loops stop, moves become 200 ms fades.

## Every drawing in `art.js`
All take `size` (width in px or a CSS width) and return `<svg>`; with `at:[x,y]` they return a `<g>` for a scene and also take `scale`, `rotate`, `flip`, `class`. `at` is the feet or base of standing things and the centre of flat ones. `player` is `{seat, name, color, shape}`.

- **Captains:** `captain(player,{pose,mood,bare})` poses stand walk shovel shrug cheer cross point write sleep; moods calm happy sly shock angry asleep. `bust(player,{mood,bare})`, `captainHat(player)`, `badge(player)`, `captainBay(player,{name,gold,status,notTo,wroteTo,fedUp,asleep,mood})` status writing sealed rum lamp lit shovel. `zzz()`
- **Clues:** `featureIcon(name,{off})` palm skull campfire cannon north south shore inland. `clueIcon(clue)`, `clueCard(clue,{state})` normal picked dim; `clue` is a key of `CLUES` or the game's clue object (`clueKey`). `cardBack()`, `clueTag(kind,{text})` real forgery passed
- **Places:** `SPOTS`, `spotPlate(id or view spot,{features,state})` normal empty dim glow; `landmark(1..12)`; `digMark(player,{day,says})`, `digFlag(player,{day,says})` says sand found silent; `featuresOf(spot)`
- **Treasure:** `chest({state})` closed open buried glow tide; `coin({label})`, `goldPile({amount})` 0 to 36, `hole()`, `spade()`
- **Post:** `bottle({state,player})` empty open corked floating; `quill()`, `seaLane(from,to,{player,lift,thin})` returns `{el,d}`; `openLetter({from,to,spot,clue,stamp,passedFrom})` with players and spot id; `stamp(kind,{from})` empty forged genuine accident passed lie truth hic
- **Creatures and weather:** `parrot({pose})` perch squawk whisper smug tipsy; `monkey({pose})` steer cheer; `gull()`, `seaMonster()`, `stormCloud()`, `squabble({players:[a,b]})`, `daySun({day,state})` past today ahead
- **Ships and tools:** `ship({state})` anchored sailing stolen; `rowboat()`, `lantern({lit})`, `sandTimer({fraction})`, `compass()`
- **Scenes (`<g>` only):** `mapScene({seed,day})` with `shoreSeed`; `daylight({day})`, `dock()`, `spotlight({x,y,r})`, `harbourScene()`, `ceremonyScene()`, `gossipCorner({text,pose})`
- **Paper and wood:** `woodSign({w,h,ropes})`, `scroll({w,h})`, `note({w,h,tone,pin})`, `ribbon({w,h,color})`, `speech({w,h,tail:[x,y]})` tail in the bubble's own units, may lie outside; `islandSign({island,of,value})`, `daySign({day})`, `titleLogo()`
- **Prizes:** `award(key)` with titles in `AWARDS`; `admiralHat()`, `throne()`, `bunting({w,sag,players})`
- **Phone:** `phonePage({w,h})`, `phoneMap({w,h})`, `phoneSpotRect(n,w,h)`, `tabIcon(name)` map bottles holes; `peekCard({open})`, `lookUp({player})`
- **Helpers:** lists `POSES`, `MOODS`, `FEATURES`, `PHONE_ROWS`; `mix`, `rng`, `lettering`, `wrap`, `fitSize`, `MOTION`
