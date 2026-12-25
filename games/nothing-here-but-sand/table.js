// The shared table: one storybook map, always the same island in the same place.
// Everything is drawn from the view alone. A phase that has just begun plays as theatre; after a reload it is shown finished.
import * as A from './art.js';

const { SPOTS, BAY_X, PALETTE: K, FONTS } = A;
const LAND = [[660, 712], [704, 702], [748, 712], [790, 702]], SZ = 0.44; // where the captains gather on the beach before they march, and how big they are there
const WASH = { night: K.night, page: '#2E1C10' }; // what the map is dimmed with: night, or the brown of an old page
const BESIDE = [ // where the diggers of a spot stand, first to fourth, seen from its plate: never on a name or an icon
  [[135, 66], [190, 66], [245, 66], [-135, 66]], [[-130, 104], [-58, 158], [-110, 158], [-162, 158]], [[130, 104], [58, 158], [110, 158], [162, 158]], [[-135, 66], [-190, 66], [-245, 66], [135, 66]],
  [[-135, 66], [-190, 66], [150, 72], [204, 72]], [[-135, 66], [-190, 66], [150, 72], [204, 72]],
  [[-135, 66], [-190, 66], [-110, 120], [-165, 120]], [[65, 146], [118, 158], [65, 222], [118, 222]], [[-65, 146], [-118, 158], [-65, 222], [-118, 222]], [[-60, 152], [-6, 164], [135, 66], [-29, 222]],
  [[-135, 66], [-190, 66], [140, 66], [192, 66]], [[175, 66], [228, 66], [-140, 66], [-192, 66]]];
