# Room for Two: art

A rainy picture book in cut paper. Every shape is a sheet: soft hard-edged shadow down and to the right, pale cut edge, small flecks of grain. Light comes from the upper left. Do not draw new shapes in the screens: ask `art.js`.

## Palette (`PAL`)
`ink #22303c` text and lines. `paper #f5ecd9` signs, `paper2 #dccfb4` shade. `sky #9db4bf`, `slate #536b7a`, `deep #2c3f4e`. `sea1 #7fa6b8`, `sea2 #4f8099`, `sea3 #2f5f7a`, `sea4 #1d4257`. `mustard #e2ab32`, `coral #e06f58`, `moss #7f9250`, `wood #b9824f`, `wood2 #8d5e38`.

## Lettering
Title: our own cut letters, only through `title()`. Questions and numbers: `FONT.sign` (Futura, heavy). Handwritten answers: `FONT.hand` (Marker Felt). Dark ink on paper; paper colour on sea and slate.

## Exports
Each returns a new `<svg>` with a viewBox and unique ids. `size` is the width in px (default: fills its parent). All decorative (`aria-hidden`).

| Call | viewBox | Options |
|---|---|---|
| `background()` | 1440x848 | sky, clouds, rain, far waves |
| `foreground()` | 1440x848 | the quay (left, top edge y 690) and the near waves (right). Lay over the ark |
| `rain({density:1})` | 1440x848 | loose drops only, to animate (move by -40,+160 px and repeat) |
| `ark({points:[0,0,0,0], colors:[4], tags:true})` | 640x500 | four portholes, seat 0 to 3 from the left. A window lights up and its animal moves in from 1 point; the tag shows the points |
| `gangplank({state})` | 300x360 | `flat`, `bent` (three or four are too heavy). Quay end lower left, ark end upper right |
| `animal(seat, {state, color, flip})` | 220x300 | `idle think happy link wet shock`. `link` stretches an arm to the right edge; use `flip:true` for the partner on the right. `color` is the player's colour (scarf). Feet at y 290 |
| `head(seat, {state, color})` | 150x150 | the same animal, head only, for phones and score |
| `suitcase({state, text, color, seat})` | 260x200 | `shut`, `open` shows `text` (up to 24 characters, wraps and shrinks by itself; empty text shows a moth) |
| `heron({state})` | 260x420 | the harbour clerk: `idle`, `call` (beak open), `sad` |
| `sign({variant})` | `wide` 900x230, `small` 420x120 | blank torn paper; put HTML text on top, keep 40 units free at each side |
| `cloud()` | 200x190 | private raincloud for a loner, hang it above the head |
| `splash()` | 260x150 | when the plank drops everybody |
| `title()` | 480x265 | "Room for Two" in cut letters |
| `phoneBg()` | 390x844, covers | phone wallpaper, quiet in the middle |

Animals by seat: 0 badger, 1 flamingo, 2 tortoise, 3 yak (`ANIMALS`).

## A table layout that fits (1440x848)
background, ark at x 925 y 272 width 505, foreground, heron at x 14 y 150 width 200 (he stands on the post in the background), wide sign at x 230 y 24 width 850, gangplank at x 745 y 444 width 225, animals at x 12, 202, 392, 582 y 440 width 186, suitcases (width 182) at the same x, y 676.
