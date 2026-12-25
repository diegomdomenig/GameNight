# Art direction: The Cathedral of Saint Nobody

An illuminated manuscript page drawn by a monk with a sense of humour. The table is the open page. The picture in its gold frame is the building site, and the margins hold everything a player needs to know. The tower, the crane and the goat may cross the frame; that is the joke of the period.

## Rules of the hand

- **Line:** dark ink `#2B2118`, 2 to 4 px, round ends. Straight edges wander by a pixel or two from a fixed seed, so nothing shimmers when redrawn. Never use pure black, CSS borders or `border-radius` for anything inside the world.
- **Light:** always from the upper left. Highlight on the left, a flat darker shape and short diagonal pen strokes on the right, a soft flat shadow down and to the right.
- **Colour is flat.** Gradients are allowed only for candles, lanterns and the miracle.
- **Gold** means holy or expensive: frames, coins, halos, chosen things.
- **A joke in every object**, small and never explained. Do not caption them.

| Name in `C` | Hex | For |
|---|---|---|
| `parch` `parchHi` `parchDk` `parchSh` | `#F1E4C6` `#FBF3DD` `#D8C49A` `#B99F70` | page; sheets and signs; labels; stains and thin rules |
| `ink` | `#2B2118` | all lines and all text on parchment |
| `ultra` `ultraHi` | `#24477F` `#4F7ABB` | roofs, frame, calm headings |
| `verm` `vermHi` | `#C23B22` `#E4714F` | headline ribbon, rubrics, anything urgent |
| `moss` `mossHi`, `plum` `plumHi` | `#5E7A3A` `#8FA95C`, `#7A3B69` `#A8668F` | leaves and hills; church cloth, bishop |
| `gold` `goldHi` `goldDk` | `#D9A441` `#F8DF97` `#9C6A1E` | gold leaf, its shine, its edge |
| `stone` `stoneHi` `stoneDk`, `wood` `woodHi` `woodDk` | see `art.js` | building and carpentry |
| `night` `nightHi` | `#1C2340` `#39426E` | inquest, broken panes |
| `green` + plus, `red` + minus | `#3F7D3A`, `#B3261E` | a patron's own marks only, always with the sign |
| `sand` `sandDk` | `#E5C67F` `#C39B4E` | sand, and nothing else |

Seat colours: pass `players[i].color`; `art.js` grinds it to pigment with `pigment()`. Always show the kit's `token()` as well. The hare, fox, owl and boar (seats 0 to 3) and the key, rose, fish and moon are extras, not identity.

**Lettering.** `DISPLAY` = Luminari, 'Iowan Old Style', Palatino, Georgia, serif, always weight 400: headings, names, big numbers, short lines. `BODY` = 'Iowan Old Style', Palatino, Georgia, serif, weight 600 to 700: sentences and anything over two lines. Android falls back to its own serif, so leave 15% spare width. Table: sentences 24 px or more, headlines 31, key results 64. Phone: question 28, buttons 22, small print 16. On long texts open with `dropCap()`.

## The table, 1440 x 848

Draw one `<svg viewBox="0 0 1440 848">` over the whole stage with parchment `#F1E4C6` behind it; `LAYOUT` holds every position. Leave the bottom 84 px free of facts in `portrait`, where the shell's result bar lies.

