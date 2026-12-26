# Follow My Lantern: art

A forest floor at night, seen from low down, made of **felt and embroidery**: stitched edges, wool texture, buttons, appliqué leaves. Light comes only from the lanterns, the moon and the glowing mushrooms, so lit things are warm and everything else is deep green-blue.

Palette: night #0F2220, moss #16302B, fern #2F5D4A, bark #4A3528, felt cream #F6EBCB, Moth light (amber) #FFC45C, Hedgehog light (ice blue) #9AD8FF, mushroom coral #E8785A, ink #1B1410.
Lettering: "American Typewriter", Rockwell, serif for words and signs; words on the board in lower case, dark ink on cream felt.
Teams are told apart by animal AND colour AND lantern shape: Moths carry a round amber lantern, Hedgehogs a square blue one. Players keep the shell's token().

## Exports of art.js (fixed names; ES module; built on h() from '/public/client.js'; every one returns an <svg> with a viewBox; ids unique per call)
- `forest({w=1440,h=848})`: the full background, quiet in the middle (a clearing), busy at the edges, room for a sign at the top centre and for a team at the lower left and lower right corners. preserveAspectRatio "xMidYMid slice".
- `stone({state,seed})`: viewBox 0 0 260 130. The felt leaf-shaped or stone-shaped patch a word lies on. The screen writes the word over it in the middle. state: 'dark' (readable, unlit), 'own0' (amber glow, tiny moth stitched in the corner), 'own1' (blue glow, tiny hedgehog in the corner), 'none' (dull, a sleeping snail), 'picked' (outlined by light, owner not yet known).
- `moth({pose,lantern=true})` and `hedgehog({pose,lantern=true})`: viewBox 0 0 220 240, our own plump felt characters. pose: 'think', 'point', 'happy', 'oops'.
- `lantern({team,lit=true})`: viewBox 0 0 120 160.
- `sign({w=760,h=130})`: a wooden, stitched hanging sign; the screen writes on it.
- `badge({team})`: viewBox 0 0 80 80, the team's emblem.
- `phoneBack({team})`: viewBox 0 0 390 798, quiet dark felt background for the phone, "slice".
