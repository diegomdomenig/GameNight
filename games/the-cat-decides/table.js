// The Cat Decides, the shared table: a sitting room, a rug, four people and one cat with opinions.
// Everything is drawn from the view alone; animations only play when a new phase arrives.
import * as A from './art.js';

const W = 1440, H = 848, ALL = [0, 1, 2, 3], CARD = 118;
const LAP = [[728, 716], [236, 470], [720, 178], [1204, 470]]; // where the cat lands, by seat
const PLATE = [[452, 746], [168, 606], [504, 14], [1272, 606]]; // middle of the top edge

export function mount(root, api) {
  const { h, token, sound, tone, noise } = api, P = api.players, name = (i) => P[i].name;
  const calm = !!api.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = null, lastKey = null, pending = [], catAt = null;

  // ---------- the room: x and y are places on the 1440x848 drawing; a wider table only spreads things apart ----------
  const room = h('div.room'), put = (el, x, y) => { el.style.left = x / W * 100 + '%'; el.style.top = y / H * 100 + '%'; return el; };
  const back = A.background(); back.setAttribute('preserveAspectRatio', 'none');
  room.append(h('div.back', back), h('div.glow'));
  const seats = ALL.map((i) => {
    const s = A.SEATS[i], [px, py] = PLATE[i], c = s.chair;
    const fig = put(h('div.fig.f' + i, { style: { width: c.w + 'px', marginLeft: -c.w / 2 + 'px' } }), c.x + c.w / 2, c.y);
    const face = h('div.face'), bell = h('div.bell', A.bell({ size: 62 })), card = put(h('div.card', h('i.empty'), face, bell), s.card.x + [0, 8, 14, -4][i], s.card.y - (i === 2 ? 12 : 0));
    const nm = h('b.name', name(i)), num = h('b.num', '0'), score = h('span.score', A.paw({ size: 36 }), num), left = h('div.left');
    const plate = h('div.plate', h('span.who', token(P[i], 30), nm), score), info = put(h('div.info.i' + i, plate, left), px, py);
    return { fig, card, face, bell, nm, num, score, plate, left, info, figKey: '', cardKey: '', leftKey: '' };
  });
  const catBody = h('div.body'), cat = h('div.cat', catBody); let catKey = '';
  const small = h('div.small'), big = h('div.big'), sign = put(h('div.sign', small, big), A.SIGN.x + A.SIGN.w / 2, A.SIGN.y + A.SIGN.h / 2);
  room.append(...[2, 1, 3].map((i) => seats[i].fig), ...seats.map((s) => s.info), ...seats.map((s) => s.card), cat, seats[0].fig, sign);
  root.append(room);
  function fit() {
    const w = root.clientWidth || W, t = root.clientHeight || H, k = Math.min(w / W, t / H);
    Object.assign(room.style, { width: w / k + 'px', height: t / k + 'px', transform: `scale(${k})` });
  }
  const eyes = new ResizeObserver(fit); eyes.observe(root); fit();
  function shrink(el, from, to) { let s = from; el.style.fontSize = s + 'px'; while (s > to && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2)) el.style.fontSize = --s + 'px'; }

  // ---------- small helpers ----------
  const later = (ms, fn) => pending.push(setTimeout(fn, ms));
  const anim = (el, frames, ms, more) => (calm ? null : el.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,.8,.3,1)', ...more }));
  const meow = (d = 0) => { tone(430, 0.18, { slide: 690, volume: 0.13, delay: d }); tone(690, 0.42, { slide: 360, volume: 0.13, delay: d + 0.16 }); };
  const purr = () => { for (let i = 0; i < 26; i++) noise(0.06, { freq: 130, volume: 0.22, delay: 0.5 + i * 0.075 }); };

  function setFig(i, mood, lap) {
    const s = seats[i], key = mood + lap; if (s.figKey === key) return;
    s.figKey = key; s.fig.replaceChildren(A.figure({ seat: i, mood, lap, color: P[i].color, size: A.SEATS[i].chair.w }));
  }
  function setCard(i, state, n) { // null: nothing there
    const s = seats[i], key = state + n; if (s.cardKey === key) return;
    s.cardKey = key; s.face.replaceChildren(...(state ? [A.cushion({ state, n: n || 1, size: CARD })] : []));
  }
  function setLeft(i, left) {
    const s = seats[i], key = left.join(''); if (s.leftKey === key) return;
    s.leftKey = key; s.left.replaceChildren(A.cardsLeft({ left, rows: i === 2 ? 2 : 1, size: i === 2 ? 168 : 272 }));
  }
  function setLaps(l) {
    const top = Math.max(...l);
    seats.forEach((s, i) => { s.num.textContent = l[i]; s.plate.classList.toggle('lead', top > 0 && l[i] === top); });
  }
  function setCat(pose, dir = 'right') { const key = pose + dir; if (catKey === key) return; catKey = key; catBody.replaceChildren(A.cat({ pose, dir, size: A.CAT_SIZE })); }
  function catTo(x, y, scale, ms, hop) {
    const from = catAt; catAt = { x, y, scale }; put(cat, x, y); cat.style.scale = scale;
    if (!from || !ms) return;
    const f = (p) => ({ left: p.x / W * 100 + '%', top: p.y / H * 100 + '%', scale: String(p.scale) });
    anim(cat, [f(from), f(catAt)], ms, { easing: hop ? 'ease-in' : 'ease-in-out' });
    if (hop) anim(catBody, [{ translate: '0 0' }, { translate: '0 -110px', offset: 0.45, easing: 'ease-in' }, { translate: '0 0' }], ms, { easing: 'ease-out' });
    else anim(catBody, [{ translate: '0 0', rotate: '0deg' }, { translate: '0 -7px', rotate: '-1.6deg' }, { translate: '0 0', rotate: '0deg' }, { translate: '0 -7px', rotate: '1.6deg' }, { translate: '0 0', rotate: '0deg' }], ms / 2, { iterations: 2, easing: 'linear' });
  }
  function say(text, hand) { if (big.textContent !== text) { big.textContent = text; shrink(big, 34, 22); anim(big, [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], 260); } small.textContent = hand; }

  // "The 7s cancel out", "The 7s and 3s cancel out"
  const equals = (v) => 'The ' + [...new Set(v.cancelled.map((i) => v.cards[i]))].sort((a, b) => b - a).map((n) => n + 's').join(' and ') + ' cancel out!';
  function words(v) {
    const c = v.caller;
    switch (v.phase) {
      case 'deal': return 'Everybody has 1 to 7 again';
      case 'pick': return 'Secretly play one card';
      case 'last': return 'The last card plays itself';
      case 'flip': return 'Who calls loudest?';
      case 'cancel': return equals(v);
      case 'call': return `${name(c)} calls the cat!`;
      case 'move': return `One step towards ${name(c)}`;
      case 'lap': return `On ${name(c)}’s lap: 1 point!`;
      case 'yawn': return 'All cancelled. The cat stays.';
      default: return 'The cat has decided';
    }
  }

  function render(v) {
    const key = [v.phase, v.hand, v.left[0].length].join(), fresh = key !== lastKey, play = fresh && !!last, was = last;
    if (fresh) { pending.forEach(clearTimeout); pending = []; }
    const ph = v.phase, live = (f) => (play ? f : null);

    seats.forEach((s, i) => {
      s.card.classList.toggle('wait', v.waiting.includes(i));
      s.plate.classList.toggle('wait', v.waiting.includes(i));
      if (v.down[i] && !v.cards && was && !was.down[i]) { // a cushion lands
        if (!play || ph === 'last') sound('deal'); anim(s.face, [{ translate: `${[0, -90, 0, 90][i]}px ${[90, 0, -90, 0][i]}px`, opacity: 0, rotate: '-14deg' }, { translate: '0 0', opacity: 1, rotate: '0deg' }], 380);
      }
      if (!v.cards) setCard(i, v.down[i] ? 'back' : null);
      setLeft(i, v.left[i]);
    });
    if (!fresh) { last = v; return; }
    lastKey = key; last = v;
    root.dataset.phase = ph;
    seats.forEach((s, i) => { s.card.classList.toggle('best', v.caller === i); s.card.classList.toggle('dim', v.caller != null && v.caller !== i); });
    say(ph === 'deal' && v.hand === 1 ? 'Four people, one cat' : words(v), ph === 'end' ? `After ${v.hands} hands` : `Hand ${v.hand} of ${v.hands}`);

    // cushions
    const faceOf = (i) => (v.cancelled.includes(i) ? 'cancelled' : v.caller === i ? 'best' : 'up');
    if (v.cards) {
      if (ph === 'flip' && play) {
        ALL.forEach((i) => setCard(i, 'back')); sound('drum');
        seats.forEach((s) => anim(s.face, [{ rotate: '0deg' }, { rotate: '-3deg' }, { rotate: '3deg' }, { rotate: '0deg' }], 180, { iterations: 5, easing: 'linear' }));
        later(calm ? 300 : 880, () => { sound('flip'); seats.forEach((s) => anim(s.face, [{ scale: '1 1' }, { scale: '0 1.12' }], 140, { easing: 'ease-in' })); });
        later(calm ? 300 : 1010, () => { sound('reveal'); seats.forEach((s, i) => { setCard(i, 'up', v.cards[i]); anim(s.face, [{ scale: '0 1.12' }, { scale: '1.16 1.1', offset: 0.6 }, { scale: '1 1' }], 380); }); });
      } else ALL.forEach((i) => setCard(i, faceOf(i), v.cards[i]));
    }

    // people
    const mood = (i) => (ph === 'yawn' || v.cancelled.includes(i) ? 'sulk' : v.caller === i ? (ph === 'call' ? 'call' : 'happy') : 'calm');
    const landing = ph === 'lap' && live(true);
    ALL.forEach((i) => setFig(i, landing && i === v.lap ? 'call' : mood(i), !landing && v.lap === i));

    // the cat and the score
    const spot = A.catSpot(v.steps), side = v.caller === 1 ? 'left' : 'right';
    cat.classList.toggle('gone', v.lap != null && !landing); cat.classList.toggle('air', !!landing);
    if (landing) {
      const to = v.lap, [x, y] = LAP[to], shown = v.laps.map((n, i) => (i === to ? n - 1 : n)); setLaps(shown);
      setCat('jump', x < (catAt ? catAt.x : W / 2) ? 'left' : 'right'); tone(240, 0.5, { slide: 900, volume: 0.12 }); catTo(x, y, to === 2 ? 0.85 : 1, 750, true);
      later(740, () => { cat.classList.add('gone'); setFig(to, 'happy', true); sound('thud'); anim(seats[to].fig, [{ translate: '0 0' }, { translate: '0 10px' }, { translate: '0 0' }], 320); purr(); });
      later(1150, () => fly(to, () => { setLaps(v.laps); sound('good'); anim(seats[to].score, [{ scale: 1 }, { scale: 1.7 }, { scale: 1 }], 620); }));
    } else {
      setLaps(v.laps);
      if (ph === 'end') seats.forEach((s, i) => s.plate.classList.toggle('lead', v.lap === i)); // level on laps: only the winner shines
      if (v.lap != null) { const [x, y] = LAP[v.lap]; catTo(x, y, 1, 0); }
      else {
        const far = catAt && Math.hypot(catAt.x - spot.x, catAt.y - spot.y) > 4, pose = { cancel: 'ignore', call: 'consider', yawn: 'yawn' }[ph] || 'sit';
        if (play && far) {
          const ms = ph === 'move' ? 1500 : 1300; setCat('walk', spot.x < catAt.x - 4 ? 'left' : 'right');
          for (let i = 0; i < 6; i++) noise(0.05, { freq: 300, volume: 0.14, delay: i * ms / 6500 });
          catTo(spot.x, spot.y, spot.scale, ms); later(ms, () => setCat(pose, side));
        } else { catTo(spot.x, spot.y, spot.scale, 0); setCat(pose, side); }
      }
    }
    if (!play) return;
    if (ph === 'deal') { sound('deal'); seats.forEach((s, i) => anim(s.left, [{ scale: 0.6, opacity: 0 }, { scale: 1.08, opacity: 1 }, { scale: 1 }], 420, { delay: i * 130, fill: 'backwards' })); }
    if (ph === 'cancel') { sound('bad'); v.cancelled.forEach((i) => anim(seats[i].face, [{ translate: '0 -26px', rotate: '0deg' }, { translate: '0 6px', rotate: '-7deg' }, { translate: '0 0', rotate: '4deg' }, { rotate: '0deg' }], 620)); }
    if (ph === 'call') { sound('bell'); tone(1175, 1, { type: 'sine', volume: 0.12, delay: 0.35 }); anim(seats[v.caller].bell, [0, 24, -22, 18, -14, 8, 0].map((r) => ({ rotate: r + 'deg' })), 1300, { easing: 'linear' }); }
    if (ph === 'move') meow(1.5);
    if (ph === 'yawn') { tone(520, 1.1, { slide: 210, volume: 0.12, delay: 0.2 }); noise(0.9, { freq: 900, slide: 300, volume: 0.07, delay: 0.3 }); }
  }
  // the point travels from the lap to the owner's name
  function fly(i, done) {
    if (calm) return done();
    const a = room.getBoundingClientRect(), k = a.width / room.offsetWidth || 1, b = seats[i].score.getBoundingClientRect(), [x, y] = LAP[i];
    const to = [(b.left + b.width / 2 - a.left) / k, (b.top + b.height / 2 - a.top) / k], from = [x / W * room.offsetWidth, y / H * room.offsetHeight - 70], el = h('div.fly', A.paw({ size: 90 })); room.append(el);
    const t = ([p, q], s) => `translate(${p - 45}px,${q - 45}px) scale(${s})`;
    el.animate([{ transform: t(from, 0.2) }, { transform: t([from[0], from[1] - 50], 1.5), offset: 0.4 }, { transform: t(to, 0.45) }], { duration: 1000, easing: 'ease-in-out', fill: 'forwards' });
    later(1000, () => { el.remove(); done(); });
  }

  seats.forEach((s) => shrink(s.nm, 30, 20));
  return {
    render(view, info) { if (!last) requestAnimationFrame(() => { seats.forEach((s) => shrink(s.nm, 30, 20)); shrink(big, 34, 22); }); room.querySelectorAll('.fly').forEach((e) => view.phase !== 'lap' && e.remove()); room.classList.toggle('over', !!(info && info.over) || view.phase === 'end'); render(view); },
    destroy() { pending.forEach(clearTimeout); eyes.disconnect(); },
  };
}
