// Mind the Chandelier: the shared table. One 1440 x 848 auction room, scaled to the stage.
// scene(view) says what should stand where at this moment; paint() moves the room from what is there to what should be there.
// Timed reveals: at(ms) is false until that moment of the current step, and then the scene is painted again. cue() plays a sound or effect once.
import * as A from './art.js';

const { C, LAYOUT: L } = A;
const W = 1440, H = 848, BASE = 190, FACE = "700 100px Futura, 'Century Gothic', 'Avenir Next', 'Trebuchet MS', sans-serif", BODY = "500 100px 'Gill Sans', 'Avenir Next', Optima, 'Segoe UI', sans-serif";
const NOMINAL = { intro: 14000, deal: 10000, sold: 4000, open: 4000, folded: 2000, pins: 3500, candle: 4500, placed: 3000, counts: 3000, hold: 1500, crash: 3000, truth: 4000, policy: 3500, pay: 4000, roundEnd: 14000, valueLot: 3200, valueHeirloom: 2200, swindle: 6000, disaster: 6000, purses: 9000 };
const Z = { shelf: 10, light: 20, head: 24, chand: 30, back: 34, rope: 36, ped: 38, piece: 42, actor: 46, front: 50, sign: 60, fly: 70, top: 80 };
const two = [L.threatened[0].x, L.threatened[1].x], ROW = { 1: [720], 2: [610, 830], 3: [540, 720, 900], 4: [494, 645, 795, 946] };
const ORD = ['', '1st', '2nd', '3rd', '4th'], cap = (s) => s[0].toUpperCase() + s.slice(1);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const meter = document.createElement('canvas').getContext('2d');
const width = (t, px, font = FACE) => { meter.font = font; return meter.measureText(t).width * px / 100 * 1.02; };