| Phase | Picture | Where facts and prompts live |
|---|---|---|
| always in a round | `page({time})`, `cathedralG` at `LAYOUT.tower`, `crane` | headline `ribbon` across the top; left margin `roundPlate`, `crackMeter`, then candle or cart text; right margin four `plaque`s |
| patron | `page({plain:true})`, four `patron(0,{hooded:true, lantern})` in a row, `w` about 250, each with token and name below | ribbon "Meet your patron. Privately." |
| teach | three `sheet`s with `vignette('haggle' / 'build' / 'sacks')`, one sentence each | four `lamp`s with names below |
| round, haggle | four `offerSign`s from the crane at `LAYOUT.signs`; `bribeScroll`s stacked under each | `candle({level})` in `LAYOUT.leftFoot` |
| build | same; scrolls `state:'sealed'`, master's plaque `spotlight` | ribbon says who decides |
| storey | chosen signs go gold, others `dim`; the new storey swings in | its full name on a `ribbon` 620 to 760 wide in the action area |
| sacks, reveal | signs gone; `cart` at `LAYOUT.cart` | big line on a `scroll` in `LAYOUT.action`, 64 px number |
| miracle | `miracle({...LAYOUT.picture, vw:838, vh:816})` under the cart and scroll; its rays escape the frame on purpose | same scroll |
| collapse, rubble | `debris`, `dust`, `rubble` at the foot of the tower; for the choice, `storey()` enlarged to `w:520` | ribbon names who decides |
| inspect to announce | `lantern` beside one `sack`; then a large `scroll` with the quote | plaque `note` keeps the last announcement |
| inquest, talk, vote, verdict | `courtroom()`, `builder`s in `LAYOUT.court.docks` with a name `ribbon` | evidence, `ballot`s, `ledger`, `stamp` on `LAYOUT.court.table` |
| payday | `page({time:1, picture:{x:400,y:16,w:640,h:816}, plot:720, foot:false})`, `cathedralG({spire:true, scaffold:false, tags:false, glow:[kind]})` at 720,776 | two players in each margin: `patron`, `purse`, `coinStack`, running total; `whimCard` low in the picture |
| portrait | `cathedral({engraved:true, spire:true, scaffold:false})` on a `sheet`, winner as `builder({halo:true})` | eight-column chronicle beside it |

`time` = (round - 1) / 7: dawn, noon, evening.

## The phone

A candle-lit note under the table: `phoneGround({color})` over the whole screen (it stretches), parchment text `#F1E4C6`, the seat colour only as the thin border. Buttons are parchment `sheet`-like slips with ink text, at least 56 px high, pressed state 2 px down. The patron is a real card (`patronCard`) that turns over to `cardBack`. The two sack buttons carry the same `sack({state:'sealed'})`; **never** use the mortar or sand sack on a phone before an answer is in. When there is nothing to do, one `vignette` and one line.

## Motion

Ease `cubic-bezier(.2,.8,.2,1)` unless said. With reduced motion, cut to the end state.

- **Signs** drop from the jib, 450 ms each, 120 ms apart, then swing 3, -2, 1 degrees about their hooks. **Scrolls** unroll from the left in 260 ms (scaleX); withdrawn ones become `curled` and fade. **Coins** fly on an arc, 500 ms, 70 ms apart.
- **Storey:** swings in 700 ms, hangs a breath, drops 180 ms ease-in, 6 px squash, `dust` puffs outwards. The ribbon opens after the thud.
- **Lean:** `.csn-lean` and `.csn-shift` move over 800 ms. New `.csn-crack` groups appear one by one, 120 ms. Turn `.csn-wheel` slowly while anything hangs from the crane; `.csn-flame` flickers by scaleY .92 to 1.06.
- **Sacks:** land with a 5 px bounce. Reveal: cloth down, three quick shoves of the cart, cloth off, then one sack every 1.3 s.
- **Collapse:** sway twice, one second of nothing while the goat looks down (`worried:true`), then the top storey turns 35 degrees and slides, eight `debris` fall on different arcs, `dust` covers the foot, clears on a larger `rubble`, and the pigeon lands last.
- **Miracle:** rays turn 4 degrees over 5 s, the hand comes down 40 px, sparks twinkle, two panes mend from `is-broken`.
- **Verdict:** ballots flip together (scaleX 1, 0, 1 in 420 ms), `manicule`s slide in to the accused, sand pours in round by round, the `stamp` falls from scale 1.8 in 160 ms and the book jumps 4 px.
- **Payday:** hood lifts off upwards, each loved ornament gets `glow` for 500 ms and drops its coin into the owner's stack.

## `art.js`

`import { ... } from '/games/the-cathedral-of-saint-nobody/art.js'`. Every drawing returns a fresh `<svg>` for HTML or for nesting inside another SVG. **All take** `x`, `y` (when nested), `size` or `w` (width; height follows), `h` (height instead), `cls`, `title` (spoken label; otherwise hidden from readers). Leave the size out to let CSS decide. To move a nested drawing, wrap it in a `<g>` and transform that. State appears as class `is-<state>`.

**Data:** `C`, `DISPLAY`, `BODY`, `KINDS`, `LAYOUT`, `WALLS`, `BUILDERS`, `PATRONS` (index = SPEC order minus 1), `STOREY_H`, `storeyWidth(i)`, `lean(cracks)`, `mix(a,b,t)`, `pigment(color)`, `wrap(text, chars)`, `fromView(view.storeys)`.

