// Somebody's Heavy: the shared table. One 1440x848 picture, scaled to the window. Drawn from the view alone; events only add sound.
import * as A from './art.js';
const { PAL, SHAFT, CHAMBER, SIGNPOST, HAUL, DAWN, WALL, VAULT, STAGE } = A, SEATS = [0, 1, 2, 3], BLEED = 160;
const HEAVY = 'cubic-bezier(.5,0,.2,1)', LAND = 'cubic-bezier(.3,0,.2,1.25)', FALL = 'cubic-bezier(.5,0,.9,.6)';
const sum = (l) => l.reduce((a, b) => a + (b || 0), 0), plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function mount(root, api) {
  const { h, players, tone, noise } = api, calm = !!api.reducedMotion, name = (s) => players[s].name;
  const names = (l) => l.map(name).join(l.length > 2 ? ', ' : ' and ');

  // ---------- small tools ----------
  const el = (cls, x, y, ...kids) => h('div', { class: cls, style: { left: x + 'px', top: y + 'px' } }, ...kids);
  const at = (node, x, y, cls = '') => el('it ' + cls, x, y, node);
  const box = (x, y, w, hh, ...kids) => { const e = el('box', x, y, ...kids); e.style.width = w + 'px'; e.style.height = hh + 'px'; return e; };
  const pen = document.createElement('canvas').getContext('2d');
  // Text in the game's slab letters. o: size, color, align, fit (shrink to the width), wrap
  function txt(text, x, y, w, o = {}) {
    let size = o.size || 28;
    if (o.fit !== false && w && !o.wrap) { pen.font = `700 ${size}px ${A.FONT}`; const m = pen.measureText(String(text)).width; if (m > w) size = Math.max(15, Math.floor(size * w / m * 10) / 10); }
    const e = h('div.t', { class: `${o.align || ''} ${o.wrap ? 'wrap' : ''}`, style: { left: x + 'px', top: y + 'px', width: w ? w + 'px' : null, fontSize: size + 'px', color: o.color || null } }, String(text));
    return e;
  }
  // Freezes a drawing into a picture the browser paints only once
  const frozen = new Map();
  function still(key, make) {
    let f = frozen.get(key);
    if (!f) { const s = make(), w = +s.getAttribute('width'), hh = +s.getAttribute('height'); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); if (s.getAttribute('overflow') !== 'hidden' && !s.classList.contains('sh-scene')) { const m = 26, k = (s.viewBox.baseVal.width || w) / w, b = s.viewBox.baseVal; s.setAttribute('viewBox', `${b.x - m * k} ${b.y - m * k} ${b.width + 2 * m * k} ${b.height + 2 * m * k}`); s.setAttribute('width', w + 2 * m); s.setAttribute('height', hh + 2 * m); f = { m }; } else f = { m: 0 };
      Object.assign(f, { w: w + 2 * f.m, h: hh + 2 * f.m, url: URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(s)], { type: 'image/svg+xml' })) }); f.keep = new Image(); f.keep.src = f.url; frozen.set(key, f); }
    return h('img', { src: f.url, width: f.w, height: f.h, alt: '', draggable: 'false', style: { margin: f.m ? `-${f.m}px` : null } });
  }
  // Drawn twice, two pixels apart, so that no hairline shows where the mirrored edges of a scene begin
  const scene = (key, make) => { const f = () => still(key, () => make({ bleed: BLEED })); return el('it', -BLEED, 0, at(f(), 2, 0), at(f(), 0, 0)); };
  // Pictures made of rays or rings are enlarged about their centre instead, because their mirrored edges would show a kink
  const wide = (key, make, cy) => { const k = 1 + 2 * BLEED / 1440, pic = still(key, () => { const s = make({}); s.setAttribute('width', 1440 * k); s.setAttribute('height', 848 * k); return s; }); return el('it', -BLEED, cy * (1 - k), pic); };
  const relicPic = (r, size, state = 'normal', o = {}) => still(`relic ${r.id} ${size} ${state} ${o.shadow ? 1 : 0}`, () => A.relic(r.weight, r.floor, { size, state, ...o }));
  const coin = (v, size = 44) => still(`coin ${v} ${size}`, () => A.coin(v, { size }));
  const emblem = (s, size, state = 'lit') => still(`lantern ${s} ${size} ${state}`, () => A.lantern(s, { size, state, rays: false }));
  const icon = (n, size, color = PAL.bone) => still(`icon ${n} ${size} ${color}`, () => A.icon(n, { size, color }));
  const sheet = (kind, w, hh, o = {}) => still(`${kind} ${w} ${hh} ${JSON.stringify(o)}`, () => A[kind](w, hh, o));
  const big = (text, height, color = PAL.bone, o = {}) => still(`big ${text} ${height} ${color} ${JSON.stringify(o)}`, () => A.lettering(text, { height, color, ...o }));
  // Carved word, centred on x
  const word = (text, x, y, height, color, o) => { const e = el('num', x - 600, y, big(text, height, color, o)); e.style.width = '1200px'; e.style.height = height + 'px'; return e; };

  function move(node, frames, ms, o = {}) { // one-off movement; the node's own style is already the end state unless keep is set
    if (calm && o.keep) { const f = frames[frames.length - 1]; if (/px/.test(f.transform || '')) node.style.opacity = 0; }
    if (calm || !node.animate) return { finished: Promise.resolve(), cancel() {} };
    const a = node.animate(frames, { duration: ms, easing: HEAVY, fill: o.keep ? 'both' : 'backwards', ...o }); a.finished.catch(() => {}); return a;
  }
  const pop = (node, delay = 0, from = 0.2) => move(node, [{ transform: `scale(${from})`, opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.75 }, { transform: 'scale(1)', opacity: 1 }], 380, { delay });
  const slam = (node, delay = 0) => move(node, [{ transform: 'scale(1.8)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 160, { delay, easing: 'cubic-bezier(.6,0,1,.6)' });
  const dropIn = (node, delay = 0, dy = -60) => move(node, [{ transform: `translateY(${dy}px)`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 460, { delay, easing: LAND });
  const shake = (px = 3) => move(setEl, [0, 1, -1, 1, -0.6, 0.4, 0].map((k) => ({ translate: `${k * px}px ${-k * px * 0.6}px` })), 260, { easing: 'linear' });

  // Timers that die with their scene, so nothing late can land on the next picture
  const life = () => { const list = new Set(); return { after(ms, fn) { const t = setTimeout(() => { list.delete(t); fn(); }, ms); list.add(t); return t; }, every(ms, fn) { const t = setInterval(fn, ms); list.add(t); return t; }, end() { for (const t of list) { clearTimeout(t); clearInterval(t); } list.clear(); } }; };
  const table = life();

  // A carved number that counts one unit at a time
  function counter(x, y, w, height, color, blank = '?') {
    const e = el('num', x, y); let now, t; e.style.width = w + 'px'; e.style.height = height + 'px';
    const show = (n) => { now = n; e.replaceChildren(big(n == null ? blank : n, height, n == null ? PAL.rock3 : color, { seed: 5 })); };
    return { el: e, get now() { return now; }, to(n, animate, step = 60) {
      if (n === now && !t) return; clearInterval(t); t = null; if (!animate || calm || n == null || now == null && !(now = 0) && n === 0) return show(n);
      const d = n > now ? 1 : -1; t = setInterval(() => { if (now === n) { clearInterval(t); t = null; move(e, [{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }], 300); return; } show(now + d); tone(d > 0 ? 180 + now * 9 : 460 - now * 6, 0.05, { type: 'square', volume: 0.035 }); }, step);
    }, end() { clearInterval(t); } };
  }

  // ---------- the standing picture ----------
  const setEl = h('div.set'), layer = (cls = '') => h('div.layer', { class: cls }), shade = () => h('div.shade');
  const back = layer('stand'), actBack = layer('stand'), right = layer('stand'), acts = layer('stand'), left = layer('stand'), shadeAll = shade(), fulls = layer(), foot = layer(), fx = layer(), flash = shade(), shadeShaft = shade();
  setEl.append(back, shadeShaft, actBack, right, acts, left, shadeAll, fulls, foot, fx, flash);
  root.append(h('div.view', setEl)); flash.style.background = PAL.bone; flash.style.transition = 'none'; fx.style.pointerEvents = 'none';
  back.append(scene('shaft', (o) => A.shaftScene({ floor: 0, ...o })));
  const covers = [1, 2, 3, 4].map((n) => { const y = SHAFT.level[n] - 126, pair = [box(388, y, 224, 134), box(828, y, 224, 134)]; pair.forEach((p) => p.classList.add('floorshade')); return pair; });
  const shelves = h('div.layer'); back.append(shelves, ...covers.flat());

  // paper on the temples: what a rope can do, and what the last lift said
  const ring = h('div.ring', { style: { width: '54px', height: '80px', top: '46px', left: '908px', opacity: 0 } });
  back.append(at(sheet('paper', 176, 100), 374, 26), txt('A fresh rope', 384, 38, 150, { size: 25, align: 'mid', color: PAL.ink }), txt('12 to 28', 384, 70, 150, { size: 34, align: 'mid', color: PAL.clay }),
    at(sheet('paper', 186, 122), 884, 14), txt('Weight to spare', 897, 25, 154, { size: 21, align: 'mid', color: PAL.ink }), ...['calm', 'creaking', 'screaming'].flatMap((c, i) => [at(still('clue46 ' + c, () => A.clue(c, { size: 46 })), 898 + i * 54, 47), txt(['6+', '2-5', '0-1'][i], 894 + i * 54, 97, 54, { size: 25, align: 'mid', color: PAL.ink })]), ring);

  // the lift: rope, glow and cage move as one; everything above the picture is cut off, so the rope never needs to change length
  const cord = el('it cord', 706, -760), hang = h('div.hang', { style: { left: '0', top: '0' } }), lean = h('div.lean', { style: { left: '618px', top: '0', width: '204px', height: '180px' } }, hang);
  const glow = at(still('glow', () => A.glow({ size: 440 })), 500, -130, 'fade'), lift = h('div.lift', cord, glow, lean); back.append(lift);
  let cageKey = '', ropeKey = '';
  function drawLift(v, animate, prev) {
    const dark = /dark/.test(v.step || ''), mood = v.phase === 'hold' ? { calm: 'smug', creaking: 'innocent', screaming: 'shock' }[v.show.clue.key] : v.phase === 'descend' ? 'innocent' : 'sly', out = dark || v.phase === 'throw' || v.phase === 'throwReveal';
    const key = [Math.round(v.load / 4), mood, out].join(); if (key !== cageKey) { cageKey = key; hang.replaceChildren(A.cage({ size: SHAFT.cageWidth, load: v.load, mood, lit: SEATS.map(() => (out ? 0 : 1)) })); }
    const state = v.phase === 'hold' ? v.show.clue.key : 'calm', strain = Math.min(1, v.load / 28), rk = [state, strain > 0.6 ? 0.8 : strain > 0.3 ? 0.5 : 0.2].join(); if (rk !== ropeKey) { ropeKey = rk; cord.replaceChildren(still('rope ' + rk, () => A.rope(766, { width: 28, state, strain: +rk.split(',')[1] }))); }
    lift.className = 'lift is-' + state; glow.style.opacity = out ? 0 : 1;
    const l = A.cageLean(v.load); lean.style.transform = `translateY(${l.sag}px) rotate(${l.deg}deg)`;
    const y = A.cageAt(v.floor).y, from = prev ? A.cageAt(prev.floor).y : y; lift.style.transform = `translateY(${y}px)`;
    if (animate && from !== y) move(lift, [{ transform: `translateY(${from}px)` }, { transform: `translateY(${y}px)` }], v.phase === 'hold' ? 2100 : 2500);
    const lit = v.floor; covers.forEach((pair, i) => pair.forEach((c) => { c.style.opacity = i + 1 === lit ? 0 : v.floor === 0 ? 0.3 : 0.56; }));
  }
  let shelfKey = '';
  function drawShelves(v) { // the relics standing on the four floors
    const flat = v.shaft.flatMap((f) => f.relics.map((r) => r.id + r.status)).join() + v.floor + ['argue', 'throw', 'throwReveal', 'hold'].includes(v.phase); if (flat === shelfKey) return; shelfKey = flat;
    const busy = ['argue', 'throw', 'throwReveal', 'hold'].includes(v.phase);
    shelves.replaceChildren(...v.shaft.flatMap((f) => f.relics.map((r, i) => (r.status === 'taken' || r.status === 'crumbled' || (busy && f.floor === v.floor) ? null : at(relicPic(r, 60, { there: 'normal', left: 'dark', unknown: 'unknown' }[r.status]), SHAFT.slots[i] - 30, SHAFT.level[f.floor] - 64)))).filter(Boolean));
  }

  // left stone: what we weigh, and every relic in the cage by weight (column) and floor (row)
  const RACK = { x: (r) => 46 + (r.weight - 1) * 61, y: (r) => 244 + (r.floor - 1) * 117 }, load = counter(40, 78, 306, 124, PAL.ochre);
  const rack = h('div.layer'), rackItems = new Map(), mystery = at(still('mystery', () => A.relic('cup', 1, { size: 200, state: 'unknown' })), 96, 330);
  left.append(at(sheet('stonePanel', 346, 706), 24, 20), txt('WE WEIGH', 40, 42, 306, { size: 30, align: 'mid' }), load.el, rack);
  const ghosts = [1, 2, 3, 4].flatMap((f) => [1, 2, 3, 4, 5].map((w) => ({ id: `${f}-${w}`, floor: f, weight: w }))).map((r) => at(relicPic(r, 58, 'ghost'), RACK.x(r), RACK.y(r)));
  const heads = [1, 2, 3, 4, 5].map((n) => at(still('hpips' + n, () => A.pips(n, { size: n * 11.5 })), 75 + (n - 1) * 61 - n * 5.75, 218));
  const planks = [1, 2, 3, 4].map((f) => at(still('shelf' + f, () => A.plank(310, 24, { nails: false, seed: 10 + f, tone: A.mix(A.MATERIALS[f - 1] ? PAL[A.MATERIALS[f - 1]] : PAL.wood, PAL.ink, 0.22) })), 42, RACK.y({ floor: f }) + 53));
  function drawRack(v, animate) {
    const list = v.cage && v.cage.concat(v.phase === 'grab' && v.step !== 'load' && v.show.taken ? v.show.taken : []);
    if (!list) { rack.replaceChildren(mystery); rackItems.clear(); return; }
    if (!rack.contains(ghosts[0])) rack.replaceChildren(...heads, ...planks, ...ghosts);
    const ids = new Set(list.map((r) => r.id));
    for (const [id, e] of rackItems) if (!ids.has(id)) { rackItems.delete(id); const gone = move(e, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-14px) rotate(-8deg)', opacity: 1, offset: 0.25 }, { transform: 'translateY(160px) rotate(50deg)', opacity: 0 }], 520, { easing: 'ease-in', keep: true }); gone.finished.then(() => e.remove()); }
    for (const r of list) if (!rackItems.has(r.id)) { const e = el('it', RACK.x(r), RACK.y(r), at(relicPic(r, 58), 0, 0), at(coin(r.value, 40), 9, 58)); e.style.width = '58px'; e.style.height = '98px'; rackItems.set(r.id, e); rack.append(e); if (animate) pop(e, 480); }
  }

  // right stone: what we say, and the four name boards
  const claims = counter(1086, 78, 306, 124, PAL.bone);
  right.append(at(sheet('stonePanel', 346, 706), 1070, 20), txt('WE SAY IT HOLDS', 1086, 42, 306, { size: 30, align: 'mid' }), claims.el);
  const boards = SEATS.map((s) => {
    const lamp = h('div.flame', { style: { left: '12px', top: '9px' } }), purse = el('it', 92, 50), search = el('it', 142, 52), said = el('num', 210, 38), mark = el('it', 64, -12), crown = el('it', 20, -26), was = el('it', 188, 46);
    said.style.width = '92px'; said.style.height = '60px';
    const e = h('div.board', { style: { left: '1086px', top: 226 + s * 117 + 'px' } }, at(still('plaque' + s, () => A.plaque(s, 308, 108)), 0, 0), lamp, txt(name(s), 96, 11, 200, { size: 28 }), purse, search, was, said, mark, crown); right.append(e);
    const old = {}; const on = (k, val, fn) => { if (old[k] !== val) { const first = !(k in old); old[k] = val; fn(first); } };
    return (v, animate) => {
      const p = v.players[s], asked = v.done != null, need = v.waiting.includes(s), best = Math.max(...v.players.map((q) => q.banked));
      e.classList.toggle('wanted', asked && need);
      on('lamp', !(asked && !need && v.phase === 'throw'), () => lamp.replaceChildren(emblem(s, 58, old.lamp ? 'lit' : 'dim')));
      on('mark', asked && !need, () => { mark.replaceChildren(old.mark ? still('ready', () => A.icon('ready', { size: 44, color: PAL.calm })) : ''); if (old.mark && animate) pop(mark); });
      on('purse', p.banked, (first) => { purse.replaceChildren(coin(p.banked, 48)); if (!first && animate) pop(purse); });
      on('search', p.searchUsed, () => search.replaceChildren(still('token' + p.searchUsed, () => A.searchToken({ size: 44, spent: p.searchUsed }))));
      on('crown', best > 0 && p.banked === best, () => crown.replaceChildren(old.crown ? icon('crown', 44, PAL.gold) : ''));
      on('said', p.claim, (first) => {
        const put = () => said.replaceChildren(big(p.claim == null ? '?' : p.claim, 60, p.claim == null ? PAL.rock3 : PAL.bone, { seed: 5 }));
        if (first || !animate || calm) return put();
        move(said, [{ transform: 'rotateX(0) scale(1)' }, { transform: 'rotateX(90deg) scale(1.3)' }], 170, { easing: 'ease-in' }).finished.then(() => { put(); move(said, [{ transform: 'rotateX(-90deg) scale(1.3)' }, { transform: 'rotateX(0) scale(1)' }], 260, { easing: LAND }); }, put);
      });
    };
  });

  // bottom plank: phase, one line, who is ready
  const title = el('num', 48, 762), line = h('div.t.wrap', { style: { top: '751px', height: '74px', display: 'flex', alignItems: 'center', fontSize: '30px' } }), trip = txt('', 1120, 756, 262, { size: 26, align: 'end', fit: false }), ready = txt('', 1120, 788, 262, { size: 30, align: 'end', color: PAL.gold, fit: false });
  const lineText = h('span'); line.append(lineText);
  title.style.height = '54px'; title.style.justifyContent = 'flex-start';
  foot.append(at(sheet('plank', 1392, 98), 24, 742), title, line, trip, ready); foot.style.transition = `transform .45s ${HEAVY}`;
  let titleKey = '';
  function drawFoot(v, animate) {
    const hide = ['haul', 'snap', 'surface', 'final'].includes(v.phase); foot.style.transform = hide ? 'translateY(130px)' : 'none'; if (hide) return;
    if (titleKey !== v.title) { titleKey = v.title; let svg = A.lettering(v.title, { height: 54 }), w = +svg.getAttribute('width'); if (w > 430) { svg = A.lettering(v.title, { height: 54 * 430 / w }); w = 430; } title.replaceChildren(svg); line.style.left = 48 + w + 26 + 'px'; line.style.width = 1140 - 48 - w - 46 + 'px'; if (animate) { dropIn(title, 0, 40); dropIn(line, 90, 40); } }
    lineText.textContent = v.line; trip.textContent = v.phase === 'deal' ? '' : v.times > 1 ? 'Last trip: coins x2' : `Expedition ${v.expedition} of ${v.expeditions}`;
    ready.textContent = v.done == null ? '' : `${v.done} of 4 ${['deal', 'reach', 'vote', 'throw'].includes(v.phase) ? 'locked in' : 'done'}`;
  }

  // ---------- pictures laid over the shaft ----------
  // Each maker returns {key, el, update(view, animate, before)}; it is kept while the key stays the same.
  const strip = (lines, y, w = 660) => { const hh = 32 + lines.length * 42; return box(720 - w / 2, y, w, hh, at(sheet('paper', w, hh), 0, 0), ...lines.map((l, i) => txt(l, 24, 15 + i * 42, w - 56, { size: 31, align: 'mid', color: PAL.ink }))); };

  // Before the last rope everybody should see who gains if it snaps
  function stakes(v) {
    if (v.expedition < v.expeditions) return ['Four new strands. Same four liars.'];
    const best = Math.max(...v.players.map((p) => p.banked)), top = SEATS.filter((s) => v.players[s].banked === best);
    return ['What you bank on this trip counts twice!', ...(!best ? ['Nobody has a single coin yet.'] : top.length === 4 ? [`All four of you have ${plural(best, 'coin')}.`]
      : [`${names(top)} ${top.length > 1 ? 'lead' : 'leads'} with ${plural(best, 'coin')}.`, 'If this rope snaps, that may be enough.'])];
  }
  function dealAct(v) {
    const first = v.expedition === 1, e = h('div.act');
    if (first) { const t = at(still('title', () => A.title({ size: 560 })), 440, 196); e.append(t); t.dataset.in = 1; } else e.append(at(sheet('banner', 640, 150, { color: v.expedition === 3 ? PAL.clay : PAL.wood }), 400, 230), word(v.expedition === 3 ? 'Last rope' : 'New rope', 720, 246, 86));
    const steps = first ? ['Your phone shows what your strand can hold.', 'Tell the table a number, 0 to 8.', 'It does not have to be true.'] : [...stakes(v), 'Now tell the table a number.'];
    e.append(strip(steps, first ? 490 : 420, 640));
    return { el: e, update(w, animate) { if (animate) [...e.children].forEach((c, i) => dropIn(c, 200 + i * 160, -120)); this.update = () => {}; } };
  }

  function chamberAct(v, t) {
    const K = 0.94, X = 363, Y = 150, e = h('div.act'), n = v.floor, room = h('div', { style: { left: X + 'px', top: Y + 'px', width: '760px', height: '430px', transform: `scale(${K})`, transformOrigin: '0 0' } }), wrap = h('div.layer', room), items = new Map();
    room.append(at(still('chamber' + n, () => A.chamber(n)), 0, 0)); e.append(wrap); wrap.style.transformOrigin = `720px ${SHAFT.level[n] - 60}px`;
    const night = h('div.night', { style: { left: '4px', top: '4px', width: '752px', height: '420px', opacity: 0, clipPath: 'polygon(1% 98%,0 20%,5% 7%,14% 1%,86% 1%,95% 8%,100% 21%,99% 98%)' } }), folk = h('div', { style: { left: 0, top: 0, width: '1440px', height: '762px', overflow: 'hidden' } }), note = h('div.layer');
    v.shaft[n - 1].relics.forEach((r, i) => { const s = CHAMBER.slots[i], holder = box(s.x - 64, s.y - 124, 128, 128); items.set(r.id, { r, holder, state: null, x: X + (s.x - 64) * K, y: Y + (s.y - 124) * K }); room.append(holder);
      const p = still(`cpips${n}`.concat(r.weight), () => A.pips(r.weight, { size: r.weight * 20 })); room.append(at(p, s.x - r.weight * 10, s.y + 30), at(coin(r.value, 62), s.x - 31, s.y + 56)); });
    room.append(night); e.append(folk, note);
    const legend = [at(still('legendpips', () => A.pips(3, { size: 66 })), 196, 60), txt('weight', 272, 55, 0, { size: 29, color: PAL.bone }), at(coin('', 38), 426, 52), txt('coins', 474, 55, 0, { size: 29, color: PAL.gold })]; const lb = h('div.night', { style: { left: '16px', top: '46px', width: '728px', height: '50px', opacity: 0.93 } }); room.insertBefore(lb, room.children[1]); legend.forEach((x) => room.insertBefore(x, night));
    let folkKey = '';
    const put = (it, state) => { it.state = state; it.holder.replaceChildren(...(state === 'gone' ? [] : [relicPic(it.r, 128, state, { shadow: state === 'normal' })])); };
    return { el: e, update(w, animate, before) {
      if (animate && !before) move(wrap, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 520, { easing: LAND });
      night.style.opacity = w.phase === 'grab' && w.step === 'dark' ? 0.94 : 0;
      const now = w.shaft[n - 1].relics;
      now.forEach((r, i) => { const it = items.get(r.id), want = { there: 'normal', left: 'dark', taken: 'gone', crumbled: 'gone', unknown: 'unknown' }[r.status]; if (it.state === want) return; const was = it.state;
        if (animate && r.status === 'taken' && was) { put(it, 'gone'); fly(r, it, i * 90); return; }
        if (animate && r.status === 'crumbled' && was && was !== 'gone') { put(it, 'cracked'); it.state = 'gone'; const first = now.filter((q) => q.status === 'crumbled').indexOf(r) * 420;
          t.after(first, () => { move(it.holder, [0, -5, 6, -6, 5, 0].map((x) => ({ transform: `translateX(${x}px) rotate(${x / 2}deg)` })), 330, { iterations: 2, easing: 'linear' }); t.after(calm ? 10 : 660, () => { let k = 0; const step = () => { it.holder.replaceChildren(A.dust({ size: 128, floor: n, t: k / 9 })); it.holder.style.opacity = 1 - Math.max(0, k - 6) * 0.3; if (k++ < 9) t.after(90, step); else it.holder.replaceChildren(); }; step(); }); });
          return; }
        put(it, want); if (animate && !before) pop(it.holder, 260 + i * 80); });
      // four hunters talk below the ledge; in the dark there are only hands
      const talk = w.phase === 'haggle', hands = w.phase === 'reach' || (w.phase === 'grab' && w.step === 'dark'), up = w.phase === 'grab', fk = [w.phase, up, hands, w.waiting.join()].join();
      if (fk !== folkKey) { const had = folkKey.split(',')[0]; folkKey = fk;
        if (talk) { if (had !== 'haggle') { folk.replaceChildren(...SEATS.map((s) => h('div.bob', { style: { left: 418 + s * 158 + 'px', top: '582px', animationDelay: -s * 0.7 + 's' } }, still('hunter' + s, () => A.hunter(s, { size: 138, mood: s % 2 ? 'innocent' : 'sly', look: s < 2 ? 1 : -1 }))))); if (animate) [...folk.children].forEach((c, i) => move(c, [{ translate: '0 170px' }, { translate: '0 0' }], 480, { delay: 300 + i * 90, easing: LAND })); } }
        else if (hands) { if (had !== 'reach' && had !== 'grab') folk.replaceChildren(...SEATS.map((s) => h('div.rise', { style: { left: 402 + s * 162 + 'px', top: '500px' } }, h('div.reachy', { style: { left: 0, top: 0, animationDelay: -s * 0.4 + 's' } }, still('hand' + s, () => A.reachingHand({ who: s, size: 150 })), at(still('sleeve' + s, () => A.symbol(s, { size: 46, color: PAL.bone, bg: A.LANTERNS[A.SEAT_LANTERNS[s]].dark, outline: true })), 52, 158))))); [...folk.children].forEach((c, s) => { c.style.transform = `translateY(${up ? 0 : w.waiting.includes(s) ? 96 : 22}px)`; }); }
        else if (animate && had === 'grab') { [...folk.children].forEach((c) => { c.style.transform = 'translateY(290px)'; }); t.after(520, () => folk.replaceChildren()); }
        else folk.replaceChildren(); }
      const lines = (w.phase === 'grab' && w.show.lines) || []; if (lines.length && !note.children.length) { const s = strip(lines, lines.length > 1 ? 596 : 616, 690); note.append(s); if (animate) dropIn(s, w.step === 'crumble' ? 700 : 150, 60); }
    } };
  }
  function fly(r, from, delay) { // a taken relic shoots from its stone to its place in the rack
    const e = at(relicPic(r, 128), 0, 0); e.style.transformOrigin = '0 0'; fx.append(e); const x1 = RACK.x(r), y1 = RACK.y(r);
    const a = move(e, [{ transform: `translate(${from.x}px,${from.y}px) scale(.94)` }, { transform: `translate(${from.x - 20}px,${from.y - 60}px) scale(1.06)`, offset: 0.25 }, { transform: `translate(${x1}px,${y1}px) scale(.453)` }], 620, { delay, keep: true }); a.finished.then(() => e.remove(), () => e.remove());
  }

  function signAct(v, t) {
    const K = 1.32, X = 430, Y = 180, e = h('div.act'), s = v.show || {}, post = at(still('signpost', () => A.signpost({ size: 440 * K })), X, Y), arm = (a) => [X + a.x * K, Y + a.y * K, a.w * K], U = arm(SIGNPOST.up), D = arm(SIGNPOST.deeper), count = h('div.layer');
    const up = h('div.layer.fade'), deep = h('div.layer.fade'); let known = false;
    e.append(post, up, deep, count);
    const write = (w) => { const q = w.show && w.show.up && w.show.up.hauls ? w.show : { up: { hauls: w.floor }, deeper: { bonus: 3 } };
      up.append(at(icon('up', 66), U[0] + U[2] / 2 - 130, U[1] + 3), at(icon('up', 66), U[0] + U[2] / 2 + 56, U[1] + 3), word('Up', U[0] + U[2] / 2 - 4, U[1] + 6, 62), txt(`${plural(q.up.hauls, 'lift')} to daylight`, U[0], U[1] + 76, U[2] - 8, { size: 31, align: 'mid', color: PAL.bone }));
      deep.append(at(icon('deeper', 48), D[0] - 4, D[1] + 10), at(icon('deeper', 48), D[0] + D[2] - 60, D[1] + 10), word('Deeper', D[0] + D[2] / 2 - 10, D[1] + 4, 62), txt(`+${q.deeper.bonus} coins a relic, 1 more lift`, D[0], D[1] + 74, D[2] - 6, { size: 31, align: 'mid', color: PAL.bone })); }; write(v);
    return { el: e, update(w, animate, before) {
      if (animate && !before) { dropIn(post, 0, 500); dropIn(up, 260, -40); dropIn(deep, 360, -40); }
      if (w.phase !== 'voteReveal' || w.step !== 'count' || known) return; known = true;
      const { deeper, up: ups, goes } = w.show, spots = [[ups, 470, U[1] + 6, PAL.leaf2], [deeper, 1006, D[1] + 6, PAL.clay]], beat = animate ? 330 : 0; let d = 150;
      const pay = () => { (goes === 'deeper' ? up : deep).style.opacity = 0.25; (goes === 'deeper' ? deep : up).animate && move(post, [{ transform: 'rotate(0)' }, { transform: `rotate(${goes === 'deeper' ? -3 : 3}deg)` }, { transform: 'rotate(0)' }], 420); const st = strip([w.show.line], 640, 660); count.append(st); if (animate) { slam(st); noise(0.12, { freq: 180, volume: 0.3 }); } };
      const discs = spots.map(([, x, y, c]) => { const o = box(x - 62, y - 8, 124, 124, at(still('disc' + c, () => A.stonePanel(124, 124, { rim: 9, tone: c, bolts: false })), 0, 0)), nEl = el('num', 0, 22); nEl.style.width = '120px'; nEl.style.height = '80px'; nEl.append(big(0, 78, PAL.bone, { seed: 5 })); o.append(nEl); count.append(o); return nEl; });
      if (!animate) { spots.forEach(([k], i) => discs[i].replaceChildren(big(k, 78, PAL.bone, { seed: 5 }))); return pay(); }
      [ups, deeper].forEach((k, i) => { for (let j = 1; j <= k; j++) { t.after(d, () => { discs[i].replaceChildren(big(j, 78, PAL.bone, { seed: 5 })); slam(discs[i]); tone(i ? 130 : 260, 0.16, { type: 'triangle', volume: 0.3 }); noise(0.05, { freq: 700 }); }); d += beat; } }); t.after(d + 120, pay);
    } };
  }

  // Beside the cage during the arguing: lifts to go on the left, the rope's last word on the right, and what the temple remembers
  function argueAct(v) {
    const e = h('div.act'), y = SHAFT.level[v.floor] - 124, memo = v.players.some((p) => p.past), my = SHAFT.level[v.floor === 4 ? 3 : v.floor + 1] - 118;
    const go = box(390, y, 220, 116, at(sheet('paper', 220, 116), 0, 0), at(big(v.haulsLeft, 82, PAL.clay, { seed: 5 }), 20, 14), txt(v.haulsLeft === 1 ? 'lift to' : 'lifts to', 88, 22, 112, { size: 28, color: PAL.ink }), txt('daylight', 88, 54, 116, { size: 28, color: PAL.ink }));
    const L = v.lastHaul, held = L ? box(830, y, 220, 116, at(sheet('paper', 220, 116, { seed: 9 }), 0, 0), at(still('clue78 ' + L.clue.key, () => A.clue(L.clue.key, { size: 78 })), 8, 14), txt(`Held ${L.load}`, 90, 22, 116, { size: 28, color: PAL.ink }), txt(L.clue.word, 90, 56, 116, { size: 28, color: PAL.ink }))
      : box(830, y, 220, 116, at(sheet('paper', 220, 116, { seed: 9 }), 0, 0), at(icon('rope', 58, PAL.ink), 14, 24), txt('First lift.', 78, 22, 126, { size: 27, color: PAL.ink }), txt('No clue yet.', 78, 56, 128, { size: 27, color: PAL.ink }));
    e.append(go, held);
    if (memo) [['Threw before', 'threw', 390], ['Lies before', 'lies', 830]].forEach(([t, k, x]) => e.append(box(x, my, 220, 112, h('div.night', { style: { left: '2px', top: '0', width: '216px', height: '106px', opacity: 0.86 } }), txt(t, 0, 4, 220, { size: 25, align: 'mid' }), ...v.players.flatMap((p, i) => [at(emblem(i, 32), 8 + i * 53, 36), txt(p.past ? p.past[k] : 0, 2 + i * 53, 78, 46, { size: 27, align: 'mid', color: PAL.gold })]))));
    if (v.certain) e.append(box(400, v.floor > 2 ? 176 : 610, 640, 116, at(sheet('banner', 640, 116), 0, 0), word('Cannot snap', 320, 11, 48), txt('Relax, or pretend to.', 90, 60, 460, { size: 30, align: 'mid', color: PAL.ink })));
    const said = h('div.layer'); let gapKey = null; if (!v.certain) e.append(said);
    return { el: e, update(w, animate, before) {
      const gap = w.claimSum - w.load, y2 = v.floor > 2 ? 176 : 646; if (gap !== gapKey) { gapKey = gap; const s = box(410, y2, 620, 78, at(sheet('paper', 620, 78), 0, 0), txt(gap < 0 ? `By our own word: ${-gap} too heavy.` : `By our own word: ${gap} to spare.`, 24, 20, 562, { size: 35, align: 'mid', color: gap < 0 ? A.mix(PAL.screaming, PAL.ink, 0.15) : PAL.ink })); said.replaceChildren(s); if (animate && before) pop(s, 250, 0.8); }
      if (animate && !before) [...e.children].forEach((c, i) => dropIn(c, i * 130, -50)); } };
  }

  function throwAct(v, t) {
    const e = h('div.act'), lamps = SEATS.map((s) => { const b = box(720 - 58 + (s - 1.5) * 168, 316, 116, 210); e.append(b); return b; }), head = [word('Decide.', 720, 188, 84), h('div.layer', ...[['throw', 'one relic'], ['nothing', 'nothing'], ['search', 'or Search']].map(([k, t], i) => box(394 + i * 221, 586, 212, 78, at(sheet('paper', 212, 78, { seed: 6 + i }), 0, 0), at(icon(k, 50, PAL.ink), 12, 12), txt(t, 68, 25, 130, { size: 28, color: PAL.ink }))))]; e.append(...head); let last = null, fell = false;
    return { el: e, update(w, animate, before) {
      if (animate && !before) { head.forEach((c, i) => dropIn(c, i * 200)); lamps.forEach((c, i) => pop(c, 100 + i * 90)); }
      if (w.phase === 'throw') return SEATS.forEach((s) => { const on = w.waiting.includes(s); if (last && last[s] === on) return; (last = last || [])[s] = on; lamps[s].replaceChildren(at(still(`tl${s}${on}`, () => A.lantern(s, { size: 116, state: on ? 'lit' : 'unlit', rays: on })), 0, 0), txt(name(s), -22, 170, 160, { size: 28, align: 'mid', color: on ? PAL.bone : PAL.rock3 })); });
      lamps.concat(head).forEach((c) => c.remove()); if (w.step !== 'fall' || fell) return; fell = true;
      const S = w.show, y0 = A.cageAt(w.floor).y + 60, list = S.relics || Array.from({ length: S.fell }, () => null), wide = Math.max(640, list.length * 150 + 60), cut = S.line.length > 44 ? S.line.indexOf('. ', S.line.length > 60 ? 24 : 0) + 1 : 0, words = cut ? [S.line.slice(0, cut), S.line.slice(cut + 1)] : [S.line], hh = (list.length ? 214 : 74) + (words.length - 1) * 38, py = w.floor >= 3 ? 178 : 700 - hh, card = box(720 - wide / 2, py, wide, hh, at(sheet('paper', wide, hh), 0, 0), ...words.map((l, i) => txt(l, 24, hh - 58 - (words.length - 1 - i) * 38, wide - 56, { size: 31, align: 'mid', color: PAL.ink })));
      list.forEach((r, i) => { const cx = wide / 2 + (i - (list.length - 1) / 2) * 150, pic = () => (r ? relicPic(r, 100) : still('sack', () => A.sack({ size: 100 }))); const small = el('it', cx - 50, 12, pic(), r ? txt(r.name, -22, 104, 144, { size: 25, align: 'mid', color: PAL.ink }) : ''); card.append(small);
        if (!animate) return; const side = (i % 2 ? 1 : -1) * (150 + i * 34), f = at(pic(), 670, y0), when = 250 + i * 520; actBack.append(f); pop(small, when + 1350);
        move(f, [{ transform: 'translate(0,0) rotate(0) scale(.5)', opacity: 0 }, { transform: `translate(${side * 0.6}px,-90px) rotate(${side * 0.5}deg) scale(1.15)`, opacity: 1, offset: 0.28, easing: FALL }, { transform: `translate(${side}px,900px) rotate(${side * 2.4}deg) scale(1.15)`, opacity: 1 }], 1400, { delay: when, keep: true, easing: 'ease-out' }).finished.then(() => f.remove(), () => f.remove()); });
      e.append(card); if (animate) dropIn(card, list.length ? 1350 : 200, 60);
    }, end() { actBack.replaceChildren(); } };
  }

  function searchAct(v, t) {
    const S = v.show, e = h('div.act'), mid = 905; e.append(h('div.night', { style: { left: '-400px', top: '-300px', width: '2300px', height: '1500px' } }), at(still('searchrays', () => { const s = A.glow({ size: 900 }); return s; }), mid - 450, -60));
    const who = (s, x, mood, look) => box(x, 330, 280, 410, at(still(`sh${s}${mood}${look}`, () => A.hunter(s, { size: 280, mood, look })), 0, 0), at(sheet('plank', 270, 66), 6, 330), at(emblem(s, 40), 20, 330), txt(name(s), 66, 344, 196, { size: 32 }));
    const a = who(S.searcher, 392, 'sly', 1), b = who(S.target, 1138, 'innocent', -1), bagBox = box(mid - 130, 470, 260, 250), tray = h('div.layer'), verdict = h('div.layer');
    e.append(a, b, bagBox, tray, txt(`${name(S.searcher)} searches ${name(S.target)}`, 400, 44, 1010, { size: 58, align: 'mid' }), verdict); let open = false, judged = false; const items = new Map();
    const bag = (state) => bagBox.replaceChildren(at(still(`bag${S.target}${state}260`, () => A.bag({ who: S.target, state, size: 260 })), 0, 0)); bag('closed');
    return { el: e, update(w, animate, before) { const s = w.show;
      if (animate && !before) { move(a, [{ transform: 'translateX(-420px)' }, { transform: 'none' }], 480, { easing: LAND }); move(b, [{ transform: 'translateX(520px)' }, { transform: 'none' }], 480, { easing: LAND, delay: 260 }); dropIn(bagBox, 700, -300); }
      if (s.bag && !open) { open = true; bag(s.bag.length ? 'open' : 'empty'); const gone = new Set((s.gone || []).map((g) => g.id || g)), n = s.bag.length, gap = Math.min(150, 560 / Math.max(1, n));
        s.bag.forEach((r, i) => { const x = mid + (i - (n - 1) / 2) * gap - 62, it = box(x, 236, 124, 190, at(relicPic(r, 124, gone.has(r.id) ? 'ghost' : 'normal'), 0, 0), at(still('spips' + r.weight, () => A.pips(r.weight, { size: r.weight * 22 })), 62 - r.weight * 11, 132), at(coin(r.value, 50), 37, 158)); tray.append(it); items.set(r.id, it); if (animate) move(it, [{ transform: `translate(${mid - 62 - x}px,300px) scale(.3)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 520, { delay: 200 + i * 230, easing: LAND }); });
        const tag = box(mid - 120, 654, 240, 84, at(sheet('paper', 240, 84), 0, 0), txt(`weighs ${s.weight}`, 16, 20, 204, { size: 40, align: 'mid', color: PAL.ink })); tray.append(tag); if (animate) slam(tag, 300 + n * 230); }
      if (s.verdict && !judged) { judged = true; const q = s.verdict, bad = q.correct, tx = q.already ? `It has paid already.${q.coins ? ` ${name(S.searcher)} earns ${q.coins} too.` : ''}` : q.relic ? (bad ? `The ${q.relic.name} goes. ${name(S.searcher)} earns ${q.coins} in daylight.` : `${name(q.payer)} pays: the ${q.relic.name} goes.`) : bad ? 'But it is already empty.' : `${name(q.payer)} has nothing left to lose.`;
        const card = box(mid - 330, 106, 660, 136, at(sheet('banner', 660, 136, { color: bad ? PAL.screaming : PAL.calm }), 0, 0), word(q.already ? 'Heaviest again' : bad ? 'Heaviest bag!' : 'Not the heaviest', 330, 13, 48), txt(tx, 86, 70, 488, { size: 28, align: 'mid', color: bad ? PAL.bone : PAL.ink })); verdict.append(card);
        if (animate) { slam(card, 500); t.after(500, () => { shake(3); noise(0.2, { freq: 160, volume: 0.4 }); }); }
        [a, b].forEach((p, i) => { const s2 = i ? S.target : S.searcher, m = (i === 0) === bad ? 'smug' : 'shock'; const im = p.firstChild; t.after(animate ? 500 : 0, () => im.replaceChildren(still(`sh${s2}${m}${i}`, () => A.hunter(s2, { size: 280, mood: m, look: i ? -1 : 1 })))); });
        if (q.relic) { const own = items.get(q.relic.id); const it = own && q.payer === S.target ? own : at(relicPic(q.relic, 124), q.payer === S.searcher ? 470 : 1216, 420); if (it !== own) { if (animate) tray.append(it); } if (animate) move(it, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-46px) rotate(-14deg)', opacity: 1, offset: 0.3, easing: FALL }, { transform: 'translateY(620px) rotate(200deg)', opacity: 1 }], 1100, { delay: 1300, keep: true }); else it.style.opacity = 0.2; } }
    } };
  }

  function holdAct(v) {
    const e = h('div.act'), c = v.show.clue, y = v.floor >= 3 ? 170 : v.floor === 2 ? 486 : 400, card = box(400, y, 640, 226, at(sheet('stonePanel', 640, 226, { tone: PAL[c.key] }), 0, 0), at(still('clue170 ' + c.key, () => A.clue(c.key, { size: 170 })), 34, 26), at(big(c.word, c.key === 'calm' ? 88 : 64, PAL[c.key]), 222, c.key === 'calm' ? 40 : 52), txt(`${c.range}`, 224, 146, 380, { size: 36 })); e.append(card);
    let news = false; return { el: e, update(w, animate, before) {
      if (animate && !before) slam(card, 1700);
      if (w.step === 'fray' && !news) { news = true; const s = box(430, y, 580, 226, at(sheet('paper', 580, 226), 0, 0), at(icon('fray', 130, PAL.clay), 26, 44), txt('A strand has frayed.', 166, 48, 380, { size: 40, color: PAL.ink }), txt('Somebody knows.', 166, 98, 380, { size: 40, color: PAL.clay }), txt('It holds up to 4 less now.', 166, 152, 380, { size: 30, color: PAL.ink })); card.remove(); e.append(s); if (animate) dropIn(s, 0, -80); }
    } };
  }

  // ---------- whole-table scenes ----------
  function haulFull(v, t) {
    const e = h('div.full'), ropes = SEATS.map((s) => el('it', HAUL.x[s] - 75, HAUL.top - 10)), notes = SEATS.map((s) => box(HAUL.x[s] + 31, 236, 210, 176, at(sheet('paper', 210, 176, { seed: 4 + s }), 0, 0), at(emblem(s, 46), 14, 60), txt(name(s), 14, 16, 178, { size: 32, align: 'mid', color: PAL.ink }), txt('said', 14, 134, 60, { size: 27, color: PAL.ink }), at(big(v.players[s].claim, 92, LAMP(s), { seed: 5 }), 100, 64)));
    const total = counter(232, 716, 220, 100, PAL.bone), hush = h('div.night', { style: { left: '-300px', top: '-300px', width: '2100px', height: '1500px', opacity: 0, transition: 'opacity .5s' } });
    e.append(scene('haul', A.haulScene), ...notes, at(sheet('stonePanel', 280, 170), 200, 672), txt('WE SAID', 214, 688, 244, { size: 28, align: 'mid' }), total.el, at(sheet('stonePanel', 280, 170), 960, 672), txt('IT REALLY HOLDS', 984, 690, 224, { size: 26, align: 'mid' }), word('?', 1096, 724, 92, PAL.screaming),
      hush, ...ropes, at(still('clamps', () => A.haulClamps()), 0, 0), at(sheet('stonePanel', 300, 190), 570, 652), txt('WE WEIGH', 586, 672, 262, { size: 30, align: 'mid' }), at(h('div.num', { style: { width: '262px', height: '104px' } }, big(v.show.load, 104, PAL.ochre, { seed: 5 })), 586, 708)); total.to(null);
    const strand = (s, k) => still(`strand ${s} ${k}`, () => A.strand(s, { size: HAUL.strandWidth, length: 408, strain: k })); let done = -1;
    ropes.forEach((r, s) => r.replaceChildren(strand(s, 0))); notes.forEach((n) => { n.style.visibility = 'hidden'; });
    return { el: e, update(w, animate, before) { const k = w.show.strain == null ? 4 : w.show.strain;
      for (let s = 0; s < 4; s++) { if (s < k && s > done) { ropes[s].replaceChildren(strand(s, 1)); notes[s].style.visibility = ''; }
        if (s === k && s > done) { notes[s].style.visibility = ''; if (animate && !calm) { pop(notes[s], 100); for (let i = 1; i <= 10; i++) t.after(i * 105, () => ropes[s].replaceChildren(strand(s, i / 10))); } else ropes[s].replaceChildren(strand(s, 1)); } }
      done = Math.min(3, k); total.to(sum(w.players.slice(0, done + 1).map((p) => p.claim)), animate && !!before);
      if (k === 4) hush.style.opacity = 0.62;
    }, end: total.end };
  }
  const TORN = `polygon(${[...Array.from({ length: 61 }, (_, i) => [i / 60, (i * 37) % 11 / 90]), ...Array.from({ length: 61 }, (_, i) => [1 - i / 60, 1 - ((i * 53) % 13) / 100])].map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(1)}%`).join()})`;
  const LAMP = (s) => A.mix(A.LANTERNS[A.SEAT_LANTERNS[s]].color, PAL.ink, 0.25);

  // Four open bags in a row, used when the rope snaps and when daylight comes. One relic a floor, so never more than four each.
  function bagRow(host, bags, top, X, t, animate, coins) {
    return bags.map((b, i) => { const x = X[b.seat], n = b.relics.length, gap = Math.min(76, 236 / Math.max(1, n)), bagEl = at(still(`bag${b.seat}${n ? 'open' : 'empty'}200`, () => A.bag({ who: b.seat, state: n ? 'open' : 'empty', size: 200 })), x - 100, top), d = i * 200;
      const items = b.relics.map((r, j) => { const it = box(x + (j - (n - 1) / 2) * gap - 42, top - 82 - (j % 2) * 18, 84, 84, relicPic(r, 84)); host.append(it); if (animate) move(it, [{ transform: 'translateY(130px) scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], 480, { delay: 350 + d + j * 120, easing: LAND }); return it; });
      host.append(bagEl); const tag = coins ? coins(b, x, top) : box(x - 84, top + 134, 168, 58, at(sheet('paper', 168, 58), 0, 0), txt(`weight ${b.weight}`, 10, 13, 142, { size: 29, align: 'mid', color: PAL.ink })); host.append(tag); if (animate) { dropIn(bagEl, d, -200); pop(tag, 500 + d); }
      return { items, tag, x, bagEl }; });
  }

  function snapFull(v, t) {
    const e = h('div.full'), X = DAWN.x, pit = wide('pit', A.pitScene, 440), crack = h('div.layer'), fall = h('div.layer.fade'), S = v.show, run = counter(400, 716, 240, 104, PAL.bone), low = h('div.layer.fade'), rows = h('div.layer'); let told = -1, broke = false, summed = false, opened = false, lost = false;
    const cage = box(560, 286, 320, 280, h('div.tumble', { style: { left: 0, top: 0, width: '320px', height: '280px' } }, A.cage({ size: 320, load: v.load, mood: 'shock' }))); cage.style.transition = 'transform 1s ease-in,opacity 1s'; fall.append(cage);
    const cards = X.map((x, s) => { const back2 = el('num', 146, 66); back2.style.width = '124px'; back2.style.height = '84px'; back2.append(big('?', 84, PAL.bone2, { seed: 5 })); const c = box(x - 146, 22, 292, 186, at(sheet('paper', 292, 186, { seed: 3 + s }), 0, 0), at(emblem(s, 42), 10, 8), txt(name(s), 60, 20, 210, { size: 30, color: PAL.ink }), at(h('div.num', { style: { width: '124px', height: '84px' } }, big(v.players[s].claim, 84, A.mix(PAL.rock3, PAL.ink, 0.1), { seed: 5 })), 14, 66), txt('said', 8, 148, 88, { size: 27, align: 'mid', color: PAL.ink }), txt('truth', 190, 148, 88, { size: 27, align: 'mid', color: PAL.ink }), back2); fall.append(c); return { c, back2 }; });
    low.append(at(sheet('stonePanel', 300, 184), 370, 656), txt('IT REALLY HELD', 386, 676, 266, { size: 29, align: 'mid' }), run.el, at(sheet('stonePanel', 300, 184), 770, 656), txt('WE WEIGHED', 786, 676, 266, { size: 29, align: 'mid' }), at(h('div.num', { style: { width: '262px', height: '104px' } }, big(S.load, 104, PAL.ochre, { seed: 5 })), 788, 716)); run.to(0);
    fall.append(low, rows); const ends = [1, -1].map((d) => el('it', 720 - 330, d > 0 ? -210 : 440, still('end' + d, () => A.ropeEnd({ dir: d, size: 660 })))), dark = h('div.night', { style: { left: '-300px', top: '-300px', width: '2100px', height: '1500px' } });
    crack.append(dark, at(still('cracklines', () => A.glow({ size: 1500, color: PAL.screaming, strength: 2 })), -30, -330), ...ends, h('div.night', { style: { left: '-300px', top: '354px', width: '2100px', height: '196px', marginTop: '-10px', clipPath: TORN } }), word('Snap!', 720, 316, 226, PAL.screaming, { depth: 9 }), strip([S.line], 716, 700));
    return { el: e, update(w, animate, before) { const s = w.show, n = s.strands.filter((q) => q != null).length;
      if (w.step === 'crack') { if (!broke) { broke = true; e.append(crack); if (animate) { move(flash, [{ opacity: 1 }, { opacity: 0 }], 260, { easing: 'linear' }); shake(12); move(ends[0], [{ transform: 'translateY(170px) scaleX(.5)' }, { transform: 'none' }], 260, { easing: 'cubic-bezier(0,.6,.2,1)' }); move(ends[1], [{ transform: 'translateY(-170px) scaleX(.5)' }, { transform: 'none' }], 260, { easing: 'cubic-bezier(0,.6,.2,1)' }); slam(crack.children[5], 60); dropIn(crack.children[6], 1000, 40); } } return; }
      if (!fall.isConnected) { e.replaceChildren(pit, fall); if (animate) { move(pit, [{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], 900); move(cage, [{ transform: 'translateY(-620px)' }, { transform: 'none' }], 700); cards.forEach((c, i) => dropIn(c.c, i * 70, -230)); dropIn(low, 200, 220); } }
      for (let i = told + 1; i < n; i++) { const c = cards[i], show = () => { const lie = w.players[i].claim !== s.strands[i]; c.back2.replaceChildren(big(s.strands[i], 84, lie ? PAL.screaming : PAL.calm, { seed: 5 })); const st = at(still(lie ? 'lie70' : 'true70', () => A.stamp(lie ? 'Lie' : 'True', { color: lie ? PAL.screaming : PAL.calm, size: lie ? 96 : 104 })), lie ? 94 : 90, 138); c.c.append(st); if (animate) { slam(st, 250); t.after(250, () => { shake(2); noise(0.08, { freq: 240, volume: 0.3 }); }); } };
        if (animate) { move(c.back2, [{ transform: 'rotateX(0)' }, { transform: 'rotateX(90deg)' }], 160, { easing: 'ease-in' }); t.after(160, () => { show(); move(c.back2, [{ transform: 'rotateX(-90deg)' }, { transform: 'none' }], 240, { easing: LAND }); }); } else show(); }
      told = Math.max(told, n - 1); run.to(s.running, animate, 70);
      if (s.rope != null && !summed) { summed = true; const p = box(440, 556, 560, 112, at(sheet('banner', 560, 112, { color: PAL.screaming }), 0, 0), word(`${s.load - s.rope} too heavy`, 280, 18, 58)); low.append(p); if (animate) { slam(p, 300); t.after(300, () => shake(5)); } }
      if (s.bags && !opened) { opened = true; cage.style.transform = 'translateY(60px) scale(.05)'; cage.style.opacity = 0; low.style.opacity = 0;
        const row = bagRow(rows, s.bags, 430, X, t, animate); rows.row = row;
        s.bags.forEach((b, i) => { const [a, c, tone2] = b.heaviest ? ['Heaviest', 'loses everything', PAL.screaming] : b.relics.length ? ['', b.relics.length === 1 ? 'half of one is one' : 'loses the best half', PAL.ochre] : ['', 'an empty bag', PAL.calm], q = box(row[i].x - 150, 232, 300, a ? 104 : 62, at(sheet('banner', 300, a ? 104 : 62, { color: tone2 }), 0, 0), a ? word(a, 150, 10, 42) : '', txt(c, 46, a ? 54 : 11, 206, { size: 27, align: 'mid', color: b.heaviest ? PAL.bone : PAL.ink })); rows.append(q); if (animate) slam(q, b.heaviest ? 1900 : 1300 + i * 100); }); }
      if (s.bags && s.bags[0].banked != null && !lost) { lost = true; const row = rows.row; s.bags.forEach((b, i) => { b.relics.forEach((r, j) => { if (!r.lost) return; const it = row[i].items[j]; if (animate) { move(it, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-30px) rotate(-12deg)', opacity: 1, offset: 0.2, easing: FALL }, { transform: `translate(${(720 - row[i].x) * 0.2}px,560px) rotate(170deg)`, opacity: 1 }], 1100, { delay: 200 + i * 260 + j * 120, keep: true }); t.after(1000 + i * 260 + j * 120, () => { tone(150 - r.weight * 14, 0.2, { type: 'sine', slide: 40, volume: 0.35 }); noise(0.09, { freq: 200, volume: 0.2 }); }); } else it.style.opacity = 0; });
        purse(rows, b, row[i].x, 648, animate, t, 1500 + i * 200); });
        const st = strip([w.times > 1 && s.bags.some((b) => b.banked) ? 'What was kept counts twice. Throws and Searches pay nothing.' : 'No daylight, so throws and Searches pay nothing.'], 766, 800); rows.append(st); if (animate) dropIn(st, 2300, 60); }
    }, end: run.end };
  }
  function purse(host, b, x, y, animate, t, delay) { // what this seat takes home
    const p = box(x - 146, y, 292, 110, at(sheet('plank', 292, 110), 0, 0), ...(b.banked ? [at(coin('', 60), 14, 22), txt('safe', 172, 37, 94, { size: 28 })] : [txt('not one coin', 22, 36, 238, { size: 32, align: 'mid' })])), c = counter(76, 19, 94, 66, PAL.gold); if (b.banked) p.append(c.el); c.to(0); host.append(p);
    if (animate) { dropIn(p, delay, 160); t.after(delay + 450, () => c.to(b.banked, true, Math.max(25, Math.min(70, 1100 / (b.banked || 1))))); } else c.to(b.banked, false);
  }

  function surfaceFull(v, t) {
    const e = h('div.full'), X = DAWN.x, S = v.show, hole = h('div', { style: { left: '520px', top: '180px', width: '400px', height: '316px', overflow: 'hidden' } }), up = at(A.cage({ size: 230, load: v.load, mood: S.empty ? 'innocent' : 'smug', halo: true }), 85, 96), rows = h('div.layer'); let open = false;
    hole.append(up); const sign = [word(S.empty ? 'Empty-handed' : 'Daylight', 720, 44, S.empty ? 104 : 130, PAL.bone, { depth: 9 }), strip([S.empty ? 'An empty cage weighs nothing.' : S.line], 562, 760)];
    e.append(scene('dawn', A.dawnScene), hole, ...sign, rows);
    return { el: e, update(w, animate, before) {
      if (animate && !before) { move(e, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 900); move(up, [{ transform: 'translateY(240px)' }, { transform: 'none' }], 1000, { delay: 700 }); slam(sign[0], 1000); dropIn(sign[1], 1300, 60); }
      if (w.show.bags && !open) { open = true; if (animate) { sign[1].style.transition = 'opacity .3s'; sign[1].style.opacity = 0; } else sign[1].remove();
        const twice = w.times > 1, tag = (b, x, top) => { // where the coins come from: the bag, what was thrown and what a right Search brought down
          const low = [b.spoils ? `+ Search ${b.spoils}` : '', twice ? 'all x 2' : ''].filter(Boolean).join(', '), hh = low ? 86 : 58;
          return box(x - 140, top + 190 - hh, 280, hh, at(sheet('paper', 280, hh), 0, 0), txt(b.thanks ? `bag ${b.value} + threw ${b.thanks}` : `bag ${b.value}`, 14, low ? 9 : 13, 248, { size: 29, align: 'mid', color: PAL.ink }), low ? txt(low, 14, 43, 248, { size: 29, align: 'mid', color: PAL.clay }) : ''); };
        const row = bagRow(rows, w.show.bags, 480, X, t, animate, tag); w.show.bags.forEach((b, i) => { rows.append(box(row[i].x - 146, 672, 292, 62, at(sheet('paper', 292, 62, { seed: 3 + i }), 0, 0), at(emblem(b.seat, 34), 12, 7), txt(name(b.seat), 54, 14, 214, { size: 31, color: PAL.ink }))); purse(rows, b, row[i].x, 736, animate, t, 900 + i * 260); }); }
    } };
  }

  // How each hunter takes the news of a page
  function faces(S, v) { return SEATS.map((s) => S.page === 1 ? (S.strands.rows.some((r) => r.cells[s].lie) ? 'shock' : 'smug') : S.page === 2 ? (S.hands.some((r) => r.reach[s].result === 'crumbled') ? 'shock' : 'innocent') : S.throws.rows.some((r) => r.choices[s].lost.length) ? 'shock' : S.throws.rows.some((r) => r.choices[s].kind === 'throw') ? 'smug' : 'sly'); }

  // Confession: carved into the temple wall, one page after another
  function wallFull(v, t) {
    const e = h('div.full'), pageEl = h('div.layer'); e.append(scene('wall', A.templeWall), pageEl); let page = 0;
    return { el: e, update(w, animate, before) { const S = w.show; if (S.page === page) return; page = S.page; const rows = S.page === 1 ? S.strands.planned : S.page === 2 ? S.hands.length : S.throws.rows.length;
      const foot2 = 50, H = rows < 2 ? 190 : rows === 2 ? 166 : (WALL.h - 84 - foot2) / rows, X0 = WALL.x + 176, CW = 222, XR = X0 + 4 * CW + 8, Y = (i) => WALL.y + 74 + i * H, k = Math.min(1.14, H / 118), out = [], late = [];
      SEATS.forEach((s) => { const c = h('div.column', { style: { left: X0 + s * CW - 10 + 'px', top: WALL.y + 6 + 'px', width: CW - 8 + 'px', height: WALL.h - 62 + 'px', background: A.mix(PAL.night, A.LANTERNS[A.SEAT_LANTERNS[s]].dark, 0.42) } }); out.push(c); });
      const free = WALL.h - 74 - foot2 - rows * H; if (free > 130) { const size = Math.min(196, Math.floor((free - 14) / 1.2)), mood = faces(S, w); SEATS.forEach((s) => { const g = box(X0 + s * CW - 10, WALL.y + WALL.h - 56 - free, CW - 8, free, at(still(`face${s}${mood[s]}${size}`, () => A.hunter(s, { size, mood: mood[s], look: s < 2 ? 1 : -1 })), (CW - 8 - size) / 2, free - size * 1.17)); g.style.overflow = 'hidden'; out.push(g); }); }
      SEATS.forEach((s) => out.push(at(emblem(s, 40), X0 + s * CW, WALL.y + 4), txt(name(s), X0 + s * CW + 42, WALL.y + 20, CW - 62, { size: 31 })));
      const rule = (i) => { const r = h('div.rule', { style: { left: WALL.x + 8 + 'px', top: Y(i) - 4 + 'px', width: WALL.w - 16 + 'px' } }); out.push(r); }, label = (i, a, b) => { rule(i); out.push(txt(a, WALL.x + 14, Y(i) + H / 2 - 32, 142, { size: 32 }), txt(b, WALL.x + 14, Y(i) + H / 2 + 4, 142, { size: 26, color: PAL.bone2 })); }, mid = (i, hh) => Y(i) + (H - hh) / 2 - 2;
      if (S.page === 1) { out.push(txt('rope', XR, WALL.y + 22, 70, { size: 28, align: 'mid' }), txt('weight', XR + 72, WALL.y + 24, 80, { size: 25, color: PAL.ochre, align: 'mid' }));
        for (let i = 0; i < rows; i++) { const r = S.strands.rows[i]; if (!r) { label(i, `Lift ${i + 1}`, S.outcome === 'snap' ? 'cancelled' : 'not needed'); SEATS.forEach((s) => out.push(h('div.rule', { style: { left: X0 + s * CW + 40 + 'px', top: Y(i) + H / 2 + 'px', width: '110px' } }))); continue; }
          label(i, `Lift ${r.haul}`, `from floor ${r.from}`); const nh = 62 * k;
          r.cells.forEach((c, s) => { const x = X0 + s * CW; out.push(at(big(c.claim, nh, PAL.bone, { seed: 5 }), x + 6, mid(i, nh + 26)), txt('said', x, mid(i, nh + 26) + nh + 1, 58, { size: 24, align: 'mid', color: PAL.bone2 })); const tr = [at(big(c.truth, nh, c.lie ? PAL.screaming : PAL.calm, { seed: 5 }), x + 82, mid(i, nh + 26)), txt('truth', x + 74, mid(i, nh + 26) + nh + 1, 66, { size: 24, align: 'mid', color: PAL.bone2 })]; out.push(...tr);
            if (c.lie) late.push(at(still('lie wall', () => A.stamp('Lie', { size: 70, bg: PAL.night })), x + 130, mid(i, 62))); if (r.frayed === s) out.push(at(icon('fray', 42, PAL.ochre), x + 148, mid(i, 62) + 54)); });
          [[r.rope, 0, PAL.bone], [r.load, 76, PAL.ochre]].forEach(([q, dx, col]) => { const g = el('num', XR + dx, mid(i, 50)); g.style.width = '70px'; g.style.height = '50px'; g.append(big(q, 48, col, { seed: 5 })); out.push(g); }); out.push( at(r.result === 'snap' ? still('snapstamp', () => A.stamp('Snap', { size: 70, bg: PAL.night })) : r.result === 'empty' ? icon('nothing', 58) : still('clue64' + r.result, () => A.clue(r.result, { size: 64 })), XR + 152, mid(i, 60))); }
        out.push(at(icon('fray', 32, PAL.ochre), WALL.x + 14, WALL.y + WALL.h - 46), txt('this strand frayed after the lift. An old number counts as a lie.', WALL.x + 54, WALL.y + WALL.h - 44, 1200, { size: 28, color: PAL.bone2 }));
      } else if (S.page === 2) { out.push(txt('left behind', XR, WALL.y + 22, 230, { size: 28, color: PAL.bone2, align: 'mid' }));
        S.hands.forEach((r, i) => { label(i, `Floor ${r.floor}`, r.went === 'bottom' ? 'the bottom' : r.went === 'deeper' ? 'then deeper' : 'then up'); const z = 78 * k;
          r.reach.forEach((c, s) => { const x = X0 + s * CW, bad = c.result === 'crumbled', it = el('it', x, 0, c.relic ? at(relicPic(c.relic, Math.round(z), bad ? 'cracked' : 'normal'), 0, mid(i, z)) : at(icon('nothing', Math.round(z * 0.8), PAL.rock3), 6, mid(i, z * 0.8)), txt(bad ? 'crumbled' : c.relic ? 'got it' : 'nothing', z + 8, mid(i, 60), CW - z - 26, { size: 27, color: bad ? PAL.screaming : c.relic ? PAL.bone : PAL.bone2 })); (bad ? late : out).push(it);
            if (r.votes) it.append(at(icon(r.votes[s], 30, r.votes[s] === 'up' ? PAL.leaf2 : PAL.clay), z + 6, mid(i, 60) + 32), txt(r.votes[s] === 'up' ? 'up' : 'deeper', z + 40, mid(i, 60) + 34, CW - z - 56, { size: 25, color: PAL.bone2 })); });
          r.left.forEach((q, j) => out.push(at(relicPic(q, 46, 'dark'), XR + 115 - r.left.length * 23 + j * 46, mid(i, 46)))); });
        out.push(txt('The arrows show how everybody voted.', WALL.x + 14, WALL.y + WALL.h - 44, 1200, { size: 28, color: PAL.bone2 }));
      } else { out.push(txt('weight', XR, WALL.y + 22, 230, { size: 28, color: PAL.bone2, align: 'mid' }));
        S.throws.rows.forEach((r, i) => { label(i, `Lift ${r.haul}`, `from floor ${r.from}`); const z = 76 * k, top = Math.max(...r.weights);
          r.choices.forEach((c, s) => { const x = X0 + s * CW, art = c.kind === 'throw' ? relicPic(c.relic, Math.round(z)) : c.kind === 'search' ? still('tok' + Math.round(z), () => A.searchToken({ size: Math.round(z * 0.9) })) : icon(c.kind === 'empty' ? 'glass' : 'nothing', Math.round(z * 0.8), PAL.rock3), a = { throw: c.coins ? `threw: +${c.coins}` : 'threw it', nothing: 'nothing', empty: 'empty bag', search: c.target == null ? 'searched' : name(c.target) }[c.kind], it = el('it', x, 0, at(art, 0, mid(i, z)), txt(a, z + 8, mid(i, 60), CW - z - 26, { size: 27, color: c.kind === 'throw' ? PAL.calm : PAL.bone }));
            const lost = c.lost.length ? `lost ${plural(c.lost.length, 'relic')}` : c.kind === 'search' ? (c.correct ? (c.coins ? `right: +${c.coins}` : 'was right') : 'was wrong') : c.kind === 'empty' ? '' : `held ${r.weights[s]}`; it.append(txt(lost, z + 8, mid(i, 60) + 32, CW - z - 26, { size: 25, color: c.lost.length ? PAL.screaming : r.weights[s] === top && top ? PAL.ochre : PAL.bone2 })); (c.kind === 'throw' || c.kind === 'search' ? late : out).push(it); });
          out.push(at(big(r.loadFrom, 46 * k + 8, PAL.bone2, { seed: 5 }), XR + 6, mid(i, 54)), at(icon('deeper', 34, PAL.rock3), XR + 88, mid(i, 34)), at(big(r.loadTo, 46 * k + 8, PAL.ochre, { seed: 5 }), XR + 136, mid(i, 54))); });
        const q = S.throws.hoarder; if (q || !rows) out.push(txt(q ? `Heaviest bag before the last throw: ${names(q.seats)}, ${q.weight}.` : 'Nothing to lift, so nobody threw a thing.', WALL.x + 14, WALL.y + WALL.h - 48, 760, { size: 34, color: PAL.ochre }));
        if (S.throws.rows.some((r) => r.choices.some((c) => c.kind === 'throw' || c.correct))) out.push(txt(S.outcome === 'snap' ? 'No daylight, so none of this paid.' : `The + coins were paid in daylight${w.times > 1 ? ', twice' : ''}.`, WALL.x + 794, WALL.y + WALL.h - 44, 490, { size: 28, align: 'end', color: PAL.bone2 })); }
      const next = h('div.layer', out, late); if (animate) { [...pageEl.children].forEach((c) => { move(c, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-90px)', opacity: 0 }], 260, { keep: true }).finished.then(() => c.remove()); }); if (calm) pageEl.replaceChildren(); move(next, [{ opacity: 0 }, { opacity: 1 }], 420, { delay: before ? 220 : 300 }); late.forEach((c, i) => { const d = 1000 + i * 150; slam(c, d); t.after(d + 140, () => noise(0.07, { freq: 230, volume: 0.24 })); }); } else pageEl.replaceChildren(); pageEl.append(next);
    } };
  }

  function vaultFull(v, t) {
    const S = v.show, e = h('div.full'), nums = []; e.append(scene('vault' + S.order.join(''), (o) => A.vaultScene({ order: S.order, ...o })));
    const max = Math.max(30, Math.max(...S.total) * 1.12), parts = S.order.map((s, i) => { const x = VAULT.x[i], heap = el('it', x - 140, VAULT.y - 176), n = counter(x - 130, 262, 260, 96, PAL.ochre), low = [at(emblem(s, 42), x - 146, 650), txt(name(s), x - 92, 668, 230, { size: 34 }), txt(`${S.gained[s] ? '+' + S.gained[s] : 'nothing'}${v.times > 1 && S.gained[s] ? ` (${S.gained[s] / v.times} x ${v.times})` : ' this time'}. ${plural(S.lies[s], 'lie')}.`, x - 158, 714, 316, { size: 28, align: 'mid', color: PAL.bone2 })]; nums.push(n); e.append(heap, n.el, ...low); return { s, x, heap, n }; });
    const best = S.total[S.order[0]], top = best > 0 ? S.order.filter((s) => S.total[s] === best).map((s) => at(icon('crown', 84, PAL.gold), VAULT.x[S.order.indexOf(s)] - 42, 170)) : []; e.append(at(sheet('plank', 820, 86), 310, 34), word(v.expedition < v.expeditions ? 'Safe in the vault' : 'The last count', 716, 50, 50), txt('Lies only matter if coins are tied.', 320, 128, 800, { size: 30, align: 'mid' }), ...top);
    const pile = (amount) => still(`pile ${amount} ${max}`, () => A.treasurePile(amount, { size: 280, max })); let once = false;
    return { el: e, update(w, animate) { if (once) return; once = true; parts.forEach(({ s, heap, n }, i) => { const to = S.total[s], from = to - S.gained[s]; if (!animate || calm) { n.to(to); return heap.replaceChildren(pile(to)); }
      n.to(from); heap.replaceChildren(pile(from)); const d = 700 + (3 - i) * 700; t.after(d, () => n.to(to, true, 45)); if (to !== from) for (let k = 1; k <= 5; k++) t.after(d + k * 150, () => { heap.replaceChildren(pile(Math.round(from + (to - from) * k / 5))); tone(900 + k * 90, 0.06, { type: 'square', volume: 0.04 }); }); }); if (animate) top.forEach((c) => slam(c, 3700)); },
    end() { nums.forEach((n) => n.end()); } };
  }

  function finalFull(v, t) {
    const S = v.show, W = S.winners, e = h('div.full'), n = W.length; e.append(wide('winner' + W[0], (o) => A.winnerScene(W[0], o), 400));
    const size = n === 1 ? 396 : n === 2 ? 290 : 220, heroes = W.map((s, i) => at(still(`hero${s}${size}`, () => A.hunter(s, { size, mood: 'smug', look: i % 2 ? -1 : 1 })), 720 - n * size / 2 + i * size, 640 - size * 1.2)), best = S.order[0];
    const sign = box(440, 18, 560, 152, at(sheet('banner', 560, 152, { color: PAL.ink }), 0, 0), txt(names(W), 70, 16, 420, { size: 52, align: 'mid', color: PAL.bone }), txt(n > 1 && !S.order[0].score ? (n === 4 ? 'share not one coin' : 'told the fewest lies') : n > 1 ? 'share the treasure' : S.decidedBy === 'lies' ? 'wins, with fewer lies' : S.decidedBy === 'best' ? 'wins, on the best expedition' : 'got out richest', 74, 78, 412, { size: 34, align: 'mid', color: PAL.gold }));
    const why = { liar: 'liar', pockets: 'pockets', generous: 'generous', butterfingers: 'butter' };
    const awards = S.awards.map((a, i) => { const x = i % 2 ? 1034 : 24, y = 96 + (i >> 1) * 256, b = box(x, y, 382, 240, at(sheet('stonePanel', 382, 240, { tone: PAL.rock3 }), 0, 0), at(still('award' + a.key, () => { const s = A.award(why[a.key], { size: 134 }); s.setAttribute('viewBox', '0 0 170 152'); s.setAttribute('height', 120); s.setAttribute('overflow', 'hidden'); return s; }), 22, 40), txt(a.name, 158, 34, 196, { size: 30, color: PAL.gold }), txt(a.seats.length > 3 ? 'Everybody' : names(a.seats), 158, 70, 196, a.seats.length > 1 ? { size: 22, wrap: true } : { size: 32 }), at(big(a.value, 44, PAL.bone, { seed: 5 }), 160, 130), txt(a.note, 28, 180, 326, { size: 25, align: 'mid', color: PAL.bone2 })); return b; });
    const rows = S.order.map((o, i) => box(24 + i * 350, 622, 342, 112, at(still('fplaque' + o.seat, () => A.plaque(o.seat, 342, 112)), 0, 0), at(emblem(o.seat, 60), 13, 10), txt(`${o.place}. ${name(o.seat)}`, 104, 12, 222, { size: 31 }), txt(plural(o.lies, 'lie'), 104, 58, 130, { size: 27, color: PAL.bone2 }), at(h('div.num', { style: { width: '96px', height: '58px' } }, big(o.score, o.score > 99 ? 44 : 58, PAL.gold, { seed: 5 })), 236, 42)));
    e.append(...heroes, sign, ...awards, ...rows);
    return { el: e, update(w, animate, before) { if (animate && !before) { heroes.forEach((x, i) => move(x, [{ transform: 'translateY(420px)' }, { transform: 'none' }], 900, { delay: 300 + i * 160, easing: LAND })); slam(sign, 1100); rows.forEach((r, i) => dropIn(r, 300 + (3 - i) * 200, 220)); awards.forEach((a, i) => pop(a, 1500 + i * 350)); } } };
  }

  // ---------- which picture belongs to which phase ----------
  const ACTS = { deal: dealAct, haggle: chamberAct, reach: chamberAct, grab: chamberAct, talk: signAct, vote: signAct, voteReveal: signAct, argue: argueAct, throw: throwAct, throwReveal: throwAct, search: searchAct, hold: holdAct };
  const FULLS = { haul: haulFull, snap: snapFull, surface: surfaceFull, confession: wallFull, scores: vaultFull, final: finalFull };
  const slot = (host, makers, keyOf) => { let cur = null, key = ''; return (v, animate, prev) => {
    const mk = makers[v.phase], k = mk ? keyOf(v, mk) : ''; let before = prev;
    if (k !== key) { const old = cur; key = k; cur = null; before = null; if (old) { old.life.end(); if (old.end) old.end(); if (!animate) old.el.remove(); else { old.el.classList.add('going'); table.after(300, () => old.el.remove()); } } if (mk) { const l = life(); cur = mk(v, l); cur.life = l; host.append(cur.el); if (animate && host === fulls && !['snap', 'surface'].includes(v.phase)) move(cur.el, [{ opacity: 0 }, { opacity: 1 }], 350); } }
    if (cur) cur.update(v, animate, before);
  }; };
  const showAct = slot(acts, ACTS, (v, mk) => mk.name + v.expedition + '.' + (mk === searchAct ? v.turn : v.floor)), showFull = slot(fulls, FULLS, (v, mk) => mk.name + v.expedition + '.' + (mk === haulFull ? v.floor : ''));

  // ---------- sound: everything the room hears ----------
  const thud = (w, delay = 0) => { tone(150 - w * 15, 0.34, { type: 'sine', slide: 38, volume: 0.42, delay }); noise(0.13, { freq: 190, volume: 0.22, delay }); };
  const creak = (f, d = 0, v = 0.09) => { tone(f, 0.55, { type: 'sawtooth', slide: f * 1.55, volume: v, delay: d }); noise(0.5, { freq: f * 5, slide: f * 8, q: 9, volume: v * 1.4, delay: d }); };
  const chord = (l, d = 0.7, o = {}) => l.forEach((f, i) => tone(f, d, { type: 'sawtooth', volume: 0.06, delay: i * 0.05, ...o }));
  const SOUND = {
    deal: () => { chord([147, 220, 294], 0.9); noise(0.8, { freq: 240, slide: 90, volume: 0.14 }); }, lock: () => { noise(0.04, { freq: 900, q: 5, volume: 0.3 }); tone(310, 0.05, { volume: 0.12 }); }, ready: () => noise(0.04, { freq: 1300, q: 5, volume: 0.18 }),
    claims: () => { [0, 0.09, 0.18, 0.27].forEach((d, i) => { noise(0.08, { freq: 1500 + i * 200, delay: d }); tone(196 + i * 49, 0.2, { delay: 0.12 + d, volume: 0.14 }); }); }, claim: (d) => { noise(0.06, { freq: 1900 }); tone(d.to > d.from ? 420 : 280, 0.12, { delay: 0.12, slide: d.to > d.from ? 520 : 220, volume: 0.12 }); },
    descend: () => { for (let i = 0; i < 16; i++) { noise(0.035, { freq: 1300 - i * 45, q: 7, volume: 0.2, delay: i * 0.15 }); if (i % 4 === 0) tone(120 - i * 3, 0.4, { type: 'sawtooth', slide: 90 - i * 2, volume: 0.05, delay: i * 0.15 }); } thud(4, 2.45); }, talk: () => { tone(392, 0.12, { volume: 0.14 }); tone(523, 0.2, { delay: 0.12, volume: 0.14 }); },
    argue: (d) => (d.certain ? chord([262, 330, 392], 0.8, { type: 'triangle', volume: 0.12 }) : chord([110, 165, 156], 0.8)), hush: () => { noise(1, { freq: 700, slide: 120, volume: 0.13 }); tone(196, 0.9, { type: 'sine', slide: 98, volume: 0.12 }); },
    grab: () => { for (let i = 0; i < 6; i++) noise(0.09, { freq: 700 + (i * 377) % 900, volume: 0.2, delay: i * 0.05 }); tone(240, 0.4, { slide: 720, volume: 0.12, delay: 0.1 }); }, crumble: (d) => d.relics.forEach((r, i) => { for (let j = 0; j < 9; j++) noise(0.07, { freq: 1500 - j * 130, volume: 0.24 - j * 0.015, delay: i * 0.42 + 0.62 + j * 0.055 }); tone(90, 0.4, { type: 'sine', slide: 45, volume: 0.25, delay: i * 0.42 + 0.6 }); }),
    throw: (d) => (d.relics || Array.from({ length: d.fell }, () => ({ weight: 3 }))).forEach((r, i) => { tone(900, 1.15, { type: 'sine', slide: 170, volume: 0.07, delay: 0.5 + i * 0.52 }); thud(r.weight, 1.65 + i * 0.52); }), searchName: () => { chord([147, 156], 0.5); noise(0.05, { freq: 2300, q: 8, delay: 0.5 }); }, searchOpen: () => { noise(0.04, { freq: 3000, q: 9, volume: 0.3 }); noise(0.05, { freq: 2100, q: 9, volume: 0.3, delay: 0.1 }); },
    searchVerdict: (d) => { for (let i = 0; i < 6; i++) noise(0.06, { freq: 200, volume: 0.1 + i * 0.03, delay: i * 0.07 }); thud(5, 0.5); if (d.relic) { tone(700, 0.8, { type: 'sine', slide: 160, volume: 0.07, delay: 1.6 }); thud(d.relic.weight, 2.35); } }, strain: (d) => creak(92 + d.seat * 17, 0, 0.12), snap: () => { noise(0.09, { freq: 3200, volume: 0.6, q: 0.6 }); noise(0.35, { freq: 900, slide: 120, volume: 0.5, delay: 0.02 }); tone(620, 1.9, { type: 'sine', slide: 55, volume: 0.16, delay: 0.3 }); },
    hold: (d) => { for (let i = 0; i < 9; i++) noise(0.03, { freq: 800 + i * 60, q: 7, volume: 0.14, delay: i * 0.19 }); if (d.clue === 'calm') chord([131, 196, 262], 1.4, { type: 'sine', volume: 0.14, delay: 1.7 }); else if (d.clue === 'creaking') [1.7, 2.3].forEach((t) => creak(74, t)); else for (let i = 0; i < 9; i++) tone(1500 + (i % 3) * 160, 0.13, { type: 'sawtooth', volume: 0.05, slide: 1780, delay: 1.7 + i * 0.11 }); },
    fray: () => { [0, 0.09, 0.22].forEach((d, i) => tone(880 - i * 170, 0.14, { type: 'triangle', volume: 0.16, delay: d })); noise(0.4, { freq: 2600, slide: 500, volume: 0.1, delay: 0.1 }); }, snapStrand: (d) => tone(d.truth === d.claim ? 440 : 233, 0.35, { type: 'triangle', volume: 0.16, delay: 0.2 }), snapSum: () => { chord([98, 104, 147], 1.1); thud(5, 0.3); }, bags: () => [0, 0.2, 0.4, 0.6].forEach((d) => { noise(0.05, { freq: 2300, q: 8, volume: 0.24, delay: d }); thud(2, d + 0.3); }),
    surface: () => { chord([196, 247, 294, 392], 1.5, { volume: 0.07 }); [1.1, 1.25, 1.7, 1.82, 1.95].forEach((d, i) => tone(2300 + i * 210, 0.09, { type: 'sine', slide: 2900 + i * 90, volume: 0.05, delay: d })); }, confession: () => { noise(0.7, { freq: 160, slide: 420, volume: 0.2 }); tone(98, 0.9, { type: 'sine', volume: 0.2 }); }, scores: () => chord([196, 262, 330], 0.7, { type: 'triangle', volume: 0.1 }), final: () => { chord([196, 247, 294, 392, 494], 1.7); thud(5, 1.1); },
  };
  if (!calm) table.every(9000, () => { if (last && !['haul', 'snap', 'throw'].includes(last.phase) && !(last.phase === 'grab' && last.step === 'dark')) { const f = 1100 + Math.random() * 600; tone(f, 0.07, { type: 'sine', slide: f * 1.7, volume: 0.035 }); tone(f * 0.8, 0.06, { type: 'sine', slide: f * 1.3, volume: 0.016, delay: 0.22 }); } });

  // A changed claim is announced over the shaft, because nobody can watch all four boards
  function announce(d, v) { [...fx.querySelectorAll('.news')].forEach((n) => n.remove()); const s = box(490, v.floor > 2 && v.phase === 'argue' ? 266 : 572, 460, 70, at(sheet('paper', 460, 70), 0, 0), at(emblem(d.seat, 34), 16, 9), txt(`${name(d.seat)} now says ${d.to}. It was ${d.from}.`, 60, 17, 372, { size: 30, color: PAL.ink })); s.classList.add('news'); fx.append(s); dropIn(s, 0, -80); table.after(3200, () => s.remove()); }

  // ---------- fitting and drawing ----------
  function fit() { const w = root.clientWidth || 1440, hh = root.clientHeight || 848, k = Math.min(w / STAGE.w, hh / STAGE.h); setEl.style.transform = `translate(${(w - STAGE.w * k) / 2}px,${(hh - STAGE.h * k) / 2}px) scale(${k})`; }
  const watch = new ResizeObserver(fit); watch.observe(root); fit();
  // Heavy scenes are drawn in quiet moments, so that none of them has to be drawn at a dramatic one
  const early = [() => still('haul', () => A.haulScene({ bleed: BLEED })), () => still('clamps', () => A.haulClamps()), () => wide('pit', A.pitScene, 440), () => still('dawn', () => A.dawnScene({ bleed: BLEED })), () => still('wall', () => A.templeWall({ bleed: BLEED })), ...[1, 2, 3, 4].map((n) => () => still('chamber' + n, () => A.chamber(n))), () => still('signpost', () => A.signpost({ size: 440 * 1.32 }))]
    .concat(SEATS.flatMap((s) => Array.from({ length: 11 }, (_, i) => () => still(`strand ${s} ${i / 10}`, () => A.strand(s, { size: HAUL.strandWidth, length: 408, strain: i / 10 })))));
  const warm = () => { const job = early.shift(); if (job) { job(); table.after(140, warm); } }; table.after(900, warm);

  // Nothing behind a full scene needs painting. Done with display: a hidden visibility stayed stuck on numbers that had been animated.
  let covered = false, coverTimer = 0; const standing = [...setEl.querySelectorAll('.stand')];
  function cover(yes) { if (yes === covered) return; covered = yes; clearTimeout(coverTimer); if (yes) coverTimer = table.after(1200, () => standing.forEach((l) => { l.style.display = 'none'; })); else standing.forEach((l) => { l.style.display = ''; }); }

  let last = null;
  return {
    render(v, info) {
      const animate = !!last, prev = last; last = v;
      for (const x of (info && info.events) || []) { if (SOUND[x.name]) try { SOUND[x.name](x.data || {}); } catch (err) { console.error(err); } if (x.name === 'claim' && animate) announce(x.data, v); }
      const off = ['confession', 'scores', 'final'].includes(v.phase), dark = v.step === 'dark';
      load.to(off ? 0 : v.load, animate && !off, v.phase === 'grab' || v.phase === 'throwReveal' ? 90 : 60); claims.to(v.claimSum, animate, 80);
      if (!['haggle', 'talk', 'argue'].includes(v.phase)) fx.querySelectorAll('.news').forEach((n) => n.remove());
      drawShelves(v); drawLift(v, animate, prev); drawRack(v, animate); boards.forEach((b) => b(v, animate)); drawFoot(v, animate);
      shadeShaft.style.opacity = v.phase === 'throw' ? 0.8 : v.phase === 'throwReveal' ? (dark ? 0.88 : 0.3) : v.phase === 'voteReveal' && dark ? 0.8 : ['haggle', 'reach', 'grab'].includes(v.phase) ? 0.45 : ['talk', 'vote', 'voteReveal', 'deal'].includes(v.phase) ? 0.3 : 0;
      shadeAll.style.opacity = dark ? 0.4 : 0;
      const L = v.lastHaul && ['calm', 'creaking', 'screaming'].indexOf(v.lastHaul.clue.key); ring.style.opacity = L == null ? 0 : 1; if (L != null) ring.style.left = 893 + L * 54 + 'px';
      cover(!!FULLS[v.phase]);
      showAct(v, animate, prev); showFull(v, animate, prev);
    },
    destroy() { watch.disconnect(); table.end(); load.end(); claims.end(); for (const f of frozen.values()) URL.revokeObjectURL(f.url); frozen.clear(); },
  };
}
