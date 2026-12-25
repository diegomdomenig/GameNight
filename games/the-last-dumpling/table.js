// The shared table: a steamer in the middle, four pairs of greedy hands, one sign that says what is going on.
import * as art from '/games/the-last-dumpling/art.js';

const W = 1440, H = 848, POT = .9;                 // the scene is drawn at this size and scaled to the screen
// where up to 14 dumplings sit in the steamer, in counting order
const SPOTS = [[222, 251], [298, 251], [184, 208], [260, 208], [336, 208], [146, 251], [374, 251], [222, 292], [298, 292], [260, 166], [184, 166], [336, 166], [108, 208], [412, 208]];
const SIDE = ['left top', 'right top', 'right low', 'left low']; // seats go clockwise, so the cook's hat travels round the table

export function mount(root, api) {
  const { h, token, sound, tone, noise } = api;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let key = '', timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const last = new Map();
  // put new contents into a box only when they really changed
  const put = (el, k, make) => { if (last.get(el) === k) return false; last.set(el, k); el.replaceChildren(...[make()].flat().filter(Boolean)); return true; };
  const big = (n, height, fill) => art.brushText(String(n), { height, ...(fill ? { fill } : {}) });

  const words = h('div.words'), sign = h('div.sign', art.sign({ w: 690, h: 260, size: 690 }), words), round = h('div.round');
  const basket = h('div.basket'), pile = h('div.pile'), lid = h('div.lid', art.lid({ size: 520 })), puff = h('div.puff', art.steam({ state: 'burst', size: 620 }));
  const pot = h('div.pot', basket, pile, lid, h('div.wisp', art.steam({ size: 300 })), puff), dog = h('div.dog');
  const places = api.players.map((p, i) => {
    const o = { score: h('div.score'), note: h('small'), arm: h('div.arm'), tag: h('div.tag'), bowl: h('div.bowl') };
    o.plate = h('div.plate', token(p, 42), h('div.who', h('b', { class: p.name.length > 10 ? 'long' : '' }, p.name), o.note), o.score, h('div.hat', art.cookHat({ size: 88 })));
    o.el = h('div.place', { class: SIDE[i] }, o.arm, o.bowl, o.tag, o.plate);
    return o;
  });
  const scene = h('div.scene', { style: { width: W + 'px', height: H + 'px' } }, dog, pot, places.map((o) => o.el), round, sign);
  const back = art.tableBackground(); back.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  root.append(h('div.back', back), h('div.view', scene));

  const fit = () => {
    const w = root.clientWidth || W, t = root.clientHeight || H, s = Math.min(w / W, t / H);
    scene.style.transform = `translate(-50%,-50%) scale(${s})`;
    scene.style.setProperty('--out', Math.max(0, (w / s - W) / 2) + 'px'); // on a wide screen the arms still come from the very edge
  };
  const watch = new ResizeObserver(fit); watch.observe(root); fit();

  const name = (i) => api.players[i].name;
  const pair = (label, el) => h('div.pair', h('span', label), el);

  function pop(k) { // dumpling k jumps up in the steamer
    const [x, y] = SPOTS[k], d = h('div.dump', { style: { left: x - 38 + 'px', top: y - 41 + 'px', zIndex: y } }, art.dumpling({ size: 76, variant: k % 12 }));
    pile.append(d); return d;
  }
  function fill(n) { pile.replaceChildren(); for (let k = 0; k < n; k++) pop(k); }

  function say(v, info) {
    const cook = name(v.cook), said = `${cook} said ${v.claim}`;
    if (v.phase === 'claim') return put(words, key, () => [h('h2', { class: cook.length > 8 ? 'long' : '' }, token(api.players[v.cook], 46), `${cook} is peeking`), h('p', 'How many dumplings are there?')]);
    if (v.phase === 'grab') return put(words, key, () => [h('h2.claim', { class: cook.length > 8 ? 'long' : '' }, token(api.players[v.cook], 46), h('span', `${cook} says`), big(v.claim, 104, art.PAL.glow)), h('p', 'True or not? Secretly grab 1 to ' + v.most + '.')]);
    const counter = h('span.count'), row = [pair('Grabbed', big(v.total, 74)), pair('Dumplings', counter)];
    const eaten = v.phase === 'eat' || v.phase === 'end';
    put(words, key, () => {
      counter.append(v.truth == null ? h('i', '?') : big(eaten ? v.truth : 0, 74, art.PAL.glow));
      if (!eaten) return [h('div.row', row), h('p', said)];
      if (v.phase === 'end' && info.over) return [h('h2', { class: info.over.headline.length > 20 ? 'long' : '' }, info.over.headline), h('p', info.over.detail)];
      const g = v.greedy, left = v.truth - v.ate.reduce((a, b) => a + b, 0);
      const line = v.enough ? 'Everybody eats.' + (left ? ` The dog gets ${left}.` : '') : g.length === 4 ? 'All equally greedy. Nobody eats!'
        : g.length === 3 ? 'The three greediest get nothing.' : g.length === 2 ? `${name(g[0])} and ${name(g[1])} get nothing.` : `${name(g[0])} was greediest and gets nothing.`;
      return [h('div.row', row), h('h3', v.enough ? 'Enough for all!' : 'Too few!'), h('p', { class: line.length > 42 ? 'tight' : '' }, line)];
    });
    return counter;
  }

  function people(v, fresh) {
    const eaten = v.phase === 'eat' || v.phase === 'end', top = Math.max(...v.scores);
    places.forEach((o, i) => {
      const c = o.el.classList, p = api.players[i], greedy = eaten && v.greedy.includes(i), lead = top > 0 && v.scores[i] === top;
      c.toggle('waiting', v.waiting.includes(i)); c.toggle('cook', v.cook === i && v.phase !== 'end'); c.toggle('lead', lead); c.toggle('eating', eaten); c.toggle('greedy', greedy);
      const state = v.grabs ? 'show' : v.in[i] ? 'down' : 'hover';
      const changed = put(o.arm, state + (v.grabs ? v.grabs[i] : ''), () => art.hand({ size: 187, variant: i, state, count: v.grabs ? v.grabs[i] : 0, color: p.color }));
      if (changed && state !== 'hover' && !calm) { c.remove('slam'); void o.el.offsetWidth; c.add('slam'); }
      const bowl = (n) => put(o.bowl, eaten ? 'b' + n : '', () => eaten && art.bowl({ count: n, color: p.color, variant: i, size: 215 }));
      const score = () => {
        put(o.score, String(v.scores[i]), () => big(v.scores[i], 52, lead ? art.PAL.dough : undefined)); o.note.textContent = lead ? (v.phase === 'end' ? 'Winner' : 'In the lead') : '';
      };
      const tag = () => put(o.tag, eaten ? 'e' + v.ate[i] : v.grabs ? 'g' + v.grabs[i] : v.in[i] ? 'r' : '',
        () => eaten ? (greedy ? h('b.none', 'Nothing!') : [h('span', 'eats'), big(v.ate[i], 92)]) : v.grabs ? big(v.grabs[i], 116) : v.in[i] && h('b.ready', 'Ready'));
      if (fresh && v.phase === 'eat') { c.remove('lead'); o.note.textContent = ''; bowl(0); put(o.tag, '', () => null); later(1150, () => { c.toggle('lead', lead); bowl(v.ate[i]); score(); tag(); }); }
      else { bowl(eaten ? v.ate[i] : 0); score(); tag(); }
    });
  }

  function serve(v) { // every dumpling flies to its eater, the rest to the dog
    const to = v.ate.flatMap((n, i) => Array(n).fill(places[i].bowl)), s = scene.getBoundingClientRect().width / W * POT;
    [...pile.children].forEach((d, k) => {
      const a = d.getBoundingClientRect(), b = (to[k] || dog).getBoundingClientRect(), x = (b.left + b.width / 2 - a.left - a.width / 2) / s, y = (b.top + b.height / 2 - a.top - a.height / 2) / s;
      d.style.zIndex = 900;
      d.animate([{ transform: 'none' }, { transform: `translate(${x / 2}px,${y / 2 - 110}px) scale(1.25)`, offset: .5 }, { transform: `translate(${x}px,${y}px) scale(.8)`, opacity: 1, offset: .97 }, { transform: `translate(${x}px,${y}px) scale(.8)`, opacity: 0 }], { duration: 560, delay: 350 + k * 40, easing: 'ease-in-out', fill: 'forwards' });
    });
  }

  function render(v, info) {
    const had = new Set(info.events.map((e) => e.name)), k = v.round + v.phase, isNew = k !== key;
    if (isNew) { stop(); key = k; }
    const live = isNew && !calm, open = v.truth != null, eaten = v.phase === 'eat' || v.phase === 'end';
    scene.dataset.phase = v.phase;
    round.textContent = `Round ${v.round} of ${v.rounds}`;
    if (isNew || v.phase !== 'eat') people(v, live && had.has('eat'));
    const counter = isNew && say(v, info);
    const shape = v.phase === 'claim' ? 'peek' : 'open';
    put(basket, shape, () => art.steamer({ state: shape, size: 520 }));
    lid.classList.toggle('off', open); lid.hidden = v.phase === 'claim';
    if (isNew) {
      const showing = live && had.has('lid');
      if (v.phase === 'lid') {
        if (showing) {
          fill(0); puff.classList.remove('go'); void puff.offsetWidth; puff.classList.add('go');
          for (let n = 1; n <= v.truth; n++) later(500 + n * 300, () => { pop(n - 1).classList.add('jump'); counter.replaceChildren(big(n, 74, art.PAL.glow)); counter.classList.toggle('last', n === v.truth); tone(330 * 2 ** (n / 12), .16, { volume: .16 }); });
        } else { fill(v.truth); counter.replaceChildren(big(v.truth, 74, art.PAL.glow)); }
      } else if (v.phase === 'eat' && live && had.has('eat')) { if (pile.children.length !== v.truth) fill(v.truth); serve(v); }
      else fill(0);
    }
    const fed = eaten && v.truth > v.ate.reduce((a, b) => a + b, 0), feed = () => put(dog, fed ? 'eat' : 'hope', () => art.dog({ state: fed ? 'eat' : 'hope', size: 262 }));
    if (live && fed && had.has('eat')) later(1150, feed); else if (isNew) feed();

    for (const e of info.events) {
      if (e.name === 'round') sound('flip');
      if (e.name === 'claim') sound('bell');
      if (e.name === 'grab') sound('thud');
      if (e.name === 'hands') { sound('thud'); later(500, () => sound('drum')); }
      if (e.name === 'lid') { noise(.9, { freq: 500, slide: 3800, volume: .24 }); }
      if (e.name === 'eat') { const good = e.data ? e.data.enough : v.enough; later(calm ? 0 : 250, () => sound(good ? 'good' : 'bad')); }
    }
  }
  return { render, destroy() { stop(); watch.disconnect(); } };
}
