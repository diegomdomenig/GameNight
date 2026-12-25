// The Cat Decides, the private phone: pick one cushion, play it, look up.
import { cushion, cat, paw, phoneBackground } from '/games/the-cat-decides/art.js';

const ALL = [1, 2, 3, 4, 5, 6, 7];

export function mount(root, api) {
  const { h, act, sound, you } = api, me = api.players[you] || {};
  const back = h('div.back'), page = h('div.page', { 'aria-live': 'polite' });
  root.append(back, page);
  let chosen = null;   // tapped but not played yet
  let sending = false; // on its way to the Mac
  let shown = '', view = null, tiles = new Map(), play = null, onLap = null;

  const scene = (lap) => { if (lap !== onLap) { onLap = lap; back.replaceChildren(phoneBackground({ color: me.color, lap })); } };
  const say = (big, small) => h('div.say', h('h2', big), small && h('p', small));
  const paws = (n) => h('div.paws', { role: 'img', 'aria-label': n === 1 ? '1 lap' : `${n} laps` }, Array.from({ length: Math.min(n, 8) }, () => paw({})));

  // ---------- choosing ----------
  function choose(n) { if (sending || !view.yourMove) return; chosen = n; sound('tap'); mark(); }
  function mark() {
    for (const [n, b] of tiles) {
      const on = n === chosen;
      if (b.dataset.on !== String(on)) { b.dataset.on = on; b.setAttribute('aria-pressed', on); b.replaceChildren(cushion({ n, state: on ? 'best' : 'up' })); }
    }
    play.disabled = chosen == null || sending;
    play.textContent = chosen == null ? 'Tap a number' : `Play the ${chosen}`;
  }
  async function send() {
    if (chosen == null || sending) return;
    sending = true; mark();
    let r; try { r = await act({ type: 'play', card: chosen }); } catch { r = { error: true }; }
    sending = false;
    if (r && r.error) { if (view.yourMove && play) mark(); } else sound('deal');
  }
  function picking(v) {
    tiles = new Map();
    const grid = h('div.cushions', ALL.map((n) => {
      if (!v.hand.includes(n)) return h('div.tile.spent', { 'aria-hidden': 'true' }, cushion({ n, state: 'spent' }));
      const b = h('button.tile', { type: 'button', 'aria-label': `Number ${n}`, onclick: () => choose(n) });
      tiles.set(n, b); return b;
    }));
    play = h('button.play', { type: 'button', onclick: send });
    page.replaceChildren(say('Which number will you play?', 'The highest calls the cat. Equal numbers cancel out.'), grid, play);
    mark();
  }

  // ---------- looking ----------
  const mineBig = (n, state = 'up') => h('div.mine', cushion({ n, state }));
  const kitty = (pose) => h('div.kitty', cat({ pose }));
  function looking(v, over) {
    if (v.phase === 'end' || over) {
      const n = v.laps[you];
      return [say(n ? 'The cat sat on your lap' : 'The cat never sat on you', n ? (n === 1 ? 'Once' : n === 2 ? 'Twice' : `${n} times`) : 'It has its reasons.'), n ? paws(n) : kitty('ignore')];
    }
    if (v.phase === 'deal') return [say('You hold the numbers 1 to 7', 'Look at the table.'), kitty('sit')];
    if (v.phase === 'pick') return [say(`You played the ${v.mine}`, 'Now look up at the table.'), mineBig(v.mine)];
    if (v.phase === 'last') return [say(`Your last number is the ${v.mine}`, 'It plays itself. Look at the table.'), mineBig(v.mine)];
    if (v.news === 'lap') return [say('The cat is on your lap!', '1 point'), paws(v.laps[you])];
    if (v.news === 'step') return [say('The cat came one step to you', `Your ${v.mine} called the loudest.`), kitty('walk')];
    if (v.news === 'cancelled') return [say(`Your ${v.mine} was cancelled`, 'Somebody else played it too.'), mineBig(v.mine, 'cancelled')];
    if (v.news === 'none') return [say('The cat went elsewhere', `Your ${v.mine} was not the highest.`), kitty('ignore')];
    return [say(`You played the ${v.mine}`, 'Look at the table.'), mineBig(v.mine)];
  }

  return {
    render(v, info = {}) {
      view = v;
      const choosing = v.phase === 'pick' && v.yourMove && !info.over;
      if (!choosing || !v.hand.includes(chosen)) chosen = null;
      const laps = v.laps[you];
      scene(v.news === 'lap' || (!!info.over && laps > 0 && (info.over.winners || []).includes(you)));
      // redraw only when something on this screen really changed, so nothing blinks and a choice stays
      const now = choosing ? 'choose ' + v.hand : [info.over ? 'end' : ['flip', 'cancel', 'call'].includes(v.phase) ? 'look' : v.phase, v.mine, v.news, laps].join(' ');
      if (now === shown) return;
      shown = now; page.dataset.kind = choosing ? 'choose' : 'look';
      if (choosing) picking(v); else { play = null; tiles.clear(); page.replaceChildren(...looking(v, info.over)); }
    },
    destroy() { root.replaceChildren(); },
  };
}
