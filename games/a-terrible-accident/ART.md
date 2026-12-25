# Art: A Terrible Accident

**Idea.** A Victorian engraving of a harbour by moonlight, cut with a burin in indigo and cream. The night is cool everywhere, so an explosion is the only blaze of hot colour. Nobody in it looks innocent.

**Light.** The moon is always upper left. Pale edge on the left and top, ink hatching and cast shadow on the lower right. **Line.** Ink outline `#0B1022`, 1.5 to 3 units, over flat colour; shade is made of swelling hatch lines, crossed where darkest, never blur or gradients on objects. **Materials.** Indigo water, slate, brick, tarred wood, brass, cream rag paper, wax, green desk leather.

| Colour (`C.`) | Hex | For |
|---|---|---|
| night, deep, water, waterLine | #131A33 #0C1126 #1F2D52 #4A5F96 | sky, sea and every dark background |
| moon, paper, paperShade | #E9E4CF #EFE6CB #D6C7A0 | light text on dark; all paper and phones |
| ink, inkSoft | #0B1022 #3B3A4A | text and lines on paper; secondary text |
| slate, brick, wood, keg | #46517A #8C4A3C #6B4A35 #CF9257 | roofs, walls, timber, barrels |
| lantern, gold | #F4B65F #D9A441 | safe warm light, time left, coins |
| **fire**, fireDeep, fireLight | #FF6B35 #C9301F #FFC555 | **only** explosions, tonight's rubble, match preview |
| red, green | #A8272B #3E7A5C | stamps, seals, debt; INNOCENT and own stash |

Player colours and shapes come from `players[i]`; pass `color` and `shape`. Seats 0 to 3 are Tea, Rope, Candles, Pickles: emblem and merchant are extras beside the shell's token.

**Lettering.** `TITLE_FONT` Superclarendon, Rockwell, Roboto Slab, Georgia, serif: headings, numbers and labels, weight 700 to 900, wide capitals. `BODY_FONT` Georgia, Hoefler Text, Noto Serif, serif: sentences, jokes in italics. `ENGRAVED_FONT` Academy Engraved, for the newspaper masthead only, 40px and up. `HAND_FONT` Snell Roundhand, for tiny scribbles only. Table: nothing important under 18, facts 28+, coins 40, grid labels 33 and 42. Phone: question 24 to 28, body 16+.

## The table, 1440x848
Put everything in one SVG `viewBox="0 0 1440 848"`, `preserveAspectRatio="xMidYMid meet"`, `overflow: visible`, filling the stage. Full scenes are painted 170 wider and 70 taller all round, so other Mac shapes stay full. Constants: `MAP`, `cellAt(col,row)`, `LAYOUT`, `LEDGER` (inside the ledger), `DESK`, `COURT`, `QUAY`.

A warehouse goes at `x: cellAt(c,r).x, y: cellAt(c,r).y - MAP.lift` (natural size, 132x128); draw rows top to bottom. Rings, flags and pins use the same cell. Use `variant: r*6+c` and keep it all game.

| Phase | Composition |
|---|---|
| Short introduction | `harbourScene`, `logo` in the sky, `tutorialCard` 1 to 4, about 900 wide, in the middle |
| Dusk | `harbourScene({mood:'dusk'})`; harbour left, `ledger` at `LAYOUT.ledger` with four `plate`s (`sealed` lights a window); prompt on `banner` at `LAYOUT.banner`; `lantern({level})` at `LAYOUT.lantern` burns down |
| Blast | mood `hush` for one second (dim the lanterns), then `blaze`. `keg` + `plusOne`, `originRing` + `originFlag`, `explosion` centred on the cell, about 250 wide, `waveBadge` on the ledger's evidence space; then `warehouse({state:'hot'})`, `saved` lanterns |
| Quiet night | `newspaper` about 640 wide, tilted -3 degrees, over a dimmed harbour; then `boat` sails in, mood `dawn` |
| Claims | `deskScene` with four identical `envelope`s at `DESK.envelopes`; prompt on `paper` at `DESK.prompt` |
| Claims reveal, hearing, payout | the harbour again, `claimPin` on burnt cells; evidence and stamps in `LEDGER.evidence`; `giftRibbon` across the sky; `inspector` may lean in from the bottom of the ledger |
| Verdict and reveal | `courtScene`: `ballotBox` at `COURT.boxes`; `ballot` cards flip at `COURT.ballots`; `merchant` at `COURT.accused`, then `dock` at `COURT.dock` in front; `stamp`, `tornClaim`, `gavel` |
| Final payments | `deskScene`, `drawer` opening, `policyCard({state:'held'})` rising out |
| Confession, stashes | `harbourScene({mood:'confession'})`, whole again; tokens, `match`, `saved`, then `stamp` 'GOT AWAY WITH IT', 'CAUGHT', 'INNOCENT ALL ALONG'; `chest` on each cell |
| Result | `quayScene`, `merchantFull` at `QUAY.spots` in order of wealth with a `coinHeap` at their feet; text between y 690 and 764, because the shell's bar covers the last 84 |

Scenes are large (up to 450 KB of lines): build each once per mood, keep it, and cross-fade; redraw only the warehouses that changed.

## The phone
Cream paper (`phoneBack`), ink, one question at the top, one main button. Buttons are ink blocks with cream capitals and a thin inner rule, or paper with an ink border; corners at most 4px. The map is a 6x6 grid of `mapCell` buttons (52px, 3px gaps). Waiting: `phoneBack({night:true})`, a `vignette` and one line. Papers: `folder` closed; open, the map with `policyCard`s. All claims screens use the same `claimSlip` outline, real or blank.

