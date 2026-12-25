# Mind the Chandelier: art direction

A 1920s Art Deco poster. A colossal crystal chandelier glitters over the auction room of a house that can no longer pay its bills. Airbrushed planes, stepped corners, fans and sunbursts. **Never** outlines, paper grain, cut-out edges, curtains or toy-theatre flats. `art.js` replaces the SPEC's cut-paper style completely; the SPEC's seat colours are replaced by `players[i].color`.

## Palette (`C` in art.js)
| Colour | Hex | For |
|---|---|---|
| ink / night | `#081614` / `#0B2421` | text on champagne, lacquer, the dark between things |
| emeraldDeep / emerald / emeraldLight | `#0E3A34` / `#15564B` / `#2E8A76` | the room, felt, quiet panels |
| champagne / champagneLight / champagneShade | `#F3E2BA` / `#FFF6DE` / `#D3B983` | text on dark, letters, paper |
| gold / goldLight / goldDeep | `#D6A650` / `#FFE7A6` / `#7F5522` | rims, rules, ornaments, numbers |
| coral / coralLight / coralDeep | `#EE6B4D` / `#FFAE8C` / `#A6382B` | the one loud accent: the runner, the main button, the thing to press or look at now |
| flame | `#FFD27A` | candlelight and glows |

Seat colours appear only on gallery trim, crests, seals, ledgers and costumes, always with the crest and the seat's shape.

## Lettering
- **Display**: `lettering({text})`, `stamp()`, `title()`, `priceTag()`: our own fat-and-thin deco capitals, drawn as paths, identical on every device. One to three words, never sentences. Capitals 26px or taller.
- **Headings and signs**: `FONT.title` (Futura, then Century Gothic, Avenir Next, Trebuchet MS, sans-serif), 600 to 700, capitals, `letter-spacing: .08em`. Table signs 28 to 34px.
- **Reading**: `FONT.text` (Gill Sans, then Avenir Next, Optima, Segoe UI, Roboto, sans-serif). Table 20px or more, phone 17px or more. Champagne on lacquer or ink on champagne; never gold text below 24px, never white on coral below 20px (use ink).

## Materials, light, line
Lacquer, brass, alabaster, velvet, crystal. Light falls from the **upper left**: bright left plane, a crisp edge, deep right plane, a thin reflected rim on the far right, and a long shadow to the lower right. No outlines: shapes meet in a change of tone; thin gold rules only on furniture. Boxes are always `panel()` (stepped corners): no `border-radius`, no blurred white cards, no drop-shadowed rectangles.

## The table, 1440 x 848 (`LAYOUT` holds the numbers)
Scale one 1440 x 848 layer to cover the stage. Order from back to front: `room`, four `gallery`, `chandelier`, `pedestal` + pieces, `auctioneer`, signs, `lighting`, effects, then anything that must stay bright above the lighting.
- **Always**: four galleries in the corners, clockwise from seat 0 at top left. In each: `crest` (52px wide) at (18, 9), name 26px and estate 18px on the lacquer header, pieces standing on the glass shelves at y 226 and 374 (x 30, 148, 266; piece size 98, top = shelf - 125). From 7 pieces: size 72, up to 5 a shelf. `priceTag` (44px) at the foot of each piece. Prompts live on one `panel({w:592,h:92,tone:'lacquer',fan:true})` at `LAYOUT.sign`. `roundLamps` (120px) and `candle` stand on the dais beside the columns.
- **Round deal**: four `cloth` in a row on the dais (x 510 to 930, size 130). Each cloth flies up and off, 200 ms apart; the piece and its price remain.
- **Pitch, bid, tie**: `auctioneer` left of the dais (`LAYOUT.auctioneer`), the lot on its pedestal at `LAYOUT.easel`, four lots as small panels in `LAYOUT.lots`. Bidders are three `envelope` to the right of the pedestal, open while deciding, `sealed` when locked.
- **Sold**: auctioneer `hammer`, `stamp({word:'SOLD'})`, lighting `warm`; the piece flies to its shelf.
- **Truth**: lighting `spot` and a `portrait` of the buyer (300px, mood always `calm`: the picture must not hint).
- **Insure**: four `ledger` in the centre, `writing` until locked, then `signed`. **Nominate**: pieces take turns to glow; locked players get a `seal` on their gallery header. **Draw**: `pin` drops onto pieces; a small `candle` hops between tied pieces.
- **Question, ropes**: the chandelier drops to `chandelier.yLow`, the two pieces stand at `LAYOUT.threatened`, a tasselled `rope` hangs beside each, lighting `two` (or `spot` at the piece being discussed). Raise `fray` as voters lock: one step per locked voter.
- **Fall and wreckage**: lighting `flash` for 180 ms, then `chandelierWreck` (or for a double fall both `half` chandeliers swing apart), `wreck` in place of the piece, `stamp`, then `policy`, then `coin`s fly to galleries.
- **Round end**: `broom` and `mouse`. **Valuation**: pieces walk past the gavel one by one. **Results**: winner's `portrait` (`smug`), the others `glum` or `shock`, `coinStack` columns. Keep the bottom 84px free of facts.

