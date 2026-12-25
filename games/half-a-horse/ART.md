# Half a Horse: art direction

A Victorian toy theatre in cut paper. Every object is a printed sheet cut out with clumsy scissors: ink outline, cream margin, hard offset shadow, engraved hatching in the shade. Things hang from strings and ropes or slide in from behind the pillars. Nothing floats, glows softly or has a rounded white panel. Do not draw new shapes in the screens: ask `art.js`.

**Light** falls from the upper left (a gas lamp). Highlight on the top left edge, hatched shade on the lower right, shadow down and to the right. **Line**: ink `#1D1A26`, 1.6 to 2 units, slightly faceted, never perfectly straight.

## Palette (`C` in art.js)
| Hex | Use |
|---|---|
| `#7A1E2B` oxblood, `#4A101B` deep, `#A23340` light | Curtain, headings on paper, main sign |
| `#1D1A26` ink | Lines, body text, title cards |
| `#F6E9CF` paper, `#DCC69C` shade, `#9C8258` edge | Labels, plaques, cards, margins |
| `#F4C95D` gold, `#B9832B` deep, `#D9A23C` brass | Bulbs, chosen items, prizes, fittings |
| `#1F5C5A` teal, `#123B3E` deep, `#4F938A` light | Scenery, phone wallpaper, name bands |
| `#D8402F` tomato | Only tomatoes and warnings (over the seam, being mended, weakened) |
| `#4B7A3A` leaf | Safe, holds, confirmed |
| Seats 0 to 3: `#E4604F` `#3F97D8` `#F2BE32` `#4FB368` | Boots, hats, plaques |

**Seat colours follow the shell's tokens (red circle, blue square, yellow triangle, green diamond), not the marigold, teal, violet and sky in the SPEC**, so the header and the table never disagree about who is who. Hats stay as the SPEC says: 0 top hat, 1 bonnet, 2 bowler, 3 beret. The seat's shape is printed on every hat and boot. Beast colours are in `BEASTS`.

## Lettering
Titles, numbers, names, on table and phone: `TITLE_FONT` = Rockwell, American Typewriter, Rockwell Nova, Rokkitt, Georgia, serif; weight 700, body 500. Captions are the same face in italic on ink. Phone buttons and help text: `-apple-system, "Segoe UI", Roboto, sans-serif`. The game title is hand-cut lettering: use `title()`, never type it. Table text at least 20px at 1440 wide, key numbers 36px or more. Names shrink to fit by themselves.

## Composing the table
Put everything except the backdrop in one 1440x848 box, scaled to fit (`min(w/1440, h/848)`) and centred; let `backdrop` and `curtains` fill the whole stage behind it, so wider windows gain scenery, not gaps. Coordinates below are in that box. Keep the bottom 84px clear of anything vital once `over` is set.

| Phase | Picture |
|---|---|
| INTRO | `curtains` closed, `proscenium` over them, `introScene({step})` at 900 wide, x 270 y 100, its words on a `sign` underneath at y 640. Ready count on the sign |
| SCENE_CARD, HAGGLE, NOTES, ORDERS | `backdrop({scene:'wardrobe'})`. `twistBar` at 130,-4. Six `wardrobeUnit` at x = 42 + 226i, y 170 (hooks on the rail). Four `plaque` at x 14, 316, 828, 1130, y 660. Centre prop, 180 wide, at 630,604: `candle`, `stageDoor` or `dressingDoor`. The short prompt is a `sign` (about 420x56) at y 598, or beside the prop |
| SCENE_CARD | As above, with `twistCard({ropes:true})` dropping to the middle at 340 wide, then flying to the bar |
| Silent Film | Same, `backdrop({sepia:true})` and a teal `sign` reading SHH |
| CURTAIN | `backdrop` cycling heath, castle, sea, forest by scene; beasts with boots on the boards near y 700; `proscenium` in front of them; `curtains` above the backdrop and under the proscenium. One beast 560 wide, two beasts 480 each. `nameRibbon` above each half, `tapeMeasure` over the beast being tested, `captionCard` at y 110 to 190, `topBilling` lowered from the top. Compact `plaque` on the apron at x = 90 + 318i, y 758: tomatoes fly from here |
| TALLY | `wardrobe` backdrop darkened, `sheet({variant:'ledger', ropes:60})` 1100x400 at the top, one row per player: hat, name, `chip`s, total. Six `wardrobeUnit` lower down at 0.62 scale with `seamDelta`, `fameDelta` |
| CURTAIN_CALL | `finale` backdrop, six beasts at 230 wide in line at y 440, `icon fame` and number above, `bulb`s climbing, `prize` rosettes |
| PATRONS | `finale` backdrop, four `patronFrame` 280 wide in a row at y 190, sentence on a `sign` below |
| PROGRAMME | `finale` backdrop, winner's `beast` left, `sheet({variant:'playbill'})` right with scores, `honour` rosettes along its foot |