## Motion (off or a plain fade with reduced motion)
- Keg: rolls in with one turn, 600 ms, squashes 6% on landing. Coin: arcs, 500 ms, staggered 80 ms. Card or ballot: flips on Y, 450 ms. Envelope: drops 24px, seal lands 150 ms later. Paper: slides in and settles 2 degrees, 500 ms.
- Three-keg warehouse: wobble of 0.6 degrees every 3 s, `.ata-glow` breathes. Water: `.ata-glint` and `.ata-glint-b` fade against each other over 5 s. `.ata-flame` flickers, `.ata-smoke` rises and fades, `.ata-stars` twinkle very slowly.
- **Explosion**, 1.4 s: `.boom-1` 0 to 1.15 in 90 ms, `.boom-2` +50 ms, `.boom-3` +90 ms, `.boom-bits` flies out, `.boom-smoke` swells last and fades up. Shake the harbour 4px, once. Swap in the hot rubble at 200 ms, under the flash. `ember`s drift to the moon.
- **Verdict**: accused rises behind the dock, 2 s hold with only the gavel trembling, then the stamp falls from 2.4x to 1x in 180 ms with a 3px shake. Guilty: swap mood to `guilty`, `.torn-left` and `.torn-right` part and flutter. Innocent: `smug`, halo drops in, 300 ms.
- **Stash**: closed chest shakes twice, then gold (glow grows) or ash (one puff).
- Set `transform-box: fill-box; transform-origin: center` when animating a group. Animate a wrapping `g`, never the nested `svg`, and only transform and opacity.

## art.js
Every drawing returns an `<svg>`. All accept `w` or `size` (width in pixels), `x`, `y` (inside another svg), `cls`, `title` (spoken label). "Player" means `seat, color, shape`.

| Export | Natural size | Options |
|---|---|---|
| harbourScene, deskScene, courtScene, quayScene | 1440x848 | harbour and quay: `mood` dusk, night, hush, blaze, dawn, confession; harbour: `edges:false`, `prop:false` |
| warehouse, rubble | 132x128 | `kegs` 0-3, `label`, `variant` 0-35, `state` rubble or hot, `guarded`, `origin` n, `glow:false`, `blank`; `rubble({hot})` |
| originRing, originFlag, saved, claimPin | 132x128, 60x74, 60x80, 60x80 | flag `n`; pin player, `value` |
| explosion, smoke, ember, waveBadge, plusOne | 260x260, 160x160, 20x20, 170x130, 60x44 | `seed`, `label`, `hat:false`; badge `n`; plus `text` |
| keg, kegPile, boat | 60x70, 90x90, 360x250 | keg `fuse`, `ghost`, `flat`; pile and boat `kegs` |
| lantern, match, matchbox, moon | 100x150, 60x150, 120x90, 200x200 | lantern `level` 1 to 0, `out`; match `state` new, lit, spent, fizzled; box `matches` 0-3; moon `halo:false` |
| ledger, plate, nightMoons, sealWindow | 500x820, 448x84, 220x44, 72x98 | ledger `night`, `nights`; plate player, `name, coins, mood, sealed` (leave out to hide the window)`, leader, accused, note`, nodes marked `data-role`; moons `night`, `dark`; window `lit`, `color` |
| banner, giftRibbon, paper | vw x80, vw x70, vw x vh | `vw`, `text`, `sub`; paper `vw, vh, rule, corners, fill, seed` |
| newspaper | 720x620 | `headline, sub, edition, picture` cat, keg, match, watchman, bang |
| stamp | by text | `text, sub, tone` red, green, ink; `tilt`, `solid:false` |
| envelope, waxSeal, tornClaim | 260x212, 60x60, 244x116 | envelope `state` plain, sealed, open; `color`, `seat`, `slip:false`; seal `color, seat, value`; torn `text, value, half` |
| merchant, merchantFull, portrait | 200x224, 220x430, 120x120 | player, `mood` calm, shifty, shocked, guilty, smug, sad; `shape:false` hides the brooch |
| nobody, inspector, emblem | 200x224, 240x240, 60x60 | emblem `seat`, `ink` |
| ballotBox, ballot, gavel, dock | 180x220, 200x280, 260x200, 360x220 | box player, `sealed`; ballot `face` back, `by`, `name`, `nobody`, player of the accused, `mood` |
| coin, coinHeap, chest, drawer | 60x60, 200x110, 200x176, 640x260 | coin `value`; heap `coins` (0 or less shows an IOU); chest `state` closed, gold, ash, `color, shape`; drawer `state` open |
| mapCell | 60x60 | `label, kegs, policy` (value)`, isNew, stash, rubble, burn, selected` |
| policyCard, claimSlip, folder | 220x290, 330x84, 300x384 | policy `label, value, kegs, variant, state` live, new, burnt, held, filed, paid, torn; slip `file:false` for hold, `seed`; folder player, `open`, `name` |
| icon | 60x64 | `kind`, one of `ICON_KINDS`: deliver, strike, guard, wait, papers, give, coin, ready, vote, undo, stash, policy, gold, ash, home, file, hold, eye, fire |
| vignette, phoneBack | 320x210, 390x844 | `kind` eyes, sealed, posted, voted, finale, home, with player (voted: `colors`); back `night` |
| tutorialCard, logo | 680x440, 620x190 | `n` 1-4, `caption`; logo `color` |

Also exported: `C`, the four fonts, `TRADES`, `mix(a,b,t)`.
