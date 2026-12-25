// Room for Two: the shared table. One harbour, always the same: question above, four animals on the quay, the ark on the right.
// Everything is drawn from the view. Only the boarding has steps: 0 plank down, 1 walking, 2 plank bends, 3 the result.
import { h } from '/public/client.js';
import * as A from './art.js';

const H = 848, SEATS = [0, 1, 2, 3], FIG = 205, CASE = 214, FEET = 688, WIN = [118, 252, 386, 520], ARKW = 505, U = ARKW / 640;
const and = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);

export function mount(root, api) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors = SEATS.map((i) => api.players[i].color), name = (i) => api.players[i].name;
  const stretch = (svg) => { svg.setAttribute('preserveAspectRatio', 'none'); return svg; };
  const layer = (cls, ...kids) => h('div.' + cls, ...kids);
  const rain = () => { const s = A.rain({ density: 1.1 }); s.setAttribute('preserveAspectRatio', 'none'); return s; };

  // ---- built once ----
  const el = {
    bg: layer('bg', stretch(A.background())), ark: layer('ark'), plank: layer('plank'), fore: layer('fore', stretch(A.foreground())),
    heron: layer('heron'), rain: layer('rain', h('div.fall', rain(), rain())),
    sign: layer('sign', stretch(A.sign({ variant: 'wide' })), h('div.say')), cap: layer('cap', stretch(A.sign({ variant: 'small' })), h('div.say')),
  };
  const seat = SEATS.map((i) => ({
    fig: h('div.fig', h('div.in')), box: h('div.box', h('div.in')), tag: h('div.tag', api.token(api.players[i], 26), h('span', { style: { fontSize: Math.max(18, Math.min(25, 138 / (name(i).length * 0.72))) + 'px' } }, name(i))), cloud: h('div.cloud', A.cloud()),
    note: h('div.note'), swim: h('div.swim', h('div.bob', A.head(i, { state: 'wet', color: colors[i] })), A.splash()), ahead: h('div.ahead', 'ahead'), plus: h('div.plus', '+1'),
  }));
  const world = h('div.world', el.bg, el.ark, el.plank, el.fore, el.heron, seat.map((s) => [s.fig, s.cloud]), seat.map((s) => [s.box, s.tag, s.swim, s.ahead, s.plus, s.note]), el.rain, el.sign, el.cap);
  root.append(world);

  // ---- small tools ----
  let W = 1440, k = 1, view = null, step = 3, timers = [], lastKey = '', walking = false;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const put = (box, key, make, pop) => { if (box.dataset.key === key) return; const first = box.dataset.key === undefined; box.dataset.key = key; box.replaceChildren(...[].concat(make())); if (pop && !first && !calm) box.animate(pop, { duration: 380, easing: 'cubic-bezier(.3,1.5,.5,1)' }); };
  const at = (e, x, y, s = 1) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s})`; };
  const show = (e, on) => e.classList.toggle('on', !!on);
  const fit = (text, most, room) => Math.min(most, room / (Math.max(1, text.length) * 0.56));
  const arkX = () => W - 515, plankX = () => arkX() - 180;

  function size() {
    const w = root.clientWidth || 1440, hh = root.clientHeight || H;
    W = Math.max(1440, Math.min(1760, H * w / hh)); k = W / 1440;
    const s = w / W; world.style.width = W + 'px'; world.style.transform = `translateY(${Math.max(0, hh - H * s)}px) scale(${s})`;
    at(el.ark, arkX(), 272); at(el.plank, plankX(), 444); at(el.heron, 121 * k - 107, 150);
    const cx = 655 + (W - 1440) / 2; at(el.sign, cx - 425, 20); at(el.cap, cx - 410, 228);
    SEATS.forEach((i) => { const x = arkX() + WIN[i] * U; at(seat[i].ahead, x - 50, 625); at(seat[i].plus, x - 45, 478); at(seat[i].swim, arkX() + 10 + i * 122, 682); });
    if (view) draw();
  }

  // Where an animal stands: [x, y of the top left corner, scale]. The origin is the top left corner.
  const spot = (x, feet, s) => [x, feet - FIG * (290 / 220) * s, s];
  const quay = (i, close) => (close ? spot((2 + 186 * i) * k, FEET, 0.9) : spot((10 + 222 * i) * k, FEET, 1));
  const deck = (pair, side) => spot(arkX() + (pair ? 142 : 8) + side * 62, 480, 0.5);
  function onPlank(n) { const t = [0.2, 0.45, 0.7, 0.93][n], u = 1 - t, x = plankX() + 0.75 * (12 * u * u + 300 * u * t + 288 * t * t), y = 444 + 0.75 * (330 * u * u + 380 * u * t + 50 * t * t); return spot(x - FIG * 0.3, y + (step > 1 ? 26 : 0) * (1 - Math.abs(t - 0.5)), 0.6); }

  function words() {
    const v = view, o = v.outcome;
    if (v.phase === 'write') return v.waiting.length === 4 ? 'Answer on your phone' : v.waiting.length ? `Waiting for ${and(v.waiting.map(name))}` : 'All packed!';
    if (v.phase === 'reveal') return 'Open your suitcases!';
    if (v.phase === 'same') return 'Same thing? Say so on your phone';
    if (v.phase === 'vote') return v.vote.result === null ? `${name(v.vote.by)} says yes. Vote on your phone` : v.vote.result ? 'Yes! The same thing' : 'No! Not the same thing';
    if (v.phase === 'end') return '';
    if (step < 3) return 'Who gets on the ark?';
    if (o.pairs.length === 2) return v.phase === 'score' ? 'One point for everybody!' : 'Two pairs! All aboard!';
    if (o.pairs.length) return v.phase === 'score' ? `One point each: ${and(o.pairs[0].map(name))}` : `${and(o.pairs[0].map(name))} are aboard!`;
    if (o.crowd.length) return `Too heavy! ${o.crowd.length === 4 ? 'All four' : 'Three'} the same`;
    return 'No pair. Nobody boards';
  }

  function draw() {
    const v = view, o = v.outcome, boarding = v.phase === 'board' || v.phase === 'score', end = v.phase === 'end', done = boarding && step === 3;
    const top = Math.max(...v.scores), best = SEATS.filter((i) => v.scores[i] === top);
    world.dataset.phase = v.phase;
    // the sign
    if (v.phase === 'vote') put(el.sign.lastChild, 'v' + v.vote.texts.join('|'), () => [h('small', 'The same thing?'), h('div.duel', v.vote.texts.map((t, n) => [n ? h('i', '=') : null, h('b', { style: { fontSize: Math.min(58, 330 / (Math.max(...t.split(/\s+/).map((x) => x.length), Math.ceil(t.length / 2)) * 0.56)) + 'px' } }, t)]))]);
    else if (end) put(el.sign.lastChild, 'end', () => { const t = top ? `${best.length === 4 ? 'Everybody wins' : and(best.map(name)) + (best.length > 1 ? ' win' : ' wins')}!` : 'Nobody got aboard'; return [h('small', `After ${v.rounds} questions`), h('strong', { style: { fontSize: (t.length > 26 ? 54 : Math.min(78, 720 / (t.length * 0.6))) + 'px' } }, t)]; });
    else put(el.sign.lastChild, 'q' + v.round, () => [h('small', `Question ${v.round} of ${v.rounds}`), h('strong', { style: { fontSize: (v.question.length > 50 ? 46 : 52) + 'px' } }, v.question)]);
    const text = words(); show(el.cap, text); if (text) put(el.cap.lastChild, text, () => h('span', { style: { fontSize: fit(text, 38, 620) + 'px' } }, text));
    // harbour
    put(el.heron, end || (done && o.pairs.length) ? 'idle' : done ? 'sad' : v.phase === 'write' || step < 3 ? 'call' : 'idle', () => A.heron({ state: el.heron.dataset.key, size: 200 }));
    put(el.ark, v.scores.join(), () => A.ark({ points: v.scores, colors, size: ARKW }), [{ scale: 1 }, { scale: 1.05 }, { scale: 1 }]);
    const bent = boarding && step >= 2 && o.crowd.length > 0; show(el.plank, boarding);
    put(el.plank, bent ? 'bent' : 'flat', () => A.gangplank({ state: bent ? 'bent' : 'flat', size: 225 }));
    // the four
    SEATS.forEach((i) => {
      const s = seat[i], pair = boarding ? o.pairs.findIndex((p) => p.includes(i)) : -1, side = pair < 0 ? 0 : o.pairs[pair].indexOf(i), crowd = boarding ? o.crowd.indexOf(i) : -1, dry = !boarding || pair >= 0 || crowd >= 0;
      const group = v.groups && v.groups.find((g) => g.includes(i)), open = v.answers[i] !== null;
      let state = 'idle', pos = quay(i, boarding);
      if (v.waiting.includes(i)) state = 'think';
      else if (end) state = best.includes(i) && top ? 'happy' : 'idle';
      else if (v.phase === 'same' || v.phase === 'vote') state = group && group.length === 2 ? 'happy' : 'idle';
      if (pair >= 0) { state = 'link'; if (step >= 1) pos = deck(pair, side); }
      if (crowd >= 0) { state = step >= 2 ? 'shock' : 'idle'; if (step >= 1) pos = onPlank(crowd); if (step === 3) pos = [arkX() + 10 + crowd * 122, 720, 0.6]; }
      if (!dry && step === 3) state = 'wet';
      const flip = pair >= 0 && side === 1;
      put(s.fig.firstChild, state + flip, () => A.animal(i, { state, flip, color: colors[i], size: FIG }));
      s.fig.classList.toggle('busy', v.waiting.includes(i)); s.fig.classList.toggle('win', end && state === 'happy'); s.fig.classList.toggle('gone', crowd >= 0 && step === 3);
      if (!(walking && pair >= 0)) at(s.fig, ...pos);
      // the suitcase stays on the quay, so that everybody can go on reading the answers
      const bx = boarding ? (8 + 186 * i) * k : (5 + 222 * i) * k, bs = boarding ? 0.85 : 1, tx = bx + (CASE * bs) / 2 - 100;
      show(s.box, !end && (v.phase !== 'write' || v.sent[i])); at(s.box, bx, boarding ? 676 : 650, bs);
      put(s.box.firstChild, open ? 'o' + v.answers[i] : 'shut', () => A.suitcase({ state: open ? 'open' : 'shut', text: v.answers[i] || '', color: colors[i], seat: i, size: CASE }), open && [{ transform: 'scaleY(.35)' }, { transform: 'scaleY(1)' }]);
      at(s.tag, tx, end ? 690 : 803); s.tag.classList.toggle('gold', end && top > 0 && best.includes(i)); s.tag.classList.toggle('need', v.waiting.includes(i));
      show(s.cloud, !dry && step === 3); at(s.cloud, (14 + 186 * i) * k, 318);
      show(s.swim, crowd >= 0 && step === 3); if (crowd >= 0) at(s.swim, arkX() + 10 + crowd * 122, 682);
      const vt = v.phase === 'vote' ? v.vote : null, said = vt && (vt.result !== null ? (vt.votes[i] ? 'yes' : 'no') : vt.voted.includes(i) ? 'voted' : '');
      show(s.note, said); if (said) { s.note.textContent = said; s.note.dataset.say = said; } at(s.note, (5 + 222 * i) * k + 57, 352);
      show(s.ahead, top > 0 && best.includes(i) && best.length < 4); show(s.plus, v.phase === 'score' && o.gained[i]);
    });
  }

  // ---- the boarding ----
  function walk() {
    if (calm) return; walking = true;
    view.outcome.pairs.forEach((p, n) => p.forEach((i, side) => {
      const f = seat[i].fig, to = deck(n, side), foot = spot(plankX() - 70, FEET, 0.8), mid = spot(plankX() + 60, 590, 0.66), up = spot(plankX() + 165, 490, 0.55);
      const from = quay(i, true), t = (q) => `translate(${q[0]}px,${q[1]}px) scale(${q[2]})`;
      f.style.zIndex = 7; at(f, ...to);
      f.animate([from, foot, mid, up, to].map((q, m) => ({ transform: t(q), offset: [0, 0.35, 0.6, 0.82, 1][m] })), { duration: 1700, delay: n * 850 + (1 - side) * 260, fill: 'backwards', easing: 'ease-in-out' });
      f.firstChild.animate([{ transform: 'rotate(-4deg)' }, { transform: 'translateY(-9px) rotate(4deg)' }, { transform: 'rotate(-4deg)' }], { duration: 340, iterations: 6, delay: n * 850 });
    }));
  }
  function board() {
    const o = view.outcome, to = (n, ms, fn) => later(ms, () => { step = n; if (fn) fn(); draw(); });
    step = 0; api.sound('drum'); api.noise(0.35, { freq: 300, volume: 0.2, delay: 0.35 });
    if (o.pairs.length) {
      to(1, 800, walk); for (let n = 0; n < (o.pairs.length === 2 ? 12 : 8); n++) later(900 + n * 230, () => api.tone(n % 2 ? 190 : 230, 0.07, { volume: 0.22 }));
      to(3, o.pairs.length === 2 ? 3700 : 2900, () => { api.sound('good'); if (o.alone.length + o.blank.length) api.noise(1.6, { freq: 2600, volume: 0.09, delay: 0.4 }); });
    } else if (o.crowd.length) {
      to(1, 800, () => [0, 1, 2, 3, 4, 5].forEach((n) => api.tone(150 - n * 6, 0.09, { volume: 0.25, delay: n * 0.17 })));
      to(2, 2100, () => api.tone(210, 0.8, { type: 'sawtooth', slide: 70, volume: 0.09 }));
      to(3, 3000, () => { api.tone(700, 0.4, { slide: 120, volume: 0.15 }); api.noise(0.9, { freq: 1400, slide: 300, volume: 0.45, delay: 0.32 }); });
    } else to(3, 1300, () => { api.sound('bad'); api.noise(1.8, { freq: 2600, volume: 0.12 }); });
  }

  const ro = new ResizeObserver(size); ro.observe(root); size();
  return {
    render(v, info) {
      const ev = (info && info.events) || [], key = `${v.round}:${v.phase}`, fresh = key !== lastKey;
      if (fresh) { timers.forEach(clearTimeout); timers = []; step = 3; walking = false; lastKey = key; if (v.phase !== 'board' && v.phase !== 'score') seat.forEach((s) => { s.fig.style.zIndex = ''; }); }
      view = v;
      ev.forEach((e) => {
        const name = e.name || e.type, d = e.data || e;
        if (name === 'question') { api.sound('flip'); api.tone(392, 0.2, { delay: 0.15, volume: 0.12 }); api.tone(523, 0.3, { delay: 0.3, volume: 0.12 }); }
        if (name === 'sent') api.sound('thud');
        if (name === 'open') { api.sound('flip'); const n = v.answers.filter((a) => a !== null).length; if (d.blank) api.tone(220, 0.5, { slide: 110, volume: 0.15 }); else api.tone([392, 440, 494, 587][n - 1] || 440, 0.3, { delay: 0.1, volume: 0.18 }); }
        if (name === 'propose') api.sound('bell');
        if (name === 'verdict') api.sound(d.same ? 'good' : 'bad');
        if (name === 'score') api.sound(d.gained.some(Boolean) ? 'coin' : 'tick');
        if (name === 'board' && fresh && v.phase === 'board' && !calm) board();
      });
      draw();
    },
    destroy() { timers.forEach(clearTimeout); ro.disconnect(); },
  };
}
