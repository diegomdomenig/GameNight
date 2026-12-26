// Follow My Lantern, the shared table: twelve felt words in a dark clearing, two animals with lanterns.
// Everything is drawn from the view alone; animations only play when a new phase arrives.
import * as A from './art.js';

const W = 1440, H = 848, TEAMS = [0, 1], ANIMAL = [A.moth, A.hedgehog];

export function mount(root, api) {
  const { h, token, sound, tone, noise } = api, P = api.players, name = (s) => P[s].name;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = null, lastKey = null, pending = [], k = 1;

  // ---------- the scene, drawn at 1440x848 and scaled; a wider table only spreads the corners apart ----------
  const room = h('div.room'), small = h('div.small'), big = h('div.big');
  const spots = Array.from({ length: 12 }, (_, i) => {
    const felt = h('div.felt'), word = h('div.word'), chips = h('div.chips');
    return { el: h('div.spot', felt, word, chips), felt, word, chips, state: '' };
  });
  const grid = h('div.grid', spots.map((s) => s.el));
  const teams = TEAMS.map((t) => {
    const body = h('div.body'), clue = h('div.clue'), banner = h('div.banner', clue), num = h('b.num', '0'), people = h('div.people');
    const score = h('div.score', A.badge({ team: t }), num), side = h('div.side', banner, h('div.plate', score, people));
    return { el: h('div.team.t' + t, body, side), body, clue, banner, num, score, people, pose: '', who: '' };
  });
  const over = h('div.air');
  room.append(h('div.back', A.forest({ w: W, h: H })), h('div.sign', A.sign({ w: 760, h: 130 }), h('div.text', small, big)), grid, ...teams.map((t) => t.el), over);
  root.append(room);
  function fit() {
    const w = root.clientWidth || W, t = root.clientHeight || H; k = Math.min(w / W, t / H);
    Object.assign(room.style, { width: w / k + 'px', height: t / k + 'px', transform: `scale(${k})` });
  }
  const eyes = new ResizeObserver(fit); eyes.observe(root); fit();

  // ---------- small helpers ----------
  const later = (ms, fn) => pending.push(setTimeout(fn, ms));
  const anim = (el, frames, ms, more) => (calm ? null : el.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'backwards', ...more }));
  const pop = (el, to = 1.16) => anim(el, [{ scale: 1 }, { scale: to, offset: 0.35 }, { scale: 1 }], 480);
  function write(el, text, from, to) {
    if (el.dataset.t === text) return false;
    el.dataset.t = text; el.textContent = text;
    let s = from; el.style.fontSize = s + 'px';
    while (s > to && el.scrollWidth > el.clientWidth + 1) el.style.fontSize = --s + 'px';
    return true;
  }
  const middle = (el) => { const a = el.getBoundingClientRect(), b = room.getBoundingClientRect(); return [(a.left + a.width / 2 - b.left) / k, (a.top + a.height / 2 - b.top) / k]; };

  function setStone(i, state) {
    const s = spots[i]; if (s.state === state) return;
    s.state = state; s.felt.replaceChildren(A.stone({ state, seed: i + 1 })); s.el.dataset.state = state;
  }
  function setPose(t, pose) { if (teams[t].pose === pose) return; teams[t].pose = pose; teams[t].body.replaceChildren(ANIMAL[t]({ pose })); }
  const stateOf = (o) => (o === 0 ? 'own0' : o === 1 ? 'own1' : o === null ? 'none' : 'dark');
  const chip = (team) => h('b.chip.c' + team, '+1');
  function say(line, round) { small.textContent = round; if (write(big, line, 42, 24)) anim(big, [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], 280); }
  const both = (seats) => seats.map(name).join(' and ');

  function prompt(v) {
    if (v.phase === 'clue') return `${both(v.teams.map((t) => t.giver))}: write one clue`;
    if (v.phase === 'guess') return `${both(v.teams.filter((t) => t.clue).map((t) => t.guesser))}: pick three words`;
    if (v.phase === 'show') return `The ${v.teams[v.turn].name} picked…`;
    if (v.phase === 'score') return v.teams.map((t, i) => `${t.name} +${v.gain[i]}`).join('   ');
    return v.winners.length > 1 ? 'A tie! Everybody wins' : `The ${v.teams[v.winners[0]].name} win!`;
  }

  // One pick lights up: own word, rival word or nobody's
  function light(v, t, i, loud) {
    const s = spots[i], o = v.owners[i];
    setStone(i, stateOf(o));
    if (o === 0 || o === 1) s.chips.append(chip(o));
    if (!loud) return;
    if (o === t) { sound('good'); setPose(t, 'happy'); pop(s.el); }
    else if (o === 1 - t) { sound('bad'); setPose(t, 'oops'); anim(s.el, [0, -9, 8, -6, 4, 0].map((x) => ({ translate: x + 'px 0' })), 480); }
    else { tone(240, 0.5, { type: 'sine', slide: 150, volume: 0.1 }); setPose(t, 'think'); }
    if (o === 1 - t) { const w = h('b.oops', 'oops!'); s.el.append(w); anim(w, [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], 220); later(1300, () => w.remove()); }
    if (s.chips.lastChild) anim(s.chips.lastChild, [{ scale: 0 }, { scale: 1.5, offset: 0.5 }, { scale: 1 }], 450);
  }

  function render(v) {
    const key = v.phase + v.round + v.turn, fresh = key !== lastKey, play = fresh && !!last;
    if (!fresh && v.phase !== 'clue' && v.phase !== 'guess') { last = v; return; }
    if (fresh) { pending.forEach(clearTimeout); pending = []; over.replaceChildren(); room.querySelectorAll('.oops').forEach((e) => e.remove()); }
    room.dataset.phase = v.phase;
    say(prompt(v), `Round ${v.round} of ${v.rounds}`);

    const dealt = !last || last.round !== v.round;
    spots.forEach((s, i) => {
      write(s.word, v.words[i], 42, 27);
      if (play && dealt) { anim(s.el, [{ opacity: 0, translate: '0 -60px', rotate: '-6deg' }, { opacity: 1, translate: '0 0', rotate: '0deg' }], 420, { delay: i * 60 }); if (i % 2 === 0) later(i * 60, () => sound('deal')); }
    });

    teams.forEach((T, t) => {
      const d = v.teams[t], who = d.giver + '-' + d.guesser, now = v.waiting;
      if (T.who !== who) {
        T.who = who;
        T.people.replaceChildren(...d.seats.map((s) => h('div.person', { 'data-seat': s }, token(P[s], 30), h('span', name(s)), s === d.giver && h('i.lamp', A.lantern({ team: t })))));
      }
      T.people.querySelectorAll('.person').forEach((e) => e.classList.toggle('wait', now.includes(Number(e.dataset.seat))));
      const text = v.phase === 'clue' ? (d.ready ? 'clue ready' : `${name(d.giver)} is writing…`) : d.clue || 'no clue';
      const real = v.phase !== 'clue' && !!d.clue;
      T.banner.classList.toggle('real', real);
      if (write(T.clue, text, real ? 78 : 34, 24) && last) {
        if (real) { anim(T.banner, [{ scale: 0.6, opacity: 0 }, { scale: 1.08, opacity: 1, offset: 0.6 }, { scale: 1 }], 520); if (t === 0) sound('reveal'); }
        else if (d.ready) sound('tick');
      }
      T.el.classList.toggle('turn', v.phase === 'show' && v.turn === t);
      T.el.classList.toggle('won', v.phase === 'over' && v.winners.includes(t));
      if (v.phase === 'clue' || v.phase === 'guess') {
        setPose(t, d.ready ? 'point' : 'think');
        if (v.phase === 'guess' && d.ready && last && last.phase === 'guess' && !last.teams[t].ready) { sound('tick'); pop(T.body, 1.06); }
      } else if (v.phase === 'show') setPose(t, 'think');
      else setPose(t, v.phase === 'over' ? (v.winners.includes(t) ? 'happy' : 'point') : v.gain[t] ? 'happy' : 'think');
      if (!(v.phase === 'score' && play)) T.num.textContent = d.score;
    });

    // What lies in the clearing before this phase's own reveal
    const animate = play && !calm;
    spots.forEach((s) => { s.chips.replaceChildren(); });
    if (v.phase === 'clue' || v.phase === 'guess') { spots.forEach((s, i) => setStone(i, 'dark')); last = v; lastKey = key; return; }

    const mine = v.phase === 'show' ? v.picks[v.turn] || [] : [];
    const other = v.phase === 'show' ? v.picks[1 - v.turn] || [] : [];
    if (v.phase === 'show') {
      const before = v.turn === 1 ? other : [];
      spots.forEach((s, i) => { if (!before.includes(i) && (animate || !mine.includes(i))) setStone(i, 'dark'); });
      before.forEach((i) => light(v, 0, i, false));
      mine.forEach((i, n) => {
        if (!play) return light(v, v.turn, i, false);
        const at = 700 + n * 1750;
        later(at, () => { if (spots[i].state === 'dark') setStone(i, 'picked'); pop(spots[i].el, 1.08); tone(330 + n * 60, 0.5, { type: 'sine', volume: 0.12 }); noise(0.25, { freq: 700, volume: 0.05 }); });
        later(at + 750, () => light(v, v.turn, i, true));
      });
    } else {
      if (v.phase === 'score' && animate) TEAMS.forEach((t) => (v.picks[t] || []).forEach((i) => light(v, t, i, false)));
      let n = 0;
      spots.forEach((s, i) => {
        const o = v.owners[i], st = stateOf(o);
        if (!play || s.state === st || o === null) return setStone(i, st);
        later(250 + n++ * 130, () => { setStone(i, st); pop(s.el, 1.1); tone(520 + i * 30, 0.2, { type: 'sine', volume: 0.09 }); });
      });
      if (v.phase === 'score' && play) scorePoints(v, 1500, animate);
      if (v.phase === 'over' && play) v.winners.forEach((t) => anim(teams[t].body, [{ translate: '0 0' }, { translate: '0 -26px' }, { translate: '0 0' }], 620, { iterations: 4 }));
    }
    last = v; lastKey = key;
  }

  // Every +1 leaves its word and flies to the score it belongs to
  function scorePoints(v, start, animate) {
    const end = () => teams.forEach((T, t) => { T.num.textContent = v.teams[t].score; });
    if (!animate) return end();
    const now = v.teams.map((d, t) => d.score - v.gain[t]);
    teams.forEach((T, t) => { T.num.textContent = now[t]; });
    let n = 0;
    spots.forEach((s) => [...s.chips.children].forEach((c) => {
      const t = c.classList.contains('c0') ? 0 : 1;
      later(start + n++ * 380, () => {
        const [x, y] = middle(c), [a, b] = middle(teams[t].num), f = chip(t);
        c.style.visibility = 'hidden'; Object.assign(f.style, { left: x + 'px', top: y + 'px' }); over.append(f);
        f.animate([{ translate: '-50% -50%', scale: 1.2 }, { translate: `calc(${(a - x) / 2}px - 50%) calc(${(b - y) / 2 - 50}px - 50%)`, scale: 1.7, offset: 0.5 }, { translate: `calc(${a - x}px - 50%) calc(${b - y}px - 50%)`, scale: 0.9 }], { duration: 650, easing: 'ease-in-out', fill: 'forwards' });
        later(650, () => { f.remove(); teams[t].num.textContent = ++now[t]; pop(teams[t].score, 1.25); sound('coin'); });
      });
    }));
    later(start + n * 380 + 800, end);
  }

  return { render, destroy() { pending.forEach(clearTimeout); eyes.disconnect(); } };
}
