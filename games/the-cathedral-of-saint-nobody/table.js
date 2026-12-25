// The Cathedral of Saint Nobody: the shared table.
// One 1440 x 848 picture made of stacked SVG layers. render() may be called at any time: every phase is drawn from its view alone.
//   slot(...)  keeps a piece until its key changes, so only what changed moves
//   past(ms)   is false until that long into the present beat, then draws again; a reloaded table sees the finished picture at once
//   cue(ms,fn) does something once at that moment of a beat (sounds, flying coins); never after a reload
import * as A from '/games/the-cathedral-of-saint-nobody/art.js';
const { C, DISPLAY, BODY, LAYOUT: Y } = A;
const EASE = 'cubic-bezier(.2,.8,.2,1)', IN = 'cubic-bezier(.5,0,.9,.5)', BACK = 'cubic-bezier(.3,1.5,.5,1)';
const NAME = { bell: 'Bell', gargoyle: 'Gargoyle', window: 'Window', saint: 'Saint statue', organ: 'Organ', goat: 'Goat' };
const SEATS = [0, 1, 2, 3];
const and = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
const dot = (s) => (s.endsWith('.') ? s : s + '.');
const signed = (n) => (n > 0 ? '+' + n : n < 0 ? '\u2212' + -n : '0');
const plain = (n) => (n < 0 ? '\u2212' + -n : String(n));

