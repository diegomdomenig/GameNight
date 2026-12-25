// Vanishing Ink: the shared table.
// Every render lays the whole scene out again from the view alone. Pieces are kept by key, so whatever is already on the
// table slides from where it was. A step of a reveal has "beats": the same view, drawn a little further along.
import * as A from './art.js';

const { FONT, GOODS, GOOD_IDS, MAT, PALETTE, PATRONS } = A;
const SEATS = [0, 1, 2, 3], CW = 264, CH = 172, CARD = MAT.card, BIG = 1.96; // BIG: a contract held up in the middle
const TURNED = { 3: true, 6: true }; // laid the other way round, so that each name is on its owner's side of the table
const UNDER = [1, 5, 6]; // places that lie under a contract held up in the middle
const EASE = 'cubic-bezier(.2,.8,.3,1)';

export function mount(root, api) {
  const { h, token, tone, noise } = api, P = api.players, name = (s) => P[s].name;
  const still = api.reducedMotion || matchMedia('(prefers-reduced-motion:reduce)').matches;
  A.installMotion(root);
  const world = h('div.vt-world'); root.append(h('div.vt-stage', world));

  // ---------- the stage: 848 high, as wide as the screen allows, with (0,0)-(1440,848) in the middle ----------
  let k = 1, dx = 0, dy = 0;
  function measure() {
    const w = root.clientWidth || 1440, ht = root.clientHeight || 848, a = w / ht, base = 1440 / 848;
    const W = a > base ? Math.min(2020, 848 * a) : 1440, H = a > base ? 848 : Math.min(1230, 1440 / a);
    k = Math.min(w / W, ht / H); dx = (w / k - 1440) / 2; dy = (ht / k - 848) / 2;
    world.style.transform = `scale(${k}) translate(${dx}px,${dy}px)`;
  }
  measure();
  const watch = new ResizeObserver(() => { const old = [k, dx, dy].join(); measure(); if (view && old !== [k, dx, dy].join()) { snap = true; draw(); snap = false; } });
  watch.observe(root);

  const mat = (s) => ({ x: s === 0 || s === 3 ? 14 - dx : 986 + dx, y: s < 2 ? 12 - dy : 612 + dy });
  const home = (p) => [null, { x: 720, y: 98 - dy }, { x: 1294 + dx, y: 424 }, { x: 720, y: 750 + dy }, { x: 146 - dx, y: 424 }, { x: 566 - dx * 0.4, y: 424 }, { x: 874 + dx * 0.4, y: 424 }][p];
  const dish = (s) => ({ x: mat(s).x + 347, y: mat(s).y + (s < 2 ? 56 : 176) });
  const handAt = (s) => ({ x: mat(s).x + 212, y: mat(s).y + (s < 2 ? 160 : 62) });
  const onLeft = (place, seat) => (view.places[place - 1].seats[0] === seat) !== !!TURNED[place];

  // ---------- words ----------
  const and = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
  const money = (n) => `${n} coin${n === 1 ? '' : 's'}`;
  function stuff({ cards, coins }) {
    const l = GOOD_IDS.map((g) => [g, cards.filter((c) => c === g).length]).filter((x) => x[1]).map(([g, n]) => `${n} ${g}`);
    if (coins) l.push(money(coins));
    return and(l) || 'nothing';
  }

  // ---------- pieces ----------
  let view = null, snap = false, seen = new Set(), starts = [];
  const live = new Map(), beats = new Set(), loose = new Set();
  const T = (p) => `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${p.s ?? 1})`;
  // key: which piece. sig: rebuilt when this changes. o: z, o(pacity), from, dur, delay, enter, exit
  function put(key, sig, make, pos, o = {}) {
    seen.add(key);
    let p = live.get(key); const fresh = !p;
    if (fresh) { p = { el: h('div.vt-p'), sig: null }; live.set(key, p); world.append(p.el); }
    if (p.sig !== sig) {
      p.sig = sig; p.body = h('div.vt-b', make()); p.el.replaceChildren(p.body);
      const how = fresh ? o.enter : o.swap; if (how && !snap) p.body.classList.add('in-' + how);
    }
    const st = p.el.style, to = T(pos), run = snap || still ? 'none' : `transform ${o.dur || 420}ms ${EASE} ${o.delay || 0}ms,opacity ${o.fade || 300}ms ${o.delay || 0}ms`;
    p.exit = o.exit; st.zIndex = o.z ?? 30; p.z = o.z ?? 30;
    if (fresh && o.from && !snap && !still) { st.transition = 'none'; st.transform = T(o.from); st.opacity = o.from.o ?? 1; starts.push(() => { st.transition = run; st.transform = to; st.opacity = o.o ?? 1; }); }
    else { if (p.to !== to || fresh) st.transition = run; st.transform = to; st.opacity = o.o ?? 1; }
    p.to = to;
    return p;
  }
  function finish() {
    for (const [key, p] of live) if (!seen.has(key)) {
      live.delete(key);
      if (snap || still || p.exit === 'now') p.el.remove(); else { p.el.classList.add('out-' + (p.exit || 'fade')); after(520, () => p.el.remove()); }
    }
    if (starts.length) { void world.offsetWidth; starts.forEach((f) => f()); starts = []; }
    seen = new Set();
  }
  function after(ms, fn, set = loose) { const t = setTimeout(() => { set.delete(t); fn(); }, ms); set.add(t); return t; }

  // Something small that flies across and is gone
  function fly(make, a, b, { dur = 640, delay = 0, arc = 70, s = 1 } = {}) {
    if (still || snap) return;
    const el = h('div.vt-fx', make()), mid = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) * 0.5 + (a.y + b.y) / 4 - arc, s: s * 1.25 };
    el.style.opacity = 0; world.append(el);
    el.animate([{ transform: T({ ...a, s }), opacity: 0 }, { transform: T({ ...a, s }), opacity: 1, offset: 0.06 }, { transform: T(mid), opacity: 1, offset: 0.52 }, { transform: T({ ...b, s }), opacity: 1, offset: 0.94 }, { transform: T({ ...b, s: s * 0.7 }), opacity: 0 }], { duration: dur, delay, easing: 'cubic-bezier(.45,.05,.45,1)', fill: 'both' });
    after(dur + delay + 60, () => el.remove());
  }
  const coinsFly = (a, b, n, delay = 0) => { const c = Math.min(12, n), off = { x: -22, y: -23 }; for (let i = 0; i < c; i++) fly(() => A.coin({ size: 44 }), { x: a.x + off.x + (i % 3) * 7 - 7, y: a.y + off.y }, { x: b.x + off.x + (i % 4) * 9 - 14, y: b.y + off.y }, { delay: delay + i * 70, arc: 60 + (i % 3) * 16 }); if (c) S.clinks(c, delay / 1000 + 0.5); };
  const puffAt = (x, y, size = 190) => { const el = h('div.vt-fx', A.dustPuff({ size })); el.style.transform = T({ x: x - size / 2, y: y - size * 0.4 }); world.append(el); after(950, () => el.remove()); };

  // ---------- sound ----------
  const S = {
    quill: () => { [0, 0.11, 0.2, 0.31].forEach((d, i) => noise(0.09, { freq: 3200 + i * 500, slide: 5200 - i * 400, q: 3, volume: 0.13, delay: d })); },
    seal: () => { tone(105, 0.3, { type: 'sine', slide: 42, volume: 0.42 }); noise(0.08, { freq: 260, volume: 0.25 }); },
    crumple: () => { for (let i = 0; i < 6; i++) noise(0.05, { freq: 1500 + (i * 731) % 1900, q: 1.4, volume: 0.14, delay: i * 0.045 }); },
    slip: () => noise(0.16, { freq: 1700, slide: 700, volume: 0.08 }),
    twice: () => { tone(147, 0.9, { type: 'sawtooth', volume: 0.07 }); tone(155.6, 0.9, { type: 'sawtooth', volume: 0.07 }); tone(147, 1, { type: 'sine', volume: 0.16, delay: 0.55 }); tone(139, 1, { type: 'sine', volume: 0.16, delay: 0.55 }); },
    real: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.5, { type: 'sine', volume: 0.13, delay: i * 0.05 })); tone(262, 1.3, { volume: 0.1 }); },
    fade: () => { tone(1500, 1.25, { type: 'sine', slide: 330, volume: 0.09 }); noise(1.2, { freq: 3800, slide: 800, q: 2.5, volume: 0.08 }); tone(920, 0.05, { type: 'square', volume: 0.07, delay: 1.3 }); },
    burn: () => { noise(1.1, { freq: 900, slide: 3600, q: 0.7, volume: 0.17 }); tone(233, 0.9, { type: 'sawtooth', slide: 98, volume: 0.09, delay: 0.45 }); },
    rip: () => { noise(0.42, { freq: 1200, slide: 5200, q: 0.8, volume: 0.32 }); tone(82, 0.6, { type: 'sine', slide: 38, volume: 0.45, delay: 0.3 }); },
    clinks: (n, d = 0) => { for (let i = 0; i < n; i++) { const f = 1250 * 1.05 ** i; tone(f, 0.09, { type: 'square', volume: 0.028, delay: d + i * 0.07 }); tone(f * 2.41, 0.16, { type: 'sine', volume: 0.05, delay: d + i * 0.07 }); } },
    deal: (n) => { for (let i = 0; i < n; i++) noise(0.06, { freq: 2500 + (i % 5) * 160, volume: 0.17, delay: i * 0.07 }); },
    flame: () => { noise(1.2, { freq: 260, slide: 1100, q: 0.7, volume: 0.13 }); tone(196, 1.3, { type: 'sine', slide: 277, volume: 0.08 }); },
    puff: () => noise(0.45, { freq: 700, slide: 180, q: 0.6, volume: 0.22 }),
    glass: (d = 0) => { tone(2093, 0.4, { type: 'sine', volume: 0.07, delay: d }); tone(3136, 0.3, { type: 'sine', volume: 0.04, delay: d }); },
    drum: () => { for (let i = 0; i < 40; i++) noise(0.07, { freq: 190, volume: 0.05 + i * 0.007, delay: i * 0.075 }); },
    chord: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 1.1, { volume: 0.13, delay: 0.02 * i })),
    bell: () => { for (const d of [0, 0.42]) { tone(784, 1.1, { type: 'sine', volume: 0.2, delay: d }); tone(1976, 0.6, { type: 'sine', volume: 0.05, delay: d }); } },
  };
  const crackle = setInterval(() => { if (view && !paused && (view.phase === 'candle' || view.phase === 'show') && Math.random() < 0.6) noise(0.03, { freq: 1500 + Math.random() * 2500, volume: 0.02 + Math.random() * 0.03 }); }, 210);

  // ---------- goods cards: each keeps its identity, so that a traded card really crosses the table ----------
  let hands = [[], [], [], []], cardNo = 0;
  function syncHands(v) {
    const pool = [], next = SEATS.map(() => []), lack = [];
    hands.forEach((hand, s) => { const need = v.players[s].cards.slice(); for (const c of hand) { const i = need.indexOf(c.good); if (i >= 0) { need.splice(i, 1); next[s].push({ id: c.id, good: c.good }); } else pool.push(c); } lack.push(need); });
    let fresh = 0, moved = 0;
    lack.forEach((need, s) => need.forEach((good) => { const i = pool.findIndex((c) => c.good === good); if (i >= 0) next[s].push({ ...pool.splice(i, 1)[0], moved: ++moved }); else next[s].push({ id: ++cardNo, good, fresh: ++fresh }); }));
    hands = next.map((l) => l.sort((a, b) => GOOD_IDS.indexOf(a.good) - GOOD_IDS.indexOf(b.good)));
  }
  // Where each card of a hand lies. sets: closed up by kind, for selling
  function spread(s, list, sets) {
    const m = mat(s), y = m.y + (s < 2 ? 104 : 5), n = list.length;
    if (!sets) { const step = n > 5 ? (426 - CARD) / (n - 1) : 86; return list.map((_, i) => ({ x: m.x + 7 + i * step, y, s: 1 })); }
    const kinds = new Set(list.map((c) => c.good)).size, sc = kinds === 5 && n > 5 ? 0.86 : 1, w = CARD * sc, gap = kinds === 5 ? 4 : 8;
    const over = Math.min(30, (426 - kinds * w - (kinds - 1) * gap) / Math.max(1, n - kinds)); let x = m.x + 7, last = null;
    return list.map((c) => { if (last) x += c.good === last ? over : w + gap; last = c.good; return { x, y: y + (1 - sc) * 57, s: sc }; });
  }
  const back = () => ({ x: 720 - CARD / 2, y: 366 });
  function cards(v, o = {}) {
    const state = SEATS.map(() => ({})), all = v.lines.filter((l) => l.card != null);
    for (const l of all) if (!l.pencil && state[l.seat][l.card] !== 'twice') state[l.seat][l.card] = l.twice ? 'twice' : 'promised';
    hands.forEach((hand, s) => {
      const at = spread(s, hand, o.sets && o.sets(s)), num = (c) => (s * 1 + ((c.fresh - 1) % 5) * 4);
      hand.forEach((c, i) => {
        const st = state[s][i] || 'normal', dealt = c.fresh && v.phase === 'deal', key = 'c' + c.id, d = dealt ? num(c) * 70 : c.moved ? (c.moved - 1) * 130 : 0;
        const old = live.get(key), front = () => A.goodCard(c.good, { size: CARD, state: st });
        put(key, old && old.sig.startsWith(c.good + st) ? old.sig : c.good + st, () => (dealt && !snap && !still ? h('div.vt-flip', { style: { '--d': d + 'ms' } }, front(), h('div.vt-back', A.cardBack({ size: CARD }))) : front()), at[i],
          { z: c.moved ? 76 + i : 30 + i, from: dealt ? { ...back(), s: 0.95, o: 0 } : null, dur: c.moved ? 950 : 460, delay: d, exit: 'sold' });
        if (c.moved && !c.timer) { c.timer = true; after(1100 + d, () => { c.moved = 0; c.timer = false; const p = live.get(key); if (p) p.el.style.zIndex = 30 + i; }); }
        if (dealt) after(1600, () => { c.fresh = 0; });
      });
    });
  }

  // ---------- players' mats; the big number rolls ----------
  const showing = [null, null, null, null], rolls = [0, 0, 0, 0];
  const numOf = (s) => { const p = live.get('m' + s); return p && p.el.querySelector('.vi-coins-num'); };
  function roll(s, to, delay) {
    clearInterval(rolls[s]);
    if (showing[s] == null || snap || still || showing[s] === to) { showing[s] = to; const n = numOf(s); if (n) n.textContent = to; return; }
    let t0 = performance.now() + delay; const from = showing[s], dur = Math.min(900, 260 + Math.abs(to - from) * 60);
    rolls[s] = setInterval(() => { const q = Math.min(1, Math.max(0, (performance.now() - t0) / dur)), n = numOf(s); showing[s] = Math.round(from + (to - from) * q); if (n) n.textContent = showing[s]; if (q === 1) { clearInterval(rolls[s]); if (n && to !== from) { n.classList.remove('vt-bump'); void n.getBoundingClientRect(); n.classList.add('vt-bump'); } } }, 40);
  }
  const goal = [null, null, null, null];
  function mats(v, o = {}) {
    for (const p of v.players) {
      const s = p.seat, done = o.done ? o.done.includes(s) : false, leader = v.leaders.includes(s);
      put('m' + s, [p.coins, p.vials, done, leader].join(), () => { const el = A.seatMat({ player: P[s], side: s < 2 ? 'top' : 'bottom', coins: p.coins, vials: p.vials, done, leader, size: 440 }); el.querySelector('.vi-coins-num').textContent = showing[s] ?? p.coins; return el; }, mat(s), { z: o.z ?? 10, o: o.dim && o.dim(s) ? 0.55 : 1, from: { x: mat(s).x, y: mat(s).y + (s < 2 ? -260 : 260) }, dur: 520 });
      if (goal[s] !== p.coins) { goal[s] = p.coins; roll(s, p.coins, o.coinDelay || 0); }
    }
  }

  // ---------- contracts ----------
  let inking = new Set(); // contracts signed just now: the names write themselves
  // o: x, y (centre), s, z, look ('lit' | 'dim' | null), sig (seat -> state), torn: 'rip' | 'still'
  function paper(v, pl, o = {}) {
    const at = o.at || (o.torn ? { x: home(pl.place).x + ({ 2: -30, 4: 30 }[pl.place] || 0), y: home(pl.place).y } : home(pl.place)), s = o.s || 1, pos = { x: at.x - CW / 2 * s, y: at.y - CH / 2 * s, s }, offered = pl.status === 'offered';
    const want = (seat, ink) => (o.sig ? o.sig(seat, ink) : ink === 'real' ? 'gold' : ink === 'vanishing' ? 'gone' : 'ink'), key = 'k' + pl.place, fresh = inking.has(pl.place);
    const sig = JSON.stringify([v.round, pl.status, pl.from, pl.sides.map((x) => [x.cards, x.coins, x.twice.length > 0, x.tag]), o.torn || 0, o.look || 0]), had = live.get(key), swap = had && had.sig !== sig;
    const p = put(key, sig, () => {
      const f = A.fromPlace(pl, P, { size: CW, sig: (x) => (fresh ? 'write' : want(x.seat, x.ink)) }), opt = TURNED[pl.place] ? { ...f, left: f.right, right: f.left, from: f.from === 'left' ? 'right' : 'left' } : f;
      return o.torn ? A.tornContract({ ...opt, still: o.torn === 'still' }) : A.contract({ ...opt, state: offered ? 'offered' : o.look || 'signed' });
    }, pos, { z: o.z ?? 24, enter: 'drop', swap: fresh || (swap && offered) ? 'drop' : null, exit: o.exit || 'crumple', dur: o.dur || 480, o: o.o });
    if (offered) { p.body.classList.toggle('vt-asks', !o.look); return p; }
    if (swap || !had) p.body.classList.toggle('vt-calm', !fresh);
    for (const x of pl.sides) for (const g of p.el.querySelectorAll('.vi-sig-' + (onLeft(pl.place, x.seat) ? 'left' : 'right'))) {
      const to = want(x.seat, x.ink), now = ['write', 'ink', 'gold', 'fade', 'burn', 'gone'].find((c) => g.classList.contains('vi-sig--' + c));
      if (now === to || (now === 'write' && to === 'ink') || ((now === 'fade' || now === 'burn') && to === 'gone' && !snap && o.s > 1)) continue;
      p.body.classList.remove('vt-calm'); A.setSignature(g, to);
    }
    return p;
  }
  function slot(pl, closed) {
    const c = home(pl.place), [a, b] = TURNED[pl.place] ? [pl.seats[1], pl.seats[0]] : pl.seats;
    put('s' + pl.place, closed ? 'shut' : 'open', () => A.placeSlot({ a: P[a], b: P[b], closed, size: CW }), { x: c.x - CW / 2, y: c.y - CH / 2 }, { z: 12, enter: 'fade', fade: 500 });
  }

  // ---------- ribbons from promised cards to contracts ----------
  const cords = { low: h('svg.vt-cords', { viewBox: '0 0 1440 848' }), high: h('svg.vt-cords', { viewBox: '0 0 1440 848' }) }, drawn = { low: new Map(), high: new Map() };
  cords.low.style.zIndex = 27; cords.high.style.zIndex = 52; world.append(cords.low, cords.high);
  const f1 = (n) => n.toFixed(1);
  function route(v, l, i, n) {
    const s = l.seat, low = s > 1, m = mat(s), dir = low ? -1 : 1, coin = l.what === 'coins', c = home(l.place), left = onLeft(l.place, s);
    const x0 = coin ? m.x + 347 : spread(s, hands[s])[l.card].x + CARD / 2, edge = low ? m.y + 7 : m.y + 217, off = (i - (n - 1) / 2) * 13;
    const start = `M${f1(x0)} ${f1(coin ? dish(s).y + dir * 34 : edge)}L${f1(x0)} ${f1(edge)}`;
    if (l.place === 1 || l.place === 3) {
      const way = left ? 1 : -1, tx = c.x + (left ? -CW / 2 + 3 : CW / 2 - 3), ty = c.y + (low ? -58 : 58) + off * 0.85, lane = edge + dir * (18 + i * 10), turn = left ? m.x + 440 : m.x;
      return { x0, edge, end: [tx, ty], d: `${start}Q${f1(x0)} ${f1(lane)} ${f1(x0 + way * 20)} ${f1(lane)}L${f1(turn)} ${f1(lane)}C${f1(turn + way * 62)} ${f1(lane)} ${f1(tx - way * 74)} ${f1(ty)} ${f1(tx)} ${f1(ty)}` };
    }
    const tx = c.x + (low ? (left ? -34 : 34) + off * 0.8 : (left ? -66 : 66) + off), ty = c.y + (low ? CH / 2 - 3 : -CH / 2 + 3), b = 62 + i * 9;
    return { x0, edge, end: [tx, ty], d: `${start}C${f1(x0)} ${f1(edge + dir * b)} ${f1(tx)} ${f1(ty - dir * b)} ${f1(tx)} ${f1(ty)}` };
  }
  const path = (d, stroke, w, o) => h('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o });
  function cord(r, l) {
    const v = GOODS[l.what], col = l.twice ? PALETTE.red : v ? v.color : PALETTE.brass, lit = l.twice ? '#FF9B8C' : v ? v.light : '#FFE9A8', dark = l.twice ? '#5E0D07' : v ? v.dark : '#5E3F0E', [ex, ey] = r.end;
    if (l.pencil) return h('g.vi-ribbon.vi-ribbon--pencil', path(r.d, '#140803', 6, { opacity: 0.4 }), path(r.d, lit, 3.6, { 'stroke-dasharray': '1 10' }), h('circle', { cx: ex, cy: ey, r: 5, fill: lit, stroke: '#140803', 'stroke-width': 1.4 }));
    const w = l.twice ? 9 : 6.5, knob = (x, y) => [h('circle', { cx: x, cy: y, r: 7.5, fill: col, stroke: dark, 'stroke-width': 2 }), h('circle', { cx: x - 2, cy: y - 2, r: 2.3, fill: lit })];
    return h(`g.vi-ribbon.vi-ribbon--${l.twice ? 'twice' : 'signed'}`, path(r.d, '#120804', w + 2, { opacity: 0.4, transform: 'translate(2 4)' }), path(r.d, dark, w + 3), path(r.d, col, w, { class: 'vi-ribbon-body' }),
      l.twice ? path(r.d, '#FFE3DC', 3.2, { 'stroke-dasharray': '12 11', class: 'vi-ribbon-dash' }) : path(r.d, lit, 1.8, { opacity: 0.85, transform: 'translate(-1 -1.4)' }), knob(ex, ey), l.what === 'coins' || knob(r.x0, r.edge));
  }
  function ribbons(v, o = {}) {
    const groups = {}, want = { low: new Map(), high: new Map() }, red = {};
    if (!o.none) v.lines.forEach((l) => (groups[l.place + '-' + l.seat] = groups[l.place + '-' + l.seat] || []).push(l));
    // promises with a longer way to go leave closer to the cards, so they cross as little as possible
    for (const g in groups) groups[g].forEach((l, i) => { const r = route(v, l, i, groups[g].length); want[l.twice && o.lift ? 'high' : 'low'].set(`${g}-${l.what}-${i}`, [`${l.pencil}${l.twice}${r.d}`, r, l]); if (l.twice) { const q = l.seat + l.what; (red[q] = red[q] || { seat: l.seat, xs: [], edge: r.edge }).xs.push(r.x0); } });
    for (const lay of ['low', 'high']) {
      for (const [key, x] of drawn[lay]) if (!want[lay].has(key) || want[lay].get(key)[0] !== x.sig) { x.g.remove(); drawn[lay].delete(key); }
      const add = [...want[lay]].filter(([key]) => !drawn[lay].has(key));
      for (const [key, [sig, r, l]] of add) { const g = cord(r, l); if (!snap && !still) g.classList.add('vt-new'); l.twice ? cords[lay].append(g) : cords[lay].prepend(g); drawn[lay].set(key, { sig, g }); }
    }
    cords.low.style.opacity = o.fade ?? 1;
    // one tag per promise made twice, hanging from the cards themselves
    const used = {};
    for (const q in red) {
      const { seat, xs, edge } = red[q], m = mat(seat), low = seat > 1, w = 190; let x = xs.reduce((a, b) => a + b) / xs.length - w / 2; x = Math.min(m.x + 440 - w, Math.max(m.x, x));
      const row = (used[seat] = used[seat] || []); let line = 0; while (row.some((r) => r.line === line && Math.abs(r.x - x) < w + 4)) line++; row.push({ line, x });
      put('w' + q, 'x', () => A.twiceSign({ size: w }), { x, y: low ? edge - 52 - line * 36 : edge + 15 + line * 36 }, { z: o.lift ? 54 : 34, enter: 'stamp', o: o.tagFade ?? 1 });
    }
  }

  // ---------- signs ----------
  function call(text, sub, o = {}) {
    const w = o.w || 460, y = o.y ?? 556;
    return put('call', text + '|' + (sub || '') + w, () => A.promptSlip(text, { width: w, sub: sub || null, big: o.big }), { x: (o.x ?? 720) - w / 2, y }, { z: 80, enter: 'unroll', swap: 'unroll', dur: 420 });
  }
  const twistNow = (v, o = {}) => {
    const t = v.twist; if (!t) return;
    const good = t.good && GOODS[t.good].name, short = { gold: `${good} sells for double`, rotten: `${good} sells for nothing`, basket: `One of each: +${v.pays.basket}`, pockets: `Promise up to ${money(v.limits.coins)}`, insults: `Accuse wrongly: pay only ${v.pays.wrong}`, judge: `Caught fakers pay ${v.pays.fake}`, leaky: 'One extra vanishing ink', honesty: `Honest swap: +${v.pays.honest} each` }[t.id];
    put('twist', 'small' + t.id + v.round, () => h('div', A.twistCard(t.id, { good: t.good, compact: true, short, pays: v.pays, size: 250 }), h('div.vt-round', `Round ${v.round} of ${v.rounds}`)), { x: o.x ?? 595, y: o.y ?? 207 }, { z: o.z ?? 22, enter: 'drop' });
  };
  const sheet = (w, ht, seed, ...kids) => h('div.vt-sheet', { style: { width: w + 'px', height: ht + 'px' } }, A.parchment(w, ht, { size: w, seed }), h('div.vt-on', ...kids));
  // Small things around the contracts: what sets are worth, the honest bonus, the burning time
  function tariff(v, at) {
    const list = v.prices[GOOD_IDS.find((g) => g !== (v.twist && v.twist.good))];
    put('tariff', list.join(), () => sheet(122, 128, 31, h('b.vt-cap', v.lastRound ? 'Sets: double' : 'Sets pay'), h('div.vt-tariff', [1, 2, 3, 4].map((n) => h('div', h('i', n), h('span', n > 1 ? 'alike' : 'card'), h('b', list[n]))))), at, { z: 14, enter: 'drop' });
  }
  function furniture(v, haggling) {
    const far = Math.min(dx * 0.42, 60); tariff(v, { x: 858 + far, y: 8 - dy });
    put('bonus', String(v.pays.honest), () => sheet(130, 116, 47, h('b.vt-cap', 'Honest swap'), h('div.vt-plus', '+' + v.pays.honest), h('small', 'to each of you')), { x: 456 - far, y: 724 + dy }, { z: 14, enter: 'drop' });
    if (haggling) {
      put('time', 'x', () => h('div.vt-time', A.candle({ size: 76, burn: 1 })), { x: 488 - far, y: 27 - dy }, { z: 14, enter: 'drop' }); burn();
      if (v.bargain && !v.bargain.minuteUsed) put('minute', 'x', () => h('button.vt-minute', { onclick: () => api.act({ type: 'addMinute' }) }, h('b', '+1'), h('span', 'minute')), { x: 866 + far, y: 742 + dy }, { z: 14, enter: 'fade' });
    }
  }
  let burnt = '', clock = { dur: 0 };
  function burn() {
    const p = live.get('time'); if (!p) return;
    const left = api.timeLeft(), q = left == null || !clock.dur ? 1 : Math.max(0, Math.min(1, left / clock.dur)), step = (Math.round(q * 70) / 70).toFixed(3);
    if (p.burnt === step) return; p.burnt = step; p.body.firstChild.replaceChildren(A.candle({ size: 76, burn: Number(step) }));
  }
  const wick = setInterval(burn, 1000);

  // ---------- backgrounds ----------
  const wide = (el) => { el.setAttribute('viewBox', `${-dx} ${-dy} ${1440 + 2 * dx} ${848 + 2 * dy}`); el.style.width = 1440 + 2 * dx + 'px'; el.style.height = 848 + 2 * dy + 'px'; return el; };
  const ground = (key, make, z = 0) => put(key, [dx, dy].map(Math.round).join(), () => wide(make()), { x: -dx, y: -dy }, { z, enter: 'fade', fade: 600 });
  const table = () => { ground('top', () => A.tableTop({ bare: true })); if (!(['bargain', 'last', 'candle'].includes(view.phase) || (view.deal && view.deal.step === 'cards'))) return;
    put('scales', 'x', () => A.prop('scales', { size: 132, tilt: 0.35 }), { x: 290 - dx * 0.7, y: 420 }, { z: 2, enter: 'fade' }); put('wax', 'x', () => A.prop('inkwell', { size: 104 }), { x: 1032 + dx * 0.7, y: 430 }, { z: 2, enter: 'fade' }); };
  const house = (dark, lamp = true) => { ribbons({ lines: [] }, { none: true }); ground('house' + dark, () => A.countingHouse({ dark, bare: true })); if (lamp) put('lamp', 'x', () => A.prop('lamp', { size: 186 }), { x: 26 - dx, y: 474 }, { z: 1, o: dark ? 0.75 : 1 }); };
  const night = (key, holes, depth, z = 40) => put('night', key, () => wide(A.nightVeil(holes, { depth })), { x: -dx, y: -dy }, { z, enter: 'fade', swap: 'glow', fade: 600 });

  // ---------- the phases ----------
  let step = '', at = 0, paused = false, news = null, trusted = false;
  const beatsOf = (v) => { // when, inside a step, something more happens: [milliseconds, sound]
    const S0 = () => {};
    if (v.phase === 'deal' && v.deal.step === 'twist') return [[900, () => { S.slip(); S.glass(0.15); }]];
    if (v.phase === 'bargain') return [[40000, S0]];
    if (v.phase === 'candle') return [[13000, S0], [26000, S0]];
    if (v.phase === 'show' && v.show.step === 'result') { const t = v.show.tests[v.show.index]; return [[650, S.seal], [1150, S0], ...(t.tears ? [[1900, S.rip], [2900, S0]] : [])]; }
    if (v.phase === 'reveal' && v.reveal.step === 'move') return v.reveal.outcome.kind === 'swindle' ? [[1400, S.puff]] : v.reveal.outcome.kind === 'liars' ? [[80, S.puff]] : [[60, S0]];
    if (v.phase === 'swindle' && !v.swindle.none) return [[2600, S.quill], [5200, S.fade], [7600, S.puff]];
    if (v.phase === 'unmask' && v.unmask.step === 'patron') return [[900, S0]];
    return [];
  };
  const stepOf = (v) => [v.phase, v.round, ...['deal', 'show', 'reveal', 'market', 'unmask'].map((b) => v[b] && [v[b].step, v[b].index, v[b].seat].join())].join('|');

  const scenes = {
    patron(v) {
      house(0);
      put('title', 'x', () => A.titleSign({ size: 470 }), { x: 485, y: 42 - dy * 0.5 }, { z: 6, enter: 'drop' });
      P.forEach((p, i) => { const sealed = !v.waiting.includes(i); put('e' + i, String(sealed), () => A.envelope({ player: p, size: 220, state: sealed ? 'sealed' : 'unsealed' }), { x: 260 + i * 236, y: sealed ? 444 : 430 }, { z: 8, from: { x: 610, y: 900 }, delay: i * 110, dur: 600 }); });
      call('Somebody rich is paying you in secret.', 'Pick up your phone. Tell nobody. Or lie about it.', { w: 780, y: 690 });
    },
    deal(v) {
      table(); mats(v); cards(v); ribbons(v, { none: true });
      const t = v.twist;
      if (v.deal.step === 'twist') {
        const up = at > 0 || snap;
        put('twist', up ? 'big' : 'back', () => (up ? A.twistCard(t.id, { good: t.good, text: t.text, size: 600 }) : A.twistBack({ size: 600 })), { x: 420, y: 262 }, { z: 60, enter: 'drop', swap: 'turn', exit: 'fade' });
        put('ribbon', String(v.round), () => A.banner(v.lastRound ? 'Last round: sales double!' : `Round ${v.round} of ${v.rounds}`, { width: v.lastRound ? 500 : 420, color: v.lastRound ? '#8E2447' : undefined }), { x: v.lastRound ? 470 : 510, y: 164 }, { z: 61, enter: 'unroll' });
        call(v.round === 1 ? 'Everybody has two vanishing inks.' : 'Fresh vanishing ink for everybody.', v.round === 1 ? 'Real ink must deliver. Vanishing ink pays nothing.' : v.lastRound ? 'On a tie, whoever lied less wins.' : 'Real ink must deliver. This one never does.', { w: 520, y: 620 });
      } else {
        twistNow(v); furniture(v); v.places.forEach((p) => slot(p));
        if (v.lastRound) call('One card for one card. No coins.', 'That is all you may swap in the last round.', { w: 500 });
        else call('Fresh goods for everybody.', v.twist.id === 'rotten' ? 'Nobody buys them, but patrons still pay for them.' : 'Four alike pay best. Who has yours?', { w: 460 });
      }
    },
    bargain(v) {
      table(); mats(v, { done: SEATS.filter((s) => v.players[s].done) }); twistNow(v); furniture(v, true); cards(v);
      const owing = desk(v); ribbons(v);
      const early = v.round === 1 && at === 0 && !v.log.length;
      if (v.places.every((p) => p.status === 'signed')) call('Everything is signed!', newsText(news));
      else call(v.lastRound ? 'One card for one card.' : 'Make a deal. Any deal.', newsText(news) || (v.lastRound ? 'No coins in the last round.' : early ? 'Try: “I have two teas. Who has silk?”' : 'Talk first. Then write it on your phone.'));
      bells(owing);
    },
    last(v) {
      table(); mats(v); twistNow(v); furniture(v, true); cards(v);
      const owing = desk(v); ribbons(v, { fade: 0.75 }); bells(owing);
      const w = v.waiting.map(name); call('Last call. Answer your offers!', newsText(news) || (w.length ? `Waiting for ${and(w)}` : 'You may still write one more.'));
    },
    candle(v) {
      table(); mats(v, { done: SEATS.filter((s) => v.players[s].done), z: 10 }); cards(v); ribbons(v, { lift: true, fade: 0.5 });
      const on = v.places.filter((p) => p.status === 'signed'); night('all' + on.map((p) => p.place), on.map((p) => ({ ...home(p.place), r: 215 })), 0.56);
      on.forEach((p) => paper(v, p, { look: 'lit', z: 50 }));
      call('Who is lying?', at === 1 ? 'Catch your own partner, and you keep your goods.' : `Catch a fake: win ${v.pays.fake}. Accuse an honest name: pay ${v.pays.wrong}.`, { w: 514, y: 552, big: 40 });
    },
    show(v) {
      const q = v.show, now = q.tests[q.index], placing = q.step === 'place', big = !placing;
      table(); mats(v); cards(v); ribbons(v, { lift: placing, fade: placing ? 0.5 : 0, tagFade: placing ? 1 : 0 });
      const on = v.places.filter((p) => p.status === 'signed'), mid = { x: 720, y: 302 };
      night(placing ? 'all' : 'one' + now.place, placing ? on.map((p) => ({ ...home(p.place), r: 215 })) : [{ x: 720, y: 330, r: 470 }], placing ? 0.56 : 0.8);
      const result = q.step === 'result', bad = now.result === 'fake', other = v.places[now.place - 1].sides.find((x) => x.seat === now.other);
      for (const p of on) {
        const here = big && p.place === now.place, ripped = p.torn && !(here && result && now.tears && at < 3);
        paper(v, p, { at: here ? mid : null, s: here ? BIG : 1, z: here ? 62 : placing ? 50 : 25, look: ripped ? null : placing || here ? 'lit' : null, torn: ripped ? (here && result && now.tears ? 'rip' : 'still') : null, dur: 560, o: big && !here && UNDER.includes(p.place) ? 0 : 1,
          sig: (seat, ink) => { if (here && result && seat === now.signer) return bad ? (at < 3 && now.tears ? 'burn' : now.tears ? 'gone' : 'burn') : 'gold'; if (here && result && now.tears && seat === now.other) return at < 4 || !ink ? 'ink' : ink === 'real' ? 'gold' : 'fade'; return ink === 'real' ? 'gold' : ink === 'vanishing' ? 'gone' : 'ink'; } });
      }
      q.tests.forEach((t, i) => {
        if (i < q.index) return; const here = big && i === q.index, same = big && !here && t.place === now.place, c = here || same ? mid : home(t.place), sc = here || same ? BIG : 1, x = c.x + (onLeft(t.place, t.signer) ? -71 : 71) * sc, n = t.testers.length;
        const burning = here && q.step === 'flame', s = here ? 1.16 : 0.74, w = 110 * s, gap = here ? w - 12 : 58, low = t.place === 3 && !here && !same, out = onLeft(t.place, t.signer) ? -1 : 1; // no room below the lowest contract: stand beside it
        if (here && result && at > 1) return;
        t.testers.forEach((who, j) => { const p = put(`t${t.place}-${t.signer}-${who}`, 'x', () => A.testCandle(name(who), { player: P[who], size: 110 }), { x: low ? c.x + out * (178 + j * 58) - w / 2 : x - w / 2 + (j - (n - 1) / 2) * gap, y: low ? c.y - 4 : here ? c.y + 152 : same ? c.y + 162 : Math.min(c.y + 60, 764 + dy), s }, { z: 66 + j, o: big && !here && !same ? 0 : 1, from: { x: dish(who).x - 180, y: dish(who).y - 60, s: 0.7 }, delay: placing ? j * 160 + i * 90 : 0, dur: placing ? 1100 : 560 }); p.body.classList.toggle('vt-rise', burning); });
      });
      if (placing) return call('The candles are lit.', null, { w: 440, y: 588 });
      if (result && at > 0) put('stamp', now.result + q.index, () => A.stamp(bad ? 'Fake!' : 'Real!', { size: 214 }), { x: 720 + (onLeft(now.place, now.signer) ? -142 : 142) - 107, y: bad ? 356 : 268 }, { z: 70, enter: 'slam' });
      const them = and(now.testers.map(name)), lone = now.testers.length === 1, O = { w: 760, y: at > 1 && result ? 506 : 600, big: 40 };
      if (!result || at < 1) return call(`${them} ${lone ? 'does' : 'do'} not believe ${name(now.signer)}...`, `The name on the contract with ${name(now.other)}`, O);
      const d = now.debts[0], who = bad ? name(now.signer) : them, pay = bad ? `${who} pays ${them} ${d.coins}${lone ? '' : ' each'}` : `${who} ${lone ? 'pays' : 'pay'} ${name(now.signer)} ${d.coins}${lone ? '' : ' each'}`;
      let sub = 'After the goods are sold.';
      if (bad && at >= 3) sub = `Torn up. Nothing on it moves. ${name(now.other)} keeps everything.`;
      if (bad && now.tears && at >= 4 && other.ink) sub = other.ink === 'vanishing' ? `${name(now.other)} was fake too! But nobody accused it, so no fine.` : `${name(now.other)} meant it, and keeps everything.`;
      call(`${bad ? 'Fake' : 'Real'}! ${pay}.`, sub, O);
    },
    reveal(v) {
      const r = v.reveal, moved = r.step === 'move', pl = v.places[r.place - 1], [a, b] = r.seats, o = r.outcome;
      table(); mats(v, { coinDelay: 750 }); cards(v); ribbons(v, { none: true });
      night(moved ? 'move' : 'one', [{ x: 720, y: 330, r: 470 }], moved ? 0.34 : 0.8);
      for (const p of v.places) if (p.status === 'signed') { const here = p.place === r.place; paper(v, p, { at: here ? { x: 720, y: 302 } : null, s: here ? BIG : 1, z: here ? 62 : 25, look: here ? 'lit' : null, torn: p.torn ? 'still' : null, dur: 640, o: !here && UNDER.includes(p.place) ? 0 : 1, sig: (seat, ink) => (ink === 'real' ? 'gold' : ink === 'vanishing' ? (here ? 'fade' : 'gone') : 'ink') }); }
      const C = { w: 760, y: 506, big: 40 };
      if (r.index === 0 && trusted && r.step === 'lift') return call('Nobody accused anybody.', 'How sweet. How foolish.', C);
      if (!moved) { const x = pl.sides.find((q) => q.seat === (r.step === 'second' ? b : a)); return call(r.step === 'lift' || !x.ink ? `${name(a)} and ${name(b)}. Did they mean it?` : `${name(x.seat)} ${x.ink === 'real' ? 'meant it.' : 'signed in vanishing ink!'}`, r.step === 'lift' ? r.total === 1 ? 'The only contract left standing.' : `Contract ${r.index + 1} of ${r.total}` : `${name(x.seat)} promised ${stuff(x)}`, C); }
      const L0 = pl.sides[0], R0 = pl.sides[1];
      if (o.kind === 'honest') call(`Honest work. ${money(o.bonus)} each.`, `${name(a)} and ${name(b)} kept their word.`, C);
      else if (o.kind === 'fair') call('Fair, but no bonus.', !L0.cards.length || !R0.cards.length ? 'The bonus needs goods from both sides.' : `Swapping ${L0.cards.find((c) => R0.cards.includes(c)) || 'like'} for the same earns nothing extra.`, C);
      else if (o.kind === 'liars') call('Two liars, one contract.', 'Nothing moves. Both inks are gone.', C);
      else { const f = pl.sides.find((q) => q.seat === o.faker), g = pl.sides.find((q) => q.seat === o.victim); if (at > 0) call(`${name(o.faker)} pays ${name(o.victim)} with fresh air.`, `${name(o.victim)} gave ${stuff(g)} and got nothing.`, C); else call(`${name(o.victim)} gives ${stuff(g)}...`, `...and waits for ${stuff(f)}.`, C); }
    },
    market(v) {
      const q = v.market, order = ['sell', 'debts', 'vials', 'wait'], n = order.indexOf(q.step), sold = (s) => v.market.sums[s].sales != null;
      table(); mats(v, { coinDelay: 650, done: q.step === 'wait' ? q.ready : [] }); cards(v, { sets: sold }); ribbons(v, { none: true });
      for (const s of SEATS) if (sold(s)) { const at0 = spread(s, hands[s], true); for (const set of q.sums[s].sales.sets) { const l = hands[s].findIndex((c, i) => c.good === set.good && (!hands[s][i + 1] || hands[s][i + 1].good !== set.good)), p = at0[l]; put(`v${s}${set.good}`, `${set.count}=${set.coins}`, () => h('div.vt-price', { class: set.coins ? '' : 'zero' }, A.coin({ size: 27 }), h('b', set.coins)), { x: p.x + 41 * p.s - 41, y: mat(s).y + (s < 2 ? 207 : -17) }, { z: 48, enter: 'pop' }); } }
      book(v, n); twistNow(v, { x: 516, y: 58 }); tariff(v, { x: 802, y: 52 }); put('bales', 'x', () => A.prop('bales', { size: 210 }), { x: 615, y: 684 + dy * 0.5 }, { z: 2, enter: 'fade' });
      if (q.step === 'sell') { const x = q.sums[q.seat]; call(`${name(q.seat)} sells for ${x.sales.total}.`, [...x.sales.sets.map((z) => `${z.count} ${z.good} = ${z.coins}`), ...(x.sales.basket ? [`full basket = ${x.sales.basket}`] : [])].join(', ') || 'Nothing left to sell.', { w: 520 }); }
      else if (q.step === 'debts') call('Now pay for the accusations.', q.payments.some((p) => p.paid < p.owed) ? 'Whoever runs out of coins is forgiven.' : null, { w: 500 });
      else if (q.step === 'vials') call(q.vialsUsed.some((x) => x) ? 'So that is who used vanishing ink!' : 'Nobody used vanishing ink.', q.vialsUsed.some((x) => x) ? null : 'Not one drop. Suspicious.', { w: 516 });
      else call(v.lastRound ? 'The market is closed.' : 'New goods next round.', q.note || (v.lastRound ? 'Now for the secrets. Tap your phone.' : 'All of these are sold. Tap your phone.'));
      if (n === 1) for (const s of SEATS) fines(v, s);
      if (n >= 2) for (const s of SEATS) q.step === 'vials' ? used(s, q.vialsUsed[s]) : story(v, s);
    },
    swindle(v) {
      const w = v.swindle; house(0.35);
      put('frame', String(!!w.none), () => A.frame({ width: 690, height: 510, title: 'Swindle of the night' }), { x: 375, y: 36 }, { z: 8, enter: 'drop' });
      if (w.none) { put('blank', 'x', () => sheet(560, 372, 5, h('div.vt-none', 'This frame', h('br'), 'is empty.')), { x: 440, y: 100 }, { z: 7 }); return call('No swindles tonight.', 'Deeply suspicious.', { w: 640, y: 620, big: 44 }); }
      const seats = [[0, 1], [1, 2], [2, 3], [0, 3], [0, 2], [1, 3]][w.place - 1], side = (s) => ({ seat: s, cards: s === w.faker ? w.promised.cards : w.got.cards, coins: s === w.faker ? w.promised.coins : w.got.coins, signed: true, twice: [], tag: null, ink: null });
      const pl = { place: w.place, seats, status: 'signed', from: seats[0], to: seats[1], torn: false, sides: seats.map(side) };
      paper({ ...v, round: 's' + w.round }, pl, { at: { x: 720, y: 280 }, s: 2.12, z: 9, sig: (s) => (s === w.faker ? (at > 1 ? 'fade' : 'ink') : 'gold') });
      const C = { w: 900, y: 610, big: 42 };
      if (at === 0) call(`Round ${w.round}: ${name(w.faker)} and ${name(w.victim)}`, 'Let us remember this one together.', C);
      else if (at === 1) call(`${name(w.faker)} promised ${stuff(w.promised)}.`, `${name(w.victim)} promised ${stuff(w.got)}, and meant it.`, C);
      else if (at === 2) call('And then...', 'In slow motion.', C);
      else call(`${name(w.faker)} took ${stuff(w.got)} and gave nothing.`, 'Somebody owes somebody an apology.', C);
    },
    unmask(v) {
      const u = v.unmask, row = u.rows[u.index], s = u.seat, open = u.step !== 'envelope'; house(0);
      // the open envelope is drawn 140 lower than the closed one, so it starts exactly where that one lay
      if (open) put('letter' + s, 'x', () => A.envelope({ player: P[s], state: 'open', good: row.patron.good, size: 260 }), { x: 306, y: 137, s: 1.5 }, { z: 20, from: { x: 525, y: 214 - 210, s: 1.5 }, dur: 700, delay: 250 });
      else put('env' + s, 'x', () => A.envelope({ player: P[s], size: 260 }), { x: 525, y: 214, s: 1.5 }, { z: 20, enter: 'drop', exit: 'now' }).body.classList.add('vt-tremble');
      if (open) put('bill' + s, `${at > 0 || snap || u.step === 'total'}${u.step}`, () => sheet(430, 330, 11 + s,
        h('div.vt-bill', h('div', h('span', row.cards ? `${row.cards} ${row.patron.good} sold, ${row.patronCoins / row.cards} coins each` : `Not one ${row.patron.good} sold!`), pile(row.cards, 62, 226, () => A.goodIcon(row.patron.good, { size: 62 })), h('b', '+' + row.patronCoins)), u.step === 'total' ? h('div.new', h('span', row.vials ? `${row.vials} vanishing ink never used` : 'Every drop of ink was used'), pile(row.vials, 34, 226, () => A.vial({ size: 34 })), h('b', '+' + row.vials)) : h('div.blank'))), { x: 740, y: 134 }, { z: 19, from: { x: 500, y: 130, o: 0 }, dur: 640 });
      call(open ? `${name(s)} worked for ${row.patron.name}!` : `Who was ${name(s)} working for?`, open ? null : u.index < 3 ? 'Say your guess out loud. Now.' : 'On a tie, whoever lied less wins.', { w: open ? 720 : 620, y: open ? 22 : 74, big: 42 });
      u.ranking.forEach((who, i) => { const r = u.rows.find((x) => x.seat === who), known = r.vials != null; plate(who, i, r, known, who === s); });
    },
    end(v) {
      const f = v.final, top = f.winners.map(name), T0 = f.awards.trustworthy, B = f.awards.shameless; house(0, false);
      put('laurel', 'x', () => A.laurel({ size: 236 }), { x: 602, y: 2 }, { z: 6, enter: 'drop' });
      put('champ', f.winners.join(), () => h('div.vt-champ', h('div', f.winners.map((s) => token(P[s], f.winners.length > 1 ? 44 : 62))), h('b', { class: f.rows[0].total > 99 ? 'long' : '' }, f.rows[0].total)), { x: 620, y: 40 }, { z: 8, enter: 'pop' });
      put('crown', top.join(), () => A.banner(top.length > 1 ? `${and(top)} share it!` : `${top[0]} is the richest!`, { width: 520, color: '#8E2447' }), { x: 460, y: 212 }, { z: 9, enter: 'unroll' });
      const award = (key, kind, x, title, who, note) => put(key, 'x', () => h('div.vt-award', A.medal(kind, { size: 116 }), sheet(224, 146, x, h('small', title), h('b', { class: who.length > 14 ? 'long' : '' }, who), h('small', note))), { x: x < 720 ? x - dx * 0.4 : x + dx * 0.4, y: 86 }, { z: 6, enter: 'drop' });
      award('trust', 'trust', 118, 'Most trustworthy', T0.seats.length ? and(T0.seats.map(name)) : 'Nobody', T0.signed ? `${T0.real} of ${T0.signed} real` : 'Nothing was signed');
      award('shame', 'shameless', 974, 'Most shameless', B.seats.length ? and(B.seats.map(name)) : 'Nobody.', B.seats.length ? `${B.count} vanished name${B.count === 1 ? '' : 's'}` : 'We do not believe it.');
      f.rows.forEach((r, i) => put('r' + r.seat, 'x', () => h('div.vt-final', { class: f.winners.includes(r.seat) ? 'won' : '' }, sheet(302, 330, 60 + i,
        h('div.vt-who', h('i', r.place), token(P[r.seat], 30), h('b', { class: name(r.seat).length > 8 ? 'long' : '' }, name(r.seat))), h('div.vt-half', A.patronPortrait(r.patron.good, { size: 100 }), h('div', h('small', 'worked for'), h('b', r.patron.name))),
        h('div.vt-sum', h('span', 'On the table'), h('b', r.coins), h('span', `${r.cards} ${r.patron.good} sold`), h('b', '+' + r.patronCoins), h('span', 'Unused ink'), h('b', '+' + r.vials)), h('div.vt-total', r.total))), { x: 98 - dx * 0.4 + i * (314 + dx * 0.27), y: 306 }, { z: 7, from: { x: 98 + i * 314, y: 900 }, delay: i * 130, dur: 640 }));
      const level = f.rows.filter((r) => r.total === f.rows[0].total);
      call(f.tieBreak === 'lies' ? `A tie! Fewer lies win: ${level[0].lies} against ${and(level.slice(1).map((r) => r.lies))}.` : f.tieBreak === 'shared' ? (f.rows[0].lies ? `Level on coins and on lies: ${f.rows[0].lies} each.` : 'Level on coins, and not one lie between them.') : `Nobody worked for ${PATRONS[f.orphan].name}.`, null, { w: 620, y: 650, big: 27 });
    },
  };

  // All six places, for haggling and the last call. Gives back who owes an answer
  function desk(v) {
    const owing = {}, last = v.phase === 'last';
    for (const p of v.places) {
      if (p.status === 'empty' || p.status === 'closed') slot(p, p.status === 'closed' || (last && !p.live)); else paper(v, p, { look: last && !p.live ? 'dim' : null });
      if (p.status === 'offered' && (!last || p.live)) (owing[p.to] = owing[p.to] || []).push(p.from);
    }
    return owing;
  }
  // A letter pops up at the name plate of everybody who owes an answer
  function bells(owing) { for (const s in owing) { const m = mat(+s), n = owing[s].length; put('q' + s, String(n), () => h('div.vt-letter', A.dealPicture('answer', { size: 74 }), n > 1 && h('b', n)), { x: m.x + 218, y: m.y + (s < 2 ? 34 : 152) }, { z: 36, enter: 'pop' }); } }
  function newsText(e) {
    if (!e) return null; const b = name(e.by), t = name(e.to);
    return { offer: `${b} sent ${t} an offer`, change: `${b} changed the offer to ${t}`, counter: `${b} wants other terms from ${t}`, refuse: `${b} refused ${t}`, takeBack: `${b}’s offer is off the table`, back: `${b}’s offer to ${t} came back`, sign: `${b} and ${t} signed!`, expire: `${b} never answered ${t}` }[e.kind];
  }
  // The account book in the middle of the market
  function book(v, n) {
    const q = v.market, s = Math.min(0.86, (524 + dx * 1.2) / 620), row = (x) => { const p = x.seat, on = q.step === 'sell' && q.seat === p, deals = x.contracts + x.bonus, sg = (z) => (z > 0 ? '+' + z : z < 0 ? '−' + -z : '0');
      return h('div.vt-row', { class: on ? 'on' : '' }, h('span.n', token(P[p], 24), h('b', { class: name(p).length > 7 ? 'long' : '' }, name(p))), h('b', x.start), h('b', sg(deals)), h('b', x.sales ? '+' + x.sales.total : ''), h('b', { class: x.debts < 0 ? 'bad' : '' }, x.debts == null ? '' : sg(x.debts)), h('b.t', v.players[p].coins)); };
    put('book', 'x', () => h('div.vt-book', A.ledger({ size: 620 }), h('div.vt-rows')), { x: 720 - 310 * s, y: 228, s }, { z: 20, enter: 'drop' }).el.querySelector('.vt-rows').replaceChildren(h('div.vt-row.head', h('span', `Round ${v.round}`), h('span', 'had'), h('span', 'deals'), h('span', 'sales'), h('span', 'fines'), h('span', 'now')), ...q.sums.map(row));
  }
  const noteAt = (s, w, ht) => ({ x: s === 0 || s === 3 ? mat(s).x + 4 : mat(s).x + 436 - w, y: s < 2 ? mat(s).y + 254 : mat(s).y - 30 - ht });
  function used(s, n) { put('u' + s, String(n), () => sheet(300, 104, 80 + s, h('div.vt-used', n ? Array.from({ length: n }, () => A.vial({ full: false, size: 34 })) : A.vial({ size: 34 }), h('b', n ? `used ${n}` : 'used none'))), noteAt(s, 300, 104), { z: 46, enter: 'pop' }); }
  function fines(v, s) {
    const pay = v.market.payments, l = [...pay.filter((p) => p.from === s).map((p) => [`Pays ${p.paid}${p.paid < p.owed ? ` of ${p.owed}` : ''} to ${name(p.to)}`, 'bad']), ...pay.filter((p) => p.to === s).map((p) => [`Gets ${p.paid} from ${name(p.from)}`, ''])];
    if (l.length) { const ht = 24 + l.length * 36; put('d' + s, 'x', () => sheet(330, ht, 70 + s, h('div.vt-story.few', l.map(([t, c]) => h('p', { class: c }, t)))), noteAt(s, 330, ht), { z: 46, enter: 'unroll' }); }
  }
  const icons = (t) => h('span.vt-goods', t.cards.map((g) => A.goodIcon(g, { size: 27 })), t.coins ? A.coin({ label: t.coins, size: 26 }) : null);
  // What happened to this merchant and why: it stays up while everybody argues
  function story(v, s) {
    const l = [];
    for (const p of v.places) if (p.status === 'signed' && p.seats.includes(s)) {
      const me = p.sides.find((x) => x.seat === s), you = p.sides.find((x) => x.seat !== s), w = name(you.seat);
      l.push(p.torn ? [['Torn up: contract with ', w]] : me.ink === 'real' && you.ink === 'real' ? [['Gave ', w, icons(me), 'got', icons(you)]] : me.ink === 'real' ? [['Gave ', w, icons(me), 'got air!'], 'bad'] : you.ink === 'real' ? [['Took', icons(you), 'from ', w, ' for nothing'], 'sly'] : [['Lied to ', w, ', who lied back'], 'sly']);
    }
    const pay = v.market.payments, out = pay.filter((p) => p.from === s), got = pay.filter((p) => p.to === s);
    if (out.length) l.push([[`Fined: ${out.map((p) => `${p.paid}${p.paid < p.owed ? ` of ${p.owed}` : ''} to ${name(p.to)}`).join(', ')}`], 'bad']);
    if (got.length) l.push([[got.length > 1 && got.every((p) => p.paid === got[0].paid) ? `Won: ${got[0].paid} each from ${and(got.map((p) => name(p.from)))}` : `Won: ${got.map((p) => `${p.paid} from ${name(p.from)}`).join(', ')}`]]);
    if (!l.length) l.push([['Signed nothing. Trusted nobody.']]);
    const few = l.length < 5 && P.every((p) => p.name.length < 9), ht = 26 + l.length * (few ? 35 : 27); put('n' + s, 'x' + v.round, () => sheet(432, ht, 90 + s, h('div.vt-story' + (few ? '.few' : ''), l.map(([t, c]) => h('p', { class: (c || '') + (t.length === 1 && t[0].length > 36 ? ' tight' : '') }, t)))), noteAt(s, 432, ht), { z: 46, enter: 'unroll' });
  }
  // n small pictures in a row, closing up to fit
  const pile = (n, w, room, make) => h('div.vt-pile', { style: { '--lap': (n > 1 ? Math.min(4, (room - w) / (n - 1) - w) : 0) + 'px' } }, Array.from({ length: n }, make));
  // One merchant on the counter during the unmasking, in order of wealth
  function plate(who, i, r, known, on) {
    put('p' + who, [r.total, known, on, i, r.patron && 1].join(), () => h('div.vt-plate', { class: on ? 'on' : '' }, sheet(290, 118, 20 + who, h('i', i + 1), h('div', h('span', token(P[who], 24), h('b', { class: name(who).length > 7 ? 'long' : '' }, name(who))), h('small', r.patron ? `${r.coins} + ${r.patronCoins}${known ? ' + ' + r.vials : ''}` : 'still sealed')), h('strong', { class: r.total > 99 ? 'long' : '' }, r.total))),
      { x: 226 - dx * 0.6 + i * (298 + dx * 0.4), y: on ? 650 : 666 }, { z: on ? 15 : 14, dur: 700 });
  }

  // ---------- events: sounds, and things that fly ----------
  const heard = {
    ready: () => S.seal(), deal: () => S.slip(), cards: () => S.deal(20), market: () => S.bell(), offer: () => S.quill(), refuse: () => S.crumple(), takeBack: () => S.slip(),
    sign: () => { S.quill(); after(750, S.seal); }, twice: () => after(950, S.twice), done: (d) => d.on && tone(440, 0.08, { volume: 0.07 }), minute: () => S.bell(), bell: () => S.bell(), candles: () => S.slip(), flame: () => S.flame(),
    verdict: (d) => (d.result === 'real' ? S.real() : S.burn()), lift: () => { S.slip(); tone(196, 0.9, { type: 'sine', volume: 0.09 }); }, ink: (d) => (d.ink === 'real' ? S.real() : S.fade()),
    move: (d) => {
      for (const m of d.moves) { if (m.coins) coinsFly(dish(m.from), dish(m.to), m.coins); if (m.cards.length) S.deal(m.cards.length); }
      if (d.bonus) for (const s of view.reveal ? view.reveal.seats : []) coinsFly({ x: 720, y: 330 }, dish(s), d.bonus, 420);
      if (d.kind === 'liars') after(80, () => puffAt(720, 300, 300));
      if (d.kind === 'swindle') after(1400, () => { const p = handAt(d.victim); puffAt(p.x, p.y, 280); });
    },
    sale: (d) => { d.sets.forEach((x, i) => coinsFly({ x: handAt(d.seat).x - 130 + i * 70, y: handAt(d.seat).y }, dish(d.seat), Math.min(4, x.coins), i * 160)); if (d.basket) coinsFly({ x: 720, y: 260 }, dish(d.seat), d.basket, 500); },
    payments: (d) => d.payments.forEach((p, i) => coinsFly(dish(p.from), dish(p.to), p.paid, i * 260)), vials: (d) => d.used.forEach((n, i) => n && S.glass(i * 0.16)), next: () => tone(440, 0.08, { volume: 0.07 }),
    swindle: () => S.drum(), envelope: () => S.drum(), unmask: (d) => { S.chord(); S.clinks(Math.min(12, d.patronCoins), 0.9); }, total: (d) => { S.glass(); S.clinks(d.vials, 0.3); }, finish: () => { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, { volume: 0.15, delay: i * 0.17 })); },
  };

  function draw() { const v = view; if (!v || !scenes[v.phase]) return; world.dataset.phase = v.phase; scenes[v.phase](v); finish(); inking = new Set(); }

  return {
    render(v, info = {}) {
      const first = !view, now = stepOf(v), events = info.events || [], changed = now !== step; paused = !!info.paused; world.classList.toggle('vt-paused', paused);
      if (info.timer && info.timer.running !== undefined) { if (changed) clock = { dur: info.timer.dur }; else clock.dur = Math.max(clock.dur, info.timer.left); }
      const latest = v.log[v.log.length - 1]; if (!latest) news = null; else if (!news || latest.n !== news.n) news = latest;
      if (view && !first) for (const p of v.places) if (p.status === 'signed' && view.places[p.place - 1].status === 'offered' && view.round === v.round) inking.add(p.place);
      if (events.some((e) => e.name === 'trust')) trusted = true; else if (v.phase !== 'reveal') trusted = false;
      view = v; syncHands(v);
      if (changed) {
        if (step.split('|')[0] !== v.phase) world.querySelectorAll('.vt-fx').forEach((x) => x.remove());
        step = now; at = 0; beats.forEach(clearTimeout); beats.clear();
        for (const [ms, cue] of beatsOf(v)) after(ms, () => { at++; cue(); draw(); }, beats);
      }
      draw();
      for (const e of events) if (heard[e.name]) try { heard[e.name](e.data || {}); } catch (err) { console.error(err); }
    },
    destroy() { watch.disconnect(); clearInterval(crackle); clearInterval(wick); rolls.forEach(clearInterval); for (const set of [beats, loose]) { set.forEach(clearTimeout); set.clear(); } view = null; },
  };
}
