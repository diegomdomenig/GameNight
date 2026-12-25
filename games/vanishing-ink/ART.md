# Vanishing Ink: art

**One sentence:** a merchant's walnut counter by lamplight at midnight, where everybody's paperwork looks perfect and half of it is about to disappear.

## Look
| Hex | For |
|---|---|
| `#24140C` `#3B2417` `#5A3822` | walnut: shade, body, lit. Every background |
| `#F2C879` lamp, `#FFC06A` glow | pools of light only, never flat fills |
| `#F1E2BF` `#FBF1D8` `#D9C08C` | parchment: body, lit, shaded edge. Anything you read sits on this |
| `#2B1D14` ink, `#6E675E` pencil | all text and outlines; pencil for unsigned offers |
| `#9E3B2C` brick | wax seals, card backs, ribbons, "done" marks |
| `#C9973A` `#F3D58A` `#7A5414` | brass: body, lit, shade. Coins, plates, scales |
| `#E8B84A` gold | real ink, selection, the winner |
| `#E0342B` red | **only** a promise made twice, or a fake |
| silk `#1F7A8C`, tea `#5B8C3A`, spice `#D9772B`, amber `#E0A820`, wine `#6B3A6E` | the goods and their ribbons (light, dark and pale tones in `GOODS`) |