## Phone
`phoneBackdrop` fills the screen under a small valance (leave the top 48px). `dressing` for choices, `curtain` for locked, `stage` for "Look up!". Question on paper at the top. Costumes: three `costumeCard` side by side, 108 wide at 360. Struts: five buttons, `strutIcon` with a large number under it. Notes: `noteCard`. Tomatoes: `tomato` and `beastCameo` 56 wide. Resting pictures: `innocent` after posting, `lookUp` during reveals, `icon lock` when locked. Chosen things turn gold and lift 6px; never colour alone, add `icon check`.

## Motion
Insert `h('style', artCSS)` once. Classes to add on a wrapper: `is-walking` (set `--step` from .6s for strut 1 to .22s for strut 5), `is-straining`, `is-bowing`, `is-swinging` (costume on the rail); `is-open` on the curtains. Keep the same element and change the class, otherwise nothing animates.
- **Paper** slides on sticks: 500 to 700ms, ease-out, stops with a 2 degree wobble. **Hanging things** drop, overshoot 10px, swing once. **Cards** flip in 350ms about the vertical axis.
- **Curtain** 1.5s. **Lone half** walks on alone, stops, holds 1.5s, then its caption drops.
- **Tomato** flies an arc from its plaque in 600ms, spinning; swap to `state:'splat'`, shake the beast 200ms, pop 2 stitches (raise `popped`).
- **Strain**: one strut point every 350ms, raise `strained` and the tape's `total` together, each a little slower near the seam; hold 700ms before the result.
- **Holds**: the seam springs back, then `is-bowing`. **Rips**: swap to `state:'ripped'`, throw `.hh-move-rear` and `.hh-move-front` apart from the middle in 400ms with an overshoot (wrap them, they already carry a transform).
- **Top Billing** drops unlit, 400ms pause, lights. **Patrons**: slide the covered frame's cloth away by cross-fading to `covered:false` over 500ms, then stamp the +5.
- Reduced motion: artCSS stops its loops; use plain fades and slides.

## Exports in art.js
Every drawing takes one options object and returns an `<svg>` with a viewBox. Common options: `size` (width in px; without it, natural size), `label`. `kind` is a beast name in any case. `player` is `{seat,name}`; `seat` alone also works where no name is shown.

