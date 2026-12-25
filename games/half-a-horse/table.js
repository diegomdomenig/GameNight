// Half a Horse, the shared table: a Victorian toy theatre in cut paper.
// Every drawing comes from art.js. This file decides where the paper goes, when it moves and what it sounds like.
import * as A from './art.js';

const W = 1440, H = 848;
const UNIT = { x: (i) => 48 + 226 * i, y: 168, size: 213 };
const PLAQUE_X = [12, 314, 830, 1132], PLAQUE_Y = 664, APRON = (s) => 90 + 318 * s;
const FEET = 692;

export function mount(root, api) {
  const { h, tone, noise, sound } = api, calm = !!api.reducedMotion;
  let P = api.players, paused = false, dead = false, last = null, lastKey = null, busy = null, chain = Promise.resolve(), timer = null;
  let set = null, back = '', shown = [0, 0, 0, 0], stage = null, ladder = null;

  // ------------------------------------------------------------ the building
  const elBack = h('div.back'), act = h('div.box.act'), front = h('div.front'), hud = h('div.box.hud'), veil = h('div.veil');
  const curtains = A.curtains({}), house = A.proscenium({});
  for (const s of [curtains, house]) s.setAttribute('preserveAspectRatio', 'none');
  front.append(curtains, house);
  root.append(h('style', A.artCSS), h('div.theatre', elBack, act, front, veil, hud));
  function fit() {
    const w = root.clientWidth || W, hh = root.clientHeight || H, kx = Math.min(w / W, hh / H), ky = Math.min(hh / H, kx * 1.07), x = (w - W * kx) / 2, y = (hh - H * ky) / 2;
    for (const b of [act, hud]) b.style.transform = `translate(${x}px,${y}px) scale(${kx},${ky})`;
    for (const b of [elBack, front]) { b.style.top = y + 'px'; b.style.height = H * ky + 'px'; }
  }
  const eyes = new ResizeObserver(fit); eyes.observe(root); fit();

  // ------------------------------------------------------------ time. A run is one stretch of theatre; hurrying it finishes it at once
  const nap = (run, ms) => new Promise((ok) => {
    let left = ms * run.k; if (run.hurry || dead || left <= 0) return ok();
    let t = performance.now(); const id = setInterval(() => { const n = performance.now(); if (!paused) left -= n - t; t = n; if (left <= 0 || run.hurry || dead) { clearInterval(id); ok(); } }, 20);
  });
  const quick = () => !busy || busy.hurry || busy.instant;
  const ears = (fn) => { if (!quick()) fn(); };
  const anim = (el, frames, ms, o = {}) => { if (!el || quick()) return null; if (calm) { if (o.fade === false) return null; return el.animate([{ opacity: o.leave ? 1 : 0 }, { opacity: o.leave ? 0 : 1 }], { duration: 200, fill: o.leave ? 'forwards' : 'none' }); }
    return el.animate(frames, { duration: Math.max(60, ms * Math.max(0.35, busy.k)), easing: o.ease || 'cubic-bezier(.2,.8,.3,1)', fill: o.fill || 'none', delay: (o.delay || 0) * busy.k }); };

  // ------------------------------------------------------------ paper on the table. put() adds, moves or redraws a piece; sweep() clears the rest
  const pieces = new Map(); let pass = null;
  const COMES = {
    drop: [[{ transform: 'translateY(-720px) rotate(0)' }, { transform: 'translateY(12px) rotate(.6deg)', offset: 0.62 }, { transform: 'translateY(-5px) rotate(-.8deg)', offset: 0.82 }, { transform: 'none' }], 720],
    left: [[{ transform: 'translateX(-900px) rotate(-3deg)' }, { transform: 'translateX(10px) rotate(1.6deg)', offset: 0.75 }, { transform: 'none' }], 640],
    right: [[{ transform: 'translateX(900px) rotate(3deg)' }, { transform: 'translateX(-10px) rotate(-1.6deg)', offset: 0.75 }, { transform: 'none' }], 640],
    rise: [[{ transform: 'translateY(340px)' }, { transform: 'translateY(-8px)', offset: 0.75 }, { transform: 'none' }], 560],
    pop: [[{ transform: 'scale(0) rotate(-20deg)' }, { transform: 'scale(1.18) rotate(5deg)', offset: 0.65 }, { transform: 'none' }], 380],
    fade: [[{ opacity: 0 }, { opacity: 1 }], 260],
    flip: [[{ transform: 'perspective(900px) rotateX(88deg)' }, { transform: 'perspective(900px) rotateX(-12deg)', offset: 0.7 }, { transform: 'none' }], 360],
    nudge: [[{ transform: 'none' }, { transform: 'scale(1.07)', offset: 0.35 }, { transform: 'none' }], 300],
    swing: [[{ transform: 'rotate(0)' }, { transform: 'rotate(2.6deg)', offset: 0.3 }, { transform: 'rotate(-1.6deg)', offset: 0.65 }, { transform: 'none' }], 800],
  };
  const GOES = { up: { transform: 'translateY(-760px)' }, down: { transform: 'translateY(420px)' }, fade: { opacity: 0 }, left: { transform: 'translateX(-1100px)' }, right: { transform: 'translateX(1100px)' } };
  function put(key, sig, make, o = {}) {
    let p = pieces.get(key); if (pass) pass.add(key);
    if (!p) {
      const inner = h('div.in'), el = h('div.piece', { class: o.cls, style: { zIndex: o.z || 1 } }, inner); p = { el, inner, sig: null };
      pieces.set(key, p); (o.on || hud).append(el); p.sig = sig; inner.append(make());
      el.style.left = o.x + 'px'; el.style.top = o.y + 'px'; if (o.origin) inner.style.transformOrigin = o.origin;
      const c = COMES[o.enter || 'fade']; anim(inner, c[0], c[1], { delay: o.delay });
    } else {
      el: { p.el.style.left = o.x + 'px'; p.el.style.top = o.y + 'px'; }
      if (p.sig !== sig) { p.sig = sig; p.inner.replaceChildren(make()); const c = COMES[o.change || 'nudge']; if (o.change !== 'none') anim(p.inner, c[0], c[1]); }
    }
    p.exit = o.exit || p.exit; return p;
  }
  function drop(key, how) {
    const p = pieces.get(key); if (!p) return; pieces.delete(key);
    const a = anim(p.el, [{}, GOES[how || p.exit || 'fade']], 340, { ease: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards', leave: true });
    if (a) a.finished.then(() => p.el.remove(), () => p.el.remove()); else p.el.remove();
  }
  const sweep = (fn) => { pass = new Set(); fn(); const keep = pass; pass = null; for (const k of [...pieces.keys()]) if (!keep.has(k) && k !== 'prompter') drop(k); };

  // ------------------------------------------------------------ words
  const nm = (s) => (P[s] && P[s].name) || '', who = (s) => ({ seat: s, name: nm(s) });
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  const names = (seats) => list([...new Set(seats)].map(nm));
  const aBeast = (n) => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n;
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const put1 = (key, o, at) => put(key, JSON.stringify(o), () => A.sign(o), at);

  // ------------------------------------------------------------ sounds
  const clap = (n, vol = 0.1) => { for (let i = 0; i < n; i++) noise(0.05 + Math.random() * 0.04, { freq: 1100 + Math.random() * 1500, volume: vol * (0.4 + Math.random() * 0.6), delay: Math.random() * n * 0.024, q: 0.8 }); };
  const S = {
    curtain: () => noise(0.7, { freq: 380, slide: 1100, volume: 0.12, q: 0.6 }), rope: () => { noise(0.22, { freq: 900, slide: 300, volume: 0.12 }); tone(140, 0.14, { type: 'sine', slide: 80, volume: 0.25, delay: 0.3 }); },
    paper: () => noise(0.12, { freq: 2600, slide: 900, volume: 0.2 }), latch: () => { tone(190, 0.05, { type: 'square', volume: 0.09 }); noise(0.05, { freq: 700, volume: 0.3, delay: 0.05 }); tone(120, 0.09, { type: 'sine', volume: 0.3, delay: 0.06 }); },
    pluck: (i) => tone(247 * 2 ** (i * 2 / 12), 0.28, { type: 'triangle', volume: 0.24 }), creak: () => { for (let i = 0; i < 5; i++) tone(90 + i * 9, 0.08, { type: 'sawtooth', volume: 0.05, delay: i * 0.09, slide: 130 }); },
    rip: () => { noise(0.55, { freq: 3400, slide: 500, volume: 0.42, q: 0.6 }); for (let i = 0; i < 7; i++) noise(0.04, { freq: 2400 - i * 220, volume: 0.3, delay: i * 0.055 }); tone(233, 0.36, { type: 'sawtooth', volume: 0.09, slide: 220, delay: 0.7 }); tone(185, 0.8, { type: 'sawtooth', volume: 0.09, slide: 150, delay: 1.08 }); },
    splat: () => { noise(0.2, { freq: 520, slide: 130, volume: 0.5, q: 0.5 }); tone(170, 0.16, { type: 'sine', slide: 50, volume: 0.35 }); }, throw: () => noise(0.3, { freq: 500, slide: 1700, volume: 0.1 }),
    slow: () => [0, 0.55, 1.1].forEach((d) => { noise(0.08, { freq: 1500, volume: 0.26, delay: d, q: 0.7 }); }), fan: () => [[523, 0], [523, 0.13], [523, 0.26], [784, 0.4], [659, 0.62], [784, 0.76]].forEach(([f, d]) => { tone(f, 0.26, { type: 'sawtooth', volume: 0.07, delay: d }); tone(f / 2, 0.26, { type: 'square', volume: 0.03, delay: d }); }),
    bell: () => { for (let i = 0; i < 3; i++) { tone(1175, 0.5, { type: 'sine', volume: 0.12, delay: i * 0.2 }); tone(2350, 0.3, { type: 'sine', volume: 0.04, delay: i * 0.2 }); } }, bulb: (i = 0) => tone(660 + i * 28, 0.09, { type: 'triangle', volume: 0.09 }),
  };
  const steps = (strut, ms) => { const gap = stepOf(strut) * 1000, v = 0.05 + strut * 0.03; for (let t = 0; t < ms - 120; t += gap) { tone(105 - strut * 5, 0.07, { type: 'sine', volume: v * 2.4, slide: 60, delay: t / 1000 }); noise(0.03, { freq: 480, volume: v, delay: t / 1000 }); } };
  const stepOf = (strut) => [0.42, 0.6, 0.5, 0.42, 0.32, 0.22][strut] || 0.42;

  // ------------------------------------------------------------ scenery
  function scenery(scene, sepia, focus) {
    const key = scene + (sepia ? '-old' : '') + (focus || ''); if (key === back) return; back = key;
    const s = A.backdrop({ scene, sepia, ...(focus && { focus }) }); s.setAttribute('preserveAspectRatio', 'none'); elBack.replaceChildren(s); root.classList.toggle('silent', !!sepia && scene === 'wardrobe');
  }
  // The house curtain closes, the scene changes behind it, and it opens again
  async function change(run, next, dress, { open = true } = {}) {
    if (set === next) { dress(); return; }
    const had = set; set = next; const theatre = next !== 'wardrobe';
    if (had && !quick()) {
      front.className = 'front quick' + (had === 'wardrobe' ? '' : ' house'); void front.offsetWidth; curtains.classList.remove('is-open'); ears(S.curtain); await nap(run, 560);
    }
    root.dataset.set = next; front.classList.toggle('house', theatre); act.replaceChildren(); stage = null; ladder = null; dress(); await nap(run, had ? 160 : 0);
    if (open) { if (had) ears(S.curtain); curtains.classList.add('is-open'); await nap(run, had ? 300 : 0); if (!busy || busy === run) front.classList.remove('quick'); } else curtains.classList.remove('is-open');
  }

  // ------------------------------------------------------------ pieces used in several scenes
  function unit(b, i, o = {}, how) {
    const d = { kind: b.beast, owners: b.owners.map(who), seam: b.seam, tonight: b.tonight, fame: b.fame, mending: b.mending, pet: b.pet, ...o };
    put('unit' + i, JSON.stringify(d), () => A.wardrobeUnit({ ...d, size: UNIT.size }), { x: UNIT.x(i), y: UNIT.y, enter: 'drop', delay: i * 70, change: how || 'swing', exit: 'up', cls: 'unit', origin: '50% 0' });
  }
  function plaques(v, o = {}) {
    v.players.forEach((p, i) => {
      const val = o.values ? o.values[i] : p.applause, d = { player: who(i), applause: val, tomatoes: o.tomatoes ? o.tomatoes[i] : p.tomatoes, compact: !!o.compact };
      const top = Math.max(...v.players.map((q, j) => (o.values ? o.values[j] : q.applause)));
      if (!o.compact) Object.assign(d, { leader: top > 0 && val === top, lowest: (v.benefit || []).includes(i), gain: o.gain ? o.gain[i] : 0, mood: o.mood || (top > 0 && val === top ? 'happy' : 'idle') });
      put((o.compact ? 'apron' : 'plaque') + i, JSON.stringify(d), () => A.plaque({ ...d, size: o.compact ? 306 : 290 }), { x: o.compact ? APRON(i) : PLAQUE_X[i], y: o.compact ? 754 : PLAQUE_Y, enter: 'rise', exit: 'down', delay: i * 60, z: 20, cls: 'plaque' });
      shown[i] = val;
    });
  }
  const bar = (v) => put('bar', v.scene + v.twist.key + v.next.key + v.twist.text, () => A.twistBar({ scene: v.scene, twist: v.twist.key, text: v.twist.text, next: v.next.key }), { x: 130, y: -4, enter: 'drop', exit: 'up', cls: 'bar', z: 3 });
  const words = (left, right) => {
    if (left) put1('say-l', { width: 560, height: 70, titleSize: 34, tone: 'oxblood', ...left }, { x: 30, y: 573, enter: 'left', exit: 'left', change: 'flip', z: 12 });
    if (right) put1('say-r', { width: 560, height: 70, titleSize: 30, tone: 'paper', ...right }, { x: 822, y: 573, enter: 'right', exit: 'right', change: 'flip', z: 12 });
  };
  const middle = (key, sig, make, o = {}) => put('mid-' + key, sig, make, { x: 630, y: 600, enter: 'rise', exit: 'down', z: 8, ...o });
  const count4 = (n) => ['None', 'One', 'Two', 'Three', 'All four'][n];

  // ------------------------------------------------------------ intro
  const PROMPTS = ['You are half of three animals', 'Haggle out loud. Nothing is binding', 'One secret note. Then one secret choice', 'Seam 6: struts of 3 + 3 hold, 4 + 3 rip', 'No partner? Half an animal, alone', 'A tomato makes a seam 2 weaker', 'Most applause after 8 scenes wins'];
  let introTimer = null, introAt = 0;
  function intro(v) {
    clearInterval(introTimer); introTimer = setInterval(() => { if (!paused && last && last.phase === 'intro' && !dead) { introAt = (introAt + 1) % 7; ears(S.paper); introDraw(last); } }, 8000); introDraw(v);
  }
  function introDraw(v) {
    sweep(() => {
      put('panel', 'step' + introAt, () => A.introScene({ step: introAt + 1, size: 800 }), { x: 320, y: 100, enter: 'drop', change: 'flip', exit: 'up', z: 4, cls: 'panel' });
      put('lead', 'lead' + introAt, () => A.sign({ title: PROMPTS[introAt], text: v.steps[introAt], width: 1060, height: 204, titleSize: 42, textSize: 26, tone: 'paper', nudge: 22 }), { x: 178, y: 544, enter: 'rise', change: 'flip', z: 6 });
      put('dots', 'd' + introAt, () => h('div.dots', PROMPTS.map((_, i) => A.bulb({ size: 30, lit: i === introAt }))), { x: 615, y: 711, z: 7, change: 'none' });
      [0, 1, 2, 3].forEach((s) => {
        const ready = !v.waiting.includes(s), x = [92, 92, 1168, 1168][s], y = [104, 330, 104, 330][s];
        put('cast' + s, 'c' + ready + nm(s), () => h('div.cast', A.actor({ seat: s, mood: ready ? 'happy' : 'idle', size: 158 }), h('div.castname', A.sign({ title: nm(s), width: 170, height: 44, titleSize: 27, tone: ready ? 'gold' : 'paper' })), ready && h('div.tick', A.icon({ name: 'check', size: 62 }))), { x, y, enter: s < 2 ? 'left' : 'right', change: 'nudge', z: 5 });
      });
      put1('ready', { title: v.ready === 4 ? 'Places, everyone!' : `${v.ready} of 4 ready`, width: 330, height: 60, titleSize: 32, tone: v.ready === 4 ? 'gold' : 'oxblood' }, { x: 555, y: 776, enter: 'rise', change: 'nudge', z: 7 });
      if (v.moths) put1('moths', { title: 'Beware: moths tonight', width: 330, height: 60, titleSize: 26, tone: 'ink' }, { x: 960, y: 776, enter: 'rise', z: 7 });
    });
  }

  // ------------------------------------------------------------ the wardrobe: scene card, haggle, notes, orders
  function wardrobe(v, o = {}) {
    sweep(() => {
      if (!o.noBar) bar(v);
      v.beasts.forEach((b, i) => unit(b, i, o.before ? { tonight: b.seam, mending: false, pet: false } : {}));
      plaques(v, { mood: v.phase === 'notes' ? 'whistle' : v.phase === 'haggle' && !v.silent ? 'sly' : null, tomatoes: o.tomatoes });
      if (v.phase === 'haggle') {
        if (v.silent) words({ title: 'SHH! Hands and faces only.', tone: 'teal' }, { title: `${v.done} of 4 done waving`, text: null });
        else words({ title: 'Find a partner. Out loud.' }, { title: v.direction, text: `${v.done} of 4 done talking${v.moreTime.votes === 1 && !v.moreTime.used ? '. Somebody wants more time.' : ''}`, titleSize: 28, textSize: 22, height: 80 });
        middle('candle', 'candle', () => { const c = h('div.candle'); candleBox = c; candleMark = -1; candle(); return c; });
      } else if (v.phase === 'notes') {
        words({ title: 'One secret note each. True or not.' }, { title: `${v.sent} of 4 notes posted`, text: 'We are not saying whose.', titleSize: 28, textSize: 22, height: 80 });
        middle('door', 'notes' + v.sent, () => A.stageDoor({ posted: v.sent, size: 186 }), { y: 606, change: 'nudge' });
      } else if (v.phase === 'orders') {
        words({ title: 'Now choose for real.' }, { title: `Locked in: ${v.locked} of 4`, text: v.silent ? 'You may still beg. With gestures.' : 'You may still beg.', titleSize: 28, textSize: 22, height: 80 });
        middle('dress', 'orders' + v.locked, () => A.dressingDoor({ locked: v.locked, size: 186 }), { y: 606, change: 'nudge' });
      }
      asleep();
    });
  }
  function asleep() { const away = P.filter((p) => p.online === false); away.slice(0, 1).forEach((p) => put('asleep', p.name, () => A.asleep({ player: who(p.seat), size: 270 }), { x: 1160, y: 4, enter: 'drop', exit: 'up', z: 40 })); }
  let candleBox = null, candleMark = -1;
  function candle() {
    if (!candleBox || !candleBox.isConnected && candleMark >= 0) return;
    const left = api.timeLeft(), dur = (timer && timer.dur) || 45000, f = left == null ? 1 : Math.max(0, Math.min(1, left / dur)), mark = Math.round(f * 46);
    if (mark === candleMark) return; candleMark = mark;
    const c = A.candle({ left: f, lit: f > 0, size: 180 }); for (const e of c.querySelectorAll('.hh-flame')) e.style.animationDelay = `-${Math.round(performance.now() % 1800)}ms`;
    candleBox.replaceChildren(c); candleBox.classList.toggle('low', left != null && left < dur * 0.2);
  }
  async function sceneCard(run, v, prev) {
    const first = v.scene === 1, wasTom = prev && prev.players ? prev.players.map((p) => p.tomatoes) : v.players.map((p) => p.tomatoes), pet = v.beasts.find((b) => b.pet), mended = v.beasts.filter((b) => b.mending).map((b) => b.name);
    await change(run, 'wardrobe', () => { scenery('wardrobe', v.silent); wardrobe(v, { before: true, noBar: true, tomatoes: wasTom }); });
    veil.classList.add('on'); ears(S.rope);
    put('card', v.scene + v.twist.key, () => A.twistCard({ id: v.twist.key, kind: pet && pet.beast, text: v.twist.text, ropes: true, size: 420 }), { x: 510, y: -76, enter: 'drop', exit: 'up', z: 30, origin: '50% 0' });
    await nap(run, 350);
    put1('card-l', { kicker: 'SCENE', title: `${v.scene} of ${v.scenes}`, width: 260, height: 130, titleSize: 56, tone: 'paper', ropes: 60 }, { x: 180, y: -44, enter: 'drop', exit: 'up', z: 29 });
    if (first) put1('card-r', { text: 'Nobody ever loses applause.', width: 300, height: 130, textSize: 29, tone: 'teal', ropes: 60 }, { x: 966, y: -44, enter: 'drop', exit: 'up', z: 29 });
    else if (v.next.key === 'call') put1('card-r', { kicker: 'LAST SCENE. THEN', title: 'Fame pays', text: '6 each for the 1st, 3 each for the 2nd', width: 290, height: 150, titleSize: 36, textSize: 23, tone: 'teal', ropes: 60 }, { x: 972, y: -44, enter: 'drop', exit: 'up', z: 29 });
    else put1('card-r', { kicker: 'NEXT SCENE', title: v.next.name, width: 280, height: 130, titleSize: 34, tone: 'teal', ropes: 60 }, { x: 976, y: -44, enter: 'drop', exit: 'up', z: 29 });
    await nap(run, 2900);
    const c = pieces.get('card'); if (c) { pieces.delete('card'); const a = anim(c.el, [{}, { transform: 'translate(0,-250px) scale(.3)', opacity: 0.6 }], 420, { ease: 'cubic-bezier(.5,0,.7,1)', fill: 'forwards', leave: true }); if (a) a.finished.then(() => c.el.remove(), () => c.el.remove()); else c.el.remove(); }
    drop('card-l'); drop('card-r'); veil.classList.remove('on'); ears(S.paper); await nap(run, 280);
    bar(v); ears(S.rope); await nap(run, 420);
    let hit = 0; for (const [i, b] of v.beasts.entries()) { if (b.tonight !== b.seam || b.mending || b.pet) { unit(b, i); ears(() => S.pluck(hit)); hit++; await nap(run, 170); } }
    if (v.players.some((p, i) => p.tomatoes > wasTom[i])) ears(() => sound('coin'));
    plaques(v);
    words({ title: v.twist.key === 'benefit' ? `Benefit: ${names(v.benefit)}` : v.twist.key === 'opening' ? 'Opening Night' : v.twist.name }, { title: v.silent ? 'Not a word from now on...' : 'Get ready to talk...', text: mended.length ? `Being mended: ${list(mended)}` : null, titleSize: 28, textSize: 22, height: 80, tone: 'paper' });
  }

  // ------------------------------------------------------------ actors on the stage
  // Each beast or half is one puppet: its feet stand at (x, y); moving the puppet slides it on its stick while its legs walk
  function limbs(svg, struts) { // legs swing from the hip, each half at its own pace
    svg.querySelectorAll('.hh-half').forEach((half) => { const s = struts[half.classList.contains('hh-front') ? 1 : 0] || 3; half.style.setProperty('--step', stepOf(s) + 's'); half.style.setProperty('--kick', 6 + s * 3.5 + 'deg'); });
    svg.querySelectorAll('.hh-leg').forEach((leg) => { const m = /rotate\([-\d.]+ ([-\d.]+) ([-\d.]+)\)/.exec(leg.getAttribute('transform') || ''); if (!m) return; const g = h('g.leg', { class: leg.classList.contains('hh-leg-far') ? 'far' : 'near', style: { transformBox: 'view-box', transformOrigin: `${m[1]}px ${m[2]}px` } }); leg.replaceWith(g); g.append(leg); });
    return svg;
  }
  function draw(a) {
    let s, x;
    if (a.kind2 === 'half') { s = A.half({ kind: a.beast, part: a.part, player: who(a.seats[0]), strut: a.struts[0], open: 'loose' }); x = a.part === 'rear' ? -170 : -160; limbs(s, a.part === 'rear' ? [a.struts[0]] : [0, a.struts[0]]); }
    else { s = A.beast({ kind: a.beast, rear: a.seats[0], front: a.seats[1], struts: a.ripped ? null : a.struts, state: a.ripped ? 'ripped' : 'whole', seam: a.seam, tonight: a.tonight, popped: a.popped, strained: a.strained }); x = a.ripped ? -358 : -240; limbs(s, a.struts); }
    s.style.left = x + 'px'; s.style.top = '-402px'; const old = a.body.querySelector('svg.hh'); if (old) old.replaceWith(s); else a.body.prepend(s); a.svg = s; return a;
  }
  function puppet(o) { const body = h('div.body'), el = h('div.puppet', { style: { zIndex: o.z || 2 } }, body); act.append(el); const a = { popped: 0, strained: 0, ...o, el, body }; stage.cast.push(a); return draw(a); }
  function move(a, x, y, k, ms = 0, { walk = true, dim = false } = {}) {
    const slow = quick() || calm ? 0 : ms * busy.k; a.x = x; a.y = y; a.k = k; a.el.style.transition = slow ? `transform ${slow}ms ${walk ? 'cubic-bezier(.35,.25,.45,1)' : 'cubic-bezier(.3,.8,.3,1)'}, filter .4s` : 'none';
    a.el.style.transform = `translate(${x}px,${y}px) scale(${k})`; a.el.classList.toggle('dim', dim); clearTimeout(a.stop);
    if (slow && walk) { a.body.classList.add('is-walking'); a.stop = setTimeout(() => a.body.classList.remove('is-walking'), slow - 60); } else a.body.classList.remove('is-walking');
  }
  const enterAt = (a, x, y, k) => { move(a, -340, y, k); void a.el.offsetWidth; };
  // Name ribbons lie at the puppets' feet, so they never cover a face. rear first, then front
  function ribbons(a, struts = [null, null]) {
    const small = a.k < 0.8, k = small ? 0.86 : 1, w = 220 * k;
    a.seats.forEach((s, i) => { const n = a.seats.length, x = a.x + (n === 1 ? 0 : (i ? 1 : -1) * (small ? 0 : 108)) - w / 2, y = small && n === 2 ? a.y + 6 + i * 44 - 44 : a.y + 4;
      put('rib' + s, 'r' + struts[i], () => A.nameRibbon({ player: who(s), strut: struts[i] ?? '?', size: w }), { x, y: Math.min(y, 698), enter: 'pop', change: 'flip', z: 15, cls: 'rib' }); });
  }
  const say = (title, text, tone_) => { drop('board'); put1('say', { title, text: text || null, width: 940, height: text ? 118 : 88, titleSize: 40, textSize: text && text.length > 55 ? 23 : 28, tone: tone_ || 'paper' }, { x: 238, y: 100, enter: 'drop', change: 'flip', exit: 'up', z: 25 }); };
  const quip = (t, y = 206, x = 420, width = 600) => { if (!t) return drop('quip'); put('quip', t, () => A.captionCard({ text: t, width }), { x, y, enter: 'drop', change: 'flip', exit: 'up', z: 24 }); };
  const light = (x) => { if (x == null) return drop('spot'); put('spot', 'spot', () => A.spotlight({ width: 440 }), { on: act, x: x - 220, y: 0, z: 1, cls: 'glide' }); };
  // Scraps of paper thrown out from one point: cloth when a beast rips, confetti when it holds
  function scatter(x, y, n, wide) {
    if (quick() || calm) return;
    for (let i = 0; i < n; i++) { const el = h('div.fly', A.snippet({ i })), a = Math.PI * (1.05 + 0.9 * i / (n - 1)), d = wide * (0.55 + (i * 37 % 45) / 100), x1 = x + Math.cos(a) * d, y1 = y + Math.sin(a) * d * 0.62; hud.append(el);
      el.animate([{ transform: `translate(${x}px,${y}px) rotate(0) scale(.6)`, opacity: 1 }, { transform: `translate(${x1}px,${y1}px) rotate(${i % 2 ? 300 : -260}deg) scale(1.7)`, opacity: 1, offset: 0.38, easing: 'ease-in' }, { transform: `translate(${x1 + (x1 - x) * 0.18}px,${y + 260}px) rotate(${i % 2 ? 700 : -640}deg) scale(1.5)`, opacity: 0.9 }], { duration: (1500 + i % 5 * 130) * busy.k, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }).finished.then(() => el.remove(), () => el.remove()); }
  }
  const slots = (n) => (n === 1 ? [720] : n === 2 ? [430, 1010] : n === 3 ? [340, 720, 1100] : [220, 552, 884, 1212]);

  function newStage(v) { stage = { scene: v.scene, played: -1, cast: [] }; act.replaceChildren(); }
  const castOf = (beast) => stage.cast.find((a) => a.beast === beast && a.kind2 !== 'half');
  const seamOf = (v, k) => v.beasts.find((b) => b.beast === k);
  // Bring one beast to the front of the stage; everybody else waits in the wings
  function focus(a, ms = 700) {
    const rest = stage.cast.filter((c) => c !== a); const homes = [214, 1226];
    rest.forEach((c, i) => { const x = c.x == null ? homes[i % 2] : rest.length === 1 ? (c.x < 720 ? homes[0] : homes[1]) : homes[i % 2]; move(c, x, 660, c.kind2 === 'half' ? 0.68 : c.ripped ? 0.46 : 0.56, ms, { dim: true }); ribbons(c, c.told || [null, null]); });
    if (a) { move(a, 720, FEET, a.ripped ? 0.92 : 0.98, ms); a.el.style.zIndex = 5; ribbons(a, a.told || [null, null]); }
  }
  const BEAT = {
    async rise(run, b, v) {
      await change(run, 'stage', () => { scenery(A.SCENE_NAMES[(v.scene - 1) % 4]); sweep(() => { plaques(v, { compact: true, values: v.players.map((p) => p.applause) }); asleep(); }); newStage(v); say('Who turned up?'); }, { open: false });
      ears(() => sound('drum')); await nap(run, 500); front.classList.toggle('quick', run.k < 0.6); if (run.hurry) front.classList.add('now'); curtains.classList.add('is-open'); ears(S.curtain); if (run.hurry) { void front.offsetWidth; front.classList.remove('now'); }
    },
    async loners(run, b, v) {
      const xs = slots(b.halves.length), per = (b.ms - 500) / b.halves.length;
      for (const [i, q] of b.halves.entries()) {
        const a = puppet({ kind2: 'half', beast: q.beast, part: q.half === 'rear' ? 'rear' : 'front', seats: [q.seat], struts: [q.strut], z: 3 }), k = b.halves.length > 2 ? 0.86 : 1, walk = Math.min(900, per * 0.55); a.told = [q.strut];
        quip(null); enterAt(a, 0, FEET, k); move(a, xs[i], FEET, k, walk); light(xs[i]); ears(() => steps(q.strut, walk * run.k));
        await nap(run, walk * 0.8); ribbons(a, a.told); say(`${nm(q.seat)} came as half ${aBeast(q.name)}. ${nm(q.partner)} did not.`); await nap(run, per * 0.16); quip(q.caption); ears(S.slow); await nap(run, per - walk * 0.8 - per * 0.16);
      }
    },
    async parade(run, b, v) {
      quip(null); light(null); const n = b.pairs.length, xs = n === 1 ? [720] : [410, 1030], per = (b.ms - 500) / (n === 1 ? 1.6 : 2);
      const lone = stage.cast.filter((c) => c.kind2 === 'half'); lone.forEach((c, i) => { move(c, [214, 1226][i % 2], 660, 0.68, 700, { dim: true }); ribbons(c, c.told); });
      for (const i of n === 2 ? [1, 0] : [0]) { // the first one on walks to the far side
        const q = b.pairs[i], seam = seamOf(v, q.beast), a = puppet({ kind2: 'whole', beast: q.beast, name: q.name, seats: [q.rear, q.head], struts: [q.rearStrut, q.headStrut], seam: seam.seam, tonight: seam.tonight, z: 4 }), walk = Math.min(1500, per * 0.72);
        enterAt(a, 0, FEET, n === 1 ? 1.06 : 0.96); move(a, xs[i], FEET, n === 1 ? 1.06 : 0.96, walk); ears(() => { steps(q.rearStrut, walk * run.k); steps(q.headStrut, walk * run.k); });
        await nap(run, walk * 0.62); say(`${nm(q.head)} and ${nm(q.rear)}: a whole ${q.name}!`); await nap(run, walk * 0.38); ribbons(a); ears(() => clap(16)); if (q.coin) quip(q.caption); await nap(run, per - walk); if (q.coin) quip(null);
      }
    },
    async empty(run, b) { light(null); say('Not one whole animal.', null, 'oxblood'); ears(() => sound('bad')); await nap(run, 400); quip('The orchestra plays louder.'); for (const c of stage.cast) anim(c.body, [{ transform: 'none' }, { transform: 'translateY(-26px)' }, { transform: 'none' }], 420, { fade: false }); },
    async moth(run, b) {
      const a = castOf(b.beast); say(b.from === b.to ? `A moth in the ${b.name}! The seam is already at ${b.to}.` : `There was a moth in the ${b.name}. Seam ${b.from} is really ${b.to}.`, null, 'oxblood');
      if (a) { a.popped += b.from - b.to; draw(a); const m = put('moth', 'm', () => A.moth({ size: 110 }), { x: a.x - 50, y: 430, z: 26 }); anim(m.el, [{ transform: 'scale(.2)' }, { transform: 'translate(90px,-110px) rotate(20deg)' }, { transform: 'translate(-70px,-190px) rotate(-18deg)' }, { transform: 'translate(120px,-330px) rotate(16deg)' }], 1900, { ease: 'ease-in-out', fill: 'forwards' }); ears(() => { for (let i = 0; i < 14; i++) noise(0.03, { freq: 3200, volume: 0.09, delay: i * 0.09 }); }); }
      await nap(run, 1950); drop('moth');
    },
    async tomatoes(run, b, v) {
      const order = [...b.throws].sort((x, y) => x.hit - y.hit), per = Math.max(620, (b.ms - 700) / order.length); plaques(v, { compact: true, values: shown.slice() });
      for (const t of order) {
        const a = castOf(t.beast), half = stage.cast.find((c) => c.kind2 === 'half' && c.beast === t.beast), to = t.hit ? a : half, tx = to ? to.x + (t.hit ? -10 : 0) : 560 + t.seat * 110, ty = to ? to.y - 190 * to.k : 380, x0 = APRON(t.seat) + 150, y0 = 790;
        const fly = h('div.fly', A.tomato({ size: 92 })); hud.append(fly); ears(S.throw);
        const flight = 620, mid = [(x0 + tx) / 2, Math.min(ty, 360) - 170], pts = Array.from({ length: 13 }, (_, i) => { const u = i / 12, q = (p0, p1, p2) => (1 - u) ** 2 * p0 + 2 * u * (1 - u) * p1 + u * u * p2; return { transform: `translate(${q(x0, mid[0], tx) - 46}px,${q(y0, mid[1], ty) - 46}px) rotate(${u * 620}deg) scale(${1.15 - u * 0.3})` }; });
        if (!quick() && !calm) fly.animate(pts, { duration: flight * run.k, easing: 'linear', fill: 'forwards' }); await nap(run, flight); fly.remove(); ears(S.splat);
        const seam = b.seams.find((s) => s.beast === t.beast), splat = A.tomato({ state: 'splat', size: 150 });
        if (to) { splat.classList.add('stuck'); splat.style.left = (t.hit ? -84 + (a.splats = (a.splats || 0) + 1) * 26 : -75) + 'px'; splat.style.top = (t.hit ? -286 + a.splats * 34 : -270) + 'px'; to.body.append(splat); anim(to.body, [0, -14, 12, -8, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 260, { fade: false }); }
        else { const s = put('miss' + t.seat, 'x', () => splat, { on: act, x: tx - 75, y: ty - 75, enter: 'pop', z: 1 }); anim(s.el, [{}, { transform: 'translateY(60px)' }], 1500, { fill: 'forwards', fade: false }); }
        if (t.hit) { a.popped = Math.min(a.tonight, a.tonight - seam.to); draw(a); say(seam.from === seam.to ? `The ${t.name}'s seam is already at ${seam.to}. It cannot get weaker.` : `${names(order.filter((q) => q.hit && q.beast === t.beast).map((q) => q.seat))} ${order.filter((q) => q.hit && q.beast === t.beast).length > 1 ? 'hit' : 'hits'} the ${t.name}! Seam ${seam.from} becomes ${seam.to}.`, null, 'oxblood'); }
        else say(half ? `${nm(t.seat)} hits half ${aBeast(t.name)}. Wasted.` : `${nm(t.seat)} hits an empty ${t.name}. Wasted.`);
        await nap(run, Math.max(0, per - flight));
      }
    },
    async strain(run, b, v) {
      const a = castOf(b.beast); quip(null); light(null); drop('say'); drop('sign'); drop('flash'); if (!a) return;
      focus(a, 620); const pips = [], board = (note, pips_, extra = {}) => { const d = { seam: b.seam, pips: pips_.slice(), note, ...extra }; put('board', JSON.stringify(d), () => A.strainBoard({ ...d, size: 784 }), { x: 328, y: 58, enter: 'drop', change: 'none', exit: 'up', z: 25 }); };
      stage.board = board; const start = [`${nm(b.rear)} is the rear, ${nm(b.head)} is the head`]; board(start[0], pips); ears(S.rope); await nap(run, 820); a.body.classList.add('is-straining');
      // The last point past the seam is kept back: until the verdict, a full seam and a bursting one look the same.
      const all = [...Array(b.rearStrut).fill(b.rear), ...Array(b.headStrut).fill(b.head)].slice(0, b.seam);
      for (const [i, s] of all.entries()) {
        pips.push(s); a.strained = pips.length; const fresh = A.seamPanel({ kind: a.beast, seam: a.seam, tonight: a.tonight, popped: a.popped, strained: a.strained }).querySelector('.hh-seam'), old = a.svg.querySelector('.hh-seam'); if (old) old.replaceWith(fresh);
        board(start[0], pips); const last_ = pieces.get('board').inner.querySelectorAll('.hh-pip.is-on'); anim(last_[last_.length - 1], [{ opacity: 0, translate: '0 -30px' }, { opacity: 1, translate: '0 0' }], 180, { fade: false }); ears(() => { S.pluck(i); if (i >= b.seam - 2) S.creak(); });
        if (i + 1 === b.rearStrut) { a.told = [b.rearStrut, null]; ribbons(a, a.told); } await nap(run, 420);
      }
    },
    async verdict(run, b, v) {
      const a = castOf(b.beast); if (!a) return; if (a.x !== 720) focus(a, 0); a.body.classList.remove('is-straining');
      const pips = [...Array(b.rearStrut).fill(b.rear), ...Array(b.headStrut).fill(b.head)], sum = `${b.total} on a seam of ${b.seam}`; a.told = [b.rearStrut, b.headStrut];
      const show = (o) => put('board', JSON.stringify(o), () => A.strainBoard({ ...o, size: 784 }), { x: 328, y: 58, enter: 'drop', change: 'nudge', exit: 'up', z: 25 });
      if (b.holds) {
        a.strained = 0; draw(a); show({ seam: b.seam, pips, tone: 'good', title: `IT HOLDS! ${sum}.`, note: `${nm(b.head)} ${b.headStrut}, ${nm(b.rear)} ${b.rearStrut}` }); ears(() => { sound('good'); clap(20 + b.total * 7, 0.14); });
        light(720); scatter(720, 520, 22, 430); void a.body.offsetWidth; a.body.classList.add('is-bowing'); setTimeout(() => a.body.classList.remove('is-bowing'), 1300);
      } else {
        const t = v.beats.find((q) => q.kind === 'tomatoes'), hit = t && t.seams.find((s) => s.beast === b.beast), by = hit ? t.throws.filter((q) => q.hit && q.beast === b.beast).map((q) => q.seat) : [];
        a.ripped = true; a.strained = 0; draw(a); a.el.style.transform = `translate(720px,${FEET}px) scale(.92)`; a.k = 0.92; show({ seam: b.seam, pips, tone: 'bad', title: `RRRIP! ${sum}.`, note: hit && b.total <= hit.from ? `${b.total} was fine. Then came ${names(by)}'s tomato${by.length > 1 ? 'es' : ''}.` : 'Both halves score 0.' }); ears(S.rip);
        if (!quick()) { const f = put('flash', 'f', () => A.flash({ size: 860, tone: '#F4C95D' }), { on: act, x: 290, y: 256, z: 1, enter: 'pop' }); setTimeout(() => { if (pieces.get('flash') === f) drop('flash', 'fade'); }, 1100); scatter(720, 500, 26, 470); }
        for (const [cls, x] of [['.hh-move-rear', 96], ['.hh-move-front', -96]]) anim(a.svg.querySelector(cls), [{ translate: `${x}px 0` }, { translate: `${-x * 0.45}px -22px`, offset: 0.55 }, { translate: '0 0' }], 520, { fade: false });
        a.svg.querySelectorAll('.hh-popout').forEach((p) => anim(p, [{ translate: '0 40px' }, { translate: '0 40px', offset: 0.4 }, { translate: '0 0' }], 700, { fade: false }));
        anim(act, [0, -10, 9, -6, 4, 0].map((x) => ({ translate: `${x}px 0` })), 300, { fade: false });
      }
      ribbons(a, a.told); await nap(run, 900); quip(b.caption, 316, 236, 480); ears(S.paper);
    },
    async billing(run, b) {
      const a = b.beast && castOf(b.beast); quip(null); drop('board'); drop('say');
      const sign = (lit) => put('sign', 'b' + lit, () => A.topBilling({ lit, points: b.points || null, size: 640 }), { x: 400, y: 12, enter: 'drop', change: 'none', exit: 'up', z: 25 });
      light(null); drop('flash'); if (a) focus(a, 600); sign(false); ears(S.rope); await nap(run, 1050);
      if (a) { sign(true); ears(() => { S.fan(); clap(40, 0.1); }); quip(`The ${b.name}: ${b.points} extra each for ${names(b.seats)}`, 280, 330, 780); void a.body.offsetWidth; a.body.classList.add('is-bowing'); setTimeout(() => a.body.classList.remove('is-bowing'), 1300); } else quip('Equal totals. Nobody gets Top Billing.', 280);
    },
  };
  async function curtain(run, v) {
    const done = { hurry: true, k: 0 };
    if (v.beat === 0) { stage = null; await BEAT.rise(run, v.beats[0], v); if (stage) stage.played = 0; return; }
    if (set !== 'stage' || !stage || stage.scene !== v.scene || stage.played >= v.beat) { // a reload: earlier beats are already history
      const was = run.instant; run.instant = true; set = null; front.classList.add('now');
      for (let i = 0; i < v.beat; i++) { await BEAT[v.beats[i].kind](done, v.beats[i], v); stage.played = i; }
      void front.offsetWidth; front.classList.remove('now'); run.instant = was;
    }
    for (let i = stage.played + 1; i <= v.beat; i++) { stage.played = i; await BEAT[v.beats[i].kind](i < v.beat ? done : run, v.beats[i], v); }
  }

  // ------------------------------------------------------------ the ledger, then the wardrobe
  const nought = (v, g) => {
    const rec = v.history.find((x) => x.scene === v.scene) || v.history[v.history.length - 1] || { pairs: [], loners: [] }, lone = rec.loners.find((l) => l.seat === g.seat), pair = rec.pairs.find((p) => p.head === g.seat || p.rear === g.seat);
    if (lone) { const took = g.tomatoesTo - g.tomatoesFrom, threw = rec.throws.some((t) => t.seat === g.seat); return `Alone in the ${lone.name}. ${threw ? 'Threw a tomato, picked one up' : took > 0 ? 'Picks up a tomato' : 'Already has 2 tomatoes'}.`; }
    const mate = pair && nm(pair.head === g.seat ? pair.rear : pair.head);
    return pair ? (pair.holds ? `In the ${pair.name} with ${mate}` : `Ripped the ${pair.name} with ${mate}`) : '';
  };
  function ticket(v) { middle('next', 'n' + v.nexted, () => A.sign({ kicker: v.scene < v.scenes ? 'NEXT SCENE' : 'FINALE', title: `${v.nexted} of 4`, text: 'ready', width: 176, height: 130, titleSize: 40, textSize: 24, tone: v.nexted === 4 ? 'gold' : 'wood' }), { x: 624, y: 686, change: 'nudge' }); }
  async function tally(run, v) {
    const from = v.gains.map((g) => g.from), now = from.slice(), tom = v.gains.map((g) => g.tomatoesFrom), gain = [0, 0, 0, 0], rows = {};
    await change(run, 'wardrobe', () => { scenery('wardrobe', false); veil.classList.add('on'); sweep(() => {
      plaques(v, { values: now, tomatoes: tom }); ticket(v);
      put('ledger', 'ledger' + v.scene, () => h('div.ledger', A.sheet({ variant: 'playbill', width: 1240, height: 590, ropes: 60 }), h('h2', `Scene ${v.scene}: who earned what`),
        v.gains.map((g) => (rows[g.seat] = h('div.row', h('div.hat', A.hat({ seat: g.seat })), h('b.name', { style: { fontSize: Math.min(36, 290 / Math.max(1, nm(g.seat).length)) + 'px' } }, nm(g.seat)), h('div.why', h('span', nought(v, g)), h('div.chips')), h('b.plus', ''), h('b.sum', g.from))))), { x: 86, y: -24, enter: 'drop', exit: 'up', z: 30, cls: 'big' });
    }); });
    await nap(run, 600);
    for (const g of v.gains) {
      const r = rows[g.seat]; if (!r) continue; r.classList.add('on'); const box = r.querySelector('.chips'); let sum = 0;
      if (!g.chips.length) { r.querySelector('.plus').textContent = '0'; r.classList.add('nil'); ears(() => tone(196, 0.25, { type: 'sine', volume: 0.12, slide: 160 })); await nap(run, 900); }
      for (const c of g.chips) { const el = A.chip({ text: c.label, tone: c.kind === 'tomato' ? 'bad' : c.kind === 'strut' ? 'paper' : 'gold' }); box.append(el); anim(el, COMES.pop[0], 320); sum += c.points; r.querySelector('.plus').textContent = '+' + sum; r.querySelector('.sum').textContent = g.from + sum; ears(() => { sound('coin'); clap(4 + c.points * 3, 0.08); }); await nap(run, 560); }
      now[g.seat] = g.to; gain[g.seat] = g.gained; tom[g.seat] = g.tomatoesTo; plaques(v, { values: now, tomatoes: tom, gain }); await nap(run, 280);
    }
    await nap(run, 3600); drop('ledger'); veil.classList.remove('on'); ears(S.paper); await nap(run, 250);
    const as = (b, i, to) => { const w = v.wardrobe[i]; unit({ ...b, mending: false, pet: false, seam: to ? w.seamTo : w.seamFrom, tonight: to ? w.seamTo : w.seamFrom, fame: to ? w.fameTo : w.fameFrom }, i, to ? { seamDelta: /^[+-]/.test(w.note) ? w.note : null, fameDelta: w.fameTo - w.fameFrom || null } : {}); };
    v.beasts.forEach((b, i) => as(b, i, false));
    put1('head', { title: 'The wardrobe after the show', width: 860, height: 96, titleSize: 46, tone: 'oxblood' }, { x: 278, y: 26, enter: 'drop', exit: 'up', z: 6 });
    const mend = v.wardrobe.filter((w) => w.outcome === 'held' || w.outcome === 'ripped').map((w) => w.name);
    put1('foot', { title: v.next.key === 'call' ? 'The last show is over. Fame pays next.' : v.next.key === 'union' ? 'The menders strike next scene: all six can be used.' : mend.length ? `Off to be mended: the ${list(mend)}. Not next scene!` : 'Nothing to mend. All six can be used next scene.',
      text: 'Held: 2 weaker. Ripped: sewn to 7. The rest: 1 stronger. Always 3 to 8.', width: 1160, height: 82, titleSize: 30, textSize: 23, tone: 'paper' }, { x: 128, y: 570, enter: 'rise', exit: 'down', z: 12 });
    await nap(run, 900);
    for (const [i, b] of v.beasts.entries()) {
      const w = v.wardrobe[i]; as(b, i, true); if (w.outcome !== 'rested') { const t = { held: 'Held', ripped: 'Ripped', half: 'Only half came' }[w.outcome]; put('tag' + i, t, () => A.chip({ text: t, tone: { held: 'good', ripped: 'bad', half: 'paper' }[w.outcome] }), { x: UNIT.x(i) + (w.outcome === 'half' ? 6 : 52), y: 330, enter: 'pop', z: 7, cls: 'tilt' }); }
      ears(() => (w.outcome === 'held' ? S.pluck(5) : w.outcome === 'ripped' ? noise(0.15, { freq: 1800, volume: 0.2 }) : S.pluck(1))); await nap(run, 260);
    }
  }

  // ------------------------------------------------------------ curtain call
  const LX = (i) => 86 + 212 * i;
  function lineup(v, shownFame) {
    const max = Math.max(1, ...v.beasts.map((b) => b.fame));
    v.beasts.forEach((b, i) => {
      const k = 'show' + i; if (!pieces.has(k)) put(k, b.beast, () => { const s = limbs(A.beast({ kind: b.beast, rear: b.owners[0], front: b.owners[1], struts: [2, 2], seam: b.seam, size: 210 }), [2, 2]); return s; }, { on: act, x: LX(i), y: 486, enter: 'left', delay: (5 - i) * 130, z: 3, cls: 'show' }); else if (pass) pass.add(k);
      put('lad' + i, 'f' + shownFame[i], () => A.fameLadder({ kind: b.beast, shown: shownFame[i], max, size: 156 }), { x: LX(i) + 24, y: 174, enter: 'drop', change: 'none', exit: 'up', z: 4 });
      put('own' + i, b.beast + b.owners, () => h('div.owners', A.sign({ width: 192, height: 86, tone: 'paper' }), h('b', b.name), h('div', b.owners.map((s) => h('span', api.token(P[s], 20), nm(s))))), { x: LX(i) + 2, y: 664, enter: 'rise', z: 16 });
    });
  }
  async function call(run, v) {
    const full = v.beasts.map((b) => b.fame), before = v.players.map((p) => p.applause), won = v.prizes[v.prizes.length - 1]; const fresh = v.step !== 'lineup' && v.step !== 'none' && won;
    if (fresh) before.forEach((_, i) => { before[i] -= won.gains[i]; });
    const dressed = ladder && set === 'finale'; ladder = { done: true };
    const wear = (vals, f) => sweep(() => { plaques(v, { compact: true, values: vals }); lineup(v, f); v.prizes.slice(0, fresh ? -1 : undefined).forEach(pin); if (pieces.has('say')) pass.add('say'); if (pieces.has('quip') ) pass.add('quip'); asleep(); });
    const pin = (z) => z.beasts.forEach((b) => { const i = v.beasts.findIndex((q) => q.beast === b.beast); put('prize' + i, 'p' + z.place, () => A.prize({ place: z.place, size: 118 }), { x: LX(i) - 2, y: 540, enter: 'pop', z: 18 }); });
    const lit = v.step === 'lineup' ? full.map(() => 0) : full;
    await change(run, 'finale', () => { scenery('finale'); wear(before, lit); }); if (dressed) wear(before, lit);
    ladder = { done: true };
    if (v.step === 'lineup') {
      say('Fame pays now. Which two animals did the public love?', 'Level at the end? Whoever was the back end most wins, then tomatoes.'); ears(() => sound('drum')); await nap(run, 1100); const max = Math.max(1, ...full), gap = 3000 / max;
      for (let f = 1; f <= max; f++) { lineup(v, full.map((x) => Math.min(x, f))); ears(() => S.bulb(f)); await nap(run, gap); }
    } else if (v.step === 'none') say('No costume became famous.', 'Nobody is paid.');
    else if (won) {
      const first = won.place === 1, own = [...new Set(won.beasts.flatMap((b) => b.owners))], tie = won.beasts.length > 1; quip(null); say(first ? 'And first prize goes to...' : 'Second prize goes to...', null, first ? 'oxblood' : 'teal'); ears(() => sound('drum')); await nap(run, 1300);
      pin(won); say(`${first ? 'First' : 'Second'} prize: the ${list(won.beasts.map((b) => b.name))}!`, tie ? `A tie. ${won.amount} to each owner.${won.gains.map((g, i) => (g > won.amount ? ` ${nm(i)} owns ${g > 2 * won.amount ? 'three' : 'two'}: ${g}.` : '')).join('')}` : `${won.amount} each for ${names(own)}.`, first ? 'gold' : 'paper'); ears(() => { first ? S.fan() : sound('good'); clap(first ? 60 : 30, 0.14); });
      won.beasts.forEach((b) => { const p = pieces.get('show' + v.beasts.findIndex((q) => q.beast === b.beast)); if (p && !quick()) { p.inner.classList.remove('is-bowing'); void p.inner.offsetWidth; p.inner.classList.add('is-bowing'); } });
      await fling(run, won.beasts.flatMap((b) => { const i = v.beasts.findIndex((q) => q.beast === b.beast); return b.owners.map((s) => ({ x: LX(i) + 100, y: 600, seat: s, text: '+' + won.amount })); }));
      plaques(v, { compact: true });
    }
  }
  // Applause flying to plaques on the apron
  async function fling(run, all) {
    if (!quick() && !calm) all.forEach((f, i) => { const el = h('div.fly', A.chip({ text: f.text, tone: 'gold' })); hud.append(el); const x = APRON(f.seat) + 220; el.animate([{ transform: `translate(${f.x}px,${f.y}px) scale(.6)` }, { transform: `translate(${(f.x + x) / 2}px,${f.y - 200}px) scale(1.5)`, offset: 0.5 }, { transform: `translate(${x}px,770px) scale(.8)` }], { duration: 850 * run.k, delay: i * 110 * run.k, easing: 'ease-in-out', fill: 'both' }).finished.then(() => el.remove(), () => el.remove()); });
    await nap(run, 900 + all.length * 110); ears(() => sound('coin'));
  }

  // ------------------------------------------------------------ the secret patrons
  async function patrons(run, v) {
    const vals = v.players.map((p) => p.applause), cur = v.portraits[v.now], X = (i) => 128 + 300 * i; if (cur) vals[cur.seat] -= cur.points;
    const frame = (p, i, o) => put('por' + i, JSON.stringify(o || p), () => (o && o.both ? h('div.both', A.patronFrame({ kind: p.beast, player: who(p.seat), size: 280 }), h('div.cloth', A.patronFrame({ covered: true, player: who(p.seat), size: 280 }))) : A.patronFrame({ kind: p.beast, covered: o ? o.covered : p.covered, player: who(p.seat), amount: p.covered || (o && o.covered) ? null : p.points, size: 280 })), { x: X(i), y: 200, enter: 'drop', delay: i * 120, change: 'none', exit: 'up', z: 6 });
    const wall = () => sweep(() => { plaques(v, { compact: true, values: vals }); if (pieces.has('say')) pass.add('say'); v.portraits.forEach((p, i) => { frame(p, i, i === v.now ? { covered: true } : { covered: p.covered }); put('lab' + i, nm(p.seat), () => A.sign({ title: nm(p.seat), width: 210, height: 54, titleSize: 30, tone: 'paper' }), { x: X(i) + 22, y: 582, enter: 'rise', z: 9 }); }); asleep(); });
    if (set === 'finale') { scenery('finale', false, -1); act.replaceChildren(); for (const k of [...pieces.keys()]) if (/^show/.test(k)) pieces.delete(k); wall(); } else await change(run, 'finale', () => { scenery('finale', false, -1); wall(); });
    if (!cur) { say('Everyone was secretly backing', "somebody else's costume."); ears(S.paper); return; }
    const i = v.now; say(`${nm(cur.seat)} was secretly backing...`); light(X(i) + 135); ears(() => sound('drum')); await nap(run, 1250);
    frame(cur, i, { both: 1 }); const cloth = pieces.get('por' + i).inner.querySelector('.cloth'); ears(S.curtain); if (cloth && !quick()) { cloth.classList.add('off'); }
    say(`${nm(cur.seat)} was secretly backing the ${cur.name}`); await nap(run, 850); frame(cur, i, { covered: false, paid: cur.points });
    const p = pieces.get('por' + i); const star = p.inner.querySelector('svg') && p.inner.querySelector('svg').lastElementChild; anim(star, [{ opacity: 0 }, { opacity: 1 }], 200); say(`${nm(cur.seat)} was secretly backing the ${cur.name}: +${cur.points}${cur.paid ? '!' : '. Bad luck.'}`, null, cur.paid ? 'gold' : 'paper');
    ears(() => (cur.paid ? (sound('good'), clap(26, 0.12)) : sound('bad'))); if (cur.paid) { await fling(run, [{ x: X(i) + 200, y: 470, seat: cur.seat, text: '+' + cur.points }]); } plaques(v, { compact: true });
  }

  // ------------------------------------------------------------ the programme
  const ORD = ['', '1st', '2nd', '3rd', '4th'];
  async function programme(run, v) {
    const dress = () => {
      scenery('finale', false, 385); act.replaceChildren(); stage = { scene: 'end', played: 0, cast: [] }; for (const k of [...pieces.keys()]) if (/^show/.test(k)) pieces.delete(k);
      sweep(() => {
        const win = names(v.winners), best = v.final[0];
        put1('champ', { title: v.winners.length > 1 ? `${win} share the bow!` : `${win} wins!`, text: v.tieBreak === 'rear' ? `Level on applause, but ${win} was the back end more often.` : v.tieBreak === 'tomatoes' ? `Level on applause, but ${win} kept more tomatoes.` : `with ${best.applause} applause`, width: 560, height: 128, titleSize: 58, textSize: 27, tone: 'oxblood' }, { x: 96, y: 98, enter: 'drop', z: 9 });
        put('bill', 'bill', () => h('div.bill', A.sheet({ variant: 'playbill', width: 640, height: 606 }), h('h2', 'The Programme'),
          v.final.map((f) => h('div.score', { class: f.place === 1 ? 'top' : '' }, h('i', ORD[f.place]), h('div.hat', A.hat({ seat: f.seat })), h('div.who', h('b', nm(f.seat)), h('span', `Scenes ${f.fromScenes} + Fame ${f.fromBeasts} + Patron ${f.fromPatron}`)), h('b.sum', f.applause))),
          h('div.honours', v.honours.map((o) => h('div', A.honour({ id: o.key, nameplate: false, size: 74 }), h('p', h('b', o.name), h('span', names(o.seats))))))), { x: 706, y: 90, enter: 'right', z: 8, cls: 'big' });
        if (!calm) put('snow', 'snow', () => h('div.snow', Array.from({ length: 34 }, (_, i) => h('i', { style: { left: (i * 97) % 1440 + 'px', animationDelay: -(i * 0.73) % 9 + 's', animationDuration: 6 + (i % 5) + 's' } }, A.snippet({ i })))), { x: 0, y: 0, z: 2 });
      });
    };
    if (set === 'finale') dress(); else await change(run, 'finale', dress);
    ears(() => { S.fan(); clap(90, 0.16); }); const n = v.bows.length;
    v.bows.forEach((b, i) => { const a = puppet({ kind2: 'whole', beast: b.beast, seats: [b.partner, b.seat], struts: [3, 4], seam: 5, tonight: 5, z: 4 + i }), x = n === 1 ? 385 : 270 + i * (330 / Math.max(1, n - 1)), k = n === 1 ? 1.02 : 0.7, y = n === 1 ? 652 : 580 + i * 40; enterAt(a, 0, y, k); move(a, x, y, k, 1300); ears(() => steps(4, 1200)); a.bow = x; });
    await nap(run, 1400); (stage ? stage.cast : []).forEach((a, i) => { if (n === 1) ribbonsEnd(a, v.bows[i]); a.body.classList.add('is-bowing', 'encore'); }); ears(() => clap(70, 0.14));
  }
  const ribbonsEnd = (a, b) => [b.partner, b.seat].forEach((s, i) => put('rib' + s, 'end', () => A.sign({ title: nm(s), width: 190, height: 50, titleSize: 28, tone: i ? 'gold' : 'paper' }), { x: a.x - 200 + i * 212, y: 664, enter: 'pop', z: 15 }));

  // ------------------------------------------------------------ one-off sounds and flourishes
  function envelope(up) { const el = h('div.fly', A.envelope({ size: 120 })); hud.append(el); if (calm || !hud.animate) return el.remove();
    el.animate(up == null ? [{ transform: 'translate(660px,330px) rotate(-14deg) scale(1.3)', opacity: 0 }, { transform: 'translate(664px,420px) rotate(8deg) scale(1.2)', opacity: 1, offset: 0.3 }, { transform: 'translate(660px,700px) rotate(0) scale(.5)', opacity: 1 }] : [{ transform: 'translate(660px,690px) scale(.4)' }, { transform: `translate(${420 + up * 160}px,-160px) rotate(${up * 20 - 30}deg) scale(1.2)` }], { duration: up == null ? 520 : 800, delay: up == null ? 0 : up * 60, easing: 'ease-in', fill: 'both' }).finished.then(() => el.remove(), () => el.remove()); }
  function heard(e) {
    const n = e.name;
    if (n === 'ready') { sound('tap'); clap(6, 0.07); } else if (n === 'haggle') S.bell(); else if (n === 'done') sound('tick'); else if (n === 'moreTime') { sound('good'); candleMark = -1; } else if (n === 'bell') S.bell();
    else if (n === 'note') { S.paper(); envelope(); } else if (n === 'delivered') { for (let i = 0; i < 4; i++) { noise(0.12, { freq: 2400, volume: 0.14, delay: 0.25 + i * 0.07 }); } setTimeout(() => { if (!dead && last && last.phase === 'orders') for (let i = 0; i < 4; i++) envelope(i); }, 420); }
    else if (n === 'lock' || n === 'unlock') S.latch();
    else if (n === 'prompter') { const el = put1('prompter', { title: 'The prompter filled in for someone.', width: 560, height: 66, titleSize: 28, tone: 'ink' }, { x: 428, y: 500, enter: 'drop', exit: 'up', z: 45 }); setTimeout(() => { if (pieces.get('prompter') === el) drop('prompter'); }, 3600); }
  }
  // The house murmurs while people haggle; a silent film gets a thin piano
  let hum = 0; const house_ = setInterval(() => {
    if (dead) return; candle(); if (paused || !last || last.phase !== 'haggle') return; hum++;
    if (last.silent) { if (hum % 2 === 0) { const t = [659, 784, 880, 784, 659, 587, 523, 587][(hum / 2) % 8]; tone(t, 0.3, { type: 'triangle', volume: 0.06 }); if (hum % 8 === 0) tone(t / 4, 0.4, { type: 'triangle', volume: 0.06 }); } }
    else if (hum % 3 === 0) noise(1.1, { freq: 260 + Math.random() * 260, volume: 0.018, q: 2 });
  }, 260);

  // ------------------------------------------------------------ the prompter's book: which picture belongs to which view
  const keyOf = (v) => [v.phase, v.scene, v.beat, v.step, v.now].join('/');
  const lasts = (v) => (v.phase === 'curtain' ? v.beats[v.beat].ms : { scene: 6000, tally: 20000, patrons: v.now < 0 ? 2600 : 4200, call: v.step === 'lineup' ? 6000 : 5000 }[v.phase] || 0);
  async function play(run, v, prev) {
    if (dead) return; busy = run; if (v.phase !== 'intro') clearInterval(introTimer); if (v.phase !== 'scene' && v.phase !== 'tally') veil.classList.remove('on');
    switch (v.phase) {
      case 'intro': await change(run, 'intro', () => intro(v), { open: false }); break;
      case 'scene': await sceneCard(run, v, prev); break;
      case 'haggle': case 'notes': case 'orders': await change(run, 'wardrobe', () => { scenery('wardrobe', v.silent); wardrobe(v); }); break;
      case 'curtain': await curtain(run, v); break;
      case 'tally': await tally(run, v); break;
      case 'call': await call(run, v); break;
      case 'patrons': await patrons(run, v); break;
      case 'programme': await programme(run, v); break;
    }
  }
  function render(v, info = {}) {
    if (!v || dead) return; paused = !!info.paused; P = (info.players && info.players.length ? info.players : P); timer = info.timer || null; root.classList.toggle('is-paused', paused); root.classList.toggle('is-over', !!info.over);
    const key = keyOf(v), prev = last, first = !lastKey;
    if (key !== lastKey) {
      const left = timer && timer.left != null ? timer.left : null, whole = lasts(v), run = { hurry: false, instant: first, k: left != null && whole ? Math.max(0.14, Math.min(1, left / whole)) : 1 };
      if (first && ['curtain', 'patrons', 'call'].includes(v.phase)) run.instant = false;
      if (current) current.hurry = true; current = run; last = v; lastKey = key;
      chain = chain.then(() => play(run, v, prev)).catch((e) => console.error(e));
    } else {
      last = v; if (v.phase === 'intro') introDraw(v); else if (v.phase === 'haggle' || v.phase === 'notes' || v.phase === 'orders') wardrobe(v); else if (v.phase === 'tally') ticket(v);
    }
    for (const e of info.events || []) heard(e);
  }
  let current = null;
  return { render, destroy() { dead = true; if (current) current.hurry = true; eyes.disconnect(); clearInterval(introTimer); clearInterval(house_); pieces.clear(); } };
}