export function mount(root, api) {
  const { h, players: P, tone, noise } = api;
  const calm = !!api.reducedMotion || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const name = (s) => (P[s] ? P[s].name : 'the church');
  const G = (a, ...k) => h('g', a || {}, ...k);
  const put = (x, y, ...k) => G({ transform: `translate(${x} ${y})` }, G(null, ...k)); // the outer group places a piece, the inner one is free to move
  const fx = (el) => el.firstChild;

  // ---------------------------------------------------------------- lettering, measured so that long names always fit
  const pen = document.createElement('canvas').getContext('2d');
  const fontOf = (o) => (o.body ? BODY : DISPLAY), weightOf = (o) => o.weight || (o.body ? 600 : 400);
  const width = (s, size, o = {}) => { pen.font = `${o.italic ? 'italic ' : ''}${weightOf(o)} 100px ${fontOf(o)}`; return (pen.measureText(s).width * size) / 100; };
  function txt(x, y, s, size, o = {}) {
    s = String(s); const w = o.max && width(s, size, o); if (w > o.max) size = Math.floor((size * o.max * 10) / w) / 10;
    return h('text', { x, y, 'font-size': size, 'font-family': fontOf(o), 'font-weight': weightOf(o), 'font-style': o.italic && 'italic', 'text-anchor': o.anchor || 'middle', fill: o.fill || C.ink, stroke: o.stroke, 'stroke-width': o.stroke && (o.sw || 6), 'paint-order': o.stroke && 'stroke', 'stroke-linejoin': 'round' }, s);
  }
  function breakLines(s, size, w, o) { const out = ['']; for (const word of String(s).split(' ')) { const t = (out[out.length - 1] + ' ' + word).trim(); if (out[out.length - 1] && width(t, size, o) > w) out.push(word); else out[out.length - 1] = t; } return out; }
  // A paragraph centred (or not) in a box x, y, w, height: shrinks until it fits
  function para(x, y, w, tall, s, size, o = {}) {
    let l, lh; for (;;) { l = breakLines(s, size, w, o); lh = size * (o.lh || 1.2); if ((l.length * lh <= tall && l.every((t) => width(t, size, o) <= w)) || size < 15) break; size -= 1; }
    const top = o.top ? y : y + (tall - l.length * lh) / 2, ax = o.anchor === 'start' ? x : x + w / 2;
    return G(null, l.map((t, i) => txt(ax, top + lh * i + lh / 2 + size * 0.34, t, size, o)));
  }
  const tok = (seat, x, y, size) => { const t = api.token(P[seat], size); t.setAttribute('x', x); t.setAttribute('y', y); return t; };
  // colour, shape and name together, never colour alone
  function who(seat, cx, y, size, o = {}) { const t = size * 0.95, w = Math.min(o.max || 400, width(name(seat), size, o) + t + 8), x = o.anchor === 'start' ? cx : cx - w / 2; return G(null, tok(seat, x, y - t * 0.86, t), txt(x + t + 8, y, name(seat), size, { ...o, anchor: 'start', max: (o.max || 400) - t - 8 })); }
  // Whoever paid for an ornament has a brass plate with their colour and shape on its sill
  const plate = (cx, y, seats, size) => { const w = seats.length * (size + 3) + 9; return G({ class: 'plate' }, inked(`M${cx - w / 2} ${y - 1}L${cx + w / 2} ${y + 1} ${cx + w / 2 - 1} ${y + size + 7}H${cx - w / 2 + 1}Z`, C.gold, 1.8), seats.map((s, i) => tok(s, cx - w / 2 + 6 + i * (size + 3), y + 4, size))); };
  const named = (el, i, ornaments) => { ornaments.forEach((o, side) => { const bay = o.standing && (o.donors || []).length && el.querySelector(`.csn-bay-${side ? 'b' : 'a'}`); if (bay) bay.append(plate((side ? 1 : -1) * A.storeyWidth(i) * 0.325, -19, o.donors, 17)); }); return el; };
  const tall = (v, el) => { v.forEach((s, i) => { const g = el.querySelector(`.csn-shift[data-i="${i}"]`); if (g) named(g, i, s.ornaments); }); return el; };
  const rule = (x0, y, x1, col = C.parchSh, sw = 1.6) => h('path', { d: `M${x0} ${y}Q${(x0 + x1) / 2} ${y + 3} ${x1} ${y - 1}`, fill: 'none', stroke: col, 'stroke-width': sw, 'stroke-linecap': 'round' });
  const inked = (d, fill = 'none', sw = 2.4, more) => h('path', { d, fill, stroke: C.ink, 'stroke-width': sw, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...more });

  // ---------------------------------------------------------------- time
  let live = false, lag = 0, beat = '', beatAt = 0, done = new Set(), timers = new Map(), view = null, before = null, gone = false, last = {};
  const later = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); if (!gone) fn(); }, ms); timers.set(id, 1); return id; };
  const past = (ms) => { if (!live || calm) return true; const t = performance.now() - beatAt; if (t >= ms - 8) return true; if (!done.has('p' + ms)) { done.add('p' + ms); later(ms - t, redraw); } return false; };
  const cue = (ms, fn) => { const id = 'c' + ms + fn; if (!live || done.has(id)) return; done.add(id); const t = performance.now() - beatAt; if (t > ms + 400) return; later(Math.max(0, ms - t), fn); };
  // browsers do not agree on moving an <svg> inside an <svg>, so give it a group to ride in
  const able = (el) => { if (!el || el.tagName !== 'svg' || !el.ownerSVGElement) return el; if (el.parentNode && el.parentNode._ride) return el.parentNode; const g = h('g'); g._ride = true; el.replaceWith(g); g.append(el); return g; };
  const move = (el, frames, ms, o = {}) => { el = able(el); if (calm || !live || !el) { if (o.then) o.then(); return; } const many = frames.length > 2, a = el.animate(many ? frames.map((f) => ({ easing: o.ease || 'cubic-bezier(.4,0,.4,1)', ...f })) : frames, { duration: ms, delay: o.delay || 0, easing: many ? 'linear' : o.ease || EASE, fill: 'backwards', iterations: o.times || 1, direction: o.dir || 'normal' }); if (o.then) a.finished.then(() => !gone && o.then(), () => {}); return a; };
  const middle = (el) => { el = able(el); el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center'; return el; };
  const pop = (el, delay = 0, from = 0) => el && move(middle(el), [{ transform: `scale(${from})` }, { transform: 'scale(1.16)', offset: 0.65 }, { transform: 'scale(1)' }], 380, { delay });
  const fade = (el, delay = 0, ms = 350) => move(el, [{ opacity: 0 }, { opacity: 1 }], ms, { delay });

  // ---------------------------------------------------------------- pieces that stay until they change
  const exits = new Set();
  const bye = (el, frames, ms = 260, o = {}) => { if (calm || !live) return el.remove(); exits.add(el); const a = el.animate(frames || [{ opacity: 1 }, { opacity: 0 }], { duration: ms, delay: o.delay || 0, easing: o.ease || 'ease-in', fill: 'both' }); const end = () => { exits.delete(el); el.remove(); }; a.finished.then(end, end); };
  function slot(where, id, key, build, o = {}) {
    const m = where._slots || (where._slots = new Map()), old = m.get(id);
    if (old && old.key === key && key != null) return old.el;
    if (old) { m.delete(id); if (key != null && o.swap) old.el.remove(); else (o.leave || bye)(old.el); }
    if (key == null) return null;
    const el = build(); if (o.under) where.prepend(el); else where.append(el); m.set(id, { key, el }); if (live && !calm && o.enter) o.enter(el, old && old.el); return el;
  }
  const only = (where, ids) => { for (const id of [...(where._slots || new Map()).keys()]) if (!ids.includes(id)) slot(where, id, null); };

  // ---------------------------------------------------------------- the desk, and pages that turn
  const table = h('div.csn-table'); root.append(table);
  const layer = (cls) => h('svg' + (cls || ''), { viewBox: '0 0 1440 848', preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' });
  { // seen only where the window is wider than the page
    const d = layer(), plank = [[-560, '#4A2E1C'], [-330, '#523420'], [-120, '#472B1A'], [1330, '#4A2E1C'], [1560, '#523420'], [1790, '#472B1A']];
    d.append(h('path', { d: 'M-700-400H2140V1300H-700Z', fill: '#4A2E1C' }), ...plank.map(([x, c]) => G(null, h('path', { d: `M${x} -400h228v1700h-228z`, fill: c }), h('path', { d: `M${x} -400v1700M${x + 60} -400q14 700-6 1700M${x + 150} -400q-18 800 10 1700`, stroke: '#2C190E', 'stroke-width': 2.4, fill: 'none', opacity: 0.7 }))),
      h('path', { d: 'M-14-10H1470V872H-14Z', fill: '#1E1009', opacity: 0.55 }), ...[12, 8, 4].map((k, i) => h('path', { d: `M${-k}-20H${1440 + k}V870H${-k}Z`, fill: ['#A98F62', '#C9B486', '#B7A072'][i], stroke: C.ink, 'stroke-width': 1.4 })),
      A.candle({ x: -86, y: 60, w: 68, level: 0.6 }), G({ transform: 'rotate(-8 -50 600)' }, A.trowel({ x: -80, y: 560, w: 58 })), A.purse({ x: 1456, y: 120, w: 70 }), A.coin({ x: 1458, y: 206, size: 34 }), A.coin({ x: 1490, y: 222, size: 34 }), A.snail({ x: 1454, y: 640, w: 74 }));
    table.append(d);
  }
  let scene = null;
  function page(kind, names) {
    if (scene && scene.kind === kind) return scene;
    const old = scene, el = h('div.csn-scene'), s = { kind, el };
    for (const n of names) { const svg = layer(n === 'over' ? '.csn-over' : ''); el.append(svg); s[n] = svg; }
    s.group = (l, ...ids) => { for (const id of ids) s[l].append(s[id] = G({ class: 'g-' + id })); };
    if (old) { if (live && !calm) { old.el.style.zIndex = 5; const r = table.getBoundingClientRect(), k = Math.min(r.width / 1440, r.height / 848) || 1; old.el.style.transformOrigin = `${(r.width - 1440 * k) / 2}px 50%`; bye(old.el, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-100deg)' }], 850, { ease: 'cubic-bezier(.5,.05,.6,1)' }); rustle(); lag = 420; } else old.el.remove(); }
    table.append(el); scene = s; return s;
  }
  const spot = (el) => { const a = el.getBoundingClientRect(), m = scene.over.getScreenCTM(); return [(a.left + a.width / 2 - m.e) / m.a, (a.top + a.height / 2 - m.f) / m.d]; };
  // Something crosses the page on an arc, then is gone
  function fly(what, [x0, y0], [x1, y1], ms, o = {}) {
    if (calm || !live) { if (o.land) o.land(); return; }
    const el = G({ style: { opacity: 0 } }, what), top = o.arc ?? 120, n = 10, s0 = o.from ?? 1, s1 = o.to ?? 1; scene.over.append(el);
    const f = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return { transform: `translate(${x0 + (x1 - x0) * t}px, ${y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * top}px) rotate(${(o.spin || 0) * t}deg) scale(${s0 + (s1 - s0) * t})`, opacity: i === n && o.vanish ? 0 : 1 }; });
    const a = el.animate(f, { duration: ms, delay: o.delay || 0, easing: o.ease || 'cubic-bezier(.35,.1,.5,1)', fill: 'forwards' });
    const end = (ok) => { el.remove(); if (ok && !gone && o.land) o.land(); }; a.finished.then(() => end(true), () => end(false));
  }
  const flyCoin = (from, to, delay, o = {}) => fly(A.coin({ x: -20, y: -20, size: 40, value: o.value, sign: o.sign }), from, to, o.ms || 520, { delay, arc: o.arc ?? 110, land: () => { clink(o.n || 0); if (o.land) o.land(); } });
  const plaqueAt = (s) => [Y.plaques[s].x + 75, Y.plaques[s].y + 80];

  // ---------------------------------------------------------------- sound
  const clink = (n = 0) => { tone(1318 * Math.pow(1.06, n % 8), 0.12, { type: 'square', volume: 0.035 }); tone(2093 * Math.pow(1.06, n % 8), 0.22, { type: 'sine', volume: 0.06, delay: 0.03 }); };
  const rustle = () => { noise(0.45, { freq: 1500, slide: 4200, volume: 0.12, q: 0.7 }); noise(0.2, { freq: 900, volume: 0.1, delay: 0.5 }); };
  const thud = (v = 0.45) => { tone(110, 0.34, { type: 'sine', slide: 38, volume: v }); noise(0.18, { freq: 180, volume: v * 0.6 }); noise(0.4, { freq: 700, slide: 240, volume: v * 0.22, delay: 0.06 }); };
  const snap = () => { noise(0.05, { freq: 3400, volume: 0.4, q: 2 }); noise(0.09, { freq: 1500, volume: 0.25, delay: 0.05, q: 3 }); };
  const creak = (d = 0) => { tone(88, 0.9, { type: 'sawtooth', slide: 61, volume: 0.045, delay: d }); tone(131, 0.7, { type: 'sawtooth', slide: 96, volume: 0.025, delay: d + 0.15 }); };
  const knock = () => { noise(0.05, { freq: 900, volume: 0.22, q: 4 }); tone(190, 0.07, { type: 'sine', volume: 0.12 }); };
  const bell = (f = 196, v = 0.22, d = 0) => { [[1, 2.6, v], [2.01, 1.8, v * 0.4], [2.76, 1.1, v * 0.25], [5.4, 0.5, v * 0.1]].forEach(([k, t, vol]) => tone(f * k, t, { type: 'sine', volume: vol, delay: d })); };
  const chord = (notes, t, v, type = 'triangle', d = 0) => notes.forEach((f, i) => { tone(f, t, { type, volume: v, delay: d + i * 0.05 }); tone(f * 1.004, t, { type, volume: v * 0.7, delay: d + i * 0.05 }); });
  const bleat = (d = 0) => { for (let i = 0; i < 6; i++) tone(520 - i * 14, 0.085, { type: 'sawtooth', slide: 455 - i * 12, volume: 0.06, delay: d + i * 0.075 }); };
  const drumroll = (n = 14, step = 0.065) => { for (let i = 0; i < n; i++) noise(0.07, { freq: 170, volume: 0.08 + i * 0.014, delay: i * step }); };
  const LUTE = [220, 330, 261.6, 330, 293.7, 440, 349.2, 293.7, 246.9, 329.6, 392, 329.6, 220, 261.6, 330, 261.6]; let pluck = 0;
  const lute = () => { const f = LUTE[pluck++ % LUTE.length]; tone(f, 0.75, { type: 'triangle', volume: 0.032 }); tone(f * 2, 0.3, { type: 'sine', volume: 0.012 }); if (pluck % 8 === 1) tone(110, 1.1, { type: 'triangle', volume: 0.034 }); };
  const HEAR = {
    ready: () => { tone(660, 0.12, { volume: 0.09 }); tone(990, 0.2, { volume: 0.06, delay: 0.07 }); }, bribe: () => { noise(0.14, { freq: 2600, volume: 0.1 }); [0.32, 0.42].forEach((d, i) => tone(1568 + i * 420, 0.18, { type: 'sine', volume: 0.1, delay: d })); },
    withdraw: () => noise(0.25, { freq: 2600, slide: 900, volume: 0.13 }), final: () => { knock(); tone(523, 0.16, { volume: 0.08, delay: 0.06 }); }, moreTime: () => { tone(784, 0.18, { volume: 0.12 }); tone(1047, 0.3, { volume: 0.12, delay: 0.12 }); },
    sealed: () => { [0, 0.14, 0.28].forEach((d) => noise(0.06, { freq: 420, volume: 0.3, delay: d })); bell(392, 0.1, 0.3); }, sealedSack: () => { tone(120, 0.18, { type: 'sine', slide: 60, volume: 0.35 }); noise(0.12, { freq: 500, volume: 0.15 }); },
    sack: (d) => { if (d.kind === 'mortar') { noise(0.12, { freq: 420, volume: 0.4, q: 1.5 }); tone(170, 0.14, { type: 'sine', slide: 70, volume: 0.25 }); } else { noise(1.05, { freq: 5200, slide: 2600, volume: 0.2, q: 0.6 }); setTimeout(() => { if (!gone) { snap(); if (d.cracks >= 5) creak(0.15); } }, 330); } },
    inspect: () => { tone(392, 0.3, { type: 'sine', volume: 0.12 }); tone(370, 0.5, { type: 'sine', volume: 0.12, delay: 0.24 }); }, inquest: () => { bell(98, 0.35, 0.5); [1.5, 2.3, 3.1].forEach((d) => noise(0.14, { freq: 110, volume: 0.4, delay: d })); }, ballots: () => bell(147, 0.2),
    ballot: () => { noise(0.1, { freq: 2200, volume: 0.18 }); noise(0.05, { freq: 420, volume: 0.25, delay: 0.1 }); }, noSand: () => { bell(196, 0.2, 0.4); bleat(1.6); }, portrait: () => { chord([261.6, 329.6, 392, 523.3], 2.6, 0.06, 'triangle', 0.5); [0.5, 0.9, 1.3].forEach((d, i) => bell(392 + i * 98, 0.12, d)); },
  };

  // ---------------------------------------------------------------- shared furniture
  function headline(where, text, o = {}) {
    const p = o.at || Y.headline, w = o.w || p.w; if (text == null) return slot(where, 'head', null);
    slot(where, 'head', text + (o.color || ''), () => { const size = o.size || 34, room = w - 110, t = o.seat == null ? 0 : 42, tw = Math.min(room - t, width(text, size)), x = w / 2 - (tw + t) / 2;
      return put(p.x + (p.w - w) / 2, p.y, A.ribbon({ w, color: o.color }), G({ class: 'words' }, t ? tok(o.seat, x, 10, 32) : null, txt(x + t + tw / 2, 37, text, size, { fill: C.parchHi, max: room - t }))); },
    { swap: true, enter: (el) => { const f = fx(el); f.style.transformOrigin = `${w / 2}px 31px`; move(f, [{ transform: 'scaleX(.15)', opacity: 0 }, { transform: 'scaleX(1.03)', opacity: 1, offset: 0.7 }, { transform: 'scaleX(1)', opacity: 1 }], 380, { delay: lag }); fade(f.querySelector('.words'), lag + 200, 200); } });
  }
  const unroll = (w) => (el) => { const f = fx(el); f.style.transformOrigin = `${w / 2}px 0px`; move(f, [{ transform: 'scale(.9,.05)', opacity: 0 }, { transform: 'scale(1,1.04)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], 420, { delay: lag }); };
  // A scroll in the open sky beside the tower
  function notice(where, key, y, tall, kids, o = {}) { const w = o.w || Y.action.w, x = o.x || Y.action.x; return slot(where, 'notice', key, () => put(x, y, A.scroll({ vw: w, vh: tall }), ...kids(w)), { swap: true, enter: unroll(w) }); }
  // Large broken-glass window. Cracks can pass the limit for a moment; the window has only so many panes
  function meter(n, total, was) {
    const over = n > total, el = A.crackMeter({ ...Y.meter, x: 0, y: 0, cracks: Math.min(n, total), total });
    const label = el.lastElementChild; if (n >= total) { label.textContent = 'Too many cracks'; label.setAttribute('font-size', 25); } else if (n === 1) label.textContent = `1 of ${total} cracks`;
    el.querySelectorAll('.csn-pane:not(.is-broken)').forEach((p) => { const k = Number(p.dataset.k); if (k === 7 || k === 8) { const g = p.firstElementChild; g.lastElementChild.remove(); g.append(k === 7 ? A.pigeon({ x: 52, y: 97, w: 42 }) : A.trowel({ x: 142, y: 82, w: 38 })); } });
    if (over) el.classList.add('is-over'); el.dataset.was = was; return put(Y.meter.x, Y.meter.y, el);
  }

  // ================================================================ the building site
  const LINE_Y = 690;
  let shownMaster = null, shownCracks = 0, leanNow = null;
  function site(v) {
    const S = page('site', ['back', 'main', 'over']), t = v.phase;
    if (!S.sky) { S.group('back', 'sky'); S.group('main', 'tower', 'falling', 'heap', 'crane', 'wonder', 'ropes', 'signs', 'cart', 'act', 'left', 'plaques', 'head'); S.crane.append(A.crane(Y.crane)); shownMaster = before && before.master; shownCracks = v.cracks; leanNow = null; }
    slot(S.sky, 'page', 'r' + v.round, () => A.page({ time: (v.round - 1) / Math.max(1, v.rounds - 1) }), { enter: (el, old) => old && fade(el, 0, 1100), leave: (el) => bye(el, [{ opacity: 1 }, { opacity: 1 }], 1200) });
    S.crane.classList.toggle('is-hauling', ['round', 'storey'].includes(t));

    // ---- what the cracks show
    let cracks = v.cracks; if (t === 'reveal' && v.reveal.miracle && !past(1300)) cracks = shownCracks; if (t === 'reveal' && v.reveal.opened.length && !v.reveal.counted && !past(300)) cracks = Math.min(cracks, shownCracks);
    const was = shownCracks; shownCracks = cracks;
    slot(S.left, 'meter', 'm' + cracks, () => meter(cracks, v.collapseAt, was), { swap: true, enter: (el) => { const mended = cracks < was; for (const p of el.querySelectorAll('.csn-pane')) { const k = Number(p.dataset.k); if (mended ? k > cracks && k <= was : k > was && k <= cracks) { move(p, mended ? [{ filter: 'brightness(3)', opacity: 0.2 }, { filter: 'brightness(1)', opacity: 1 }] : [{ filter: 'brightness(6)' }, { filter: 'brightness(1)' }], mended ? 900 : 260); if (!mended) shards(k, el); } } if (!mended) move(fx(el), [{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], 240); } });
    slot(S.left, 'round', 'r' + v.round, () => put(Y.round.x, Y.round.y, A.roundPlate({ round: v.round, total: v.rounds, w: 232 })), { swap: true, enter: (el) => { const d = middle(el.querySelector('.csn-dropcap')); move(d, [{ transform: 'rotateY(90deg)' }, { transform: 'rotateY(0)' }], 450, { delay: 200 + lag }); } });

    tower(S, v, cracks); heap(S, v); hat(S, v); margin(S, v);
    const signs = ['round', 'haggle', 'build', 'storey'].includes(t); offers(S, signs ? v : null);
    cart(S, ['sacks', 'reveal'].includes(t) ? v : null);
    const wonder = t === 'reveal' && v.reveal.miracle; slot(S.wonder, 'rays', wonder ? 'on' : null, () => G(null, A.miracle({ x: Y.picture.x, y: Y.picture.y, vw: Y.picture.w, vh: Y.picture.h })), { enter: (el) => { fade(el, 0, 700); move(el.querySelector('.csn-hand'), [{ transform: 'translateY(-150px)' }, { transform: 'translateY(8px)', offset: 0.8 }, { transform: 'none' }], 1300); }, leave: (el) => bye(el, null, 700) });
    ACTS[t](S, v);
  }
  function shards(k) { const x = Y.meter.x + (k % 2 ? 71 : 161), y = Y.meter.y + [336, 265, 194, 116][Math.floor((k - 1) / 2)]; for (let i = 0; i < 5; i++) fly(inked('M-9-7L8-10 11 4-3 10Z', [C.verm, C.gold, C.ultra, C.moss, C.plum][(k + i) % 5], 1.8), [x + (i - 2) * 12, y], [x + (i - 2) * 38, 742 + (i % 3) * 18], 620 + i * 60, { arc: 40, spin: 260 * (i % 2 ? 1 : -1), ease: IN, vanish: true }); }

  // ---- the tower itself
  function tower(S, v, cracks) {
    const t = v.phase; let list = v.storeys, worried = false, dir = v.leanDir, sway = false;
    if (t === 'storey' && !past(2760)) list = list.slice(0, -1);
    if (t === 'collapse') { if (past(2000)) list = list.slice(0, -1); worried = past(1050) && !past(2000); sway = !past(1100); }
    const model = A.fromView(list).map((s, i) => ({ ...s, sand: list[i].sand }));
    const key = JSON.stringify([list.map((s) => [s.round, s.ornaments.map((o) => o.standing), s.sand]), cracks, dir, worried]);
    const had = leanNow; leanNow = { cracks, dir, tags: list.map((s) => s.sand != null), count: list.length };
    slot(S.tower, 'tower', key, () => put(Y.tower.x, Y.tower.y, tall(list, A.cathedralG({ storeys: model, cracks, dir, worried }))), { swap: true, enter: (el) => { if (!had) return;
      const now = el.querySelector('.csn-lean'), then = `rotate(${had.dir * A.lean(had.cracks)}deg)`, goal = now.style.transform;
      if (then !== goal) { now.style.transition = 'none'; now.style.transform = then; now.getBoundingClientRect(); now.style.transition = ''; now.style.transform = goal; }
      if (cracks > had.cracks) { let i = 0; el.querySelectorAll('.csn-crack').forEach((c) => { if (Number(c.dataset.k) > had.cracks) move(c, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], 120, { delay: 60 + 70 * i++ }); }); move(fx(el), [{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }], 260); }
      el.querySelectorAll('.csn-shift').forEach((s, i) => { if (list[i].sand != null && !had.tags[i] && i < had.count) { const g = s.querySelector('.csn-sandtag'); if (g) pop(g, 100); } });
      if (list.length > had.count) { const f = fx(el); f.style.transformOrigin = '0 0'; move(f, [{ transform: 'scale(1.02,.975)' }, { transform: 'scale(.996,1.008)' }, { transform: 'none' }], 300); }
    } });
    const el = S.tower._slots.get('tower').el;
    if (sway) cue(0, () => { const f = fx(S.tower._slots.get('tower').el); f.style.transformOrigin = '0 0'; const a = 1.7 * dir; move(f, [0, a, -a, a * 1.5, -a, a * 0.6, 0].map((r) => ({ transform: `rotate(${r}deg)` })), 1100, { ease: 'ease-in-out' }); });
    // a new storey swings in from the crane
    if (t === 'storey') cue(1450, () => {
      const n = v.storeys.length - 1, s = v.storeys[n], w = A.storeyWidth(n), top = -n * A.STOREY_H, m = { ...A.fromView([s])[0], sand: null };
      const load = G(null, inked(`M${-w / 2 + 14}-70L${w / 2 + 40}-330 ${w / 2 - 14}-70`, 'none', 3.4), named(A.storeyG({ ...m, index: n }), n, s.ornaments)), g = G({ transform: `translate(${Y.tower.x} ${Y.tower.y})` }, G({ style: { transform: `rotate(${dir * A.lean(cracks)}deg)`, transformOrigin: '0 0' } }, G({ transform: `translate(0 ${top})` }, load)));
      S.falling.append(g); knock(); creak();
      const a = move(load, [{ transform: `translate(430px,${-60 - Math.max(0, 160 - n * 20)}px) rotate(9deg)`, opacity: 0, easing: 'ease-out' }, { transform: 'translate(180px,-120px) rotate(-6deg)', opacity: 1, offset: 0.32, easing: 'ease-in-out' }, { transform: 'translate(-14px,-86px) rotate(3deg)', offset: 0.62, easing: 'ease-in-out' }, { transform: 'translate(0,-82px) rotate(0deg)', offset: 0.85, easing: IN }, { transform: 'none' }], 1310);
      if (a) a.finished.then(() => g.remove(), () => g.remove()); else g.remove();
    });
    if (t === 'storey') cue(2740, () => { thud(0.5); puffs(Y.tower.x, Y.tower.y - (v.storeys.length - 1) * A.STOREY_H - 6, A.storeyWidth(v.storeys.length)); });
    if (t === 'collapse') fall(S, v, dir, cracks);
    return el;
  }
  function puffs(x, y, w) { for (const m of [-1, 1]) for (let i = 0; i < 3; i++) { const p = A.dust({ x: -38, y: -20, w: 76 }); fly(p, [x + (m * w) / 2 - m * 10, y], [x + m * (w / 2 + 40 + i * 34), y - 14 - i * 12], 620 + i * 90, { arc: 8, from: 0.5, to: 1.25, vanish: true }); } }
  function fall(S, v, dir, cracks) {
    cue(0, () => { creak(); creak(0.55); });
    cue(1960, () => {
      const n = v.storeys.length - 1, s = v.storeys[n], w = A.storeyWidth(n), top = -n * A.STOREY_H, piece = G(null, named(A.storeyG({ ...A.fromView([s])[0], sand: null, index: n, cracks: 8, worried: true }), n, s.ornaments));
      const g = G({ transform: `translate(${Y.tower.x} ${Y.tower.y})` }, G({ style: { transform: `rotate(${dir * A.lean(cracks)}deg)`, transformOrigin: '0 0' } }, G({ transform: `translate(0 ${top})` }, piece))); S.falling.append(g);
      noise(1.9, { freq: 190, slide: 70, volume: 0.42, q: 0.6 }); noise(1.2, { freq: 900, slide: 250, volume: 0.16 });
      piece.style.transformOrigin = `${(dir * w) / 2}px 0px`; const drop = -top - 30;
      const a = move(piece, [{ transform: 'none', easing: 'ease-in' }, { transform: `translate(${dir * 46}px,2px) rotate(${dir * 9}deg)`, offset: 0.36, easing: IN }, { transform: `translate(${dir * 96}px,${drop * 0.35 + 20}px) rotate(${dir * 35}deg)`, opacity: 1, offset: 0.7 }, { transform: `translate(${dir * 124}px,${drop * 0.88}px) rotate(${dir * 66}deg)`, opacity: 1, offset: 0.92 }, { transform: `translate(${dir * 128}px,${drop}px) rotate(${dir * 72}deg)`, opacity: 0 }], 1250);
      if (a) a.finished.then(() => g.remove(), () => g.remove()); else g.remove();
      const y0 = Y.tower.y - n * A.STOREY_H - 40; for (let i = 0; i < 8; i++) fly(A.debris(i, { x: -30, y: -26, w: 60 }), [Y.tower.x + (i - 3.5) * 30 + dir * 40, y0 + (i % 3) * 14], [Y.tower.x + dir * (70 + (i % 4) * 46) + (i - 4) * 24, 806], 760 + (i % 4) * 110, { delay: 480 + i * 60, arc: 60 + (i % 3) * 50, spin: 300 * (i % 2 ? 1 : -1), ease: IN, vanish: true, land: () => i % 2 && thud(0.22) });
    });
    cue(2750, () => { thud(0.6); const d = G(null, A.dust({ x: Y.tower.x - 330, y: 556, w: 660 })); S.falling.append(d); d.querySelectorAll('.csn-puff').forEach((p, i) => move(middle(p), [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.6 }, { transform: `scale(1.5) translateY(-20px)`, opacity: 0 }], 1900, { delay: i * 70 })); setTimeout(() => d.remove(), 2350); });
    cue(3000, () => thud(0.4)); cue(4250, () => fly(A.pigeon({ x: -24, y: -20, w: 48 }), [900, 380], [heapAt(v.collapse.number).bird, heapAt(v.collapse.number).top], 900, { arc: 40 })); cue(4900, () => { bell(880, 0.12); bleat(0.55); });
  }
  const heapAt = (n) => { const w = 150 + Math.min(4, n) * 30; return { w, x: 312, y: 834 - w * 0.325, bird: 312 + w * 0.5, top: 834 - w * 0.27 }; };
  function heap(S, v) { const n = v.phase === 'collapse' ? (past(4000) ? v.collapse.number : v.collapse.number - 1) : v.collapses, a = heapAt(n), bird = v.phase !== 'collapse' || past(5140); slot(S.heap, 'heap', n ? n + (bird ? 'b' : '') : null, () => G(null, A.rubble({ level: Math.min(4, n), w: a.w, x: a.x, y: a.y, noBird: !bird })), { swap: true, enter: (el, old) => !old && fade(el, 0, 300) }); }

  // ---- margins
  function hat(S, v) {
    const from = shownMaster; if (v.phase === 'round' && from !== v.master && !past(950)) { cue(260, () => { const a = from == null ? [Y.plaques[v.master].x + 75, -90] : [Y.plaques[from].x + 75, Y.plaques[from].y + 40], b = [Y.plaques[v.master].x + 75, Y.plaques[v.master].y + 40]; noise(0.5, { freq: 700, slide: 1800, volume: 0.1 }); fly(A.masterHat({ x: -41, y: -24, w: 82 }), a, b, 680, { arc: from == null ? 0 : -130, spin: from == null ? 0 : 360, land: () => { tone(523, 0.12, { volume: 0.12 }); tone(784, 0.3, { volume: 0.12, delay: 0.1 }); } }); }); S.master = null; return; } shownMaster = v.master; S.master = v.master;
  }
  function margin(S, v) {
    const t = v.phase, master = S.master, asks = ['haggle', 'sacks'].includes(t), mine = ['build', 'rubble', 'inspect', 'declare', 'announce'].includes(t), ins = v.inspection;
    for (const p of v.players) {
      const fresh = t === 'announce' && ins.target === p.seat && !past(1500), n = fresh ? null : p.note, own = p.seat === v.master, lamp = asks && !(t === 'haggle' && own) ? p.done : null;
      const note = n ? (n.says === 'nothing' ? `${name(n.by)} says nothing` : `${name(n.by)} says: ${n.says}`) : p.provenSand ? `Sand book: ${p.provenSand} so far` : null;
      const mood = t === 'reveal' && v.reveal.miracle ? 'happy' : ['collapse', 'rubble', 'rubbleFall'].includes(t) ? 'worried' : (t === 'declare' || t === 'announce') && ins.target === p.seat ? 'worried' : t === 'announce' && own ? 'smug' : own && ['haggle', 'build', 'storey'].includes(t) ? 'smug' : v.cracks >= v.collapseAt - 2 ? 'worried' : 'calm';
      const key = JSON.stringify([master === p.seat, lamp, note, mood, mine && own]);
      slot(S.plaques, 'p' + p.seat, key, () => { const el = put(Y.plaques[p.seat].x, Y.plaques[p.seat].y, A.plaque({ player: { ...P[p.seat], name: '' }, master: master === p.seat, done: lamp, note: note ? ' ' : null, mood, spotlight: mine && own, w: 268 }), txt(122, 91, name(p.seat), 31, { anchor: 'start', max: 126 })); if (note) el.querySelector('.csn-note').append(G({ transform: 'rotate(-1.5 144 164)' }, txt(146, 171, note, 22, { body: true, weight: 700, max: 196 }))); el.dataset.lamp = lamp; el.dataset.note = note || ''; el.dataset.spot = mine && own; return el; },
        { swap: true, enter: (el, old) => { const o = old ? old.dataset : {}; if (el.dataset.lamp === 'true' && o.lamp === 'false') pop(el.querySelector('.csn-lamp'), 0, 0.4); if (note && el.dataset.note !== o.note && old) { const k = middle(el.querySelector('.csn-note')); move(k, [{ transform: 'translateY(-40px) scale(1.5) rotate(6deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300); } if (!old) move(fx(el), [{ transform: 'translateX(320px)' }, { transform: 'none' }], 520, { delay: lag + p.seat * 90 }); else if (el.dataset.spot === 'true' && o.spot !== 'true') { fx(el).style.transformOrigin = '134px 98px'; move(fx(el), [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 420); } } });
    }
    // foot of the left margin: a candle while people talk, otherwise the reminder that purses are secret
    const burning = t === 'haggle';
    slot(S.left, 'purse', burning ? null : 'purse', () => put(40, 556, A.purse({ x: 6, y: 24, w: 88 }), para(94, 10, 132, 124, 'Purses stay shut until payday', 25, { lh: 1.15 })), { enter: (el) => fade(el, lag + 200) });
    slot(S.left, 'warn', v.warning || null, () => put(32, 716, A.sheet({ vw: 250, vh: 112, pins: true }), para(22, 14, 206, 84, v.warning, 29, { fill: C.verm, lh: 1.12 })), { enter: (el) => { fx(el).style.transformOrigin = '125px 10px'; move(fx(el), [{ transform: 'translateY(-60px) rotate(-8deg)', opacity: 0 }, { transform: 'rotate(4deg)', opacity: 1, offset: 0.6 }, { transform: 'none' }], 600, { delay: 700 }); if (v.cracks >= 6) cue(900, () => creak()); } });
    if (!burning) slot(S.left, 'candle', null);
  }
  function candle(where, x, y, w, level, secs, o = {}) {
    const lv = Math.round(level * 40) / 40; slot(where, 'candle', 'c' + lv, () => put(x, y, A.candle({ w, level: lv })), { swap: true });
    slot(where, 'secs', 's' + secs, () => txt(o.tx ?? x + w + 62, o.ty ?? y + w * 1.5, secs, o.size || 66, { fill: secs <= 10 ? C.vermHi && (o.dark ? C.vermHi : C.verm) : o.dark ? C.goldHi : C.ink }), { swap: true, enter: (el) => secs <= 10 && move(middle(el), [{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 260) });
  }

  // ---- the offers on the crane
  const sign = (kind, o) => { const el = A.offerSign(kind, o), t = [...el.querySelectorAll('text')].pop(); if (kind === 'saint') { t.textContent = NAME.saint; t.setAttribute('font-size', 25); } return el; };
  function offers(S, v) {
    if (!v) { only(S.signs, []); only(S.ropes, []); return; }
    const t = v.phase, R = v.round, storey = t === 'storey', chosen = storey ? v.landed.built : [], away = storey && past(1500), keep = [];
    const up = (el) => bye(el, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(30px)', opacity: 1, offset: 0.2 }, { transform: 'translateY(-560px)', opacity: 0.6 }], 520);
    const showBribes = storey ? !past(1420) : true, bribes = storey ? v.landed.bribes : v.offers.flatMap((o) => o.bribes.map((b) => ({ ...b, kind: o.kind }))), count = {};
    if (!away) v.offers.forEach((o, i) => {
      const p = Y.signs[i], gold = chosen.includes(o.kind) && past(250), dim = storey && !chosen.includes(o.kind) && past(250), id = 'sign' + i; keep.push(id);
      slot(S.signs, id, `${R}${o.kind}${gold}${dim}`, () => { const el = put(p.x, p.y, G({ class: 'csn-sway', style: { transformOrigin: '95px -20px', animationDelay: `${-i * 0.8}s` } }, sign(o.kind, { w: 190, chosen: gold, dim, chain: i < 2 ? 12 : 0 }))); fx(el).style.transformOrigin = '95px -20px'; return el; },
        { swap: storey, leave: (el) => up(fx(el).parentNode), enter: (el, old) => { if (old) { if (gold) { middle(fx(el)); move(fx(el), [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 420); } return; }
          const d = lag + 500 + [0, 1, 2, 3][i] * 330; move(fx(el), [{ transform: 'translateY(-470px)', opacity: 0, easing: 'cubic-bezier(.4,0,.8,1)' }, { transform: 'translateY(0) rotate(0)', opacity: 1, offset: 0.5, easing: 'ease-out' }, { transform: 'rotate(3deg)', offset: 0.64 }, { transform: 'rotate(-2deg)', offset: 0.78 }, { transform: 'rotate(1deg)', offset: 0.9 }, { transform: 'none' }], 1000, { delay: d }); cue(d + 480, () => { knock(); tone([392, 440, 494, 587][i], 0.3, { volume: 0.07 }); }); } });
      if (i > 1) slot(S.ropes, 'rope' + i, 'r' + R, () => put(p.x, 0, inked('M40 258V414M150 258V414', 'none', 3), inked('M40 258V414M150 258V414', 'none', 1.2, { stroke: C.goldHi, 'stroke-dasharray': '3 4' })), { swap: true, enter: (el) => fade(el, lag + 1300) });
      const n = o.bribes.length, sum = n > 1 && !storey; if (sum) { keep.push('sum' + i); const sums = `${o.bribes.map((b) => b.amount).join(' + ')} = ${o.total}`, sw = n > 2 ? 144 : 106; slot(S.signs, 'sum' + i, sums, () => put(p.x + 204 - sw, p.y - 12, inked(`M4 6L${sw - 4} 2 ${sw} 36 2 40Z`, C.goldHi, 2.4), txt(sw / 2 + 1, 30, sums, 25, { max: sw - 14 })), { swap: true, enter: (el) => pop(fx(el), 700) }); }
    }); else only(S.ropes, []);
    if (showBribes) SEATS.forEach((seat) => { const b = bribes.find((x) => x.seat === seat); if (!b) return; const i = v.offers.findIndex((o) => o.kind === b.kind), row = count[i] || 0; count[i] = row + 1; const p = Y.signs[i], id = 'bribe' + seat, x = p.x, y = p.y + Y.bribe.dy + row * Y.bribe.step; keep.push(id);
      const state = storey ? (!past(520) ? 'sealed' : b.paid ? 'paid' : 'curled') : t === 'build' ? 'sealed' : 'open';
      const el = slot(S.signs, id, `${R}${b.kind}${b.amount}${state}`, () => G({ class: 'csn-slide', style: { transform: `translate(${x}px,${y}px)` } }, G(null, A.bribeScroll({ player: { ...P[seat], name: '' }, amount: b.amount, state, w: 190 }), state !== 'curled' && txt(46, 28, name(seat), 22, { anchor: 'start', body: true, weight: 700, max: 92 }))), { swap: t !== 'haggle', leave: (e) => { const q = fx(e); q.replaceChildren(A.bribeScroll({ state: 'curled', w: 190 })); bye(e, [{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], 520); }, enter: (e, old) => { const f = fx(e);
        if (state === 'sealed' && t === 'build') { const s = middle(f.querySelector('.csn-seal')); move(s, [{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 220, { delay: 150 + seat * 130 }); return; }
        if (state === 'paid') return pop(f, 0, 0.9); if (state !== 'open') return;
        const q = Y.plaques[seat], dx = q.x - x + 30, dy = q.y - y + 70; f.style.transformOrigin = '95px 21px'; e.parentNode.append(e);
        move(f, [{ transform: `translate(${dx}px,${dy}px) scale(.7)`, opacity: 0.4 }, { transform: `translate(${dx * 0.42}px,${dy * 0.5 - 40}px) scale(1.9)`, opacity: 1, offset: 0.36 }, { transform: `translate(${dx * 0.36}px,${dy * 0.45 - 40}px) scale(1.9)`, offset: 0.68 }, { transform: 'none' }], 1150); } });
      el.style.transform = `translate(${x}px,${y}px)`; });
    if (t === 'haggle' || t === 'build') { const none = SEATS.filter((s) => s !== v.master && !bribes.some((b) => b.seat === s)); if (none.length) { keep.push('none'); slot(S.signs, 'none', none.join(), () => { const el = put(700, LINE_Y, A.sheet({ vw: 412, vh: 52 })), g = fx(el), parts = none.map((s) => width(name(s), 23) + 30), room = 412 - 36 - 104, k = Math.min(1, (room - (none.length - 1) * 14) / parts.reduce((a, b) => a + b, 0)); let x = 126; g.append(txt(22, 34, 'No offer:', 23, { anchor: 'start', fill: C.verm })); none.forEach((s, i) => { if (k < 0.72) return g.append(tok(s, 140 + i * 62, 9, 34)); g.append(who(s, x, 34, 23 * k, { anchor: 'start' })); x += parts[i] * k + 14; }); return el; }, { swap: true, enter: (el, old) => !old && fade(el, 300) }); } }
    if (t === 'haggle' && v.deal) { keep.push('deal'); slot(S.signs, 'deal', v.deal, () => put(700, 743, A.sheet({ vw: 412, vh: 96 }), para(18, 8, 376, 80, v.deal, 23, { body: true, lh: 1.14 })), { enter: (el) => fade(el, lag + 1500) }); }
    only(S.signs, keep);
    // coins cross to the Master Builder
    if (storey) { let n = 0; for (const b of v.landed.bribes.filter((x) => x.paid)) for (let c = 0; c < b.amount; c++) { const k = n++; cue(700 + k * 80, () => { const i = v.offers.findIndex((o) => o.kind === b.kind), p = Y.signs[i], row = v.offers[i].bribes.findIndex((x) => x.seat === b.seat); flyCoin([p.x + 156, p.y + Y.bribe.dy + Math.max(0, row) * Y.bribe.step + 20], plaqueAt(v.master), 0, { n: k, ms: 560 }); }); } }
  }

  // ---- the cart
  let cartWas = [];
  function cart(S, v) {
    if (!v) { slot(S.cart, 'cart', null, null, { leave: (el) => bye(el, [{ transform: 'none' }, { transform: 'translateX(520px)' }], 480) }); slot(S.cart, 'cart', null); cartWas = []; return; }
    const r = v.reveal, sacks = r ? SEATS.map((i) => r.opened[i] || 'sealed') : v.sent.map((x) => (x ? 'sealed' : null)), cloth = r && !r.opened.length, was = cartWas; cartWas = sacks;
    slot(S.cart, 'cart', JSON.stringify([sacks, cloth, !!r]), () => put(Y.cart.x, Y.cart.y, A.cart({ sacks, cloth, w: 420 }), !r && SEATS.map((s) => G(null, h('circle', { cx: 68 + s * 95, cy: 142, r: 21, fill: C.parchHi, stroke: C.ink, 'stroke-width': 2.2 }), tok(s, 68 + s * 95 - 14, 128, 28)))), { swap: true, leave: (el) => bye(el, [{ transform: 'none' }, { transform: 'translateX(520px)' }], 480), enter: (el, old) => {
      if (!old) return move(fx(el), [{ transform: 'translateX(470px)' }, { transform: 'translateX(-8px)', offset: 0.85 }, { transform: 'none' }], 760, { delay: lag });
      if (cloth) move(el.querySelector('.csn-cloth'), [{ transform: 'translateY(-300px)', opacity: 0 }, { transform: 'translateY(6px)', opacity: 1, offset: 0.8 }, { transform: 'none' }], 420);
      sacks.forEach((s, i) => { if (s === was[i]) return; const g = el.querySelector(`.csn-carted[data-i="${i}"]`); if (!g) return; if (!was[i]) move(g, [{ transform: 'translateY(-330px)', easing: IN }, { transform: 'translateY(5px)', offset: 0.7 }, { transform: 'translateY(-9px)', offset: 0.85 }, { transform: 'none' }], 560); else { g.style.transformBox = 'fill-box'; g.style.transformOrigin = '50% 100%'; move(g, [{ transform: 'scale(1.25,.8)' }, { transform: 'scale(.92,1.2)', offset: 0.4 }, { transform: 'none' }], 380); } });
    } });
    if (cloth) [780, 1160, 1540].forEach((ms, i) => cue(ms, () => { const el = S.cart._slots.get('cart'), d = i % 2 ? -34 : 34; if (el) move(fx(el.el), [{ transform: 'none' }, { transform: `translateX(${d}px)`, offset: 0.4 }, { transform: 'none' }], 330); knock(); noise(0.16, { freq: 700, volume: 0.16, delay: 0.08 }); }));
    if (r && r.opened.length === 1) cue(0, () => { const c = A.cart({ cloth: true, w: 420 }).querySelector('.csn-cloth'); fly(c, [Y.cart.x, Y.cart.y], [Y.cart.x + 170, Y.cart.y - 420], 520, { arc: 20, spin: 24, vanish: true }); });
  }

  const ACTS = {
    round(S, v) {
      only(S.act, []); headline(S.head, `${name(v.master)} is the Master Builder`, { seat: v.master });
    },
    haggle(S, v) {
      only(S.act, []); const woken = v.haggle.woken; headline(S.head, woken.length ? `A late offer! ${and(woken.map(name))} may answer it.` : `What should ${name(v.master)} build? Make an offer.`, { seat: woken.length ? null : v.master });
      const ms = api.timeLeft(), left = ms == null ? v.haggle.fullMs : ms; candle(S.left, 52, 552, 74, Math.min(1, left / v.haggle.fullMs), Math.max(0, Math.ceil(left / 1000)), { tx: 196, ty: 662, size: 74 });
    },
    build(S, v) {
      const left = api.timeLeft(), slow = left != null && v.limitMs - left > v.idleAfterMs; only(S.act, []); slot(S.left, 'secs', null);
      headline(S.head, slow ? v.idleLine : `Offers are closed. ${name(v.master)} picks two.`, { seat: v.master });
    },
    storey(S, v) {
      const L = v.landed, paidFor = (k) => L.bribes.filter((b) => b.paid && b.kind === k).map((b) => b.seat); slot(S.left, 'secs', null);
      headline(S.head, past(2760) ? `Storey ${v.round} stands. More or less.` : L.income ? `${name(v.master)} takes ${L.income} coin${L.income > 1 ? 's' : ''}` : 'Built for free. Suspicious.', { seat: v.master });
      if (past(3000)) notice(S.act, 'landed', 180, 412, (w) => [para(46, 34, w - 92, 164, L.name, 42, { lh: 1.14 }), ...L.built.map((k, i) => G(null, A.ornament(k, { x: 76 + i * 148, y: 200, size: 106 }), txt(129 + i * 148, 334, NAME[k], 27, { max: 144 }), paidFor(k).length ? plate(129 + i * 148, 346, paidFor(k), 28) : null))]); else only(S.act, []);
    },
    sacks(S, v) {
      const n = v.sent.filter((x) => !x).length; headline(S.head, n && n < 3 ? `Waiting for ${and(SEATS.filter((s) => !v.sent[s]).map(name))}` : 'Everyone sends one sack');
      notice(S.act, 'sacks' + v.round, 150, 330, (w) => [para(50, 36, w - 100, 112, v.line, 52, { fill: C.verm, lh: 1.05 }), rule(90, 162, w - 90), para(44, 170, w - 88, 122, `Sand: ${v.rules.sandPay} coins for you, 1 crack for everybody. All four mortar: ${v.rules.miraclePay} coins each, ${v.rules.miracleRepair} cracks mended.`, 26, { body: true, lh: 1.24 })]);
    },
    reveal(S, v) {
      const r = v.reveal, n = r.opened.length;
      if (!r.counted) {
        headline(S.head, n ? 'What did you all send?' : 'Shuffled, so nobody knows whose is whose');
        const sand = r.opened.filter((x) => x === 'sand').length; notice(S.act, 'opening' + n, 170, 260, (w) => [txt(w / 2, 74, n ? (sand ? `Sand so far: ${sand}` : 'All mortar so far') : 'All four are in', 40, { max: w - 90, fill: sand ? C.verm : C.ink }), ...SEATS.map((i) => G({ class: 'pile' + i }, r.opened[i] ? A.pile(r.opened[i], { x: 38 + i * 86, y: 128, w: 80 }) : txt(78 + i * 86, 186, '?', 60, { fill: C.parchSh })))]);
        if (n > 1) { const el = S.act._slots.get('notice').el; cue(0, () => pop(el.querySelector('.pile' + (n - 1)))); }
        return;
      }
      if (r.miracle) {
        headline(S.head, 'All four sent mortar!', { color: C.moss }); notice(S.act, 'miracle', 300, 236, (w) => [txt(w / 2, 104, 'A miracle', 74, { fill: C.verm, max: w - 80 }), para(44, 122, w - 88, 84, `${v.rules.miraclePay} coins for everybody. Frankly a shock.`, 29, { body: true })]);
        cue(100, () => { chord([261.6, 392, 523.3, 659.3], 3.4, 0.045, 'sine'); chord([523.3, 784, 1046.5], 2.6, 0.03, 'triangle', 0.7); });
        SEATS.forEach((s) => { for (let k = 0; k < v.rules.miraclePay; k++) cue(1500 + s * 170 + k * 90, () => flyCoin([711, 290], plaqueAt(s), 0, { n: s * 2 + k, ms: 640, arc: 60 })); cue(2150 + s * 170, () => fly(txt(0, 0, `+${v.rules.miraclePay}`, 64, { fill: C.gold, stroke: C.ink, sw: 9 }), [Y.plaques[s].x - 48, Y.plaques[s].y + 140], [Y.plaques[s].x - 48, Y.plaques[s].y + 74], 1500, { arc: 0, vanish: true })); });
        return;
      }
      headline(S.head, r.willCollapse ? 'Nobody move' : r.sand === 4 ? 'No need to open one. It was all of you.' : `${v.cracks} of ${v.collapseAt} cracks`); const word = r.headline.replace(/^\d+ /, '').toLowerCase();
      notice(S.act, 'count', 140, 380, (w) => [txt(w / 2, 172, r.sand, 180, { fill: C.verm }), txt(w / 2, 226, word, 46, { max: w - 90 }), rule(90, 246, w - 90), para(46, 254, w - 92, 96, r.willCollapse ? 'Did you hear that?' : r.line.replace(/^[^.]*\. /, ''), 32, { body: true, italic: true })]);
      cue(120, () => { thud(0.35); if (v.cracks >= 5) creak(0.5); }); if (r.willCollapse) { cue(1700, () => creak()); cue(2900, () => { creak(); snap(); }); }
    },
    collapse(S, v) {
      const c = v.collapse, s = v.storeys[v.storeys.length - 1]; headline(S.head, past(2750) ? 'The top storey has come down' : 'Nobody move');
      if (past(3500)) notice(S.act, 'fell', 190, 330, (w) => [para(48, 34, w - 96, 150, c.line, 42, { fill: C.verm, lh: 1.12 }), rule(90, 192, w - 90), ...s.ornaments.map((o, i) => G({ opacity: 0.55 }, A.ornament(o.kind, { x: 96 + i * 120, y: 202, size: 88 }), inked(`M${100 + i * 120} 290L${180 + i * 120} 206`, 'none', 6, { stroke: C.verm })))]); else only(S.act, []);
    },
    rubble(S, v) { damaged(S, v); },
    rubbleFall(S, v) { damaged(S, v); },
    inspect(S, v) {
      const by = v.inspection.by; headline(S.head, `Whose sack will ${name(by)} open?`, { seat: by }); slot(S.act, 'notice', null); const list = SEATS.filter((s) => s !== by);
      slot(S.act, 'sacks', 'pick' + v.round, () => put(Y.action.x, 200, A.sheet({ vw: 412, vh: 330 }), para(24, 20, 364, 76, v.history[v.history.length - 1].collapse ? `Before we blame anybody, ${name(by)} opens one sack.` : `Only ${name(by)} looks inside. Then ${name(by)} tells us.`, 27, { body: true }), ...list.map((s, i) => G({ class: 'pick' }, A.sack({ x: 22 + i * 126, y: 112, w: 116 }), tok(s, 61 + i * 126, 178, 40), txt(80 + i * 126, 286, name(s), 27, { max: 118 })))), { enter: (el) => { unroll(412)(el); el.querySelectorAll('.pick').forEach((p, i) => move(p, [{ transform: 'translateY(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420, { delay: 260 + i * 120, ease: BACK })); } });
      const q = Y.plaques[by]; slot(S.act, 'lamp', 'at' + by, () => put(0, 0, A.lantern({ w: 92 })), { enter: (el) => move(fx(el), [{ transform: `translate(${q.x - 700}px,${q.y}px)` }, { transform: 'none' }], 1) }); const el = S.act._slots.get('lamp').el; el.setAttribute('transform', 'translate(860 548)'); if (!calm) el.firstChild.classList.add('csn-sway');
    },
    declare(S, v) { const { by, target } = v.inspection; headline(S.head, `${name(by)} is looking in ${name(target)}\u2019s sack`, { seat: by }); slot(S.act, 'notice', null); slot(S.act, 'lamp', null); lookIn(S, v, by, target); },
    announce(S, v) {
      const { by, target, says } = v.inspection, mute = says === 'nothing'; headline(S.head, mute ? `${name(by)} says nothing at all` : `${name(by)} has looked inside`, { seat: by }); only(S.act, ['notice']);
      notice(S.act, 'says' + v.round, 150, 420, (w) => [A.builder(by, { x: w / 2 - 60, y: 28, w: 120, color: P[by].color, master: true, mood: 'smug' }), ...(mute ? [para(50, 200, w - 100, 180, `${name(target)}\u2019s sack stays a mystery.`, 42)] : [txt(w / 2, 214, `${name(by)} says`, 34, { max: w - 90 }), txt(w / 2, 252, `${name(target)} sent`, 34, { max: w - 90 }), G({ class: 'said' }, txt(w / 2, 336, says.toUpperCase(), 88, { fill: says === 'sand' ? C.verm : C.ultra, max: w - 140 })), txt(w / 2, 380, 'So they say.', 31, { body: true, italic: true })])]);
      cue(650, () => { const g = S.act.querySelector('.said'); if (g) { move(middle(g), [{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'scale(.94)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 300); thud(0.3); } });
      if (!mute) cue(1000, () => fly(G(null, inked('M-60-20H60V18H-60Z', C.parchDk, 2), txt(0, 8, says, 26)), [905, 460], [Y.plaques[target].x + 143, Y.plaques[target].y + 164], 480, { arc: 60 }));
    },
  };
  function lookIn(S, v, by, target) { slot(S.act, 'sacks', 'open' + target, () => put(Y.action.x, 200, A.sheet({ vw: 412, vh: 376 }), A.sack({ x: 142, y: 28, w: 176, state: 'opening' }), G({ class: 'csn-sway', style: { transformOrigin: '96px 40px' } }, A.lantern({ x: 34, y: 40, w: 112 })), who(target, 216, 272, 34, { max: 340 }), para(30, 288, 352, 66, `Watch ${name(by)}\u2019s face.`, 32, { body: true, italic: true })), { swap: true, enter: (el) => { move(middle(el.querySelector('.csn-sack')), [{ transform: 'translateY(-70px) scale(.7)' }, { transform: 'none' }], 420, { ease: BACK }); move(el.querySelector('.csn-lantern'), [{ transform: 'translate(300px,-180px)' }, { transform: 'none' }], 760); } }); }
  function damaged(S, v) {
    const r = v.rubble, d = r.dropped, fallen = d && past(450), down = d && past(900); headline(S.head, down ? `The ${NAME[d].toLowerCase()} is gone too` : d ? `${name(v.master)} has decided` : `One more has to go. ${name(v.master)} decides.`, { seat: v.master });
    only(S.act, ['zoom']); const o = r.ornaments, lost = o.map((x, i) => (!x.standing && !(d === x.kind && !fallen) ? 'ab'[i] : '')).join('');
    slot(S.act, 'zoom', JSON.stringify([r.round, lost, !!d, down]), () => { const w = 440, art = A.storey({ x: 24, y: 24, w: 392, index: 0, a: o[0].kind, b: o[1].kind, lost, wall: v.storeys[v.storeys.length - 1].wall, cracks: 3 });
      return put(672, 170, A.sheet({ vw: w, vh: 464, pins: true }), art, ...o.map((q, i) => { const x = 220 + (i ? 1 : -1) * 113, dead = lost.includes('ab'[i]), g = dead ? null : A.ornament(q.kind, { x: x - 62, y: 138, size: 124, state: d ? null : 'worried' }); return G(null, g && G({ class: d || calm ? '' : 'csn-wobble', style: { animationDelay: `${-i * 0.3}s` } }, g), dead && inked(`M${x - 34} 232L${x + 34} 172M${x - 34} 172L${x + 34} 232`, 'none', 7, { stroke: C.verm }), txt(x, 294, NAME[q.kind], 32, { max: 190, fill: dead ? C.stoneDk : C.ink }), (q.donors || []).length ? G({ opacity: dead ? 0.4 : null }, plate(x, 306, q.donors, 28)) : null); }), rule(60, 356, 380), down ? G(null, txt(220, 398, 'Patched up.', 38, { fill: C.verm }), txt(220, 436, `${v.cracks} of ${v.collapseAt} cracks left.`, 31, { max: 380 })) : para(30, 360, 380, 86, 'Fallen ornaments pay nobody. No refunds.', 29, { body: true })); },
    { swap: true, enter: (el, old) => !old && unroll(440)(el) });
    if (d) { const i = o.findIndex((x) => x.kind === d && !x.standing), m = i ? 1 : -1; cue(450, () => { noise(0.7, { freq: 900, slide: 200, volume: 0.18 }); fly(A.ornament(d, { x: -62, y: -62, size: 124, state: 'worried' }), [892 + m * 113, 370], [892 + m * 190, 800], 640, { arc: 80, spin: m * 230, ease: IN, vanish: true, land: () => { thud(0.5); puffs(892 + m * 190, 806, 40); if (d === 'goat') bleat(0.1); if (d === 'bell') bell(330, 0.25); } }); }); }
  }

  // ================================================================ before the first round
  function opening(v) {
    const S = page('patron', ['back', 'main', 'over']); if (!S.folk) { S.back.append(A.page({ plain: true, night: true, picture: { x: 34, y: 16, w: 1372, h: 816 }, plot: 720 })); S.group('main', 'folk', 'head', 'foot'); }
    headline(S.head, 'Meet your Patron. Privately.', { at: { x: 370, y: 30, w: 700 } });
    SEATS.forEach((s) => { const on = v.players[s].done, x = 82 + s * 326; slot(S.folk, 'p' + s, 'd' + on, () => put(x, 170, A.patron(0, { hooded: true, lantern: on, w: 298 }), G({ transform: 'translate(24 352)' }, A.ribbon({ w: 250, color: C.parchDk }), who(s, 125, 36, 30, { max: 178 })), txt(149, 452, on ? 'Has read it' : 'Reading', 30, { fill: on ? C.goldHi : '#AEB5DA' })),
      { swap: true, enter: (el, old) => { if (!old) return move(fx(el), [{ transform: 'translateY(560px)' }, { transform: 'none' }], 760, { delay: 150 + s * 140, ease: BACK }); if (on) { const l = el.querySelector('.csn-lift'); if (l) move(l, [{ transform: 'translateY(48px)' }, { transform: 'none' }], 480, { ease: BACK }); } } }); });
    slot(S.foot, 'foot', 'foot', () => put(270, 680, A.scroll({ vw: 900, vh: 96 }), para(50, 14, 800, 68, 'Say what you like about them. Never show your phone.', 33)), { enter: (el) => fade(el, 900) });
  }
  function teach(v) {
    const S = page('teach', ['back', 'main', 'over']); if (!S.sheets) { S.back.append(A.page({ plain: true, picture: { x: 34, y: 16, w: 1372, h: 816 }, plot: 720, time: 0.35 })); S.group('main', 'sheets', 'lamps', 'head'); }
    headline(S.head, 'How to build badly', { at: { x: 420, y: 30, w: 600 }, size: 38 });
    const n = v.panels.length, gap = 22, w = Math.min(420, (1310 - gap * (n - 1)) / n), x0 = 720 - (w * n + gap * (n - 1)) / 2, art = (k) => (['haggle', 'build', 'sacks'].includes(k) ? k : 'breathe');
    v.panels.forEach((p, i) => slot(S.sheets, 'p' + i, p.key + n, () => { const vw = Math.min(w - (n > 3 ? 90 : 50), 300), x = (w - vw) / 2; return put(x0 + i * (w + gap), 118, A.sheet({ vw: w, vh: 512, pins: true }), A.dropCap(String(i + 1), { x: 22, y: 24, size: 62, color: [C.ultra, C.moss, C.verm, C.plum][i % 4] }), txt(98, 68, p.title, 42, { anchor: 'start', max: w - 120 }), A.vignette(art(p.key), { x, y: 100, w: vw }), para(24, 104 + vw * 0.69, w - 48, 512 - 122 - vw * 0.69, p.text, 29, { body: true, lh: 1.24 })); },
      { enter: (el) => { fx(el).style.transformOrigin = `${w / 2}px 0`; move(fx(el), [{ transform: 'translateY(-640px) rotate(-5deg)' }, { transform: 'translateY(0) rotate(2deg)', offset: 0.7 }, { transform: 'none' }], 700, { delay: lag + 100 + i * 420 }); cue(lag + 550 + i * 420, () => knock()); } }));
    lamps(S.lamps, v, 646, 'Got it');
    slot(S.lamps, 'skip', 'skip', () => { let sent = false; const go = () => { if (sent) return; sent = true; api.act({ type: 'skip', phase: 'teach' }); }; return G({ transform: 'translate(1066 752)', role: 'button', tabindex: 0, 'aria-label': 'We know this game', onclick: go, onkeydown: (e) => (e.key === 'Enter' || e.key === ' ') && go() }, A.sheet({ vw: 300, vh: 60 }), txt(150, 40, 'We know this game', 27, { max: 260 })); });
  }
  function lamps(where, v, y, word, o = {}) { const w = 300, x0 = 720 - (w * 4 + 30) / 2; SEATS.forEach((s) => { const on = v.players[s].done; slot(where, 'l' + s, 'd' + on, () => put(x0 + s * (w + 10), y, A.ribbon({ w, color: on ? C.goldHi : C.parchDk }), G({ class: 'lit' }, A.lamp({ x: 34, y: 0, size: 50, lit: on })), who(s, 166, 36, 28, { max: 176 })), { swap: true, enter: (el, old) => (old ? on && pop(el.querySelector('.lit'), 0, 0.4) : fade(el, lag + 600)) }); }); }

  // ================================================================ the inquest
  const DOCK = Y.court.docks, dockAt = (s) => [DOCK[s].x + 85, DOCK[s].y + 110];
  const crop = (b) => { b.setAttribute('viewBox', '0 0 200 210'); b.setAttribute('height', 218.4); b.style.overflow = 'hidden'; return b; }; // the bishop stays behind his bench
  function court(v) {
    const S = page('court', ['back', 'main', 'over']), t = v.phase, V = v.verdict, step = V && V.step;
    if (!S.docks) { S.group('back', 'room'); S.group('main', 'docks', 'rail', 'desk', 'points', 'word', 'head'); const r = A.courtroom({ mood: 'bored' }), c = [...r.children].find((e) => e.classList.contains('csn-candle')); if (c) c.remove(); S.room.append(r); }
    const stamped = V && V.outcome && past(560), accused = V ? V.accused : null, shown = step === 'votes' ? past(1150) : !!V;
    slot(S.room, 'bishop', stamped ? V.outcome : shown && accused == null ? 'angry' : null, () => G(null, crop(A.bishop({ x: 616, y: 152, w: 208, mood: stamped ? { guilty: 'pleased', wrongful: 'shocked', tied: 'angry' }[V.outcome] : 'angry' })), inked('M541 350L899 351 900 371 540 372Z', C.woodHi, 3), A.gavel({ x: 806, y: 296, size: 74 })), { swap: true });
    SEATS.forEach((s) => { let mood = 'calm'; if (t === 'vote' && v.voted[s]) mood = 'smug'; if (shown) mood = accused === s ? 'worried' : accused == null ? 'worried' : 'smug'; if (stamped) mood = V.outcome === 'guilty' ? (s === accused ? 'angry' : 'happy') : V.outcome === 'wrongful' ? (s === accused ? 'happy' : V.votes[s] === accused ? 'worried' : 'smug') : 'worried';
      const hot = shown && accused === s, d = DOCK[s]; slot(S.docks, 'd' + s, mood + hot, () => put(d.x, d.y, hot ? A.burst({ x: -50, y: -66, w: 270 }) : null, A.builder(s, { x: 10, y: 4, w: 150, color: P[s].color, mood }), G({ transform: 'translate(-8 194)' }, A.ribbon({ w: 186, color: hot ? C.goldHi : C.parchDk }), txt(93, 37, name(s), 27, { max: 132 })), tok(s, 4, 150, 42)), { swap: true, enter: (el, old) => { if (!old) return move(fx(el), [{ transform: 'translateY(300px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 520, { delay: lag + 100 + s * 110, ease: BACK }); fx(el).style.transformOrigin = '85px 190px'; move(fx(el), [{ transform: 'scale(1)' }, { transform: hot ? 'scale(1.14)' : 'scale(1.04)' }, { transform: 'scale(1)' }], 380); } }); });
    const at = { x: 390, y: 14, w: 660 }; COURT[t](S, v, at);
    if (t !== 'verdict') { only(S.points, []); only(S.word, []); }
    if (t !== 'talk') { slot(S.desk, 'candle', null); slot(S.desk, 'secs', null); }
  }
  const T = Y.court.table;
  function rail(S, id, s, key, build, o) { return slot(S.rail, id + s, key, () => put(DOCK[s].x + 85, 432, build()), { swap: true, enter: (el) => pop(fx(el)), ...o }); }
  function strip(S, v) { // everything the four of them may argue from, and nothing that helps
    const list = v.inquest.evidence, n = Math.max(1, list.length), cw = Math.min(290, (T.w - 40) / n), big = cw > 190 ? 1.16 : 1, a = list[0] ? list[0].round : v.round, z = list.length ? list[n - 1].round : v.round;
    slot(S.desk, 'main', `strip${a}-${z}`, () => put(T.x, T.y + 8, A.sheet({ vw: T.w, vh: T.h + 14 }), txt(T.w / 2, 50, `${a === z ? `Round ${a}` : `Rounds ${a} to ${z}`}: who sent the most sand?`, 36, { fill: C.verm, max: T.w - 80 }), rule(40, 66, T.w - 40, C.verm, 2), ...list.map((e, i) => { const x = (T.w - cw * n) / 2 + i * cw, m = x + cw / 2, q = e.said, r = cw - 18;
      return G({ class: 'col' }, i > 0 && inked(`M${x} 84V310`, 'none', 1.4, { stroke: C.parchSh }), txt(m, 102, e.collapse ? `${e.round}: it fell` : e.round, 32, { fill: e.collapse ? C.red : C.ink, max: r }), A.pile(e.sand ? 'sand' : 'mortar', { x: m - 58, y: 116, w: 62 }), txt(m + 30, 156, e.sand, 48), txt(m, 192, e.sand ? (e.sand === 1 ? 'sack of sand' : 'sacks of sand') : 'miracle', 23, { body: true, max: r }), rule(x + 16, 204, x + cw - 16),
        q ? (q.says === 'nothing' ? G(null, who(q.by, m, 240, 23, { max: r }), txt(m, 272, 'said nothing', 23, { body: true, max: r })) : G(null, who(q.by, m, 227, 22 * big, { max: r }), txt(m, 250, 'says that', 20, { body: true, max: r }), who(q.target, m, 275, 22 * big, { max: r }), txt(m, 306, `sent ${q.says}`, 28 * big, { fill: q.says === 'sand' ? C.verm : C.ultra, max: r }))) : txt(m, 264, 'No sack opened', 23, { body: true, italic: true, max: r })); })), { swap: true, enter: (el, old) => { move(fx(el), [{ transform: 'translateY(380px)' }, { transform: 'none' }], 520, { delay: lag }); el.querySelectorAll('.col').forEach((c, i) => fade(c, lag + 350 + i * 110, 260)); } });
  }
  const COURT = {
    inquestTeach(S, v, at) {
      const [first, ...rest] = v.inquest.lines, w = 1080; headline(S.head, v.inquest.final ? 'The last trial' : 'The trial', { at, size: 38 });
      slot(S.desk, 'main', 'teach', () => put(180, 498, A.sheet({ vw: w, vh: 340 }), para(40, 18, w - 80, 58, first, 40, { fill: C.verm }), rule(50, 82, w - 50, C.verm, 2), ...rest.map((l, i) => G({ class: 'col' }, A.manicule({ x: 44, y: 95 + i * 47, w: 54 }), txt(116, 121 + i * 47, l, 28, { body: true, anchor: 'start', max: w - 150 })))), { swap: true, enter: (el) => { move(fx(el), [{ transform: 'translateY(380px)' }, { transform: 'none' }], 520, { delay: lag }); el.querySelectorAll('.col').forEach((c, i) => fade(c, lag + 700 + i * 260)); } });
      SEATS.forEach((s) => rail(S, 'r', s, 'lamp' + v.players[s].done, () => A.lamp({ x: -28, y: -6, size: 56, lit: v.players[s].done })));
    },
    talk(S, v, at) {
      headline(S.head, v.inquest.evidence.length && v.inquest.lines[0] ? 'Eyes up. Accuse somebody.' : 'Accuse somebody.', { at, size: 38 }); strip(S, v);
      const ms = api.timeLeft(), left = ms == null ? v.inquest.talkMs : ms; candle(S.desk, 10, 530, 76, Math.min(1, left / v.inquest.talkMs), Math.max(0, Math.ceil(left / 1000)), { tx: 48, ty: 774, size: 54, dark: true });
      SEATS.forEach((s) => rail(S, 'r', s, 'lamp' + v.players[s].done, () => A.lamp({ x: -28, y: -6, size: 56, lit: v.players[s].done })));
    },
    vote(S, v, at) {
      const wait = SEATS.filter((s) => !v.voted[s]); headline(S.head, wait.length && wait.length < 3 ? `Waiting for ${and(wait.map(name))}` : 'Vote: who sent the most sand?', { at, size: 36 }); strip(S, v);
      SEATS.forEach((s) => rail(S, 'r', s, v.voted[s] ? 'ballot' : null, () => A.ballot({ x: -46, y: -8, w: 92 }), { enter: (el) => { move(fx(el), [{ transform: 'translateY(-120px) rotate(-14deg)', opacity: 0 }, { transform: 'translateY(4px)', opacity: 1, offset: 0.75 }, { transform: 'none' }], 420); } }));
    },
    verdict(S, v, at) {
      const V = v.verdict, step = V.step, acc = V.accused;
      if (step === 'votes') {
        only(S.rail, []); const open = past(1150), tell = past(2000);
        headline(S.head, !open ? 'All together now' : !tell ? 'And the finger points' : acc == null ? 'Nobody can agree' : `The finger points at ${name(acc)}`, { at, size: 36, seat: tell && acc != null ? acc : null });
        slot(S.desk, 'main', 'ballots' + open, () => put(T.x, T.y + 6, ...SEATS.map((s) => { const x = 8 + s * 312, b = V.votes[s]; return G(null, A.sheet({ x, y: 0, vw: 296, vh: 312 }), who(s, x + 148, 54, 33, { max: 260 }), txt(x + 148, 88, b == null && open ? 'names nobody' : 'blames', 26, { body: true, italic: true }), G({ class: 'paper' }, A.ballot({ x: x + 38, y: 112, w: 224, open: open && b != null, player: P[b] }))); })), { swap: true, enter: (el, old) => { if (!open) { [...fx(el).children].forEach((c, i) => move(c, [{ transform: 'translateY(400px)' }, { transform: 'none' }], 480, { delay: i * 90, ease: BACK })); } else el.querySelectorAll('.paper').forEach((p) => move(middle(p), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1.05)', offset: 0.7 }, { transform: 'none' }], 300)); } });
        cue(250, () => drumroll(13)); cue(960, () => S.desk.querySelectorAll('.paper').forEach((p) => move(middle(p), [{ transform: 'none' }, { transform: 'scaleX(0)' }], 200))); cue(1150, () => { noise(0.12, { freq: 2300, volume: 0.35 }); thud(0.3); }); cue(2000, () => bell(147, 0.25));
        if (tell && acc != null) { const them = SEATS.filter((s) => V.votes[s] === acc); them.forEach((s, i) => slot(S.points, 'm' + s, 'on', () => put(DOCK[acc].x + 25 + (i - (them.length - 1) / 2) * 60, 92, A.manicule({ w: 120, dir: 'down', color: P[s].color })), { enter: (el) => { move(fx(el), [{ transform: 'translateY(-240px)', opacity: 0 }, { transform: 'translateY(16px)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 420, { delay: i * 160 }); } })); them.forEach((s, i) => cue(2280 + i * 160, () => knock())); }
        return;
      }
      only(S.points, []); const L = V.ledger, ms = L.beatMs, n = L.rounds.length; let shown = 0; if (step === 'ledger') { for (let i = 0; i < n; i++) if (past(900 + i * ms)) shown = i + 1; } else shown = n;
      const pour = L.rounds.map((r) => ({ round: r.round, sand: r.sacks.map((x) => x === 'sand') })), order = SEATS.filter((s) => s !== acc).concat(acc == null ? [] : [acc]);
      slot(S.desk, 'main', 'book' + shown, () => put(166, 500, A.ledger({ w: 1108, players: P, rounds: pour, shown })), { swap: true, enter: (el, old) => { if (shown === 0 || !old || !old.querySelector('.csn-ledger')) move(fx(el), [{ transform: 'translateY(400px)' }, { transform: 'translateY(-8px)', offset: 0.8 }, { transform: 'none' }], 560); if (shown && step === 'ledger') order.forEach((s, i) => { const g = el.querySelector(`.csn-ledgerrow[data-seat="${s}"] .csn-cell[data-round="${pour[shown - 1].round}"]`); if (g) move(middle(g.firstChild), [{ transform: 'translateY(-46px) scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220, { delay: i * 90 }); }); } });
      if (step === 'ledger') { headline(S.head, shown < n ? 'The sand book opens' : 'So that is how it was', { at, size: 36 }); cue(0, () => { noise(0.4, { freq: 500, volume: 0.25 }); thud(0.25); }); pour.forEach((r, i) => cue(900 + i * ms, () => { if (r.sand.some(Boolean)) noise(0.5, { freq: 5000, slide: 2800, volume: 0.14, q: 0.6 }); else knock(); })); SEATS.forEach((s) => rail(S, 'r', s, null)); return; }
      const hit = past(560); headline(S.head, V.line.replace(/^(Guilty|Hopelessly divided)\. /, ''), { at, size: 34 });
      if (hit) slot(S.word, 'stamp', V.outcome, () => acc == null ? put(550, 100, A.stamp(V.outcome, { w: 340 })) : put(DOCK[acc].x - 50, 218, A.stamp(V.outcome, { w: 270 })), { enter: (el) => { const f = middle(fx(el)); move(f, [{ transform: 'scale(1.9) rotate(5deg)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 170, { ease: 'ease-in' }); const b = S.desk._slots.get('main'); if (b) move(fx(b.el), [{ transform: 'translateY(5px)' }, { transform: 'translateY(-4px)' }, { transform: 'none' }], 220, { delay: 160 }); } });
      if (step === 'stamp') cue(700, () => { thud(0.6); if (V.outcome === 'guilty') [0, 0.32, 0.64].forEach((d, i) => tone([233, 220, 207.7][i], i === 2 ? 1.1 : 0.3, { type: 'sawtooth', slide: i === 2 ? 130 : null, volume: 0.09, delay: 0.35 + d })); else if (V.outcome === 'wrongful') chord([261.6, 329.6, 392, 523.3], 1.8, 0.05, 'triangle', 0.35); else { chord([196, 233, 293.7, 349.2], 2, 0.045, 'square', 0.35); clink(3); } });
      if (step !== 'stamp' || past(1050)) slot(S.word, 'why', 'why', () => put(460, 356, A.scroll({ vw: 520, vh: 142 }), para(42, 18, 436, 106, because(V, v.rules), 28, { body: true, lh: 1.18 })), { enter: unroll(500) });
      if (step === 'stamp') { // the lies told since the last inquest come out with the book
        const lies = SEATS.map((s) => V.evidence.filter((e) => e.said && e.said.by === s && e.said.honest === false)); if (past(1900)) SEATS.forEach((s) => rail(S, 'r', s, lies[s].length ? 'lied' : null, () => G({ transform: 'rotate(-3)' }, inked('M-92-4L92-8 94 40-90 42Z', C.red, 2.6), txt(0, 26, `Lied in round ${lies[s].map((e) => e.round).join(', ')}`, 25, { fill: C.parchHi, max: 164 })))); else SEATS.forEach((s) => rail(S, 'r', s, null)); if (lies.some((l) => l.length)) cue(1900, () => { tone(330, 0.12, { type: 'square', volume: 0.05 }); tone(247, 0.3, { type: 'square', volume: 0.05, delay: 0.13 }); });
      } else {
        const got = past(1500); SEATS.forEach((s) => rail(S, 'r', s, got ? 'c' + V.change[s] : null, () => G(null, inked('M-66-14L68-18 70 50-68 52Z', V.change[s] > 0 ? C.goldHi : C.parchHi, 2.8), txt(0, 38, signed(V.change[s]), 58, { fill: V.change[s] < 0 ? C.red : V.change[s] > 0 ? C.green : C.ink })))); let k = 0;
        for (const x of V.transfers) for (let c = 0; c < x.amount; c++) { const q = k++; cue(200 + q * 75, () => flyCoin(dockAt(x.from), x.to < 0 ? [720, 330] : dockAt(x.to), 0, { n: q, ms: 620, arc: 150 })); }
      }
    },
    noSand(S, v, at) {
      only(S.rail, []); headline(S.head, 'No trial. Straight to the money.', { at, size: 36 }); slot(S.desk, 'main', 'nosand', () => put(270, 530, A.scroll({ vw: 900, vh: 250 }), para(70, 30, 760, 190, v.line, 58, { lh: 1.12 })), { swap: true, enter: unroll(900) });
    },
  };
  function because(V, R) {
    const t = V.ledger.totals, a = V.accused, top = Math.max(0, ...t), m = V.ledger.mostSand, sacks = (n) => `${n} sack${n === 1 ? '' : 's'}`;
    if (V.outcome === 'tied') return `No single favourite. All four pay the church ${R.tiedFee}, and the church keeps it.`;
    if (V.outcome === 'guilty') { const o = m.filter((s) => s !== a); return o.length ? `${and(m.map(name))} ${m.length > 2 ? 'all' : 'both'} sent ${top}. You voted for ${name(a)}. Lucky ${dot(and(o.map(name)))}` : `${name(a)} sent ${sacks(t[a])} of sand. Nobody sent more. ${name(a)} pays ${R.guiltyFine} to each of you.`; }
    return `${name(a)} sent\u00a0${t[a] || 'none'}. ${and(m.map(name))} sent\u00a0${top}. Everyone who blamed ${name(a)} pays\u00a0${name(a)}\u00a0${R.wrongfulFine}.`;
  }

  // ================================================================ payday
  const BLOCK = SEATS.map((s) => ({ x: s < 2 ? 42 : 1064, y: s % 2 ? 432 : 14 })), stackAt = (s) => [BLOCK[s].x + 290, BLOCK[s].y + 190];
  let glows = [];
  function payday(v) {
    const S = page('payday', ['back', 'main', 'over']), D = v.payday, seat = D.seat, step = D.step;
    if (!S.blocks) { S.back.append(A.page({ time: 1, picture: { x: 400, y: 16, w: 640, h: 816 }, plot: 720, foot: false })); S.group('main', 'tower', 'spotg', 'blocks', 'card', 'head'); S.tower.append(put(720, 776, tall(v.storeys, A.cathedralG({ storeys: A.fromView(v.storeys), cracks: v.cracks, dir: v.leanDir, spire: true, scaffold: false, tags: false })))); }
    const plates = step === 'ornaments' ? D.plaqueGlow || [] : [], shine = [...D.glow, ...plates], kinds0 = D.glow.length;
    const lit = step === 'ornaments' ? shine.filter((_, i) => past(300 + i * D.beatMs)).length : 0, landed = step === 'ornaments' ? shine.filter((_, i) => past(820 + i * D.beatMs)).length : 0, ask = step === 'whim' && !past(2700), lead = D.leaders;
    // light the ornaments one after another
    if (step === 'ornaments') shine.forEach((g, i) => cue(300 + i * D.beatMs, () => {
      const at = v.storeys.findIndex((s) => s.round === g.round), bay = S.tower.querySelector(`.csn-shift[data-i="${at}"] .csn-bay-${g.side ? 'b' : 'a'}`); if (!bay) return; const brass = i >= kinds0 && bay.querySelector('.plate'); if (brass) { move(middle(brass), [{ transform: 'scale(1)' }, { transform: 'scale(2.4)' }, { transform: 'scale(1.5)' }], 460); tone(784 * Math.pow(1.0595, Math.min(12, (i - kinds0) * 2)), 0.4, { type: 'triangle', volume: 0.12 }); return void fly(A.coin({ x: -24, y: -24, size: 48, value: g.coins }), spot(brass), stackAt(seat), 520, { arc: 90, land: () => clink(i) }); } const o = bay.querySelector('.csn-built'), x = Number(o.getAttribute('x')) + 32, y = Number(o.getAttribute('y')) + 32, b = G(null, A.burst({ x: x - 46, y: y - 46, size: 92 })); if (g.coins < 0) b.querySelectorAll('path').forEach((p, k) => p.setAttribute('fill', k ? '#E9A18E' : C.red)); const ride = able(o); ride.before(b); glows.push(b); pop(b); move(middle(ride), [{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1.08)' }], 420);
      if (g.coins > 0) tone(523 * Math.pow(1.0595, Math.min(24, i * 2)), 0.5, { type: 'sine', volume: 0.13 }); else tone(196, 0.35, { type: 'sawtooth', slide: 130, volume: 0.07 });
      fly(A.coin({ x: -24, y: -24, size: 48, value: Math.abs(g.coins), sign: g.coins < 0 ? '-' : null }), g.coins > 0 ? spot(o) : stackAt(seat), g.coins > 0 ? stackAt(seat) : spot(o), 520, { arc: 90, land: () => clink(i) });
    }));
    const about = step === 'whim' ? D.wishGlow || [] : []; about.forEach((g, i) => cue(1500 + i * Math.min(160, 1100 / about.length), () => {
      const at = v.storeys.findIndex((s) => s.round === g.round), o = S.tower.querySelector(`.csn-shift[data-i="${at}"] .csn-bay-${g.side ? 'b' : 'a'} .csn-built`); if (!o) return;
      const b = G(null, A.burst({ x: Number(o.getAttribute('x')) - 14, y: Number(o.getAttribute('y')) - 14, size: 92 })); able(o).before(b); glows.push(b); pop(b); tone(659, 0.16, { type: 'sine', volume: 0.05 });
    }));
    slot(S.spotg, 'spot', seat == null ? null : 'spot', () => G({ class: 'csn-slide', style: { transform: `translate(${BLOCK[seat].x - 12}px,${BLOCK[seat].y - 6}px)` } }, A.sheet({ vw: 352, vh: 414 })), { enter: (el) => fade(el) }); if (seat != null) S.spotg._slots.get('spot').el.style.transform = `translate(${BLOCK[seat].x - 12}px,${BLOCK[seat].y - 6}px)`;
    D.rows.forEach((r) => {
      const s = r.seat, B = BLOCK[s], mine = s === seat, open = step !== 'purses' || past(500 + s * 420), met = r.patron && !(mine && step === 'patron' && !past(3300)), i = r.patron ? A.PATRONS.findIndex((p) => p.name === r.patron.name) : -1;
      const extra = r.plaques ? r.plaques.coins : 0, count = mine && step === 'ornaments' ? shine.slice(0, landed) : null, settled = r.loved && (!count || landed >= kinds0), inked2 = r.plaques && (!count || landed === shine.length), total = mine && step === 'ornaments' ? r.running - r.ornaments - extra + count.reduce((a, g) => a + g.coins, 0) : mine && ask ? r.running - r.whim.coins : r.running, wish = r.whim && !(mine && ask), won = lead && lead.includes(s);
      slot(S.blocks, 'face' + s, `${met}${won}`, () => put(B.x, B.y, won ? A.burst({ x: -36, y: 18, w: 240 }) : null, G({ class: 'face' }, met ? A.patron(Math.max(0, i), { x: 0, y: 48, w: 160 }) : A.patron(0, { hooded: true, x: 0, y: 48, w: 160 })), who(s, 4, 38, 34, { anchor: 'start', max: 326 }), met ? txt(4, 262, r.patron.name, 26, { anchor: 'start', max: 322, fill: C.verm }) : txt(4, 262, 'Patron unknown', 23, { anchor: 'start', fill: '#7A6844' })), { swap: true, enter: (el, old) => { if (old && (met || won)) pop(el.querySelector('.face'), 0, 0.7); else if (!old) fade(el, lag + s * 90); } });
      slot(S.blocks, 'coin' + s, open ? 'o' + total : 'shut', () => put(B.x + 172, B.y, ...(open ? [G({ class: 'sum' }, txt(82, 122, plain(total), 84, { max: 160, fill: total < 0 ? C.red : C.ink })), total > 0 ? A.coinStack(Math.ceil(total / 5), { x: 92, y: 242 - (26 + Math.min(10, Math.ceil(total / 5)) * 7) * 1.18, w: 54 }) : null, A.purse({ x: 6, y: 158, w: 82, open: true, empty: total <= 0 })] : [A.purse({ x: 32, y: 74, w: 112 })])), { swap: true, enter: (el, old) => old && (open ? pop(el.querySelector('.sum'), 0, 0.8) : 0) });
      if (r.patron && met) { const kinds = [...r.patron.loves, r.patron.loathes]; slot(S.blocks, 'row' + s, `${settled}`, () => put(B.x, B.y + 271, ...kinds.map((k, j) => { const c = r.loved ? (j < 2 ? r.loved[j] : r.loathed) : null; return G({ transform: `translate(${j * 112} 0)` }, A.ornament(k, { x: 0, y: 0, size: 54 }), A.mark(j < 2 ? 'love' : 'loathe', { x: 34, y: 32, size: 26 }), settled ? txt(62, 40, j < 2 ? '+' + c.coins : c.coins ? plain(c.coins) : '0', 28, { anchor: 'start', max: 45, fill: j < 2 ? C.green : C.red }) : null); })), { swap: true, enter: (el, old) => !old && fade(el) }); }
      if (r.plaques) slot(S.blocks, 'names' + s, inked2 ? 'n' : null, () => put(B.x, B.y + 328, txt(4, 26, `Name plaques: ${signed(extra)}`, 25, { anchor: 'start', max: 322, fill: extra ? C.green : '#7A6844' })), { enter: (el) => pop(fx(el)) });
      if (r.whim) slot(S.blocks, 'wish' + s, wish ? 'w' : null, () => put(B.x, B.y + 358, txt(4, 26, r.whim.paid ? `Odd wish came true: +${r.whim.coins}` : 'Odd wish: nothing', 25, { anchor: 'start', max: 322, fill: r.whim.paid ? C.green : '#7A6844' })), { enter: (el) => pop(fx(el)) });
    });
    const at = { x: 424, y: 26, w: 592 }, who0 = seat == null ? null : D.rows[seat], sorted = D.rows.map((r) => r.running).sort((a, b) => b - a);
    if (step === 'purses') { headline(S.head, 'Purses open!', { at, size: 40 }); SEATS.forEach((s) => cue(500 + s * 420, () => { noise(0.12, { freq: 1200, volume: 0.15 }); [0, 1, 2].forEach((k) => setTimeout(() => !gone && clink(s * 2 + k), k * 70)); })); }
    if (step === 'patron') {
      headline(S.head, past(900) ? `${name(seat)} worked for ${who0.patron.name}` : `Who paid ${name(seat)}?`, { at, seat, size: 34 }); const turned = past(900), away = past(3300), i = A.PATRONS.findIndex((p) => p.name === who0.patron.name), R = v.rules;
      slot(S.card, 'card', away ? null : 'k' + seat + turned, () => put(525, 128, turned ? A.patronCard(Math.max(0, i), { name: who0.patron.name, love: who0.patron.loves, loathe: who0.patron.loathes, line: who0.patron.line, whim: who0.patron.whim, lovePay: R.lovePay, loatheCost: R.loatheCost, whimPay: R.whimPay, w: 390 }) : A.cardBack({ w: 390 })), { swap: !away, leave: (el) => { const f = fx(el); f.style.transformOrigin = '0 0'; bye(f, [{ transform: 'none', opacity: 1 }, { transform: `translate(${BLOCK[seat].x - 525}px,${BLOCK[seat].y - 74}px) scale(.4)`, opacity: 0.2 }], 420); setTimeout(() => el.remove(), 440); }, enter: (el) => { const f = fx(el); f.style.transformOrigin = '195px 278px'; move(f, turned ? [{ transform: 'scaleX(0)' }, { transform: 'scale(1.06)', offset: 0.7 }, { transform: 'none' }] : [{ transform: 'translateY(620px) rotate(8deg)' }, { transform: 'none' }], turned ? 320 : 480); } });
      cue(700, () => { const c = S.card._slots.get('card'); if (c) { const f = fx(c.el); f.style.transformOrigin = '195px 278px'; move(f, [{ transform: 'none' }, { transform: 'scaleX(0)' }], 200, { ease: 'ease-in' }); } }); cue(120, () => drumroll(9)); cue(900, () => { noise(0.1, { freq: 2300, volume: 0.3 }); chord([392, 494, 587], 0.9, 0.05); });
    } else if (step !== 'whim') slot(S.card, 'card', null);
    if (step === 'ornaments') { const g = shine[Math.max(0, lit - 1)], own = lit > kinds0, end = landed === shine.length, extra = who0.plaques ? who0.plaques.coins : 0; headline(S.head, end ? (shine.length ? `Ornaments ${plain(who0.ornaments)}, name plaques ${extra}` : 'Not a single one is standing') : own ? `The ${NAME[g.kind].toLowerCase()} says \u201C${name(seat)} paid\u201D: +${g.coins}` : g ? `${NAME[g.kind]} ${g.coins > 0 ? 'loved' : 'hated'}: ${signed(g.coins)}` : 'And what is standing?', { at, seat, size: 34, color: !end && g && g.coins < 0 ? C.plum : null }); }
    if (step === 'whim') {
      const first = seat === 0 && !past(1700), ahead = D.rows.filter((r) => r.running - (r.seat === seat ? r.whim.coins : 0) === Math.max(...D.rows.map((q) => q.running - (q.seat === seat ? q.whim.coins : 0))));
      const others = D.rows.map((r) => r.running - (r.seat === seat ? r.whim.coins : 0)).sort((a, b) => b - a); headline(S.head, first ? (ahead.length > 1 ? 'Level at the top. Four wishes to go.' : `${name(ahead[0].seat)} leads by ${others[0] - others[1]}. Four wishes to go.`) : `${name(seat)}\u2019s odd wish`, { at, seat: first ? null : seat, size: 34 });
      const i = A.PATRONS.findIndex((p) => p.name === who0.patron.name); slot(S.card, 'card', `w${seat}${ask}`, () => put(462, 552, A.whimCard(Math.max(0, i), { text: who0.whim.text, paid: ask ? null : who0.whim.paid, whimPay: v.rules.whimPay, w: 516 })), { swap: true, enter: (el, old) => { const f = fx(el); f.style.transformOrigin = '258px 123px'; if (ask) move(f, [{ transform: 'translateY(320px)' }, { transform: 'none' }], 480, { ease: BACK }); else move(f, [{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], 360); } });
      cue(1800, () => drumroll(12)); cue(2700, () => { if (who0.whim.paid) { chord([392, 494, 587, 784], 1.3, 0.06); for (let k = 0; k < who0.whim.coins; k++) setTimeout(() => !gone && flyCoin([720, 730], stackAt(seat), 0, { n: k, ms: 560 }), k * 80); } else { tone(220, 0.5, { type: 'sawtooth', slide: 140, volume: 0.07 }); noise(0.2, { freq: 300, volume: 0.15, delay: 0.1 }); } });
    }
    if (step === 'totals') {
      const top = D.rows.filter((r) => r.running === sorted[0]).length, tie = top > lead.length; headline(S.head, tie ? 'Level on coins. Less sand wins.' : lead.length > 1 ? `${and(lead.map(name))} share it` : `${name(lead[0])} wins with ${sorted[0]} coins`, { at, seat: lead.length === 1 && !tie ? lead[0] : null, size: 36, color: C.moss });
      const w = 470; slot(S.card, 'winner', 'on', () => put(720 - w / 2, 520, A.sheet({ vw: w, vh: 288 }), ...lead.map((s, i) => G(null, A.builder(s, { x: w / 2 - lead.length * 74 + i * 148 + 4, y: 14, w: 140, color: P[s].color, halo: true, mood: 'happy' }))), para(26, 196, w - 52, 80, lead.length > 1 ? `Saints ${and(lead.map(name))}` : `Saint ${name(lead[0])}`, 56)), { enter: (el) => { fx(el).style.transformOrigin = `${w / 2}px 280px`; move(fx(el), [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 520, { delay: 700 }); } });
      cue(100, () => drumroll(10)); cue(800, () => { chord([261.6, 329.6, 392, 523.3, 659.3], 2.8, 0.05); [0, 0.35, 0.7, 1.05].forEach((d, i) => bell([523, 659, 784, 1047][i], 0.12, d)); }); for (let k = 0; k < 14; k++) cue(1000 + k * 110, () => fly(A.coin({ x: -18, y: -18, size: 36 }), [440 + ((k * 137) % 560), -30], [440 + ((k * 137) % 560) + 30, 880], 1500, { arc: 0, spin: 240, ease: 'ease-in' }));
    }
  }

  // ================================================================ the last page: a chronicle
  function portrait(v) {
    const S = page('portrait', ['back', 'main', 'over']); if (S.done) return; S.done = true; const F = v.final, m = S.main;
    S.back.append(A.page({ plain: true, picture: { x: 20, y: 90, w: 392, h: 640 }, plot: 216, time: 1 }));
    m.append(put(60, 12, A.ribbon({ w: 1320 }), txt(660, 38, 'The true history of the building', 38, { fill: C.parchHi, max: 1190 })));
    const n = v.storeys.length, k = Math.min(0.86, 520 / (n * 72 + 150)); const engraving = G({ transform: `translate(216 690) scale(${k})` }, tall(v.storeys, A.cathedralG({ storeys: A.fromView(v.storeys), cracks: v.cracks, dir: v.leanDir, spire: true, scaffold: false, tags: false }))); m.append(engraving);
    if (v.collapses) m.append(A.rubble({ level: Math.min(4, v.collapses), x: 28, y: 668, w: 170 }));
    F.winners.slice(0, 2).forEach((s, i) => m.append(put(30 + i * 266, 100, A.builder(s, { w: 100, color: P[s].color, halo: true, mood: 'happy' }))));
    const X = 424, W = 998, top = 86, rowH = 52, col = [X + 66, X + 398, X + 520, X + 640, X + 806]; m.append(A.sheet({ x: X, y: top, vw: W, vh: 474 }));
    [['Storey', col[0] + 4, 'start'], ['Ornaments', col[1] + 50], ['Bribes', col[2] + 54], ['Sent sand', col[3] + 76], ['Builder said', col[4] + 84]].forEach(([t, x, a]) => m.append(txt(x, top + 37, t, 24, { fill: C.verm, anchor: a, max: 170 }))); m.append(rule(X + 18, top + 47, X + W - 18, C.verm, 2));
    v.history.forEach((r, i) => {
      const y = top + 50 + i * rowH, mid = y + rowH / 2, lost = (kind) => (r.collapse && r.built.includes(kind) && r.lost.some((l) => l.round === r.round && l.kind === kind)) || v.history.some((q) => q.lost.some((l) => l.round === r.round && l.kind === kind)), g = G({ class: 'row' }); m.append(g);
      if (i) g.append(rule(X + 18, y, X + W - 18)); g.append(txt(X + 40, mid + 12, r.round, 36, { fill: C.ultra })); g.append(para(col[0] + 4, y + 2, 320, rowH - 3, r.name.replace(/^The /, ''), 24, { anchor: 'start', lh: 1.04, fill: r.collapse ? C.red : C.ink }));
      r.built.forEach((kind, j) => { const x = col[1] + j * 54; g.append(G({ opacity: lost(kind) ? 0.4 : null }, A.ornament(kind, { x, y: mid - 24, size: 48 }))); if (lost(kind)) g.append(inked(`M${x + 2} ${mid + 22}L${x + 46} ${mid - 22}`, 'none', 4, { stroke: C.verm })); });
      const paid = r.bribes.filter((b) => b.paid); if (paid.length) paid.forEach((b, j) => g.append(tok(b.seat, col[2] + 2 + j * 38 + (3 - paid.length) * 19, mid - 25, 22), txt(col[2] + 13 + j * 38 + (3 - paid.length) * 19, mid + 20, b.amount, 24))); else g.append(txt(col[2] + 55, mid + 8, 'none', 23, { body: true, italic: true, fill: '#7A6844' }));
      const send = r.senders || []; if (send.length) send.forEach((s, j) => g.append(tok(s, col[3] + 76 - send.length * 17 + j * 34, mid - 14, 28))); else g.append(txt(col[3] + 76, mid + 8, 'a miracle', 25, { fill: C.moss }));
      const q = r.said; if (q && q.says !== 'nothing') { g.append(tok(q.target, col[4] - 6, mid - 13, 26), txt(col[4] + 28, mid + 8, q.says, 24, { anchor: 'start' }), txt(X + W - 26, mid + 9, q.honest ? 'true' : 'a lie', 25, { anchor: 'end', fill: q.honest ? C.green : C.red })); } else g.append(txt(col[4] + 88, mid + 8, q ? 'nothing' : 'no sack opened', 23, { body: true, italic: true, fill: '#7A6844', max: 176 }));
    });
    const cw = 246; F.rows.forEach((r, i) => { const x = X + i * (cw + 4.6), y = 564; m.append(put(x, y, A.sheet({ vw: cw, vh: 176 }), txt(18, 48, r.place, 42, { anchor: 'start', fill: r.place === 1 ? C.gold : C.parchSh, stroke: r.place === 1 ? C.ink : null, sw: 5 }), who(r.seat, 46, 42, 27, { anchor: 'start', max: 130 }), txt(cw / 2, 69, r.title, 23, { max: cw - 28, body: true, italic: true }), txt(cw - 16, 46, plain(r.total), 46, { anchor: 'end', max: 54 }), rule(16, 76, cw - 16), ...[['Purse', r.purse], ['Ornaments', r.ornaments], ['Name plaques', r.plaques ? r.plaques.coins : 0], ['Odd wish', r.whimCoins]].map(([t, n], j) => G(null, txt(20, 97 + j * 22, t, 23.5, { body: true, anchor: 'start' }), txt(cw - 20, 97 + j * 22, plain(n), 23.5, { anchor: 'end', body: true, weight: 700 }))))); });
    if (live && !calm) { m.querySelectorAll('.row').forEach((r, i) => fade(r, lag + 200 + i * 150)); }
  }

  // ---------------------------------------------------------------- one render
  const SCENE = { patron: opening, teach, payday, portrait, inquestTeach: court, talk: court, vote: court, verdict: court, noSand: court };
  const beatOf = (v) => [v.phase, v.round, v.verdict && v.verdict.step, v.payday && v.payday.index, v.reveal && v.reveal.opened.length + (v.reveal.counted ? 'c' : '')].join();
  function draw() { if (view && !gone) (SCENE[view.phase] || site)(view); }
  function redraw() { lag = 0; draw(); }
  function render(v, info = {}) {
    const k = beatOf(v), fresh = !view; before = view;
    if (k !== beat) { for (const id of timers.keys()) clearTimeout(id); timers.clear(); done.clear(); beat = k; beatAt = performance.now(); live = !fresh || v.phase === 'patron'; for (const g of glows) g.remove(); glows = []; if (scene && scene.falling) scene.falling.replaceChildren(); }
    lag = 0; view = v; for (const e of info.events || []) if (HEAR[e.name] && !fresh) HEAR[e.name](e.data || {}); draw(); last = info;
  }
  let secs = null, beats = 0;
  const ticker = setInterval(() => {
    if (gone || !view || (last.paused)) return; beats++; const t = view.phase;
    if (t === 'haggle' || t === 'talk') { redraw(); const s = Math.ceil((api.timeLeft() || 0) / 1000); if (s !== secs && s <= 10 && s > 0) { noise(0.03, { freq: 1100, volume: 0.16, q: 6 }); } secs = s; if (t === 'haggle' && s > 10 && beats % 3 === 0) lute(); if (t === 'talk' && s > 10 && beats % 8 === 0) noise(0.12, { freq: 95, volume: 0.13 }); }
    if (t === 'build' && beats % 4 === 0) redraw(); if (scene && scene.kind === 'site' && view.cracks >= 5 && beats % 56 === 0) creak();
  }, 250);
  return { render, destroy() { gone = true; clearInterval(ticker); for (const id of timers.keys()) clearTimeout(id); } };
}
