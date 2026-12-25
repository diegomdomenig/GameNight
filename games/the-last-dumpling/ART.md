# The Last Dumpling: art

`import * as art from '/games/the-last-dumpling/art.js'`. Every function returns an SVG element with a viewBox. Options are one object. `size` is the width in px; leave it out and the drawing fills its box by CSS.

**Palette** (`art.PAL`): ink `#1b1a24`, night `#0c2a33`, teal `#17454d`, jade `#2f7a74`, amber `#f2a93b`, glow `#ffd987`, vermilion `#d8412a`, blood `#94261d`, dough `#fbeccb`, doughShade `#e3bd86`, wood `#a65f30`, woodDark `#6d3820`, bamboo `#dcab58`, bambooDark `#a87430`.
**Light** comes from the lamp, top left; shadows fall down and right. Ink outline, flat colour.
**Lettering**: `brushText` paints our own capitals and digits for headings and big numbers. For small text use `"Rockwell","Gill Sans",Georgia,serif` bold, cream on dark or ink on dough.

| Export | viewBox | Options |
|---|---|---|
| `tableBackground()` | 1440x848 | the kitchen and empty round table. Table top is an ellipse, centre 720,462, radii 650x340 |
| `steamer({state, count, face})` | 520x440 | `closed`, `peek`, `open`. `count` 0-12 is drawn ONLY when open. Groups for animation: `.tld-lid`, `.tld-in` (each dumpling, in counting order) |
| `lid()` | 520x440 | the lid alone, lines up over an open steamer of the same size |
| `spots(n)` | not a drawing | `[{x,y}]` centres of n dumplings in steamer coordinates |
| `dumpling({variant, state})` | 120x112 | variant 0-11; `worried`, `scared`, `happy`, `bitten` |
| `hand({variant, state, count, color})` | 260x380 | variant = seat 0-3; points up, arm leaves at the bottom, so rotate it for each side. `hover` (chopsticks), `down` (secret fist), `show` (`count` 1-5 fingers). `color` = sleeve, give the player colour |
| `bowl({count, color, variant})` | 200x170 | 0-5 dumplings; 0 is the sad empty bowl |
| `dog({state})` | 360x260 | `hope`, `eat`; paws on the lower edge, sits well in the bottom right corner |
| `steam({state})` | 400x300 | `wisp`, `burst`. Puffs are `.tld-puff` |
| `sign({text, w, h})` | w x h (420x200) | hanging red shop board; `text` optional, otherwise lay your own over it |
| `cookHat()` | 120x110 | marks the cook |
| `brushText(text, {height, fill, edge, stretch, weight})` | fits the text | A-Z, 0-9, `! ? ' . , -`. `height` in px instead of `size`; `edge` = outline colour or `null` |
| `titleSign({size})` | 640x250 | the painted title |
| `phoneBackground()` | 430x932 | crops to fill; quiet in the middle, dumplings peep in at the bottom 90px |

Good places on the table: steamer about 440 wide centred on 720,440; bowls and hands at bottom 720,740, left 230,470, top 720,190, right 1210,470; dog in the bottom right corner; cook's sign at the top.