| Export | Options (natural size) |
|---|---|
| `actor` | `seat, mood`: idle sly happy startled glum whistle (160x182) |
| `hat` | `seat` |
| `beast` | `kind, rear, front` (players or seats; leave out for an empty costume), `struts:[rear,front]`, `state:'whole'/'ripped'`, `seam, tonight, popped, strained`, `ground:false` (496x420, ripped 736x420) |
| `half` | `kind, part:'rear'/'front', player, strut, open:'loose'/'torn'/null, showActor, mood` (about 325x420) |
| `seamPanel` | `kind, seam, tonight, popped, strained` (60x210) |
| `beastHead`, `beastCameo` | `kind`; cameo also `picked, back` (cameo 204x208) |
| `tomato` | `state`: fresh overripe splat empty |
| `envelope` | `open` (180x116) |
| `moth`, `star`, `bulb` | star `color`; bulb `lit` |
| `strutIcon` | `n` 1 to 5, `seat` or `player`, `cloth, ground:false` (240x160) |
| `stitchRow` | `seam, tonight` (220x44) |
| `icon` | `name`: applause fame seam eye lock check barred candle talk rear up |
| `candle` | `left` 1 to 0, `lit` (200x260) |
| `stageDoor`, `dressingDoor` | `posted` 0 to 4; `locked` 0 to 4 (220x280) |
| `twistCard` | `id, kind` (Director's Pet), `text, back, ropes` (372x500, ropes add 120) |
| `vignette` | `id, kind` (284x224) |
| `twistBar` | `scene, twist, next, kind, text`; `next:null` hides the ticket (1180x164) |
| `wardrobeUnit` | `kind, owners:[p,p], seam, tonight, fame, mending, pet, moth, chosen, seamDelta, fameDelta` (226x436; one bulb per 3 fame) |
| `plaque` | `player, applause, tomatoes, leader, lowest, mood, gain, compact` (298x188, compact 306x92) |
| `tapeMeasure` | `total, seam` (440x116) |
| `topBilling` | `lit, points` (440x186) |
| `captionCard` | `text, width` (640x92) |
| `nameRibbon` | `player, strut` (220x58) |
| `chip` | `text, tone`: paper gold good bad, or `player`; `width` |
| `sign` | `width, height, tone`: paper oxblood teal wood ink gold; `kicker, title, text, titleSize, textSize, ropes` (px), `nudge` lifts the words |
| `sheet` | `variant`: ledger playbill note; `width, height, line, ropes` |
| `patronFrame` | `kind, covered, amount, player` (280x372) |
| `honour` | `id`: poison rear solo ripper marksman showoff; also the keys in VIEWS.md (alone, ripped, strutted) and full names; `nameplate:false` (170x176) |
| `asleep` | `player`: "Ben's phone is asleep", for a corner in any phase (330x112) |
| `prize` | `place` 1 or 2 (150x170) |
| `introScene` | `step` 1 to 7 (784x446) |
| `backdrop` | `scene`: heath castle sea forest finale wardrobe; `sepia`; for finale `focus`: x of the sun and its rays (720; the table puts it behind the winner), negative leaves the sun out (1440x848, fills by cropping) |
| `flash` | `tone` (760x460): jagged paper flash behind a rip |
| `proscenium` | `crest`: text or false; `apron:false, lights:false` (1440x848) |
| `curtains` | `open` (1440x848) |
| `spotlight` | `width` (420x848) |
| `title` | `variant`: stack line; `hang` (string length) |
| `phoneBackdrop` | `variant`: dressing curtain stage; `sepia` (390x844, fills from the top) |
| `costumeCard` | `kind, partner, seam, tonight, picked, mending` (170x236) |
| `noteCard` | `from` or `to` (player), `kind, you, me` (356x132) |
| `lookUp`, `innocent` | innocent `player` or `seat` |
| `cover` | the box art; `cover.svg` is this drawing saved |

Values: `C, SEATS, BEASTS, BEAST_KEYS, SCENE_NAMES, TWISTS` (id to name and line), `TITLE_FONT, HAND_FONT, artCSS`. Helpers: `twistKey(name)`, `honourKey(name)`, `mix(a,b,t)`. Twist ids: royal damp love union silent star critics starch overripe fruit pity benefit mumbling pet, plus `opening` (scene 1, no twist) and `finale` (Next: Curtain Call; `call` works too). A twist may be given by id or by its printed name.

Secrecy: `wardrobeUnit({chosen})`, `nameRibbon` and `beast` with seats reveal orders, so use them only from CURTAIN on. `hat({seat})` on a `costumeCard` is the partner, never a hint that they agreed.
