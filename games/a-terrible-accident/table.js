// The shared table. One picture, 1440x848 units, scaled to the stage. Four places: harbour, desk, court, quay.
// draw() lays out the current view from nothing but the view and `beat` (how far the present reveal has come),
// so a reload lands on the finished picture. enterStep() adds the theatre: flights, bangs, sound, counting coins.
import * as A from './art.js';
const { C, MAP, LAYOUT, LEDGER, DESK, COURT, QUAY, cellAt } = A;
const W = 1440, H = 848, NS = 'http://www.w3.org/2000/svg';
const HAR = 'dusk'; // the painted harbour of every night
const SCENES = {
  dusk: () => A.harbourScene({ mood: 'dusk', prop: false }), dawn: () => A.harbourScene({ mood: 'dawn', prop: false }), confession: () => A.harbourScene({ mood: 'confession', prop: false }),
  desk: () => A.deskScene(), court: () => A.courtScene(), quay: () => A.quayScene(),
};
const NEXT = { intro: 'desk', dusk: 'desk', claims: 'court', envelopes: 'court', payout: 'dawn', quiet: 'dawn', trial: 'dawn', final: 'confession', confession: 'quay' };
const HOW_MANY = ['None', 'One', 'Two', 'Three', 'All four'];
const ASK = ['Who is being very calm?', 'Who earned the most tonight?', 'Where was everybody\u2019s keg?', 'Who looked at the map too long?', 'Who has nothing to lose now?'];
const and = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
const mid = (w) => cellAt(w % 6, Math.floor(w / 6));
const plural = (k, one, many = one + 's') => `${k} ${k === 1 ? one : many}`;
const total = (l) => l.reduce((a, c) => a + c.value, 0);
// "BOOM. Merchants shocked." -> the shouting and the small print
const splitHead = (s) => { const m = /^([^a-z]+?)([.,])\s+([A-Z]?[a-z].*)$/.exec(s || ''); return m ? [m[1] + (m[2] === '.' ? '.' : ''), m[3]] : [s || '', '']; };

let pen = null;
function fit(text, width, size, font = A.TITLE_FONT, weight = 900) {
  pen = pen || document.createElement('canvas').getContext('2d'); pen.font = `${weight} 100px ${font}`;
  return Math.min(size, Math.floor(width / (pen.measureText(text).width / 100 + 0.01) * 10) / 10);
}

const wide = (text, size, font, weight) => { fit(text, 1, 1, font, weight); return pen.measureText(text).width / 100 * size; };

