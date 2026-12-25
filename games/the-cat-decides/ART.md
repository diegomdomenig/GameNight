# The Cat Decides: art

Woodblock print, few inks, light from the fireplace at the upper left. Import from `/games/the-cat-decides/art.js`. Every function returns a new `<svg>` (`viewBox` set, ids unique). `size` is the width in px; leave it out to size with CSS.

## Palette (`INK`)
plum `#3B1E34` (all lines, darkest ground), plumMid `#5E3350`, ochre `#D99A2B`, ochreLight `#F0C469`, brick `#B5482F`, brickDark `#7F2C22`, sage `#7F9A74`, sageDark `#4F6B50`, cream `#F5E9CF`, creamDark `#DCC79C`, fur `#9B929C`.
Text: cream on plum, or plum on cream.

## Lettering
Title and numbers are hand-cut shapes (`title`, `numeral`). Other text: `Rockwell, "American Typewriter", Georgia, serif`, bold.

## Places on the 1440x848 table
Seat 0 bottom, 1 left, 2 top, 3 right (opposite = +2, as in game.js).
- `SEATS[seat]` = `{chair:{x,y,w,h}, card:{x,y}, info:{x,y}}`. `chair` is a top-left corner and size for `figure`. `card` and `info` are centres: the played cushion (about 96 px), and room of about 160x110 px (seats 0, 2) or 260x90 px (seats 1, 3) for name, laps and cards left.
- `SIGN` = `{x,y,w,h}`: the blank cream sampler on the wall, for the one line of prompt text.
- `catSpot(steps)` gives `{x,y,scale}`: where the cat's feet stand. Cat drawn `CAT_SIZE*scale` wide: left = x - width/2, top = y - 0.94*width.

## Exports
| Function | Options |
|---|---|
| `background()` | whole table 1440x848: room, rug with its 9 woven spots, sampler. Without people and cat |
| `cat({size, pose, dir})` | `pose`: `sit walk consider ignore yawn jump curl`. `dir`: `left` or `right` (walk, jump, consider). Square |
| `figure({seat, mood, lap, color, view, size})` | person in their armchair. `mood`: `calm call sulk happy`. `lap:true` puts the cat on the lap (hide the loose cat). `color`: player's colour, on the chair's throw. `view` is chosen by seat; `view:'front'` gives a portrait of anybody |
| `cushion({n, state, size})` | the card, square. `state`: `up back cancelled best spent` |
| `cardsLeft({left, rows, size})` | seven buttons, used ones are empty holes. `left`: array of numbers, `rows`: 1 or 2 |
| `paw({size, on})` | one lap scored, `on:false` is an empty outline |
| `bell({size})` | the little bell for the highest card |
| `numeral({n, size, color})` | hand-cut figure 1 to 7 |
| `title({size, color, shadow})` | THE CAT DECIDES on one line |
| `phoneBackground({color, lap})` | 430x932, fills its box: wallpaper, and your own knees at the bottom. `lap:true`: the cat is on them |
| `coverArt({size})` | the box art, same as cover.svg |

Classes to animate: `.tcd-tail`, `.tcd-head`, `.tcd-arms`, `.tcd-flame`.