const NOTEBOOK = ['island', 'bottle', 'delivery', 'gossip', 'scheme', 'dig', 'march', 'dug', 'peek', 'spotlight', 'sunset'];
const AT_CEREMONY = [[160, 690], [375, 690], [1065, 690], [1280, 690]];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export function mount(root, api) {
  const { h, players: P } = api;
  const still = !!api.reducedMotion || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const g = (cls, ...kids) => h('g', { class: cls }, ...kids);
  const T = (s, x, y, size, o) => A.lettering(s, x, y, size, o);
  const plain = (s, x, y, size, o) => A.lettering(s, x, y, size, { font: FONTS.text, weight: 700, ...o });
  const name = (seat) => P[seat].name;
  const and = (list) => (list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]);
  const names = (seats) => and(seats.map(name));
  // the line breaks that allow the largest letters: {ls, size}
  function fit(text, width, max, lines, wide = 0.68, enough = max) {
    let best = null;
    for (let n = 8; n <= 60; n++) { const ls = A.wrap(text, n), size = Math.min(max, width / (Math.max(...ls.map((l) => l.length)) * wide)); if (ls.length <= lines && (!best || size > best.size + 0.4 || (size >= enough && ls.length < best.ls.length))) best = { ls, size }; }
    return best || { ls: [text], size: Math.min(max, width / (text.length * wide)) };
  }

  // ---------- the stage: three sheets, so that waves at the back never redraw the letters in front ----------
  const sheet = (cls, ...kids) => h('svg', { class: 'sheet ' + cls, viewBox: '0 0 1440 848', preserveAspectRatio: 'xMidYMid meet' }, ...kids);
  const L = {}; for (const n of ['scene', 'light', 'ship', 'lanes', 'marks', 'plates', 'marksUp', 'actors', 'fx', 'signs', 'lanesUp', 'dock', 'crew', 'bays', 'gossip', 'show', 'prompt', 'next', 'top']) L[n] = g('l-' + n);
  const wash = h('rect.wash', { x: -240, y: -240, width: 1920, height: 1328, fill: K.night }), dark = g('l-dark');
  const cams = [g('cam', L.scene, L.light), g('cam', L.ship, L.lanes, L.marks, L.plates, L.marksUp, L.actors, L.fx)];
  root.replaceChildren(h('style', A.MOTION), sheet('back', cams[0]), sheet('mid', cams[1]), sheet('front', L.signs, L.lanesUp, L.dock, L.crew, L.bays, L.gossip, wash, dark, L.show, L.prompt, L.next, L.top));

  // ---------- time, movement ----------
  let view = null, lastKey = null, fast = false, timers = [], loops = [], hold = {}, pairsToday = [], paused = false, gold = null, alive = true;
  const at = (ms, fn) => { if (fast) fn(); else timers.push(setTimeout(() => { if (alive) fn(); }, ms)); };
  const every = (ms, fn) => loops.push(setInterval(() => { if (alive && !paused) fn(); }, ms));
  const stopAll = () => { timers.forEach(clearTimeout); loops.forEach(clearInterval); timers = []; loops = []; };
  const anim = (el, frames, ms, o = {}) => { if (fast || still || !el) return null; return el.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,1.35,.5,1)', fill: 'backwards', ...o }); };
  const tf = (x, y, s = 1, r = 0) => `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`;
  const put = (x, y, ...kids) => { const o = h('g', { style: { transform: tf(x, y) } }, g('in', ...kids)); o.in = o.firstChild; return o; }; // move the outside, animate the inside
  const pop = (o, delay = 0, ms = 460) => { anim(o.in, [{ transform: 'scale(.2)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'scale(1)' }], ms, { delay }); return o; };
  const slam = (el, delay = 0) => { anim(el, [{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(.94)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)' }], 320, { delay }); };
  const jolt = (px = 3) => cams.forEach((c) => anim(c.parentNode, [{ transform: 'none' }, { transform: `translate(${px}px,${px}px)` }, { transform: `translate(${-px}px,${-px / 2}px)` }, { transform: 'none' }], 180, { easing: 'linear' }));
  const quake = (ms) => cams.forEach((c) => anim(c.parentNode, Array.from({ length: Math.round(ms / 45) }, (_, i) => ({ transform: `translate(${(i % 2 ? 1 : -1) * 4}px,${(i % 3) - 1}px)` })), ms, { easing: 'linear' }));
  const swap = (layer, key, build) => { if (layer.k === key) return false; layer.k = key; const made = build(); layer.replaceChildren(...[made].flat(4).filter(Boolean)); return true; };
  const setWash = (o, tint) => { if (tint) wash.style.fill = tint; wash.style.opacity = o; };

  // The camera leans in on one spot. Returns where a point of the map ends up on the screen.
  function lean(spot, s = 1.45, left = spot != null && SPOTS[spot].x < 720) {
    if (spot == null) { cams.forEach((c) => { c.style.transform = 'none'; }); return (x, y) => [x, y]; }
    const { x, y } = SPOTS[spot], tx = clamp(left ? 430 : 1010, 1550 - s * (1680 - x), s * (x + 240) - 110), ty = clamp(440, 860 - s * (1088 - y), s * (y + 240) - 14);
    cams.forEach((c) => { c.style.transform = `translate(${tx - s * x}px,${ty - s * y}px) scale(${s})`; });
    return (a, b) => [tx + s * (a - x), ty + s * (b - y)];
  }

  // ---------- sound ----------
  const S = {
    say: (n) => fast || api.sound(n), tone: (...a) => fast || api.tone(...a), noise: (...a) => fast || api.noise(...a),
    shovel() { S.noise(0.24, { freq: 1500, slide: 500, volume: 0.2, q: 0.8 }); S.tone(170, 0.07, { type: 'triangle', volume: 0.12, slide: 90 }); S.noise(0.3, { freq: 3200, slide: 1200, volume: 0.07, delay: 0.22 }); },
    cork() { S.tone(260, 0.07, { type: 'sine', slide: 900, volume: 0.3 }); S.noise(0.05, { freq: 900, volume: 0.18 }); },
    bloop() { S.tone(300, 0.16, { type: 'sine', slide: 620, volume: 0.22 }); S.tone(520, 0.1, { type: 'sine', slide: 800, volume: 0.09, delay: 0.12 }); },
    squawk() { [[1150, 620, 0], [980, 420, 0.24]].forEach(([f, to, d]) => { S.tone(f, 0.2, { type: 'sawtooth', slide: to, volume: 0.11, delay: d }); S.noise(0.18, { freq: 1900, slide: 900, volume: 0.13, q: 3, delay: d }); }); },
    snare(sec) { for (let t = 0, i = 0; t < sec; t += 0.15, i++) S.noise(0.06, { freq: 1900, volume: i % 4 ? 0.07 : 0.17, delay: t }); for (let t = 0; t < sec; t += 0.6) S.tone(95, 0.12, { type: 'sine', slide: 60, volume: 0.22, delay: t }); },
    tune(notes, step = 0.2, v = 0.045) { notes.forEach((f, i) => f && [1, 1.006].forEach((q) => S.tone(f * q, step * 1.25, { type: 'sawtooth', volume: v, delay: i * step }))); },
    gong() { [98, 147, 233, 311].forEach((f, i) => S.tone(f, 2.4 - i * 0.35, { type: 'sine', volume: 0.24 - i * 0.045, slide: f * 0.97 })); S.noise(0.3, { freq: 500, volume: 0.12 }); },
    fanfare() { [[392, 0], [392, 0.14], [523, 0.28], [659, 0.44], [784, 0.62]].forEach(([f, d]) => [1, 1.5].forEach((q) => S.tone(f * q, 0.26, { type: 'sawtooth', volume: 0.07, delay: d }))); for (let i = 0; i < 9; i++) S.tone(1200 + (i * 397) % 900, 0.09, { type: 'square', volume: 0.035, delay: 0.5 + i * 0.09 }); },
    clatter() { for (let i = 0; i < 9; i++) { S.noise(0.07, { freq: 900 + (i * 733) % 2600, volume: 0.17, q: 4, delay: i * 0.11 }); S.tone(150 + (i * 47) % 90, 0.12, { type: 'sawtooth', volume: 0.05, slide: 100, delay: i * 0.13 }); } },
    monkeys() { for (let i = 0; i < 8; i++) S.tone(700 + (i % 3) * 190, 0.08, { type: 'square', slide: 1100, volume: 0.05, delay: i * 0.12 }); S.tone(500, 1.1, { type: 'sine', slide: 1700, volume: 0.13, delay: 1 }); S.tone(1700, 0.9, { type: 'sine', slide: 380, volume: 0.13, delay: 2.1 }); },
    paper() { S.noise(0.9, { freq: 2600, slide: 900, volume: 0.13, q: 0.6 }); }, wave(v = 0.05) { S.noise(3.2, { freq: 420, slide: 240, volume: v, q: 0.5 }); }, gull() { S.tone(1500, 0.22, { type: 'triangle', slide: 1050, volume: 0.035 }); S.tone(1420, 0.26, { type: 'triangle', slide: 950, volume: 0.03, delay: 0.3 }); },
    pencil() { [0, 0.09, 0.2].forEach((d) => S.noise(0.08, { freq: 3400, volume: 0.09, delay: d })); },
  };
  const SHANTY = [392, 0, 392, 440, 392, 330, 294, 0, 330, 0, 349, 330, 294, 262, 0];

  // ---------- pieces that stay on the table ----------
  function scene(v) {
    const kind = v.phase === 'harbour' ? 'harbour' : v.phase === 'ceremony' || v.phase === 'crowned' ? 'ceremony' : 'map', late = v.day === 3 ? 3 : 1;
    swap(L.scene, kind === 'map' ? `map${v.voyage.island}-${v.shoreSeed}-${late}` : kind, () => (kind === 'harbour' ? A.harbourScene() : kind === 'ceremony' ? [A.ceremonyScene(), g('bunt', A.bunting({ at: [-240, -34], w: 1920, sag: 84, players: P }))] : A.mapScene({ seed: v.shoreSeed || 1, day: late })));
    if (swap(L.light, kind === 'map' ? 'd' + v.day : '', () => (kind === 'map' && v.day ? A.daylight({ day: v.day }) : []))) anim(L.light, [{ opacity: 0 }, { opacity: 1 }], 1500, { easing: 'ease' });
    for (const l of [cams[0], L.crew, L.show]) l.classList.toggle('up', v.phase === 'crowned'); // clear of the kit's winner bar
    const here = kind === 'map' && !(v.ended === 'monkeys' && !hold.ship);
    swap(L.ship, here ? 'ship' : '', () => (here ? A.ship({ at: [1230, 712], scale: 0.72 }) : []));
    swap(L.dock, kind === 'ceremony' ? '' : 'dock', () => (kind === 'ceremony' ? [] : A.dock()));
    swap(L.signs, kind === 'map' ? `${v.voyage.island}-${v.day}` : '', () => (kind === 'map' ? [A.islandSign({ at: [172, 57], island: v.voyage.island, of: v.voyage.islands, value: v.voyage.value, finder: v.voyage.finder }), A.daySign({ at: [1268, 57], day: v.day })] : []));
    return kind;
  }

  function plateState(v, id) {
    if (hold.plates && hold.plates.has(id)) return null;
    if (hold.glow === id) return 'glow';
    if (v.phase === 'inquest-clues' && v.inquest.clues.length) { const all = v.inquest.clues, left = all[all.length - 1].left; return !left.includes(id) ? 'dim' : left.length === 1 ? 'glow' : 'normal'; }
    if (v.stamps.some((e) => e.spot === id) && !(hold.stamps && hold.stamps.has(id))) return v.phase.startsWith('inquest') ? 'normal' : 'empty';
    return 'normal';
  }
  const plateG = SPOTS.map(() => g('plate')); L.plates.append(...plateG);
  function plates(v, kind) {
    v.spots.forEach((s, id) => {
      const st = kind === 'map' ? plateState(v, id) : null, before = plateG[id].st;
      if (!swap(plateG[id], st ? st + A.featuresOf(s) : '', () => (st ? A.spotPlate(s, { at: [SPOTS[id].x, SPOTS[id].y], state: st }) : []))) return;
      plateG[id].st = st;
      const box = plateG[id].querySelector('.nhs-spot');
      if (st && !before && hold.plates) { // new island: the plate first, its icons a moment later
        anim(box, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 460);
        box.querySelectorAll('.nhs-icon').forEach((e, i) => { e.classList.add('own'); anim(e, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 380, { delay: 1100 + i * 90 }); });
      } else if (st === 'empty' && before === 'normal') { slam(box.querySelector('.nhs-stamp')); }
      else if (before && st !== before) anim(box, [{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], 260);
    });
  }

  // Where the holes of a spot go. Two at Widow's Bathtub move left and those of Mutton Hill and Hermit's Hammock
  // stand beside the plate, so that neither the scroll nor the plate above covers a flag; Cook's Mistake has a smaller one in front, clear of the plate above.
  function markPlace(spot, i, n) {
    const { x, y } = SPOTS[spot], top = y - 47;
    if (spot === 1 && n > 1) return [[x - 76, top - 2], [x + 6, top - 2], [x - 34, top + 4]][i] || [x, top];
    if (spot === 4) return [[x + 98, y + 12], [x + 172, y + 12], [x + 98, y + 58]][i] || [x, top];
    if (spot === 5) return [[x + 98, y + 12], [x + 178, y + 12], [x + 98, y + 58]][i] || [x, top];
    if (spot === 10) return [[x + 2, y - 52], [x + 74, y - 52], [x - 60, y - 52]][i] || [x, top];
    return [[x + 2, top], [x + 82, top], [x - 62, top]][i] || [x, top];
  }
  function holeAt(v, x) { const same = v.holes.filter((q) => q.spot === x.spot); return markPlace(x.spot, same.findIndex((q) => q.id === x.id), same.length); }
  function marks(v, kind) {
    const list = kind === 'map' && !v.phase.startsWith('inquest-c') ? v.holes.filter((x) => !(hold.holes && hold.holes.has(x.id))) : [];
    const all = () => [...L.marks.children, ...L.marksUp.children];
    for (const e of all()) if (!list.some((x) => String(x.id) === e.dataset.id)) e.remove();
    for (const x of list) {
      let e = all().find((c) => c.dataset.id === String(x.id)); const says = hold.said === x.id ? null : x.said, fresh = !e;
      const [a, b] = holeAt(v, x); if (!e) { e = put(a, b); e.dataset.id = x.id; L.marks.append(e); } const home = [4, 5, 10].includes(x.spot) || (x.spot === 1 && v.holes.filter((q) => q.spot === 1).length > 1) ? L.marksUp : L.marks; if (e.parentNode !== home) home.append(e);
      e.style.transform = tf(a, b, x.spot === 10 ? 0.78 : 1);
      if (swap(e.in, 's' + says, () => A.digMark(P[x.seat], { at: [0, 0], day: x.day, says }))) { if (fresh) pop(e); else anim(e.querySelector('.nhs-says'), [{ opacity: 0 }, { opacity: 1 }], 300); }
    }
  }

  // the post road: thin and behind the names once the bottles have arrived
  const slot = (v, lane) => { const inn = v.lanes.filter((l) => l.day === v.day && l.to === lane.to), i = inn.findIndex((l) => l.from === lane.from); return [[BAY_X[lane.from] + 26, 703], [BAY_X[lane.to] + 74 + i * 34, 703]]; };
  const road = (v, lane, thin) => { const [a, b] = slot(v, lane); return A.seaLane(a, b, { player: P[lane.from], lift: 70 + Math.abs(b[0] - a[0]) * 0.11, thin }); };
  function lanes(v, kind) {
    const on = kind === 'map' && ['gossip', 'scheme'].includes(v.phase), list = on ? v.lanes.filter((l) => l.day === v.day) : [];
    if (swap(L.lanes, JSON.stringify(list), () => list.map((l) => road(v, l, true).el))) anim(L.lanes, [{ opacity: 0 }, { opacity: 1 }], 500, { easing: 'ease' });
  }

  function bays(v, kind) {
    const ph = v.phase, today = v.lanes.filter((l) => l.day === v.day), best = Math.max(...v.captains.map((c) => c.gold)), ch = v.phase === 'inquest-chest' || v.phase === 'dug';
    if (kind === 'ceremony') { swap(L.bays, 'none', () => []); return; }
    if (kind === 'harbour') { swap(L.bays, 'pier' + v.lamps.map(Number).join(''), () => pier(v)); return; }
    if (L.bays.k !== 'on') { L.bays.k = 'on'; L.bays.replaceChildren(...P.map(() => g('bay'))); }
    P.forEach((p, i) => {
      const lane = today.find((l) => l.from === i), lamp = v.lamps && v.lamps[i], o = { gold: gold ? gold[i] : v.captains[i].gold };
      if (ph === 'harbour' || ph === 'peek') o.status = lamp ? 'lit' : 'lamp';
      if (ph === 'bottle') { o.status = lamp ? 'sealed' : 'writing'; if (!lamp && v.blocked[i] != null) o.notTo = v.blocked[i]; }
      if (['delivery', 'gossip', 'scheme', 'dig'].includes(ph)) { if (lane && !(hold.wrote && hold.wrote.has(i))) o.wroteTo = lane.to; if (v.rum.includes(i) && ph !== 'dig') o.status = 'rum'; }
      if (ph === 'scheme') o.status = lamp ? 'lit' : 'lamp'; if (ph === 'dig' && lamp) o.status = 'shovel';
      if (NOTEBOOK.includes(ph) && v.fedUp.some((q) => q.includes(i))) o.fedUp = true;
      if (hold.mood) o.mood = hold.mood[i] || undefined;
      const need = v.waiting.includes(i), lead = best > 0 && v.captains[i].gold === best && !ch, clue = ph === 'inquest-clues' && v.inquest.clues.find((c) => c.seat === i), b = L.bays.children[i], had = b.status;
      const changed = swap(b, JSON.stringify([o, need, lead, clue && clue.clue.id]), () => {
        const x = BAY_X[i], art = { ...o, at: [x, 848], notTo: o.notTo == null ? null : P[o.notTo], wroteTo: o.wroteTo == null ? null : P[o.wroteTo] };
        return g('in', need && frame(x - 57, 719, x + 179, 845), A.captainBay(p, art), lead && A.admiralHat({ at: [x + 128, 738], scale: 0.19, rotate: 7 }), clue && clueNote(clue.clue, x + 62));
      });
      b.status = o.status + (o.wroteTo ?? '');
      if (changed && had !== undefined && had !== b.status) anim(b.firstChild, [{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }], 300, { easing: 'ease-out' });
    });
  }
  const frame = (x0, y0, x1, y1) => h('path.need', { d: `M${x0} ${y0 + 2}L${x1 - 1} ${y0}L${x1} ${y1}L${x0 + 2} ${y1 - 1}Z` }); // a gilt frame: this captain must act
  function pier(v) { // the harbour: a name board for every captain, and a lantern where somebody has already left
    return [A.parrot({ at: [905, 734], scale: 0.6, pose: 'smug' }), A.chest({ at: [1372, 736], scale: 0.62 }), P.map((p, i) => {
      const [x, y] = A.HARBOUR.jetty[i], on = v.lamps[i];
      return g('board', on && A.lantern({ at: [x, y], scale: 1.25, lit: true }), !on && frame(x - 92, 750, x + 92, 822), A.note({ w: 172, h: 62, at: [x, 786], pin: false, seed: 30 + i }), A.badge(p, { at: [x - 59, 785], scale: 0.78 }), T(name(i), x + 18, 794, A.fitSize(name(i), 106, 25)));
    }), A.note({ w: 486, h: 56, at: [1130, 788], pin: false, seed: 12 }), plain('Nobody digs until everybody is aboard.', 1130, 795, 22)];
  }
  function clueNote(clue, x) {
    const ls = A.wrap(clue.text, 13);
    return g('cluenote', A.note({ w: 242, h: 122, at: [x, 782], pin: false }), A.clueIcon(clue, { at: [x - 80, 781], scale: 1.2 }), ls.map((l, i) => T(l, x + 34, 789 + (i - (ls.length - 1) / 2) * 26, 20)));
  }

  function gossip(v, kind) {
    const talk = ['scheme', 'dig'].includes(v.phase), line = v.gossips.find((x) => x.day === v.day), idle = ['bottle', 'island', 'march', 'dug', 'peek'].includes(v.phase) && !hold.quiet;
    const key = kind !== 'map' ? '' : talk && line ? 'g' + line.text : idle ? 'idle' : '';
    if (swap(L.gossip, key, () => (!key ? [] : key === 'idle' ? A.parrot({ at: [92, 716], scale: 0.62, pose: 'smug' }) : A.gossipCorner({ text: line.text }))) && key) anim(L.gossip, [{ opacity: 0, transform: 'translate(120px,-90px) scale(1.25)' }, { opacity: 1, transform: 'none' }], 450, { easing: 'ease-out' });
  }

  // ---------- the scroll at the top says what is going on ----------
  let said = {};
  function prompt(a, b, sub) { said = { a, b, sub }; drawPrompt(); }
  function drawPrompt() {
    const { a, b, sub } = said, late = view && ['bottle', 'scheme', 'dig'].includes(view.phase) && view.waiting.length > 0 && view.waiting.length < 3 ? `Waiting for ${names(view.waiting)}.` : null, note = late || sub;
    const harbour = view && view.phase === 'harbour', old = L.prompt.head;
    if (!swap(L.prompt, a ? JSON.stringify([a, b, note, harbour]) : '', () => {
      if (!a) return [];
      const heads = [a, b].filter(Boolean), size = Math.min(...heads.map((s) => A.fitSize(s, 266, b ? 31 : 38, 18))), three = note ? fit(note, 284, 23, 3, 0.53, 21.5) : { ls: [], size: 23 }, { ls, size: small } = three.size < 19 ? fit(note, 284, 23, 5, 0.53, 19) : three, step = b ? size * 1.07 + 1 : 40, lh = small * 1.12;
      const words = heads.length * step + ls.length * lh, tall = Math.max(60 + words, 132), box = put(harbour ? 1125 : 720, (harbour ? 24 : 6) + tall / 2), top = -words / 2;
      box.in.append(A.scroll({ w: 324, h: tall, at: [0, 0] }), ...heads.map((s, i) => T(s, 0, top + step * 0.74 + i * step, size)), ...ls.map((s, i) => plain(s, 0, top + heads.length * step + small * 0.86 + i * lh, small, { fill: '#6A4A30', weight: 600 })));
      return box;
    })) return;
    L.prompt.head = a + b; if (old !== L.prompt.head && a) anim(L.prompt.firstChild && L.prompt.firstChild.in, [{ transform: 'scaleY(.15)', opacity: 0.3 }, { transform: 'scaleY(1)', opacity: 1 }], 380);
  }
  function rotate(a, b, subs) { let i = 0; prompt(a, b, subs[0]); if (subs.length > 1) every(9000, () => { i = (i + 1) % subs.length; prompt(a, b, subs[i]); }); }

  const press = (e) => { if (e.type === 'keydown' && e.key !== 'Enter') return; if (view && view.canSkip) { api.sound('tap'); api.act({ type: 'next' }); } };
  function nextButton(v) {
    const word = !v.canSkip ? '' : v.phase === 'scheme' ? 'Dig now' : 'Next', w = word === 'Next' ? 112 : 162, x = 1426 - w / 2, y = v.phase === 'ceremony' ? 172 : 684;
    swap(L.next, word + y, () => (word ? h('g.go', { role: 'button', tabindex: 0, 'data-tap': '', 'aria-label': word, onclick: press, onkeydown: press }, A.note({ w, h: 50, at: [x, y], pin: false, tone: K.goldLight, seed: 9 }), T(word, x - 9, y + 7, 21), h('path', { d: `M${x + w / 2 - 27} ${y - 8}l11 8l-11 8Z`, fill: K.ink })) : []));
  }

  // ---------- captains on foot ----------
  const cast = new Map();
  function actor(seat, o) { // {x, y, s, pose, mood, walking, bare, parent, flip}
    let a = cast.get(seat);
    if (!a) { a = { el: put(0, 0), k: '' }; cast.set(seat, a); }
    const parent = o.parent || L.actors, fresh = a.el.parentNode !== parent;
    if (fresh) parent.append(a.el);
    const was = a.x == null || fresh ? null : tf(a.x, a.y, a.s);
    Object.assign(a, { x: o.x ?? a.x, y: o.y ?? a.y, s: o.s ?? a.s ?? SZ }); a.el.style.transform = tf(a.x, a.y, a.s);
    const k = [o.pose || 'stand', o.mood || '', !!o.walking, !!o.bare, !!o.flip].join();
    if (k !== a.k) { a.k = k; a.el.in.replaceChildren(A.captain(P[seat], { at: [0, 0], pose: o.pose, mood: o.mood, bare: o.bare, flip: o.flip, class: o.walking ? 'walking' : null }), ...(o.pose === 'sleep' ? [A.zzz({ at: [70, -250], scale: 1.2 })] : [])); }
    return { ...a, was, fresh };
  }
  const hop = (seat, delay = 0) => { const a = cast.get(seat); if (a) anim(a.el.in, [{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(-60px) scale(.96,1.05)' }, { transform: 'translateY(0) scale(1.05,.94)', offset: 0.85 }, { transform: 'none' }], 480, { delay, easing: 'ease-in-out' }); };
  const leave = (keep = []) => { for (const [s, a] of cast) if (!keep.includes(s)) { a.el.remove(); cast.delete(s); } };
  const depth = () => [...cast.values()].filter((a) => a.el.parentNode === L.actors).sort((a, b) => a.y - b.y).forEach((a) => L.actors.append(a.el));
  const foot = (spot, i) => { const s = SPOTS[spot], [dx, dy] = BESIDE[spot][i]; return [s.x + dx, Math.min(s.y + dy, 712)]; };
  const flank = (spot, i) => [SPOTS[spot].x + [-130, 130, -182, 182][i], Math.min(SPOTS[spot].y + 66 + (i > 1 ? 12 : 0), 712)]; // both sides of a raised chest
  function stands(v) { // where everybody ends up today
    const out = [];
    for (const w of v.walks) { if (w.spot == null) { out.push({ seat: w.seat, x: LAND[w.seat][0], y: 712, home: true }); continue; }
      const q = v.walks.filter((x) => x.spot === w.spot).findIndex((x) => x.seat === w.seat), [x, y] = foot(w.spot, q); out.push({ seat: w.seat, x, y, spot: w.spot, flip: x > SPOTS[w.spot].x }); }
    return out;
  }

  // ---------- things that several scenes use ----------
  function board(rows, foot, side) { // who gets what, on a pinned note
    const w = 540, hh = 58 + rows.length * 86 + (foot ? 14 + foot.length * 30 : 0), o = put(side === 'left' ? 330 : 1110, 430); o.rows = [];
    o.in.append(A.note({ w, h: hh, at: [0, 0], seed: 8 }));
    rows.forEach((r, i) => { const y = -hh / 2 + 78 + i * 86, line = g('row', A.badge(P[r.seat], { at: [-222, y], scale: 1.15 }), T(name(r.seat), -184, y + 2, A.fitSize(name(r.seat), 250, 32), { anchor: 'start' }), plain(r.why, -184, y + 30, 22, { anchor: 'start', fill: '#6A4A30' }), T('+' + r.total, 238, y + 17, 52, { anchor: 'end', fill: K.goldDeep, halo: K.cream })); o.rows.push(line); o.in.append(line); });
    (foot || []).forEach((t, i) => o.in.append((rows.length ? plain : T)(t, 0, hh / 2 - 26 - (foot.length - 1 - i) * 30, rows.length ? 21 : 27)));
    return o;
  }
  const shareWhy = (gain, n) => (n === 2 ? `${gain.share} each for two` : `${gain.share} each: half for three`) + (gain.bonus ? `, +${gain.bonus} as finder` : '');
  function gainsBoard(v, gains, spot) {
    const out = P.map((p) => p.seat).filter((i) => !gains.some((x) => x.seat === i));
    return board(gains.map((x) => ({ seat: x.seat, total: x.total, why: shareWhy(x, gains.length) })), out.length ? [`It came up without ${names(out)}: 0.`] : null, SPOTS[spot].x < 720 ? 'right' : 'left');
  }
  function coins(from, to, n, start = 0) { // coins fly in a high arc and vanish into the pile
    if (fast || still) return;
    for (let i = 0; i < n; i++) at(start + i * 110, () => {
      const c = put(from[0], from[1], A.coin({ at: [0, 0], scale: 0.72 })); L.show.append(c);
      const mx = (from[0] + to[0]) / 2 + (i % 3) * 16, my = Math.min(from[1], to[1]) - 150;
      anim(c, Array.from({ length: 9 }, (_, k) => { const t = k / 8, u = 1 - t; return { transform: tf(u * u * from[0] + 2 * u * t * mx + t * t * to[0], u * u * from[1] + 2 * u * t * my + t * t * to[1], 1, t * 300) }; }), 620, { easing: 'linear', fill: 'both' });
      timers.push(setTimeout(() => { c.remove(); S.say('coin'); }, 620));
    });
  }
  function digging(x, y) { // the same picture, the same length and the same sound for every hole
    const o = put(x, y, A.spade({ at: [0, -8], scale: 0.62 })); L.fx.append(o);
    anim(o.in, [0, 1, 2].flatMap((i) => [{ transform: 'translateY(-26px) rotate(0deg)', offset: i / 3 }, { transform: 'translateY(6px) rotate(6deg)', offset: i / 3 + 0.12 }, { transform: 'translateY(2px) rotate(-22deg)', offset: i / 3 + 0.23 }]).concat({ transform: 'translateY(-26px) rotate(0deg)', offset: 1 }), 2100, { easing: 'ease-in-out' });
    if (!still) for (let i = 0; i < 18; i++) { const c = h('circle', { cx: x, cy: y, r: 2.6 + (i % 3), fill: i % 2 ? K.beachShade : K.beach, stroke: K.ink, 'stroke-width': 1.3, opacity: 0 }); L.fx.append(c);
      anim(c, [{ opacity: 1, transform: 'translate(0,0)' }, { opacity: 1, transform: `translate(${(i % 6) * 11 - 34}px,${-34 - (i * 13) % 30}px)`, offset: 0.5, easing: 'ease-in' }, { opacity: 0, transform: `translate(${(i % 6) * 17 - 50}px,8px)` }], 620, { delay: Math.floor(i / 6) * 700 + 260 + (i % 6) * 22, easing: 'ease-out', fill: 'none' }); }
  }
  function chestUp(spot, state = 'open') { const s = SPOTS[spot], o = put(s.x, s.y + 48, A.chest({ at: [0, 0], scale: 0.98, state })); L.fx.append(o); anim(o.in, [{ transform: 'translateY(70px) scale(.5)', opacity: 0 }, { transform: 'translateY(-46px) scale(1.12)', opacity: 1, offset: 0.55 }, { transform: 'none' }], 620); return o; }

  // ---------- the phases ----------
  const scenes = {
    harbour(v) {
      const list = v.captains.map((c, i) => [A.badge(P[i], { at: [-276, -66 + i * 46], scale: 0.9 }), plain(`Captain ${name(i)} ${c.epithet}`, -244, -57 + i * 46, Math.min(27, 530 / ((name(i).length + c.epithet.length + 9) * 0.56)), { anchor: 'start' })]), crew = put(560, 400, A.note({ w: 640, h: 232, at: [0, 0], seed: 4 }), list);
      L.show.append(A.titleLogo({ at: [560, 150], scale: 1.22 }), crew); pop(crew, 300);
      prompt('All aboard,', 'captains!', 'Tap your phone to climb on.');
      P.forEach((p, i) => { const on = v.lamps[i], [x, y] = (on ? A.HARBOUR.deck : A.HARBOUR.jetty)[i]; actor(i, { x, y, s: on ? 0.5 : 0.78, pose: on ? 'cheer' : ['stand', 'shrug', 'cross', 'point'][i], mood: on ? 'happy' : 'calm', parent: L.crew }); });
      if (!fast) S.tune(SHANTY); every(9000, () => S.tune(SHANTY));
    },
    island(v) {
      const n = v.voyage, west = SPOTS.map((s, id) => [s.x, id]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
      const half = (d) => { // the back of the rolled-up chart, one half on each side
        const x = d < 0 ? -260 : 720, o = put(0, 0, h('rect', { x, y: -260, width: 980, height: 1370, fill: K.seaDeep }));
        for (let i = 0; i < 20; i++) o.in.append(h('path', { d: `M${x} ${-230 + i * 68 + (i % 2) * 8}` + 'q20 -26 41 0t41 0'.repeat(12), fill: 'none', stroke: K.seaLight, 'stroke-width': 4, opacity: 0.5 }));
        o.in.append(h('path', { d: d < 0 ? 'M660 34H34V814H660' : 'M780 34H1406V814H780', fill: 'none', stroke: K.goldLight, 'stroke-width': 7 }), h('path', { d: d < 0 ? 'M660 50H50V798H660' : 'M780 50H1390V798H780', fill: 'none', stroke: K.goldLight, 'stroke-width': 2.5 }),
          h('rect', { x: d < 0 ? 672 : 720, y: -260, width: 48, height: 1370, fill: K.paperDeep, stroke: K.ink, 'stroke-width': 4 }), h('rect', { x: d < 0 ? 700 : 748, y: -260, width: 18, height: 1370, fill: K.ink, opacity: 0.16 })); return o; };
      leave(); hold.plates = new Set(west);
      prompt(`Island ${n.island}`, `${n.value} gold buried`, `Your phone has one true clue. Keep it to yourself. Finder's bonus here: ${n.finder}.`);
      if (!fast) {
        const l = half(-1), r = half(1), title = put(720, 424, A.scroll({ w: 860, h: 610, at: [0, 0] }), T(`Island ${n.island} of ${n.islands}`, 0, -152, 88), A.chest({ at: [0, 134], scale: 1.4 }), T(`${n.value} gold is buried here`, 0, 218, 48));
        L.top.append(l, r, title); pop(title, 100, 520); S.tune(SHANTY.slice(0, 9), 0.17);
        at(1900, () => { S.paper(); anim(title.in, [{ opacity: 1 }, { opacity: 0, transform: 'scale(1.15)' }], 300, { fill: 'both', easing: 'ease' });
          [[l, -1], [r, 1]].forEach(([e, d]) => anim(e, [{ transform: 'translate(0,0)' }, { transform: `translate(${d * 1010}px,0)` }], still ? 1 : 1300, { easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' })); if (still) L.top.replaceChildren(); });
        at(3300, () => L.top.replaceChildren());
      }
      west.forEach((id, i) => at(2500 + i * 70, () => { hold.plates.delete(id); sync(); S.say('tap'); }));
    },
    bottle(v) {
      leave(); const extra = v.fedUp.map((q) => `${names(q)} are fed up: they can't dig as a pair today.`);
      const ask = () => { if (view.grace) prompt('Cork it,', 'captains!', 'No cork, no bottle.'); else rotate('Write a', 'secret bottle', [v.day === 3 ? 'Last day! Lift it now or the tide takes it.' : v.day === 1 ? 'One captain, one spot, one clue. True or forged.' : 'Not to the captain you wrote to yesterday.', `Find the chest alone, then help lift it: ${v.voyage.finder} extra gold.`, ...extra]); };
      scenes.regrace = ask; ask(); every(2600, () => { if (view.waiting.length) S.noise(0.11, { freq: 4200, slide: 2800, volume: 0.022, q: 2 }); });
    },
    delivery(v) {
      const today = v.lanes.filter((l) => l.day === v.day), rum = v.rum.length > 0, head = today.length ? ["You've got", 'post!'] : ['No post', 'today!'];
      hold.wrote = new Set(today.map((l) => l.from)); leave();
      prompt(...head, rum ? (v.rum.length === 4 ? 'Nobody sent a bottle. Too much rum!' : `${names(v.rum)} sent no bottle. Too much rum!`) : 'Everyone sees who wrote to whom.');
      today.forEach((l, i) => {
        const r = road(v, l, false), t0 = 250 + i * 420, b = put(...slot(v, l)[1], A.bottle({ at: [0, 0], scale: 0.56, state: 'floating', player: P[l.from] }));
        at(t0, () => {
          L.lanesUp.append(r.el, b); anim(r.el, [{ opacity: 0 }, { opacity: 1 }], 350, { easing: 'ease' }); S.cork();
          if (!fast && !still) { const path = h('path', { d: r.d }), len = path.getTotalLength(); anim(b, Array.from({ length: 25 }, (_, k) => { const q = path.getPointAtLength((len * k) / 24); return { transform: tf(q.x, q.y + 6) }; }), 2500, { easing: 'ease-in-out' }); }
        });
        at(t0 + 2500, () => { S.bloop(); b.remove(); hold.wrote.delete(l.from); sync(); });
      });
      const bird = put(-80, 500, A.parrot({ at: [0, 0], scale: 0.62, pose: 'whisper' })); let from = [-80, 500]; const first = rum ? 2600 : 700, stay = Math.min(1500, (5300 - first) / Math.max(1, v.parrotTo.length)); // time to read who sent nothing
      v.parrotTo.forEach((s, i) => at(first + i * stay, () => { const to = [BAY_X[s] - 128, 742]; if (!bird.parentNode) L.lanesUp.append(bird); bird.style.transform = tf(...to); anim(bird, [{ transform: tf(...from) }, { transform: tf((from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 110, 1, -8) }, { transform: tf(...to) }], 560, { easing: 'ease-in-out' }); from = to; S.noise(0.3, { freq: 1100, volume: 0.05 }); prompt(...head, `The parrot is whispering to ${name(s)}.`); }));
    },
    gossip(v) {
      const line = v.gossips[v.gossips.length - 1], spot = (line.parts.find((p) => p && typeof p === 'object' && p.spot != null) || {}).spot, { ls, size } = fit(line.text, 680, 58, 4), hh = 80 + ls.length * size * 1.2;
      prompt('The parrot', 'knows things', v.options.tipsy ? null : 'He never lies. Unlike the rest of you.'); setWash(0.5, WASH.page); if (spot != null) hold.glow = spot;
      const bird = put(262, 700, A.parrot({ at: [0, 0], scale: 1.9, pose: 'squawk', class: 'talking' })), y = 430, say = put(880, y, A.speech({ w: 780, h: hh, at: [0, 0], tail: [-62, hh / 2 - 40] }), ls.map((l, i) => T(l, 0, (i - (ls.length - 1) / 2) * size * 1.2 + size * 0.34, size)));
      L.show.append(bird); anim(bird.in, [{ transform: 'translate(-420px,-160px) rotate(-14deg)' }, { transform: 'none' }], 520, { easing: 'cubic-bezier(.3,1.2,.5,1)' });
      at(480, () => { S.squawk(); L.show.append(say); pop(say); });
      at(3800, () => { if (!fast) bird.in.firstChild.classList.remove('talking'); });
    },
    scheme(v) {
      const to = v.lanes.filter((l) => l.day === v.day), post = (i) => to.filter((l) => l.to === i), tips = [];
      P.forEach((p, i) => { const n = post(i).length; tips.push(n > 1 ? `${name(i)}, ${n === 2 ? 'two' : 'three'} captains wrote to you. Popular!` : n ? `${name(i)}, what did ${name(post(i)[0].from)} write to you?` : `${name(i)}, what did the parrot whisper?`); });
      const k = v.day % 4, order = [...tips.slice(k), ...tips.slice(0, k)]; order.splice(2, 0, 'Read your bottle aloud. Or invent one.'); order.push('Who do you believe? Look them in the eye.');
      leave(); rotate('Talk! Lie!', 'Make a deal!', order); every(7000, () => S.wave()); every(16500, () => S.gull());
    },
    dig(v) {
      const ask = () => (view.grace ? prompt('Grab a shovel,', 'captains!', 'No shovel, no dig.') : prompt('Pick your spot', 'in secret', 'Two or three can lift the chest. Four is a disaster.'));
      setWash(0.12, WASH.night); scenes.regrace = ask; ask();
      P.forEach((p, i) => { const fresh = !cast.has(i); actor(i, { x: LAND[i][0], y: LAND[i][1], s: SZ, pose: v.lamps[i] ? 'shovel' : 'stand' }); if (fresh) hop(i, i * 90); });
    },
    march(v) {
      prompt('Off they go!'); S.snare(3.2);
      const goal = stands(v);
      goal.forEach((q) => { if (q.home) return void actor(q.seat, { x: q.x, y: q.y, s: SZ, pose: 'sleep' });
        const [x0, y0] = LAND[q.seat], bridge = SPOTS[q.spot].side === 'north' ? [[712 + q.seat * 6, 398], [712 + q.seat * 6, 326]] : [], pts = [[x0, y0], ...bridge, [q.x, q.y]];
        const a = actor(q.seat, { x: q.x, y: q.y, s: SZ, pose: 'walk', walking: !fast, flip: false }), d = pts.map((p, i) => (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0)), sum = d.reduce((m, n) => m + n, 0); let run = 0;
        q.go = () => anim(a.el, pts.map((p, i) => { run += d[i]; return { transform: tf(p[0], p[1], SZ), offset: Math.min(1, run / sum) }; }), 3200, { easing: 'linear' }); });
      depth(); goal.forEach((q) => q.go && q.go());
      at(3200, () => { goal.forEach((q) => q.home || actor(q.seat, { pose: 'shovel' })); S.say('thud'); const late = goal.filter((q) => q.home).map((q) => q.seat); if (late.length) prompt('They are', 'there!', `${names(late)} overslept.`); });
    },
    dug(v) {
      const lone = v.outcomes.filter((o) => o.outcome === 'hole'), empty = v.outcomes.filter((o) => o.outcome === 'empty'), row = v.outcomes.filter((o) => o.outcome === 'squabble'), up = v.outcomes.find((o) => o.outcome === 'raised'), ape = v.outcomes.find((o) => o.outcome === 'monkeys'), mine = v.holes.filter((x) => x.day === v.day);
      pairsToday = v.day < 3 && !v.ended ? empty.filter((o) => o.seats.length === 2).map((o) => o.seats) : [];
      hold.holes = new Set(mine.map((x) => x.id)); hold.stamps = new Set(v.stamps.filter((e) => e.day === v.day).map((e) => e.spot)); hold.ship = true; for (const a of cast.values()) a.el.getAnimations().forEach((x) => x.cancel()); // whoever is still walking has arrived
      stands(v).forEach((q) => { const quarrel = row.some((o) => o.spot === q.spot); actor(q.seat, { x: q.x, y: q.y, s: SZ, pose: q.home ? 'sleep' : quarrel ? 'cross' : 'shovel', flip: quarrel && q.flip }); }); depth();
      prompt(v.outcomes.length ? 'Dig!' : 'Nobody digs', v.outcomes.length ? null : 'today');
      if (!fast) { for (const o of v.outcomes) if (o.outcome !== 'squabble') { const m = mine.find((x) => x.spot === o.spot), n = v.holes.filter((x) => x.spot === o.spot).length; digging(...(m ? holeAt(v, m) : markPlace(o.spot, Math.min(n, 1), n + 1))); } if (v.outcomes.length > row.length) [150, 850, 1550].forEach((t) => at(t, S.shovel)); }
      let t = v.outcomes.length ? 2200 : 300;
      at(t, () => { L.fx.replaceChildren(); });
      if (lone.length) { at(t, () => { hold.holes = null; sync(); lone.forEach((o) => actor(o.seats[0], { pose: 'stand' })); S.say('thud'); const who = lone.map((o) => o.seats[0]); prompt(who.length === 1 ? `${name(who[0])} digs` : `${['Two', 'Three', 'Four'][who.length - 2]} captains`, who.length === 1 ? 'alone.' : 'dig alone.', v.ended ? 'Those holes are opened at the Inquest.' : who.length === 1 ? `Only ${name(who[0])} knows what is in there.` : who.length < 4 ? `Only ${names(who)} know what they found.` : 'Only they know what they found.'); }); t += 950; }
      if (empty.length) { at(t, () => { hold.stamps = null; sync(); S.say('thud'); jolt(); empty.forEach((o) => o.seats.forEach((s) => actor(s, { pose: 'shrug', mood: 'angry' }))); prompt('EMPTY!', null, pairsToday.length === 1 ? `${names(pairsToday[0])} are now fed up with each other.` : pairsToday.length ? 'Both pairs are now fed up.' : 'No chest there. That is certain.'); }); t += 950; }
      if (row.length) { at(t, () => { S.clatter(); row.forEach((o) => { const s = SPOTS[o.spot], c = put(s.x, s.y + 76, A.squabble({ at: [0, 0], scale: 0.95, players: o.seats.map((i) => P[i]) })); o.seats.forEach((i) => { cast.get(i).el.style.opacity = 0; }); L.fx.append(c); pop(c); anim(c.in, Array.from({ length: 24 }, (_, i) => ({ transform: `translate(${(i % 2 ? 5 : -5)}px,${(i % 3) * 3 - 3}px) rotate(${(i % 4) - 1.5}deg)` })), 1900, { delay: 460, easing: 'linear' }); }); prompt('Squabble!', null, `${row.length > 1 ? 'Both pairs' : names(row[0].seats)} are too busy arguing to dig.`); }); t += 950; }
      if (up || ape) {
        const o = up || ape, s = SPOTS[o.spot]; let to = (x, y) => [x, y];
        at(t, () => { hold.quiet = true; sync(); to = lean(o.spot); prompt('What is', 'this?'); S.say('drum'); });
        at(t + 500, () => quake(800));
        at(t + 1300, () => { chestUp(o.spot); S.fanfare(); jolt(5); o.seats.forEach((i, n) => { const [x, y] = flank(o.spot, n), a = actor(i, { x, y, pose: 'cheer', mood: 'happy', flip: false }); if (a.was) anim(a.el, [{ transform: a.was }, { transform: tf(x, y, SZ) }], 320, { easing: 'ease-out' }); hop(i, 100); }); depth(); hold.mood = Object.fromEntries(o.seats.map((i) => [i, 'happy'])); prompt('The chest', 'comes up!', up ? `${names(o.seats)} lift it at ${s.name}.` : 'All four of you lift it!'); sync(); });
        if (up) at(t + 2300, () => { const b = gainsBoard(v, up.gains, o.spot); b.classList.add('gains'); L.show.append(b); pop(b); S.say('coin'); });
        else {
          at(t + 2300, () => { prompt('Wait. Who is', 'guarding the ship?'); P.forEach((p, i) => actor(i, { pose: 'stand', mood: 'shock' })); hold.mood = { 0: 'shock', 1: 'shock', 2: 'shock', 3: 'shock' }; hold.ship = false; lean(null); sync(); S.monkeys(); const b = put(1230, 712, A.ship({ at: [0, 0], scale: 0.72, state: 'stolen', flip: true })); L.fx.append(b); if (fast || still) b.remove(); anim(b, [{ transform: tf(1230, 712) }, { transform: tf(1230, 712), offset: 0.15 }, { transform: tf(1800, 700) }], 3000, { easing: 'ease-in', fill: 'both' }); });
          at(t + 3600, () => prompt('Monkeys!', null, 'They sail off with all of it. 0 gold for everyone.'));
        }
      } else if (v.ended === 'tide') at(Math.max(t, 3150), () => { prompt('The tide is', 'coming in ...', 'Three days are up.'); S.wave(0.14); });
    },
    peek(v) {
      const mine = v.holes.filter((x) => x.day === v.day); leave(mine.map((x) => x.seat));
      mine.forEach((x) => { const [a, b] = foot(x.spot, 0); actor(x.seat, { x: a, y: b, s: SZ, pose: 'stand' }); }); depth();
      prompt('Captains, inspect', 'your holes', 'Everybody looks, so nobody looks guilty.');
    },
    spotlight(v) {
      const { seat, spot } = v.speaker, s = SPOTS[spot], aside = spot === 4 || spot === 5, left = s.x < 720 && !aside, a = s.x + (left ? 146 : -146), y = Math.min(s.y + 66, 712), me = v.holes.find((x) => x.day === v.day && x.seat === seat);
      leave([seat]); const star = actor(seat, { x: a, y, s: 0.56, pose: 'stand', mood: 'calm' }); if (star.was) anim(star.el, [{ transform: star.was }, { transform: tf(a, y, 0.56) }], 700, { easing: 'ease-in-out' }); hold.quiet = true; if (me) hold.said = me.id;
      const to = lean(spot, 1.5, left), [cx, cy] = to(s.x + (left ? 46 : aside ? -16 : -46), s.y - 4), light = A.spotlight({ x: cx, y: cy, r: aside ? 300 : 272 }); dark.replaceChildren(light); light.style.transformOrigin = `${cx}px ${cy}px`;
      anim(light, [{ transform: 'scale(3.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 900, { easing: 'cubic-bezier(.5,0,.2,1)' });
      prompt(`${name(seat)}, what`, 'did you find?', v.upNext.length ? `Then ${names(v.upNext)}.` : null); if (!v.speaker.said) S.say('drum');
      const [hx, hy] = to(a, y - 92), bx = left ? 1040 : 400;
      scenes.speech = (p) => { // the line itself is never coloured, moved or sounded differently for a truth or a lie
        const lines = { sand: ['Nothing here', 'but sand!'], found: ['I found it!'], silent: ['. . .'] }[p.said], w = 520, hh = 210, by = 330;
        at(350, () => { const o = put(bx, by, A.speech({ w, h: hh, at: [0, 0], tail: [clamp(hx - (bx - w / 2) + (left ? 62 : -62), -400, w + 400), hy - (by - hh / 2)] }), p.said === 'silent' ? T('. . .', 0, 16, 110) : lines.map((l, i) => T(l, 0, (i - (lines.length - 1) / 2) * 62 + 18, 53))); L.show.append(o); pop(o); S.say('reveal'); hold.said = null; sync(); });
        at(1500, () => { const words = p.said === 'silent' ? `Captain ${name(seat)} says nothing at all. Interesting.` : p.caption, ls = A.wrap(words, 30), o = put(bx, by + 176, A.note({ w: 484, h: 44 + ls.length * 32, at: [0, 0], pin: false }), ls.map((l, i) => plain(l, 0, (i - (ls.length - 1) / 2) * 32 + 9, 27))); L.show.append(o); pop(o); });
      };
      if (v.speaker.said) scenes.speech(v.speaker);
    },
    sunset(v) {
      leave(); hold.quiet = true; S.wave(0.1); S.tone(392, 0.6, { type: 'sine', volume: 0.08 }); S.tone(262, 1.2, { type: 'sine', volume: 0.08, delay: 0.5 }); hold.mood = { 0: 'asleep', 1: 'asleep', 2: 'asleep', 3: 'asleep' };
      prompt('The sun sets', `on day ${v.day}`, pairsToday.length ? `${pairsToday.map(names).join(', and ')} are fed up tomorrow. They can't dig as a pair.` : v.day === 2 ? 'Tomorrow is the last day.' : 'Sleep well, captains.');
      const sun = put(1090, 780, A.daySun({ at: [0, 0], scale: 2.4, day: v.day })); sun.style.transform = tf(1010, 900, 1.3);
      const dusk = h('rect', { x: -240, y: -240, width: 1920, height: 1328, fill: 'url(#nhst-dusk)' }); dark.replaceChildren(h('linearGradient', { id: 'nhst-dusk', x1: 0, y1: 0, x2: 0, y2: 1 }, h('stop', { offset: 0.1, 'stop-color': '#3B2A6B', 'stop-opacity': 0.72 }), h('stop', { offset: 0.5, 'stop-color': '#B2476B', 'stop-opacity': 0.5 }), h('stop', { offset: 0.85, 'stop-color': '#FF8A2A', 'stop-opacity': 0.55 })), dusk, h('clipPath', { id: 'nhst-sky' }, h('rect', { x: -240, y: -240, width: 1920, height: 957 })), h('g', { 'clip-path': 'url(#nhst-sky)' }, sun)); anim(sun, [{ transform: tf(430, 330, 1), opacity: 0 }, { transform: tf(520, 320, 1.03), opacity: 1, offset: 0.12 }, { transform: tf(860, 430, 1.15), offset: 0.55 }, { transform: tf(1010, 900, 1.3) }], 2700, { easing: 'ease-in' }); anim(dusk, [{ opacity: 0 }, { opacity: 1 }], 1300, { easing: 'ease' });
    },

    'inquest-chest'(v) {
      const c = v.inquest.chest, s = SPOTS[c.spot]; leave(); hold.quiet = true;
      if (c.outcome === 'raised') {
        const to = lean(c.spot), b = gainsBoard(v, c.gains, c.spot), left = s.x < 720; chestUp(c.spot); L.show.append(b); prompt('The Inquest', null, 'All secrets come out. First, the gold.');
        c.gains.forEach((x, i) => { const [a, y] = flank(c.spot, i); actor(x.seat, { x: a, y, s: SZ, pose: 'cheer', mood: 'happy' }); coins(to(s.x, s.y), [(left ? 1110 : 330) + 170, 430 - (58 + c.gains.length * 86 + (c.gains.length < 4 ? 44 : 0)) / 2 + 78 + i * 86], Math.min(8, x.total), 900 + i * 1300); });
      } else if (c.outcome === 'monkeys') {
        prompt('The Inquest', null, 'All secrets come out. First, the bad news.'); hold.glow = c.spot; setWash(0.4, WASH.page);
        const boat = put(430, 640, A.ship({ at: [0, 0], scale: 1.75, state: 'stolen' })), b = board([], ['All four of you dug.', 'Nobody guarded the ship.', '0 gold for everyone,', 'the finder too.'], 'right'); L.show.append(boat, b);
        anim(boat, [{ transform: tf(1900, 655) }, { transform: tf(430, 640) }], 2100, { easing: 'ease-out' }); pop(b, 2100); S.monkeys(); P.forEach((p, i) => { hold.mood = { ...(hold.mood || {}), [i]: 'angry' }; });
      } else {
        prompt('The tide', 'takes it', 'Nobody lifted the chest in time.'); S.wave(0.18);
        const top = 'M-240 0C-200 -26 -160 26 -100 0' + 'q40 -26 80 0t80 0'.repeat(12) + 'V1300H-240Z', sea = h('g', { class: 'tide', style: { transform: tf(0, 210) } }, h('path', { d: top, fill: K.sea, opacity: 0.55, stroke: K.cream, 'stroke-width': 6 })); L.fx.append(sea); anim(sea, [{ transform: tf(0, 860) }, { transform: tf(0, 210) }], 1900, { easing: 'ease-in-out' });
        at(2500, () => { hold.glow = c.spot; const to = lean(c.spot); chestUp(c.spot, 'tide'); S.say('reveal'); prompt('It was here', 'all along.', s.name); sync(); const b = board([], ['Three days are up.', 'The tide took it:', '0 gold for everyone.'], s.x < 720 ? 'right' : 'left'); L.show.append(b); pop(b, 700); hold.to = to; });
        if (c.sympathy != null) at(4300, () => { const [x, y] = hold.to(s.x + (s.x < 720 ? -138 : 138), s.y + 86); actor(c.sympathy, { x, y: Math.min(y, 712), s: 0.86, pose: 'shrug', mood: 'shock', parent: L.show }); hop(c.sympathy); prompt(`Poor ${name(c.sympathy)}!`, null, 'Standing right on it. Alone. It takes two.'); S.say('bad'); });
      }
      const sad = c.missed && c.missed[0]; // a pair that squabbled on the chest without knowing
      if (sad) at(c.sympathy != null ? 5700 : 4700, () => { S.clatter(); const cloud = put(925, 88, A.stormCloud({ at: [0, 0], scale: 1.05 })); L.show.append(cloud); pop(cloud); prompt('Oh dear.', null, `On day ${sad.day} ${names(sad.seats)} stood on the chest, arguing.`); });
    },
    'inquest-clues'(v) {
      const c = v.inquest.clues, n = c[c.length - 1].left.length, spot = c[c.length - 1].left[0], early = c.length > 1 && c[c.length - 2].left.length === 1; leave(); hold.quiet = true; S.pencil();
      prompt('Your true clues', `${n} spot${n > 1 ? 's' : ''} left`);
      if (early) { hold.glow = spot; chestUp(spot, 'glow'); prompt('Your true clues', '1 spot left', `And this one agrees: ${SPOTS[spot].name}.`); } // three clues can be enough
      else if (n === 1) at(700, () => { hold.glow = spot; chestUp(spot, 'glow'); S.say('reveal'); prompt('Your true clues', '1 spot left', c.length < 4 ? `Three were enough: ${SPOTS[spot].name}.` : `Together they say ${SPOTS[spot].name}.`); sync(); });
    },
    'inquest-bottles'(v) {
      const d = v.inquest.days[v.inquest.days.length - 1], n = d.bottles.length, rank = { genuine: 0, forged: 1, accident: 2 }; leave(); hold.quiet = true; setWash(0.58, WASH.page);
      prompt('Who wrote what?', `Day ${d.day}`);
      const made = d.bottles.map((b, i) => {
        const x = 720 + (i - (n - 1) / 2) * 353, o = put(x, 398, A.openLetter({ from: P[b.from], to: P[b.to], spot: b.spot, clue: b.clue, stamp: b.stamp, passedFrom: b.passedFrom == null ? null : P[b.passedFrom] }, { at: [0, 0] }));
        const verdict = o.querySelector('.nhs-verdict'), note = verdict.nextSibling; o.verdict = [verdict, note].filter(Boolean); o.b = b; if (!fast) o.verdict.forEach((e) => { e.style.opacity = 0; });
        if (b.rightSpot) { o.right = put(108, -178, A.coin({ at: [0, 0], scale: 1.15 }), T('Right', 0, -2, 13), T('spot!', 0, 12, 13)); o.in.append(o.right); if (!fast) o.right.style.opacity = 0; }
        L.show.append(o); pop(o, i * 160); at(i * 160, S.cork); return o;
      });
      made.slice().sort((a, b) => rank[a.b.stamp] - rank[b.b.stamp]).forEach((o, i) => at(3300 + i * 1450, () => { o.verdict.forEach((e) => { e.style.opacity = 1; }); slam(o.verdict[0].querySelector('.nhs-stamp')); if (o.right) { o.right.style.opacity = 1; pop(o.right, 350); } if (o.b.stamp === 'genuine') S.say('tick'); else S.say('thud'); if (o.b.stamp === 'accident') S.say('good'); }));
      const said = [`"${d.gossip.text}"`, ...d.pities.map((x) => `To ${name(x.seat)}, in secret: "Nothing at ${SPOTS[x.spot].name}."`)], lines = n && said.length > 3 ? [said[0], said.slice(1, 3).join('  '), said.slice(3).join('  ')].filter(Boolean) : said, wide = Math.min(1180, Math.max(420, Math.max(...lines.map((l) => l.length)) * 10.6 + 110));
      const low = put(740, n ? 652 : 455, A.note({ w: wide, h: 30 + lines.length * 27, at: [0, 0], pin: false }), lines.map((l, i) => plain(l, 26, (i - (lines.length - 1) / 2) * 27 + 7, 21)), A.parrot({ at: [-wide / 2 + 4, 44], scale: 0.42, pose: d.gossip.hic ? 'tipsy' : 'perch' }), d.gossip.hic && A.stamp('hic', { at: [wide / 2 - 30, -24], scale: 0.9 }));
      L.show.append(low); pop(low, 900);
      if (!n) { const o = put(720, 320, T('Nobody wrote a word.', 0, 0, 46, { fill: K.cream })); L.show.append(o); }
    },
    'inquest-lines'(v) {
      const q = v.inquest, x = q.lines[q.lines.length - 1]; leave(); hold.quiet = true; setWash(0.68, WASH.page);
      if (!x) {
        prompt(q.unspoken.length ? 'The last holes' : 'Who lied', q.unspoken.length ? null : 'about sand?', q.unspoken.length ? 'Nobody had time to ask.' : 'Every word said in the spotlight.');
        q.unspoken.forEach((u, i, all) => { const o = put(720 + (i - (all.length - 1) / 2) * 340, 420, A.note({ w: 310, h: 320, at: [0, 0], seed: 11 + i }), A.badge(P[u.seat], { at: [0, -106], scale: 1.15 }), T(name(u.seat), 0, -52, 30), plain('dug alone at', 0, -24, 20), T(SPOTS[u.spot].name, 0, 6, A.fitSize(SPOTS[u.spot].name, 270, 25)), A.hole({ at: [0, 84], scale: 0.95 })), end = put(0, 96, u.truth === 'chest' ? A.chest({ at: [0, 2], scale: 0.44, state: 'open' }) : [], T(u.truth === 'chest' ? 'THE CHEST!' : 'Only sand.', 0, 34, 27, { fill: u.truth === 'chest' ? K.stamp : K.ink, halo: K.cream })); L.show.append(o); pop(o, i * 140); at(1700 + i * 300, () => { o.in.append(end); pop(end); S.say('tap'); }); });
        return;
      }
      const chest = x.truth === 'chest', spot = SPOTS[x.spot].name, lines = { sand: ['Nothing here', 'but sand!'], found: ['I found it!'], silent: ['. . .'] }[x.said];
      prompt('Who lied', 'about sand?', `Day ${x.day}, at ${spot}`);
      actor(x.seat, { x: 262, y: 676, s: 1.42, pose: 'stand', mood: 'calm', parent: L.show }); const bubble = put(640, 330, A.speech({ w: 430, h: 180, at: [0, 0], tail: [-82, 150] }), x.said === 'silent' ? T('. . .', 0, 14, 90) : lines.map((l, i) => T(l, 0, (i - (lines.length - 1) / 2) * 50 + 15, 42))); L.show.append(T(name(x.seat), 262, 318, 40, { fill: K.cream }), bubble); pop(bubble, 150); S.tone(330, 0.1, { volume: 0.1 });
      const pit = put(1140, 590, A.hole({ at: [0, 0], scale: 2.3 })), but = T('But in the hole ...', 1140, 366, 32, { fill: K.cream, halo: '#4A3423' }); L.show.append(pit, but);
      at(1050, () => { const w = put(1140, chest ? 600 : 590, chest ? A.chest({ at: [0, 0], scale: 1.15, state: 'open' }) : [], T(chest ? 'THE CHEST!' : 'Only sand.', 0, chest ? 50 : 76, 40, { fill: chest ? K.goldLight : K.cream, halo: K.ink })); L.show.append(w, but); pop(w); S.say(chest ? 'coin' : 'tap'); });
      if (x.said !== 'silent') at(1800, () => { const k = put(690, 540, A.stamp(x.lie ? 'lie' : 'truth', { at: [0, 0], scale: 2.1 })); L.show.append(k); slam(k.in); actor(x.seat, { pose: x.lie ? 'shrug' : 'cross', mood: x.lie ? 'sly' : 'happy', parent: L.show }); if (x.lie) S.gong(); else S.say('good'); });
      else at(1800, () => { const k = put(690, 530, T('Said nothing at all.', 0, 0, 32, { fill: K.cream })); L.show.append(k); pop(k); });
    },
    'inquest-scores'(v) {
      const s = v.inquest.scores, last = v.voyage.island === v.voyage.islands, next = v.voyage.values[v.voyage.island], top = Math.max(...s.map((x) => x.after)); leave(); hold.quiet = true; setWash(0.45, WASH.page);
      prompt('Gold!', null, last ? 'That was the last island.' : `Next island: ${next} gold.`); gold = s.map((x) => x.before);
      const why = (i) => { const c = v.inquest.chest, m = c.gains.find((x) => x.seat === i); return c.outcome === 'monkeys' ? 'monkeys took it' : c.outcome === 'tide' ? 'the tide took it' : !m ? 'not at the chest' : m.bonus ? `${m.share} and ${m.bonus} for the finder` : c.gains.length === 3 ? 'half a share' : 'a full share'; };
      const sheetG = put(720, 440, A.scroll({ w: 1330, h: 440, at: [0, 0] })); L.show.append(sheetG); pop(sheetG, 0, 380);
      s.forEach((x, i) => {
        const cx = (i - 1.5) * 312, pile = g('pile'), num = g('num'), draw = (n) => { pile.replaceChildren(A.goldPile({ at: [cx, 88], scale: 1.5, amount: n })); num.replaceChildren(T(n, cx, 156, 66)); gold[i] = n; };
        sheetG.in.append(A.bust(P[i], { at: [cx, -70], scale: 0.9, mood: x.gain ? 'happy' : 'calm' }), A.badge(P[i], { at: [cx + 80, -86], scale: 0.95 }), T(name(i), cx, -30, A.fitSize(name(i), 270, 36)), pile, num, plain(why(i), cx, 187, 23, { fill: '#6A4A30' })); draw(x.before);
        for (let n = x.before + 1; n <= x.after; n++) at(900 + (n - x.before) * 190, () => { draw(n); bays(view, 'map'); S.say('coin'); });
        if (x.gain) at(1100, () => { const plus = put(cx + 104, 148, T('+' + x.gain, 0, 0, 38, { fill: K.goldDeep, halo: K.cream })); sheetG.in.append(plus); pop(plus); });
        if (x.after === top && top > 0) at(4200, () => { const hat = put(cx, -182, A.admiralHat({ at: [0, 0], scale: 0.5, rotate: -4 })); sheetG.in.append(hat); anim(hat.in, [{ transform: 'translateY(-160px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 520, { easing: 'cubic-bezier(.4,0,.6,1.3)' }); S.say('tap'); });
      });
      at(4300, () => { const lead = s.filter((x) => x.after === top).map((x) => x.seat); if (top) prompt('Gold!', null, `${names(lead)} ${lead.length > 1 ? 'share the lead' : 'leads'}. ${last ? 'The last island is done.' : `Next island: ${next} gold.`}`); });
    },
    ceremony(v) { party(v); },
    crowned(v) { party(v); },
  };

  function party(v) {
    const { awards, winners } = v.ceremony, over = v.phase === 'crowned', now = awards[awards.length - 1]; prompt(null);
    L.show.append(A.throne({ at: [720, 650], scale: 1.2 }));
    P.forEach((p, i) => {
      const won = over && winners.includes(i), [x, y] = AT_CEREMONY[i], mine = awards.find((a) => a.seat === i), star = !over && now && now.seat === i;
      if (won) return;
      actor(i, { x, y, s: 0.82, pose: over ? ['cheer', 'shrug', 'cross', 'cheer'][i] : star ? 'cheer' : 'stand', mood: star ? 'happy' : undefined, parent: L.crew }); if (star) hop(i, 200);
      const tag = g('tag', A.note({ w: 206, h: 60, at: [x, 726], pin: false, seed: 30 + i }), A.badge(p, { at: [x - 80, 726], scale: 0.72 }), T(name(i), x - 58, 735, A.fitSize(name(i), 106, 24), { anchor: 'start' }), T(v.captains[i].gold, x + 88, 736, 28, { anchor: 'end', fill: K.goldDeep })); L.show.append(tag);
      if (mine) { const m = put(x + 88, 634, A.award(mine.key, { at: [0, 0], scale: 0.66 })); L.show.append(m); if (star) { anim(m, [{ transform: tf(462, 262, 2.2) }, { transform: tf(462, 262, 2.2), offset: 0.8 }, { transform: tf(x + 88, 634) }], 4000, { easing: 'ease-in-out' }); } }
    });
    if (!over) {
      const w = 760, card = put(720, 262, A.scroll({ w, h: 300, at: [0, 0] }));
      if (!now) card.in.append(T('And now, the prizes', 0, -10, 52), T('nobody wanted', 0, 52, 52));
      else { const ls = A.wrap(now.title, 20), why = A.wrap(now.because, 36), cap = v.captains[now.seat], hh = 34 + ls.length * 44 + why.length * 28; let y = -hh / 2 + 14; card.in.append(A.award(now.key, { at: [-258, 0], scale: 1.45 }));
        card.in.append(plain(`Captain ${name(now.seat)} ${cap.epithet}`, 92, y, 23, { fill: '#6A4A30' })); ls.forEach((l) => { y += 44; card.in.append(T(l, 92, y, 37)); }); y += 8; why.forEach((l) => { y += 28; card.in.append(plain(l, 92, y, 23)); }); }
      L.show.prepend(card); L.show.prepend(L.show.querySelector('.nhs-throne') ? L.show.querySelector('.nhs-throne').parentNode : card); pop(card); S.noise(0.4, { freq: 2400, slide: 1200, volume: 0.1 }); S.tune(now ? [523, 659, 784] : [392, 523, 659, 784], 0.14, 0.04); return;
    }
    const n = winners.length, size = n === 1 ? 1 : n === 2 ? 0.8 : 0.66;
    winners.forEach((i, k) => {
      const x = 720 + (k - (n - 1) / 2) * (n === 2 ? 170 : 128), y = 628; actor(i, { x, y, s: size, pose: 'cheer', mood: 'happy', bare: true, parent: L.show });
      const hat = put(x, y - 158 * size, A.admiralHat({ at: [0, 0], scale: n === 1 ? 0.9 : 0.46 })); L.show.append(hat);
      anim(hat, [{ transform: tf(x, -80, 1, -4) }, { transform: tf(x, y - 158 * size - 26, 1, 3), offset: 0.88, easing: 'ease-in' }, { transform: tf(x, y - 158 * size) }], 2100, { easing: 'cubic-bezier(.3,0,.6,1)' });
    });
    const who = `${n > 1 ? "Admirals" : "Admiral"} ${names(winners)}`, rib = put(720, 702, A.ribbon({ w: 480, h: 86, at: [0, 0] }), T(who, 0, -7, A.fitSize(who, 340, 33), { fill: K.cream }), plain(`${v.captains[winners[0]].gold} gold`, 0, 18, 23, { fill: K.cream }), winners.map((i, k) => A.award(awards[i].key, { at: [(k % 2 ? -1 : 1) * 212, 2 - Math.floor(k / 2) * 84], scale: 0.52 }))); L.show.append(rib); pop(rib, 2200);
    at(2050, () => { S.say('thud'); jolt(4); S.fanfare(); });
    if (!fast && !still) at(2200, () => { for (let i = 0; i < 40; i++) { const x = 60 + ((i * 337) % 1320), c = put(x, -60, A.coin({ at: [0, 0], scale: 0.5 + (i % 3) * 0.15 })); L.show.append(c); anim(c, [{ transform: tf(x, -60) }, { transform: tf(x + (i % 5) * 14 - 28, 900, 1, 540) }], 2200 + (i % 7) * 260, { delay: (i % 11) * 210, easing: 'ease-in', fill: 'both' }); } });
  }

  // ---------- one view in, one picture out ----------
  function keyOf(v) {
    const k = [v.phase, v.voyage.island, v.day], q = v.inquest;
    if (v.speaker) k.push(v.speaker.seat);
    if (q) k.push(q.clues.length, q.days.length, q.lines.length);
    if (v.ceremony) k.push(v.ceremony.awards.length);
    return k.join('/');
  }
  function sync() { const v = view, kind = scene(v); plates(v, kind); marks(v, kind); lanes(v, kind); bays(v, kind); gossip(v, kind); nextButton(v); drawPrompt(); }

  return {
    render(v, info = {}) {
      const before = view, key = keyOf(v); view = v; paused = !!info.paused;
      if (key !== lastKey) {
        const sameGains = lastKey && before.phase === 'dug' && v.phase === 'inquest-chest' && v.ended === 'raised';
        stopAll(); lastKey = key; hold = {}; gold = null; said = {}; for (const l of [L.show, L.fx, L.lanesUp, L.top, dark]) l.replaceChildren();
        for (const [s, a] of cast) { a.el.style.opacity = ''; if (!a.el.isConnected) cast.delete(s); }
        setWash(0); if (!(v.phase === 'spotlight' || sameGains)) lean(null);
        fast = !before && v.phase !== 'harbour' && v.phase !== 'island';
        scene(v); if (scenes[v.phase]) scenes[v.phase](v); if (!v.phase.startsWith('inquest') && fast) hold = { quiet: hold.quiet, mood: hold.mood, glow: hold.glow };
        sync(); fast = false;
      } else {
        if (v.grace && !before.grace && scenes.regrace) { loops.forEach(clearInterval); loops = []; scenes.regrace(); }
        if (v.speaker && v.speaker.said && !before.speaker.said) scenes.speech(v.speaker);
        if (v.phase === 'harbour') P.forEach((p, i) => { if (v.lamps[i] && !before.lamps[i]) { const [x, y] = A.HARBOUR.deck[i], a = actor(i, { x, y, s: 0.5, pose: 'cheer', mood: 'happy', parent: L.crew }); anim(a.el, [{ transform: a.was }, { transform: tf((x + A.HARBOUR.jetty[i][0]) / 2, 420, 0.62, 200) }, { transform: tf(x, y, 0.5, 360) }], 900, { easing: 'ease-in-out' }); } });
        if (v.phase === 'dig') P.forEach((p, i) => { if (v.lamps[i] && !before.lamps[i]) { actor(i, { pose: 'shovel' }); hop(i); } });
        sync();
      }
      for (const e of info.events || []) { // most sounds belong to a scene; these are the small ones in between
        if (e.name === 'aboard') { S.say('bell'); S.say('thud'); } else if (e.name === 'sealed') S.cork(); else if (e.name === 'ready') S.say(e.data && e.data.on ? 'tick' : 'tap'); else if (e.name === 'shovel') { S.noise(0.12, { freq: 2400, volume: 0.12, q: 5 }); S.tone(740, 0.12, { volume: 0.08 }); }
        else if (e.name === 'bell' || e.name === 'lamps') S.say('bell');
      }
    },
    destroy() { alive = false; stopAll(); root.replaceChildren(); },
  };
}