## The phone
`phoneBackground` fills the screen (`position:absolute; width:100%; height:100%`). One question at the top in champagne Futura capitals, then the choice, then one coral `panel` button 56px tall at the thumb. Private facts sit on a `panel({tone:'champagne'})`, like a note in a programme. Secrets show only while held, under the `eye` icon; `letter()` uses the same card, ink and box for GENUINE and FORGERY: do not add colour, sound or motion to it. Pieces are chosen from `card()`s. Nothing to do: a `vignette` and one line.

## Motion
Ease `cubic-bezier(.2,.8,.2,1)`; drops use `cubic-bezier(.5,0,.9,.4)` and one small bounce. With reduced motion, cross-fade.
| Thing | Motion |
|---|---|
| Chandelier | sways around its top centre, 1.2 degrees over 5 s; 2.5 when questioned; 4 over 2.6 s in ropes. Fall: 1.5 s dead still, drop 260 ms, shake the table 8px for 300 ms |
| Flames `.mc-flame` | scaleY .92 to 1.08, 1.4 to 2 s, delays are already set |
| Pieces | slide 600 ms on a shallow arc, settle with a 3 degree wobble. Questioned: `.mc-eye` scaleY(.1) blink every 3 s, `.mc-head` rotates 2 degrees |
| Seal | from scale 1.8 and 0 opacity in 220 ms, thud at the end |
| Stamp | from scale 2.4 in 200 ms, hold 1.5 s |
| Policy | clip open from the top roll, 500 ms |
| Cards | rise 10px when selected, flip 350 ms |
| Quill `.mc-writing` | loops a 6px scribble until signed |
| Wreck | `.mc-shard` starts at `translate(calc(-1*var(--dx)),calc(-1*var(--dy)))`: use a CSS wrapper or animate the whole svg from scale .3, 350 ms |

## art.js exports
Every function takes one options object and returns an `<svg>`; `size` (or `w`) is the width in px and the height follows. `x`, `y` nest one drawing inside another. Pieces, cloth and wrecks share one field (240 x 320, ground at 97% of the height), so they replace each other exactly. Gradient ids are unique per call. Drawings are decorative (`aria-hidden`): write the words next to them.

| Export | Options |
|---|---|
| `treasure` | `base, material, extra` (SPEC name, short name or index), `size, shadow:false` |
| `heirloom` | `seat` 0-3 or `kind` boat, trophy, barometer, pug |
| `piece` | either of the above: `{heirloom: seat}`, `{base, material, extra}`, or a piece straight from a view: `piece({...p, size: 98})` |
| `card` | piece options + `estimate, state` idle, selected, spent `, seat, color`; or `back:true`. Cream name plate at y 75% to 97% is left empty for your text |
| `cloth` | `color` |
| `wreck` | `kind` shards (genuine), sawdust, springs, wool, deflate (forgeries) `, material, seed` |
| `room` | `shabby:false` hides the bucket. 1440 x 848, slice |
| `lighting` | `mood` dim, spot (`x, y, r`), two, flash, warm |
| `gallery` | `seat, color, lit, shelves` 1 or 2. 396 x 404 |
| `pedestal`, `chandelier`, `chandelierWreck` | `lit`; `lit, half` left, right; none |
| `rope` | `w, h, fray` 0-3 `, tassel, color` |
| `auctioneer` | `pose` idle, sell, hammer, shock, point |
| `portrait` | `seat, color, mood` calm, smug, shock, glum `, frame:false, bg:false` |
| `crest`, `seal` | `seat, color, shape, asleep`; `seat, color` |
| `panel` | `w, h, tone` lacquer, champagne, coral, brass, emerald, disabled `, fan, rule:false, pressed, step, fluid` |
| `priceTag`, `roundLamps`, `fan`, `divider` | `value, tone` gold, coral, dim; `round` 1-3; `tone` coral; none |
| `lettering`, `stamp`, `title` | `text, size` (cap height) or `w, tone` gold, ink, champagne, coral, emerald, `shadow:false`; `word, tone`; `drops:false` |
| `envelope`, `letter`, `policy`, `ledger` | `state` open, closed, sealed `, seat, color`; `word` or none (folded); `word, open:false, seat, color`; `state` writing, signed, idle `, seat, color` |
| `pin`, `candle`, `coin`, `coinStack`, `purse` | `n`; `burn` 0-1 `, lit:false`; none; `n`; `open, color` |
| `gavel`, `quill`, `broom`, `mouse` | `carrying:false` for the mouse |
| `phoneBackground`, `vignette` | `mood` deep, coral, dim; `kind` lookup, face, listen, rope, envelope, quill, wait `, seat, color` |
| `icon` | `name` from `ICONS`; painted in `currentColor`, cut-outs `--mc-cut` |
| `cover` | the box art; `cover.svg` is this drawing saved to a file |
| Data | `C, SEATS` (crest, estate, heirloom, fallback colour), `BASES, MATERIALS, EXTRAS, ICONS, FONT, LAYOUT` |

Cost: draw `room` once and leave it still; `chandelier` has about 1000 nodes, so move it with a CSS transform on a wrapper and never redraw it per render.

Table habits (table.js): each family's `portrait` hangs on the free lower shelf of its gallery and leaves when the same face stands in the centre; its mood follows public facts only. Chandelier heights (`look.chand`): `high` for the intro, letters and insuring, `sell` for selling and drawing, `mid`, `low` for questions and ropes, `gone` after the fall. Phone results show the surviving pieces as pictures, forgeries grey with a 0.