export function mount(root, api) {
  const { h, token, players, sound, tone, noise, timeLeft } = api, RM = !!api.reducedMotion;
  const name = (i) => players[i].name, who = (i, more) => ({ seat: i, color: players[i].color, shape: players[i].shape, ...more });
  const names = (l) => and(l.map(name));

  // ------------------------------------------------------------ the stage
  const back = h('div.back'), glow = h('div.blaze'), world = h('div.world'), stage = h('div.stage', back, glow, world);
  root.append(stage); root.style.setProperty('--title', A.TITLE_FONT); root.style.setProperty('--body', A.BODY_FONT);
  const place = (c) => { const e = h('div.place', { class: c }); world.append(e); return e; };
  const P = { harbour: place('harbour'), desk: place('desk'), court: place('court'), quay: place('quay') };
  const board = h('div.board'), marks = h('div.marks'), sky = h('div.sky'), office = h('div.office'), over = h('div.over');
  P.harbour.append(board, marks, office, sky, over);
  const row = h('div.row'), dark = h('div.dark'), fx = h('div.fx'); world.append(row, dark, fx);
  const boatman = A.rowboat ? h('div.boatman', A.rowboat({ w: 84 })) : null; if (boatman) P.harbour.prepend(boatman);

  let geo = { w: 0, h: 0 };
  // The scenes are heavy line drawings, so each is turned into a plain picture once and then only cross-faded
  const painted = new Map(); let wanted = null, stamped = 0, dead = false;
  async function toCanvas(svg, scale) {
    svg.setAttribute('xmlns', NS); svg.setAttribute('width', Math.round(geo.w * scale)); svg.setAttribute('height', Math.round(geo.h * scale));
    svg.setAttribute('viewBox', `${-geo.ox / geo.s} ${-geo.oy / geo.s} ${geo.w / geo.s} ${geo.h / geo.s}`);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' })), img = new Image();
    try { img.src = url; await img.decode(); const c = h('canvas', { width: Math.round(geo.w * scale), height: Math.round(geo.h * scale) }); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(url); }
  }
  function paint(key) {
    if (painted.has(key)) { const e = painted.get(key); e.used = ++stamped; return e.ready; }
    const el = h('div.scene'), e = { el, used: ++stamped }; painted.set(key, e);
    e.ready = (async () => {
      const svg = SCENES[key](), dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(7e6 / (geo.w * geo.h)));
      const glints = MAP && ['dusk', 'dawn', 'confession'].includes(key) ? [0, 1].map((k) => { const s = svg.cloneNode(false); svg.querySelectorAll('.ata-glint').forEach((g) => { if (g.classList.contains('ata-glint-b') === !!k) s.append(g); }); return s; }) : [];
      try {
        el.append(await toCanvas(svg, dpr));
        for (const [i, g] of glints.entries()) { const c = await toCanvas(g, 1); c.className = 'glint g' + i; el.append(c); }
      } catch { svg.setAttribute('width', '100%'); svg.setAttribute('height', '100%'); el.replaceChildren(svg); }
      return el;
    })();
    if (painted.size > 3) { const old = [...painted].filter(([k]) => k !== wanted && k !== key).sort((a, b) => a[1].used - b[1].used)[0]; if (old) { painted.delete(old[0]); setTimeout(() => old[1].el.remove(), 900); } }
    return e.ready;
  }
  function scene(key) {
    if (!geo.w || wanted === key) return; wanted = key;
    paint(key).then((el) => { if (dead || wanted !== key) return; back.append(el); requestAnimationFrame(() => { for (const c of back.children) c.classList.toggle('on', c === el); }); });
  }
  function resize() {
    const w = root.clientWidth, hh = root.clientHeight; if (!w || !hh || (w === geo.w && hh === geo.h)) return;
    const s = Math.min(w / W, hh / H); geo = { w, h: hh, s, ox: (w - W * s) / 2, oy: (hh - H * s) / 2 };
    world.style.transform = `translate(${geo.ox}px,${geo.oy}px) scale(${s})`;
    const now = wanted; wanted = null; painted.forEach((e) => { e.el.classList.remove('on'); setTimeout(() => e.el.remove(), 700); }); painted.clear(); if (now) scene(now);
  }
  let sizing = 0; const ro = new ResizeObserver(() => { if (!geo.w) return resize(); clearTimeout(sizing); sizing = setTimeout(resize, 160); }); ro.observe(root); resize();

  // ------------------------------------------------------------ time and movement
  let V = null, info = {}, live = false, beat = 99, jobs = [], tick = 0, stepKey = '', here = '', trash = new Set();
  const later = (ms, fn, must) => { const j = { fn, must, at: performance.now() + ms }; j.t = setTimeout(() => { jobs = jobs.filter((x) => x !== j); fn(); }, ms); jobs.push(j); };
  const flush = () => { const l = jobs.sort((a, b) => a.at - b.at); jobs = []; for (const j of l) { clearTimeout(j.t); if (j.must) j.fn(); } };
  const gone = (el, ms) => { const t = setTimeout(() => { trash.delete(t); el.remove(); }, ms); trash.add(t); return el; };
  const beats = (...ms) => { beat = 0; ms.forEach((m, i) => later(m, () => { beat = i + 1; draw(); })); };
  let hold = 0; // new things wait until the old ones have left their place
  const move = (el, frames, ms, o = {}) => { if (hold) o = { ...o, delay: (o.delay || 0) + hold }; if (RM) frames = frames.map((f) => ({ opacity: f.opacity == null ? 1 : f.opacity })); return el.animate(frames, { duration: ms, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards', ...o }); };
  const rise = (el) => move(el, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], 320);
  const drop = (el) => move(el, [{ opacity: 0, transform: 'translateY(-90px)' }, { opacity: 1, transform: 'translateY(6px)', offset: 0.7 }, { opacity: 1, transform: 'none' }], 460);
  const unroll = (el) => move(el, [{ opacity: 0, transform: 'scaleX(.3)' }, { opacity: 1, transform: 'scaleX(1.03)', offset: 0.75 }, { opacity: 1, transform: 'none' }], 380);
  const slam = (el) => { move(el, [{ opacity: 0, transform: 'scale(2.4)' }, { opacity: 1, transform: 'scale(.97)', offset: 0.75 }, { opacity: 1, transform: 'none' }], 240, { easing: 'cubic-bezier(.6,0,.9,.5)' }); };
  const flip = (el) => move(el, [{ transform: 'perspective(900px) rotateY(92deg)' }, { transform: 'none' }], 300);
  const appear = (el) => move(el, [{ opacity: 0 }, { opacity: 1 }], 300);
  const fade = (el) => { if (!live) return el.remove(); el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 130, fill: 'forwards' }); gone(el, 130); };
  const shake = (el = P.harbour, px = 4) => { if (!RM) el.animate([0, 1, -1, 0.7, -0.5, 0].map((k) => ({ transform: `translate(${k * px}px,${-k * px * 0.6}px)` })), { duration: 300 }); };
  // A thing thrown through the air in an arc, then taken away
  function toss(el, from, to, { ms = 520, up = 90, spin = 0, size = 1, end = 1 } = {}) {
    if (RM) return; el.classList.add('flier'); fx.append(el);
    const f = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return { transform: `translate(${from.x + (to.x - from.x) * t}px,${from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * up}px) translate(-50%,-50%) rotate(${spin * t}deg) scale(${size + (end - size) * t})` }; });
    el.animate(f, { duration: ms, easing: 'cubic-bezier(.4,.1,.7,.9)', fill: 'both' }); gone(el, ms);
  }

  // ------------------------------------------------------------ sound, made here
  const S = {
    dusk() { noise(3, { freq: 420, volume: 0.05, slide: 260 }); tone(523, 2.2, { type: 'sine', volume: 0.06, delay: 0.5 }); tone(1046, 1.4, { type: 'sine', volume: 0.02, delay: 0.5 }); [82, 98, 73].forEach((f, i) => tone(f, 0.9, { volume: 0.14, delay: 1.1 + i * 0.7 })); },
    lap() { noise(2.6, { freq: 380, volume: 0.03, slide: 240 }); if (Math.random() < 0.3) tone(523, 1.8, { type: 'sine', volume: 0.025, delay: 0.6 }); },
    roll(d = 0) { noise(0.42, { freq: 240, q: 3, volume: 0.22, delay: d }); [0, 0.1, 0.2, 0.3].forEach((k) => tone(110 + k * 60, 0.06, { volume: 0.07, delay: d + k })); },
    knock(d = 0) { tone(210, 0.12, { slide: 95, volume: 0.3, delay: d }); noise(0.05, { freq: 900, volume: 0.15, delay: d }); },
    scratch(d = 0) { noise(0.3, { freq: 2600, slide: 5200, volume: 0.22, delay: d }); noise(0.8, { freq: 900, slide: 500, volume: 0.1, delay: d + 0.28 }); },
    boom(k = 1, d = 0, soft = 1) { tone(78 + k * 9, 1, { type: 'sine', slide: 30, volume: 0.5 * soft, delay: d }); noise(1.1, { freq: 340 + k * 45, slide: 70, q: 0.6, volume: 0.5 * soft, delay: d }); noise(0.12, { freq: 1800, volume: 0.25 * soft, delay: d }); },
    clank(d = 0) { tone(1870, 0.09, { type: 'square', volume: 0.05, delay: d }); tone(2490, 0.22, { type: 'square', volume: 0.035, delay: d + 0.05 }); },
    hiss(d = 0) { noise(1.2, { freq: 6000, slide: 1300, volume: 0.2, delay: d }); },
    rustle(d = 0) { noise(0.12, { freq: 3800, volume: 0.16, delay: d }); noise(0.2, { freq: 2600, slide: 4600, volume: 0.13, delay: d + 0.1 }); },
    stamp(d = 0) { tone(110, 0.28, { type: 'sine', slide: 42, volume: 0.5, delay: d }); noise(0.09, { freq: 260, volume: 0.35, delay: d }); },
    card(d = 0) { noise(0.07, { freq: 1900, volume: 0.22, delay: d }); tone(1200, 0.03, { type: 'square', volume: 0.05, delay: d + 0.12 }); },
    drums(sec = 2) { for (let i = 0; i < sec * 15; i++) noise(0.07, { freq: 210, volume: 0.05 + i * 0.006, delay: i / 15 }); },
    guilty(d = 0) { [147, 175, 220, 294].forEach((f) => tone(f, 1.2, { type: 'sawtooth', volume: 0.07, delay: d })); },
    innocent(d = 0) { tone(523, 0.2, { slide: 784, volume: 0.18, delay: d }); tone(784, 0.4, { slide: 1175, volume: 0.18, delay: d + 0.22 }); },
    ping(d = 0, k = 0) { tone(1319 + k * 90, 0.12, { type: 'square', volume: 0.04, delay: d }); tone(1760 + k * 90, 0.2, { type: 'sine', volume: 0.07, delay: d + 0.04 }); },
    waltz(bar) { const b = [147, 131, 117, 110][bar % 4], m = [[587, 698], [523, 659], [466, 587], [440, 554]][bar % 4]; tone(b, 0.7, { volume: 0.13 }); [0.55, 1.1].forEach((d) => m.forEach((f) => tone(f / 2, 0.3, { volume: 0.045, delay: d }))); tone(m[bar % 2], 1.1, { type: 'sine', volume: 0.05, delay: 0.05 }); },
  };

  // ------------------------------------------------------------ slots: put() draws a thing once and keeps it until its key changes
  const slots = new Map();
  function put(id, key, box, make, { enter = rise, leave = fade } = {}) {
    key = String(key); const old = slots.get(id);
    if (old && old.key === key && old.box === box) { old.tick = tick; return old.el; }
    const el = make(); box.append(el); slots.set(id, { key, el, box, tick, leave }); if (old) old.leave(old.el);
    if (live && enter) { hold = old && old.leave === fade ? 120 : 0; enter(el); hold = 0; } return el;
  }
  const at = (x, y, el, cls) => { const d = h('div.at', { class: cls || '', style: { left: x + 'px', top: y + 'px' } }, el); return d; };
  const text = (s, size, width, cls = '') => h('b.big', { class: cls, style: { fontSize: fit(s, width, size) + 'px' } }, s);
  const small = (s, size = 23) => h('i.small', { style: { fontSize: size + 'px' } }, s);
  const sheet = (x, y, w, hh, o, ...kids) => { const d = at(x, y, A.paper({ vw: w, vh: hh, w, seed: 3, ...o }), 'sheet'); d.style.width = w + 'px'; d.style.height = hh + 'px'; d.append(h('div.words', kids)); return d; };
  const badge = (i, size = 26) => h('span.who', token(players[i], size), h('span', name(i)));
  function banner(txt, sub) {
    const t = String(txt); put('banner', t + '|' + (sub || ''), sky, () => {
      const el = at(256, 5, A.banner({ vw: 446, w: 566, text: t, sub, fs: Math.min(sub ? 24 : 32, fit(t, 366, 32)) }), 'flag'), s = sub && el.querySelectorAll('text')[1];
      if (s) { el.querySelector('text').setAttribute('y', 34.5); s.setAttribute('y', 55); s.setAttribute('font-size', Math.min(19, fit(sub, 372, 19, A.BODY_FONT, 700))); s.setAttribute('font-weight', 700); } return el;
    }, { enter: unroll });
  }
  const evidence = (key, make, o = {}) => put('evidence', key, office, () => h('div.evi', { class: o.cls || '' }, make()), { enter: appear, ...o });

  // ------------------------------------------------------------ coins and merchants
  const shown = players.map(() => 0); let plateMode = 'office', moods = {};
  const plateSpot = (i) => (plateMode === 'office' ? { x: LAYOUT.ledger.x + 26, y: LAYOUT.ledger.y + 118 + i * 88, w: 448 } : plateMode === 'intro' ? { x: 66 + i * 335, y: 764, w: 300 } : { x: 38 + i * 345, y: 779, w: 326 });
  const purse = (i) => { const p = plateSpot(i); return { x: p.x + p.w * 0.76, y: p.y + p.w * 0.094 }; };
  function paintCoins(i) {
    const s = slots.get('plate' + i), t = s && s.el.querySelector('[data-role=coins]'); if (!t) return;
    const v = shown[i]; t.textContent = v < 0 ? `\u2212${-v}` : v; t.setAttribute('fill', v < 0 ? C.red : C.ink);
    if (String(v).length > 2) { t.setAttribute('textLength', 54); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } else t.removeAttribute('textLength');
  }
  function countTo(i, to, delay = 0) {
    if (shown[i] === to) return; if (!live) { shown[i] = to; return paintCoins(i); }
    later(delay, () => {
      const from = shown[i], n = Math.min(12, Math.abs(to - from)); if (!n) return;
      const s = slots.get('plate' + i); if (s) move(s.el, [{ transform: 'none' }, { transform: 'scale(1.05)' }, { transform: 'none' }], 396);
      for (let k = 1; k <= n; k++) later(k * 45, () => { shown[i] = Math.round(from + (to - from) * k / n); paintCoins(i); if (k === n) draw(); }, k === n);
    }, true);
  }
  function coins(from, to, n, delay = 0) {
    for (let k = 0; k < n; k++) later(delay + k * 95, () => { toss(A.coin({ w: 38 }), from, to, { ms: 560, up: 110 + k * 8, spin: 360 }); S.ping(0.5, k); });
  }
  const crowned = () => { const m = Math.max(...shown); return shown.every((c) => c === m) ? [] : shown.map((c, i) => (c === m ? i : -1)).filter((i) => i >= 0); };
  function plates(mode, o = {}) {
    plateMode = mode; const crown = mode === 'intro' ? [] : crowned(), box = mode === 'office' ? office : row;
    players.forEach((p, i) => {
      const n = (o.note && o.note(i)) || null, s = plateSpot(i), win = o.window ? o.window(i) : null;
      put('plate' + i, JSON.stringify([mode, n, crown.includes(i), o.accused === i, win, moods[i]]), box, () => {
        const svg = A.plate(who(i, { w: s.w, name: name(i), coins: mode === 'intro' ? null : shown[i], leader: crown.includes(i), accused: o.accused === i, note: n ? n.text : null, sealed: win, mood: moods[i] })), t = svg.querySelector('text[font-style=italic]');
        const nm = svg.querySelector('[data-role=name]'); if (win != null && name(i).length > 7) { nm.setAttribute('textLength', 164); nm.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
        if (t && n) { t.setAttribute('font-size', fit(n.text, 188, n.size || 25, A.TITLE_FONT, 700)); t.setAttribute('font-family', A.TITLE_FONT); t.setAttribute('font-style', 'normal'); t.setAttribute('font-weight', 700); t.setAttribute('fill', n.color || C.inkSoft); t.setAttribute('y', 69); }
        else if (t) t.setAttribute('font-size', 21);
        return at(s.x, s.y, svg, 'plate-at');
      }, { enter: null, leave: (el) => el.remove() });
      if (o.stamp && o.stamp(i)) put('mark' + i, mode + o.stamp(i), box, () => (mode === 'intro' ? at(s.x + s.w * 0.68, s.y + s.w * 0.02, A.stamp({ text: o.stamp(i), tone: 'green', w: s.w * 0.27, tilt: -6 }), 'pstamp') : at(s.x - 10, s.y + 46, A.stamp({ text: o.stamp(i), tone: 'green', w: 104, tilt: -8 }), 'pstamp')), { enter: (el) => { slam(el); } });
    });
  }

  // ------------------------------------------------------------ the 36 warehouses
  const cells = Array.from({ length: 36 }, (_, w) => { const c = mid(w), el = h('div.cell', { style: { left: c.x + 'px', top: c.y - MAP.lift + 'px', zIndex: Math.floor(w / 6) + 1, '--i': (w * 7) % 11 } }); board.append(el); return { el, key: '' }; });
  const label = (w) => 'ABCDEF'[w % 6] + (Math.floor(w / 6) + 1);
  const cellKey = (q, night) => (q.rubble ? (q.burntOn === night ? 'hot' : 'cold') : 'k' + q.kegs);
  function setCell(w, key, bump) {
    const c = cells[w]; if (c.key === key) return; const was = c.key; c.key = key;
    const k = key[0] === 'k' ? Number(key.slice(1)) : null, svg = k == null ? A.rubble({ label: label(w), variant: w, hot: key === 'hot' }) : A.warehouse({ label: label(w), variant: w, kegs: Math.min(3, k) });
    c.el.replaceChildren(svg); c.el.classList.toggle('full', k >= 3 && k != null); c.el.classList.toggle('hot', key === 'hot');
    if (k > 3) c.el.append(h('div.toomany', A.keg({ w: 34 }), h('b', String(k))));
    if (!live || !was) return;
    if (k != null && was[0] === 'k' && k > Number(was.slice(1))) move(svg, [{ transform: 'scale(1.05,.9)' }, { transform: 'scale(.98,1.03)' }, { transform: 'none' }], 260);
    else if (bump !== false) move(svg, [{ opacity: 0.2 }, { opacity: 1 }], 380);
  }
  const syncCells = (harbour, night, when = () => 0) => harbour.forEach((q) => { const key = cellKey(q, night); if (cells[q.w].key === key) return; const ms = live ? when(q, key) : 0; if (ms) later(ms, () => setCell(q.w, key), true); else setCell(q.w, key); });

  function bang(w, wave, ms, soft = 1) {
    later(ms, () => {
      const c = mid(w), el = at(c.cx - 135, c.cy - 140, A.explosion({ w: 270, seed: w * 3 + wave, hat: w % 4 === 0 }), 'boom'); if (RM) el.classList.add('calm'); el.style.zIndex = 40; over.append(el); gone(el, 1700);
      if (!RM) for (let k = 0; k < 3; k++) { const e = at(c.cx, c.cy - 20, A.ember({ w: 14 + k * 4 }), 'ember'); fx.append(e); e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(LAYOUT.moon.cx - c.cx) * 0.4 + (k - 1) * 70}px,${(LAYOUT.moon.cy - c.cy) * 0.45 - 40}px) scale(.8)`, opacity: 0.9, offset: 0.5 }, { transform: `translate(${(LAYOUT.moon.cx - c.cx) * 0.8}px,${(LAYOUT.moon.cy - c.cy) * 0.85}px) scale(.3)`, opacity: 0 }], { duration: 2400 + k * 400, delay: 200 + k * 90, fill: 'both', easing: 'ease-out' }); gone(e, 3400); }
    });
  }

  // ------------------------------------------------------------ marks on the map
  const ring = (o) => put('ring' + o.w, 'r', marks, () => { const c = mid(o.w); return at(c.x - 4, c.y - 22, A.originRing({ w: 136 }), 'ring'); }, { enter: slam });
  const flag = (o) => put('flag' + o.w, o.flag, marks, () => { const c = mid(o.w); return at(c.x - 14, c.y - 44, A.originFlag({ w: 54, n: o.flag }), 'oflag'); }, { enter: drop });
  const savedAt = (l) => (l || []).forEach((q) => put('saved' + q.w, 's', marks, () => { const c = mid(q.w); return at(c.x + 80, c.y + 8, A.saved({ w: 54 }), 'saved'); }, { enter: drop }));
  function pins(list, paid) { // [{seat, claims}]
    const here = {}; for (const e of list) for (const c of e.claims) (here[c.w] = here[c.w] || []).push({ seat: e.seat, c });
    for (const w in here) here[w].forEach(({ seat, c }, k) => {
      const p = mid(Number(w)), x = p.x + [73, -3, 36][k % 3], y = p.y - 14 + (k % 3 === 1 ? 6 : 0);
      put(`pin${seat}-${w}`, 'p' + c.value, marks, () => { const d = at(x, y, A.claimPin(who(seat, { w: 54, value: c.value })), 'pin'); d.append(h('span.chip', token(players[seat], 24))); return d; }, { enter: null });
      if (paid) put(`paid${seat}-${w}`, 'x', marks, () => at(x - 24, y + 76, A.stamp({ text: 'PAID', w: 88, tilt: -9 }), 'paid'), { enter: slam });
    });
  }
  function origins(t) { (t.origins || []).forEach((o) => { ring(o); flag(o); }); savedAt(t.saved); }

  // ------------------------------------------------------------ words for the ledger
  const struck = (r) => (r.matches ? `${HOW_MANY[r.matches]} of you struck a match tonight.` : 'Nobody struck a match.');
  const matches = (r, size = 34) => h('div.matches', Array.from({ length: r.matches }, (_, i) => A.match({ w: size, state: i < r.fizzled ? 'fizzled' : 'spent' })));
  const began = (t) => (t.origins || []).length ? h('div.began', small(t.origins.length === 1 ? 'It began at' : 'It began at', 22), t.origins.map((o) => h('span.chipf', A.originFlag({ w: 24, n: o.flag }), h('b', o.label), h('i', plural(o.kegs, 'keg'))))) : null;
  const twins = (t) => t.report.matches - t.report.fizzled > (t.origins || []).length; // two matches in one warehouse; never say where
  const fizz = (r) => (r.fizzled ? small(`${r.fizzled === r.matches ? (r.matches === 1 ? 'It' : 'All of them') : HOW_MANY[r.fizzled] + ' of them'} fizzled${r.matches > r.fizzled ? '' : ' under a guard'}. That still counts.`, 21) : null);
  const claimNote = (list) => (i) => { const e = (list || []).find((x) => x.seat === i); return !e ? { text: 'sealed', size: 21, color: '#8a8372' } : e.claims.length ? { text: `claims ${total(e.claims)}`, size: 27, color: C.red } : { text: 'nothing to declare', size: 21 }; };
  let pressed = 0; // a double click on Next night must not skip two
  const button = (label, act) => h('button.sign', { onclick: () => { if (Date.now() - pressed < 600) return; pressed = Date.now(); api.act(act); } }, label);

  // ------------------------------------------------------------ the pictures, one per phase
  function goTo(p, sc) {
    if (here !== p) { here = p; for (const k in P) P[k].classList.toggle('on', k === p); world.dataset.at = p; }
    scene(sc);
  }
  function harbourSet(night, o = {}) {
    goTo('harbour', o.scene || HAR); office.classList.toggle('away', !!o.away);
    if (!o.away) {
      put('ledger', night, office, () => at(LAYOUT.ledger.x, LAYOUT.ledger.y, A.ledger({ night, nights: V.nights }), 'book'), { enter: null, leave: (el) => gone(el, 40) });
      plates('office', o);
      if (o.foot !== false) put('foot', o.foot || 'm', office, () => h('div.foot', o.foot || `Everybody began with ${V.rules.matchesEach} matches.`), { enter: null });
    }
  }
  const lamp = (level) => put('lamp', level == null ? 'out' : Math.ceil(level * 14), sky, () => at(828, -2, A.lantern(level == null ? { w: 78, out: true } : { w: 78, level }), 'lamp'), { enter: null, leave: (el) => el.remove() });
  const lampLevel = () => { const t = info.timer, l = timeLeft(); return t && t.dur && l != null ? Math.max(0.02, Math.min(1, l / t.dur)) : 1; };
  const desk = (key, ...kids) => put('prompt', key, P.desk, () => sheet(DESK.prompt.x - 30, 74, 840, 190, { corners: true }, kids), { enter: rise });
  const court = (key, ...kids) => put('prompt', key, P.court, () => sheet(400, 18, 780, 184, { corners: true }, kids), { enter: rise });
  function paperPicture(t) { const s = t.headline || ''; return t.kind !== 'quiet' ? 'bang' : t.report && t.report.fizzled ? 'match' : /CAT/.test(s) ? 'cat' : /KEG|GUNPOWDER/.test(s) ? 'keg' : /WATCHMAN/.test(s) ? 'watchman' : t.night % 2 ? 'cat' : 'watchman'; }
  const news = (t, w) => { const [a, b] = splitHead(t.headline); return A.newspaper({ w, headline: a, sub: b || 'The inspector has questions.', picture: paperPicture(t) }); };

  const SHOW = {
    intro() {
      harbourSet(0, { away: true }); plates('intro', { stamp: (i) => V.ready[i] && 'READY' });
      put('veil', 1, board, () => h('div.veil.all'), { enter: null });
      put('logo', 1, over, () => at(526, 4, A.logo({ w: 390 }), 'logo'), { enter: drop });
      const n = card % 4;
      put('card', n, over, () => {
        const d = at(292, 134, A.tutorialCard({ n: n + 1, w: 860 }), 'card'); d.setAttribute('data-tap', ''); d.onclick = () => { card++; turning(); draw(); };
        d.append(h('div.caption', { style: { fontSize: V.cards[n].length > 60 ? '28px' : '38px' } }, V.cards[n])); return d;
      }, { enter: (el) => { move(el, [{ opacity: 0, transform: 'translateX(300px) rotate(7deg)' }, { opacity: 1, transform: 'none' }], 520); }, leave: (el) => { el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-420px) rotate(-9deg)', opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'forwards' }); gone(el, 396); } });
      const left = V.ready.filter((r) => !r).length;
      put('hint', left, over, () => h('div.hint', left === 4 ? 'Read your phone in secret. Then tap \u201cI have read them\u201d.' : left ? `Waiting for ${names(V.waiting)}` : 'Here we go.'), { enter: appear });
    },

    dusk() {
      const sealedOnes = V.slow ? (i) => !V.waiting.includes(i) : null;
      harbourSet(V.night, { window: sealedOnes }); savedAt([]);
      if (V.slow) banner('Still plotting:', names(V.waiting)); else if (V.newTonight) banner('New tonight:', 'guards and gifts'); else if (V.night === V.nights) banner('The last night.', 'Unused matches are worth nothing.'); else banner('Choose your alibi.', 'And your crime.');
      lamp(V.slow ? null : lampLevel());
      const tip = V.night === 1 ? 'Tonight: add a keg, or strike a match.' : V.newTonight ? 'You may now post a guard. And buy friends.' : V.night === V.nights ? 'Your last chance to burn something.' : 'Add a keg, strike a match, or post a guard.';
      evidence(`dusk${V.sealed}${V.slow}${V.waiting}`, () => (V.slow
        ? [h('div.wait', V.waiting.map((i) => h('div', A.portrait(who(i, { size: 84, mood: 'shifty' })), h('b', { style: { fontSize: fit(name(i), 90, 23) + 'px' } }, name(i))))), text(V.waiting.length === 1 ? `Still plotting: ${name(V.waiting[0])}` : `Still plotting: ${V.waiting.length}`, 34, 396, 'red'), small('No rush. Well, a little.', 25)]
        : [h('div.windows', [0, 1, 2, 3].map((k) => A.sealWindow({ w: 66, lit: k < V.sealed, color: '#8f7d56' }))), text(`${V.sealed} of 4 plans sealed`, 37, 396), small(tip, 24), small('When the lantern dies, I name names.', 22)]), { enter: slots.has('evidence') && slots.get('evidence').key.startsWith('dusk') ? null : appear });
    },

    blast() {
      const t = V.tonight, k = V.step.kind, n = t.burnt.length; harbourSet(V.night, { foot: false });
      if (k !== 'deliveries' && k !== 'hush') origins(t); else if (k === 'hush') savedAt(t.saved);
      if (k === 'deliveries') {
        const m = (t.deliveries || []).reduce((a, d) => a + d.n, 0);
        banner(m ? 'Something rolls' : 'A quiet quay.', m ? 'in the dark...' : 'No deliveries tonight.');
        evidence('del' + m, () => (m ? [h('div.kegs', Array.from({ length: m }, () => A.keg({ w: 62 }))), text(m === 1 ? 'One keg was delivered.' : `${m === 4 ? 'Four' : HOW_MANY[m]} kegs were delivered.`, 32, 396), small('Nobody saw by whom.', 26)] : [h('div.kegs', A.keg({ w: 74, ghost: true })), text('No deliveries tonight.', 33, 396), small('Everybody was busy with something else.', 23)]));
      } else if (k === 'hush') { banner('. . .'); }
      else if (k === 'origins') {
        const o = t.origins || []; banner(o.length === 1 ? `It began at ${o[0].label}.` : `It began in ${o.length} places.`, o.length === 1 ? null : and(o.map((q) => q.label)));
        evidence('ori' + o.length, () => [text(o.length === 1 ? 'The first fire' : 'The first fires', 36, 396), h('div.olist', o.slice(0, 4).map((q) => h('div', A.originFlag({ w: 40, n: q.flag }), h('b', q.label), h('i', `held ${plural(q.kegs, 'keg')}`))))]);
      } else if (k === 'wave') {
        banner(['BANG!', 'And the neighbours!', 'And their neighbours!'][V.step.wave - 1] || `${n} warehouses gone!`);
        evidence('wave' + V.step.wave, () => [h('div.waveb', A.waveBadge({ w: 250, n: V.step.wave })), text(plural(n, 'warehouse') + ' burning', 34, 396, 'red')], { enter: (el) => slam(el.firstChild) });
      } else if (k === 'report') {
        const r = t.report, none = !r.matches, damp = !none && r.fizzled === r.matches; banner(beat < 2 ? 'The inspector is here.' : none ? 'A genuine accident.' : damp ? 'Too many kegs did this.' : 'Somebody did this.', beat < 2 ? 'He has a very large eye.' : none ? 'He asks how to spell it.' : damp ? 'But somebody did strike a match.' : 'Everyone was at home, of course.');
        put('inspector', 1, office, () => at(LAYOUT.ledger.x + 318, LAYOUT.ledger.y + 622, A.inspector({ w: 172 }), 'insp'), { enter: (el) => move(el, [{ transform: 'translateY(170px)' }, { transform: 'none' }], 520) });
        evidence('rep', () => [text(n === 1 ? 'One warehouse burnt.' : `${n} warehouses burnt.`, 35, 396)], { cls: 'top' });
        if (beat >= 1) put('rep1', beat >= 2, office, () => h('div.evi.low', small('The inspector looked around, and found...', 23), beat >= 2 && (none ? text('No matches at all.', 32, 290) : h('div.found', matches(r, 27), text(plural(r.matches, 'match', 'matches'), 36, 272 - 27 * r.matches, 'red')))), { enter: appear });
        if (beat >= 3 && !r.fizzled && twins(t)) put('rep2', 2, office, () => h('div.evi.lowest', small('More matches than fires.', 24)), { enter: rise });
        if (beat >= 3 && r.fizzled) put('rep2', 1, office, () => h('div.evi.lowest', small(damp ? (r.matches === 1 ? 'It fizzled under a guard.' : 'All of them fizzled.') : r.fizzled === 1 ? 'One of them fizzled.' : `${HOW_MANY[r.fizzled]} of them fizzled.`, 24)), { enter: rise });
      }
    },

    quiet() {
      const t = V.tonight; harbourSet(V.night); savedAt(t.saved); banner('No fire.', 'No claims. No vote.');
      put('veil', 1, board, () => h('div.veil'), { enter: appear });
      put('news', t.night, over, () => at(176, 146, news(t, 650), 'news'), { enter: (el) => { move(el, [{ opacity: 0, transform: 'translateY(560px) rotate(16deg)' }, { opacity: 1, transform: 'none' }], 620); S.rustle(); } });
      evidence('quiet', () => (t.report.fizzled ? [matches(t.report, 38), text(t.report.fizzled === 1 ? 'One match was struck.' : `${HOW_MANY[t.report.fizzled]} matches were struck.`, 32, 396), small((t.report.fizzled === 1 ? 'It went out under a guard.' : 'They all went out under guards.') + (V.night < V.nights ? ' The boat still comes.' : ''), 23)] : [h('div.kegs', A.lantern({ w: 70, level: 0.7 })), text('Nothing burnt.', 36, 396), small('Everyone is almost disappointed.', 24)]));
    },

    claims() {
      goTo('desk', 'desk'); plates('row');
      desk(`c${V.awake}${V.slow}${V.waiting.length < 4 && V.slow ? V.waiting : ''}`, V.slow ? [text(`Still writing: ${names(V.waiting)}`, 46, 740), small(V.tonight.kind === 'accident' ? 'No vote tonight. If time runs out, everything is claimed.' : 'If time runs out, your claims stay quiet.', 27)] : [text('Paperwork. Everyone looks busy.', 46, 740), small(V.tonight.kind === 'accident' ? 'No match was found, so there is no vote tonight.' : V.awake ? 'Take your time. Look busy.' : 'Read first. The envelopes open in a moment.', 27)]);
      DESK.envelopes.forEach((e, i) => {
        const done = V.slow && !V.waiting.includes(i);
        put('env' + i, done, P.desk, () => { const d = at(e.x - 12, e.y - 54, A.envelope(who(i, { w: 288, state: done ? 'sealed' : 'plain' })), 'env'); d.style.rotate = e.tilt + 'deg'; if (!done) d.append(h('div.quill', { style: { '--i': i } }, quill())); return d; }, { enter: done ? appear : drop });
        put('envn' + i, 1, P.desk, () => { const d = at(e.x, 628, badge(i, 30), 'tag'); d.style.width = e.w + 'px'; d.style.rotate = [-1.5, 1, -0.8, 1.6][i] + 'deg'; return d; }, { enter: null });
      });
    },

    envelopes() {
      const t = V.tonight, s = V.step.seat, e = t.envelopes.find((x) => x.seat === s) || { claims: [] }; harbourSet(V.night, { note: claimNote(t.envelopes), foot: false }); origins(t);
      pins(t.envelopes); banner('Who claims what?', 'Watch the faces.');
      const old = e.claims.filter((c) => c.night < V.night);
      evidence('env' + s, () => [h('div.opened', A.envelope(who(s, { w: 170, state: 'open' })), h('div', h('div', { style: { zoom: Math.min(1, fit(name(s), 186, 29) / 29) } }, badge(s, 30)), e.claims.length ? text(`claims ${total(e.claims)}`, 46, 230, 'red') : [text('nothing to declare', 27, 235), small(`Says ${name(s)}.`, 23)])),
        e.claims.length ? h('div.slips', { class: e.claims.length > 3 ? 'many' : '' }, e.claims.map((c) => h('span.slip', { class: c.night < V.night ? 'old' : '' }, h('b', c.label), A.coin({ w: e.claims.length > 3 ? 27 : 34, value: c.value })))) : null,
        old.length ? h('div.late', { style: { fontSize: fit(`${and(old.map((c) => c.label))} burnt earlier. Mentioned now.`, 376, 21) + 'px' } }, `${and(old.map((c) => c.label))} burnt earlier. Mentioned now.`) : null], { enter: (el) => move(el, [{ opacity: 0, transform: 'translateY(40px) rotate(3deg)' }, { opacity: 1, transform: 'none' }], 396) });
    },

    hearing() {
      const t = V.tonight; harbourSet(V.night, { note: claimNote(t.envelopes), foot: false, stamp: (i) => V.ready[i] && 'READY' }); origins(t); pins(t.envelopes);
      banner('Talk. Lie. Blame.', ASK[(V.night + turn) % ASK.length]); lamp(lampLevel());
      evidence('h' + (V.extensionsLeft > 0), () => [h('div.facts', matches(t.report, 25), h('b.big', { style: { fontSize: t.report.matches > 3 ? '23px' : t.report.matches > 2 ? '26px' : '30px' } }, struck(t.report))), fizz(t.report), began(t), twins(t) && small('Somebody else had the same idea.', 21),
        h('div.signs', V.extensionsLeft > 0 && button('+30 seconds', { type: 'more' }), button('Vote now', { type: 'voteNow' }))]);
    },

    verdict() {
      const t = V.tonight; goTo('court', 'court'); plates('row');
      court('v' + V.waiting.length, text('Who struck a match tonight?', 50, 690), small(V.waiting.length === 4 ? 'A trial takes two votes, and more than anyone else gets.' : `Still voting: ${names(V.waiting)}`, 28));
      dockAt(null); benches(true);
      COURT.ballots.forEach((b, i) => put('bal' + i, 'sus', P.court, () => {
        const e = (t.envelopes || []).find((x) => x.seat === i), sum = e ? total(e.claims) : 0;
        return sheet(b.x, b.y + 6, 164, 236, { rule: false, seed: 4 + i }, A.portrait(who(i, { size: 104, mood: ['calm', 'shifty', 'smug', 'calm'][(i + V.night) % 4] })), text(name(i), 25, 122), sum ? text(`claims ${sum}`, 24, 122, 'red') : small('claims nothing', 19));
      }, { enter: drop }));
      put('side', 1, P.court, () => sheet(1158, 232, 256, 292, { seed: 9 }, matches(t.report, 34), h('b.big', { style: { fontSize: '27px' } }, struck(t.report)), t.report.fizzled ? small('Fizzled ones count.', 21) : null), { enter: appear });
    },

    trial() {
      const t = V.tonight, k = V.step.kind, tr = t.trial, acc = tr ? tr.accused : null; goTo('court', 'court'); plates('row', { accused: acc == null ? undefined : acc });
      const b = t.ballots || [], votes = [0, 0, 0, 0]; b.forEach((x) => { if (x.vote !== 'nobody') votes[x.vote]++; });
      const score = [0, 1, 2, 3].filter((i) => votes[i]).sort((x, y) => votes[y] - votes[x]).map((i) => `${name(i)} ${votes[i]}`).join(',  ');
      COURT.ballots.forEach((p, i) => { const x = b.find((q) => q.seat === i);
        put('bal' + i, x ? 'v' + x.vote : 'back', P.court, () => at(p.x, p.y, x ? A.ballot({ w: p.w, by: name(i), ...(x.vote === 'nobody' ? { nobody: true } : who(x.vote, { name: name(x.vote) })) }) : A.ballot({ w: p.w, face: 'back' }), 'bcard'), { enter: x ? flip : appear }); });
      benches(k === 'ballot', true); dockAt(acc, tr && tr.guilty != null ? (tr.guilty ? 'guilty' : 'smug') : 'shocked');
      if (k === 'ballot') { const x = b[b.length - 1]; court('b' + b.length, text(x ? `${name(x.seat)} says: ${x.vote === 'nobody' ? 'Nobody' : name(x.vote)}.` : 'The ballots, please.', 52, 690), small(score ? `So far:  ${score}` : 'Nobody is accused. Yet.', 29)); }
      else if (k === 'noTrial') {
        const top = Math.max(...votes), tied = [0, 1, 2, 3].filter((i) => votes[i] === top);
        court('no', text('Nobody is tried.', 50, 690), text(top === 0 ? 'Four times Nobody.' : top === 1 ? 'One vote is not enough. It takes two.' : `${score}. A tie.`, 32, 690, 'red'), small(tr.line, 26));
        put('verdictstamp', 'n', P.court, () => at(500, 520, A.stamp({ text: 'CASE CLOSED', sub: 'BADLY', tone: 'ink', w: 480 }), 'verdict'), { enter: slam });
      } else if (k === 'dock') { put('courtspot', acc, P.court, () => h('div.courtspot'), { enter: appear }); court('dock', text(`Did ${name(acc)} strike a match TONIGHT?`, 46, 690), small(t.report.fizzled ? 'A match that fizzled still counts.' : `${plural(tr.votes, 'vote')}. The gavel is trembling.`, 28)); }
      else {
        const ac = tr.fines.map((f) => (tr.guilty ? f.to : f.from)), lost = total(tr.torn);
        court('truth' + (beat >= 1), beat < 1 ? [text(tr.guilty ? `${name(acc)} did it!` : `${name(acc)} did not do it.`, 60, 690, tr.guilty ? 'red' : 'green')] : [text(tr.guilty ? `${name(acc)} pays ${V.rules.fine} coins ${ac.length > 1 ? 'each ' : ''}to ${names(ac)}` : `${names(ac)} ${ac.length > 1 ? 'each pay' : 'pays'} ${name(acc)} ${V.rules.fine} coins`, 38, 690), tr.guilty ? text(lost ? `and loses ${plural(lost, 'coin')} of claims.` : 'No claims to tear up. Just the shame.', 30, 690, 'red') : null, small(tr.line, 27)]);
        put('verdictstamp', tr.guilty, P.court, () => at(tr.torn.length && tr.guilty ? 440 : 470, 486, A.stamp({ text: tr.guilty ? 'GUILTY' : 'INNOCENT', tone: tr.guilty ? 'red' : 'green', w: tr.guilty ? 520 : 600, tilt: -4 }), 'verdict'), { enter: slam });
        if (beat >= 2) tr.torn.forEach((c, i) => { const many = tr.torn.length, gap = Math.min(116, 250 / Math.max(1, many - 1)); // they land beside the ballots, so the votes stay readable
          put('torn' + i, c.w, P.court, () => { const d = at(1136 + (i % 2) * 56, (many < 2 ? 296 : 232) + i * gap, A.tornClaim({ w: 200, text: c.label, value: c.value }), 'torn'); d.style.rotate = [-6, 5, -2, 7][i % 4] + 'deg'; if (!c.filed) d.classList.add('hidden-one'), d.append(h('b.secret', 'NOBODY KNEW')); return d; },
            { enter: (el) => { move(el, [{ opacity: 0, transform: 'translateY(-330px) rotate(-30deg)' }, { opacity: 1, transform: 'translateY(-150px) translateX(26px) rotate(18deg)', offset: 0.5 }, { opacity: 1, transform: 'none' }], 760, { delay: i * 260, easing: 'ease-in-out' }); S.rustle(i * 0.26); } }); });
      }
    },

    payout() {
      const t = V.tonight, acc = t.kind === 'accident', got = (i) => t.payments.find((p) => p.seat === i); harbourSet(V.night, { foot: false, note: (i) => { const p = got(i); return beat >= 1 && p ? { text: `+${p.total}`, size: 29, color: '#2F6B4A' } : { text: p ? 'claims ' + p.total : 'nothing tonight', size: p ? 25 : 21 }; } });
      origins(t); pins(t.payments, beat >= 1);
      if (acc) banner('No match was struck.', 'Nobody to blame, so no vote.'); else banner('The insurance pays.', 'Through its teeth.');
      evidence('pay', () => (acc ? [text(splitHead(t.headline)[0], 36, 396), small(splitHead(t.headline)[1], 25), small('All claims are paid straight away.', 24)] : t.payments.length ? [h('div.kegs', A.coinHeap({ w: 190, coins: t.payments.reduce((a, p) => a + p.total, 0) })), text(`${t.payments.reduce((a, p) => a + p.total, 0)} coins of grief money`, 32, 396), small('Sorry for your loss.', 26)] : [text('Nobody is paid.', 38, 396), small('No claims left standing. Suspicious.', 25)]));
    },

    dawn() {
      const b = V.tonight.boat || [], left = V.nights - V.night; harbourSet(V.night, { scene: 'dawn' });
      banner('Good morning.', left ? `Night ${V.night} of ${V.nights} is coming.` : 'The last night is coming.');
      if (V.newTonight) put('new', 1, over, () => sheet(150, 268, 700, 372, { corners: true, seed: 12 }, text('New tonight', 48, 560), h('div.two', h('div', A.icon({ kind: 'guard', w: 96 }), h('b', 'Post a guard'), h('i', 'He saves one warehouse and sees who strikes nearby. A new post every night.')), h('div', A.icon({ kind: 'give', w: 96 }), h('b', 'Give coins'), h('i', `Buy a friend. Everybody will see it. ${V.rules.giftMax} coins a night at most.`)))), { enter: drop });
      evidence('dawn' + b.length, () => (b.length ? [h('div.kegs', A.boat({ w: 200 })), text(`A keg at ${and(b.map((q) => q.label))}`, 33, 396), small('The morning boat is always on time.', 24)] : [text('What burnt, burnt.', 35, 396), small('Burnt insurance is replaced. The firm never learns.', 24)]));
    },

    final() {
      const k = V.step.kind; goTo('desk', 'desk'); plates('row');
      const e = k === 'held' ? V.drawer.find((d) => d.seat === V.step.seat) : null;
      desk('f' + k + (e ? e.seat : ''), k === 'drawer' ? [text('The drawer of forgotten claims', 46, 740), small('Did anybody keep quiet to the end?', 28)] : !e ? [text('Empty.', 54, 740), small('Everyone was honest, or caught.', 28)] : [text(`${name(e.seat)} kept quiet about ${and(e.claims.map((c) => c.label))}`, 42, 740), text(`+${e.total} coins`, 38, 740, 'green')]);
      const open = k !== 'drawer' || beat >= 1; put('drawer', open + '' + !!e, P.desk, () => at(e ? 130 : 400, 400, A.drawer({ w: e ? 520 : 640, state: open ? 'open' : 'closed' }), 'drawer'), { enter: appear });
      if (e) e.claims.slice(0, 5).forEach((c, i) => { const m = Math.min(5, e.claims.length), cw = m < 3 ? 252 : 204, gap = Math.min(cw + 14, (650 - cw) / Math.max(1, m - 1)), x0 = 985 - (cw + gap * (m - 1)) / 2; put('held' + e.seat + i, c.w, P.desk, () => { const d = at(x0 + i * gap, (m < 3 ? 346 : 374) + (i % 2) * 16, A.policyCard({ w: cw, label: c.label, value: c.value, variant: c.w, state: 'held' }), 'hcard'); d.style.rotate = [-4, 3, -2, 5, -3][i] + 'deg'; return d; }, { enter: (el) => move(el, [{ opacity: 0, transform: `translate(${-420 - i * 150}px,90px) scale(.3)` }, { opacity: 1, transform: 'none' }], 560, { delay: 250 + i * 220 }) }); });
    },

    confession() {
      const c = V.confession, k = V.step.kind, list = [...(c.orders || [])].sort((a, b) => rank(a) - rank(b)), up = k === 'orders' ? beat : 9;
      harbourSet(c.night, { scene: 'confession', foot: false });
      banner(`Night ${c.night}`, 'What really happened');
      list.slice(0, up).forEach((o, i) => {
        if (o.w != null) put('did' + o.seat, o.act + o.w + c.night, marks, () => { const p = mid(o.w), twin = list.slice(0, i).filter((q) => q.w === o.w).length, d = at(p.x + 62 - (o.act === 'deliver' ? 0 : twin * 46), p.y + (o.act === 'deliver' ? 12 + twin * 34 : -6), o.act === 'strike' ? A.match({ w: 40, state: 'lit' }) : o.act === 'guard' ? A.saved({ w: 58 }) : A.keg({ w: 50 }), 'did ' + o.act); d.append(h('span.chip', token(players[o.seat], 34))); return d; }, { enter: drop });
      });
      evidence('conf' + c.night + Math.min(up, list.length) + (list.length ? '' : 'x'), () => (list.length ? h('div.deeds', list.slice(0, up).map((o) => { const t = DEED[o.act](o), k = Math.min(1, 366 / (wide(name(o.seat), 24) + wide(t, 25, A.BODY_FONT, 700))), b = badge(o.seat, 30); b.style.fontSize = 24 * k + 'px'; return h('div', { class: o.act }, b, h('span.deed', { style: { fontSize: 25 * k + 'px' } }, t)); })) : [text(`Night ${c.night}`, 54, 396), small('The harbour remembers.', 28)]), { enter: up > 1 && k === 'orders' ? null : appear });
      put('nextnight', c.night, office, () => h('div.signs.low', button(c.night < V.nights ? 'Next night' : 'On to the stashes', { type: 'next' })), { enter: null });
      if (k === 'stamp') {
        const s = V.step.stamp;
        put('conf', JSON.stringify(s) + c.stamps.length, over, () => {
          if (!s) return sheet(230, 380, 540, 150, { corners: true }, text('An honest night.', 46, 460), small('How odd.', 28));
          const [tx, tone, mood] = { gotAway: ['GOT AWAY WITH IT', 'red', 'smug'], caught: ['CAUGHT', 'ink', 'guilty'], innocent: ['INNOCENT ALL ALONG', 'green', 'sad'] }[s.kind];
          return h('div.at.confess', { style: { left: '190px', top: '256px' } }, h('div.face', A.portrait(who(s.seat, { size: 300, mood }))), h('div.brand', A.stamp({ text: tx, tone, sub: name(s.seat).toUpperCase() + (s.label ? ', ' + s.label : '') + (s.coins ? `  \u2022  +${s.coins} COINS` : ''), w: 610, tilt: -5 })));
        }, { enter: (el) => { if (!s) return drop(el); move(el.querySelector('.face'), [{ opacity: 0, transform: 'translateY(120px)' }, { opacity: 1, transform: 'none' }], 320); move(el.querySelector('.brand'), [{ opacity: 0, transform: 'scale(2.3)' }, { opacity: 0, transform: 'scale(2.3)', offset: 0.45 }, { opacity: 1, transform: 'scale(.97)', offset: 0.85 }, { opacity: 1, transform: 'none' }], 620); } });
      }
    },

    stashes() {
      if (payday(V) && beat < 1) {
        const p = V.getAwayPaid, got = (i) => p.find((q) => q.seat === i); harbourSet(V.nights, { scene: 'confession', foot: false, note: (i) => (got(i) ? { text: `got away +${got(i).coins}`, size: 26, color: '#2F6B4A' } : { text: 'no luck', size: 22 }) });
        banner('Crime pays.', `${V.rules.getAway} coins for each match you got away with`);
        evidence('crime', () => h('div.deeds', p.map((q) => h('div', badge(q.seat, 30), h('span.deed.green', { style: { fontSize: '25px', fontWeight: 700 } }, `${plural(q.matches, 'match', 'matches')}, +${q.coins}`))))); return;
      }
      const l = V.stashes, now = l[l.length - 1]; harbourSet(V.nights, { scene: 'confession', foot: false, note: (i) => { const s = l.find((q) => q.seat === i && q.open); return s ? (s.standing ? { text: `stash +${s.coins}`, size: 26, color: '#2F6B4A' } : { text: 'stash: ash', size: 24 }) : { text: 'stash: ?', size: 24, color: '#8a8372' }; } });
      l.forEach((s) => put('chest' + s.seat, [s.open, s.standing, s === now], s === now ? over : marks, () => { const p = mid(s.w), big = s === now, w = big ? 210 : 116; return at(p.cx - w / 2, p.cy - w * 0.52, A.chest(who(s.seat, { w, state: !s.open ? 'closed' : s.standing ? 'gold' : 'ash' })), 'chest' + (big && !s.open ? ' rattle' : '')); }, { enter: s.open && s === now ? (el) => move(el, [{ transform: 'scale(.9)' }, { transform: 'scale(1.14)', offset: 0.4 }, { transform: 'none' }], 396) : s === now ? drop : null, leave: (el) => (live ? gone(el, 30) : el.remove()) }));
      if (!now) return; const p = mid(now.w);
      put('spot', now.w, board, () => h('div.spot', { style: { background: `radial-gradient(circle at ${p.cx + 200}px ${p.cy + 100}px,transparent 110px,rgba(8,11,28,.72) 230px)` } }), { enter: appear });
      if (!now.open) banner(`${name(now.seat)} hid a stash`, `at ${now.label}. Is it still there?`); else if (now.standing) banner(`+${now.coins}. Still standing!`, `${name(now.seat)}, at ${now.label}`); else banner(now.burntOn ? `Ash since night ${now.burntOn}.` : 'Ash.', `${name(now.seat)}, at ${now.label}`);
      evidence('st' + now.seat + now.open, () => [h('div.kegs', A.portrait(who(now.seat, { size: 120, mood: now.open ? (now.standing ? 'smug' : 'sad') : 'shifty' }))), text(!now.open ? `${name(now.seat)}\u2019s secret stash` : now.standing ? `+${now.coins} coins` : 'Nothing but ash', 38, 396, now.open ? (now.standing ? 'green' : 'red') : ''), small(!now.open ? 'Hold your breath.' : now.standing ? 'Untouched. Unbelievable.' : 'And that straight face, all this time.', 25)]);
    },

    result() {
      const r = V.result; goTo('quay', 'quay'); const w = r.winners;
      put('title', 1, P.quay, () => sheet(446, 8, 800, 132, { corners: true }, text(w.length > 1 ? `${names(w)} share the harbour` : `${name(w[0])} is the richest respectable merchant`, 40, 700), small(r.tieBreak ? 'Equal coins, but got away with more matches.' : w.length > 1 ? 'Equal coins, and equally good at not being caught.' : 'The other three would like it known that they were at home.', 23)), { enter: drop });
      r.ranking.forEach((q, i) => {
        const s = QUAY.spots[i], b = q.books, sign = (v) => (v < 0 ? `\u2212${-v}` : v ? `+${v}` : '0'), won = w.includes(q.seat), dl = (3 - i) * 260;
        put('man' + i, q.seat, P.quay, () => at(s.x + 2, s.y + 16, A.merchantFull(who(q.seat, { w: 194, mood: won ? 'smug' : i === 3 ? 'sad' : 'shifty' })), 'man'), { enter: (el) => move(el, [{ opacity: 0, transform: 'translateY(60px)' }, { opacity: 1, transform: 'none' }], 460, { delay: dl }) });
        put('heap' + i, q.seat, P.quay, () => at(s.x + 144, s.y + 316, A.coinHeap({ w: 138, coins: q.coins }), 'heap'), { enter: (el) => move(el, [{ opacity: 0, transform: 'translateY(-60px)' }, { opacity: 1, transform: 'none' }], 380, { delay: dl + 260 }) });
        put('board' + i, q.seat, P.quay, () => { const d = sheet(s.x - 16, 144, 250, 134, { seed: 20 + i, rule: false, fill: won ? '#FBE9B4' : C.paper }, h('div.place-no', ['1st', '2nd', '3rd', '4th'][q.place - 1]), h('div.rank', badge(q.seat, 28)), h('div.gold', A.coin({ w: 44 }), h('b', { class: q.coins < 0 ? 'red' : '' }, q.coins < 0 ? `\u2212${-q.coins}` : q.coins))); d.querySelector('.who').style.fontSize = fit(name(q.seat), 168, 31) + 'px'; return d; }, { enter: (el) => move(el, [{ opacity: 0, transform: 'translateY(-160px)' }, { opacity: 1, transform: 'none' }], 480, { delay: dl + 120 }) });
        put('books' + i, q.seat, P.quay, () => h('div.books', { style: { left: s.x - 36 + 'px' } }, [`Start ${b.start}, claims ${sign(b.claims)}`, `Got away ${sign(b.getAway || 0)}, stash ${sign(b.stash)}`, `Fines ${sign(b.fines)}, gifts ${sign(b.gifts)}`].map((l) => h('div', { style: { fontSize: fit(l, 248, 21, A.BODY_FONT, 700) + 'px' } }, l))), { enter: (el) => move(el, [{ opacity: 0 }, { opacity: 1 }], 500, { delay: 1300 }) });
      });
    },
  };
  const rank = (o) => ({ home: 0, deliver: 1, guard: 2, strike: 3 }[o.act]);
  const DEED = { home: () => 'stayed home', deliver: (o) => `brought a keg to ${o.label}`, guard: (o) => `guarded ${o.label}`, strike: (o) => (o.fizzled ? `lit a damp match at ${o.label}` : `struck a match at ${o.label}`) };
  const quill = () => h('svg', { viewBox: '0 0 90 110', width: 78, height: 95, overflow: 'visible' }, h('path', { d: 'M8 104 24 74C30 40 52 14 84 4 82 34 66 62 34 80z', fill: C.moon, stroke: C.ink, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }), h('path', { d: 'M8 104 30 72Q48 38 80 8M40 58l22-6M48 44l18-8M36 68l16-2', fill: 'none', stroke: C.ink, 'stroke-width': 1.8 }));
  function benches(on, open) {
    if (!on) return; COURT.boxes.forEach((b, i) => {
      const s = open ? false : V.voted[i];
      put('box' + i, s, P.court, () => at(b.x, b.y - 16, A.ballotBox(who(i, { w: b.w, sealed: s })), 'box'), { enter: live && s ? (el) => { slam(el); } : null, leave: (el) => gone(el, 30) });
      put('boxn' + i, 1, P.court, () => h('div.boxname', { style: { left: b.x - 10 + 'px', width: b.w + 6 + 'px', fontSize: fit(name(i), 150, 28) + 'px' } }, name(i)), { enter: null });
    });
  }
  function dockAt(i, mood) {
    if (i != null) put('accused', i + mood, P.court, () => at(COURT.accused.x, COURT.accused.y, A.merchant(who(i, { w: COURT.accused.w, mood })), 'accused'), { enter: mood === 'shocked' ? (el) => move(el, [{ transform: 'translateY(270px)' }, { transform: 'translateY(-10px)', offset: 0.8 }, { transform: 'none' }], 700) : null, leave: (el) => (live ? gone(el, 30) : el.remove()) });
    put('dock', 1, P.court, () => at(COURT.dock.x, COURT.dock.y, A.dock({ w: COURT.dock.w }), 'dock'), { enter: null });
    put('gavel', V.step && V.step.kind === 'dock' ? 'shiver' : 'still', P.court, () => at(COURT.gavel.x, COURT.gavel.y, A.gavel({ w: COURT.gavel.w }), V.step && V.step.kind === 'dock' ? 'gavel shiver' : 'gavel'), { enter: null, leave: (el) => el.remove() });
    if (i == null) put('empty', 1, P.court, () => h('div.vacant', 'VACANT'), { enter: null });
  }

  // ------------------------------------------------------------ keeping time between messages
  let card = 0, cardTimer = 0, turn = 0, bar = 0;
  const turning = () => { clearInterval(cardTimer); cardTimer = setInterval(() => { if (!V || V.phase !== 'intro' || info.paused) return; card++; draw(); }, 8000); };
  const clock = setInterval(() => {
    if (!V || info.paused || document.hidden) return; const l = V.phase === 'dusk' || V.phase === 'hearing';
    if (l) { const o = slots.get('lamp'), lv = V.phase === 'dusk' && V.slow ? null : lampLevel(), key = String(lv == null ? 'out' : Math.ceil(lv * 14)); if (o && o.key !== key) lamp(lv); }
    const s = Math.floor(performance.now() / 700); if (V.phase === 'hearing' && s % 26 === 0) { turn++; draw(); } if (V.phase === 'dusk' && s % 9 === 0) S.lap();
  }, 700);
  const band = setInterval(() => { if (V && V.phase === 'confession' && !info.paused && !document.hidden) S.waltz(bar++); }, 1700);

  // ------------------------------------------------------------ the theatre of one step
  function enterStep(ev) {
    const t = V.tonight, k = V.step && V.step.kind, on = (n) => { const e = ev.find((x) => x.name === n); return e ? e.data || {} : null; };
    const held = new Set(), later2 = (i, ms) => { held.add(i); countTo(i, V.players[i].coins, ms); };
    let when = () => 0; const night = V.phase === 'confession' ? V.confession.night : V.phase === 'stashes' ? -1 : V.night;
    dark.className = 'dark' + (k === 'hush' ? ' hush' : '');
    glow.classList.toggle('on', V.phase === 'blast' && (k === 'wave' || k === 'report') || V.phase === 'confession' && k === 'wave');
    if (live) switch (V.phase) {
      case 'intro': break;
      case 'dusk': S.dusk(); break;
      case 'blast': {
        if (k === 'deliveries') {
          let i = 0; const lands = {}; for (const d of t.deliveries || []) for (let n = 0; n < d.n; n++) { const c = mid(d.w), go = 250 + i++ * 480; lands[d.w] = lands[d.w] || go + 640;
            later(go, () => { toss(A.keg({ w: 54 }), { x: c.cx < 490 ? -60 : 960, y: 880 }, { x: c.cx + 22, y: c.cy - 26 }, { ms: 640, up: 230, spin: c.cx < 490 ? 720 : -720, end: 0.8 }); S.roll(); S.knock(0.6); });
            later(go + 640, () => { const p = at(c.cx - 4, c.cy - 92 - n * 26, A.plusOne({ w: 88 }), 'plus'); over.append(p); if (!RM) p.animate([{ transform: 'translateY(26px) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.2 }, { transform: 'translateY(-8px)', opacity: 1, offset: 0.8 }, { transform: 'translateY(-30px)', opacity: 0 }], { duration: 1300, fill: 'both' }); gone(p, 1300); }); }
          when = (q) => lands[q.w] || 0;
        } else if (k === 'hush') {
          const e = on('hush'); when = () => 500; (t.saved || []).length && S.clank(0.5);
          if (e && e.match) { S.scratch(0.25); later(200, () => { const m = at(440, 250, A.match({ w: 150, state: 'lit' }), 'bigmatch'); fx.append(m); move(m, [{ opacity: 0, transform: 'translate(-90px,60px) rotate(-30deg)' }, { opacity: 1, transform: 'none' }], 260); m.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 1050, duration: 300, fill: 'forwards' }); gone(m, 1360); }); }
        } else if (k === 'origins') { (t.origins || []).forEach((_, i) => S.stamp(i * 0.12)); tone(98, 1.6, { type: 'sawtooth', volume: 0.05, slide: 196, delay: 0.5 }); }
        else if (k === 'wave') {
          const e = on('wave') || { thrown: [], burnt: t.burnt.filter((b) => b.wave === V.step.wave) }, fire = new Set(t.burnt.filter((b) => b.wave === V.step.wave).map((b) => b.w)); let i = 0;
          for (const w of fire) bang(w, V.step.wave, i++ * 60); S.boom(V.step.wave); if (fire.size > 2) S.boom(V.step.wave + 1, 0.12, 0.6); shake();
          for (const f of e.thrown || []) later(170, () => toss(A.keg({ w: 34, fuse: true }), { x: mid(f.from).cx, y: mid(f.from).cy - 10 }, { x: mid(f.to).cx + 22, y: mid(f.to).cy - 24 }, { ms: 470, up: 74, spin: 400 }));
          if ((e.thrown || []).length) S.knock(0.64); if ((e.saved || []).length) S.clank(0.7);
          when = (q) => (fire.has(q.w) ? 190 : 640);
        } else if (k === 'report') { beats(1500, 2900, 4500); later(2900, () => (t.report.matches ? S.stamp() : S.innocent())); if (t.report.fizzled) later(4500, () => S.hiss()); }
        break;
      }
      case 'claims': if (on('awake')) sound('bell'); else [0, 1, 2, 3].forEach((i) => S.rustle(0.2 + i * 0.15)); break;
      case 'envelopes': {
        const e = (t.envelopes || []).find((x) => x.seat === V.step.seat); S.rustle();
        if (e) e.claims.forEach((c, i) => { const p = mid(c.w), el = slots.get(`pin${e.seat}-${c.w}`); void el; later(480 + i * 380, () => { S.stamp(0.36); }); fly.push([`pin${e.seat}-${c.w}`, 480 + i * 380, p]); });
        break;
      }
      case 'hearing': if (stepIsNew && on('hearing') && t.headline) { S.rustle(); sound('bell'); const n = at(150, 120, news(t, 690), 'news'); over.append(n); splash = n; move(n, [{ opacity: 0, transform: 'scale(.1) rotate(-340deg)' }, { opacity: 1, transform: 'none' }], 620); n.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(760px) rotate(14deg)', opacity: 1 }], { delay: 4600, duration: 520, easing: 'ease-in', fill: 'forwards' }); gone(n, 5150); } break;
      case 'verdict': tone(147, 0.9, { volume: 0.2 }); S.stamp(0.1); S.stamp(0.42); break;
      case 'trial': {
        if (k === 'ballot') S.card(); else if (k === 'noTrial') { S.stamp(0.15); sound('bad'); }
        else if (k === 'dock') S.drums(2.3);
        else { const tr = t.trial; beats(1200, 2200, 4000); S.stamp(0.16); (tr.guilty ? S.guilty : S.innocent)(0.3); later(170, () => shake(P.court, 5));
          const seats = new Set(); tr.fines.forEach((f, i) => { seats.add(f.from); seats.add(f.to); later(4000, () => coins(purse(f.from), purse(f.to), f.coins, i * 160)); }); for (const i of seats) later2(i, 4000 + tr.fines.length * 160 + 560); }
        break;
      }
      case 'payout': {
        if (k !== 'paid') break; beats(700); if (stepIsNew && t.kind === 'accident') sound('good'); let i = 0;
        for (const p of t.payments) { const first = i; p.claims.forEach((c) => { const m = mid(c.w), go = 900 + i++ * 330; S.stamp(0.7 + (go - 900) / 5000); later(go, () => coins({ x: m.cx, y: m.cy - 20 }, purse(p.seat), Math.min(5, Math.ceil(c.value / 2)))); }); later2(p.seat, 900 + first * 330 + 620); }
        break;
      }
      case 'dawn': { const b = t.boat || []; [392, 494, 587].forEach((f, i) => tone(f, 0.9, { type: 'sine', volume: 0.08, delay: 0.2 + i * 0.22 }));
        if (b.length && !RM) { const s = at(0, 640, A.boat({ w: 270, kegs: b.length }), 'boat'); over.append(s); s.animate([{ transform: 'translateX(-420px)' }, { transform: 'translateX(60px)', offset: 0.34 }, { transform: 'translateX(90px)', offset: 0.66 }, { transform: 'translateX(-420px)' }], { duration: 4700, easing: 'ease-in-out', fill: 'both' }); gone(s, 4750); tone(196, 0.8, { type: 'sawtooth', volume: 0.05, delay: 1 });
          b.forEach((q, i) => { const c = mid(q.w); later(1750 + i * 260, () => { toss(A.keg({ w: 50 }), { x: 270, y: 730 }, { x: c.cx + 22, y: c.cy - 24 }, { ms: 640, up: 200, spin: 540, end: 0.7 }); S.knock(0.62); }); }); const at2 = new Map(b.map((q, i) => [q.w, 2380 + i * 260])); when = (q) => at2.get(q.w) || 0; } if (V.newTonight) sound('reveal'); break; }
      case 'final': if (k === 'drawer') { beats(1100); noise(0.7, { freq: 300, slide: 700, volume: 0.2, delay: 0.9 }); } else if (k === 'held') { S.rustle(0.2); const d = V.drawer.find((x) => x.seat === V.step.seat); if (d) { later(1100, () => coins({ x: 860, y: 520 }, purse(d.seat), Math.min(7, d.total))); later2(d.seat, 1750); } } else sound('bad'); break;
      case 'confession':
        if (k === 'orders') { const l = [...V.confession.orders].sort((a, b) => rank(a) - rank(b)); beats(150, 1250, 2350, 3450); const by = {}; l.forEach((o, i) => { const ms = 150 + i * 1100; if (o.act === 'deliver') { by[o.w] = by[o.w] || ms + 420; } later(ms, () => (o.act === 'strike' ? S.scratch() : o.act === 'guard' ? S.clank() : o.act === 'deliver' ? S.knock(0.35) : S.lap())); }); when = (q) => by[q.w] || 0; }
        else if (k === 'wave') { const l = V.confession.burnt.filter((b) => b.wave === V.step.wave), f = new Set(l.map((b) => b.w)); l.forEach((b) => bang(b.w, V.step.wave, 0)); S.boom(V.step.wave, 0, 0.55); shake(P.harbour, 2); when = (q) => (f.has(q.w) ? 150 : 330); }
        else if (k === 'stamp') { over.querySelectorAll('.boom').forEach(fade); const s = V.step.stamp; if (s) { S.stamp(0.45); (s.kind === 'gotAway' ? S.innocent : s.kind === 'caught' ? S.guilty : () => sound('bad'))(0.55); } }
        else { when = (q) => 60 + (q.w % 6 + Math.floor(q.w / 6)) * 45; sound('reveal'); }
        break;
      case 'stashes': { const s = V.stashes[V.stashes.length - 1]; if (payday(V)) { beats(2100); sound('reveal'); V.getAwayPaid.forEach((q, i) => { later(350 + i * 160, () => coins({ x: 470, y: 440 }, purse(q.seat), Math.min(6, q.matches * 2))); later2(q.seat, 1000 + i * 160); }); later(2100, () => { S.knock(0.2); S.drums(1.5); }); } else if (k === 'chest') { S.knock(0.3); S.drums(1.5); } else if (s) { if (s.standing) { sound('good'); later(500, () => coins({ x: mid(s.w).cx, y: mid(s.w).cy - 20 }, purse(s.seat), 6)); later2(s.seat, 1150); } else { S.hiss(); sound('bad'); } } break; }
      case 'result': for (let i = 0; i < 4; i++) S.stamp(0.3 + i * 0.26); break;
    }
    V.players.forEach((p, i) => { if (!held.has(i) && !(ev.some((e) => e.name === 'gift' && (e.data.from === i || e.data.to === i)))) { if (live) { shown[i] = p.coins; paintCoins(i); } else countTo(i, p.coins); } });
    syncCells(V.harbour, night, when);
  }
  let fly = [], stepIsNew = true, splash = null;
  function gift(g) {
    const s = `${name(g.from)} gives ${name(g.to)} ${plural(g.amount, 'coin')}.`, r = at(110, 372, A.giftRibbon({ vw: 720, w: 760, text: `${s} ${g.ending}` }), 'gift'); if (!slots.size) return;
    S.ping(); S.ping(0.12, 2); fx.append(r); move(r, [{ transform: 'translateX(-900px)' }, { transform: 'translateX(14px)', offset: 0.8 }, { transform: 'none' }], 620); r.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(900px)' }], { delay: 4300, duration: 420, easing: 'ease-in', fill: 'forwards' }); gone(r, 4720);
    coins(purse(g.from), purse(g.to), g.amount, 350); for (const i of [g.from, g.to]) countTo(i, V.players[i].coins, 1000);
  }

  function draw() {
    if (!V || dead) return; tick++; moods = {}; if (V.phase === 'blast') players.forEach((_, i) => (moods[i] = V.step.kind === 'wave' || V.step.kind === 'origins' ? 'shocked' : 'shifty'));
    if (boatman) boatman.hidden = V.phase === 'stashes'; (SHOW[V.phase] || (() => {}))();
    for (const [id, s] of slots) if (s.tick !== tick) { slots.delete(id); s.leave(s.el); }
    for (const [id, ms, p] of fly.splice(0)) { const s = slots.get(id); if (s && live && !RM) { const x = parseFloat(s.el.style.left), y = parseFloat(s.el.style.top); s.el.animate([{ opacity: 0, transform: `translate(${1040 - x}px,${620 - y}px) scale(1.7)` }, { opacity: 1, transform: `translate(${(1040 - x) * 0.5}px,${(620 - y) * 0.5 - 130}px) scale(1.5)`, offset: 0.4 }, { opacity: 1, transform: 'none' }], { duration: 460, delay: ms, fill: 'backwards', easing: 'cubic-bezier(.4,.1,.7,1)' }); void p; } }
  }

  turning();
  return {
    render(view, inf) {
      const first = !V, ev = (inf && inf.events) || [], prevPhase = V && V.phase, key = JSON.stringify([view.phase, view.step, view.night, view.confession && view.confession.night, view.phase === 'claims' && view.awake, view.phase === 'trial' && (view.tonight.ballots || []).length]);
      info = inf || {}; live = !first && !document.hidden; V = view; resize();
      if (key !== stepKey) { flush(); if (splash) { splash.remove(); splash = null; } beat = live ? 0 : 99; stepIsNew = prevPhase !== view.phase; stepKey = key; if (!live) beat = 99; else if (!hasBeats(view)) beat = 99; enterStep(ev); const nx = NEXT[view.phase]; if (nx && geo.w) setTimeout(() => { if (!dead && V === view) paint(nx); }, 1200); }
      else if (!live) view.players.forEach((p, i) => countTo(i, p.coins));
      for (const e of ev) { if (e.name === 'gift') { if (live) gift(e.data); else view.players.forEach((p, i) => countTo(i, p.coins)); } else if (e.name === 'sealed' && live) { sound('tap'); tone(180, 0.1, { volume: 0.15 }); } }
      draw();
    },
    destroy() { dead = true; clearInterval(clock); clearInterval(band); clearInterval(cardTimer); clearTimeout(sizing); jobs.forEach((j) => clearTimeout(j.t)); trash.forEach(clearTimeout); ro.disconnect(); painted.clear(); stage.remove(); },
  };
}
// The first chest waits while matches that got away are paid
const payday = (v) => v.phase === 'stashes' && v.step.kind === 'chest' && v.stashes.length === 1 && (v.getAwayPaid || []).length > 0;
// Steps that unfold in beats start empty; all others are complete at once
const hasBeats = (v) => { const k = v.step && v.step.kind; return k === 'report' || k === 'truth' || k === 'paid' || k === 'drawer' || payday(v) || (v.phase === 'confession' && k === 'orders'); };