export function mount(root, api) {
  const { h, token, tone, noise } = api, calm = !!api.reducedMotion, P = api.players, col = (s) => P[s].color, nm = (s) => P[s].name;
  const has = (s) => ({ seat: s, color: col(s), shape: P[s].shape });
  const world = h('div.world'), box = h('div.mctable', world);
  root.replaceChildren(box);
  const nodes = new Map(), wakes = new Set(), later = new Set();
  let ox = 0, view = null, info = {}, key = '', start = 0, q = 1, fired = new Set(), jump = true, lastSeals = '', dead = false, ribbonUntil = 0;
  const wait = (ms, fn, set = wakes) => { const id = setTimeout(() => { set.delete(id); if (!dead) fn(); }, ms); set.add(id); return id; };

  // ---------- the room that never changes ----------
  const widen = (svg) => { svg.setAttribute('viewBox', `-200 0 ${W + 400} ${H}`); svg.setAttribute('width', W + 400); svg.setAttribute('height', H); svg.querySelectorAll(`rect[width="${W}"]`).forEach((r) => { r.setAttribute('x', -200); r.setAttribute('width', W + 400); }); return svg; };
  const room = widen(A.room({ w: W })), drip = room.querySelector('.mc-drip'); if (drip) drip.remove();
  world.append(h('div.room', room));
  const lift = (kids, vb, w, cls) => h('svg', { viewBox: vb, width: w, class: cls, 'aria-hidden': 'true', overflow: 'visible' }, kids);
  world.append(h('div.drip', lift(h('path', { d: 'M0 0c5 8 6 14 0 16c-6 -2 -5 -8 0 -16Z', fill: '#BFF1E6' }), '-8 0 16 18', 16)));

  // The great light is painted once. Only its flames and glints move, on small sheets of their own.
  const chArt = A.chandelier({ w: L.chandelier.w }), flames = [...chArt.querySelectorAll('.mc-flame')].map((f) => { const g = h('g', { transform: f.parentNode.getAttribute('transform') }); g.append(f); return g; });
  const glints = [[60, 292], [150, 330], [246, 338], [338, 346], [430, 318], [548, 300], [205, 214], [402, 208], [300, 128], [486, 226], [118, 262], [360, 268]].map(([x, y], i) => h('i.glint', { style: { left: x * 0.9375 + 'px', top: y * 0.9375 + 'px', animationDelay: `${(i * 0.83) % 5}s` } }));
  const sway = h('div.sway', h('div.chart', chArt), h('div.chflames', lift(flames, '0 0 640 440', L.chandelier.w)), glints), chand = h('div.chand', { style: { zIndex: Z.chand } }, sway);
  world.append(chand);

  // ---------- small builders ----------
  const t = (cls, ...kids) => h('div.' + cls.split(' ').join('.'), ...kids);
  // rich('{2} is selling') puts a player's shape and name into a sentence
  const rich = (s, size) => String(s).split(/(\{\d\}(?:'s)?)/).filter(Boolean).map((x) => { const m = x.match(/^\{(\d)\}('s)?$/); return m ? h('span.who', token(P[+m[1]], Math.round(size * 0.86)), nm(+m[1]) + (m[2] || '')) : x; });
  const plain = (s) => String(s).replace(/\{(\d)\}/g, (_, i) => 'mm' + nm(+i));
  const fit = (s, max, w, min = 20, font = FACE) => Math.max(min, Math.min(max, Math.floor(max * w / Math.max(1, width(plain(s), max, font) * 1.03))));
  const squeeze = (s, z, w, font = FACE) => Math.min(1, w / Math.max(1, width(plain(s), z, font) * 1.03)); // long names get narrower letters, not tiny ones
  const line = (cls, s, max, w, min, font) => { const z = fit(s, max, w, min, font), k = squeeze(s, z, w, font); return h('div.' + cls, { style: { fontSize: z + 'px', transform: k < 1 ? `scaleX(${k.toFixed(3)})` : null } }, rich(s, z)); };
  const banner = (s) => pan(548, 92, 'lacquer', A.lettering({ text: s, w: Math.min(440, 34 * s.length) }), { fan: true });
  const notes = (...all) => { const z = Math.min(...all.map((s) => fit(s, 22, 540, 18, BODY))); return h('div.fact', all.map((s) => line('mid', s, z, 540, z, BODY))); };
  const pan = (w, hh, tn, kids, o = {}) => h('div.pan', { class: `t-${tn} ${o.cls || ''}`, style: { width: w + 'px', height: hh + 'px' } }, A.panel({ w, h: hh, tone: tn, fan: o.fan, rule: o.rule, step: o.step }), h('div.in2', kids));
  const plateW = (s, size = 22, max = 210) => Math.min(max, Math.ceil(width(nm(s), size) + size * 1.2 + 34));
  const plate = (s, o = {}) => { const w = o.w || plateW(s, o.size, o.max), room = w - 52, z = Math.max(18, Math.min(o.size || 22, Math.floor((o.size || 22) * room / Math.max(1, width(nm(s), o.size || 22))))), k = Math.min(1, room / width(nm(s), z));
    return pan(w, 38, o.tone || 'lacquer', [token(P[s], 24), h('b', { style: { fontSize: z + 'px', width: k < 1 ? room + 'px' : null } }, h('span', { style: { transform: k < 1 ? `scaleX(${k.toFixed(3)})` : null } }, nm(s)))], { cls: 'plate', step: 4, rule: false }); };
  // a tower of coins: jade for treasure, gold for cash
  const tower = (n, step, jade) => { const hh = Math.max(1, n * step), [a, b, c] = jade ? ['#D8FFF0', '#3C9581', '#12483C'] : ['#FFF3C8', '#D6A650', '#7F5522'], id = 'tw' + jade + '_' + Math.random().toString(36).slice(2, 7);
    return h('svg', { viewBox: `0 -12 78 ${hh + 22}`, width: 78, height: hh + 22, overflow: 'visible', 'aria-hidden': 'true' }, h('defs', h('linearGradient', { id }, h('stop', { offset: 0, 'stop-color': b }), h('stop', { offset: 0.22, 'stop-color': a }), h('stop', { offset: 0.55, 'stop-color': b }), h('stop', { offset: 1, 'stop-color': c }))),
      Array.from({ length: n }, (_, i) => { const y = hh - (i + 1) * step, dx = Math.sin(i * 2.3) * 1.6 + 39; return h('g', h('path', { d: `M${dx - 34} ${y}v${step}a34 8 0 0 0 68 0v${-step}Z`, fill: `url(#${id})` }), h('path', { d: `M${dx - 34} ${y + step}a34 8 0 0 0 68 0`, fill: 'none', stroke: C.ink, 'stroke-opacity': 0.45, 'stroke-width': 1.4 }), i === n - 1 && h('ellipse', { cx: dx, cy: y, rx: 34, ry: 8, fill: a }), i === n - 1 && h('ellipse', { cx: dx, cy: y, rx: 25, ry: 5.4, fill: b })); })); };
  // the same cloud for every piece: it must not hint at what is under it
  const PUFFS = Array.from({ length: 30 }, (_, i) => { const a = i * 2.399, d = Math.sqrt(i / 30), y = Math.sin(a) * d * 78; return [Math.cos(a) * d * 128 * (1 + y / 260), y - 46 + (i % 3) * 5, 40 + ((i * 7) % 5) * 7 - d * 10, i]; }).sort((a, b) => a[1] - b[1]);
  const dust = () => h('svg.dust', { viewBox: '-190 -190 380 280', width: 392, overflow: 'visible', 'aria-hidden': 'true' }, h('defs', [['mctDustA', '#FFF9E8', '#E8D09C'], ['mctDustB', '#E9C894', '#A98F66'], ['mctDustC', '#C9B286', '#6E6A50']].map(([id, a, b]) => h('radialGradient', { id }, h('stop', { offset: 0, 'stop-color': a, 'stop-opacity': 0.8 }), h('stop', { offset: 0.5, 'stop-color': b, 'stop-opacity': 0.45 }), h('stop', { offset: 1, 'stop-color': b, 'stop-opacity': 0 })))),
    h('g', PUFFS.map(([x, y, rr]) => h('circle', { cx: x + 14, cy: y + 14, r: rr * 1.75, fill: 'url(#mctDustC)' }))),
    [0, 1, 2, 3].map((k) => h('g.puff', { style: `animation-delay:${-k * 0.6}s` }, PUFFS.filter((x) => x[3] % 4 === k).map(([x, y, rr, i]) => h('circle', { cx: x, cy: y, r: rr * (i % 3 ? 1.2 : 1.5), fill: `url(#mctDust${i % 3 ? 'A' : 'B'})` })))),
    Array.from({ length: 18 }, (_, i) => h('path', { d: 'M0 -7L1.6 -1.6L7 0L1.6 1.6L0 7L-1.6 1.6L-7 0L-1.6 -1.6Z', fill: i % 3 ? '#FFF6DE' : '#A9DCD4', transform: `translate(${Math.round(Math.cos(i * 2.1) * (90 + (i * 37) % 80))} ${-Math.round(40 + (i * 53) % 130)}) scale(${0.6 + (i % 4) * 0.35})` })));

  // ---------- places ----------
  const gal = (s) => { const [x, y] = L.galleries[s]; return { x: x + (s === 0 || s === 3 ? -ox : ox), y }; };
  const crestAt = (s) => { const g = gal(s); return [g.x + 44, g.y + 40]; }, purseAt = (s) => { const g = gal(s); return [g.x + 318, g.y + 40]; };
  const stand = (cx, ground, w) => ({ x: cx - w / 2, y: ground - 0.97 * w * 4 / 3, s: w / BASE });
  function shelf(seat, i, n) {
    const g = gal(seat), row1 = view.phase === 'results', [per, w, gap, x0] = n <= (row1 ? 3 : 6) ? [3, 98, 118, 79] : n <= (row1 ? 5 : 10) ? [5, 72, 68, 52] : [7, 54, 50.5, 47], row = Math.floor(i / per);
    return { ...stand(g.x + x0 + (i % per) * gap, g.y + (row ? 374 : 226), w), tag: Math.max(1, 0.52 / (w / BASE) * (per < 4 ? 1 : per < 6 ? 0.86 : 0.72)) };
  }

  // ---------- sound: everything is played on the spot ----------
  const run = (list, step, o) => list.forEach((f, i) => tone(f, o && o.long || step * 2.4, { ...o, delay: ((o && o.delay) || 0) + i * step }));
  const FX = {
    harpsichord: () => run([392, 466, 587, 784, 698, 587, 622, 587], 0.2, { type: 'sawtooth', volume: 0.05, long: 0.55 }),
    whoosh: () => noise(0.35, { freq: 500, slide: 2600, volume: 0.13 }), knock: () => { tone(190, 0.12, { type: 'square', slide: 80, volume: 0.22 }); noise(0.06, { freq: 900, volume: 0.35 }); tone(170, 0.1, { type: 'square', slide: 70, volume: 0.12, delay: 0.16 }); },
    seal: () => { tone(110, 0.16, { type: 'sine', slide: 55, volume: 0.35 }); noise(0.05, { freq: 400, volume: 0.12 }); }, rustle: () => { for (let i = 0; i < 4; i++) noise(0.09, { freq: 3400 + i * 500, volume: 0.1, delay: i * 0.075 }); },
    creak: (v = 1) => { tone(92, 0.7, { type: 'sawtooth', slide: 71, volume: 0.05 * v }); noise(0.6, { freq: 300, slide: 520, q: 14, volume: 0.3 * v }); }, longCreak: () => { tone(70, 1.3, { type: 'sawtooth', slide: 118, volume: 0.07 }); noise(1.2, { freq: 260, slide: 760, q: 16, volume: 0.45 }); },
    held: () => { tone(294, 2.2, { type: 'sine', volume: 0.1 }); tone(441, 2.2, { type: 'sine', volume: 0.05 }); }, pin: () => { noise(0.04, { freq: 2600, volume: 0.25 }); tone(300, 0.09, { type: 'triangle', slide: 150, volume: 0.25 }); }, hop: () => tone(740, 0.05, { type: 'sine', volume: 0.1 }),
    snap: () => { noise(0.07, { freq: 1800, volume: 0.6 }); tone(240, 0.12, { type: 'square', slide: 60, volume: 0.2 }); },
    crash: () => { tone(70, 0.9, { type: 'sine', slide: 28, volume: 0.6 }); noise(1.1, { freq: 4200, slide: 900, volume: 0.55, q: 0.6 }); for (let i = 0; i < 26; i++) tone(1500 + (i * 617) % 4200, 0.12 + (i % 5) * 0.06, { type: i % 2 ? 'sine' : 'triangle', volume: 0.09, delay: 0.02 + (i * i % 23) * 0.055 }); },
    bell: () => { [1047, 1568, 2093, 3136].forEach((f, i) => tone(f, 1.9 - i * 0.3, { type: 'sine', volume: 0.16 / (i + 1) })); }, clunk: () => { tone(150, 0.2, { type: 'square', slide: 62, volume: 0.2 }); noise(0.12, { freq: 260, volume: 0.4 }); },
    sawdust: () => noise(1.1, { freq: 5200, slide: 2200, volume: 0.13, delay: 0.15 }), springs: () => run([210, 320, 260, 400], 0.13, { type: 'sawtooth', volume: 0.07, slide: 700, delay: 0.12, long: 0.3 }), wool: () => noise(0.8, { freq: 500, slide: 180, q: 5, volume: 0.3, delay: 0.15 }), deflate: () => { tone(620, 0.9, { type: 'sawtooth', slide: 150, volume: 0.06, delay: 0.15 }); tone(180, 0.3, { type: 'sawtooth', slide: 90, volume: 0.07, delay: 1.0 }); },
    unroll: () => noise(0.5, { freq: 1500, slide: 3800, volume: 0.17 }), cashbox: () => { tone(1319, 0.7, { type: 'sine', volume: 0.18, delay: 0.42 }); tone(1976, 0.6, { type: 'sine', volume: 0.1, delay: 0.42 }); }, sad: () => run([311, 233], 0.28, { type: 'triangle', volume: 0.18, delay: 0.42 }),
    coins: () => { for (let i = 0; i < 7; i++) tone(1500 + (i % 3) * 330, 0.09, { type: 'square', volume: 0.035, delay: i * 0.075 }); }, sweep: () => { for (let i = 0; i < 4; i++) noise(0.3, { freq: 1700, slide: 3000, volume: 0.13, delay: i * 0.45 }); }, squeak: () => { tone(2500, 0.06, { type: 'sine', slide: 3300, volume: 0.07 }); tone(2700, 0.06, { type: 'sine', slide: 3500, volume: 0.06, delay: 0.11 }); },
    winch: () => { for (let i = 0; i < 9; i++) noise(0.05, { freq: 700, volume: 0.13, delay: i * 0.17 }); }, tada: () => run([523, 659, 784, 1047], 0.11, { type: 'triangle', volume: 0.15 }), gutter: () => noise(0.9, { freq: 900, slide: 300, volume: 0.09 }),
  };
  const play = (n, ...a) => { try { if (FX[n]) FX[n](...a); else api.sound(n); } catch {} };

  // ---------- effects that leave nothing behind ----------
  function fly(from, to, n, make, o = {}) {
    if (calm || !world.animate) return;
    for (let i = 0; i < n; i++) {
      const e = h('div.fly', { style: { zIndex: Z.fly } }, make(i)), sx = from[0] + (i % 3 - 1) * 12, sy = from[1] + (i % 2) * 10, mx = (sx + to[0]) / 2, my = Math.min(sy, to[1]) - (o.arc ?? 90) - (i % 4) * 14;
      world.append(e); const m = (x, y, s, r) => `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`;
      const a = e.animate([{ transform: m(sx, sy, 0.6, 0), opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: m(mx, my, 1.15, 200), offset: 0.5, easing: 'ease-in' }, { transform: m(to[0], to[1], 0.7, 400), opacity: 1, offset: 0.97 }, { transform: m(to[0], to[1], 0.6, 400), opacity: 0 }], { duration: o.ms || 850, delay: i * (o.gap || 70), easing: 'ease-out', fill: 'both' });
      a.onfinish = a.oncancel = () => e.remove();
    }
  }
  const coins = (from, to, n) => fly(from, to, Math.max(1, Math.min(12, n)), () => A.coin({ size: 34 }));
  const shake = () => { if (!calm && world.animate) world.animate([0, 8, -8, 6, -6, 3, 0].map((x, i) => ({ translate: `${x}px ${i % 2 ? 5 : -3}px` })), { duration: 340 }); };
  const flash = () => { if (calm) return; const e = h('div.flash', { style: { zIndex: Z.top } }); world.append(e); wait(700, () => e.remove(), later); };

  // ---------- paint: keyed props, so things move instead of blinking ----------
  let props = [];
  const prop = (k, o) => props.push({ k, v: '', z: Z.front, s: 1, r: 0, o: 1, enter: 'fade', ...o });
  const elapsed = () => performance.now() - start;
  function at(ms) { const left = ms * q - elapsed(); if (left <= 4) return true; const id = 'w' + ms; if (!fired.has(id)) { fired.add(id); wait(left, paint); } return false; }
  function cue(name, ms, fn) { if (!at(ms)) return false; if (!fired.has(name)) { fired.add(name); if (!jump) typeof fn === 'string' ? play(fn) : fn(); } return true; }
  function paint() {
    if (!view || dead) return;
    props = []; look = { chand: 'mid', sway: 1, sign: null, next: view.next, out: new Set(), lead: [] }; scene(view); homes(view);
    const seen = new Set();
    for (const p of props) {
      seen.add(p.k); let n = nodes.get(p.k);
      if (!n) {
        const inner = h('div.pi', { class: jump ? '' : 'e-' + p.enter, style: p.delay && !jump ? { animationDelay: p.delay + 'ms' } : null }, p.make()); n = { el: h('div.pr', { class: p.cls || '' }, inner), inner, v: p.v };
        nodes.set(p.k, n); place(n, p); world.append(n.el);
      } else if (n.v !== p.v) { n.v = p.v; const inner = h('div.pi', { class: jump ? '' : 'e-' + (p.swap || 'fade') }, p.make()); n.inner.replaceWith(inner); n.inner = inner; place(n, p); }
      else place(n, p);
      const c = 'pr ' + (p.cls || ''); if (n.el.className !== c) n.el.className = c;
    }
    for (const [k, n] of nodes) if (!seen.has(k)) { nodes.delete(k); if (jump || n.now) n.el.remove(); else { n.el.classList.add('out'); wait(320, () => n.el.remove(), later); } }
    chand.dataset.at = look.chand; chand.dataset.sway = look.sway; world.dataset.phase = view.phase;
    jump = false;
  }
  function place(n, p) {
    const tr = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${p.s.toFixed(4)}) rotate(${p.r}deg)`;
    if (n.tr !== tr) { if (n.tr && p.hop && !jump) { n.inner.className = 'pi'; void n.inner.offsetWidth; n.inner.className = 'pi e-hop'; } n.el.style.transform = tr; n.tr = tr; }
    n.el.style.zIndex = p.z; n.el.style.opacity = p.o; n.now = p.now; if (p.tag != null) n.el.style.setProperty('--tag', p.tag); n.el.style.transitionDuration = p.ms != null ? p.ms + 'ms' : '';
  }

  // ---------- parts of a scene ----------
  let look = {};
  const pc = (id) => view.pieces.find((p) => p.id === id);
  const the = (p) => `the ${p.short}`;
  function sign(head, sub, o = {}) {
    const next = view.next, w = L.sign.w, tw = w - 64 - (next ? 104 : 0), late = view.patience > 0 && view.waiting.length, y = o.y ?? L.sign.y;
    if (late) { const who = view.waiting.map((s) => `{${s}}`); head = `${who.length > 1 ? who.slice(0, -1).join(', ') + ' and ' + who[who.length - 1] : who[0]}, we are waiting.`; sub = 'The candle is dying.'; }
    prop('sign', { x: L.sign.x, y, z: Z.sign, enter: 'rise', v: 'frame' + (o.tone || ''), make: () => pan(w, L.sign.h, o.tone || 'lacquer', null, { fan: true }) });
    if (!head) return;
    const z = fit(head, sub && (sub.includes('|') || width(plain(sub), 20, BODY) > tw) ? 28 : 33, tw, 15);
    prop('says', { x: L.sign.x + 32, y, z: Z.sign + 1, enter: 'fade', v: head + '|' + (sub || '') + next, make: () => h('div.says', { style: { width: tw + 'px', height: L.sign.h + 'px' } }, h('div.sayh', { style: { fontSize: z + 'px' } }, rich(head, z)), sub && h('div.sayb', sub.split('|').map((x) => h('div', rich(x, 20))))) });
    if (next) prop('next', { x: L.sign.x + w - 124, y: L.sign.y + 17, z: Z.sign + 2, v: 'n', make: () => h('button.go', { type: 'button', onclick: () => elapsed() > 1200 && api.act({ type: 'next' }) }, pan(100, 54, 'coral', 'Next', { step: 5, rule: false })) });
  }
  const strip = (k, x, w, v, tn, kids, o = {}) => prop('strip:' + k, { x, y: L.lots.y, z: Z.sign, enter: 'rise', v: v + tn, make: () => pan(w, L.lots.h, tn, kids(), { step: 6, ...o }) });
  function carryOn() {
    if (view.patience !== 2) return false;
    const names = view.waiting.map(nm), s = names.length > 1 ? 'Carry on without them' : `Carry on without ${names[0]}`;
    prop('carry', { x: L.lots.x, y: L.lots.y, z: Z.sign + 2, enter: 'rise', v: s, make: () => h('button.go', { type: 'button', onclick: () => api.act({ type: 'carryOn' }) }, pan(L.lots.w, L.lots.h, 'coral', line('big', s, 34, L.lots.w - 70), { step: 6 })) }); return true;
  }
  const soft = ['question', 'ropes', 'draw', 'insure', 'wreckage', 'valuation'];
  const light = (mood, o = {}) => prop('light:' + mood + (o.x || ''), { x: -200, y: 0, z: Z.light, enter: 'slow', cls: 'light', o: soft.includes(view.phase) && mood !== 'warm' ? 0.72 : 1, make: () => widen(A.lighting({ mood, w: W, ...o })) });
  const tag = (k, v, cx, y, w = 96, o = {}) => prop(k, { x: cx - w / 2, y, z: Z.actor, v: 'v' + v, make: () => A.priceTag({ value: v, size: w }), ...o });
  const pedestal = (k, cx, p, w = 150) => { prop('ped:' + k, { x: cx - w / 2, y: 640 - w * 0.75, z: Z.ped, enter: 'rise', make: () => A.pedestal({ w, lit: true }) }); if (p) { prop('est:' + k, { x: cx - 55, y: 538, z: Z.ped + 1, make: () => pan(110, 27, 'lacquer', 'Estimate', { cls: 'est', step: 3, rule: false }) }); tag('tag:' + k, p.estimate, cx, 562, 92, { z: Z.ped + 1, v: p.id }); } };
  const auctioneer = (pose) => prop('auctioneer', { x: L.auctioneer.x, y: L.auctioneer.y, z: Z.actor, v: pose, enter: 'rise', swap: 'cut', cls: pose === 'sell' ? 'talks' : '', make: () => A.auctioneer({ pose, w: L.auctioneer.w }) });
  const face = (k, s, cx, y, w, mood, o = {}) => { look.out.add(s); prop('face:' + k, { x: cx - w / 2, y, z: Z.actor, v: s + mood, enter: o.enter || 'pop', make: () => A.portrait({ ...has(s), mood, w }), ...o }); if (o.plate !== false) { const pw = plateW(s, 22, o.max); prop('fpl:' + k, { x: cx - pw / 2, y: y + w * 280 / 240 - 14, z: Z.actor + 1, v: s, make: () => plate(s, { w: pw }) }); } };
  let lastBurn = 0;
  const burnt = () => { const total = info.timer && info.timer.dur, left = api.timeLeft ? api.timeLeft() : null; return view.patience ? 0.96 : total && left != null ? Math.round((1 - Math.min(1, left / total)) * 12) / 13 : 0.1; };
  const lamp = () => {
    prop('round', { x: 403, y: 118, z: Z.actor, v: 'r' + view.round, swap: 'pop', make: () => pan(82, 96, 'lacquer', view.round ? [h('small', 'Round'), h('b', String(view.round)), h('small', `of ${view.rounds}`)] : [h('small', '3'), h('small', 'rounds')], { cls: 'roundplate', step: 5, rule: false }) });
    const burn = lastBurn = burnt();
    prop('clock', { x: 966, y: 108, z: Z.actor, v: burn.toFixed(2) + (view.patience ? 'g' : ''), swap: 'cut', cls: view.patience ? 'gutters' : 'burns', make: () => A.candle({ burn, w: 60 }) });
  };
  const TONE = { act: 'coral', done: 'emerald', note: 'brass' };
  const tab = (s, text, kind) => { const g = gal(s), w = Math.ceil(width(text, 18)) + 30; prop('tab' + s, { x: g.x + 20, y: g.y + 74, z: Z.head + 1, enter: 'unroll', v: text + kind, cls: kind === 'act' ? 'calls' : '', make: () => pan(w, 30, TONE[kind], text, { cls: 'tab', step: 3, rule: false }) }); };
  const sealed = (s) => { const [x, y] = crestAt(s); prop('seal' + s, { x: x - 2, y: y - 4, z: Z.head + 2, enter: 'stamp', make: () => A.seal({ ...has(s), size: 44 }) }); };
  function locks(act, done, seats = P.map((p) => p.seat)) { const locked = view.locked || []; seats.forEach((s) => (locked.includes(s) ? (tab(s, done, 'done'), sealed(s)) : view.waiting.includes(s) && tab(s, act, 'act'))); }

  function galleries(v, o = {}) {
    const rk = v.estates.map((e) => Math.max(0, e.reckoned)), best = Math.max(...rk), lead = rk.filter((x) => x === best).length < 3 && v.round > 0;
    v.estates.forEach((e) => {
      const s = e.seat, g = gal(s), on = o.lit && o.lit.includes(s), money = o.money ? o.money(s) : `${rk[s]}?`;
      prop('gal' + s, { x: g.x, y: g.y, z: 5, cls: on ? 'lit' : '', make: () => [A.gallery({ ...has(s), w: 396 }), h('i.wash')] });
      prop('head' + s, { x: g.x, y: g.y, z: Z.head, v: '', make: () => h('div.ghead', h('div.crest', A.crest({ ...has(s), size: 52 })), h('b', { style: { fontSize: fit(nm(s), 27, 172, 18) + 'px' } }, nm(s)), h('span', e.estate)) });
      if (money != null) prop('money' + s, { x: g.x + 254, y: g.y + 16, z: Z.head, v: money, swap: 'pop', make: () => h('div.money', A.coin({ size: 32 }), h('b', money)) });
      if (lead && !o.money && rk[s] === best) look.lead.push(s);
      if (lead && !o.money && rk[s] === best) prop('lead' + s, { x: g.x + 226, y: g.y + 74, z: Z.head + 1, enter: 'unroll', make: () => pan(150, 30, 'brass', 'Looks richest', { cls: 'tab', step: 3, rule: false }) });
    });
  }
  // Each family sits in its own gallery while its lower shelf has room, and steps to the front when it is their moment.
  // Their faces follow only what everybody has seen: a loss, a payout, or looking rich.
  function homes(v) {
    const lost = {}; for (const x of v.phase === 'roundEnd' ? v.last.fell : v.phase === 'wreckage' ? v.items : []) lost[x.owner] = x.payment && x.payment.to === 'owner' ? 'smug' : lost[x.owner] || 'shock';
    if (v.phase === 'fall' && v.step === 'crash' && at(700)) v.falling.forEach((id) => { lost[pc(id).owner] = 'shock'; });
    v.estates.forEach(({ seat: s, pieces: own }) => {
      const n = own.length, g = gal(s), w = n < 4 ? 117 : 104; if (look.out.has(s) || (n > 5 && n !== 7)) return;
      const mood = lost[s] || (v.phase === 'intro' || look.lead.includes(s) ? 'smug' : 'calm');
      prop('home' + s, { x: g.x + (n < 4 ? 198 : 313) - w / 2, y: g.y + 374 - w * 7 / 6, z: Z.shelf - 1, v: mood, swap: 'fade', enter: 'pop', delay: v.phase === 'intro' ? 500 + s * 250 : 0, make: () => A.portrait({ ...has(s), w, mood }) });
    });
  }
  // where the drawing of a piece on the dais really begins, so that a pin lands on it
  function topOf(id, w) { const n = nodes.get('p:' + id), art = n && n.el.querySelector('.mc-treasure, svg'); let y = 0; try { y = art.getBBox().y; } catch {} return 616 - 1.293 * w + Math.max(0, Math.min(170, y)) * w / 240; }
  // every piece on its shelf, unless `where` puts it somewhere else
  function pieces(v, where = {}) {
    for (const e of v.estates) e.pieces.forEach((id, i) => { if (!(id in where)) where[id] = { ...shelf(e.seat, i, e.pieces.length), z: Z.shelf }; });
    for (const p of v.pieces) {
      const w = where[p.id]; if (!w) continue;
      const broken = p.collapse && p.state === 'standing' && !w.whole;
      prop('p:' + p.id, { hop: true, enter: 'pop', now: w.now, z: Z.piece, tag: 1, ...w, v: broken ? 'broken' : 'whole', swap: 'burst', cls: `piece ${w.z === Z.shelf ? '' : 'centre'} ${w.cls || ''}`,
        make: () => [h('i.halo'), broken ? A.wreck({ kind: p.collapse, material: p.material, seed: p.id, size: BASE }) : A.piece({ ...p, size: BASE }), h('div.ptag', A.priceTag({ value: broken ? 0 : p.estimate, size: 86, tone: broken ? 'dim' : 'gold' }))] });
    }
  }
  function lots(v) {
    v.lots.forEach((id, i) => {
      const p = pc(id), now = v.lot === id, gone = p.state !== 'lot' && !(v.phase === 'sold' && now && !at(700)), w = 140;
      strip(i, L.lots.x + i * 150.7, w, id + gone + now, now ? 'coral' : 'lacquer', () => h('div.lot', A.piece({ ...p, size: 54, shadow: false }), h('div.lotr', gone ? [h('div.deal', token(P[p.seller], 20), p.unsold ? null : [h('i', '\u2192'), token(P[p.owner], 20)]), h('b', p.unsold ? 'unsold' : `paid ${p.price}`)] : [h('div.deal', token(P[p.seller], 20), h('small', ORD[p.lot])), A.priceTag({ value: p.estimate, size: 58 })])), { rule: false });
    });
  }
  // the two halves of the strip: what everybody knows about the pieces under the light
  function facts(v, active) {
    v.threat.forEach((id, i) => { const p = pc(id), on = active == null || active.includes(id), sole = ['draw', 'question', 'ropes'].includes(v.phase) && v.estates[p.owner].pieces.length === 1, // a free insurance must be placed, so an only piece always carries one
        s = sole ? (p.kind === 'heirloom' ? 'Real, insured: their only piece' : 'Their only piece, so it is insured') : p.kind === 'heirloom' ? 'Family heirloom, surely real' : p.unsold ? 'Unsold. Nobody wanted it' : `Paid {${p.seller}} ${p.price} in round ${p.round}`;
      strip('f' + i, L.lots.x + i * 300, 292, id + on, on ? 'champagne' : 'lacquer', () => h('div.fact', line('big', `{${p.owner}}'s ${p.short}`, 25, 252, 18), line('small', s, 20, 252, 18, BODY)), { rule: false }); });
  }
  function hanging(v, o = {}) {
    two.forEach((cx, i) => {
      const p = pc(v.threat[i]); if (o.skip && o.skip.includes(p.id)) return;
      pedestal('t' + i, cx, p);
    });
  }
  const ropes = (fray, o = {}) => [474, 966].forEach((x, i) => prop('rope' + i, { x: x - 18, y: -14, z: Z.rope, v: 'f' + fray, swap: 'cut', enter: 'drop', cls: `rope ${o.tug && o.tug[i] ? 'tug' : ''} ${o.still ? '' : 'swings'}`, make: () => A.rope({ w: 36, h: 520, fray, tassel: true }) }));
  const atThreat = (v, i, more) => ({ ...stand(two[i], 531, BASE), z: Z.piece, ...more });
  const cloudAt = (i) => prop('dust' + i, { x: two[i] - 196, y: 394, z: Z.front, enter: 'burst', cls: 'cloud', make: dust });

  // ---------- one scene per phase ----------
  const SCENES = {
    intro(v) {
      look.chand = 'high'; auctioneer('idle'); galleries(v, { money: () => '20' }); pieces(v); light('warm');
      P.forEach((p) => { if (v.ready.includes(p.seat)) { tab(p.seat, 'Ready', 'done'); sealed(p.seat); } });
      prop('title', { x: 488, y: 246, z: Z.front, enter: 'drop', make: () => A.title({ w: 464 }) }); prop('hoard', { x: 752, y: 484, z: Z.piece, enter: 'drop', delay: 400, make: () => A.purse({ open: true, size: 152 }) }); prop('hoard2', { x: 634, y: 522, z: Z.piece, enter: 'grow', delay: 700, make: () => A.coinStack({ n: 20, size: 98 }) });
      prop('tl', { x: 520, y: 406, z: Z.front, delay: 700, make: () => h('div.blurb', { style: { width: '400px' } }, 'Sell your rubbish. Insure your rubbish. Pray for the chandelier.') });
      cue('music', 200, 'harpsichord'); sign('Four grand families. No money.', '20 coins each, and one real heirloom.');
    },
    deal(v) {
      const where = {}; galleries(v); cue('winch', 0, 'winch'); cue('music', 500, 'harpsichord');
      v.lots.forEach((id, i) => {
        const p = pc(id), cx = ROW[4][i], open = 1500 + i * 420; where[id] = { ...stand(cx, 616, 142), z: Z.piece, tag: 0.8, cls: 'keep', o: at(open) ? 1 : 0, ms: 200, enter: 'fade' };
        if (!cue('un' + i, open, 'whoosh')) prop('cloth' + i, { ...stand(cx, 616, 148), z: Z.piece + 1, enter: 'rise', cls: 'cloth', delay: i * 90, make: () => A.cloth({ size: BASE }) });
        const w = Math.min(149, plateW(p.seller, 20)); prop('dp' + i, { x: cx - w / 2, y: 624, z: Z.front, delay: 300 + i * 90, make: () => plate(p.seller, { size: 20, w }) });
      });
      pieces(v, where); lots(v); if (v.first != null) tab(v.first, 'Sells first', 'note');
      sign('Four treasures. Two are forgeries.', 'Each seller knows the truth about their own. Nobody else does.');
    },
    selling(v, pose, o = {}) { const p = pc(v.lot); look.chand = 'sell'; auctioneer(pose); galleries(v, o); pedestal('e', 720, p, 150); lots(v); return p; },
    pitch(v) {
      const p = SCENES.selling(v, 'sell', { lit: [v.seller] }); pieces(v, { [v.lot]: { ...stand(720, 531, 210), cls: 'show' } }); cue('go', 0, 'whoosh');
      tab(v.seller, 'Selling', 'act'); face('m', v.seller, 912, 428, 164, 'smug'); prop('talk', { x: 786, y: 470, z: Z.actor, cls: 'talk', make: () => lift([18, 32, 46].map((r) => h('path', { d: `M${60 - r * 0.72} ${50 - r * 0.72}A${r} ${r} 0 0 0 ${60 - r * 0.72} ${50 + r * 0.72}`, fill: 'none', stroke: C.goldLight, 'stroke-width': 6 })), '0 0 60 100', 44) });
      sign(`{${v.seller}} is selling. Heckle politely.`, p.name);
    },
    bid(v) {
      const p = SCENES.selling(v, 'point'); pieces(v, { [v.lot]: stand(720, 531, BASE) }); locks('Bidding', 'Bid sealed', v.bidders); tab(v.seller, 'Selling', 'note');
      v.bidders.forEach((s, i) => { const y = 300 + i * 112, on = v.locked.includes(s), w = Math.min(180, plateW(s, 20)); prop('env' + s, { x: 873, y, z: Z.actor + i * 2, enter: 'deal', delay: i * 120, v: on ? 'sealed' : 'open', swap: 'thud', cls: on ? '' : 'waits', make: () => A.envelope({ state: on ? 'sealed' : 'open', ...has(s), w: 90 }) }); prop('envn' + s, { x: 918 - w / 2, y: y + 74, z: Z.actor + i * 2 + 1, make: () => plate(s, { size: 20, w }) }); });
      sign(`Secret bids for the ${p.short}`, `Worth ${p.estimate} at the end if it is genuine. Nothing if it is not.`);
    },
    tie(v) {
      const p = SCENES.selling(v, 'point', { lit: [v.seller] }); pieces(v, { [v.lot]: stand(720, 531, BASE) }); tab(v.seller, 'Choosing', 'act'); v.tied.forEach((s) => tab(s, 'Tied', 'note'));
      v.tied.forEach((s, i) => { const y = v.tied.length > 2 ? 292 + i * 116 : 334 + i * 154, w = v.tied.length > 2 ? 86 : 112; look.out.add(s); prop('face:t' + s, { x: 838, y, z: Z.actor, enter: 'deal', delay: i * 150, make: () => A.portrait({ ...has(s), mood: 'calm', w }) }); tag('tt' + s, v.price, 838 + w + 34, y + 20, 72); const pw = Math.min(170, plateW(s, 20)); prop('tn' + s, { x: 838 + w / 2 - pw / 2 + 12, y: y + w * 1.167 - 26, z: Z.actor + 1, make: () => plate(s, { size: 20, w: pw }) }); });
      const n = v.tied.map((s) => `{${s}}`); cue('tie', 0, 'bell');
      sign(n.length > 2 ? `All three are tied at ${v.price}!` : `Tied at ${v.price}: ${n.join(' and ')}`, `{${v.seller}}, choose your victim. Who gets the ${p.short}?`);
    },
    sold(v) {
      const s = v.sale, p = SCENES.selling(v, at(350) ? 'hammer' : 'sell'), gone = at(2000), where = {}; cue('knock', 350, () => { play('knock'); });
      if (!gone) where[v.lot] = stand(720, 531, BASE); else cue('slide', 2000, 'whoosh'); pieces(v, where); light('warm');
      if (at(480)) prop('stamp', { x: 590, y: 410, z: Z.front + 4, enter: 'stamp', make: () => A.stamp({ word: s.unsold ? 'UNSOLD' : 'SOLD', w: 260 }) });
      const who = s.unsold ? s.seller : s.buyer; face('m', who, 912, 428, 164, 'calm');
      if (!s.unsold) { tab(s.buyer, `Pays ${s.price}`, 'act'); if (at(900)) tab(s.seller, `Gets ${s.price}`, 'done'); cue('pay', 900, () => { play('coins'); coins(purseAt(s.buyer), purseAt(s.seller), s.price); }); }
      s.unsold ? sign(`Not one bid. {${s.seller}} is stuck with it.`, `The ${p.short} goes back on the shelf.`) : sign(`Sold to {${s.buyer}} for ${s.price}!`, s.tied ? `{${s.seller}} chose between equal bids.` : `The ${p.short} moves in at once.`);
    },
    letter(v) {
      look.chand = 'high'; look.sway = 0; galleries(v, { lit: [v.buyer] }); pieces(v); lots(v); light('spot', { x: 720, y: 470, r: 250 }); auctioneer('idle');
      face('b', v.buyer, 720, 268, 290, 'calm'); if (v.stage === 'sealed') tab(v.buyer, 'Has a letter', 'act');
      const st = { sealed: { x: 836, y: 530, r: -6, s: 1 }, open: { x: 838, y: 470, r: 4, s: 1.12 }, folded: { x: 836, y: 540, r: -3, s: 0.94 } }[v.stage];
      prop('letter', { ...st, z: Z.front + 2, enter: 'deal', cls: v.stage === 'open' ? 'reading' : '', make: () => A.letter({ size: 164 }) });
      if (v.stage === 'open') cue('held', 0, 'held'); else cue('rus', 0, 'rustle');
      sign(`Watch {${v.buyer}}'s face.`, v.stage === 'sealed' ? 'The expert has written. Is it genuine or a forgery?' : v.stage === 'open' ? 'Now they know.' : 'The letter is folded away. What did you see?');
    },
    insure(v) {
      look.chand = 'high'; galleries(v); pieces(v); locks('Insuring', 'Insured', v.signers); light('dim');
      P.forEach(({ seat: s }) => { const x = [556, 742, 742, 556][s], y = [262, 262, 446, 446][s], on = v.locked.includes(s), has2 = v.signers.includes(s), w = Math.min(176, plateW(s, 20)); prop('led' + s, { x, y, z: Z.actor, enter: 'deal', delay: s * 120, v: on ? 'signed' : has2 ? 'writing' : 'idle', swap: 'thud', o: has2 ? 1 : 0.45, cls: on || !has2 ? '' : 'writes', make: () => A.ledger({ ...has(s), state: on ? 'signed' : has2 ? 'writing' : 'idle', w: 166 }) }); prop('ledn' + s, { x: x + 80 - w / 2, y: y + 148, z: Z.actor + 1, make: () => plate(s, { size: 20, w }) }); });
      sign('Everyone is insuring something.', 'A treasure you would miss, or a fake you hope they smash?');
      if (!carryOn()) strip('i', L.lots.x, L.lots.w, 'ins' + v.allowed, 'champagne', () => notes('Smashed this round? You are paid the full estimate.', v.allowed > 1 ? `The first is free. A second costs ${v.premium} coins.` : 'One free insurance each, for this round only.'), { rule: false });
    },
    nominate(v) {
      const all = v.estates.flatMap((e) => e.pieces), n = Math.floor(elapsed() / 4200), id = all[((n * 5) % all.length + all.length) % all.length], p = pc(id); look.chand = 'high';
      if (!fired.has('turn' + n)) { fired.add('turn' + n); wait((n + 1) * 4200 - elapsed() + 10, paint); }
      galleries(v); locks('Choosing', 'Named one'); const w = {}; v.estates.forEach((e) => e.pieces.forEach((x, i) => { w[x] = { ...shelf(e.seat, i, e.pieces.length), z: Z.shelf, cls: x === id ? 'glow' : '' }; })); pieces(v, w);
      auctioneer('point'); pedestal('n', 720, p); prop('show', { ...stand(720, 531, 214), z: Z.piece, v: id, swap: 'pop', cls: 'show', make: () => A.piece({ ...p, size: BASE }) });
      const pw = plateW(p.owner), lines = p.kind === 'heirloom' ? ['Heirloom,', 'surely real'] : p.unsold ? ['Unsold,', `round ${p.round}`] : [`Paid ${p.price}`, `to {${p.seller}}`];
      prop('own', { x: 916 - pw / 2, y: 420, z: Z.actor, v: 'o' + id, make: () => plate(p.owner) }); prop('ownf', { x: 838, y: 464, z: Z.actor, v: id, make: () => pan(156, 84, 'champagne', h('div.fact', lines.map((x) => line('mid', x, 22, 128, 18))), { step: 5, rule: false }) });
      sign('Whose treasure goes under the chandelier?', 'Gossip now. Everyone secretly names somebody else\'s piece.');
      if (!carryOn()) strip('i', L.lots.x, L.lots.w, 'nom', 'champagne', () => notes('The two pieces named most often go under it.', 'A rope pays best on something genuine and uninsured.'), { rule: false });
    },
    draw(v) {
      look.chand = 'sell'; galleries(v); if (v.step === 'placed') return SCENES.placed(v);
      // when only one piece was named, the candle brings a second one that has no pin
      const extra = v.step === 'candle' ? v.tie.picks.filter((id) => !v.pins.some((x) => x.piece === id)) : [], slots = [...v.pins.map((x) => x.piece), ...extra], xs = ROW[slots.length], where = {}; let k = 0;
      extra.forEach((id) => { const i = slots.indexOf(id), p = pc(id), w = Math.min(150, plateW(p.owner, 20)); where[id] = { ...stand(xs[i], 616, 134), z: Z.piece, tag: 0.8, cls: 'keep' }; prop('dp' + i, { x: xs[i] - w / 2, y: 624, z: Z.front, make: () => plate(p.owner, { size: 20, w }) }); });
      v.pins.forEach((x, i) => { const p = pc(x.piece), w = Math.min(150, plateW(p.owner, 20)); let c = 0; where[x.piece] = { ...stand(xs[i], 616, 134), z: Z.piece, tag: 0.8, cls: `keep ${v.step === 'candle' && !v.tie.among.includes(x.piece) ? (v.pins[i].count > 1 ? 'glow' : 'faded') : ''}` };
        for (let j = 0; j < x.count; j++, k++) if (cue('pin' + k, v.step === 'pins' ? 900 + k * 480 : 0, 'pin')) c++;
        if (c && !(v.step === 'candle' && v.tie.among.includes(x.piece))) prop('pin' + i, { x: xs[i] - 26, y: topOf(x.piece, 134) - 72, z: Z.front, enter: 'drop', swap: 'drop', v: 'n' + c, make: () => A.pin({ n: c, size: 52 }) });
        prop('dp' + i, { x: xs[i] - w / 2, y: 624, z: Z.front, make: () => plate(p.owner, { size: 20, w }) }); });
      pieces(v, where);
      if (v.step === 'pins') return sign('The nominations are in.', 'Each pin is one vote. Nobody will ever know whose.');
      const m = extra.length ? v.tie.picks : v.tie.among, N = 13; let step = 0, tt = 0; for (let i = 1; i <= N; i++) { tt += 105 + i * i * 1.75; if (cue('hop' + i, tt, 'hop')) step = i; }
      const xy = (id) => xs[slots.indexOf(id)];
      v.tie.picks.forEach((id, j) => { const end = m.indexOf(id), i = (((end - (N - step) * (j ? -1 : 1)) % m.length) + m.length) % m.length; prop('hop' + j, { x: xy(m[i]) - 24 + j * 6, y: 336, z: Z.front + 2, ms: 130, cls: 'burns', enter: 'drop', make: () => A.candle({ burn: 0.55, w: 48 }) }); if (step === N) prop('ring' + j, { x: xy(id) - 125, y: 410, z: Z.piece - 1, make: () => h('div.picked') }); });
      sign(extra.length ? 'Only one was named. The candle picks another.' : 'A tie! The candle decides.', step === N ? `${cap(v.tie.picks.map((x) => the(pc(x))).join(' and '))}. Bad luck, ${[...new Set(v.tie.picks.map((x) => pc(x).owner))].map((s) => `{${s}}`).join(' and ')}.` : `${plural(v.tie.places, 'place')} left under the chandelier.`);
    },
    placed(v) { look.chand = 'low'; look.sway = 2; pieces(v, { [v.threat[0]]: atThreat(v, 0), [v.threat[1]]: atThreat(v, 1) }); hanging(v); ropes(0); facts(v); light('two'); cue('drop', 0, () => { play('winch'); play('longCreak'); }); sign('Mind the chandelier!', `{${pc(v.threat[0]).owner}}'s ${pc(v.threat[0]).short} and {${pc(v.threat[1]).owner}}'s ${pc(v.threat[1]).short}.`); },
    question(v) {
      const s = v.session, both = s.pieces.length > 1, on = (id) => s.pieces.includes(id), ps = s.pieces.map(pc), vo = v.voters.map((x) => `{${x}}`); look.chand = 'low'; look.sway = 2;
      galleries(v, { lit: [s.owner] }); pieces(v, { [v.threat[0]]: atThreat(v, 0, { cls: on(v.threat[0]) ? 'nervous' : 'faded' }), [v.threat[1]]: atThreat(v, 1, { cls: on(v.threat[1]) ? 'nervous' : 'faded' }) }); hanging(v); ropes(0); facts(v, s.pieces);
      both ? light('two') : light('spot', { x: two[v.threat.indexOf(s.pieces[0])], y: 500, r: 210 }); tab(s.owner, 'On trial', 'act'); v.voters.forEach((x) => tab(x, 'Pulls a rope next', 'note')); face('q', s.owner, 720, 452, 132, 'shock', { max: 144 }); cue('bell', 0, 'bell');
      sign(both ? `{${s.owner}}, explain yourself!` : `{${s.owner}}, explain your ${ps[0].short}.`, both ? `Both are yours. ${vo.join(', ')} pull the ropes.` : `${vo.join(' and ')} pull the ropes. Ask anything.`);
    },
    ropes(v) {
      const n = v.locked.length; look.chand = 'low'; look.sway = 3; galleries(v); pieces(v, { [v.threat[0]]: atThreat(v, 0, { cls: 'nervous' }), [v.threat[1]]: atThreat(v, 1, { cls: 'nervous' }) }); hanging(v); ropes(Math.min(3, n)); light('two');
      locks('At the ropes', 'Has pulled', v.voters); [0, 1, 2, 3].filter((s) => !v.voters.includes(s)).forEach((s) => tab(s, 'Can only beg', 'note'));
      v.voters.forEach((s, i) => { const w = Math.min(144, plateW(s, 20)), y = 640 - v.voters.length * 52 + i * 52, on = v.locked.includes(s); prop('vo' + s, { x: 720 - w / 2, y, z: Z.actor + 2, v: 'v' + on, swap: 'thud', cls: on ? '' : 'calls', make: () => plate(s, { size: 20, w, tone: on ? 'emerald' : 'coral' }) }); });
      sign(v.single ? `{${pc(v.threat[0]).owner}} owns both. Three of you pull.` : `${v.voters.map((s) => `{${s}}`).join(' and ')} hold the ropes.`, `${v.single ? 'Only the piece with the most pulls falls.' : 'Same rope: one falls. Different ropes: both fall.'}|A pull pays half if it was genuine and uninsured.`);
      if (!carryOn()) facts(v);
    },
    fall(v) {
      const st = v.step, crash = st === 'crash', a = v.pulls; galleries(v); look.sway = 0;
      const dead = crash && at(200) ? v.falling : [], where = {}; v.threat.forEach((id, i) => { if (!dead.includes(id)) where[id] = atThreat(v, i, { cls: st === 'counts' ? 'nervous' : '', now: true }); });
      pieces(v, where); facts(v); hanging(v, { skip: dead }); if (!crash) { light(st === 'hold' ? 'dim' : 'two'); }
      const L1 = st !== 'counts' || cue('c0', 500, () => play('pin')), R1 = st !== 'counts' || cue('c1', 1300, () => play('pin')), end = st !== 'counts' || at(2050);
      if (st === 'counts') { cue('cr', 0, 'longCreak'); cue('res', 2050, 'drum'); }
      if (!crash) ropes(3, { tug: [st === 'counts' && L1 && a[0], st === 'counts' && R1 && a[1]], still: st === 'hold' });
      [L1, R1].forEach((on, i) => on && !crash && prop('count' + i, { x: [474, 966][i] - 48, y: 372, z: Z.front + 3, enter: 'stamp', make: () => h('div.count', { class: a[i] ? '' : 'none' }, h('b', String(a[i])), h('small', a[i] === 1 ? 'pull' : 'pulls')) }));
      const top = a[0] >= a[1] ? 0 : 1, short = (i) => pc(v.threat[i]).short;
      if (st === 'counts') sign(end ? (v.single ? `The ${short(top)} it is.` : a[0] && a[1] ? 'They split! Both!' : `They agree. Goodbye, ${short(top)}.`) : 'Who pulled what?', end ? null : 'Count the pulls. Nobody will say whose they were.');
      else if (st === 'hold') { sign('. . .'); look.chand = 'low'; }
      if (st === 'counts') { look.chand = 'low'; look.sway = 1; }
      if (crash) {
        const dbl = v.falling.length > 1, i0 = v.threat.indexOf(v.falling[0]); look.chand = dbl ? 'split' : i0 ? 'fallR' : 'fallL'; cue('snap', 0, 'snap'); cue('boom', 200, () => { play('crash'); flash(); shake(); });
        if (dbl && !at(260)) ['left', 'right'].forEach((half, i) => prop('half' + i, { x: 420, y: -20, z: Z.front + 6, enter: i ? 'splitR' : 'splitL', now: true, make: () => halves[i] || (halves[i] = A.chandelier({ half, w: 600 })) }));
        if (at(200)) { debris(v, v.falling, Z.front + 1); snapped(); } if (at(200)) v.falling.forEach((id) => cloudAt(v.threat.indexOf(id)));
        sign(at(700) ? 'C R A S H !' : '. . .', at(700) ? 'Nobody move. Let the dust settle.' : null);
      }
    },
    wreckage(v) {
      const cur = v.items[v.items.length - 1], i = v.threat.indexOf(cur.piece), p = pc(cur.piece), smashed = v.threat.filter((id) => pc(id).state === 'smashed'), where = {}; look.chand = 'gone'; galleries(v, v.step === 'pay' && cur.payment.to === 'owner' ? { lit: [cur.owner] } : {});
      v.threat.forEach((id, j) => { if (!smashed.includes(id)) where[id] = atThreat(v, j); }); pieces(v, where); hanging(v, { skip: smashed }); debris(v, smashed); snapped(); facts(v, [cur.piece]); light('spot', { x: two[i], y: 520, r: 230 });
      const seen = v.step !== 'truth' || at(1100), fake = cur.truth === 'forgery';
      smashed.forEach((id) => { const j = v.threat.indexOf(id), it = v.items.find((x) => x.piece === id), open = it && (it !== cur || seen), q2 = pc(id); if (!open) return cloudAt(j);
        prop('wreck' + j, { ...stand(two[j], 640, 196), s: 196 / BASE, z: Z.piece, enter: 'burst', make: () => A.wreck({ kind: it.truth === 'forgery' ? it.collapse : 'shards', material: q2.material || 'porcelain', seed: id, size: BASE }) });
        const cx = two[j], old = it !== cur, W1 = 234; prop('st' + j, { x: cx - W1 / 2, y: 172, z: Z.front, enter: 'stamp', o: old ? 0.8 : 1, make: () => A.stamp({ word: it.truth, w: W1 }) });
        if (old || v.step !== 'truth') prop('po' + j, { x: cx - 95, y: 272, z: Z.front - 1, enter: 'unroll', o: old ? 0.8 : 1, make: () => A.policy({ word: it.insured ? 'INSURED' : 'UNINSURED', ...has(it.owner), w: 190 }) });
        if (it.payment && (old || at(500))) { const y = it.payment, s = y.to === 'owner' ? `{${y.seat}} +${y.amount}` : y.to === 'pullers' ? `Rope pays ${y.each}` : 'Nobody is paid'; prop('pay' + j, { x: cx - 118, y: 412, z: Z.front, enter: 'pop', make: () => pan(236, 54, y.to === 'nobody' ? 'lacquer' : 'brass', line('big', s, 27, 196, 18), { step: 5, rule: false }) }); } });
      if (v.step === 'truth') cue('t', 1100, () => (fake ? (play('clunk'), play(cur.collapse)) : play('bell')));
      if (v.step === 'policy') cue('p', 0, () => { play('unroll'); play(cur.insured ? 'cashbox' : 'sad'); });
      if (v.step === 'pay') cue('m', 500, () => { const y = cur.payment, from = [two[i], 540]; if (y.to === 'owner') { play('coins'); coins(from, purseAt(y.seat), y.amount); } else if (y.to === 'pullers') { play('coins'); coins(from, [720, 880], y.each * y.pullers); } else play('bad'); });
      const alone = smashed.length < 2, other = v.threat.find((id) => !smashed.includes(id)), O = `{${cur.owner}}`;
      if (!seen && p.kind === 'heirloom') sign(`The poor ${p.short}!`, 'A real heirloom. But was it insured?');
      else if (!seen) sign(`Was the ${p.short} real?`, `${O} knows. ${p.seller != null && p.seller !== cur.owner ? `So does {${p.seller}}.` : ''}`);
      else if (v.step === 'truth') sign(fake ? 'A forgery!' : 'Genuine.', fake ? (p.seller !== cur.owner ? `{${p.seller}} sold it for ${p.price}, with a straight face.` : `{${p.seller}} knew all along.`) : 'What a pity.');
      else if (v.step === 'policy') sign(fake ? (cur.insured ? 'A forgery, and insured!' : 'A forgery, not insured.') : cur.insured ? 'Genuine, but insured.' : 'Genuine, and not insured!');
      else { const y = cur.payment; sign(y.to === 'owner' ? `${O} collects ${y.amount}${fake ? ' for rubbish!' : '.'}` : y.to === 'pullers' ? `Whoever pulled that rope pockets ${y.each}.` : 'Nobody gets a coin.', y.to === 'owner' ? 'The rope pays nothing.' : y.to === 'pullers' ? `${O} gets nothing.` : alone && pc(other).kind !== 'heirloom' ? `Was the ${pc(other).short} real? Not telling.` : 'Lovely noise, though.'); }
    },
    roundEnd(v) {
      const last = v.last, swept = at(2300), rk = v.estates.map((e) => Math.max(0, e.reckoned)), final = v.round === v.rounds, max = Math.max(...rk, 1), step = Math.min(8, 170 / max); look.chand = 'gone'; galleries(v); pieces(v); light('warm'); v.ready.forEach((s) => { tab(s, 'Ready', 'done'); sealed(s); });
      const ids = last.pulls.map((x) => x.piece), old = { ...v, threat: ids }, fell = last.fell;
      if (!swept) { debris(old, fell.map((x) => x.piece)); fell.forEach((x) => { const j = ids.indexOf(x.piece); prop('wreck' + j, { ...stand(two[j], 640, 196), z: Z.piece, make: () => A.wreck({ kind: x.truth === 'forgery' ? x.collapse : 'shards', material: pc(x.piece).material || 'porcelain', seed: x.piece, size: BASE }) }); }); prop('broom', { x: 1000, y: 400, z: Z.front, enter: 'sweep', make: () => A.broom({ w: 118 }) }); cue('sw', 200, 'sweep'); }
      fell.forEach((x, i) => { const p = pc(x.piece), w = 240, cx = fell.length > 1 ? [602, 838][i] : 720, y = x.payment, s = y.to === 'owner' ? `{${y.seat}} collected ${y.amount}` : y.to === 'pullers' ? `The rope paid ${y.each}` : 'Nobody was paid';
        prop('card' + i, { x: cx - w / 2, y: 84, z: Z.actor, enter: 'deal', delay: 200 + i * 200, make: () => pan(w, 232, 'champagne', h('div.gone', A.stamp({ word: x.truth, w: 138 }), A.wreck({ kind: x.truth === 'forgery' ? x.collapse : 'shards', material: p.material || 'porcelain', seed: x.piece, size: 100 }), line('big', `{${x.owner}}'s ${p.short}`, 24, 200, 18), h('div.mid', x.insured ? 'It was insured.' : 'It was not insured.'), line('small', s, 20, 200, 18, BODY)), { step: 7 }) }); });
      if (swept) { prop('chartt', { x: 520, y: 340, z: Z.front, make: () => h('div.blurb', { style: { width: '400px' } }, 'Coins, as far as anyone can count') }); P.forEach(({ seat: s }, i) => { const cx = [540, 660, 780, 900][i], hh = rk[s] * step, w = Math.min(122, plateW(s, 19)); prop('tw' + s, { x: cx - 39, y: 624 - hh - 22, z: Z.piece, enter: 'grow', delay: i * 150, v: 'n' + rk[s], make: () => tower(rk[s], step) }); prop('twn' + s, { x: cx - 60, y: 624 - hh - 66, z: Z.front, delay: 500 + i * 150, make: () => h('div.num', { class: rk[s] === max ? 'best' : '' }, `${rk[s]}?`) }); prop('twp' + s, { x: cx - w / 2, y: 622, z: Z.front, delay: i * 150, make: () => plate(s, { size: 19, w }) }); }); cue('c', 2350, 'coins'); }
      if (at(6000) && !at(10500)) { prop('mouse', { x: 400, y: 616, z: Z.sign + 3, enter: 'scurry', now: true, make: () => A.mouse({ w: 82 }) }); cue('sq', 6100, 'squeak'); }
      sign(final ? 'The auctions are over.' : 'The broom comes out.', `${last.envelopes ? `${plural(last.envelopes, 'secret envelope')} changed hands this round.` : 'Not one secret envelope this round.'}|${final ? 'Next: what was real?' : 'All insurance ends now.'}`);
    },
    valuation(v) {
      const c = v.tapped[v.tapped.length - 1], p = pc(c.piece), heir = p.kind === 'heirloom', hit = at(heir ? 700 : 950), fake = c.truth === 'forgery'; look.chand = 'high';
      galleries(v, { lit: [c.owner], money: (s) => `+${v.worth[s] - (s === c.owner && !hit ? c.worth : 0)}` }); auctioneer(hit ? 'hammer' : 'sell'); pieces(v, { [c.piece]: { ...stand(720, 531, BASE), whole: !hit, cls: hit && !fake ? 'glow' : '' } });
      pedestal('v', 720, p); light('spot', { x: 720, y: 470, r: 260 }); cue('hit', heir ? 700 : 950, () => { play('knock'); if (fake) { play('clunk'); play(c.collapse); } else { play('bell'); coins([720, 420], purseAt(c.owner), c.worth); } });
      const pw = plateW(c.owner); prop('own', { x: 912 - pw / 2, y: 520, z: Z.actor, v: 'o' + c.owner, make: () => plate(c.owner) });
      if (hit) prop('st:' + c.piece, { x: 790, y: 372, z: Z.front, enter: 'stamp', make: () => A.stamp({ word: c.truth, w: 226 }) });
      if (hit) prop('wo:' + c.piece, { x: 852, y: 564, z: Z.front, enter: 'pop', make: () => pan(120, 60, fake ? 'lacquer' : 'brass', h('div.big', `+${c.worth}`), { step: 5, rule: false }) });
      sign(!hit ? (heir ? `{${c.owner}}'s ${p.short} still stands.` : `Is {${c.owner}}'s ${p.short} real?`) : fake ? 'A forgery. Worth nothing.' : `Genuine! ${c.worth} for {${c.owner}}.`, heir ? p.name : p.unsold ? `{${p.seller}} never found a buyer.` : hit && fake ? `Sold to {${p.owner}} by {${p.seller}} for ${p.price}.` : `Bought from {${p.seller}} for ${p.price}.`);
      const n = v.order.length; strip('v', L.lots.x, L.lots.w, 'v' + v.index, 'lacquer', () => h('div.queue', v.order.slice(Math.max(0, Math.min(v.index - 3, n - 9)), Math.max(0, Math.min(v.index - 3, n - 9)) + 9).map((id) => { const x = pc(id), k = v.order.indexOf(id); return h('div', { class: k === v.index ? 'now' : k < v.index ? 'past' : '' }, x.collapse && k < v.index ? A.wreck({ kind: x.collapse, material: x.material, seed: id, size: 46 }) : A.piece({ ...x, size: 46, shadow: false })); })), { rule: false });
    },
    awards(v) {
      look.chand = 'gone'; galleries(v, { money: () => null }); pieces(v); light('warm'); cue('ta', 0, 'tada'); const st = v.step;
      const head = { swindle: 'Biggest swindle', disaster: 'Best disaster', envelopes: 'Secret envelopes' }[st]; prop('awt', { x: 446, y: 26, z: Z.front, enter: 'drop', v: st, swap: 'drop', make: () => banner(head) });
      if (st === 'swindle') { const a = v.swindle; if (!a) return void (auctioneer('shock'), sign('No swindles. How disappointing.', 'Not one forgery found a buyer.')); const p = pc(a.piece);
        face('l', a.seller, 552, 190, 186, 'smug'); if (at(600)) face('r', a.buyer, 888, 190, 186, 'shock'); pedestal('aw', 720, null); prop('aw', { ...stand(720, 531, BASE), z: Z.actor + 3, enter: 'burst', delay: 300, make: () => A.wreck({ kind: p.collapse || 'sawdust', material: p.material, seed: p.id, size: BASE }) }); prop('awp', { x: 624, y: 246, z: Z.front, enter: 'pop', delay: 900, make: () => pan(192, 76, 'brass', h('div.fact', h('div.big', `${a.price} coins`), h('div.mid', `round ${a.round}`)), { step: 6, rule: false }) });
        const level = v.pieces.filter((x) => x.id !== a.piece && x.truth === 'forgery' && x.price === a.price);
        return sign(`{${a.seller}} sold {${a.buyer}} a fake for ${a.price}.`, level.length ? `{${level[0].seller}}'s ${level[0].short} made ${a.price} too, but later.` : `${p.name}.`); }
      if (st === 'disaster') { const a = v.disaster; if (!a) return void (auctioneer('idle'), sign('The insurers had a lovely evening.', 'Nobody was ever paid for a disaster.')); const p = pc(a.piece);
        face('l', a.owner, 600, 190, 230, 'smug'); prop('awpol', { x: 752, y: 176, z: Z.front, delay: 900, enter: 'unroll', make: () => A.policy({ word: 'INSURED', ...has(a.owner), w: 214 }) }); pedestal('aw', 860, null); prop('aw', { ...stand(860, 531, BASE), z: Z.actor + 1, enter: 'burst', delay: 300, make: () => A.wreck({ kind: p.collapse || 'shards', material: p.material || 'porcelain', seed: p.id, size: BASE }) }); prop('aws', { x: a.amount > 10 ? 551 : 574, y: 514, z: Z.actor, delay: 600, enter: 'grow', make: () => A.coinStack({ n: a.amount, size: a.amount > 10 ? 98 : 52 }) });
        const level = v.history.flatMap((r) => r.fell).filter((x) => x.insured && x.piece !== a.piece && x.estimate === a.amount);
        return sign(`{${a.owner}} was paid ${a.amount} for a ruin.`, level.length ? `{${level[0].owner}}'s ${pc(level[0].piece).short} paid ${a.amount} too, but later.` : `${p.name}, round ${a.round}.`); }
      const all = v.envelopes || [], full = all.filter((e) => e.amount > 0).sort((a, b) => b.amount - a.amount), rows = full.concat(all.filter((e) => !e.amount)), show = rows.slice(0, 10), rest = rows.length - show.length;
      if (!all.length) return void (auctioneer('shock'), sign('Not one envelope. Suspicious.', 'Such honest people. Or such poor ones.'));
      const w = 616, hh = Math.min(500, 56 + show.length * 44); prop('list', { x: 412, y: 150, z: Z.front, enter: 'unroll', make: () => pan(w, hh, 'champagne', h('div.ledger', show.map((e, i) => h('div.row', { style: { animationDelay: `${400 + i * 330}ms` } }, h('small', `R${e.round}`), line('nm', `{${e.from}}`, 21, 104, 18), h('i', '\u2192'), line('nm', `{${e.to}}`, 21, 104, 18), h('span.amt', e.amount ? [A.coin({ size: 24 }), String(e.amount)] : h('small', 'empty')), line('note', e.note, 20, 222, 18, BODY)))), { step: 8 }) });
const n = plural(all.length, 'envelope'); sign('Who bribed whom?', !full.length ? `${n}, and every one of them empty.` : `${rest > 0 ? `${n}, the ${show.length} biggest shown.` : `${n} in all.`}|${top(all).map((s) => `{${s}}`).join(' and ')} gave away the most.`);
    },
    purses(v) {
      look.chand = 'gone'; const o = [...v.purses].sort((a, b) => a.total - b.total || a.genuine - b.genuine), max = Math.max(...o.map((r) => r.total), 1), step = Math.min(12, 400 / max), T = (i) => 900 + i * 1850; light('warm'); pieces(v);
      const done = (s) => at(T(o.findIndex((r) => r.seat === s)) + 1000); galleries(v, { money: (s) => (done(s) ? String(v.purses[s].total) : `+${v.purses[s].treasures}`) });
      v.purses.forEach((r) => { const s = r.seat, cx = [510, 650, 790, 930][s], i = o.indexOf(r), jh = r.treasures * step, gh = r.coins * step, w = Math.min(136, plateW(s, 20)), y0 = 618;
        prop('jt' + s, { x: cx - 39, y: y0 - jh - 22, z: Z.piece, enter: 'grow', delay: s * 90, make: () => tower(r.treasures, step, true) }); prop('jp' + s, { x: cx - w / 2, y: 622, z: Z.front, make: () => plate(s, { size: 20, w }) });
        if (at(T(i))) { prop('gt' + s, { x: cx - 39, y: y0 - jh - gh - 22, z: Z.piece + 1, enter: 'pour', make: () => tower(r.coins, step) }); cue('co' + s, T(i), 'coins'); }
        if (done(s)) prop('tt' + s, { x: cx - 60, y: y0 - jh - gh - 72, z: Z.front, enter: 'stamp', make: () => h('div.num.huge', String(r.total)) }); });
      prop('awt', { x: 446, y: 20, z: Z.front, enter: 'drop', v: 'p', make: () => banner('The purses') });
      strip('k', L.lots.x, L.lots.w, 'key', 'lacquer', () => h('div.keyr', h('span', h('i.jade'), 'genuine treasure'), h('span', h('i.gold'), 'coins in the purse')), { rule: false }); sign('Empty your purses!', 'Poorest first. The richest wins.');
    },
    results(v) {
      look.chand = 'high'; const rows = [...v.purses].sort((a, b) => a.place - b.place || a.seat - b.seat), win = rows.filter((r) => r.place === 1), rest = rows.filter((r) => r.place > 1); light('warm'); galleries(v, { lit: v.winners, money: (s) => String(v.purses[s].total) }); pieces(v);
      cue('mu', 300, 'harpsichord'); v.purses.forEach((r) => { const g = gal(r.seat); look.out.add(r.seat); if (r.place === 1) tab(r.seat, 'Richest', 'act');
        prop('sum' + r.seat, { x: g.x + 58, y: g.y + 239, z: Z.head, enter: 'rise', delay: 300 + r.seat * 120, make: () => pan(280, 62, r.place === 1 ? 'brass' : 'champagne', h('div.sum', h('i.gold'), h('b', String(r.coins)), h('span', r.coins === 1 ? 'coin' : 'coins'), h('i.jade'), h('b', String(r.treasures)), h('span', 'in real treasure')), { step: 5, rule: false }) }); });
      const ww = win.length === 1 ? 214 : win.length === 2 ? 180 : 128; win.forEach((r, i) => { const cx = 720 + (i - (win.length - 1) / 2) * (ww + 22), y = 226; prop('ray' + i, { x: cx - 300, y: y - 175, z: Z.back, cls: 'rays', make: () => h('i.burst') }); face('w' + i, r.seat, cx, y, ww, 'smug', { enter: 'drop' }); });
      rest.forEach((r, i) => { const cx = 720 + (i - (rest.length - 1) / 2) * 168; prop('face:r' + i, { x: cx - 48, y: 510, z: Z.actor, enter: 'rise', delay: 500 + i * 200, make: () => A.portrait({ ...has(r.seat), mood: i % 2 ? 'shock' : 'glum', w: 96 }) }); prop('pl' + i, { x: cx - 74, y: 599, z: Z.actor + 1, delay: 500 + i * 200, make: () => pan(148, 36, 'lacquer', [token(P[r.seat], 22), h('b', { style: { fontSize: '20px' } }, `${ORD[r.place]}: ${r.total}`)], { cls: 'plate', step: 4, rule: false }) }); });
      sign(win.length > 1 ? `${win.map((r) => `{${r.seat}}`).join(' and ')} share it: ${win[0].total}` : `{${win[0].seat}} is the richest: ${win[0].total}`, win.length > 1 ? 'Equally solvent. How awkward.' : `${plural(win[0].coins, 'coin')} and ${win[0].treasures} in genuine treasure.`, { y: 638 });
    },
  };
  const halves = [];
  const top = (all) => { const n = [0, 0, 0, 0]; all.forEach((e) => { n[e.from] += e.amount; }); const m = Math.max(...n); return [0, 1, 2, 3].filter((s) => n[s] === m); };
  // what is left of the ropes, swinging from the ceiling
  function snapped() { [474, 966].forEach((x, i) => prop('stump' + i, { x: x - 18, y: -14, z: Z.rope, enter: 'fade', cls: 'rope swings', make: () => h('div', { style: { clipPath: 'inset(0 -40px 57% -40px)' } }, A.rope({ w: 36, h: i ? 270 : 330, fray: 3, tassel: false })) })); }
  function debris(v, ids, z = Z.ped) { if (ids.length > 1) prop('debris', { x: 440, y: 478, z, enter: 'burst', make: () => A.chandelierWreck({ w: 560 }) }); else if (ids.length) prop('debris', { x: two[v.threat.indexOf(ids[0])] - 200, y: 526, z, enter: 'burst', make: () => A.chandelierWreck({ w: 400 }) }); }
  function scene(v) {
    if (SCENES[v.phase]) SCENES[v.phase](v); else sign('One moment.');
    if (!['results', 'awards', 'purses'].includes(v.phase)) lamp();
    if (['bid', 'tie', 'letter'].includes(v.phase) && carryOn()) props = props.filter((p) => !p.k.startsWith('strip:'));
    if (v.lastCall && ['nominate', 'question', 'ropes'].includes(v.phase)) prop('last', { x: 480, y: 6, z: Z.top - 1, enter: 'ribbon', make: () => pan(480, 46, 'champagne', line('mid', v.lastCall, 21, 440, 18, BODY), { step: 4, rule: false }) });
    if (performance.now() < ribbonUntil && !['valuation', 'awards', 'purses', 'results'].includes(view.phase)) prop('ribbon', { x: 530, y: 12, z: Z.top, enter: 'ribbon', make: () => pan(380, 68, 'champagne', [A.envelope({ w: 62 }), h('div.mid', 'An envelope has changed hands.')], { cls: 'ribbon', step: 6, rule: false }) });
  }

  // ---------- plumbing ----------
  function size() {
    const w = root.clientWidth || W, hh = root.clientHeight || H, s = Math.min(w / W, hh / H), nx = Math.max(0, Math.min(150, (w / s - W) / 2)), change = nx !== ox; ox = nx;
    world.style.transform = `translate(${((w - W * s) / 2).toFixed(2)}px,${((hh - H * s) / 2).toFixed(2)}px) scale(${s})`; if (change && view) { box.classList.add('still'); paint(); void box.offsetWidth; box.classList.remove('still'); }
  }
  const watch = new ResizeObserver(size); watch.observe(root); size();
  const wax = setInterval(() => { if (view && !info.paused && view.phase !== 'results' && burnt() !== lastBurn) paint(); }, 700);
  const creaks = setInterval(() => { if (!view || info.paused) return; if (['question', 'ropes'].includes(view.phase) && Math.random() < 0.6) play('creak', view.phase === 'ropes' ? 1 : 0.6); else if (Math.random() < 0.12 && view.phase !== 'letter' && view.phase !== 'fall') noise(0.03, { freq: 2400, volume: 0.05 }); }, 2600);

  return {
    render(v, i) {
      info = i || {}; const k = [v.phase, v.round, v.lot, v.step || v.stage, v.index, v.session && v.session.index].join('|'), first = !view;
      box.classList.toggle('paused', !!info.paused);
      if (k !== key) {
        key = k; wakes.forEach(clearTimeout); wakes.clear(); fired = new Set(); const heir = v.phase === 'valuation' && v.order[v.index] && v.order[v.index][0] === 'H';
        const nominal = NOMINAL[v.phase === 'valuation' ? (heir ? 'valueHeirloom' : 'valueLot') : v.step || (v.phase === 'letter' ? v.stage : v.phase)], dur = info.timer && info.timer.dur; q = nominal && dur ? Math.max(0.1, Math.min(1, dur / nominal)) : 1;
        start = performance.now() - (first ? api.previewAt ?? 1e6 : 0); if (first && v.phase === 'nominate') start = performance.now(); jump = first;
      }
      view = v; const seals = JSON.stringify(v.locked || v.ready || []); if (!first && seals !== lastSeals && seals.length > lastSeals.length) play('seal'); lastSeals = seals;
      for (const e of info.events || []) { if (e.name === 'envelope') wait((e.data && e.data.wait) || 5000, () => { ribbonUntil = performance.now() + 3600; play('rustle'); paint(); wait(3700, paint, later); }, later); if (e.name === 'gutter') play('gutter'); }
      if (first) { box.classList.add('still'); wait(60, () => box.classList.remove('still'), later); }
      paint();
    },
    destroy() { dead = true; clearInterval(creaks); clearInterval(wax); watch.disconnect(); [...wakes, ...later].forEach(clearTimeout); nodes.clear(); root.replaceChildren(); },
  };
}
