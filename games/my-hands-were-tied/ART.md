# My Hands Were Tied: art direction

**The world:** Lower Pomp, 1955, in the week of an election. Everything was printed by one tired man with four inks and a machine that will not line up. Flat colour sits a hair off its ink line, shadows are halftone dots, and officialdom arrives as brown envelopes, rubber stamps, typed memos and literal red tape. Replace every curtain, puppet and footlight in the SPEC with town square, poster, crowd and lamp post. Nothing may look like a toy theatre.

## Palette (`C` in art.js)
| Ink | Hex | For |
|---|---|---|
| ink | `#22294A` | every outline and nearly all text; never pure black |
| cream / white | `#F8EBCD` / `#FFF9EA` | paper, posters, phone background; never pure white |
| red | `#D9382C` | red tape, wax, LAW, "look here". Small red text: `#C22A20` |
| yellow / gold | `#F2B632` / `#E3A72B` | captions, U-turn strips, coins, mayor's chain |
| teal / sky | `#57B5AE` / `#C2E2D5` | sky, side A backings, calm things |
| pink | `#F2A48C` | town hall, side B backings |
| kraft | `#C8965A` | envelopes, clipboard, fence |
| blue | `#2F6FA6` | street signs |
| grass, brown, stone, grey, orange, plum | see `C` | scenery only |

Stamps: green `#2E7D4F` kept, orange `#C8601A` confessed, red `#C22A20` broken. Seat colours come from `players[i].color`, always beside the seat's shape. BELIEVE and INQUIRE buttons on phones share one neutral paper colour.

## Lettering (`F`)
- **slab** Rockwell bold (American Typewriter, Georgia): names, promises, headings, on table and phone.
- **type** American Typewriter (Courier New): memos, explanations, anything official. Not below 18px on the table, 16px on phones.
- **gothic** Impact (Futura Condensed ExtraBold, Arial Narrow Bold): stamps and numbers. **script** SignPainter: rare flourish.
- The title uses hand-cut paths (`titleArt`, `banner`), so it is identical on every device.

## Print rules
Light comes from the **upper left**: white tick of shine there, dots on the lower right, hard ink shadow falling 6 to 9px right and down (28% ink). No blur, glow, glass or smooth gradient. Outline 2 to 3px, round joins. Colour plate is 2px out of register. In CSS: `box-shadow: 6px 7px 0 rgba(34,41,74,.28)`, corners 2 to 4px, `border: 2.6px solid #22294A`, texture `dotsUrl()`. Things pasted up are 1 to 2 degrees crooked, stamps 6 to 10.

## The table, 1440x848 (scale the whole stage to fit)
Three layers: sky and town (y 0 to 585), square (585 to 848), then either the poster fence or the crowd. Four posters on the fence: `left = 14 + seat * 357, top = 592`, 344x250. Hearts, promises, sashes, ready ticks and faces live on the posters, so **the posters are the scoreboard**.

| Phase | Picture |
|---|---|
| intro | `town({front:'crowd'})`, three `introCard`s; the current one large and straight, the others smaller behind; `titleArt` above |
| termOpen, manifesto | town + fence; `issueSign`s at x 12, 490, 968, y 10; posters `state:'printing'`, then `'printed'` |
| posters, hustings | the same with promises; `phaseSign` at 480,230 with the line; candidates on posters talk |
| vote, count | `ballotBox` at centre; four `ballot`s flip above the fence; `rosette({text:'+3'})`, hearts and `freshFace` stack on posters; winner on the `podium` gets `mayor:true` |
| tie | `goose({pose:'waddle'})` along the top of the fence, honks at the chosen poster |
| govern | mayor `pose:'tied'` left, three huge promises (`issuePrint` + slab text), three `envelope`s, `bagPanel` at 1142,230 |
| issueReveal | one `issuePrint` about 480px wide, promise at 48px, one `stamp` 460px wide across it |
| excuse | `spotlight` over the town, mayor `pose:'shrug'` behind `podium` at centre, `banner` across the top, `notice` beside; `bagPanel` drawn above the dark |
| verdict | the three rivals `pose:'paddle'` along the foot, envelope in the middle; opened envelope at 520px |
| law, termEnd | no signs, no panel: whole town, `front:'crowd'`; `setLaw` flips one place; `proclamation` at 340,20 |
| memoirs | `desk()`: `memoirsBox` left, one `slip` with its promise and `stamp` centre, `lieTally` under four heads along the foot |
| purses | `desk({variant:'ledger'})`: one ruled column a player at x 122, 418, 718, 1018; `purse` in the heading, `coinStack` growing from y 720 |
| statue | `town({front:'crowd'})`, `statue` 260x520 at x 590, y 240; losers as small busts; keep y 764 to 848 free for the shell's bar |

`caption` (teaching line, tie line, result line) always sits at x 180, y 520. The bag panel, when shown, covers S2 or S4, never a poster.

## The phone
A paper form from the town hall: `phonePaper()` behind, question on top in slab 26 to 30px, choices as big pasted bills (56px or more, ink border, hard shadow; pressed = moves 3px into its shadow; chosen = yellow with an ink tick). The sealing button is one wide red bar with cream slab text. Secrets sit under `peekCover`, identical for everyone. `postCard` never changes colour or size. Waiting: a candidate or the goose looking up, and "Look at the table."

## Motion
Idle, small and slow: `.sails` 14s a turn (`.backwards` reversed), `.revolve` sway, `.ball` and `.disco` 1.5s steps, `.rolling` 6px in 4s, `.dance` 3 degrees, `.flag` skew 2 degrees, `.rattle` 1px. No more than one flash a second. Under reduced motion: fades only.

