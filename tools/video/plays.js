'use strict';
// Plays the example rounds of a lesson through the real rules and keeps what every screen showed.
//   node tools/video/plays.js <slug>                 list the snaps
//   node tools/video/plays.js <slug> <snap>          print one snap: table, four phones, events
// games/<slug>/lesson/plays.cjs:  module.exports = (t) => { t.game(7); t.act(0, { type: 'ready' }); t.snap('ready'); };
const fs = require('fs'), path = require('path');
const { Session, makeRng, clone } = require('../../lib/session'), games = require('../../lib/games');
const NAMES = ['Ana', 'Ben', 'Cleo', 'Dov'], COLORS = ['#ff5a4f', '#3fa9ff', '#ffc928', '#46c96b'], SHAPES = ['circle', 'square', 'triangle', 'diamond'];
const players = NAMES.map((name, seat) => ({ seat, name, color: COLORS[seat], shape: SHAPES[seat] }));

function run(slug) {
  const { game, problems, meta } = games.check(slug); if (problems.length) throw new Error(problems.join(', '));
  const file = path.join(games.ROOT, slug, 'lesson', 'plays.cjs'); delete require.cache[require.resolve(file)];
  const snaps = {}; let now = 1e6, due = null, s = null, events = [], rng = null, n = 0, games_ = 0;
  const clock = { now: () => now, set: (fn, ms) => (due = { fn, at: now + ms }), clear: (x) => { if (due === x) due = null; } };
  const need = () => { if (!s) throw new Error('Start with t.game(seed)'); }, drain = () => { events.push(...s.takeEvents()); };
  const t = {
    game(seed = 1) { if (s) s.dispose(); games_++; due = null; events = []; rng = makeRng({ s: seed * 31 + 7 }); s = new Session({ game, slug, players, seed, clock }); drain(); return t; },
    // A real move by one seat. A refused move stops everything: the lesson must never teach something the game does not allow
    act(seat, action) { need(); const r = s.act(seat, action); if (r) throw new Error(`Move ${n + 1}, ${NAMES[seat] || 'table'} ${JSON.stringify(action)} was refused: ${r}`); n++; now += 400; drain(); return t; },
    // Like act, but the refusal is wanted (to show what is not allowed); returns the sentence
    refused(seat, action) { need(); const r = s.act(seat, action); if (!r) throw new Error('That move was allowed'); return r; },
    bot(seat) { need(); const m = game.bot(s.phoneView(seat), seat, rng); if (m) t.act(seat, m); return t; },
    // Robots play until test(tableView) is true
    until(test, max = 3000) { need(); for (let i = 0; i < max; i++) { const v = s.tableView(); if (test(v)) return t; if (s.result) break; events = [];  if (v.waiting.length) { const seat = v.waiting[0]; let ok = false; for (let k = 0; k < 8 && !ok; k++) { const m = game.bot(s.phoneView(seat), seat, rng); if (m && !s.act(seat, m)) ok = true; } if (!ok) t.wait(); drain(); } else t.wait(); } throw new Error('until(): that never happened'); },
    wait() { need(); if (!due) throw new Error('No timer is running'); const p = due; now = p.at; due = null; p.fn(); drain(); return t; },
    // Set up a situation by changing the state directly (hands, scores, cards). The rules then go on from there
    edit(fn) { need(); const c = clone(s.state); const out = fn(c) || c; s.state = clone(out); s.tryViews(); return t; },
    state: () => clone(s.state), table: () => s.tableView(), phone: (i) => s.phoneView(i), over: () => s.result,
    snap(label) { need(); if (snaps[label]) throw new Error('Two snaps are called ' + label); drain();
      snaps[label] = { game: games_, table: s.tableView(), phones: [0, 1, 2, 3].map((i) => s.phoneView(i)), events, timer: s.timerView(), over: s.result ? clone(s.result) : null }; events = []; return t; },
  };
  require(file)(t); if (s) s.dispose();
  return { snaps, players: clone(players), meta };
}
module.exports = { run };
if (require.main === module) {
  const [slug, label] = process.argv.slice(2);
  try { const { snaps } = run(slug);
    if (label) console.log(JSON.stringify(snaps[label] || 'no such snap', null, 1));
    else for (const [k, v] of Object.entries(snaps)) console.log(`${k.padEnd(26)} ${v.over ? 'OVER' : v.table.phase}  waiting ${JSON.stringify(v.table.waiting)}${v.events.length ? '  events ' + v.events.map((e) => e.name).join(' ') : ''}`);
  } catch (e) { console.error('PROBLEM: ' + e.message); process.exit(1); }
  process.exit(0);
}