**Lettering** (`FONT`): `serif` Hoefler Text Bold for names and calls; `text` Baskerville for sentences; `caps` Copperplate Bold for goods, tags and phone buttons; `num` Baskerville Bold for every number (lining figures; Hoefler's old 1 looks like an I). Signatures: one hand per seat (Snell Roundhand, SignPainter, Bradley Hand, Apple Chancery). All end in Georgia / Noto Serif / cursive for Android. Table: nothing under 18 px, calls 36, coin totals 47.
**Line and light.** Warm ink outline, about 2 px in a 100 px picture, round joins, thinner inside. Lamp is upper left: highlight on the upper left, darker flat shape on the right, soft shadow down and right. Three or four tones per object. Materials: oiled walnut, laid paper with torn edges and fibres, dark green leather with stitching, brass, wax, glass.

## Table, 1440 x 848
Put `tableTop()` or `countingHouse()` full size at the back (they fill with `slice`). Lay everything else in one 1440 x 848 layer, scaled to fit and centred. Order: background, `seatMat` x4, contracts, one svg of `ribbon`s, cards, then signs.
- **Mats** 440 wide at (14,12) (986,12) (986,612) (14,612), seats 0 to 3. Cards 82 wide, 86 apart, at `MAT.cards(side)`. More than 5: overlap to fit 426. The brass dish **is** the score, the crown on the wax seal marks the leader, the red tick means "done".
- **Contract centres** (264 x 172): 1 (720,98), 2 (1294,424), 3 (720,750), 4 (146,424), 5 (566,424), 6 (874,424). Compact twist card at (595,200). The call is a `promptSlip` about 560 wide at (440,560); news uses the same slip for 4 s.

| Phase | Scene |
|---|---|
| patron | `countingHouse`, four `envelope`s on the counter (220 wide, from x 260, 236 apart, y 430), `titleSign` over the window, slip at y 720. Wax drops on an envelope when its owner is ready |
| deal | `tableTop`; large `twistCard` 560 wide turns over in the middle (`twistBack` first), shrinks to its place, then cards fly from it to the mats. Round 4: `banner` |
| bargain, last | as above. `placeSlot` when empty, `contract` when offered or signed. In last: `placeSlot closed`, dim the others, `banner` for the line |
| candle, show | `nightVeil` with a hole per contract (r 210), contracts `lit`, numbered tags on, slip "Who is lying?" with sub. In show: one hole, the contract grows to about 560 wide at (440,150), `testCandle`s stand at its lower edge below the signature, never on the name; then `stamp` |
| reveal | one hole (720,380,420); contract 560 wide; caption slip at y 580; cards and coins fly to the mats, or `dustPuff` |
| market | `tableTop`; cards close up into sets on the mats, "3 tea = 6" on small slips; `ledger` 620 wide in the middle for the sums |
| swindle | `countingHouse dark:.35`, `frame` with the contract inside, signature fading again |
| unmask | `countingHouse`, big open `envelope` in the middle, the four totals as slips on the counter, reordering |
| end | `countingHouse`, winner's name plate inside `laurel`, `medal`s either side. Keep the bottom 84 px free |

## Phone
`phoneDesk()` behind, parchment sheets on top, `body` text Baskerville 17+. Goods cards 62 wide in the builder, 82 when read. Tiles use `dealPicture(tile)`. The two `inkBottle()`s are the same drawing: never tint, mirror or label one unless the button is held. Selected = lifted 8 px plus gold rim. Waiting = `waitScene()`.

## Motion
Cards slide 380 ms `cubic-bezier(.2,.8,.3,1)`, overshoot 4 px, 70 ms apart. Contract placed: drops from 1.08 to 1 in 260 ms, then `write` signatures, then the seal stamps. Refused: crumples to .6, turns 12 degrees, gone in 300 ms. Coins fly one by one, 60 ms apart, on an arc. Twist card: flip on Y, 600 ms. **Real:** the name warms to gold, letters hop. **Fades:** letters lift off left to right as specks. **Burnt fake:** browns, letters curl, then swap to `tornContract` which rips by itself. **Twice:** ribbon pulses every 1.6 s with marching dashes. One thing at a time. Reduced motion is handled in `motionCSS`; use fades for your own moves.

## art.js
`installMotion(root)` once per screen. Each function returns an `<svg>` unless noted. **Common options:** `size` (width in px; leave out to size by CSS), `class`, `title` (spoken label), `x,y` (when nested in an svg). Move the HTML element, not the inner svg. `player` = `{seat,name,color,shape}`.

| Export | Draws and options |
|---|---|
| `PALETTE GOODS GOOD_IDS PATRONS TWISTS EMBLEMS ICONS FONT CONTRACT MAT` | data: colours, names, positions |
| `goodIcon(good)` | the good alone, 100x100 |
| `goodCard(good,{state,tag})` | 100x140; state `normal selected promised twice dim` |
| `cardBack()` | back, 100x140 |
| `patronPortrait(good)` `patronCard(good)` | bust 120x140; card 240x330 |
| `envelope({player,state,good})` | 260x190; `unsealed sealed open` (open is 260x330 and needs good) |
| `emblem(kind,{color})` `waxSeal(kind,{color})` | ship key lantern owl or seat number |
| `coin({label})` `coinPile(n)` `purse()` | label = number on it; pile shows up to 20 |
| `vial({full})` `vialRow(n)` | vanishing ink; n vials |
| `inkBottle()` `quill()` `pencil()` | writing things |
| `candle({burn,lit})` `testCandle(name,{player,lit})` `flame()` | burn 1 to 0 is a timer |
| `contract({state,left,right,place,from,waiting,seed})` | 264x172; state `offered signed lit dim`; side `{player,cards,coins,sig,twice,tag}` |
| `fromPlace(place,players,{state,size,sig})` | returns the options for `contract` from a table view place |
| `tornContract(same,{still})` | rips when added; `still:true` shows it already torn |
| `placeSlot({a,b,closed})` | empty place, a and b are players |
| `parchment(w,h,{seed,tone,rough})` | blank paper |
| `signature(name,{hand,width,height,state,seed})` | a `<g>`; `pencil ink write gold fade burn gone`. `signatureArt` = same as svg |
| `setSignature(g,state)` | changes one on screen: `contractEl.querySelector('.vi-sig-left')` or `-right` |
| `ribbon(from,to,{good,state,bend,vertical,tag,tagAt})` | a `<g>` for your svg; good or `'coin'`; `pencil signed twice` |
| `twiceSign()` `waxTag(n)` `stamp(text,{color})` | PROMISED TWICE; number tag; "Real!" / "Fake!" |
| `seatMat({player,coins,vials,side,done,leader,dim})` | 440x224; `.vi-coins-num` is the number, for rolling |
| `twistCard(id,{good,text,compact,pays})` `twistIcon(id,{good})` `twistBack()` | ids as in the view |
| `promptSlip(text,{width,sub,big})` `banner(text,{width,color})` | the call; silk ribbon |
| `ledger({title})` `frame({width,height,title})` | account book 620x380; gilt frame, opening 44 px in |
| `laurel()` `medal(kind)` `dustPuff()` | medal `trust` or `shameless` |
| `prop(name,{tilt})` | `scales bales lamp crate waxkit inkwell` |
| `tableTop({night,bare})` `countingHouse({dark,bare})` | full backgrounds, 1440x848 |
| `nightVeil([{x,y,r}],{depth})` | darkness with pools of light |
| `titleSign()` | the title on parchment, 620x210 |
| `phoneDesk()` `waitScene(kind)` `dealPicture(tile)` | kinds `watch tea ledger trust`; tiles `write answer waiting look signed closed` |
| `icon(name,{color,color2})` | `agree refuse change back ink secrets hidden done candle trust lock next minus plus tick cross` |
| `wrapText(text,width,size,font,weight)` | lines of text for svg |
| `motionCSS installMotion(root)` | animations |