| Thing | Move |
|---|---|
| sign, notice | drops 60px, swings once, 700ms |
| poster | pasted from the top: `scaleY` 0 to 1, 420ms, ease-out, all together |
| stamp | from 1.7x and transparent to 1x in 180ms, thud, 3px shake of what it hits |
| ballot, paddle | `scaleX` 1 to 0, change face, 0 to 1, 360ms, all together |
| envelope | flies on an arc 600ms; opening: hold 2s, swap to `open`, `.peeking` slides up 500ms |
| wax seal | drops, squashes to 0.9, 260ms; identical every time |
| heart | gained: pops 0 to 1.3 to 1. Lost: tips 20 degrees, falls 40px, fades |
| coin | one every 60ms, drops 200ms with a small bounce |
| law | old place folds down on its base (`scaleY` to 0, 220ms), new one springs up (to 1.06, then 1, 420ms) |
| caught lie | `nose` 1, 2, 3 on that mayor for the rest of the term |
| statue | rises from below the square, 1.8s, then a honk |

## Exports of art.js
Every drawing takes `{width, height, x, y, class, style, title}` and returns one `<svg>`; `x`/`y` are for nesting in another svg. Give one of width and height and the other follows; give neither and you get the viewBox size. CSS sizes win over both. Drawings may spill a little over their box (feathers, shadows), so do not clip them. Sides may be `0`/`1` or `'A'`/`'B'`. Pass the game's own words; built-in words are only a fallback.

| Export | viewBox | Options |
|---|---|---|
| `town` | 1440x848 | `laws` (the view's `town` array, or `{S1:{issue,side}}`), `front`: square, fence, crowd; `bunting:false` |
| `setLaw(townEl, slot, issue, side)` | | swaps one place in a town on screen and returns its group `.slot-S1` to animate |
| `SLOTS`, `ISSUE_SLOT` | | where each place stands on the stage (centre x, base y, w, h); which place issue 1 to 24 belongs to |
| `spotlight`, `fence`, `desk` | 1440x848 (fence 1440x260) | `{cx, foot, r}`; none; `{variant:'memoirs'\|'ledger'}` |
| `phonePaper` | covers; set 100% width and height in CSS | `variant`: paper, office, dusk |
| `issueArt` | its slot's size | `issue` 1 to 24, `side`; or `slot` alone for the plain place |
| `issuePrint` | 240x180 | `issue`, `side`, `bg`, `frame:false`, `bare:true` (no ground, dots or clipping: the board underneath draws them) |
| `issueSign` | 460x196 | `issue`, `title`, `labels:[a,b]`, `picked`: 0, 1; `ropes:false` |
| `poster` | 344x250 | `player`, `hearts`, `promises:[{issue, side, label, uturn, result}]` (result: kept, confessed, excused), `state`: printing, printed, out; `mood`, `mayor`, `nose`, `ready`, `asleep` |
| `candidate` | 260x344 (paddle 320x344) | `seat`, `color`, `shape`, `pose`: rest, wave, point, shrug, tied, paddle; `mood`: calm, talk, grin, sly, worry, shock, sad, sleep, proud; `mayor`, `nose` 0 to 3, `look` -1 to 1, `verdict` (with paddle), `asleep`, `rosette:false`, `crop:'head'` (square) |
| `hat`, `goose` | 200x130, 224x200 | `seat`, `color`; `pose`: stand, waddle, honk, knight |
| `statue`, `podium` | 260x520, 260x170 | `seat`, `shape`, `name`, `text`; none |
| `heart`, `coin`, `seal` | 40x38, 64x64, 80x80 | `full:false`; `value`; none |
| `coinStack` | 90 wide, 34 + 9n high | `n` (negative: red IOUs, at most 40 drawn) |
| `purse`, `rosette` | 170x160, 100x160 | `color`, `shape`, `open`; `color`, `shape`, `text` |
| `slip`, `slipPicture` | 220x300, 80x80 | `type`: tape, bribe, blank; `text` (pass the view's), `face:'back'` |
| `envelope` | 260x180 | `state`: sealed, waxed, open; `slip` (when open; rises 75 above the box), `text` |
| `memoirsBox`, `ballotBox` | 340x260, 240x240 | `open`, `count`; `paper` |
| `ballot` | 320x150 | `voter`, `candidate` (players; no candidate = did not vote), `face:'back'` |
| `paddle` | 140x230 | `verdict`: null, sealed, believe, inquire |
| `stamp` | 320x110 | `kind` (keys of `STAMPS`, including the view's outcomes and Memoirs results) or `text`, `color` |
| `bagPanel` | 284x226 | `opened` (the view's `bag.opened`) |
| `banner`, `notice`, `proclamation` | 820x140, 520x250, 760x150 | `text`, `color`; `phrase`; `text` |
| `caption`, `phaseSign`, `sash` | 1080x64, 480x92, 380x62 | `text`, `color`; `title`, `sub`, `color`; `text`, `color` |
| `freshFace`, `lieTally`, `introCard` | 220x70, 120x60, 400x540 | `points`; `n`; `n` 1 to 3, `text` |
| `peekCover`, `postCard` | 330x130, 330x170 | `text`; `lines:[a,b]` |
| `redTape`, `bunting` | `span` x 34, `span` x sag+60 | `span`, `text`; `span`, `flags`, `sag` |
| `icon` | 48x48 | `name`, one of `ICONS` |
| `titleArt`, `boxArt` | 420x300 or 900x110, 400x400 | `variant`: stack, line; `fill`, `edge` |
| `dotsUrl(color, step, r)` | | halftone as a CSS `background-image`; set `background-size: step` |
| `C F SEATS SLOTS ISSUE_SLOT LABELS SLIP_TEXT INTRO STAMPS ICONS mix` | | data and helpers |

`cover.svg` is `boxArt()` saved to a file.
