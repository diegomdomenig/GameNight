# Game kit

How a game plugs into Game Night. The Mac shows the shared **table**; four phones are **private hands**. Always exactly 4 seats, numbered 0 to 3. `test/fixtures/numbers` is a tiny complete example. Do not edit anything outside your own `games/<slug>/` folder; if the kit itself has a bug, report it.

## Files in `games/<slug>/`

| File | What it is |
|---|---|
| `SPEC.json` | The approved design (given; the source of truth for rules and content) |
| `meta.json` | `slug,title,tagline,genre,mode,energy,minutes,order,colors:{bg,ink,accent},howToPlay:[4-7 short steps]` |
| `game.js` | All rules. CommonJS, runs on the Mac only. No DOM, no clock, no `Math.random` |
| `VIEWS.md` | Exact shape of every phase's table view and phone view, every action, every event, with an example each |
| `table.js`, `table.css` | The shared screen |
| `phone.js`, `phone.css` | The private screen |
| `art.js` (optional) | Drawing helpers shared by table and phone (ES module) |
| `cover.svg` | Box art, `viewBox="0 0 400 400"` |
| `test.js` | `node --test` checks for the spec's acceptance tests, scoring, ties and secrecy |

## Where the SPEC and the kit disagree, the kit wins

The specs were written before the kit. The shell already handles: joining and names, seat colours and shapes (use `players[i].color` and `token()`, not the SPEC's seat colours or hats as identity; themed extras are welcome beside them), the rules screen before play, QR codes, pausing, phones dropping out and rejoining, "play again" and "back to shelf". So leave out any lobby, reconnect overlay, automatic pause on disconnect, host-only settings or optional variant switches, and any keyboard control. A short themed introduction inside the game is fine.

## game.js

```js
module.exports = {
  init(ctx) -> state,                       // plain JSON only: no undefined, Map, class or function
  action(state, seat, action, ctx),         // mutate state. Return a short friendly string to refuse the move
  timeout(state, name, ctx),                // the timer set with ctx.timer(ms, name) ran out
  table(state) -> view,                     // PUBLIC: everything here is seen by everybody
  phone(state, seat) -> view,               // PRIVATE to this seat
  over(state) -> null | {headline, detail, winners:[seats]},   // co-op loss: winners []
  bot(phoneView, seat, rng) -> action,      // sensible legal move using only what that phone can see
};
```

- `ctx.players` `[{seat,name,color,shape}]`; `ctx.rng` `.int(n) .range(a,b) .chance(p) .pick(list) .shuffle(list)` (returns a new list); `ctx.timer(ms,name)` (one at a time, replaces the last); `ctx.clearTimer()`; `ctx.timeLeft()`; `ctx.emit(name,data)` sends a one-time PUBLIC event to the table for sound or animation.
- Every `table()` view has `phase` (string) and `waiting` (seats that must act now). Every `phone()` view has `phase` and `yourMove`. `yourMove` must equal `waiting.includes(seat)`. A seat that may act but need not is not "waiting"; tell its phone with another field.
- If nobody is waiting, a timer must be running. If somebody is waiting, a long timer with a fair default move is wise, so one distracted person cannot freeze the game. Give discussion phases a timer plus a "ready" button on phones that ends it early once all four agree.
- Actions come from the network: check type, seat, phase and every value (integers, ranges, ownership, own-property lookups). Refuse with a string; never throw.
- Never put a secret in a table view, in another seat's phone view, or in an event: not as a hidden field, count, order or id either. Show results on the table first; phones should not spoil a reveal.
- Reveals happen step by step with timer phases (about 1.5 to 6 s each) so that the whole room can follow. Never make people read quickly. The shell shows no clock during a step of 9 seconds or less when nobody is waiting.
- Refer to players by seat in state and views; the screens turn a seat into a name, colour and shape.

## Screens

```js
export function mount(root, api) { /* build once */ return { render(view, info) { /* called on every change */ }, destroy() {} }; }
```

- `api`: `h('div.cls', {onclick, style:{}, ...}, ...children)` builds elements (SVG too; text is always safe), `token(player,size)` draws a player's colour and shape, `players`, `sound(name)` with `tap deal flip coin good bad reveal drum bell tick thud win lose`, `tone(freq,sec,{type,volume,delay,slide})`, `noise(sec,{volume,freq,slide,q,delay})`, `timeLeft()`, `meta`. Phones also have `you`, `toast(text)` and `act(action)` (refusals are shown for you). The table has `act(action)` too (seat -1), only for optional conveniences.
- `info`: `events` (table only), `over`, `paused`, `timer`, `players`.
- The shell already shows, so do not repeat: game title, players with who is still needed, the countdown, pause, rules, sound, the final result bar (it covers the bottom 84px of the table at the end).
- Style every rule under `.game-<slug>`, which is the class of `root`. No outside files, fonts or images; everything works offline. Fonts available on the Mac table: Futura, Avenir Next, Didot, Bodoni 72, Rockwell, American Typewriter, Copperplate, Baskerville, Gill Sans, Optima, Phosphate, Chalkduster, Impact, Marker Felt, Hoefler Text, Cochin, Big Caslon, Academy Engraved LET, Snell Roundhand, and others in macOS. iPhones have most; always end with a generic fallback for Android.
- `render` can be called at any time with any phase (reload, rejoin). Draw from the view alone. Keep unsent choices (selected cards, sliders) in local variables and do not lose them when a render arrives for the same phase and round. Animate only what changed; honour reduced motion.

## The look: this is half the job

It should look like a beautifully published board game lying on a table, not like a web app.
- **Own world.** Each game has its own palette, lettering, materials and illustration taken from its theme. If it could be swapped with another game by changing words, it has failed.
- **The table is a picture.** Fill the whole 1440x848 stage edge to edge with an illustrated board or scene drawn in SVG or canvas: background, middle ground and foreground, one light direction, shadow and highlight on every object, texture made in code. Score and prompts live inside that world (on signs, ledgers, banners), not in white rounded cards.
- **Pieces feel physical.** Cards have borders, corners, art and backs; tokens have thickness; things slide, flip, drop and settle in 200 to 700 ms with easing.
- **Reveals are theatre.** Build up, hold, pay off, with sound.
- **Readable from two metres.** Table text at least 18px, key facts 28px or more, strong contrast. At any moment the table makes three things obvious: what is happening, who must act, who is ahead.
- **Phones** are a held hand of cards or a note passed under the table, in the same world: one clear question at the top, large controls (at least 48px), private facts grouped and easy to glance at, no scrolling for the main choice at 360x640 where possible. When there is nothing to do, say what to look at, with something pleasant on screen.
- Avoid: purple gradients, glass cards, generic rounded panels, emoji as art, lorem-like filler, walls of text, everything centred in a column.
- Never use colour alone to tell players apart: use `token()` or the shape too.
- Must also hold at 1280x668 and 1920x1000, and on phones from 360x640 to 430x932.

## Audit notes

Specialists study each game while it is being built and leave notes in `games/<slug>/audit/` (`rules.md`, `balance.md`, `player.md`, and `attack.md` with proven faults: note in `attack-done.md` which ones you fixed). Whoever builds screens, polishes or reviews: read whatever is there when you start and again before you finish, act on what is right, and add a line under each point saying what you did. The rules auditor may correct `game.js`, `test.js` and `VIEWS.md` while the screens are being built, so read them afresh before you edit, make small edits, and never overwrite the whole file.

## Checking your work

- The scratchpad folder is shared by everybody. Keep your temporary scripts in a subfolder of it named after your game and role (such as `vanishing-ink-breaker/`), never at its top level, and never run a script there that you did not write.
- `node tools/simulate.js <slug>`: whole games on a fake clock, with timeouts, nonsense moves and save/restore. Must say OK.
- `node --test games/<slug>/test.js`
- `node tools/play.js <slug> --mode=bot` plays in a real browser and saves pictures of each phase in `.shots/<slug>/`. Look at them with Read. `--size=1280x720` for a smaller Mac.
- `node tools/play.js <slug> --mode=tap` proves the game can be played through its buttons alone. Tappable things must be `<button>` or have `data-tap`.
- `node tools/look.js games/<slug>/cover.svg .shots/<slug>-cover.png 400 400` pictures any drawing. It also takes an `.html` sheet you write in `.shots/`, which may import `/games/<slug>/art.js`.
- Browsers are shared, so be brief: play.js now skips timers of phases it has already pictured twice, so `--seconds=90` normally covers a whole game. Do not ask for more than 120.
- At most two whole games (`play.js`) and two still pictures (`look.js`) run at once on this Mac; the tools wait their turn. If you write your own script with `tools/browser.js`, call `lock(true)` for quick stills, `lock()` for anything longer than about 20 seconds. Put several views in one sheet rather than many pictures. Never start other servers or browsers, and never stop processes you did not start.
