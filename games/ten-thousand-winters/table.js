// Ten Thousand Winters: the shared table. Every render describes the whole scene as a list of keyed pieces;
// stage() moves the pieces that stayed, brings in the new ones and takes the old ones away.
import * as A from './art.js';

const SECS = { carve: 75, plead: 12, choose: 20, firstGuess: 20, compare: 45 };
// Moments inside a phase, in ms after it starts. The scene is drawn again at each of them.
const BEATS = { warn: [650, 4700], strike: [700, 3300], opening: [2500, 3500], uncover: [950, 1700], word: [650], vote: [650], fire: [900, 2300], ending: [1500], grid: [900], chapterOpen: [900] };
const NARROW = ['earthquake', 'restorer', 'descendant', 'shepherd'];
const EASE = 'cubic-bezier(.3,.9,.3,1)';

export function mount(root, api) {
  const { h, players, tone, noise } = api, calm = !!api.reducedMotion, box = '-90 -90 1180 1230';
  const world = h('div.tw-world'), back = h('div.tw-back'), scene = h('div.tw-scene'), light = h('div.tw-light'), air = h('div.tw-air');
  world.append(back, light, scene, air); root.append(A.artStyles(), world);
  const live = new Map(), timers = new Set();
  let mouthAt = null, view = null, info = {}, phaseKey = '', step = 0, stick = null, caveKey = '', dim = {}, raf = 0, gone = false;

  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (!gone) fn(); }, ms); timers.add(t); return t; };
  const nm = (i) => players[i].name;
  const era = () => (view.chapter > 1 ? 2 : 1);

  // ---------------------------------------------------------------- lettering and signs
  const pen = document.createElement('canvas').getContext('2d');
  const wide = (text, size, weight = 700) => { pen.font = `${weight} ${size}px ${A.FONT.text}`; return pen.measureText(text).width; };
  const fitSize = (text, size, max, least = 16) => Math.max(least, Math.min(size, size * max / Math.max(1, wide(text, size))));
  function sign(text, { size = 44, tone: ink = 'groove', max = 820 } = {}) { // carved letters; names with accents fall back to a written face
    const up = String(text).normalize('NFC').toUpperCase().replace(/[’‘]/g, "'");
    if (A.canCarve(up)) {
      const el = A.carvedText(up, { size, tone: ink }), w = +el.getAttribute('width'), ht = +el.getAttribute('height'), k = Math.min(1, max / w);
      el.setAttribute('width', w * k); el.setAttribute('height', ht * k); el.style.maxWidth = 'none'; return el;
    }
    pen.font = `700 ${size * 1.2}px ${A.FONT.display}`; const w = pen.measureText(up).width, k = Math.min(1, max / w);
    return h(`div.tw-written.is-${ink}`, { style: { fontSize: size * 1.2 * k + 'px', lineHeight: size * 1.5 + 'px', fontFamily: A.FONT.display } }, up);
  }
  const who = (i, size = 26) => h('span.tw-who', api.token(players[i], size), nm(i));
  const people = (list, size) => list.flatMap((i, k) => [k ? (k === list.length - 1 ? ' and ' : ', ') : '', who(i, size)]);
  const board = (w, ht, ton, seed, ...kids) => h('div.tw-board', { class: 'on-' + ton, style: { width: w + 'px', height: ht + 'px' } }, A.plaque({ w, h: ht, tone: ton, seed }), h('div.tw-words', ...kids));
  const layer = (w, ...k) => h('svg.ttw', { viewBox: box, width: w, height: w * 1230 / 1180 }, ...k);

  // ---------------------------------------------------------------- the stage
  const ENTER = {
    fade: [{ opacity: 0 }, { opacity: 1 }],
    drop: [{ transform: 'translateY(-300px) rotate(-5deg)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'translateY(9px) rotate(1deg)', offset: 0.72 }, { transform: 'translateY(-4px)', offset: 0.87 }, { transform: 'none' }],
    pop: [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.65 }, { transform: 'none' }],
    stamp: [{ transform: 'scale(2.1)', opacity: 0 }, { transform: 'scale(.95)', opacity: 1, offset: 0.7 }, { transform: 'none' }],
    rise: [{ transform: 'translateY(110px)', opacity: 0 }, { transform: 'translateY(-8px)', opacity: 1, offset: 0.75 }, { transform: 'none' }],
    left: [{ transform: 'translateX(-240px)', opacity: 0 }, { transform: 'translateX(8px)', opacity: 1, offset: 0.75 }, { transform: 'none' }],
    right: [{ transform: 'translateX(300px)', opacity: 0 }, { transform: 'translateX(-8px)', opacity: 1, offset: 0.75 }, { transform: 'none' }],
    flip: [{ transform: 'perspective(900px) rotateX(-90deg)' }, { transform: 'perspective(900px) rotateX(12deg)', offset: 0.7 }, { transform: 'none' }],
  };
  const play = (el, frames, o) => {
    if (calm) { const f = [{ opacity: frames[0].opacity ?? 1 }, { opacity: frames[frames.length - 1].opacity ?? 1 }]; return el.animate(f, { ...o, easing: 'linear' }); }
    return el.animate(frames, o);
  };
  const nodes = (x) => (Array.isArray(x) ? x : [x]).filter(Boolean);
  const set = (a, it, k) => { a.el.style.transform = `translate(${it.x.toFixed(1)}px,${it.y.toFixed(1)}px) scale(${k.toFixed(4)}) rotate(${it.rot || 0}deg)`; a.k = k; };

  function stage(list) {
    const keep = new Set();
    for (const raw of list) {
      if (!raw) continue; const it = { ...raw, sig: String(raw.sig ?? ''), op: raw.op ?? 1 }; keep.add(it.key);
      it.x += it.side === 'r' ? dim.R : it.side === 'c' ? dim.C : it.side === 'f' ? 0 : dim.L; if (it.side !== 'f') it.y += dim.T;
      const base = it.base || it.w || 100, k = (it.w || base) / base; let a = live.get(it.key); if (a && a.el.parentNode !== scene) { live.delete(it.key); a = null; }
      if (!a) {
        const inner = h('div.tw-in', ...nodes(it.make())), el = h('div.tw-i', { 'data-k': it.key }, inner);
        a = { el, inner, sig: it.sig, base }; live.set(it.key, a); set(a, it, k); el.style.opacity = it.op; el.style.filter = it.shade ? `brightness(${it.shade}) saturate(.7)` : ''; scene.append(el);
        const fx = it.enter === undefined ? 'fade' : it.enter, o = { duration: it.ms || (fx === 'fade' ? 380 : 560), delay: it.wait || 0, easing: fx === 'drop' ? 'cubic-bezier(.5,.1,.5,1)' : EASE, fill: 'backwards' };
        if (Array.isArray(fx)) { const [dx, dy] = fx; play(inner, [{ transform: `translate(${dx}px,${dy}px) scale(.8)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${dx * 0.45}px,${Math.min(0, dy * 0.45) - 110}px) scale(1.25)`, offset: 0.5 }, { transform: 'translate(0,6px) scale(1,.92)', offset: 0.88 }, { transform: 'none', opacity: 1 }], { ...o, duration: 620, easing: 'ease-in-out' }); }
        else if (fx && ENTER[fx]) play(inner, ENTER[fx], o);
        if (it.start) it.start(el);
      } else {
        if (a.base !== base) { a.el.style.transition = 'none'; const old = a.last; set(a, old, a.k * a.base / base); swap(a, it); void a.el.offsetWidth; a.el.style.transition = ''; a.base = base; a.sig = it.sig; }
        else if (a.sig !== it.sig) { a.sig = it.sig; swap(a, it); }
        set(a, it, k); a.el.style.opacity = it.op; a.el.style.filter = it.shade ? `brightness(${it.shade}) saturate(.7)` : '';
      }
      a.last = it; a.el.style.zIndex = it.z || 1; a.el.className = 'tw-i ' + (it.cls || ''); a.leave = it.leave;
    }
    for (const [key, a] of live) if (!keep.has(key)) {
      live.delete(key); if (a.stop) a.stop(); const el = a.el, how = a.leave || 'fade', ms = how === 'cut' ? 1 : 300;
      const end = how === 'up' ? { transform: 'translateY(-260px)', opacity: 0 } : how === 'down' ? { transform: 'translateY(140px)', opacity: 0 } : { opacity: 0 };
      play(a.inner, [{ transform: 'none', opacity: 1 }, end], { duration: ms, easing: 'ease-in', fill: 'forwards' }); el.style.pointerEvents = 'none'; setTimeout(() => el.remove(), ms);
    }
  }
  function swap(a, it) {
    const how = calm && it.swap !== 'cut' ? 'fade' : it.swap || 'cut', old = a.inner, next = h('div.tw-in', ...nodes(it.make()));
    a.inner = next; if (it.start) later(() => it.start(a.el), 0);
    if (how === 'flip') { a.el.append(next); next.style.opacity = 0; old.animate([{ transform: 'perspective(900px) rotateX(0)' }, { transform: 'perspective(900px) rotateX(90deg)' }], { duration: 210, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => { old.remove(); next.style.opacity = 1; next.animate(ENTER.flip, { duration: 420, easing: EASE }); }, 210); return; }
    if (how === 'fade') { a.el.append(next); next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: it.swapMs || 420 }); setTimeout(() => old.remove(), it.swapMs || 420); return; }
    old.replaceWith(next);
    if (how === 'sign') next.animate([{ transform: 'translateY(-16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: EASE });
    if (how === 'hop') next.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(.98,1.04)', offset: 0.4 }, { transform: 'scale(1.03,.95)', offset: 0.8 }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
    if (how === 'cloth') { const c = next.querySelector('.ttw-cloth-wrap'); if (c) c.animate([{ transform: 'translateY(-1500px)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translateY(30px)', offset: 0.75 }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.5,.1,.5,1)' }); }
  }

  // ---------------------------------------------------------------- the cave behind everything
  function setCave(o, instant) {
    const key = JSON.stringify([o, dim.W, dim.H]); if (key === caveKey) return; caveKey = key;
    const [fx, mx] = o.mid ? [720 + dim.C, 720 + dim.C] : [475 + dim.L, 475 + dim.L];
    const el = h('div.tw-cave', A.cave({ w: dim.W, h: dim.H, flames: o.flames, era: o.era, mode: o.mode, fireAt: [fx, 760 + dim.T], mouth: [mx, 300 + dim.T] })), old = [...back.children]; back.append(el);
    light.style.setProperty('--fx', fx + 'px'); light.style.setProperty('--fy', 700 + dim.T + 'px'); light.style.setProperty('--warm', o.mode === 'cold' ? 0 : 0.3 + Math.min(8, o.flames) * 0.08);
    if (instant || !old.length) old.forEach((c) => c.remove());
    else if (mouthAt !== mx) { old.forEach((c) => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' })); el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: 1300 }); setTimeout(() => old.forEach((c) => c.remove()), 1300); } // the window moved: through the dark, never two windows
    else { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1000 }); setTimeout(() => old.forEach((c) => c.remove()), 1000); }
    mouthAt = mx;
  }
  function measure() {
    const W = root.clientWidth || 1440, H = root.clientHeight || 848, s = Math.min(W / 1440, H / 848);
    const d = { s, W: Math.ceil(W / s), H: Math.ceil(H / s) }, spareX = d.W - 1440; d.L = spareX * 0.34; d.C = spareX / 2; d.R = spareX * 0.7; d.T = (d.H - 848) * 0.55; d.low = d.H - 848 - d.T; d.bar = 88 / s;
    const same = dim.W === d.W && dim.H === d.H; dim = d; world.style.width = d.W + 'px'; world.style.height = d.H + 'px'; world.style.transform = `scale(${s})`; return !same;
  }

  // ---------------------------------------------------------------- pieces used in many scenes
  const SX = (i) => 34 + i * 225, AX = [8, 178, 572, 735], OPEN = { x: 195, y: 106, w: 560 };
  const RY = (k) => 116 + k * 190;

  function lintel(main, sub, o = {}) {
    const flat = (x) => (x == null ? '' : typeof x === 'string' ? x : Array.isArray(x) ? x.map(flat).join('') : x.textContent), text = flat(sub), size = text ? fitSize(text, 24, 810, 18) : 0;
    return [{ key: 'lintel', x: 24, y: 8, z: 60, sig: 1, enter: 'drop', leave: 'up', make: () => A.plaque({ w: 890, h: 108, seed: 3 }) },
      { key: 'prompt', x: 24, y: 8, z: 61, enter: 'fade', swap: 'sign', sig: main + '|' + text + (o.mark || ''), make: () => h('div.tw-prompt', { class: (text ? '' : 'is-lone') + (/[À-ž]/.test(main) ? ' has-marks' : '') }, sign(main, { size: text ? (/[À-ž]/.test(main) ? 38 : 42) : 52, max: 820 }), text && h('div.tw-sub', { style: { fontSize: size + 'px' } }, sub)) }];
  }
  // The four disasters of this chapter, always hanging at the top right
  function strip() {
    const lost = view.stones.filter((s) => s.status === 'lost').length;
    return view.disasters.map((d, i) => { const n = Math.min(4 - lost, 4 - i); // an empty stone does not stop its disaster
      const beat = view.phase === 'warn' && step < 1 && view.next && d.id === view.next.id;
      return [{ key: 'chip' + i, side: 'r', x: 953 + i * 116, y: 0, z: 58, enter: 'drop', wait: i * 90, swap: 'flip', sig: d.state === 'hidden' || beat ? 'down' + view.chapter : d.id + d.state, cls: d.state === 'now' ? 'is-now' : '', make: () => A.disasterChip(d.state === 'hidden' || beat ? null : d.id, { size: 106, slot: i + 1, state: d.state === 'past' ? 'spent' : d.state === 'now' ? 'now' : 'up' }) },
        n > 0 && { key: 'hits' + i, side: 'r', x: 948 + i * 116, y: 107, z: 58, sig: n + d.state, make: () => h('div.tw-hits', { class: d.state === 'past' ? 'is-past' : '' }, d.state === 'past' ? (n === 1 ? 'Hit the last' : `Hit ${n}`) : n === 1 ? 'Hits the last' : n === 4 ? 'Hits all 4' : `Hits ${n}`) }]; }).flat();
  }
  const spot = (i) => [950 + (i % 2) * 238, 138 + Math.floor(i / 2) * 117];
  function wall() {
    if (!view.words) return [];
    const r = view.open && view.open.reveal, told = r && r.word && !(r.step === 'word' && step < 1) ? r.word : null;
    return view.words.map((w, i) => { const [x, y] = spot(i), state = view.phase === 'fire' && w.word === view.fire.word && step < 1 ? 'answer' : w.crossed ? 'crossed' : w.word === told ? 'answer' : 'open';
      return { key: `word${view.chapter}-${i}`, side: 'r', x, y, w: 228, z: state === 'answer' ? 51 : 50, sig: w.word + state, enter: view.phase === 'grid' ? 'drop' : 'fade', wait: view.phase === 'grid' ? 500 + i * 190 : 0, swap: state === 'answer' ? 'flip' : 'fade', shade: told && state === 'open' ? 0.6 : 0, cls: state === 'answer' ? 'is-answer' : '', make: () => A.wordTablet(w.word, { state, h: 100, size: 31 }) }; });
  }
  function hearth(o = {}) {
    const f = view.fire || (['grid', 'chapterOpen'].includes(view.phase) && view.unfinished), n = f && step < 1 ? f.from : view.ending && !view.ending.win ? 0 : view.flames, moved = f && step >= 1 && f.to !== f.from ? (f.to > f.from ? 'leap' : 'shrink') : '';
    return { n, item: { key: 'fire', x: 345, y: 585, w: 270, base: 270, z: 24, sig: n + moved, ...o, make: () => A.fire({ flames: n, size: 270, state: moved }) } };
  }
  const person = (i, pose, o = {}) => ({ key: 'a' + i, x: AX[i], y: 580, w: 205, base: 205, z: 22, sig: pose + era() + !!o.speaking, swap: 'hop', enter: 'rise', wait: i * 80, ...o, make: () => A.ancestor(players[i], { pose, size: 205, era: era(), speaking: !!o.speaking }) });
  const shadow = (i, pose = 'sit', op = 1) => ({ key: 'sh' + i, x: i * 225 - 20, y: 120, z: 3, op, sig: pose, swap: 'fade', make: () => A.ancestorShadow(players[i], { pose, size: 300 }) });

  // One score mark for each of the 8 readings: how the fire changed
  function track(x, y) {
    const total = view.stonesTotal, done = view.phase === 'fire' && step < 1 ? view.history.slice(0, -1) : view.history;
    return Array.from({ length: total }, (_, i) => { const r = done[i], last = i === total - 1;
      return { key: 'tally' + i, x: x + i * 41 + (i >= 4 ? 8 : 0), y, z: 26, enter: 'fade', swap: 'flip', sig: r ? r.to - r.from + 'c' + r.correct : 'none' + last, make: () => h('div.tw-tally', { class: r ? '' : 'is-blank' }, A.plaque({ w: 38, h: 38, seed: 20 + i, tone: !r ? 'dark' : r.correct === 3 ? 'gold' : r.correct === 2 ? 'sand' : r.correct === 1 ? 'warm' : 'cold' }), h('b', r ? (r.to > r.from ? '+' + (r.to - r.from) : r.to < r.from ? '−' + (r.from - r.to) : '0') : last ? '×2' : '')) }; });
  }
  const trackLabel = (x, y) => ({ key: 'tlabel', x, y, z: 26, sig: `${view.stonesRead} of ${view.stonesTotal}`, make: () => h('div.tw-tlabel', `${view.stonesRead} of ${view.stonesTotal} read`) });

  // The four stones on the ledge, with their owners' names under them
  function ledge(o = {}) {
    const out = [], old = view.phase === 'strike' && step < 2;
    view.stones.forEach((s, i) => {
      const marks = old && s.status === 'covered' ? s.marks.slice(0, -1) : s.marks, up = o.lift === i, m = marks.map((x) => (x.blocked ? 'cloak' : x.id));
      const hit = view.phase === 'strike' && step >= 1 && view.strike.hits.find((x) => x.seat === i), caped = !!(hit && hit.blocked), w = up ? 222 : 200;
      const sig = s.status + view.chapter + m.join() + caped + (s.status === 'read' ? s.word : '');
      out.push({ key: 'st' + i, x: SX(i) - (up ? 11 : 0), y: 268 - (up ? 24 : 0), w, base: 200, z: up ? 12 : 10, shade: o.dim && !up ? 0.42 : 0, sig, swap: s.status === 'covered' && !m.length && !caped ? 'cloth' : view.phase === 'warn' ? 'fade' : 'cut', enter: view.phase === 'carve' ? 'rise' : 'fade', wait: view.phase === 'carve' ? i * 130 : 0,
        cls: hit && !hit.blocked && step === 1 ? 'is-hit' : caped && step === 1 ? 'is-saved' : '',
        make: () => { if (s.status === 'covered') { const el = A.coveredStone(players[i], { size: 200, hits: m, cloaked: caped }); if (view.phase === 'strike' && step === 2) { const last = el.querySelectorAll('.ttw-hit'); if (last.length) last[last.length - 1].classList.add('tw-newhit'); } return el; }
          return A.slab({ variant: i, size: 200, tone: s.status === 'lost' ? 'cold' : 'sand', strokes: s.picture || undefined }); } });
      if (s.status === 'read') out.push({ key: 'rw' + i, x: SX(i) + 12, y: 424, z: 13, sig: s.word, enter: 'pop', wait: 500, make: () => board(176, 46, 'gold', i + 4, h('b', { style: { fontSize: fitSize(s.word, 24, 144) + 'px' } }, s.word)) });
      if (s.status === 'lost') out.push({ key: 'rw' + i, x: SX(i) + 6, y: 350, z: 13, sig: 'lost', make: () => board(188, 46, 'dark', i + 4, h('b', { style: { fontSize: '22px' } }, 'Never finished')) });
      out.push(plate(i, SX(i) - 12, 476, o.hands ? (view.locked.includes(i) || (o.done && o.done.includes(i)) ? 'locked' : 'open') : ''));
    });
    return out;
  }
  function plate(i, x, y, hand) {
    const room = 224 - 34 - (hand ? 52 : 0) - 10, size = fitSize(nm(i), 27, room, 17), need = view.waiting.includes(i);
    return { key: 'nm' + i, x, y, z: 27, sig: hand + need + size, swap: 'cut', cls: need ? 'is-needed' : '', make: () => h('div.tw-plate', { class: need ? 'is-needed' : '' }, api.token(players[i], 28), h('b', { style: { fontSize: size + 'px' } }, nm(i)), hand && A.handprint(players[i], { size: 46, state: hand })) };
  }
  function belt(skip) {
    return [0, 1, 2, 3].filter((i) => i !== skip).map((i) => { const c = view.cloaksLeft.includes(i), m = view.memoriesLeft.includes(i);
      return { key: 'belt' + i, x: SX(i) + 56, y: 520, z: 26, sig: `${c}${m}`, make: () => h('div.tw-belt', A.cloakToken({ size: 38, state: c ? 'ready' : 'spent' }), A.memoryToken({ size: 38, state: m ? 'ready' : 'spent' })) }; });
  }
  const torchAt = (i) => ({ key: 'torch', x: AX[i] + (i === 1 ? 176 : i === 0 ? 150 : 158), y: 612, z: 23, sig: 'lit', make: () => A.torch({ size: 62 }) });
  function burn(x, y, w, z = 62) {
    const total = SECS[view.phase]; return { key: 'stick' + w, x, y, z, sig: w + view.phase, make: () => { const el = A.burnStick({ w, h: 40 }); stick = { el, total, phase: view.phase }; tickStick(); return el; } };
  }
  function tickStick() {
    if (!stick || !view) return; const left = api.timeLeft && api.timeLeft(); let p = 0;
    if (view.late || (view.carve && view.carve.stage !== 'clock')) p = 1; else if (left != null) p = 1 - left / 1000 / stick.total;
    stick.el.setProgress(Math.max(0, Math.min(1, p)));
  }
  const nextBar = () => { const d = view.next; return { key: 'next', x: 150, y: 131, z: 14, sig: d.id, enter: 'drop', leave: 'up', make: () => board(650, 112, 'sand', 6, h('div.tw-next', h('div.tw-pic', A.disasterPicture(d.id, { size: 126 })), h('div', h('div.tw-nexthead', h('span', 'Next'), sign(d.name, { size: 32, max: 380 })), h('p', { style: { fontSize: fitSize(d.text, 26, 468, 19) + 'px' } }, d.text)))) }; };
  const tablet = (d, size, slot) => { if (!d) return A.disasterTablet(null, { size, slot }); const k = A.DISASTERS[d.id]; if (k && d.text) k.effect = d.text; return A.disasterTablet(d.id, { size, slot }); };
  const beam = (x, y, w, ht) => ({ key: 'beam', x, y, z: 6, sig: w + 'x' + ht, make: () => h('div.tw-beam', { style: { width: w + 'px', height: ht + 'px' } }) });

  // ---------------------------------------------------------------- reading one stone
  function reading() {
    const o = view.open, p = view.phase, r = o.reveal, seat = o.seat, name = nm(seat), out = [], under = p === 'uncover' && step < 1, showAll = p === 'fire' || (r && r.step === 'done');
    out.push({ key: 'st' + seat, ...OPEN, base: under ? 200 : 560, z: 30, sig: under ? 'covered' + view.chapter + o.marks.map((m) => (m.blocked ? 'cloak' : m.id)).join() + false : 'bare' + view.chapter, enter: 'fade', make: () => (under ? A.coveredStone(players[seat], { size: 200, hits: o.marks.map((m) => (m.blocked ? 'cloak' : m.id)) }) : A.slab({ variant: seat, size: 560 })) });
    // what is carved on it
    const strokes = [...o.drawing, ...(o.gold && !o.drawing.some((s) => s.kind === 'gold') ? [o.gold] : [])];
    if (!under) {
      const at = r ? r.at : null, moving = r && r.step === 'rewind' && !r.undoing.blocked;
      const picture = !r ? strokes : moving ? null : r.states[at], sig = !r ? 'ruin' + !!o.gold : moving ? 'rw' + r.index : 'at' + at;
      out.push({ key: 'carving', ...OPEN, base: 560, z: 31, sig, swap: 'fade', swapMs: moving ? 1 : 700, enter: null, leave: 'cut', make: () => layer(560, moving ? rewinding(r) : A.carving(picture)) });
      if (p === 'uncover') out.push({ key: 'pull', ...OPEN, base: 560, z: 33, sig: 1, enter: null, make: () => A.cloth(players[seat], { size: 560 }), start: (el) => pull(el.firstChild) });
      if ((p === 'uncover' && step >= 2) || p === 'firstGuess' || p === 'compare') out.push({ key: 'heap', x: 196, y: 622, z: 32, sig: seat, enter: 'fade', make: () => A.cloth(players[seat], { state: 'heap', size: 190 }) });
    }
    // what it has been through
    o.marks.forEach((m, i) => { const undone = r && (i > r.at || (i === r.at && r.step !== 'hush')) && r.step !== 'hush', now = r && r.step === 'rewind' && r.at === i;
      out.push({ key: 'mk' + i, x: 10, y: 134 + i * 112, z: 34, shade: undone && !now ? 0.62 : 0, cls: now ? 'is-now' : '', sig: m.id + m.blocked, enter: 'left', wait: 300 + i * 160, make: () => board(182, 108, m.blocked ? 'gold' : 'sand', 30 + i, h('div.tw-mark', h('div', A.icon(m.id, { size: 32 }), h('b', { style: { fontSize: (/ /.test(m.name) ? 18 : fitSize(m.name, 21, 114, 15)) + 'px' } }, m.name)), h('span', m.blocked ? 'Saved by a Cloak' : m.short))) }); });
    // the carver, who has a lot to say and may not
    const thinking = p === 'compare' && o.memory === 'thinking', right = view.fire ? view.fire.correct : 0, mood = showAll && step >= 1 ? (right >= 2 ? 'cheer' : 'doom') : thinking ? 'think' : 'hush';
    out.push(person(seat, mood, { x: 2, y: 584, w: 208, z: 35 }), plateAt(seat, 6, 806, 200));
    if (thinking) out.push({ key: 'memo', x: 168, y: 560, z: 36, sig: 1, enter: 'pop', cls: 'is-glowing', make: () => A.memoryToken({ size: 84 }) });
    // the three readers, stacked on the right
    const flips = r && ['word', 'vote', 'done'].includes(r.step), newest = r && r.step === 'vote' ? r.votes.reduce((a, v, i) => (v.shown ? i : a), -1) : -1;
    o.readers.forEach((i, k) => {
      const lock = view.locked.includes(i), vote = r && r.votes[k], shown = !!(vote && vote.shown && !(k === newest && step < 1)), first = o.first && o.first.find((f) => f.seat === i);
      const pose = r ? (shown ? (vote.right ? 'cheer' : 'doom') : 'hold') : lock ? 'sit' : 'think';
      out.push(person(i, pose, { x: r ? 768 : 762, y: RY(k) + (r ? 58 : -2), w: r ? 146 : 156, z: 36, wait: 0 }));
      if (r) out.push({ key: 'vt' + i, x: 747, y: RY(k) - 2, z: 37, enter: 'rise', wait: k * 120, swap: 'flip', cls: k === newest ? 'is-newest' : '', sig: shown ? 'up' + vote.word : 'back', make: () => h('div.tw-vote', { class: shown ? (vote.right ? 'is-right' : 'is-wrong') : '' }, A.voteTablet(players[i], { w: 192, h: 108, face: !shown ? 'back' : vote.right ? 'right' : 'wrong', word: shown ? vote.word || 'No answer' : '' })) });
      out.push(plateAt(i, 742, RY(k) + 154, 200, !r && view.waiting.includes(i), !!r));
      if (!r) {
        if (p !== 'uncover') out.push({ key: 'hand' + i, x: 886, y: RY(k) + 74, z: 40, sig: lock, swap: 'cut', make: () => A.handprint(players[i], { size: 60, state: lock ? 'locked' : 'open' }) });
        if (first) out.push({ key: 'said' + i, x: 742, y: RY(k) + 118, z: 39 + k, enter: 'pop', wait: 200 + k * 250, sig: first.word || '-', make: () => board(148, 42, 'dark', 50 + i, h('b', { style: { fontSize: fitSize(first.word || 'No guess', 22, 116, 15) + 'px' } }, first.word || 'No guess')) });
      }
    });
    // their pebbles on the words: first guess, then the sealed answer once it is turned
    if (o.first) { const used = {};
      o.readers.forEach((i, k) => { const vote = r && r.votes[k], shown = vote && vote.shown && !(k === newest && step < 1), f = o.first.find((q) => q.seat === i), word = shown ? vote.word : f && f.word, at = view.words.findIndex((w) => w.word === word); if (at < 0) return;
        const [x, y] = spot(at), n = (used[at] = (used[at] || 0) + 1); out.push({ key: 'peb' + i, side: 'r', x: x + 178 - (n - 1) * 52, y: y + 60, z: 55, sig: 1, enter: [760 - x, RY(k) + 60 - y], wait: 300 + k * 300, make: () => A.pebble(players[i], { size: 50 }) }); });
    }
    if (r && r.step !== 'done') out.push({ key: 'veil', side: 'f', x: 0, y: 0, z: 29, sig: 1, enter: 'fade', ms: 700, make: () => h('div.tw-veil', { style: { width: dim.W + 'px', height: dim.H + 'px', '--x': 475 + dim.L + 'px', '--y': 400 + dim.T + 'px' } }) });
    if (r && r.step === 'rewind') out.push(r.undoing.blocked
      ? { key: 'fx' + r.index, x: 355, y: 270, z: 33, sig: 1, enter: 'pop', make: () => A.cloakToken({ size: 240 }) }
      : { key: 'fx' + r.index, ...OPEN, z: 33, base: 560, sig: 1, enter: null, make: () => h('div.tw-stonefx', { style: { width: '560px', height: '584px', '--fx': (o.final ? 2.1 : 1.5) + 's' } }, A.disasterFx(r.undoing.id, { stone: seat })) });
    if (r && r.word && !(r.step === 'word' && step < 1)) out.push({ key: 'truth', x: 235, y: 590, z: 42, sig: r.word, enter: 'stamp', make: () => h('div.tw-truth', A.plaque({ w: 480, h: 104, tone: 'dark', seed: 9 }), h('div', sign(r.word, { size: 60, tone: 'gold', max: 430 }))) });
    // what the vote is worth
    out.push(...stakes(showAll && step >= 1 ? right : null), ...(o.final ? [] : track(612, 804))); // on the last stone the ranks take the place of the score marks
    const f = hearth({ x: 352, y: 622, w: 240, z: 38 }); out.push(f.item);
    const moved = p === 'fire' && step >= 1 ? view.fire.to - view.fire.from : 0; if (moved) out.push({ key: 'delta', x: 196, y: 700, z: 60, sig: moved, enter: 'rise', ms: 800, make: () => h('div.tw-delta', sign((moved > 0 ? '+' : '-') + Math.abs(moved), { size: 92, tone: moved > 0 ? 'flame' : 'ash' })) });
    const waitLine = view.late && view.waiting.length ? ['The stones wait for ', ...people(view.waiting)] : null;
    if (p === 'uncover' || p === 'firstGuess') out.push(...lintel(`What did ${name} carve?`, p === 'firstGuess' && waitLine ? waitLine : `Shh! ${view.stakes && view.stakes.line ? 'Guess alone. ' + view.stakes.line : 'No talking. Guess on your own, on your phone.'}`), p === 'firstGuess' && burn(64, 96, 810));
    if (p === 'compare') out.push(...(thinking ? lintel(`Talk! ${name} may bring back one line`, 'Never say your own word, not even to rule it out.') : lintel('Now talk! What is it?', waitLine || (o.memory === 'used' ? ['The gold line is ', who(seat), "'s Memory. Still, never say your own word."] : 'Never say your own word, not even to rule it out. Then lock your answers.'))), burn(64, 96, 810));
    if (p === 'reveal') {
      const nv = newest >= 0 ? r.votes[newest] : null, was = nv && o.first && o.first.find((f1) => f1.seat === nv.seat);
      if (r.step === 'hush') out.push(...lintel('Was it...', ''));
      else if (r.step === 'rewind') out.push(...lintel(r.undoing.blocked ? `A Cloak stopped the ${r.undoing.name}` : `Undoing the ${r.undoing.name}`, ''));
      else if (r.step === 'word') out.push(...lintel(step < 1 ? 'It was...' : `It was: ${r.word}!`, ''));
      else if (nv && step < 1) out.push(...lintel(`${nm(nv.seat)} said...`, ''));
      else if (nv) out.push(...lintel(nv.word ? `${nm(nv.seat)} said ${nv.word}` : `${nm(nv.seat)} said nothing`, was && was.word && was.word !== nv.word ? `But the first guess was ${was.word}!` : nv.right ? 'Right!' : 'Oh dear.'));
      else out.push(...lintel(`It was: ${r.word}!`, ''));
    }
    if (p === 'fire') { const f1 = view.fire, line = f1.correct === 2 ? f1.line.replace(' Counted double.', '') : f1.to === f1.from && f1.change > 0 ? 'All three! The fire is full.' : f1.line, more = f1.extra ? '' : (f1.to === 0 ? f1.line.replace(' Counted double.', '') : f1.correct === 2 ? (f1.from >= (view.maxFlames || 8) ? 'And the fire is full anyway.' : 'All three would have made it grow.') : f1.correct === 1 ? 'One right answer does not feed a fire.' : f1.correct === 0 && f1.survived < 70 ? `To be fair, only ${f1.survived} percent of it was left.` : '');
      out.push(...lintel(f1.to === 0 && step >= 1 ? 'The fire is out.' : line, step >= 2 ? `${f1.sum}. ${more}`.trim() : '')); }
    return { items: out, flames: f.n };
  }
  const plateAt = (i, x, y, w, need, solid) => ({ key: 'nm' + i, x, y, z: 41, sig: 'r' + w + !!need + !!solid, make: () => h('div.tw-plate', { class: (need ? 'is-needed ' : '') + (solid ? 'is-solid' : ''), style: { width: w + 'px' } }, h('span', api.token(players[i], 24), h('b', { style: { fontSize: fitSize(nm(i), 25, w - (solid ? 58 : 40), 16) + 'px' } }, nm(i)))) });
  let worth = null, titles = null; // flames, and on the last stone the ranks, for 0 to 3 right; the rules say the exact numbers whenever a stone is at stake
  function stakes(hit) {
    const m = view.open.final ? 2 : 1, from = view.fire ? view.fire.from : view.flames;
    return [3, 2, 1, 0].map((n, i) => { const v = view.stakes ? view.stakes.changes[n] : view.fire && hit === n ? view.fire.change : (worth || [m > 1 ? -from : -3, -m, 0, m])[n], cap = view.maxFlames || 8, c = v > 0 ? Math.min(v, cap - from) : v, full = c < v, dead = from + v <= 0, on = hit === n, title = view.open.final && titles ? titles[n] : '', ht = title ? 130 : 96;
      return { key: 'stake' + i, x: 612 + i * 84, y: 700 - (on ? 12 : 0), z: on ? 45 : 41, shade: hit == null || on ? 0 : 0.45, enter: 'rise', wait: i * 70, sig: v + '' + c + dead + on + title, make: () => h('div.tw-stake', { class: dead ? 'is-dead' : '' }, A.plaque({ w: 82, h: ht, seed: 40 + i, tone: dead ? 'cold' : !on || c === 0 ? 'sand' : c > 0 ? 'gold' : 'warm' }), h('span', n ? `${n} right` : 'None'), sign(dead ? 'Out' : c > 0 ? '+' + c : String(c), { size: 30, max: 60 }), !title && h('i', dead ? '' : full ? 'fire full' : ''), title && h('b', title.split(' ').flatMap((t, k) => (k ? [h('br'), t] : [t])))) }; });
  }
  function rewinding(r) {
    const g = A.rewind(r.states[r.at + 1], r.states[r.at]), ms = view.final ? 1600 : 1200, t0 = performance.now() + 120; cancelAnimationFrame(raf);
    if (calm) { g.setProgress(1); return g; }
    const go = (t) => { const q = Math.max(0, Math.min(1, (t - t0) / ms)); g.setProgress(q < 0.5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2); if (q < 1 && !gone) raf = requestAnimationFrame(go); };
    raf = requestAnimationFrame(go); return g;
  }
  const pull = (el) => play(el, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(2%) scale(1.02,.97)', opacity: 1, offset: 0.2 }, { transform: 'translate(-8%,16%) rotate(-9deg) scale(.96,.8)', opacity: 1, offset: 0.55 }, { transform: 'translate(-31%,46%) rotate(-16deg) scale(.42,.22)', opacity: 1, offset: 0.93 }, { transform: 'translate(-32%,47%) rotate(-10deg) scale(.36,.16)', opacity: 0 }], { duration: 950, easing: 'cubic-bezier(.6,-.1,.6,1)', fill: 'forwards' });

  // ---------------------------------------------------------------- the other scenes
  const SCENES = {
    chapterOpen() {
      const [a, b] = view.disasters, u = view.unfinished;
      return [...lintel('Two disasters are coming', u ? `${u.line} ${u.sum}.` : 'Plan your picture around them.'), ...strip(),
        { key: 'ctitle', x: 24, y: 126, z: 20, sig: view.chapter, enter: 'pop', make: () => h('div.tw-chapter', sign(`Chapter ${view.chapter} of 2`, { size: 54, tone: 'flame' }), h('p', view.chapterLine)) },
        ...[a, b].map((d, i) => ({ key: 'big' + i, x: 196 + i * 292, y: 256, w: 262, base: 262, z: 30, sig: d.id, enter: 'flip', wait: 700 + i * 900, ms: 700, make: () => tablet(d, 262, i + 1) })),
        ...[2, 3].map((n) => ({ key: 'big' + n, side: 'r', x: 958 + (n - 2) * 232, y: 146, w: 222, base: 222, z: 30, sig: 'down', enter: 'right', wait: 200 + n * 120, make: () => A.disasterTablet(null, { size: 222, slot: n + 1 }) })),
        { key: 'tip', side: 'r', x: 952, y: 478, z: 30, sig: 'c', wait: 900, enter: 'rise', make: () => board(462, 172, 'sand', 12, h('p.tw-tip', 'Two more stay secret for now.'), h('p.tw-tip.is-small', 'Every stone still hidden is hit again and again. The damage adds up.')) },
        ...[0, 1, 2, 3].map((i) => person(i, i % 2 ? 'think' : 'doom', { x: [0, 156, 1012, 1200][i], y: [640, 640, 645, 645][i], w: 180, side: i > 1 ? 'r' : 'l' })), ...track(306, 808 + dim.low * 0.5), hearth({ y: 604, w: 230, x: 365 }).item];
    },
    carve() {
      const c = view.carve, left = view.waiting, done = c.done, tips = c.stage === 'clock' ? ['Carve your secret word', 'Tilt your phone away. Your neighbours are nosy.'] : c.stage === 'grace' ? ['Last touches, please', ['Still carving: ', ...people(left)]] : ['A little more, please', [...people(left), ': finish it, or this stone is lost.']];
      return [...lintel(...tips), burn(64, 96, 810), ...strip(), ...ledge({ hands: true, done }), ...[0, 1, 2, 3].flatMap((i) => [shadow(i, left.includes(i) ? 'carve' : 'sit'), person(i, left.includes(i) ? 'carve' : 'sit')]),
        ...view.disasters.slice(0, 2).map((d, i) => ({ key: 'big' + i, side: 'r', x: 952 + i * 236, y: 142, w: 228, base: 262, z: 30, sig: d.id, make: () => tablet(d, 262, i + 1) })),
        { key: 'tip', side: 'r', x: 952, y: 496, z: 30, sig: c.stage === 'clock' ? 'v' : 'w', swap: 'fade', make: () => board(462, 186, c.stage === 'clock' ? 'sand' : 'warm', 12, h('p.tw-tip', c.stage !== 'clock' && c.warning ? c.warning : 'Crude and sturdy often beats beautiful.'), h('p.tw-tip.is-small', 'Draw the thing itself: no letters, no numbers, no agreed signals.')) },
        left.length > 0 && { key: 'left', side: 'r', x: 952, y: 700, z: 30, sig: left.join(), swap: 'fade', make: () => h('div.tw-left', { style: { width: '462px' } }, h('span', 'Still carving'), left.map((i) => who(i, 30))) },
        hearth().item, trackLabel(674, 564), ...track(323, 562)];
    },
    grid() { const u = view.unfinished; return [...(u ? lintel(u.line, u.sum) : lintel('One word under each cloth', 'One is yours. Never say it aloud, not even to rule it out.')), ...strip(), ...wall(), ...ledge(), ...belt(), ...[0, 1, 2, 3].flatMap((i) => [shadow(i), person(i, i === 1 ? 'think' : i === 2 ? 'point' : 'sit')]), hearth().item, trackLabel(674, 564), ...track(323, 562)]; },
    strike() {
      const s = view.strike, saved = s.hits.filter((x) => x.blocked), thin = NARROW.includes(s.id), two = saved.find((x) => x.cloakers.length > 1);
      const sub = step >= 1 && two ? `${two.cloakers.length === 2 ? 'Two' : 'Three'} Cloaks, one stone. Very cosy.` : s.lastStone ? `${s.name}: ${s.text}` : s.again && step >= 2 ? s.line : s.text;
      return [...lintel(s.lastStone ? s.line : `${s.name} hits every hidden stone!`, sub), ...strip(), ...wall(), ...ledge(), ...belt(), ...[0, 1, 2, 3].flatMap((i) => [shadow(i, step ? 'doom' : 'sit'), person(i, step ? 'doom' : 'sit', { wait: 0 })]), hearth().item, trackLabel(674, 564), ...track(323, 562),
        step >= 1 && step < 3 && { key: 'fx', side: thin ? 'l' : 'f', x: 0, y: thin ? 0 : 0, z: 40, sig: s.id, enter: null, make: () => h('div.tw-fx', { class: thin ? 'is-thin' : '', style: { width: (thin ? 950 : dim.W) + 'px', height: (thin ? 640 : dim.H) + 'px', '--fx': '4.4s' } }, A.disasterFx(s.id, { w: thin ? 950 : dim.W, h: thin ? 640 : dim.H })) },
        ...(step >= 1 ? saved : []).map((x) => ({ key: 'save' + x.seat, x: SX(x.seat) - 10, y: 184, z: 47, sig: x.cloakers.join(), enter: 'drop', wait: 500, make: () => board(220, 80, 'gold', 14 + x.seat, savedBy(x.cloakers)) })),
        ...(view.final ? doubled() : [])];
    },
    warn() {
      const d = view.next;
      return [...lintel(step ? `Next: ${d.name}` : 'And next comes...', step ? 'One stone will be read before it hits. For the others, only a Cloak can help.' : ''), ...strip(), ...wall(), ...ledge({ dim: step < 2 }), ...belt(), ...[0, 1, 2, 3].flatMap((i) => [shadow(i, 'think'), person(i, 'think', { wait: 0 })]), hearth().item, trackLabel(674, 564), ...track(323, 562), torchAt(view.keeper),
        step < 2 ? { key: 'warning', x: 320, y: 128, w: 310, base: 310, z: 45, sig: step ? d.id : 'down', enter: 'drop', swap: 'flip', leave: 'up', make: () => tablet(step ? d : null, 310, view.disasters.findIndex((q) => q.id === d.id) + 1) } : nextBar()];
    },
    plead() {
      const s = view.plead.speaker;
      return [...lintel(`${nm(s)}, one sentence. Beg!`, 'Damage only. No clues about the picture. The rest of you: watch the face.'), ...strip(), ...wall(), nextBar(), ...ledge({ lift: s, dim: true }), ...belt(s), beam(SX(s) - 90, 120, 380, 720), { ...burn(SX(s) - 10, 522, 220, 28), key: 'stickp' + s },
        ...[0, 1, 2, 3].flatMap((i) => [shadow(i, i === s ? 'beg' : 'sit', i === s ? 1 : 0.5), person(i, i === s ? 'beg' : 'think', { speaking: i === s, z: i === s ? 25 : 22, w: i === s ? 238 : 205, x: AX[i] - (i === s ? 16 : 0), y: i === s ? 552 : 580, wait: 0, shade: i === s ? 0 : 0.62 })]), hearth().item, trackLabel(674, 564), ...track(323, 562), torchAt(view.keeper)];
    },
    choose() {
      const late = view.late && view.waiting.length;
      return [...lintel('Which stone do we read now?', late ? ['Waiting for ', ...people(view.waiting)] : [`The rest face the ${view.next.name}. `, who(view.keeper), ' has the torch and breaks ties.']), burn(64, 96, 810), ...strip(), ...wall(), nextBar(), ...ledge({ hands: true }), ...belt(), ...[0, 1, 2, 3].flatMap((i) => [shadow(i, 'think'), person(i, view.locked.includes(i) ? 'sit' : 'think', { wait: 0 })]), hearth().item, trackLabel(674, 564), ...track(323, 562), torchAt(view.keeper)];
    },
    opening() {
      const o = view.opening, n = o.votes.filter((v) => v === o.stone).length, none = o.votes.every((v) => v == null), tie = o.tied.length > 0, put = [0, 0, 0, 0], out = [];
      const title = step < 1 ? 'The votes land' : none ? 'Nobody voted!' : tie ? 'A tie! The torch decides' : `${nm(o.stone)}'s stone, ${n} vote${n === 1 ? '' : 's'}`;
      const sub = step < 1 ? '' : step < 2 ? (none ? ['The fire picks ', who(o.stone), "'s stone."] : tie ? [who(o.decider), ' chooses ', who(o.stone), "'s stone."] : '') : 'Get ready: first guess alone. No talking when the cloth comes off.';
      const stones = ledge().filter((x) => !(step >= 2 && (x.key === 'st' + o.stone || /^nm/.test(x.key))));
      if (step >= 1) for (const x of stones) if (/^st/.test(x.key) && x.key !== 'st' + o.stone) x.shade = 0.4;
      if (step >= 2) { const s = view.stones[o.stone], m = s.marks.map((x) => (x.blocked ? 'cloak' : x.id)); stones.push({ key: 'st' + o.stone, ...OPEN, base: 200, z: 32, sig: s.status + view.chapter + m.join() + false, make: () => A.coveredStone(players[o.stone], { size: 200, hits: m }) }); }
      if (step < 2) o.votes.forEach((t, i) => { if (t == null) return; const all = o.votes.filter((v) => v === t).length, j = put[t]++, cx = SX(t) + 100 + (all === 1 ? 0 : j % 2 ? 48 : -48) - (all === 3 && j === 2 ? -48 : 0), cy = 288 + (all > 2 ? Math.floor(j / 2) * 84 : 34);
        out.push({ key: 'ballot' + i, x: cx - 52, y: cy, z: 34, sig: 1, enter: [AX[i] + 100 - cx, 600 - cy], wait: 150 + i * 480, cls: step >= 1 && t !== o.stone ? 'is-faded' : '', make: () => h('div.tw-ballot', A.pebble(players[i], { size: 62 }), h('b', { style: { fontSize: fitSize(nm(i), 20, 98, 16) + 'px' } }, nm(i))) }); });
      return [...lintel(title, sub), ...strip(), ...wall(), ...stones, ...out, ...(step < 2 ? belt() : []), step < 2 && beam(SX(o.stone) - 90, 120, 380, 720), ...[0, 1, 2, 3].flatMap((i) => [shadow(i, 'think', 0.8), person(i, step >= 1 ? (i === o.stone ? 'doom' : 'think') : 'sit', { wait: 0, z: step >= 2 ? 36 : 22 })]), hearth({ z: step >= 2 ? 35 : 24 }).item, ...(step < 2 ? [trackLabel(674, 564), ...track(323, 562), torchAt(o.keeper)] : [])];
    },
    ending() {
      const e = view.ending, up = step >= 1;
      return [{ key: 'eline', side: 'c', x: 720 - 640, y: 22, z: 60, sig: e.line, enter: 'drop', make: () => h('div.tw-centre', { style: { width: '1280px' } }, sign(e.line, { size: 46, tone: 'bone', max: 1240 })) },
        up && { key: 'erank', side: 'c', x: 80, y: 100, z: 60, sig: e.rank, enter: 'stamp', ms: 700, make: () => h('div.tw-centre', { style: { width: '1280px' } }, sign(e.rank, { size: 128, tone: e.win ? 'flame' : 'ash', max: 1100 })) },
        up && { key: 'estat', side: 'c', x: 340, y: 300, z: 60, sig: 1, enter: 'rise', wait: 500, make: () => board(760, 74, e.win ? 'sand' : 'cold', 8, h('b', { style: { fontSize: '30px' } }, `${e.win ? `${e.flames} flame${e.flames === 1 ? '' : 's'} still burning. ` : ''}${e.stonesRead ? `${e.stonesRead} of ${view.stonesTotal} stones read.` : 'No stone was ever read.'}`)) },
        { ...hearth().item, side: 'c', x: 500, y: 442, w: 440, z: 30 }, ...[0, 1, 2, 3].map((i) => person(i, e.win ? 'cheer' : 'doom', { side: 'c', x: [22, 250, 906, 1134][i], y: 488, w: 280, z: 28, cls: e.win ? 'is-dancing' : '' })),
        ...[0, 1, 2, 3].map((i) => ({ ...plateAt(i, [42, 270, 926, 1154][i], 796, 250), side: 'c' }))];
    },
    gallery() {
      const g = view.gallery, pg = g.pages[Math.min(g.page, g.pages.length) - 1];
      return [{ key: 'gtitle', side: 'c', x: 80, y: 3, z: 60, sig: pg.chapter, swap: 'fade', make: () => h('div.tw-centre', { style: { width: '1280px' } }, sign(`Chapter ${pg.chapter}: carved, and what was left`, { size: 37, tone: 'flame', max: 1200 })) },
        ...pg.stones.flatMap((s, i) => { const x = 92 + (i % 2) * 650, y = 62 + Math.floor(i / 2) * 374, read = s.status === 'read';
          return [{ key: `pair${pg.chapter}-${i}`, side: 'c', x, y, z: 20, sig: s.seat, enter: 'drop', wait: 150 + i * 450, make: () => A.galleryPair({ variant: s.seat, size: 606, original: s.original || undefined, ruin: s.ruin || undefined, never: !read }) },
            { key: `cap${pg.chapter}-${i}`, side: 'c', x: x + 4, y: y + 304, z: 22, sig: s.word, enter: 'rise', wait: 500 + i * 450, make: () => board(598, 62, read && s.correct === 3 ? 'gold' : read ? 'sand' : 'cold', 15 + i, h('div.tw-cap', api.token(players[s.seat], 30), h('span', { style: { fontSize: fitSize(nm(s.seat), 24, 130) + 'px' } }, nm(s.seat)), h('b', { style: { fontSize: fitSize(s.word, 31, 215) + 'px' } }, s.word), h('span', s.status === 'lost' ? 'Never finished' : read ? s.label : 'Never read'))) }]; }).filter(Boolean),
        { key: 'gready', side: 'c', x: 320, y: 806, z: 40, sig: g.ready.join(), swap: 'cut', make: () => h('div.tw-gready', 'Tap your phone to turn the page', [0, 1, 2, 3].map((i) => A.handprint(players[i], { size: 40, state: g.ready.includes(i) ? 'locked' : 'open' }))) }];
    },
    awards() {
      const e = view.ending, list = view.awards.slice(0, 6), per = list.length === 4 ? 2 : 3, rows = Math.ceil(list.length / per), foot = 848 + dim.low - dim.bar;
      return [{ key: 'atitle', side: 'c', x: 80, y: 3, z: 60, sig: e.rank, enter: 'drop', make: () => h('div.tw-centre', { style: { width: '1280px' } }, sign(`${e.rank}: ${e.win ? 'the village remembers' : 'at least there are prizes'}`, { size: 46, tone: e.win ? 'flame' : 'bone', max: 1240 })) },
        ...list.map((a, i) => { const row = Math.floor(i / per), n = Math.min(per, list.length - row * per), x = 720 - n * 234 + (i % per) * 468 + 6;
          return { key: 'aw' + a.key, side: 'c', x, y: 84 + row * 218 + (rows === 1 ? 70 : 0), z: 40, sig: a.title, enter: 'drop', wait: 400 + i * 480, make: () => h('div.tw-award', A.plaque({ w: 456, h: 206, tone: 'sand', seed: 60 + i }), A.award(a.key, { size: 158 }), h('div', h('h3', twoLines(a.title).map((t) => sign(t, { size: 27, max: 244 }))), h('p.tw-winners', a.seats.map((s) => who(s, 28))), h('p', a.detail))) }; }),
        { ...hearth().item, side: 'c', x: 600, y: foot - 212, w: 240, z: 30 }, ...[0, 1, 2, 3].map((i) => person(i, e.win ? 'cheer' : 'sit', { side: 'c', x: [130, 370, 860, 1100][i], y: foot - 232, w: 206, z: 28, cls: e.win ? 'is-dancing' : '' }))];
    },
  };
  const savedBy = (c) => { if (c.length > 1) return h('b.tw-saved', { style: { fontSize: fitSize(`Saved by ${nm(c[0])}`, 22, 188, 15) + 'px', whiteSpace: 'nowrap' } }, `Saved by ${nm(c[0])}`, h('br'), `and ${c.slice(1).map(nm).join(' and ')}`); const t = c.length > 1 ? c.map(nm).join(' and ') : `${nm(c[0])}'s Cloak`; return h('b.tw-saved', { style: { fontSize: fitSize('Saved by', 21, 180) + 'px' } }, 'Saved by', h('br'), h('span', { style: { fontSize: fitSize(t, 24, 188, 14) + 'px', whiteSpace: 'nowrap' } }, t)); };
  const twoLines = (t) => { const w = t.split(' '); let best = [t], gap = t.length; for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(' '), w.slice(i).join(' ')], g = Math.max(l[0].length, l[1].length); if (g < gap) { gap = g; best = l; } } return best; };
  const fate = (change, from, most) => { const q = Math.min(change, most - from); return from + change <= 0 ? 'Out' : (q > 0 ? '+' : '') + q; }; // the same words as on the stones beside the fire
  const doubled = () => [view.stakes && view.stakes.line && { key: 'dread', x: 24, y: 520, z: 48, sig: view.stakes.line, enter: 'rise', wait: 900, make: () => h('div.tw-centre', { style: { width: '890px' } }, board(640, 62, 'warm', 77, h('b', view.stakes.line))) },{ key: 'dbl', x: 24, y: 122, z: 48, sig: 1, enter: 'stamp', make: () => h('div.tw-centre', { style: { width: '890px' } }, sign('The last stone counts double', { size: 44, tone: 'flame', max: 860 })) },
    ...[['3 right', 3], ['2 right', 2], ['1 right', 1], ['None', 0]].map(([a, n]) => [a, fate((worth || [-view.flames, -2, 0, 2])[n], view.flames, view.maxFlames || 8)]).map(([a, b], i) => ({ key: 'dbl' + i, x: 226 + i * 126, y: 186, z: 48, sig: 1, enter: 'pop', wait: 300 + i * 150, make: () => h('div.tw-double', A.plaque({ w: 116, h: 100, seed: 70 + i, tone: i ? i === 1 ? 'sand' : 'warm' : 'gold' }), h('span', a), sign(b, { size: 32 }), titles && h('b', { style: { fontSize: fitSize(titles[3 - i], 18, 90, 15) + 'px' } }, titles[3 - i])) }))];

  // ---------------------------------------------------------------- drawing one moment
  function draw(instant) {
    if (!view || gone) return; const p = view.phase; if (view.stakes) { worth = view.stakes.changes; titles = view.stakes.ranks; } let list, flames = view.flames;
    if (view.open && !SCENES[p]) { const r = reading(); list = [...strip(), ...wall(), ...r.items]; flames = r.flames; } else { list = (SCENES[p] || SCENES.grid)(); if (view.unfinished && !end0(p) && step < 1) flames = view.unfinished.from; }
    if (!list.some((x) => x && /^stick/.test(x.key))) stick = null;
    const end = view.ending; setCave({ flames: Math.round(flames * 8 / (view.maxFlames || 8)), era: era(), mode: p === 'gallery' ? 'gallery' : end ? (end.win ? 'dawn' : 'cold') : flames === 0 ? 'cold' : view.final ? 'final' : 'night', mid: !!end }, instant);
    stage(list.flat()); root.dataset.phase = p;
  }
  const end0 = (p) => p === 'ending' || p === 'gallery' || p === 'awards';
  const keyOf = (v) => [v.phase, v.chapter, v.stonesRead, v.strike && v.strike.number, v.plead && v.plead.index, v.open && v.open.reveal && v.open.reveal.index, v.gallery && v.gallery.page].join('|');
  function beats() { const r = view.open && view.open.reveal; return BEATS[view.phase === 'reveal' ? r.step : view.phase] || []; }
  let beatTimers = [];
  function begin() {
    beatTimers.forEach((t) => { clearTimeout(t); timers.delete(t); }); step = 0; for (const el of air.querySelectorAll('.tw-carry')) el.remove();
    beatTimers = beats().map((ms, i) => later(() => { step = i + 1; draw(); cue(); drama(); }, ms));
  }

  // ---------------------------------------------------------------- sparks, dust, embers and a shaking cave
  const GOLD = ['#FFF1C9', '#FFD166', '#FFC83D', '#F28C28'], DUST = ['#D8C19C', '#B89B78', '#8A6D50', '#5E4532'], ASH = ['#9A9088', '#6B625C', '#46403C'], EMBER = ['#FFD166', '#F28C28', '#D9481C'];
  function burst(x, y, { n = 30, colors = GOLD, wide: sw = 190, up = 130, fall = 90, size = 15, ms = 1000, wait = 0, across = 0 } = {}) {
    if (calm) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 2 - 1, s = size * (0.5 + Math.random()), dx = a * sw * (0.35 + Math.random() * 0.65), top = up * (0.3 + Math.random() * 0.7), x0 = x + (Math.random() - 0.5) * across, el = h('i', { style: { left: x0 + dim.L + 'px', top: y + dim.T + 'px', width: s + 'px', height: s * (0.7 + Math.random() * 0.5) + 'px', background: colors[i % colors.length], color: colors[i % colors.length] } });
      air.append(el);
      el.animate([{ transform: 'translate(0,0) scale(.7)', opacity: 0 }, { opacity: 1, offset: 0.08 }, { transform: `translate(${dx * 0.6}px,${-top}px) rotate(${a * 160}deg) scale(1)`, opacity: 1, offset: 0.45, easing: 'ease-in' }, { transform: `translate(${dx}px,${fall - top}px) rotate(${a * 380}deg) scale(.3)`, opacity: 0 }], { duration: ms * (0.7 + Math.random() * 0.6), delay: wait + Math.random() * 90, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'both' }).onfinish = () => el.remove();
    }
  }
  function carry(from, to, wait) { // a flame travels from a right answer into the fire
    if (calm) return; const el = h('div.tw-carry', { style: { left: from[0] + dim.L - 27 + 'px', top: from[1] + dim.T - 32 + 'px' } }, A.flameToken({ size: 54 })), dx = to[0] - from[0], dy = to[1] - from[1]; air.append(el);
    el.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: 0.2 }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 130}px) scale(1.15)`, opacity: 1, offset: 0.6 }, { transform: `translate(${dx}px,${dy}px) scale(.7)`, opacity: 1 }], { duration: 850, delay: wait, easing: 'ease-in-out', fill: 'both' }).onfinish = () => { el.remove(); burst(to[0], to[1], { n: 12, colors: EMBER, up: 150, wide: 90 }); };
  }
  function shake(power, ms) {
    if (calm) return; const n = Math.round(ms / 55);
    for (const el of [scene, back]) el.animate(Array.from({ length: n + 1 }, (_, i) => { const k = i === n ? 0 : power * (1 - i / n) * (i % 2 ? 1 : -1); return { transform: `translate(${(k * (0.6 + (i % 3) * 0.2)).toFixed(1)}px,${(k * 0.5 * (i % 4 < 2 ? 1 : -1)).toFixed(1)}px)` }; }), { duration: ms });
  }
  const HEARTHAT = [472, 760], SHAKE = { earthquake: [13, 2600], rockfall: [9, 1500], landslide: [6, 2000], glacier: [3, 2400], flood: [3, 1600] };
  function drama() { // what each beat throws into the air
    const p = view.phase, r = view.open && view.open.reveal, at = p + (r && p === 'reveal' ? ':' + r.step : '') + step;
    if (at === 'strike1') { const s = SHAKE[view.strike.id]; if (s) later(() => shake(...s), 700); }
    if (at === 'strike2') for (const x of view.strike.hits) burst(SX(x.seat) + 100, 462, x.blocked ? { n: 16, colors: GOLD, up: 160 } : { n: 12, colors: DUST, up: 60, fall: 30, across: 150, wide: 70 });
    if (at === 'uncover1') burst(300, 690, { n: 22, colors: DUST, up: 70, fall: 20, wide: 200, wait: 720, across: 120 });
    if (at === 'reveal:word1') { shake(6, 330); burst(475, 640, { n: 34, colors: [...DUST, '#FFD166'], up: 120, fall: 120, wide: 210, across: 400, wait: 180 }); }
    if (at === 'reveal:vote1') { const i = r.votes.reduce((a, v, k) => (v.shown ? k : a), 0), ok = r.votes[i].right; burst(843, RY(i) + 50, ok ? { n: 34, wait: 300, across: 150, wide: 230 } : { n: 14, colors: ASH, up: 30, fall: 130, wide: 90, wait: 330, across: 140 }); }
    if (at === 'fire1') { const f = view.fire, d = f.to - f.from; if (d > 0) burst(...HEARTHAT, { n: 40, colors: EMBER, up: 330, fall: -40, wide: 190, ms: 1500, size: 14 }); else if (d < 0) burst(...HEARTHAT, { n: 26, colors: ASH, up: 190, fall: -60, wide: 80, ms: 1700, size: 24 }); }
    if (at === 'fire0' && view.fire.to > view.fire.from) view.open.readers.forEach((_, k) => carry([843, RY(k) + 50], HEARTHAT, 80 + k * 110));
    if (at === 'ending1' && view.ending.win) for (let i = 0; i < 4; i++) burst(720 + dim.C - dim.L, 640, { n: 34, colors: [...GOLD, ...EMBER], up: 520, fall: -60, wide: 520, ms: 2300, wait: i * 650, size: 16 });
  }

  // ---------------------------------------------------------------- sound
  const chord = (list, o = {}) => list.forEach((f, i) => tone(f, o.dur || 0.9, { type: 'triangle', volume: o.volume || 0.1, delay: (o.delay || 0) + i * (o.gap || 0) }));
  const knock = (delay = 0, f = 900, volume = 0.13) => { tone(f, 0.05, { type: 'square', volume: volume * 0.4, delay }); noise(0.05, { freq: f * 2.4, volume, delay, q: 3 }); };
  const DOOM = {
    flood: (v) => { noise(3.2, { freq: 180, slide: 900, volume: 0.42 * v }); noise(2.4, { freq: 500, slide: 240, volume: 0.25 * v, delay: 0.8 }); [0.9, 1.3, 1.9].forEach((d) => tone(300, 0.14, { type: 'sine', slide: 720, delay: d, volume: 0.1 * v })); },
    frost: (v) => { for (let i = 0; i < 14; i++) tone(2100 + ((i * 677) % 1900), 0.12, { type: 'sine', delay: i * 0.14, volume: 0.09 * v }); noise(2.2, { freq: 5200, volume: 0.07 * v, q: 3 }); },
    rockfall: (v) => { [0.5, 0.85, 1.1, 1.6].forEach((d, i) => { tone(100 - i * 9, 0.35, { type: 'sine', slide: 38, delay: d, volume: 0.45 * v }); noise(0.3, { freq: 260, delay: d, volume: 0.35 * v }); }); for (let i = 0; i < 9; i++) knock(1.7 + i * 0.09, 700 + i * 60, 0.08 * v); },
    sandstorm: (v) => { noise(3.4, { freq: 2600, slide: 5200, volume: 0.24 * v, q: 0.7 }); noise(2.6, { freq: 1300, slide: 3000, volume: 0.18 * v, delay: 0.5 }); },
    earthquake: (v) => { noise(3, { freq: 75, volume: 0.9 * v, q: 0.8 }); for (let i = 0; i < 12; i++) tone(48 + (i % 3) * 7, 0.24, { type: 'sawtooth', delay: i * 0.19, volume: 0.13 * v }); },
    landslide: (v) => { noise(2.8, { freq: 900, slide: 220, volume: 0.4 * v, q: 0.8 }); for (let i = 0; i < 12; i++) knock(0.3 + i * 0.17, 420 + ((i * 91) % 400), 0.12 * v); },
    glacier: (v) => { tone(95, 2.6, { type: 'sawtooth', slide: 52, volume: 0.16 * v }); tone(142, 2.2, { type: 'triangle', slide: 70, volume: 0.16 * v, delay: 0.3 }); tone(3100, 0.1, { type: 'sine', delay: 1.6, volume: 0.09 * v }); },
    restorer: (v) => { [0, 0.22, 0.44, 0.95, 1.17, 1.39].forEach((d) => knock(d + 0.4, 1250, 0.24 * v)); },
    descendant: (v) => { [784, 988, 1319].forEach((f, i) => tone(f, 0.26, { type: 'sine', delay: 0.6 + i * 0.27, volume: 0.17 * v, slide: f * 1.04 })); },
    shepherd: (v) => { [0.5, 0.95, 1.7].forEach((d) => { tone(1240, 0.7, { type: 'sine', delay: d, volume: 0.13 * v }); tone(1860, 0.4, { type: 'sine', delay: d, volume: 0.05 * v }); }); tone(330, 0.5, { type: 'sawtooth', slide: 290, delay: 1.2, volume: 0.06 * v }); },
  };
  const slate = (d = 0) => { noise(0.14, { freq: 700, slide: 280, volume: 0.22, delay: d }); knock(d + 0.12, 520, 0.18); };
  const hiss = () => { noise(1.3, { freq: 4200, slide: 1300, volume: 0.26, q: 0.7 }); chord([247, 208, 165], { gap: 0.17, dur: 0.6, volume: 0.14 }); };
  function cue() { // what each beat sounds like
    const p = view.phase, r = view.open && view.open.reveal, at = p + (r && p === 'reveal' ? ':' + r.step : '') + step;
    const S = {
      chapterOpen0: () => { chord([110, 165, 220], { dur: 1.8, gap: 0.18, volume: 0.13 }); slate(0.95); slate(1.85); },
      carve0: () => { for (let i = 0; i < 5; i++) knock(0.3 + i * 0.17, 1300 + i * 70, 0.15); },
      grid0: () => { for (let i = 0; i < 12; i++) knock(0.85 + i * 0.19, 420 + (i % 4) * 60, 0.2); },
      grid1: () => { if (view.unfinished) hiss(); }, chapterOpen1: () => { if (view.unfinished) hiss(); },
      strike0: () => tone(70, 0.7, { type: 'sine', volume: 0.35 }), strike1: () => { DOOM[view.strike.id](1); if (view.strike.hits.some((x) => x.blocked)) chord([523, 659, 988], { delay: 1, gap: 0.09, volume: 0.12 }); }, strike2: () => view.strike.hits.forEach((_, i) => knock(i * 0.09, 380, 0.24)),
      warn0: () => { tone(82, 0.9, { type: 'sine', volume: 0.3 }); }, warn1: () => { slate(); tone(196, 0.8, { type: 'triangle', slide: 185, volume: 0.13, delay: 0.25 }); },
      plead0: () => chord([392, 330], { gap: 0.16, dur: 0.4, volume: 0.13 }), choose0: () => chord([262, 330, 392], { gap: 0.1, dur: 0.5 }),
      opening0: () => view.opening.votes.forEach((v, i) => v != null && knock(0.68 + i * 0.48, 480 + i * 50, 0.3)), opening1: () => (view.opening.tied.length ? chord([294, 311], { dur: 0.8 }) : chord([330, 494], { gap: 0.12, dur: 0.6 })), opening2: () => noise(0.7, { freq: 240, volume: 0.2, slide: 160 }),
      uncover0: () => { for (let i = 0; i < 6; i++) tone(74, 0.16, { type: 'sine', delay: i * 0.13, volume: 0.1 + i * 0.05 }); }, uncover1: () => { noise(0.8, { freq: 700, slide: 2800, volume: 0.3, q: 0.8 }); tone(65, 0.8, { type: 'sine', slide: 42, volume: 0.45, delay: 0.62 }); },
      compare0: () => [0, 1, 2].forEach((i) => knock(0.85 + i * 0.3, 560 + i * 60, 0.24)),
      'reveal:rewind0': () => { if (r.undoing.blocked) return chord([659, 988], { gap: 0.08, dur: 0.5 }); DOOM[r.undoing.id](0.35); const k = r.states.length - 2 - r.at; chord([196, 247, 294].map((f) => f * 1.122 ** (k * 2)), { dur: 1.6, volume: 0.09 }); },
      'reveal:word1': () => { tone(90, 0.4, { type: 'sine', slide: 45, volume: 0.5 }); noise(0.16, { freq: 420, volume: 0.4 }); chord([392, 494, 587, 784], { gap: 0.07, dur: 1.1, volume: 0.12, delay: 0.15 }); },
      'reveal:vote0': () => tone(147, 0.4, { type: 'sine', volume: 0.12 }),
      'reveal:vote1': () => { slate(); const n = r.votes.filter((v) => v.shown), v = n[n.length - 1]; if (v && v.right) chord([659, 988], { delay: 0.25, gap: 0.08, dur: 0.6, volume: 0.17 }); else { tone(150, 0.32, { type: 'triangle', slide: 95, delay: 0.25, volume: 0.32 }); noise(0.1, { freq: 220, delay: 0.25, volume: 0.25 }); } },
      fire1: () => { const f = view.fire; if (f.change > 0) { noise(0.9, { freq: 300, slide: 2400, volume: 0.28 }); chord([262, 330, 392, 523], { gap: 0.08, dur: 1.1, volume: 0.15 }); } else if (f.change < 0) hiss(); else chord([294, 370], { gap: 0.1 }); },
      ending1: () => (view.ending.win ? chord([262, 392, 523, 659, 784, 1047], { gap: 0.13, dur: 1.6, volume: 0.15 }) : (noise(2.2, { freq: 3600, slide: 700, volume: 0.24 }), chord([220, 208, 165, 110], { gap: 0.32, dur: 1.2, volume: 0.15 }))),
      gallery0: () => [0, 1, 2, 3].forEach((i) => knock(0.6 + i * 0.45, 340, 0.24)), awards0: () => (view.awards || []).forEach((_, i) => { knock(0.8 + i * 0.48, 420, 0.24); tone(523 * 1.122 ** i, 0.4, { delay: 0.85 + i * 0.48, volume: 0.1 }); }),
    };
    if (S[at]) S[at]();
  }
  const HEARD = {
    locked: () => { noise(0.06, { freq: 900, volume: 0.28 }); tone(240, 0.1, { type: 'sine', slide: 170, volume: 0.25 }); }, carved: () => { noise(0.45, { freq: 1300, slide: 400, volume: 0.22 }); chord([392, 523], { gap: 0.1, dur: 0.4 }); },
    lost: () => tone(160, 0.8, { slide: 80, volume: 0.25 }), lastTouches: () => chord([440, 349], { gap: 0.2, dur: 0.7 }), late: () => tone(196, 0.6, { type: 'sine', volume: 0.12 }),
    memory: (d) => (d.used ? chord([523, 659, 784, 1047], { gap: 0.11, dur: 1.2, volume: 0.13 }) : tone(262, 0.4, { volume: 0.1 })),
  };
  let beat = 0;
  const pulse = setInterval(() => { // fire, chisels, and one nervous heart
    if (!view || gone) return; tickStick(); if (info.paused || info.over) return; beat++;
    const step0 = view.open && view.open.reveal && view.open.reveal.step === 'hush', f = view.ending && !view.ending.win ? 0 : view.flames; if (step0) return;
    if (f && Math.random() < 0.14 + f * 0.035) noise(0.02 + Math.random() * 0.05, { freq: 1200 + Math.random() * 3200, volume: 0.018 + f * 0.007, q: 4 });
    if (view.phase === 'carve' && view.waiting.length && Math.random() < 0.13) knock(0, 1500 + Math.random() * 900, 0.05);
    if (view.phase === 'compare' && view.final && beat % 6 === 0) { tone(58, 0.2, { type: 'sine', volume: 0.3 }); tone(50, 0.22, { type: 'sine', volume: 0.22, delay: 0.24 }); }
  }, 180);

  measure();
  const watch = new ResizeObserver(() => { if (measure() && view) { for (const [k, a] of live) if (/^(veil|fx$)/.test(k)) { a.el.remove(); live.delete(k); } draw(true); } }); watch.observe(root);

  return {
    render(v, i) {
      info = i || {}; const first = !view, fresh = !view || keyOf(v) !== phaseKey; view = v; phaseKey = keyOf(v);
      for (const e of info.events || []) if (HEARD[e.name]) HEARD[e.name](e.data || {});
      if (fresh) begin(); draw(first); if (fresh) { cue(); drama(); } tickStick();
    },
    destroy() { gone = true; clearInterval(pulse); cancelAnimationFrame(raf); watch.disconnect(); timers.forEach(clearTimeout); live.clear(); root.replaceChildren(); },
  };
}
