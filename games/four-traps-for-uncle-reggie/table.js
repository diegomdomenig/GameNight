// Four Traps for Uncle Reggie: the shared table. A picture book stands open on the mantelpiece: the house on the
// left page, the family's statements on the right, the four heirs on the shelf in front.
// Every render draws the whole state from the view; events only decide what is acted out on the way there.
import * as A from './art.js';

const L = A.LAYOUT, R = A.ROOMS, NAMES = Object.values(R).map((r) => r.name);
const LABELS = {
  'TWO PLACES AT ONCE': 'Same hour, two rooms.', 'NO WAY THROUGH': 'The doors do not allow it in that time.', 'NOT WITH THAT HABIT': '{He} never does that. See the habit.',
  'TWO DIFFERENT TRAPS': 'Everyone set only one.', 'CHANGED THEIR STORY': 'Same person, two versions.',
};
const RESULT = { justMissed: 'JUST MISSED', tooEarly: 'TOO EARLY', nowhere: 'NOWHERE NEAR', tooLate: 'TOO LATE' };
const CHAT = [
  ['Who did it? Talk.', 'Ask someone whose trap they know', 'Offer a swap: one fact each', 'Who agrees with you?', 'Look them in the eye and ask'],
  ['Last chance to talk', 'Whose story has changed?', 'Who has been very quiet?', 'Say who you will blame, and why'],
];