| Drawing | Options (native size) |
|---|---|
| `ornament(kind)` | `state` glow, ghost, worried; `mark` love, loathe (100 x 100) |
| `mark('love' or 'loathe')`, `burst()` | 40, 100 |
| `cathedralG({storeys})` returns a `<g>`, origin at the middle of its foot | `cracks`, `dir` 1 or -1, `spire`, `scaffold`, `tags`, `glow:[kinds]`, `worried`. Storeys: `fromView(view.storeys)`, or `{a,b,lost:'a'/'b'/'ab',sand,name,wall,mid}` bottom first |
| `cathedral({storeys})` | the same as an `<svg>`, plus `engraved` (420 wide) |
| `storey({index,a,b})`, `storeyG` | one storey: `lost`, `sand`, `cracks`, `wall`, `width`, `name` with `label:true` for a ribbon; bays are `.csn-bay-a`, `.csn-bay-b` |
| `spireG(width)`, `crane({hooks})` | 460 x 690, put at `LAYOUT.crane` |
| `offerSign(kind)` | `chosen`, `dim`, `mark`, `chain` px (190 x 142) |
| `bribeScroll({player,amount})` | `state` open, sealed, paid, curled (190 x 42) |
| `coin({value})`, `coinStack(n)`, `purse({open,empty})` | `sign:'-'` for a dull coin |
| `sack({state})` | sealed, opening, mortar, sand; `leaking` (100 x 116) |
| `cart({sacks:[null or state, x4]})` | `cloth` (420 x 220) |
| `crackMeter({cracks,total})`, `roundPlate({round,total})` | 232 x 452, 232 x 72; panes `.csn-pane[data-k]` |
| `plaque({player})` | `master`, `done` true, false or null, `note` text, `mood`, `spotlight` (268 x 196) |
| `builder(seat)` | `mood` calm, smug, worried, happy, angry; `color`, `master`, `halo`, `frame:false` (120 x 150) |
| `patron(i)` | `hooded`, `lantern` true or false (200 x 230) |
| `patronCard(i,{name,love:[2],loathe,line,whim})`, `cardBack()` | the numbers `lovePay`, `loatheCost`, `whimPay` from `rules` (330 x 470) |
| `whimCard(i,{text,paid})` | `paid` null, true, false; `whimPay` (460 x 220) |
| `bishop({mood})` | bored, angry, shocked, pleased |
| `candle({level})`, `lantern({lit})`, `lamp({lit})` | level 1 to 0 |
| `emblem(seat,{color})`, `masterHat()` (`masterHatG()` as a bare group), `waxSeal({color,emblem})`, `trowel()`, `gavel()`, `pigeon()`, `goatHead()` | small props |
| `manicule({dir,color})` | right, left, up, down (120 x 70) |
| `ballot({open,player})`, `stamp('guilty' / 'wrongful' / 'tied')` | 130 x 96, 420 wide |
| `ledger({players,rounds:[{round,sand:[4 bools]}],shown})` | cells `.csn-cell[data-round]` (1040 x 330) |
| `pile('sand' / 'mortar')`, `debris(0 to 7)`, `rubble({level 1 to 4})`, `dust()`, `miracle({vw,vh})` | effects |
| `ribbon({text,w,color,ink})`, `scroll({vw,vh,text})`, `sheet({vw,vh,tone,pins})`, `dropCap(letter,{color})` | `vw`, `vh` are the real shape in px |
| `page({time,night,picture,plot,plain,foot})`, `courtroom({mood})`, `parchment(w,h)` as `<g>` | 1440 x 848 |
| `landscape({vw,vh,time,night,ground,plot,noClouds})`, `sun`, `moon`, `vine({vh,seed})`, `snail({lance,telescope,hat})`, `joust()` | scenery |
| `phoneGround({color})` | stretches to any phone |
| `vignette(name)` | haggle, build, sacks, inquest, sealed, watch, important, needy (`seat`, `color`), standback, breathe, accuse, disappointed, emptypurse (256 x 176) |

## Added in the polish round

`miniature(name)` (300 x 250): any `vignette` inside a gold arch with patterned cloth behind it, for phones that only wait. It also knows `deal` (`kind`, `amount`), `gain` and `loss` (`text`, such as `+3`). On the phone the top vines (`.csn-vine-top`) are hidden whenever a question stands there. On the table, the word SAND is vermilion and the word MORTAR ultramarine, wherever somebody says it.