export function mount(root, api) {
  const { h, token, tone, noise } = api, P = api.players, calm = !!api.reducedMotion;
  A.useArtCSS();

  // ---------- small tools ----------
  const box = (cls, x, y, w, hh, ...k) => h('div', { class: 'p ' + cls, style: { left: x + 'px', top: y + 'px', width: w == null ? null : w + 'px', height: hh == null ? null : hh + 'px' } }, ...k);
  const memo = new WeakMap();
  const put = (el, key, make) => { if (memo.get(el) === key) return false; memo.set(el, key); el.replaceChildren(...[make ? make() : null].flat(4).filter((n) => n != null && n !== false)); return true; };
  const flag = (el, cls, on) => el.classList.toggle(cls, !!on);
  let jobs = new Set(), paused = false;
  const arm = (j) => { j.at = performance.now(); j.id = setTimeout(() => { jobs.delete(j); j.fn(); }, Math.max(0, j.left)); };
  const later = (ms, fn) => { const j = { left: ms, fn }; jobs.add(j); if (!paused) arm(j); };
  const drop = () => { jobs.forEach((j) => clearTimeout(j.id)); jobs.clear(); };
  const act = (el, frames, o) => { if (calm || !el || !el.animate) return null; return el.animate(frames, { fill: 'backwards', easing: 'ease-out', ...o }); };
  const pen = document.createElement('canvas').getContext('2d');
  const SERIF = 'Baskerville,"Hoefler Text",Georgia,serif', SANS = '"Avenir Next",Avenir,"Segoe UI",sans-serif', THIN = '"Avenir Next Condensed","Avenir Next",sans-serif';
  const fit = (text, max, min, wide, font = SERIF) => { let s = max; for (; s > min; s--) { pen.font = `700 ${s}px ${font}`; if (pen.measureText(text).width <= wide) break; } return s; };
  const col = (s) => P[s].color, name = (s) => P[s].name;
  const who = (s, size = 22) => h('span.who', token(P[s], size), name(s));
  const plain = (t) => String(t || '').replace(/\{p(\d)\}/g, (_, i) => name(+i));
  // Words with names set beside their token; rooms and hours are heavier, so that they can be read across the room
  const KEY = new RegExp(`(\\{p\\d\\}|${NAMES.join('|')}|\\b(?:9pm|10pm|11pm|midnight|1am|2am)\\b)`);
  const rich = (t, size) => String(t || '').split(KEY).filter(Boolean).map((q) => { const m = q.match(/^\{p(\d)\}$/); return m ? who(+m[1], size) : KEY.test(q) ? h('span.key', q) : q; });
  const drawable = (t) => /^[\x20-\x7e£’‘–—×]*$/.test(t) && !/["#$%*/;<=>@[\\\]^_`{|}~()]/.test(t);
  // A caption on a ribbon. Names our alphabet cannot write are set in type instead
  const cloth = (text, o = {}) => { const t = plain(text); return drawable(t) ? A.ribbon(t, o) : h('div.cloth', A.ribbon(' '.repeat(Math.ceil(t.length * 0.9)), o), h('div.over', { style: { fontSize: Math.min(o.size * 1.15, fit(t, 60, 18, o.maxW || 760)) + 'px', color: o.ink || null } }, t)); };
  const letters = (text, o) => { const t = plain(text); return drawable(t) ? A.lettering(t, o) : h('div.serif', { style: { fontSize: fit(t, (o.size || 40) * 1.2, 20, o.maxW || 900) + 'px', color: o.color, lineHeight: 1.1, whiteSpace: 'nowrap' } }, t); };
  const boxed = (x, y, w, hh, tone2, ...k) => h('div.boxed.mid', { style: { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' } }, A.inkBox({ w, h: hh, tone: tone2, cls: 'bg' }), ...k);

  // ---------- sound: everything is played on two instruments and a box of noise ----------
  const pluck = (f, d = 0, v = 0.12) => { tone(f, 0.22, { type: 'triangle', delay: d, volume: v }); tone(f * 2, 0.09, { type: 'sine', delay: d, volume: v * 0.4 }); };
  const SND = {
    rustle: () => { noise(0.12, { freq: 3400, volume: 0.13 }); noise(0.16, { freq: 2300, volume: 0.1, delay: 0.09 }); },
    flip: (n = 4) => { for (let i = 0; i < n; i++) noise(0.09, { freq: 1700 + i * 260, volume: 0.22, delay: i * 0.045 }); },
    page: () => noise(0.42, { freq: 900, slide: 3200, volume: 0.12, q: 0.7 }),
    sour: () => { for (const [f, g] of [[466, 440], [494, 415]]) tone(f, 0.55, { type: 'sawtooth', slide: g, volume: 0.055 }); noise(0.4, { freq: 2600, volume: 0.03, q: 4 }); },
    thump: () => { tone(105, 0.22, { type: 'sine', slide: 48, volume: 0.42 }); noise(0.07, { freq: 320, volume: 0.22 }); },
    gavel: () => { for (const d of [0, 0.15]) { tone(230, 0.09, { type: 'triangle', slide: 120, volume: 0.3, delay: d }); noise(0.04, { freq: 900, volume: 0.2, delay: d }); } },
    whoosh: () => noise(0.7, { freq: 500, slide: 2800, volume: 0.13, q: 0.8 }),
    bells: (n) => { for (let i = 0; i < n; i++) { const d = i / n; tone(523, 0.7, { type: 'sine', delay: d, volume: 0.17 }); tone(1249, 0.35, { type: 'sine', delay: d, volume: 0.05 }); } },
    // The tiptoe tune gains one instrument every hour
    tiptoe: (hour, secs, d0) => { const t = [262, 311, 392, 311, 294, 349, 415, 349], n = 8, s = secs / n; for (let i = 0; i < n; i++) { const d = d0 + i * s; pluck(t[i], d, 0.1); noise(0.03, { freq: 420, volume: 0.09, delay: d + s / 2 });
      if (hour > 1 && i % 2 === 0) tone(t[i] / 4, 0.16, { type: 'triangle', delay: d, volume: 0.2 }); if (hour > 2 && i % 2) tone(t[i] * 2, 0.07, { type: 'square', delay: d, volume: 0.025 }); if (hour > 3) tone(t[(i + 2) % 8] * 2, 0.08, { type: 'sine', delay: d + s / 2, volume: 0.05 }); if (hour > 4 && i % 4 === 0) noise(0.14, { freq: 6000, volume: 0.05, delay: d }); } },
    above: () => { tone(1500, 0.5, { type: 'sine', slide: 260, volume: 0.12 }); noise(0.55, { freq: 700, slide: 160, volume: 0.42, delay: 0.5 }); for (const f of [98, 139, 147, 208, 311]) tone(f, 0.95, { type: 'triangle', delay: 0.5, volume: 0.13 }); },
    below: () => { noise(0.05, { freq: 1300, volume: 0.35 }); noise(0.05, { freq: 800, volume: 0.35, delay: 0.09 }); tone(900, 0.8, { type: 'sine', slide: 110, volume: 0.18, delay: 0.14 }); },
    side: () => { for (let i = 0; i < 5; i++) tone(190 + i * 28, 0.1, { type: 'square', slide: 330 - i * 20, volume: 0.05, delay: i * 0.07 }); tone(95, 0.3, { type: 'sine', slide: 45, volume: 0.45, delay: 0.3 }); noise(0.12, { freq: 260, volume: 0.3, delay: 0.3 }); },
    deflate: () => { for (const [i, f] of [156, 147, 131, 98].entries()) tone(f, 0.24, { type: 'sawtooth', slide: f * 0.88, volume: 0.06, delay: i * 0.19 }); },
    ghost: (s = 2.4) => { for (let i = 0; i < s / 0.3; i++) tone(i % 2 ? 620 + i * 12 : 540 + i * 12, 0.34, { type: 'sine', slide: i % 2 ? 540 : 640, volume: 0.09, delay: i * 0.28 }); },
    drum: () => { for (let i = 0; i < 12; i++) noise(0.06, { freq: 190, volume: 0.08 + i * 0.016, delay: i * 0.07 }); },
    ta: () => { for (const [i, f] of [262, 330, 392, 523].entries()) { tone(f, 0.75, { type: 'sawtooth', volume: 0.055, delay: i * 0.03 }); tone(f / 2, 0.75, { type: 'triangle', volume: 0.09, delay: i * 0.03 }); } },
    chuckle: () => { for (let i = 0; i < 14; i++) tone(420 - i * 19, 0.12, { type: 'triangle', slide: 330 - i * 15, volume: 0.13 - i * 0.005, delay: 0.4 + i * 0.17 + (i > 9 ? (i - 9) * 0.08 : 0) }); tone(1047, 1.6, { type: 'sine', volume: 0.12, delay: 3.9 }); },
    scream: () => { tone(620, 0.8, { type: 'sawtooth', slide: 1250, volume: 0.07 }); tone(660, 0.8, { type: 'triangle', slide: 1320, volume: 0.1 }); noise(0.7, { freq: 2400, volume: 0.05 }); },
    organ: () => { [[262, 330, 392], [294, 349, 440], [330, 392, 523], [392, 523, 659, 784]].forEach((c, i) => c.forEach((f) => { tone(f, i === 3 ? 2 : 0.34, { type: 'square', volume: 0.026, delay: i * 0.33 }); tone(f / 2, i === 3 ? 2 : 0.34, { type: 'sine', volume: 0.06, delay: i * 0.33 }); })); },
    rainy: () => { noise(3.4, { freq: 1900, volume: 0.022, q: 0.4 }); tone(65.4, 3.2, { type: 'sine', volume: 0.05 }); tone(98, 3.2, { type: 'sine', volume: 0.03 }); },
  };

  // ---------- the furniture, built once ----------
  const wall = h('div.wall'), book = h('div.book'), side = h('div.p'), spread = h('div.full'), wet = box('', 0, 0, 908, 712), left = h('div.left'), cam = h('div.cam');
  const house = h('div'), trailG = h('svg', { viewBox: '0 0 908 712', width: 908, height: 712 }), signs = h('svg', { viewBox: '0 0 900 640', width: 900, height: 640 }), wrecks = h('div'), spots = h('div'), actor = h('div.actor'), body = h('div'), darkA = h('div.dark'), fx = h('div'), post = h('div');
  actor.append(body); darkA.append(A.darkness({ r: 186, o: 0.86 })); cam.append(house, trailG, signs, wrecks, spots, actor, darkA, fx, post); left.append(cam);
  const hours = L.hours.map((q) => box('hour', q.x, q.y, q.w, q.h)), seams = h('div.full');
  const head = box('', L.header.x, L.header.y, L.header.w, L.header.h), plate = box('page fade', 924, 132, 494, 572);
  const notesEl = h('div.notes.fade'), notes = L.notes.map((row) => row.map((q) => box('note', q.x, q.y, null, null)));
  notesEl.append(...notes.flat());
  const chron = box('fade off', 928, 132, 484, 572), threadG = h('svg.full', { viewBox: '0 0 1440 848', width: 1440, height: 848, style: 'overflow:visible' });
  const dim = h('div.full.dim'), scene = h('div.scene.off'), shelf = h('div.full'), heirsEl = h('div.full'), over = h('div.full'), banner = h('div.banner'), low = h('div.banner.low'), flights = h('div.full'), candle = h('div.candle.off'), moreB = h('button.more', { type: 'button', hidden: true, onclick: () => api.act({ type: 'moreTime' }) }, A.inkBox({ w: 194, h: 42, tone: 'gold' }), 'More time');
  shelf.append(A.mantel({ y: 0, cls: 'p' })); shelf.firstChild.style.cssText = 'position:absolute;left:0;top:702px';
  const heirs = P.map((p, i) => { const q = L.heirs[i], e = { root: h('div.heir'), frame: box('', q.frame.x, q.frame.y, 118, 134), crown: box('crown', q.frame.x - 4, q.frame.y - 5, 58, 34), badge: box('badge', q.frame.x - 3, q.frame.y + 99, 32, 32, token(p, 32)), nm: h('div.nm.serif'), sc: h('div.sc'), st: h('div.st') };
    e.root.style.left = '0'; const s = fit(p.name, 27, 17, 128); e.nm.style.fontSize = s + 'px'; e.nm.style.left = q.plaque.x + 16 + 'px'; e.nm.style.top = 744 + (27 - s) / 2 + 'px'; e.sc.style.left = q.plaque.x + 130 + 'px'; e.st.style.left = q.plaque.x + 15 + 'px'; e.nm.append(p.name);
    const pl = A.plaque({ w: q.plaque.w, h: q.plaque.h, color: p.color }); pl.style.cssText += `;position:absolute;left:${q.plaque.x}px;top:${q.plaque.y}px`;
    e.root.append(pl, e.frame, e.crown, e.badge, e.nm, e.sc, e.st); heirsEl.append(e.root); return e; });
  const night = A.bookSpread({ sky: 'night' }), dawn = { el: null };
  spread.append(night); wet.append(A.rain({ vw: 908, vh: 712 })); wet.style.overflow = 'hidden';
  const grain = A.grain(); grain.style.pointerEvents = 'none';
  book.append(side, spread, wet, left, ...hours, seams, head, plate, notesEl, chron, threadG, moreB, low, dim, banner, scene, shelf, candle, heirsEl, over, flights, grain);
  root.append(wall, h('div.crop', book));
  const halls = {}, hall = (t) => (halls[t] = halls[t] || A.hallScene({ tone: t }));
  let strips = false;
  const resize = () => {
    const W = root.clientWidth, H = root.clientHeight; if (!W || !H) return; const s = Math.min(W / 1440, H / 848), gap = (W - 1440 * s) / 2;
    book.style.transform = `translate(${gap}px,${H - 848 * s}px) scale(${s})`;
    if (!strips && (gap > 1 || H - 848 * s > 1)) { // the wall and the shelf go on beside the book
      strips = true; wall.append(A.hallScene({ tone: 'plum' }));
      for (const x of [-1440, 1440]) { const m = A.mantel(); m.style.cssText = `position:absolute;left:${x}px;top:702px`; side.append(m); }
      for (const [s2, x] of [['left', -30], ['right', 1440]]) { const e = A.bookEdge({ side: s2 }); e.style.cssText += `;position:absolute;left:${x}px;top:-6px`; side.append(e); }
      side.append(...[-1, 1].map(() => h('div.p.sidecandle', A.timerCandle({ left: 0.8, h: 200 }))));
    }
    const g = gap / s; side.querySelectorAll('.sidecandle').forEach((c, i) => { c.hidden = g < 84; c.style.left = (i ? 1440 + 15 + g / 2 : -15 - g / 2) - 45 + 'px'; c.style.top = '536px'; });
  };
  const ro = new ResizeObserver(resize); ro.observe(root); resize();

  // ---------- people in the house ----------
  let V = null, place = { x: 0, y: 0 }, last = '', seen = { night: 0 };
  const stand = (id) => R[id].stand;
  const shape = (o) => put(body, JSON.stringify(o), () => (o.none ? null : A.victim(o.id, { h: 118, fine: 0, ghost: o.ghost, pose: o.pose, flip: o.flip, look: o.look })));
  const moveTo = (q) => { place = q; const t = `translate(${q.x}px,${q.y}px)`; actor.style.transform = t; darkA.style.transform = t; const el = house.querySelector('.a-mansion') || house; A.lookAt(el, Math.max(-1, Math.min(1, (q.x - 450) / 260)), Math.max(-1, Math.min(1, (q.y - 200) / 200))); };
  const stop = () => { for (const e of [actor, darkA]) e.getAnimations().forEach((a) => a.cancel()); flag(body, 'is-walking', false); };
  function walk(from, to, wait, ms, v, ghost) {
    const pts = A.walkPath(from, to), at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const flip = R[to].stand.x < R[from].stand.x - 4; shape({ id: v.victim.id, ghost, flip }); moveTo(stand(to));
    const frames = pts.map((q, i) => ({ transform: `translate(${q.x}px,${q.y}px)`, offset: at[i] / at[at.length - 1] }));
    for (const e of [actor, darkA]) act(e, frames, { duration: ms, delay: wait, easing: 'linear' });
    if (calm) return;
    const m = house.querySelector('.a-mansion'), door = m && m.querySelector(`[data-door="${A.doorKey(from, to)}"]`), turn = (q) => A.lookAt(m, Math.max(-1, Math.min(1, (q.x - 450) / 260)), Math.max(-1, Math.min(1, (q.y - 200) / 200)));
    turn(pts[0]); later(wait, () => { flag(body, 'is-walking', !ghost); if (door) { door.classList.remove('is-doorlit'); void door.getBoundingClientRect(); door.classList.add('is-doorlit'); } });
    pts.slice(1).forEach((q, i) => later(wait + ms * at[i + 1] / at[at.length - 1], () => turn(q))); later(wait + ms, () => flag(body, 'is-walking', false));
  }

  // ---------- the board ----------
  const still = (b, t) => { const q = (id) => b.pins.find((k) => k.id === id), a = q(t.a), z = t.b ? q(t.b) : { hour: 0, room: 'dining' }; return a.room === z.room && Math.abs(a.hour - z.hour) === 1; };
  const start = { hour: 0, room: 'dining', seats: [], pins: [] };
  function laySpots(list) { // candles in one room stand side by side, hour by hour
    const out2 = new Map();
    for (const id of A.ROOM_IDS) { const g = list.filter((c) => c.room === id).sort((a, b) => a.hour - b.hour); if (!g.length) continue; const room = R[id].w - 8, add = (l) => l.reduce((a, b) => a + b, 0); let wide = g.map((c) => Math.max(tw(c) + 3, 42 * c.seats.length)); const low = add(wide) > room * 1.08; if (low) wide = g.map((c) => Math.max(46, 42 * c.seats.length)); // too many to stand abreast: every other label hangs lower, so that all stay large
      const sum = add(wide), k = Math.min(1, room / sum); let x = R[id].x + R[id].w / 2 - sum * k / 2; g.forEach((c, i) => { out2.set(c.hour + ':' + id, { x: x + wide[i] * k / 2, y: stand(id).y + 6, k, low: low && i % 2 === 1, grow: low ? Math.min(1.25, 1 / k) : 1 }); x += wide[i] * k; }); }
    return out2;
  }
  const spotEls = new Map(), tw = (c) => [64, 72, 72, 106, 60, 62][c.hour];
  function drawSpots(list, gold, fresh) {
    const at = laySpots(list), keep = new Set(); let n = 0;
    for (const c of list) {
      const id = `${gold ? 'g' : 'c'}${c.hour}:${c.room}`, q = at.get(c.hour + ':' + c.room), seats = c.seats || []; keep.add(id); let e = spotEls.get(id);
      const isNew = !e; if (!e) { e = h('div.spot', { class: gold ? 'gold' : '' }); spotEls.set(id, e); spots.append(e); }
      const grew = put(e, seats.join() + V.house.hours[c.hour].name, () => [seats.length ? seats.map((s, i) => { const t = A.candleToken({ color: col(s), shape: P[s].shape }); t.style.left = (i - (seats.length - 1) / 2) * 38 - 22 + 'px'; return t; }) : gold ? null : (() => { const t = A.candleToken({}); t.style.left = '-22px'; return t; })(),
        h('div.tagh', { style: { width: tw(c) + 'px', marginLeft: -tw(c) / 2 + 'px' } }, A.inkBox({ w: tw(c), h: 32, tone: gold ? 'gold' : 'dark' }), V.house.hours[c.hour].name)]);
      flag(e, 'low', q.low && !gold); e.style.setProperty('--grow', q.grow.toFixed(3)); const big = ` scale(${q.k.toFixed(3)})`; e.style.transform = `translate(${q.x}px,${q.y}px)` + big; // a crowded room gets smaller candles
      if (fresh && (isNew || grew)) act(e, [{ transform: `translate(${q.x}px,${q.y - 120}px)` + big, opacity: 0 }, { transform: `translate(${q.x}px,${q.y + 5}px)` + big, opacity: 1, offset: 0.8 }, { transform: `translate(${q.x}px,${q.y}px)` + big }], { duration: 420, delay: 120 * n++, easing: 'cubic-bezier(.4,0,.9,.6)' });
    }
    for (const [id, e] of spotEls) if (!keep.has(id)) { e.remove(); spotEls.delete(id); }
    return at;
  }
  function drawTrail(links, at, key, steps, voice) { // links between claims, one after another
    if (!put(trailG, key, () => links.map((k, i) => {
      const a = { ...(at.get(k.from.hour + ':' + k.from.room) || stand(k.from.room)) }, b = { ...(at.get(k.to.hour + ':' + k.to.room) || stand(k.to.room)) }; a.y -= 14; b.y -= 14;
      const wait = steps ? i * 480 : 0; let g;
      if (k.kind === 'door') { const way = A.walkPath(k.from.room, k.to.room); way[0] = a; way[way.length - 1] = b; way.slice(1, -1).forEach((q) => { q.y = Math.min(q.y, q.y - 2); }); g = A.footprints(way, { step: 19, scale: 1.1 }); g.querySelectorAll('.a-foot').forEach((f, j) => { f.style.animationDelay = wait + j * 34 + 'ms'; }); }
      else { g = k.kind === 'gap' ? A.maybeDots({ x: a.x, y: a.y - 26 }, { x: b.x, y: b.y - 26 }) : A.badLink({ x: a.x, y: a.y - 20 }, { x: b.x, y: b.y - 20 }); g.classList.add('soft'); g.style.animationDelay = wait + 'ms'; }
      return g;
    }))) return;
    if (voice) links.forEach((k, i) => later(i * 480, () => (k.kind === 'door' ? pluck([262, 294, 330, 392, 440, 523][i % 6]) : k.kind === 'gap' ? tone(180, 0.1, { volume: 0.08 }) : SND.sour())));
  }
  function drawHours(v, walking) { // walking: he is on his way, so the strip must not say where to
    const rp = v.replay, b = v.board, H = v.house.hours; let seamKey = [];
    const told = rp && (rp.walked.length > 1 || rp.route) ? rp.route || rp.walked : null;
    H.forEach((q, i) => {
      let state = 'empty', word = '';
      if (told) { if (told[i]) { state = !rp.route && i === rp.hour ? 'now' : 'claimed'; word = walking && i === rp.hour ? '' : R[told[i]].name; } }
      else if (rp && !told) { if (!i) { state = 'now'; word = R.dining.name; } }
      else if (!i) { state = b ? 'claimed' : 'now'; word = R.dining.name; }
      else if (b) { const c = b.claims.filter((k) => k.hour === i); if (c.length) { word = c.length > 1 ? ['', '', 'Two', 'Three', 'Four', 'Five'][c.length] + ' stories' : R[c[0].room].name; state = c.length > 1 || b.trail.some((t) => t.kind === 'broken' && (t.to.hour === i || (t.from.hour === i && i))) ? 'clash' : 'claimed'; } }
      put(hours[i], state + word, () => [A.hourTag(q.name, { state }), word && h('div.room', { style: { fontSize: fit(word, 20, 16, 126, SANS) + 'px' } }, word)]);
    });
    if (b && !rp) for (const t of b.trail) seamKey.push(t.kind + (t.to.hour - 0.5 - (t.to.hour - t.from.hour - 1) / 2));
    put(seams, [...new Set(seamKey)].join(), () => [...new Set(seamKey)].filter((s) => s.startsWith('broken')).map((s) => { const m = A.mark('cross', { color: A.PAL.red, w: 34 }); m.style.cssText += `;position:absolute;left:${24 + 143 * (Number(s.slice(6)) + 0.5) - 2.5 + 0 - 17 + 71.5 - 71.5}px;top:628px`; return m; }));
  }
  const textOf = (pin) => { // a trap statement is set on its own two lines: whose, then where and when
    if (pin.kind === 'none') return 'Says nothing. Loudly.'; if (pin.kind !== 'trap') return rich(pin.text, 20); const i = pin.text.indexOf(': '), own = pin.about === pin.seat;
    return [h('div', { style: { whiteSpace: 'nowrap', fontSize: (own ? 22.5 : fit(`${name(pin.about)}'s trap:`, 22, 15, 176)) + 'px' } }, rich(pin.text.slice(0, i + 1), 20)), h('div', rich(pin.text.slice(i + 2), 20))];
  };
  function drawNote(el, n) { // n: {side, pin, stamp, seat, round}
    return put(el, JSON.stringify([n.side, n.pin && n.pin.text, n.stamp || 0]), () => {
      const { seat: s, round: r } = n, seed = s * 2 + r; if (n.side === 'slot') return h('div.slot.serif', h('svg', { viewBox: '0 0 238 134', width: 238, height: 134 }, h('path', { d: 'M5 6Q120 3 233 6Q235 68 232 128Q118 131 6 128Q3 66 5 6Z', fill: 'none', stroke: '#7A5430', 'stroke-width': 2.2, 'stroke-dasharray': '11 8', 'stroke-linecap': 'round' })), h('span', 'Second statement'));
      const card = A.noteCard({ w: 238, h: 134, seed, color: col(s), side: n.side === 'face' ? (n.pin.kind === 'none' ? 'silent' : 'face') : 'back', sealed: n.side === 'sealed', mark: P[s].shape });
      if (n.side !== 'face') return card;
      const st = n.stamp && A.stamp(n.stamp, { h: 48 }); if (st && n.slam) st.classList.add('is-on');
      return [card, h('div.by', who(s, 19)), h('div.txt', { style: r ? { left: '17px' } : null }, textOf(n.pin)), st];
    });
  }
  const threadEls = new Map(); let tagsUsed = new Map();
  function drawThreads(list, show, newest) { // newest: while the threads arrive, the older ones fade, so that everybody can follow the one being read
    if (!show) list = [];
    const keep = new Set(list.map((t) => t.id)); for (const [id, g] of threadEls) if (!keep.has(id)) { g.remove(); threadEls.delete(id); tagsUsed.delete(id); }
    const spot = (id, y) => { const [r, s] = [Number(id[1]) - 1, Number(id[3])], q = L.notes[s][r]; return { x: r ? q.x + 1 : q.x + q.w - 1, y: q.y + 44 + y }; }, count = {};
    for (const t of list) for (const k of [t.a, t.b]) count[k] = 0;
    list.forEach((t) => {
      const ya = (count[t.a] = (count[t.a] || 0) + 1) * 17, yb = t.b ? (count[t.b] = (count[t.b] || 0) + 1) * 17 : 0; if (threadEls.has(t.id)) return;
      const a = spot(t.a, ya), b = t.b ? spot(t.b, yb) : { x: 96, y: 650 }; if (!t.b) a.x = L.notes[Number(t.a[3])][Number(t.a[1]) - 1].x + 12;
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, free = L.tags.map((q, i) => i).filter((i) => ![...tagsUsed.values()].includes(i)).sort((i, j) => Math.hypot(L.tags[i].x - m.x, L.tags[i].y - m.y) - Math.hypot(L.tags[j].x - m.x, L.tags[j].y - m.y));
      const same = t.b && t.a[1] === t.b[1], o = { bend: same ? (t.a[1] === '1' ? 34 + ya / 2 : -34 - ya / 2) : 0, sag: t.b ? (same ? 0 : 12) : 60 }; if (free.length) { o.label = t.label; o.tag = L.tags[free[0]]; o.tagW = 236; tagsUsed.set(t.id, free[0]); }
      const g = h('g', {}, A.redThread(a, b, o)); if (!free.length) { const c = A.mark('cross', { color: A.PAL.red, w: 30, x: m.x - 15 + o.bend / 2, y: m.y - 15 }); g.append(c); }
      threadEls.set(t.id, g); threadG.append(g);
    });
    list.forEach((t, i) => flag(threadEls.get(t.id), 'older', newest && i < list.length - 1));
  }

  // ---------- the shelf ----------
  function drawHeirs(v, mood) {
    const top = Math.max(...v.players.map((q) => q.score)), low = Math.min(...v.players.map((q) => q.score)), traps = (v.board && v.board.trapClaims) || [];
    heirs.forEach((e, i) => {
      const q = v.players[i], m = mood(i);
      put(e.frame, JSON.stringify([m.state, m.mood, m.look]), () => A.heirPortrait(i, { h: 134, color: col(i), state: m.state, mood: m.mood, look: m.look }));
      flag(e.root, 'shade', m.shade);
      const old = memo.get(e.sc); if (put(e.sc, String(q.score), () => A.lettering(String(q.score).replace('-', '-'), { size: 34, maxW: 72 })) && old != null) act(e.sc, [{ transform: 'scale(1.9)' }, { transform: 'none' }], { duration: 500 });
      put(e.crown, String(top > low && q.score === top), () => (top > low && q.score === top ? A.crown({ w: 58 }) : null));
      const mine = traps.filter((t) => t.about === i), chip = () => { // what the others say about this heir's trap
        const text = mine.length > 1 ? ['', '', 'Two', 'Three', 'Four'][Math.min(4, mine.length)] + ' stories' : `${R[mine[0].room].name}, ${v.house.hours[mine[0].hour].name}`, by = [...new Set(mine.flatMap((t) => t.seats))], rest = 40 + 21 * by.length, s = fit(text, 21, 15, 206 - rest, THIN); pen.font = `700 ${s}px ${THIN}`;
        const w = Math.ceil(pen.measureText(text).width) + rest; return [h('span.claim', { style: { width: w + 'px', fontSize: s + 'px' } }, A.chip({ w, h: 30, color: col(i) }), A.icon('trap', { w: 26, cls: 'jaws' }), h('span', text), by.map((q2) => token(P[q2], 18)))]; };
      const useChip = mine.length && ['board', 'question', 'argue', 'testimony', 'ballot'].includes(v.phase);
      put(e.st, useChip ? 'c' + JSON.stringify(mine) : 's' + m.word, () => (useChip ? chip() : h('span', { style: { fontSize: fit([].concat(m.word).join(''), 22, 16, 196, SANS) + 'px' } }, m.word)));
    });
  }

  // ---------- what is said across the roof ----------
  function say(text, o = {}) {
    const key = JSON.stringify([text, o]), sub = () => h('div.sub.serif', rich(o.sub, 24)); put(low, o.low ? o.sub : '', () => (o.low ? sub() : null));
    const made = put(banner, key, () => (text ? [cloth(text, { size: o.size || 38, maxW: o.maxW || 760, color: o.color, ink: o.ink }), o.sub && !o.low && sub()] : null));
    for (const s of book.querySelectorAll('.sub:not([data-done])')) { s.dataset.done = 1; s.prepend(A.inkBox({ w: s.offsetWidth, h: s.offsetHeight, tone: 'page', cls: 'bg' })); }
    if (!made || !text) return;
    act(banner, [{ transform: 'translateY(-130px)' }, { transform: 'translateY(6px)', offset: 0.75 }, { transform: 'none' }], { duration: o.quick ? 260 : 460 });
  }

  // ---------- whole-page scenes ----------
  const show = (key, make, o = {}) => { const on = !!key; if (on && put(scene, key, make)) { if (o.turn) act(scene, [{ opacity: 0 }, { opacity: 1 }], { duration: 450 }); } flag(scene, 'off', !on); flag(scene, 'tall', o.tall); };
  const place2 = (el, x, y) => { el.style.position = 'absolute'; el.style.left = x + 'px'; el.style.top = y + 'px'; return el; };
  const centred = (y, ...k) => h('div.p.mid', { style: { left: 0, width: '1440px', top: y + 'px' } }, ...k);

  function introScene(v) {
    const n = v.intro.card, words = n === 1 ? 'You each set one trap. The earliest kills him. His ghost finishes the walk.' : v.intro.cards[n];
    return [hall(['red', 'green', 'plum', 'red'][n]), place2(A.introCard(n + 1, { w: 1030, players: P }), 205, 8), boxed(150, 524, 1140, 158, 'page', h('div.serif', { style: { fontSize: (n === 1 ? 48 : 56) + 'px', lineHeight: 1.12, padding: '0 40px' } }, words))];
  }
  function portraitScene(v) {
    const pic = place2(A.victimPortrait(v.victim.id, { h: 590, wire: true }), 118, 62), tone2 = ['plum', 'green', 'red'][v.night - 1] || 'plum';
    pic.classList.add('is-swinging');
    return [hall(tone2), pic, h('div.p', { style: { left: '650px', top: '92px', width: '650px' } },
      A.lettering(v.night === v.nights ? 'The last night' : `Night ${v.night} of ${v.nights}`, { size: 34, color: '#FBF1D9' }), h('div', { style: { height: '22px' } }), v.victim.name.split(' ').map((t) => h('div', { style: { marginBottom: '6px' } }, letters(t, { size: 84, color: A.PAL.gold, shade: '#120C1C', maxW: 640 }))),
      h('div.serif.pale', { style: { fontSize: '46px', lineHeight: 1.14, marginTop: '16px', maxWidth: '630px' } }, v.victim.insult)), place2(cloth(v.night === 2 ? 'New tonight: secret notes and confessions' : v.news || 'Will not see the morning', { size: 34, maxW: 620, color: A.PAL.gold }), 610, 580)];
  }
  function questionScene(v) {
    const q = v.question, s = q.seat, pins = v.board ? v.board.pins.filter((k) => k.seat === s && k.kind !== 'none') : [], big = q.text.length > 62 ? 52 : 60;
    const pic = place2(A.heirPortrait(s, { h: 470, color: col(s), state: 'spot', mood: 'shock', look: [0.6, 0.3] }), 92, 118), card = place2(h('div', A.noteCard({ w: 790, h: 430, color: col(s), seed: 4 }), h('div.p.serif', { style: { left: '50px', top: '58px', width: '690px', fontSize: big + 'px', lineHeight: 1.16 } }, rich(q.text, big * 0.8)),
      h('div.p', { style: { left: '50px', bottom: '42px', width: '690px', fontSize: '27px' } }, pins.length ? ['On the board: ', ...rich(pins[0].text, 24)] : 'So far: not a word.')), 540, 104);
    return [pic, card, h('div.p.serif.pale', { style: { left: '985px', top: '566px', width: '440px', fontSize: '30px', lineHeight: 1.2, fontStyle: 'italic' } }, '“I don’t know” is an answer.', h('br'), 'Not a good one.')];
  }
  function paperScene(v) {
    const n = place2(A.newspaper({ victim: v.victim.name }), 340, 18), He = v.victim.he === 'he' ? 'he' : 'she'; n.classList.add('is-on');
    const tip = boxed(150, 536, 1140, 166, 'page', h('div', { style: { padding: '0 34px' } }, h('div.serif', { style: { fontSize: '36px', lineHeight: 1.1 } }, v.night === 1 ? 'Nobody has been told who did it. Not even the killer.' : 'Whose trap got there first? Between you, you know everything.'),
      v.night === 1 && h('div', { style: { fontSize: '25px', marginTop: '8px' } }, 'Find a trap that was in the right room at the right hour. The earliest one did it.'),
      h('div', { style: { fontSize: '25px', marginTop: '6px' } }, `Dead or alive, ${He} walks until 2am. A late sighting does not mean ${He} was still alive.`)));
    tip.classList.add('soft'); tip.style.animationDelay = calm ? '0s' : '2.6s'; return [n, tip];
  }
  const blame = (q) => (!q ? null : q.choice === 'accuse' ? { word: ['blames ', name(q.to)], to: q.to } : { word: { natural: 'says nobody', confess: 'says “It was me”', none: 'did not vote' }[q.choice] });
  function ballotScene(v, live) {
    const cards = v.replay.ballots.map((q, i) => { const card = h('div', A.ballot(q.choice, { color: col(i) }), h('div.p.mid', { style: { left: '6px', bottom: q.choice === 'accuse' ? '6px' : '2px', width: '188px', height: '32px', fontSize: '22px' } }, q.choice === 'accuse' ? who(q.to, 22) : { natural: '', confess: '', none: 'No vote' }[q.choice])), c = h('div', { style: { width: '200px', height: '130px' } }, card);
      if (live && !calm) { const env = place2(A.envelope({ w: 190, color: col(i), mark: P[i].shape }), 5, 2); c.append(env); later(950, () => env.remove()); }
      place2(c, L.heirs[i].plaque.x + 12, 566); act(c, [{ transform: `translate(${380 - L.heirs[i].plaque.x}px,-160px) scale(.4) rotate(-20deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, delay: live ? 250 : 0, easing: 'cubic-bezier(.2,.8,.3,1)' }); if (live && !calm) { card.style.visibility = 'hidden'; later(950, () => { card.style.visibility = ''; act(card, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 300 }); }); } return c; });
    const svg = h('svg.full', { viewBox: '0 0 1440 848', width: 1440, height: 848, style: 'overflow:visible' }), order = [...v.replay.ballots].sort((a, b) => (a.choice === 'confess') - (b.choice === 'confess'));
    let k = 0; for (const q of order) { const wait = 1500 + k * 1000; if (q.choice !== 'accuse' && q.choice !== 'confess') continue; k++;
      const a = { x: L.heirs[q.from].plaque.x + 112 + (q.to > q.from ? 30 : -30), y: 566 }, b = q.choice === 'accuse' ? { x: L.heirs[q.to].frame.x + 59 + (q.to > q.from ? -16 : 16) + (q.from - 1.5) * 7, y: 716 } : null;
      const add = () => { if (b) { const g = A.accuseArrow(a, b, { color: col(q.from), lift: 70 + Math.abs(q.to - q.from) * 62 }); svg.append(g); } else { const m = place2(cloth('It was me!', { size: 26, color: A.PAL.gold }), L.heirs[q.from].plaque.x - 20, 484); over.append(m); act(m, [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 300 }); } };
      if (live && !calm) later(wait, () => { add(); SND.gavel(); }); else add(); }
    return [svg, cards];
  }
  function pointScene(v) {
    const b = v.replay.beat, two = b.seats.length > 1, vic = A.victim(v.victim.id, { h: 500, ghost: true, pose: two ? 'both' : 'point', look: two ? [0, 0] : [1, 0] });
    const pic = (s, x, y) => { const e = place2(h('div', A.heirPortrait(s, { h: 440, color: col(s), state: 'spot', mood: 'smug' })), x, y); act(e, [{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 1100, easing: 'cubic-bezier(.4,0,.8,.6)' }); return e; };
    const words = two ? b.caption.replace(/\.$/, '') : b.caption, t = centred(two ? 560 : 556, letters(words, { size: two ? 82 : 128, color: A.PAL.gold, edge: '#120C1C', edgeW: 22, maxW: 1290 })); act(t, [{ transform: 'scale(1.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 1250 });
    return [place2(vic, two ? 544 : 300, 52), b.seats.map((s, i) => pic(s, two ? [84, 968][i] : 800, 66)), t];
  }
  function shakeScene(v) {
    const g = place2(h('div', A.victim(v.victim.id, { h: 480, ghost: true, look: [0, 1] })), 330, 60), tomb = place2(A.tombstone({ w: 330 }), 800, 200); if (!calm) g.classList.add('is-shaming');
    return [g, tomb, centred(528, letters('Natural causes', { size: 96, color: A.PAL.mint, edge: '#120C1C', edgeW: 20, maxW: 1200 })), centred(662, h('div.serif.pale', { style: { fontSize: '36px' } }, 'You should all be ashamed.'))];
  }
  function reason(k, v) {
    const b = { to: k.accused }, ks = v.scores.killers, them = ks.map((s) => `{p${s}}`).join(' and ');
    if (k.killer && k.accused != null && ks.includes(k.accused)) return 'Did it too. A killer’s own vote earns nothing.';
    switch (k.code) {
      case 'hidClean': return 'Did it. Nobody noticed.'; case 'hidOne': return 'Did it. One person noticed.'; case 'hidMany': return 'Did it. Badly.'; case 'ownedUp': return 'Did it, and said so.';
      case 'caught': return b && b.to != null ? `Named the killer: {p${b.to}}.` : 'Named the killer.'; case 'blamed': return b && b.to != null ? `Blamed {p${b.to}}, who is innocent.` : k.reason;
      case 'naturalWrong': return them ? `Said nobody did it. ${them} did.` : k.reason; case 'naturalRight': return 'Rightly blamed nobody.'; case 'falseConfess': return ks.length ? 'Confessed. Did not do it.' : 'Confessed. Nobody did it.'; default: return k.reason;
    }
  }
  const bills = [];
  function scoreScene(v, live) {
    if (!bills.length || bills[0].night !== v.night || !bills[0].el.isConnected) { bills.length = 0; P.forEach((p, i) => bills.push({ night: v.night, el: place2(h('div'), 20 + i * 350, 104) })); }
    P.forEach((p, i) => {
      const k = v.scores.lines.find((q) => q.seat === i), e = bills[i].el, was = memo.get(e);
      const made = put(e, k ? JSON.stringify(k) : 'back', () => {
        if (!k) return [A.noteCard({ w: 340, h: 566, side: 'back', seed: i + 1 }), place2(A.waxSeal({ w: 168, color: p.color, mark: p.shape }), 86, 199)];
        const neg = (n) => String(n).replace('-', '−'), fined = k.fine ? `${neg(k.base)} − ${-k.fine}` : neg(k.base), sum = k.times > 1 && (k.base || k.fine) ? `${k.fine ? `(${fined})` : fined} x ${k.times} = ${neg(k.points)}` : k.fine ? `${fined} = ${neg(k.points)}` : ''; // the price of framing is shown beside its sum
        return [A.noteCard({ w: 340, h: 566, color: p.color, seed: i + 1 }), h('div.p.mid', { style: { left: 0, top: '26px', width: '340px' } }, A.heirPortrait(i, { h: 176, color: p.color, state: 'calm', mood: k.points > 0 ? 'smug' : k.points < 0 ? 'wince' : 'calm' })),
          h('div.p.mid', { style: { left: 0, top: '208px', width: '340px', fontSize: fit(p.name, 32, 20, 260) + 'px' } }, who(i, 26)),
          h('div.p.mid', { style: { left: 0, top: '250px', width: '340px', height: '110px' } }, A.lettering((k.points > 0 ? '+' : '') + k.points, { size: 88, color: k.points > 0 ? '#1F6E56' : k.points < 0 ? '#6A1F6E' : A.PAL.ink })),
          h('div.p.mid', { style: { left: '18px', top: '362px', width: '304px', minHeight: '64px', fontSize: '26px', lineHeight: 1.14 } }, h('div', rich(reason(k, v), 22))),
          h('div.p.mid', { style: { left: '18px', top: '432px', width: '304px', height: '32px', fontSize: '22px', gap: '7px' } }, k.accusers.length ? ['Blamed by', ...k.accusers.map((s) => token(P[s], 26))] : 'Blamed by nobody'), sum && h('div.p.mid', { style: { left: '18px', top: '466px', width: '304px', fontSize: '22px', gap: '7px', whiteSpace: 'nowrap' } }, k.fine ? ['Framed', ...k.framed.map((s) => token(P[s], 22)), ': '] : null, sum),
          h('div.p.mid', { style: { left: 0, top: '498px', width: '340px', gap: '14px', fontSize: '26px' } }, 'Total', A.lettering(String(k.total), { size: 40 }))];
      });
      if (made && k && live && was === 'back') act(e, [{ transform: 'perspective(1400px) rotateY(90deg)' }, { transform: 'none' }], { duration: 380 });
    });
    return bills.map((b) => b.el);
  }
  function awardScene(v) {
    const a = v.final.awards[v.final.awards.length - 1]; if (!a) return [hall('red')];
    const m = place2(A.award(a.id, { h: 470 }), 150, 120); act(m, [{ transform: 'translateY(-560px) rotate(-14deg)' }, { transform: 'translateY(14px) rotate(3deg)', offset: 0.7 }, { transform: 'none' }], { duration: 800 });
    return [hall('red'), place2(A.lettering('First, some honours', { size: 32, color: '#FBF1D9' }), 680, 96), m, h('div.p', { style: { left: '680px', top: '176px', width: '690px' } }, A.lettering(a.name, { size: 82, color: A.PAL.gold, shade: '#120C1C', maxW: 600 }), h('div.serif.pale', { style: { fontSize: '38px', marginTop: '20px' } }, `${a.why}: ${a.count}`),
      h('div', { style: { display: 'flex', gap: '30px', marginTop: '38px' } }, a.seats.map((s) => h('div', { style: { textAlign: 'center' } }, A.heirPortrait(s, { h: a.seats.length > 2 ? 150 : 210, color: col(s), state: 'spot', mood: 'smug' }), h('div.pale', { style: { fontSize: fit(name(s), 30, 18, 170) + 'px', marginTop: '8px' } }, who(s, 24)))))) ];
  }
  function finalScene(v) {
    const f = v.final, cols = [0.32, 0.12, 0.12, 0.12, 0.16, 0.16], X = 790, Y = 24, W = 610, HH = 440, rh = (HH - 98) / 4; let acc = 0; const xs = cols.map((c) => { const x = 18 + acc * (W - 36); acc += c; return [x, c * (W - 36)]; });
    const cell = (c, y, hh, ...k) => h('div.ledg', { style: { left: X + xs[c][0] + 'px', top: Y + y + 'px', width: xs[c][1] + 'px', height: hh + 'px', fontSize: '25px' } }, ...k), led = place2(A.ledger({ w: W, h: HH, rows: 4, cols }), X, Y);
    const n = f.winners.length, title = n > 1 ? 'They share the house' : `${name(f.winners[0])}, heir to everything`;
    const tie = f.tieBreak === 'lies' ? (n > 1 ? 'A tie, narrowed by who told fewer lies.' : 'A tie. Fewer lies wins. The butler was counting.') : f.tieBreak === 'shared' ? 'Equal in points and equal in lies.' : null;
    return [A.fireplace({ winners: f.winners.map((s) => ({ seat: s, color: col(s) })), ghost: true }), led, ['', 'I', 'II', 'III x2', 'Total', 'Lies'].map((t, c) => cell(c, 26, 46, t)),
      f.order.map((s, r) => [cell(0, 74 + r * rh, rh, h('span', { style: { fontSize: fit(name(s), 28, 17, 140) + 'px' } }, who(s, 24))), [0, 1, 2].map((k) => cell(k + 1, 74 + r * rh, rh, h('span', { style: { fontSize: '30px' } }, v.history[k] ? String(v.history[k].points[s]).replace('-', '−') : ''))), cell(4, 74 + r * rh, rh, A.lettering(String(f.totals[s]), { size: 40, color: f.winners.includes(s) ? '#8E2F4C' : A.PAL.ink })), cell(5, 74 + r * rh, rh, h('span', { style: { fontSize: '28px' } }, f.lies[s]))]),
      h('div.p.mid', { style: { left: '60px', top: '458px', width: '740px' } }, cloth(title, { size: 30, maxW: 470, color: A.PAL.gold })), tie && h('div.p.serif.pale.mid', { style: { left: X + 'px', top: '474px', width: W + 'px', fontSize: '26px' } }, tie),
      f.awards.map((a, i) => h('div.p', { style: { left: X + 6 + i * 206 + 'px', top: '516px', width: '196px', textAlign: 'center' } }, h('div.mid', A.award(a.id, { h: 104 })), h('div.pale', { style: { fontSize: '20px', marginTop: '2px' } }, a.name), h('div.mid', { style: { gap: '6px', marginTop: '4px' } }, a.seats.map((s) => token(P[s], 24)))))];
  }

  // ---------- the traps go off ----------
  function trapAt(ids, room, o = {}) { // ids: devices. Returns drawings standing on the floor of a room
    const q = stand(room); return ids.map((d, i) => { const k = ids.length > 1 ? (i ? 62 : -62) : 0, flip = i === 1, away = o.miss ? 0 : d.from === 'side' ? (flip ? 84 : -84) : 0; const t = A.trap(d.id, { h: 142, state: o.state, flip }); return place2(t, q.x + k + away - 89, q.y - 137); });
  }
  function spring(b, live, kill) {
    const r = R[b.room], pic = place2(h('div.litroom', A.roomPicture(b.room, { crop: false, w: r.w })), r.x, r.y), sad = b.result && b.result !== 'tooLate', here = b.room === V.replay.room, fam = b.devices[0].from;
    const fired = () => trapAt(b.devices, b.room, { state: sad ? 'sad' : 'sprung', miss: sad });
    const layers = () => (sad ? [pic] : []);
    if (!live) { put(fx, 'done' + V.replay.index, () => [...layers(), ...fired()]); return; }
    put(fx, 'set' + V.replay.index, () => [...layers(), ...trapAt(b.devices, b.room, { miss: sad })]);
    later(kill ? 260 : 620, () => {
      b.devices.forEach((d, i) => later(i * 160, () => (SND[d.from] || SND.side)())); if (sad) later(620, SND.deflate);
      put(fx, 'done' + V.replay.index, () => { const t = fired(); t.forEach((e) => e.classList.add('is-springing')); const q = stand(b.room), puff = place2(A.dustPuff({ w: sad ? 150 : 270 }), q.x - (sad ? 75 : 135), q.y - (sad ? 90 : 165)); if (calm) return [...layers(), ...t]; later(fam === 'above' ? 470 : 260, () => puff.classList.add('is-on')); puff.style.opacity = 0; later(fam === 'above' ? 470 : 260, () => { puff.style.opacity = ''; }); return [...layers(), ...t, puff]; });
      if (kill) later(fam === 'above' ? 480 : 280, () => { body.style.opacity = 0; if (!calm) { cam.classList.add('is-shaking'); left.classList.remove('is-shaking'); void left.offsetWidth; left.classList.add('is-shaking'); const hat = place2(A.victimHat(V.victim.id, { w: 64 }), stand(b.room).x - 32, stand(b.room).y - 122); hat.classList.add('is-on'); fx.append(hat); } later(1300, () => tone(300, 0.12, { type: 'triangle', slide: 190, volume: 0.14 })); });
      else if (here && b.result === 'tooLate') SND.ghost(1.2);
    });
  }
  function drawWrecks(v) {
    const rp = v.replay, live = rp && ['trap', 'kill'].includes(rp.beat.type), list = rp && !['truth', 'stamp', 'rest'].includes(rp.beat.type) ? (live ? rp.sprung.slice(0, -1) : rp.sprung) : [];
    put(wrecks, JSON.stringify(list.map((s) => [s.hour, s.room])), () => list.map((s) => trapAt(s.devices, s.room, { state: s.result === 'kill' || s.result === 'tooLate' ? 'sprung' : 'sad', miss: s.result !== 'kill' && s.result !== 'tooLate' }).map((e) => { e.style.opacity = 0.9; return e; })));
  }
  function drawChron(v, on) { // the right page during the walk: the hour, and what every trap did
    flag(chron, 'off', !on); if (!on) return; const rp = v.replay, b = rp.beat, known = rp.killers != null, H = v.house.hours[rp.hour];
    if (!chron.firstChild) chron.append(h('div'), h('div'));
    const [a, list] = chron.children, moving = b.type === 'walk';
    const ghostly = rp.ghost && !['kill', 'natural'].includes(b.type); put(a, rp.hour + rp.room + ghostly, () => { const w = A.lettering(H.name, { size: 50, color: '#7E2F48', maxW: 330 }), r = A.lettering(rp.hour ? 'The ' + R[rp.room].name : 'The Dining Hall', { size: 28, maxW: 330 }); if (moving && !calm) act(r, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: rp.ghost ? 1700 : 2900 }); return [place2(A.clockFace(H.name, { w: 112 }), 4, 6), place2(w, 134, 4), place2(r, 134, 68), ghostly && place2(h('div.serif', { style: { fontSize: '25px', color: '#1F6E56' } }, 'as a ghost'), 136, 103)]; });
    const rows = rp.sprung.map((s, i) => ({ ...s, i, hide: s.result === 'kill' && !known }));
    for (const s of rows) { let e = list.children[s.i]; const isNew = !e || e.classList.contains('slot'); if (isNew) { const was = e; e = place2(h('div.row'), 0, 134 + s.i * 109); if (was) was.replaceWith(e); else list.append(e); }
      put(e, s.result + s.hide + s.seats, () => [A.noteCard({ w: 478, h: 104, pin: false, seed: s.i + 3, color: s.hide || s.seats.length > 1 ? A.PAL.brass : col(s.seats[0]) }), place2(A.trap(s.devices[0].id, { h: 82, state: s.result === 'kill' || s.result === 'tooLate' ? 'sprung' : 'set' }), 14, 13),
        h('div.what', s.hide ? h('span.who', 'Whose was it?') : s.seats.map((q, j) => [j ? ' and ' : '', who(q, 22)]), h('small', `${R[s.room].name}, ${v.house.hours[s.hour].name}`)), place2(A.lettering(s.result === 'kill' ? `Got ${v.victim.him}!` : RESULT[s.result], { size: 21, color: s.result === 'kill' ? '#8E2F4C' : '#5A3A50', weight: 21 }), 132, 70)]);
      if (isNew) act(e, [{ transform: 'translateX(520px) rotate(6deg)' }, { transform: 'none' }], { duration: 420, delay: 900 }); }
    const left4 = 4 - rows.reduce((n, s) => n + s.devices.length, 0), slots = [...list.children].slice(rows.length); // traps that have not gone off yet
    slots.forEach((e) => e.remove());
    for (let i = 0; i < left4; i++) list.append(place2(h('div.row.slot.serif', h('svg', { viewBox: '0 0 478 104', width: 478, height: 104 }, h('path', { d: 'M6 7Q240 3 471 7Q475 52 471 97Q240 101 7 97Q3 50 6 7Z', fill: 'none', stroke: '#7A5430', 'stroke-width': 2.2, 'stroke-dasharray': '11 8', 'stroke-linecap': 'round' })), place2(A.icon('trap', { w: 58 }), 34, 22), h('span', 'Somebody’s trap, still set')), 0, 134 + (rows.length + i) * 109));
  }

  // ---------- one render ----------
  let hum = null, chat = 0;
  const setSky = (day) => { if (day && !dawn.el) { dawn.el = A.bookSpread({ sky: 'dawn' }); dawn.el.style.cssText += ';position:absolute;left:0;top:0'; dawn.el.classList.add('fade', 'off'); spread.append(dawn.el); } if (dawn.el) { void dawn.el.getBoundingClientRect(); flag(dawn.el, 'off', !day); } };
  function render(v, info) {
    V = v; const ev = {}; for (const e of info.events || []) (ev[e.name] = ev[e.name] || []).push(e.data || {});
    const rp = v.replay, b = v.board, beat = rp && rp.beat, type = beat && beat.type, ph = v.phase;
    const key = [ph, v.night, v.round, v.step, v.intro && v.intro.card, rp && rp.index, b && b.threads.length, v.final && v.final.awards.length].join('|'), enter = key !== last, live = enter && (info.events || []).length > 0 && !calm;
    if (enter) { drop(); last = key; stop(); chat = 0; clearInterval(hum); hum = null; over.replaceChildren(); fx.dataset.k = ''; if (!['trap', 'kill'].includes(type)) put(fx, '', null); body.style.opacity = ''; }
    if (info.paused !== paused) { paused = !!info.paused; jobs.forEach((j) => { if (paused) { clearTimeout(j.id); j.left -= performance.now() - j.at; } else arm(j); }); root.getAnimations({ subtree: true }).forEach((a) => (paused ? a.pause() : a.playState === 'paused' && a.play())); }
    const walking = rp && !['ballots', 'truth', 'stamp', 'rest'].includes(type), told = rp && ['truth', 'stamp', 'rest'].includes(type);

    // The house and its light
    put(house, String(v.house.plan), () => A.mansion({ closed: v.house.doors.filter((d) => !d.open).map((d) => A.doorKey(d.a, d.b)) })) && signs.replaceChildren(...house.querySelectorAll('[data-plate]')); // the name plates hang in front of the threads
    const m = house.firstChild, lit = new Map(A.ROOM_IDS.map((id) => [id, 'moon']));
    if (ph === 'morning' || walking || told) A.ROOM_IDS.forEach((id) => lit.set(id, 'full')); else if (b) { lit.set('dining', 'full'); b.claims.forEach((c) => lit.set(c.room, 'candle')); } else lit.set('dining', 'candle');
    if (told && rp.route) rp.route.forEach((id) => lit.set(id, 'candle'));
    const lk = [...lit].join(); if (house.dataset.lit !== lk) { house.dataset.lit = lk; lit.forEach((q, id) => A.lightRoom(m, id, q)); }
    setSky(ph === 'morning'); wet.hidden = ph === 'morning' || walking;
    if (enter && ph === 'nightIntro' && v.step === 'doors') v.house.doors.filter((d) => d.open).forEach((d, i) => { const g = m.querySelector(`[data-door="${A.doorKey(d.a, d.b)}"]`); if (!g) return; g.classList.remove('is-doorlit'); later(500 + i * 380, () => { g.classList.add('is-doorlit'); pluck(294 * Math.pow(2, [0, 2, 3, 5, 7, 8, 10, 12, 14, 15][i] / 12)); }); });

    // The relative
    const inDining = ['nightIntro', 'setTrap'].includes(ph) || (rp && ['ballots', 'dark'].includes(type));
    if (inDining && type !== 'ballots') { shape({ id: v.victim.id, look: [0, 0.5] }); if (enter) moveTo(stand('dining')); }
    else if (type === 'walk') { if (enter) { if (live) { const g = beat.ghost; walk(beat.from, beat.to, g ? 300 : 1050, g ? 1300 : 1900, v, g); if (!g) SND.bells(v.house.hours[beat.hour].strikes); later(g ? 300 : 1050, () => { if (g) SND.ghost(1.2); else SND.tiptoe(beat.hour, 1.9, 0); }); } else { shape({ id: v.victim.id, ghost: beat.ghost }); moveTo(stand(beat.to)); } } }
    else if (walking) { const dead = rp.ghost && !['kill', 'natural'].includes(type); shape(type === 'natural' ? { none: 1 } : type === 'shake' || type === 'point' ? { id: v.victim.id, ghost: true } : { id: v.victim.id, ghost: dead, look: type === 'freeze' ? [0, -1] : [0, 0] }); if (enter) { moveTo(stand(rp.room)); if (type === 'kill' && !live) body.style.opacity = 0; } }
    else shape({ none: 1 });
    flag(darkA, 'on', walking); flag(darkA, 'low', type === 'freeze');
    const close = !calm && ['freeze', 'kill'].includes(type); cam.classList.toggle('slow', type === 'freeze'); if (enter) { if (close) cam.style.transformOrigin = `${place.x}px ${place.y - 60}px`; cam.style.transform = close ? 'scale(1.16)' : ''; }

    // The board
    const claims = b && !rp && ph !== 'scores' ? [start, ...b.claims] : [], fresh = live && (v.step === 'trail' || type === 'truth');
    if (told && rp.route) { const at = drawSpots(rp.route.map((room, hour) => ({ room, hour, seats: [] })), true, fresh); const links = rp.route.slice(1).map((room, i) => ({ kind: 'door', from: { hour: i, room: rp.route[i] }, to: { hour: i + 1, room } })); drawTrail(links, at, 'true' + v.night, fresh, fresh); }
    else { const at = drawSpots(claims, false, fresh); drawTrail(claims.length ? b.trail : [], at, claims.length ? JSON.stringify(b.trail) : '', fresh, fresh); }
    drawWrecks(v); if (enter || type !== 'walk') { const onWay = live && type === 'walk'; drawHours(v, onWay); if (onWay) later(beat.ghost ? 1650 : 2950, () => drawHours(v)); }
    const hv = v.victim; put(head, hv ? [hv.id, v.night, ph === 'nightIntro' || ph === 'setTrap'].join() : '', () => (hv ? [A.victimPortrait(hv.id, { h: 104, state: ph === 'nightIntro' || ph === 'setTrap' ? 'ok' : 'dead' }), place2(A.lettering(`Night ${v.night} of ${v.nights}${v.double ? ': all points double' : ''}`, { size: 19, color: '#7E2F48', maxW: 384 }), 94, 2), h('div.habit', { style: { fontSize: (v.habit.text.length > 74 ? 21 : v.habit.text.length > 56 ? 23 : 25) + 'px' } }, rich(v.habit.text))] : null));
    flag(notesEl, 'off', !(b || ph === 'testimony') || walking || ph === 'question' || ph === 'scores'); flag(chron, 'x', false);
    const onNotes = b || ph === 'testimony', hot = new Set();
    if (ph === 'board' && v.step === 'threads' && b.threads.length) { const t = b.threads[b.threads.length - 1]; hot.add(t.a); if (t.b) hot.add(t.b); } if (type === 'stamp') hot.add(beat.pin);
    if (onNotes) notes.forEach((row, s) => row.forEach((el, r) => {
      const id = `r${r + 1}s${s}`, pin = b && b.pins.find((k) => k.id === id), st = rp && rp.stamps.find((k) => k.pin === id), writing = ph === 'testimony' && v.round === r + 1, n = { seat: s, round: r + 1, pin, stamp: st && st.verdict, slam: type === 'stamp' && beat.pin === id, side: pin ? 'face' : !writing ? 'slot' : v.players[s].done ? 'sealed' : 'back' }; flag(el, 'hot', hot.has(id));
      if (pin && live && v.step === 'flip' && b.fresh === r + 1) { act(el, [{ transform: 'none' }, { transform: 'rotate(-1.5deg)' }, { transform: 'rotate(1.5deg)' }, { transform: 'none' }], { duration: 300 }); later(450, () => { act(el, [{ transform: 'perspective(900px) rotateY(0)' }, { transform: 'perspective(900px) rotateY(90deg)' }], { duration: 200, easing: 'ease-in' }); }); later(650, () => { drawNote(el, n); act(el, [{ transform: 'perspective(900px) rotateY(-90deg)' }, { transform: 'none' }], { duration: 230 }); }); }
      else { const was = memo.get(el); if (drawNote(el, n) && n.side === 'sealed' && was) { const w = el.querySelector('svg'); act(w, [{ transform: 'scale(1.12) rotate(2deg)' }, { transform: 'none' }], { duration: 260 }); } }
    }));
    flag(notesEl, 'picking', hot.size); flag(threadG, 'off', ph === 'question'); drawThreads((b && b.threads) || [], b && !rp && ph !== 'scores', ph === 'board' && v.step === 'threads');
    drawChron(v, walking);

    // The empty right page tells a new player what to do
    const pl = ph === 'nightIntro' ? 'habit' : ph === 'setTrap' ? 'set' : ''; flag(plate, 'off', !pl);
    if (pl) put(plate, pl + v.night, () => (pl === 'habit' ? [h('div', { style: { height: '34px' } }), h('div.mid', A.lettering('One thing is certain', { size: 38, color: '#7E2F48', maxW: 460 })), h('div.mid', { style: { margin: '14px 0 20px' } }, A.flourish()), h('div.serif', { style: { fontSize: '46px', lineHeight: 1.16, padding: '0 14px' } }, rich(v.habit.text)), h('div', { style: { marginTop: '44px', fontSize: '26px' } }, 'Doors and ladders that glow are open.')]
      : [h('div', { style: { height: '12px' } }), h('div.mid', A.lettering('Set your traps', { size: 46, color: '#7E2F48', maxW: 460 })), h('div.serif', { style: { fontSize: '28px', lineHeight: 1.12, margin: '4px 10px 8px' } }, `One room, one hour. The earliest trap to catch ${hv.him} kills ${hv.him}.`),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '4px 4px', justifyItems: 'center', padding: '0 8px 0 14px' } }, A.TRAP_IDS.map((t) => h('div.ware', A.trap(t, { w: 118 }), h('span', A.TRAP_INFO[t].name.replace(/^The /, '').replace(/ (?=\S+$)/, '\n'))))), h('div.mid', { style: { margin: '8px 0 6px' } }, A.flourish()), h('div.serif', { style: { fontSize: '28px', fontStyle: 'italic', lineHeight: 1.14 } }, `Kill ${hv.him} and get away with it:`, h('br'), v.double ? 'ten points tonight.' : 'five points.')]));

    // Dimming and whole-page scenes
    dim.style.opacity = { question: 0.84, scores: 0.86, morning: 0.45 }[ph] || { ballots: 0.6, point: 0.94, shake: 0.94 }[type] || 0;
    if (ph === 'intro') show('intro' + v.intro.card, () => introScene(v), { turn: true });
    else if (ph === 'nightIntro' && v.step === 'portrait') show('por' + v.night, () => portraitScene(v), { turn: true });
    else if (ph === 'question') show('q' + v.night, () => questionScene(v), { turn: true });
    else if (ph === 'morning') show('m' + v.night, () => paperScene(v));
    else if (ph === 'scores') { show('s' + v.night, () => [centred(0, cloth(v.double ? 'Everything counts double' : 'What that earned you', { size: 38, maxW: 900 })), scoreScene(v, false)]); scoreScene(v, live); }
    else if (ph === 'awards') show('a' + v.final.awards.length, () => awardScene(v), { turn: true });
    else if (ph === 'final') show('final', () => finalScene(v), { turn: true, tall: true });
    else if (type === 'point') show('pt' + v.night, () => pointScene(v)); else if (type === 'shake') show('sh' + v.night, () => shakeScene(v)); else show('');
    shelf.hidden = heirsEl.hidden = ph === 'final';
    if (enter && type === 'ballots') over.append(...ballotScene(v, live).flat());
    if (ph === 'ballot') { const n = v.players.filter((q) => q.done).length; let bx = over.querySelector('.bx'); if (!bx) { bx = place2(h('div.bx'), 352, 460); over.append(bx); if (live) act(bx, [{ transform: 'translateY(-560px)' }, { transform: 'translateY(8px)', offset: 0.8 }, { transform: 'none' }], { duration: 650, easing: 'ease-in' }); } put(bx, 'b' + n, () => A.ballotBox({ in: n, w: 210 })); }
    if (type === 'natural' && enter) { const q = stand(rp.room), c = place2(A.armchair({ sitter: hv.id, w: 132 }), q.x - 66, q.y - 126); if (!calm) c.classList.add('is-laughing'); put(fx, 'chair', () => c); }

    // The words across the roof
    const him = hv && hv.him;
    if (ph === 'testimony') say(v.round === 1 ? 'Pin up one statement each' : 'One more statement each', v.round === 1 ? { sub: 'True, or a shameless lie.', low: 1 } : { sub: `A false trap on an innocent costs you ${v.double ? 2 : 1}, if someone else blames them.`, low: 1 });
    else if (ph === 'setTrap') say(`${hv.name} is still at the pudding`, { size: 32 });
    else if (ph === 'nightIntro') say(v.step === 'doors' ? 'One door every hour' : '');
    else if (ph === 'board') { const t = b.threads[b.threads.length - 1]; if (v.step === 'flip') say('Read yours out loud'); else if (v.step === 'trail') say('If nobody lied, this was the walk', { size: 34 }); else if (v.step === 'threads' && t) say(t.label, { size: 42, ink: '#B01E2A', color: '#FFF3E0', quick: 1, low: 1, sub: (t.label === 'NO WAY THROUGH' && still(b, t) ? 'One door every hour. Nobody can stay in a room.' : LABELS[t.label]).replace('{He}', hv.he === 'he' ? 'He' : 'She') }); else if (v.step === 'banner') say('These cannot all be true', { size: 46, ink: '#B01E2A', color: '#FFF3E0' }); else say(b.threads.length || b.clash ? 'Somebody here is lying' : 'It all fits. How suspicious.'); }
    else if (ph === 'argue') { const words = CHAT[v.round === 2 ? 1 : 0]; if (enter) { say(words[0], { size: 42 }); const next = () => { chat++; say(words[chat % words.length], { size: chat % words.length ? 32 : 42 }); later(16000, next); }; later(20000, next); } }
    else if (ph === 'ballot') say(`Who killed ${him}? Vote in secret.`, { low: 1, sub: 'Two traps, same room, same hour? Then both did it.' });
    else if (rp) {
      if (type === 'walk') { const n = v.house.hours[beat.hour].name; if (live) { say(n, { size: 46 }); later(beat.ghost ? 1650 : 2950, () => say(`${n}. The ${R[beat.to].name}.`, { size: 40, quick: 1 })); } else if (enter) say(`${n}. The ${R[beat.to].name}.`, { size: 40 }); }
      else if (type === 'trap') { const i = v.line.indexOf('. '), a = v.line.slice(0, i), z = v.line.slice(i + 2); if (live) { if (enter) { say(''); later(1050, () => say(a, { size: 46, sub: z, quick: 1 })); } } else if (enter) say(a, { size: 46, sub: z }); }
      else if (type === 'kill') { if (live) { say(''); later(1100, () => say(v.line, { size: 46, quick: 1 })); } else if (enter) say(v.line, { size: 46 }); }
      else if (type === 'natural') say('Not one trap caught ' + him, { size: 38, sub: v.line.replace(' counts four wrecked traps,', '') });
      else if (type === 'rest') say('Well. Now you know.', { low: 1, sub: 'A wrong guess counts as a lie. So does saying nothing.' });
      else say({ ballots: 'The votes are opened', dark: 'Lights out. Back to 9pm.', rise: `${hv.he} would like a word`, truth: 'The true walk', stamp: 'And who told the truth?'}[type] || '');
    } else say('');

    // Sealed notes sent tonight, the extra time, the candle
    const mail = ['board', 'question', 'argue', 'testimony', 'ballot'].includes(ph) ? v.notes : []; put(post, JSON.stringify(mail), () => mail.map((n, i) => { const e = h('div.post', { style: { left: 34 + i * 158 + 'px' } }, A.envelope({ w: 58, color: col(n.from), mark: P[n.from].shape }), token(P[n.from], 26), 'to', token(P[n.to], 26)); return e; }));
    moreB.hidden = v.moreTime !== true; burn(info.timer);
    flag(candle, 'off', !['setTrap', 'testimony', 'argue', 'question', 'ballot'].includes(ph));

    // The heirs
    const early = ph === 'morning' && live; if (ph === 'morning' && enter && live) { seen.shock = true; later(4200, () => { seen.shock = false; drawHeirs(V, mood); }); } else if (enter) seen.shock = false;
    const dir = (i, x, y = -1) => [Math.max(-1, Math.min(1, (x - (83 + i * 350)) / 420)), y];
    function mood(i) {
      const q = V.players[i], d = q.done, w = (a, z) => (d ? z : a);
      if (rp) { const own = blame(rp.ballots[i]), bw = own ? own.word : '', trapped = type === 'trap' && beat.seats.includes(i), look = walking ? dir(i, place.x) : [0, -0.6];
        if (type === 'ballots') return { state: 'calm', word: '', look: [0, -1] }; if (type === 'point') return beat.seats.includes(i) ? { state: 'spot', mood: 'smug', word: 'the killer', look: [0, 0] } : { state: 'shock', word: bw, look: dir(i, L.heirs[beat.seats[0]].frame.x + 60, 0) };
        if (['kill', 'rise', 'freeze', 'natural'].includes(type)) return { state: 'shock', word: bw, look }; if (type === 'shake') return { state: 'wince', word: bw, look: [0, 1] }; if (trapped) return { state: 'wince', word: bw, look };
        if (type === 'stamp' && beat.seat === i) return { state: 'spot', mood: beat.verdict === 'LIE' ? 'shock' : 'smug', word: beat.framed != null ? `framed ${name(beat.framed)}` : beat.verdict === 'LIE' ? 'lied' : 'told the truth', look: [0, 0] };
        return { state: 'calm', word: bw, look }; }
      switch (ph) {
        case 'question': return V.question.seat === i ? { state: 'spot', mood: 'shock', word: 'on the spot', look: [0, -0.4] } : { state: 'calm', mood: 'sly', word: '', look: dir(i, 83 + V.question.seat * 350, 0), shade: true };
        case 'setTrap': return { state: w('need', 'ready'), word: w('plotting', 'trap set') }; case 'testimony': return { state: w('need', 'ready'), word: w('writing', 'pinned') }; case 'ballot': return { state: w('need', 'ready'), word: w('voting', 'voted') };
        case 'morning': return seen.shock ? { state: 'shock', word: 'how sad', look: [0, -1] } : { state: w('need', 'ready'), word: w('reading', 'ready') };
        case 'argue': return { state: w('calm', 'ready'), mood: d ? null : ['calm', 'sly', 'smug', 'calm'][i], word: w('talking', 'done talking') };
        case 'intro': return { state: w('calm', 'ready'), word: w('', 'skip') }; case 'scores': { const k = V.scores.lines.find((z) => z.seat === i), on = V.step === 'ready'; return { state: on ? w('need', 'ready') : 'calm', mood: k ? (k.points > 0 ? 'smug' : k.points < 0 ? 'wince' : 'calm') : null, word: on ? w('counting', 'ready') : '' }; }
        default: return { state: 'calm', word: '' };
      }
    }
    if (early) seen.shock = enter ? true : seen.shock; drawHeirs(v, mood);

    // Sounds and flights that belong to one moment
    if (!live && !(info.events || []).length) return;
    if (ev.introCard) SND.page(); if (ev.night) { SND.organ(); } if (ev.setTrap && !paused) { SND.rainy(); } if (ph === 'setTrap' && !hum) hum = setInterval(() => { if (!paused) SND.rainy(); }, 3200);
    for (const e of ev.lock || []) { SND.rustle(); if (ph === 'ballot') { const f = L.heirs[e.seat].frame, el = place2(h('div', A.envelope({ w: 104, color: col(e.seat), mark: P[e.seat].shape })), 396, 380); flights.append(el); const a = act(el, [{ transform: `translate(${f.x - 390}px,${f.y - 380}px) scale(.8)` }, { transform: 'translate(0,-150px) rotate(-14deg)', offset: 0.65 }, { transform: 'translate(6px,76px) scale(.5,.12)', opacity: 0.6 }], { duration: 950, easing: 'ease-in-out' }); if (a) { a.onfinish = () => { el.remove(); SND.gavel(); }; } else el.remove(); } }
    for (const e of ev.ready || []) if (e.on) api.sound('tap');
    if (ev.morning) { SND.scream(); later(950, SND.thump); } if (ev.testimony) SND.page(); if (ev.flip) { SND.drum(); later(650, () => SND.flip(4)); }
    if (ev.thread) SND.sour(); if (ev.groupClash) { SND.sour(); later(300, SND.sour); } if (ev.question) { SND.drum(); later(800, SND.thump); } if (ev.argue) api.sound('bell'); if (ev.moreTime) api.sound('good');
    for (const e of ev.note || []) { SND.whoosh(); later(1250, SND.thump); const a = L.heirs[e.from].frame, z = L.heirs[e.to].frame, el = place2(h('div', A.envelope({ w: 170, color: col(e.from), mark: P[e.from].shape })), 0, 0); flights.append(el); const go2 = act(el, [{ transform: `translate(${a.x}px,${a.y}px) scale(.5)` }, { transform: `translate(${(a.x + z.x) / 2 - 20}px,430px) rotate(${z.x > a.x ? 10 : -10}deg) scale(1.25)`, offset: 0.5 }, { transform: `translate(${z.x}px,${z.y}px) scale(.45)` }], { duration: 1700, easing: 'ease-in-out' }); if (go2) go2.onfinish = () => el.remove(); else el.remove();
      say(`${name(e.from)} sent ${name(e.to)} a secret`, { size: 34 }); if (ph === 'argue') later(5200, () => say(CHAT[v.round === 2 ? 1 : 0][0], { size: 42 })); }
    if (ev.ballot) later(560, SND.thump); if (!enter) return;
    if (type === 'ballots') { SND.flip(4); } if (type === 'dark') { noise(0.5, { freq: 900, slide: 200, volume: 0.1 }); tone(65, 2.4, { type: 'sine', volume: 0.12 }); }
    if (type === 'trap') spring(beat, live, false); if (type === 'kill') spring(beat, live, true);
    if (type === 'rise') { SND.ghost(3); act(body, [{ transform: 'translateY(60px) scale(.6)', opacity: 0 }, { transform: 'translateY(-26px)', opacity: 1, offset: 0.55 }, { transform: 'none' }], { duration: 1900 }); [0, 1, 2, 3].forEach((i) => later(1500 + i * 430, () => { const s = body.firstChild; if (s) A.lookAt(s, dir(0, 0)[0] * 0 + (i - 1.2) / 1.8, 1); })); }
    if (type === 'point') { SND.drum(); later(1150, () => { SND.thump(); SND.ta(); }); } if (type === 'natural') SND.chuckle(); if (type === 'shake') SND.ghost(2.4);
    if (type === 'stamp') { SND.thump(); later(170, () => (beat.verdict === 'LIE' ? SND.deflate() : [523, 659].forEach((f, i) => pluck(f, i * 0.09)))); }
    if (ev.scoreLine) { SND.flip(1); const p = ev.scoreLine[ev.scoreLine.length - 1].points; later(250, () => (p > 0 ? [523, 659, 784].forEach((f, i) => pluck(f, i * 0.08)) : p < 0 ? SND.deflate() : SND.thump())); }
    if (ev.award) { SND.ta(); } if (ev.final) SND.organ();
  }
  // Traps and kills may arrive on a reload without events: draw them standing still
  const safe = (v, info) => { render(v, info); const t = v.replay && v.replay.beat.type; if ((t === 'trap' || t === 'kill') && !fx.firstChild) spring(v.replay.beat, false, t === 'kill'); };

  // The candle in the fold burns down with the clock
  let whole = 0, stub = -1;
  function burn(t) { if (t) whole = Math.max(t.dur || 0, t.left || 0); tick(); }
  function tick() { const l = api.timeLeft(); if (l == null || !whole) return; const k = Math.max(0, Math.min(1, Math.round(l / whole * 24) / 24)); if (k === stub) return; stub = k; candle.replaceChildren(A.timerCandle({ left: k, h: 178 })); }
  const beatT = setInterval(tick, 500);
  return { render: safe, destroy() { drop(); clearInterval(hum); clearInterval(beatT); ro.disconnect(); root.getAnimations({ subtree: true }).forEach((a) => a.cancel()); } };
}
