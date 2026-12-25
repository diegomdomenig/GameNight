'use strict';
// node --test games/four-traps-for-uncle-reggie/test.js
const test = require('node:test'), assert = require('node:assert/strict');
const { Session, makeRng, clone } = require('../../lib/session');
const game = require('./game.js'), R = game.rules, SEATS = [0, 1, 2, 3], H = { ten: 1, eleven: 2, midnight: 3, one: 4, two: 5 };
const PLAYERS = ['Ana', 'Ben', 'Maya', 'Tom'].map((name, seat) => ({ seat, name, color: '#fff', shape: 'circle' }));

// ---------- helpers ----------
function sit(seed = 1, saved) {
  let now = 0, pend = null;
  const clock = { now: () => now, set: (fn, ms) => (pend = { fn, at: now + ms }), clear: (x) => { if (pend === x) pend = null; } };
  const s = new Session({ game, slug: 'four-traps-for-uncle-reggie', players: PLAYERS, seed, clock, saved });
  if (saved) s.resume();
  return { s, now: () => now, tick() { const p = pend; assert.ok(p, 'a timer is running'); pend = null; now = p.at; p.fn(); }, wait(ms) { now += ms; },
    to(phase, step) { for (let i = 0; i < 400; i++) { if (s.state.phase === phase && (step === undefined || s.state.step === step)) return this; this.tick(); } throw new Error('never reached ' + phase); },
    toNight(n) { while (s.state.night < n) this.tick(); return this; },
    ok(seat, a) { assert.equal(s.act(seat, a), null, JSON.stringify(a)); }, no(seat, a) { assert.equal(typeof s.act(seat, a), 'string', 'should refuse ' + JSON.stringify(a)); } };
}
const route = (hour, room) => ({ type: 'testify', kind: 'route', hour, room }), trapOf = (about, room, hour) => ({ type: 'testify', kind: 'trap', about, room, hour });
const trap = (hour, room) => ({ type: 'setTrap', hour, room }), accuse = (seat) => ({ type: 'ballot', choice: 'accuse', seat }), NATURAL = { type: 'ballot', choice: 'natural' }, CONFESS = { type: 'ballot', choice: 'confess' };
const pin = (id, seat, round, x) => ({ id, seat, round, ...x }), at = (hour, room) => ({ kind: 'route', hour, room });
const world = (plan, habit) => ({ plan: plan - 1, habit });

// Night 1 of the SPEC's worked example, up to the first testimony.
function example() {
  const g = sit(3).to('setTrap'), st = g.s.state;
  Object.assign(st, { plan: 0, habit: 'noObservatory', victims: ['prudence', st.victims[1], 'reggie'], route: ['dining', 'library', 'cellar', 'dining', 'kitchen', 'conservatory'], scraps: [
    { torn: { hour: 1, rooms: ['library', 'cellar', 'conservatory'] }, smudged: { hour: 3, rooms: ['dining', 'bedroom'] } }, { torn: { hour: 1, rooms: ['library', 'kitchen', 'conservatory'] }, smudged: { hour: 4, rooms: ['kitchen', 'library'] } },
    { torn: { hour: 2, rooms: ['cellar', 'dining', 'conservatory'] }, smudged: { hour: 4, rooms: ['kitchen', 'bedroom'] } }, { torn: { hour: 3, rooms: ['dining', 'library', 'kitchen'] }, smudged: { hour: 5, rooms: ['conservatory', 'dining'] } }] });
  g.ok(0, trap(3, 'dining')); g.ok(1, trap(4, 'kitchen')); g.ok(2, trap(2, 'conservatory')); g.ok(3, trap(5, 'conservatory'));
  const T = (about) => ({ kind: 'trap', about, ...g.s.state.traps[about] }), F = (h) => ({ kind: 'route', hour: h, room: st.route[h] });
  g.s.state.watches = [1, 2, 3, 0]; g.s.state.facts = [[T(1), F(2), F(5)], [T(2), F(1), F(3)], [T(3), F(3), F(4)], [T(0), F(1), F(2)]];
  return g;
}
function firstRound(g) { g.to('testimony'); g.ok(0, route(3, 'library')); g.ok(1, route(3, 'dining')); g.ok(2, route(4, 'kitchen')); g.ok(3, route(1, 'library')); return g; }
function secondRound(g) { while (!(g.s.state.phase === 'testimony' && g.s.state.round === 2)) g.tick(); g.ok(0, trapOf(2, 'kitchen', 4)); g.ok(1, trapOf(2, 'conservatory', 2)); g.ok(2, trapOf(3, 'conservatory', 5)); g.ok(3, trapOf(0, 'dining', 3)); return g; }

// ---------- content and generator ----------
test('map: every plan has 10 open doors, all rooms joined, at least 2 doors each and 4 for the Dining Hall', () => {
  R.PLANS.forEach((shut, p) => {
    assert.equal(R.DOORS.filter((d) => !shut.includes(d)).length, 10);
    const seen = new Set(['dining']); for (const r of seen) R.neighbours(p, r).forEach((x) => seen.add(x));
    assert.equal(seen.size, 8);
    R.ROOM_IDS.forEach((r) => assert.ok(R.neighbours(p, r).length >= (r === 'dining' ? 4 : 2), `${p} ${r}`));
  });
});

test('24,000 nights: routes, scraps, facts, solvable from pooled facts, and balance', (t) => {
  const rng = makeRng({ s: 11 }), kinds = [0, 0, 0, 0]; let worst = 0, n = 0;
  for (let plan = 0; plan < 6; plan++) for (const habit of R.HABITS) {
    const L = R.legal(plan, habit.id);
    for (let i = 0; i < 500; i++, n++) {
      const m = R.generate(plan, habit.id, rng); assert.ok(m, `plan ${plan} habit ${habit.id} works`); worst = Math.max(worst, m.tries);
      const r = m.route; assert.ok(r[0] === 'dining' && r.length === 6 && habit.ok(r) && new Set(r).size >= 4);
      for (let h = 1; h < 6; h++) assert.ok(R.neighbours(plan, r[h - 1]).includes(r[h]));
      const traps = m.scraps.map(({ torn, smudged }) => {
        assert.ok(torn.hour < smudged.hour && torn.rooms.length === 3 && smudged.rooms.length === 2);
        for (const x of [torn, smudged]) assert.equal(x.rooms.filter((y) => y === r[x.hour]).length, 1);
        for (const a of torn.rooms) assert.ok(smudged.rooms.some((b) => L.pairs.has(torn.hour + a + '|' + smudged.hour + b)));
        for (const b of smudged.rooms) assert.ok(torn.rooms.some((a) => L.pairs.has(torn.hour + a + '|' + smudged.hour + b)));
        const k = rng.chance(0.7) ? smudged : torn; return { hour: k.hour, room: rng.pick(k.rooms) };
      });
      const { watches, facts } = R.dealFacts(r, traps, rng), killers = R.killersOf(r, traps); kinds[killers.length]++;
      let x = 0; const loop = new Set(); do { loop.add(x); x = watches[x]; } while (x !== 0 && loop.size < 5); assert.equal(loop.size, 4);
      const seen = [0, 0, 0, 0, 0, 0];
      facts.forEach((f, seat) => { const hours = f.slice(1).map((y) => y.hour); assert.ok(f.length === 3 && hours[0] !== hours[1] && !hours.includes(traps[seat].hour)); hours.forEach((h) => seen[h]++); });
      for (let h = 1; h < 6; h++) assert.ok(seen[h] === 1 || seen[h] === 2);
      const all = facts.flat(), knownRoute = ['dining'], knownTraps = []; all.forEach((f) => { if (f.kind === 'route') knownRoute[f.hour] = f.room; else knownTraps[f.about] = f; });
      assert.deepEqual(R.killersOf(knownRoute, knownTraps), killers);
    }
  }
  const pc = kinds.map((k) => (100 * k) / n);
  t.diagnostic(`most retries ${worst}; one killer ${pc[1].toFixed(1)}%, two ${pc[2].toFixed(1)}%, natural causes ${pc[0].toFixed(1)}%`);
  assert.ok(pc[1] >= 76 && pc[1] <= 88 && pc[0] >= 6 && pc[0] <= 13 && pc[2] >= 4 && pc[2] <= 14 && kinds[3] === 0);
});

test('not obvious: one phone alone rarely proves the killer, and four true statements do so at most half the time', (t) => {
  const rng = makeRng({ s: 5 }), hit = [0, 0]; let n = 0;
  const certain = (L, scraps, facts) => {
    const traps = {}; facts.forEach((f) => { if (f.kind === 'trap') traps[f.about] = f; });
    if (SEATS.some((i) => !traps[i])) return false; // an unknown trap could always have been the earliest, or have missed
    const seen = new Set();
    for (const r of L.routes) if (['torn', 'smudged'].every((k) => scraps[k].rooms.includes(r[scraps[k].hour])) && facts.every((f) => f.kind !== 'route' || r[f.hour] === f.room)) seen.add(R.killersOf(r, SEATS.map((i) => traps[i])).join());
    return seen.size === 1;
  };
  for (let i = 0; i < 2500; i++) {
    const plan = rng.int(6), habit = rng.pick(R.HABITS).id, m = R.generate(plan, habit, rng), L = R.legal(plan, habit);
    const traps = m.scraps.map((x) => { const k = rng.chance(0.7) ? x.smudged : x.torn; return { hour: k.hour, room: rng.pick(k.rooms) }; }), { facts } = R.dealFacts(m.route, traps, rng), said = facts.map((f) => rng.pick(f));
    SEATS.forEach((me) => { const mine = [...facts[me], { kind: 'trap', about: me, ...traps[me] }]; n++; if (certain(L, m.scraps[me], mine)) hit[0]++; if (certain(L, m.scraps[me], [...mine, ...said])) hit[1]++; });
  }
  t.diagnostic(`certain alone ${((100 * hit[0]) / n).toFixed(1)}%, after four true statements ${((100 * hit[1]) / n).toFixed(1)}%`);
  assert.ok(hit[0] / n <= 0.1 && hit[1] / n <= 0.5);
});

// ---------- the worked example ----------
test('worked example, night 1: killer, threads, question and scores', () => {
  const g = secondRound(firstRound(example()).to('board', 'hold')), st = () => g.s.state;
  assert.deepEqual(st().threads.map((x) => [x.a, x.b, x.label]), [['r1s0', 'r1s1', 'TWO PLACES AT ONCE'], ['r1s0', 'r1s2', 'NO WAY THROUGH'], ['r2s0', 'r2s1', 'TWO DIFFERENT TRAPS']]);
  assert.equal(st().question.seat, 0); assert.equal(st().question.hour, H.midnight); assert.match(st().question.text, /Where was she at midnight, \{p0\}/);
  g.to('ballot'); g.ok(0, accuse(2)); g.ok(1, accuse(0)); g.ok(2, accuse(1)); g.ok(3, accuse(0));
  assert.equal(st().phase, 'replay'); assert.deepEqual(st().result.killers, [0]);
  assert.deepEqual(g.s.tableView().players.map((p) => p.score), [0, 0, 0, 0], 'no points before the replay is over');
  g.to('scores', 'ready'); assert.deepEqual(st().totals, [0, 3, -1, 3]); assert.deepEqual(st().lies, [2, 0, 0, 0]);
  assert.deepEqual(st().history[0].points, [0, 3, -1, 3]);
});
test('worked example, full game: Ana 9, Ben 6, Maya -1, Tom -1', () => {
  const b = (choice, seat = null) => ({ choice, seat }), A = (x) => b('accuse', x);
  const nights = [R.scoreNight([0], [A(2), A(0), A(1), A(0)], 1), R.scoreNight([2], [A(3), A(2), A(0), b('confess')], 2), R.scoreNight([0], [A(1), b('natural'), A(1), A(2)], 3)];
  assert.deepEqual(nights[1].map((x) => x.points), [-1, 3, 2, -2]);
  assert.deepEqual(SEATS.map((i) => nights.reduce((a, n) => a + n[i].points, 0)), [9, 6, -1, -1]);
});

// ---------- scoring and ties ----------
test('scoring: every line, two killers, and doubled losses', () => {
  const A = (seat) => ({ choice: 'accuse', seat }), N = { choice: 'natural', seat: null }, C = { choice: 'confess', seat: null }, X = { choice: 'none', seat: null };
  const pts = (killers, ballots, night = 2) => R.scoreNight(killers, ballots, night).map((x) => x.points), codes = (...a) => R.scoreNight(...a).map((x) => x.code);
  assert.deepEqual(pts([0], [N, N, X, A(3)]), [5, 0, 0, -1]);
  assert.deepEqual(pts([0], [A(1), A(0), N, C]), [2, 3, 0, -2]);
  assert.deepEqual(pts([0], [X, A(0), A(0), N]), [0, 3, 3, 0]);
  assert.deepEqual(pts([0], [C, A(0), A(0), A(0)]), [2, 3, 3, 3], 'a confession is worth 2 however many accuse');
  assert.deepEqual(pts([], [N, A(0), C, X]), [3, -1, -2, 0]);
  assert.deepEqual(pts([0, 1], [A(1), A(2), A(0), A(1)]), [2, 0, 3, 3], 'a killer accusing the other killer still counts against them');
  assert.deepEqual(pts([0], [X, N, A(1), C], 3), [10, 0, -2, -4]);
  assert.deepEqual(codes([0], [X, N, A(0), X], 1), ['hidOne', 'naturalWrong', 'caught', 'noVote']);
});
test('ties: fewest lies wins, equal lies share', () => {
  assert.deepEqual(R.standings([5, 5, 2, 5], [3, 1, 0, 2]), { winners: [1], tied: [0, 1, 3], tieBreak: 'lies' });
  assert.deepEqual(R.standings([5, 5, 2, 5], [2, 2, 0, 3]), { winners: [0, 1], tied: [0, 1, 3], tieBreak: 'lies' });
  assert.deepEqual(R.standings([4, 4, 4, 4], [2, 2, 2, 2]), { winners: SEATS, tied: SEATS, tieBreak: 'shared' });
  assert.deepEqual(R.standings([-2, -1, -5, -3], [0, 0, 0, 0]), { winners: [1], tied: [1], tieBreak: null });
  const end = { ...sit().s.state, phase: 'final', totals: [5, 5, 5, 1], lies: [2, 2, 2, 0] };
  assert.equal(game.over(end).headline, 'Ana, Ben and Maya share the mansion');
  assert.deepEqual(SEATS.map((i) => game.phone(end, i).final.place), [1, 1, 1, 4]);
  assert.equal(game.over({ ...end, lies: [2, 1, 2, 0] }).headline, 'Ben inherits the mansion');
});

// ---------- the board ----------
test('threads: each label, a claim impossible by itself, and the group banner', () => {
  const w1 = world(1, 'noCellar'), one = (w, ...pins) => R.findThreads(w, pins.map((x, i) => pin('p' + i, x.by ?? i, 1, x))).map((t) => [t.a, t.b, t.label]);
  assert.deepEqual(one(w1, at(3, 'library'), at(3, 'kitchen')), [['p0', 'p1', 'TWO PLACES AT ONCE']]);
  assert.deepEqual(one(w1, at(3, 'library'), at(4, 'kitchen')), [['p0', 'p1', 'NO WAY THROUGH']]);
  assert.deepEqual(one(world(1, 'neverBack'), at(2, 'library'), at(4, 'library')), [['p0', 'p1', 'NOT WITH THAT HABIT']]);
  assert.deepEqual(one(w1, { ...at(3, 'library'), by: 2 }, { ...at(3, 'kitchen'), by: 2 }), [['p0', 'p1', 'CHANGED THEIR STORY']]);
  const T = (about, room, hour, by) => ({ kind: 'trap', about, room, hour, by });
  assert.deepEqual(one(w1, T(3, 'library', 2, 0), T(3, 'library', 4, 1)), [['p0', 'p1', 'TWO DIFFERENT TRAPS']]);
  assert.deepEqual(one(w1, T(3, 'library', 2, 0), T(3, 'gallery', 2, 0)), [['p0', 'p1', 'CHANGED THEIR STORY']]);
  assert.deepEqual(one(w1, T(3, 'library', 2, 0), T(3, 'library', 2, 1), at(2, 'bedroom'), at(2, 'bedroom')), [], 'agreeing never makes a thread');
  assert.deepEqual(one(w1, at(3, 'cellar')), [['p0', null, 'NOT WITH THAT HABIT']]);
  assert.deepEqual(one(w1, at(1, 'bedroom')), [['p0', null, 'NO WAY THROUGH']]);
  assert.deepEqual(one(w1, at(1, 'bedroom'), at(2, 'kitchen')), [['p0', null, 'NO WAY THROUGH']], 'only one thread for an impossible claim');
  assert.deepEqual(one(w1, at(1, 'bedroom'), at(1, 'library')), [['p0', null, 'NO WAY THROUGH'], ['p0', 'p1', 'TWO PLACES AT ONCE']]);
  let found = null; // three claims, each pair possible, all three not
  for (const [plan, habit] of [[1, 'pudding'], [1, 'library'], [2, 'kitchen'], [6, 'pudding']]) { const w = world(plan, habit), rs = R.ROOM_IDS;
    for (const a of rs) for (const b of rs) for (const c of rs) { const pins = [at(1, a), at(3, b), at(5, c)].map((x, i) => pin('p' + i, i, 1, x)), th = R.findThreads(w, pins); if (!found && !th.length && R.groupClash(w, pins, th)) found = [w, pins]; } }
  assert.ok(found, 'the banner can happen'); assert.equal(R.groupClash(found[0], found[1].slice(0, 2), []), false);
});
test('true statements never contradict each other', () => {
  const rng = makeRng({ s: 8 });
  for (let i = 0; i < 600; i++) {
    const plan = rng.int(6), habit = rng.pick(R.HABITS).id, m = R.generate(plan, habit, rng), traps = m.scraps.map((x) => ({ hour: x.torn.hour, room: x.torn.rooms[0] })), all = R.dealFacts(m.route, traps, rng).facts.flatMap((f, seat) => f.map((x, k) => pin(`${seat}.${k}`, seat, 1, x))), s = { plan, habit };
    const th = R.findThreads(s, all); assert.deepEqual(th, []); assert.equal(R.groupClash(s, all, th), false); assert.ok(R.trail(s, all).every((l) => l.kind !== 'broken'));
  }
});
test('claimed walk: doors, gaps and broken links from the 9pm Dining Hall', () => {
  const g = firstRound(example()).to('board', 'hold');
  assert.deepEqual(g.s.tableView().board.trail.map((l) => [l.from.room, l.from.hour, l.to.room, l.to.hour, l.kind]), [['dining', 0, 'library', 1, 'door'], ['library', 1, 'library', 3, 'gap'], ['library', 1, 'dining', 3, 'gap'], ['library', 3, 'kitchen', 4, 'broken'], ['dining', 3, 'kitchen', 4, 'door']]);
});
test('question: silence first, then most threads, then whoever has been asked least', () => {
  const base = { ...world(1, 'noCellar'), night: 1, victims: ['prudence'], asked: [0, 0, 0, 0] }, rng = makeRng({ s: 1 }), pins = (list) => list.map((x, i) => pin(`r1s${i}`, i, 1, x));
  const ask = (list, asked = [0, 0, 0, 0]) => { const p = pins(list); return R.chooseQuestion({ ...base, asked, pins: p, threads: R.findThreads(base, p) }, rng); };
  const q = ask([at(1, 'library'), at(2, 'bedroom'), { kind: 'none' }, at(2, 'library')]); assert.equal(q.seat, 2); assert.equal(q.kind, 'quiet'); assert.equal(q.hour, 3);
  const calm = ask([at(1, 'library'), at(2, 'bedroom'), at(2, 'bedroom'), at(1, 'library')], [1, 1, 0, 1]); assert.deepEqual([calm.seat, calm.kind, calm.hour], [2, 'calm', 3]);
  const tr = ask([{ kind: 'trap', about: 0, room: 'library', hour: 1 }, { kind: 'trap', about: 0, room: 'gallery', hour: 2 }, at(1, 'library'), at(1, 'library')], [0, 1, 0, 0]); assert.equal(tr.text, 'Tell us again about your trap, {p0}.');
});

// ---------- the replay ----------
const REPLAYS = {
  kill: [['justMissed', 'kill', 'tooLate'], [0], [[3, 'dining'], [4, 'kitchen'], [2, 'library'], [5, 'bedroom']]],
  joint: [['nowhere', 'kill'], [0, 1], [[1, 'library'], [1, 'library'], [1, 'gallery'], [1, 'gallery']]],
  natural: [['tooEarly', 'nowhere', 'nowhere', 'nowhere'], [], [[1, 'cellar'], [2, 'gallery'], [3, 'gallery'], [5, 'gallery']]],
};
for (const [name, [results, killers, traps]] of Object.entries(REPLAYS)) test('replay: ' + name, () => {
  const s = { ...sit().s.state, plan: 0, habit: 'noObservatory', night: 1, victims: ['prudence', 'barnaby', 'reggie'], devices: ['moose', 'rug', 'piano', 'cannon'], route: ['dining', 'library', 'cellar', 'dining', 'kitchen', 'conservatory'],
    traps: traps.map(([hour, room]) => ({ hour, room })), pins: name === 'joint' ? [] : [0, 1, 2, 3, 0, 1, 2, 3].map((seat, i) => pin('r' + i, seat, i < 4 ? 1 : 2, at(1, i ? 'library' : 'cellar'))) };
  const beats = R.makeBeats(s), types = beats.map((b) => b.type), shown = beats.filter((b) => b.type === 'trap' || b.type === 'kill').map((b) => b.result || 'kill');
  if (name === 'kill') assert.deepEqual(shown, ['justMissed', 'kill', 'tooLate', 'nowhere']); else assert.deepEqual(shown, results);
  if (killers.length) { const k = types.indexOf('kill'); assert.deepEqual(types.slice(k - 1, k + 3), ['freeze', 'kill', 'rise', 'point']); assert.deepEqual(beats[k + 2].seats, killers); assert.equal(beats[k + 2].caption, name === 'joint' ? 'A JOINT EFFORT: {p0} and {p1}.' : '{p0} GOT HER!'); }
  else { assert.ok(types.includes('natural') && !types.includes('kill')); assert.match(beats.find((b) => b.type === 'natural').caption, /laughs herself quietly/); }
  assert.deepEqual(types.slice(0, 2), ['ballots', 'dark']); assert.equal(types.filter((x) => x === 'walk').length, 5); assert.equal(types.filter((x) => x === 'stamp').length, s.pins.length);
  if (s.pins.length) assert.deepEqual(beats.filter((b) => b.type === 'stamp').map((b) => b.verdict), ['LIE', ...Array(7).fill('TRUE')]);
  const secs = beats.reduce((a, b) => a + b.ms, 0) / 1000; assert.ok(secs >= 45 && secs <= 85, secs + ' seconds');
});
test('replay tells the table only what has been shown so far', () => {
  const g = secondRound(firstRound(example())).to('ballot'); SEATS.forEach((i) => g.ok(i, i === 0 ? NATURAL : accuse(0)));
  while (g.s.state.phase === 'replay') {
    const v = g.s.tableView().replay, type = v.beat.type, after = g.s.state.beats.slice(0, g.s.state.beat + 1).map((b) => b.type);
    assert.equal(v.walked.length, 1 + after.filter((x) => x === 'walk').length); assert.equal(v.killers !== null, after.includes('point')); assert.equal(v.route !== null, after.includes('truth'));
    assert.equal(g.s.tableView().history.length, 0); assert.ok(!('killers' in g.s.phoneView(1)) && g.s.phoneView(1).result === null); assert.equal(g.s.state.step, type); g.tick();
  }
});

// ---------- limits, notes, timeouts ----------
test('night 1: no confessing and no sealed notes; both from night 2', () => {
  const g = sit(4).to('argue'); assert.equal(g.s.phoneView(0).canNote, false); g.no(0, { type: 'note', fact: 0, to: 1 });
  g.to('ballot'); assert.ok(!g.s.phoneView(0).ballotOptions.some((o) => o.choice === 'confess')); g.no(0, CONFESS); g.ok(0, NATURAL); g.no(0, accuse(1));
  g.toNight(2).to('argue'); assert.equal(g.s.phoneView(0).canNote, true); g.ok(0, { type: 'note', fact: 0, to: 1 });
  g.to('ballot'); assert.ok(g.s.phoneView(0).ballotOptions.some((o) => o.choice === 'confess' && o.right === 2)); g.ok(0, CONFESS);
  g.toNight(3).to('ballot'); assert.deepEqual(g.s.phoneView(0).ballotOptions.map((o) => [o.right, o.wrong]), [[6, -2], [6, -2], [6, -2], [6, 0], [4, -4]]); assert.deepEqual(g.s.phoneView(0).ifKiller, { nobody: 10, one: 4, more: 0 });
});
test('sealed notes: own morning facts only, once a night, to one rival, and names only on the table', () => {
  const g = sit(9).toNight(2).to('morning'); g.no(0, { type: 'note', fact: 0, to: 1 }); g.to('argue');
  for (const bad of [{ fact: 3, to: 1 }, { fact: -1, to: 1 }, { fact: 0.5, to: 1 }, { fact: '0', to: 1 }, { fact: 0, to: 0 }, { fact: 0, to: 4 }, { fact: 0 }]) g.no(0, { type: 'note', ...bad });
  g.s.takeEvents(); const saved = clone(g.s.save()), sent = [0, 1].map((fact) => { const x = sit(0, clone(saved)); x.ok(0, { type: 'note', fact, to: 2 }); return x; });
  assert.deepEqual(sent[0].s.tableView(), sent[1].s.tableView()); assert.deepEqual(sent[0].s.takeEvents(), sent[1].s.takeEvents());
  for (const i of [1, 3]) assert.deepEqual(sent[0].s.phoneView(i), sent[1].s.phoneView(i));
  const x = sent[1], fact = x.s.state.facts[0][1]; assert.deepEqual(x.s.tableView().notes, [{ from: 0, to: 2, round: 1 }]);
  x.no(0, { type: 'note', fact: 2, to: 1 }); x.no(1, { type: 'openNote', from: 0 }); assert.equal(x.s.phoneView(2).notes[0].opened, false); x.ok(2, { type: 'openNote', from: 0 });
  const row = x.s.phoneView(2).diary[fact.hour]; assert.deepEqual([row.status, row.rooms], ['certain', [fact.room]]);
});
test('nobody touches a phone: the game still reaches the end with automatic traps and silent pins', () => {
  const g = sit(6); let n = 0; while (!g.s.result) { g.tick(); assert.ok(++n < 2000); if (g.s.state.phase === 'morning') SEATS.forEach((i) => { const v = g.s.phoneView(i); assert.ok(v.dithered && v.trap.hour === v.scraps.smudged.hour && v.scraps.smudged.rooms.includes(v.trap.room)); }); if (g.s.state.phase === 'question') assert.equal(g.s.state.question.kind, 'quiet'); }
  assert.ok(g.now() / 60000 < 32, 'even the slowest game ends in time'); assert.deepEqual(g.s.state.lies, [6, 6, 6, 6], 'saying nothing counts as a lie');
});
test('late defaults: an aimed trap is used, an unconfirmed statement or ballot is not', () => {
  const g = sit(7).to('setTrap'), t = g.s.phoneView(1).scraps.torn, table = g.s.tableView(); g.ok(1, { type: 'aim', hour: t.hour, room: t.rooms[2] }); assert.deepEqual(g.s.tableView(), table);
  g.no(1, { type: 'aim', hour: 0, room: 'dining' }); g.no(1, trap(t.hour, 'nowhere')); g.to('morning'); assert.deepEqual(g.s.phoneView(1).trap, { hour: t.hour, room: t.rooms[2] });
  g.to('board'); assert.equal(g.s.tableView().board.pins[1].text, '{p1} says nothing. Loudly.'); g.to('replay'); assert.equal(g.s.tableView().replay.ballots[1].choice, 'none');
});
test('ready buttons: undo works, all four end the talk, more time works once', () => {
  const g = sit(2).to('argue'), left = g.s.timeLeft(); g.ok(-1, { type: 'moreTime' }); assert.equal(g.s.timeLeft(), left + 30000); g.no(-1, { type: 'moreTime' }); g.no(0, { type: 'moreTime' });
  g.ok(0, { type: 'ready', on: true }); assert.deepEqual(g.s.tableView().waiting, [1, 2, 3]); g.ok(0, { type: 'ready', on: false }); [1, 2, 3].forEach((i) => g.ok(i, { type: 'ready', on: true })); assert.equal(g.s.state.phase, 'argue');
  g.ok(0, { type: 'ready', on: true }); assert.equal(g.s.state.phase, 'testimony'); assert.equal(g.s.state.round, 2);
  const h = sit(2); SEATS.forEach((i) => h.ok(i, { type: 'ready', on: true })); assert.equal(h.s.state.phase, 'nightIntro');
});

// ---------- secrecy ----------
test('secrecy: another choice by one player changes nothing for anyone else until the reveal', () => {
  const pair = (g) => { g.s.takeEvents(); const saved = clone(g.s.save()); return [0, 1].map(() => sit(0, clone(saved))); };
  const same = ([a, b], msg) => { assert.deepEqual(a.s.tableView(), b.s.tableView(), msg + ': table'); [1, 2, 3].forEach((i) => assert.deepEqual(a.s.phoneView(i), b.s.phoneView(i), msg + ': phone ' + i)); assert.deepEqual(a.s.takeEvents(), b.s.takeEvents(), msg + ': events'); };
  const g = sit(21).to('setTrap'), two = pair(g), sc = g.s.phoneView(0).scraps;
  two[0].ok(0, trap(sc.torn.hour, sc.torn.rooms[0])); two[1].ok(0, trap(sc.smudged.hour, sc.smudged.rooms[1])); same(two, 'trap');
  g.to('testimony'); const st = pair(g); st[0].ok(0, route(2, 'cellar')); st[1].ok(0, trapOf(1, 'gallery', 4)); same(st, 'statement'); [1, 2].forEach((i) => st.forEach((x) => x.ok(i, route(1, 'library')))); same(st, 'three statements');
  st.forEach((x) => x.ok(3, route(1, 'library'))); assert.notDeepEqual(st[0].s.tableView(), st[1].s.tableView(), 'then the cards flip');
  g.toNight(2).to('ballot'); const bl = pair(g); bl[0].ok(0, accuse(1)); bl[1].ok(0, CONFESS); same(bl, 'ballot');
});
test('secrecy: the table and rival phones do not depend on hidden state in any phase before the replay', () => {
  const g = sit(31), rng = makeRng({ s: 4 }), seen = new Set();
  for (let k = 0; k < 3000 && !g.s.result; k++) {
    const s = g.s.state, id = s.phase + s.step + s.round; seen.add(s.phase);
    if (['setTrap', 'morning', 'testimony', 'board', 'question', 'argue', 'ballot'].includes(s.phase)) {
      const x = clone(s); x.route = x.route.map(() => 'attic'); x.watches = [9, 9, 9, 9]; x.devices[0] = 'rug';
      x.scraps[0] = { torn: { hour: 9, rooms: ['attic'] }, smudged: { hour: 9, rooms: ['attic'] } }; x.dithered[0] = !x.dithered[0]; x.aims[0] = { hour: 9, room: 'attic' };
      if (x.traps[0]) x.traps[0] = { hour: 4, room: 'attic' }; if (x.drafts[0]) x.drafts[0] = { kind: 'route', hour: 5, room: 'cellar' }; if (x.ballots[0]) x.ballots[0] = { choice: 'natural', seat: null };
      if (x.facts[0] && !x.notes.some((n) => n.from === 0)) x.facts[0] = x.facts[0].map(() => ({ kind: 'route', hour: 1, room: 'cellar' }));
      assert.deepEqual(clone(game.table(x)), clone(game.table(s)), id); [1, 2, 3].forEach((i) => assert.deepEqual(clone(game.phone(x, i)), clone(game.phone(s, i)), id));
    }
    const w = game.table(s).waiting; if (w.length) { const i = rng.pick(w); g.s.act(i, game.bot(g.s.phoneView(i), i, rng)); } else g.tick();
  }
  assert.ok(g.s.result && seen.has('ballot') && seen.has('replay'));
});
test('a phone that comes back sees the same facts and its locked choice', () => {
  const g = example().to('testimony'); g.ok(0, route(3, 'library')); const before = g.s.phoneView(0), back = sit(0, clone(g.s.save()));
  assert.deepEqual(back.s.phoneView(0), before); assert.equal(before.locked, true); assert.equal(before.statement.text, 'At midnight she was in the Library.'); assert.equal(before.facts.length, 3);
  assert.equal(before.trapLine, 'Your trap: Dining Hall, midnight. You are the killer if she was there then and no earlier trap caught her.');
});
// ---------- final review ----------
test('end of game: a comma in a name, a tie that is only narrowed, and losers of a shared win', () => {
  const end = { ...sit().s.state, phase: 'final', names: ['Ana, Queen', 'Ben', 'Maya', 'Tom'], totals: [9, 5, 5, 1], lies: [0, 2, 2, 0] };
  assert.equal(game.over(end).headline, 'Ana, Queen inherits the mansion');
  const tie = { ...end, totals: [5, 5, 5, 0], lies: [1, 1, 2, 0] }; assert.equal(game.over(tie).headline, 'Ana, Queen and Ben share the mansion'); assert.match(game.over(tie).detail, /narrowed/);
  assert.match(game.over({ ...tie, lies: [1, 2, 3, 0] }).detail, /settled by who told fewer lies/); assert.deepEqual(SEATS.map((i) => game.phone(tie, i).final.shared), [true, true, false, false]);
});
test('secrecy: pointing at a room, and dithering, show on no other screen, not even through the clock', () => {
  const g = sit(41).to('setTrap'), saved = clone(g.s.save()), [a, b] = [0, 1].map(() => sit(0, clone(saved))), sc = g.s.phoneView(0).scraps;
  a.ok(0, { type: 'aim', hour: sc.torn.hour, room: sc.torn.rooms[0] }); assert.deepEqual(a.s.takeEvents(), []);
  const others = (x) => [x.s.tableView(), x.s.timerView().name, x.s.timerView().dur, x.s.timeLeft(), ...[1, 2, 3].map((i) => x.s.phoneView(i))]; assert.deepEqual(others(a), others(b));
  b.ok(0, trap(sc.torn.hour, sc.torn.rooms[0])); a.to('morning'); assert.equal(a.s.phoneView(0).dithered, true); const s = clone(a.s.state), x = { ...clone(s), dithered: [false, ...s.dithered.slice(1)], pointed: [false, ...s.pointed.slice(1)] };
  assert.deepEqual([game.table(x), ...[1, 2, 3].map((i) => game.phone(x, i))], [game.table(s), ...[1, 2, 3].map((i) => game.phone(s, i))]); assert.notDeepEqual(game.phone(x, 0), game.phone(s, 0));
});
test('secrecy: a phone shows its points only after the table has counted everybody', () => {
  const g = secondRound(firstRound(example())).to('ballot'); g.ok(0, accuse(2)); g.ok(1, accuse(0)); g.ok(2, accuse(1)); g.ok(3, accuse(0)); g.to('scores', 'count');
  while (g.s.state.step === 'count') { SEATS.forEach((i) => { const v = g.s.phoneView(i); assert.equal(v.score, 0); assert.equal(v.result, null); assert.equal(v.trap, null); }); assert.equal(g.s.tableView().scores.lines.length, g.s.state.counted); assert.deepEqual(g.s.tableView().history, []); g.tick(); }
  assert.deepEqual(SEATS.map((i) => g.s.phoneView(i).score), [0, 3, -1, 3]);
});
test('secrecy: an opened note changes only its reader, and nobody else learns that it was opened', () => {
  const g = sit(9).toNight(2).to('argue'); g.ok(0, { type: 'note', fact: 1, to: 2 }); g.s.takeEvents(); const see = () => [g.s.tableView(), ...[0, 1, 3].map((i) => g.s.phoneView(i))], before = see();
  g.ok(2, { type: 'openNote', from: 0 }); assert.deepEqual(see(), before); assert.deepEqual(g.s.takeEvents(), []);
});
test('never stuck: one silent phone in any seat, or everybody at once, still reaches the end', () => {
  for (const silent of [0, 1, 2, 3, null]) {
    const g = sit(50 + (silent || 0)), rng = makeRng({ s: 3 }); let n = 0;
    while (!g.s.result) {
      assert.ok(++n < 3000, 'stuck in ' + g.s.state.phase); const w = g.s.tableView().waiting.filter((i) => i !== silent);
      assert.ok(g.s.timerInfo, 'a timer runs in ' + g.s.state.phase); if (w.length) g.ok(w[0], game.bot(g.s.phoneView(w[0]), w[0], rng)); else g.tick();
    }
    assert.equal(g.s.state.history.length, 3);
  }
});
// ---------- the price of lying, and the words on the screens (drawn on a pretend page, audit/paper.js) ----------
test('framing: a false trap that gets an innocent blamed by somebody else costs 1, once a night, doubled on night 3', () => {
  const A = (seat) => ({ choice: 'accuse', seat }), N = { choice: 'natural', seat: null }, line = (l) => [l.base, l.fine, l.points];
  assert.deepEqual(R.scoreNight([0], [N, A(2), A(0), A(2)], 1, [[], [2], [], []]).map(line), [[2, 0, 2], [-1, -1, -2], [3, 0, 3], [-1, 0, -1]]);
  assert.deepEqual(R.scoreNight([0], [N, N, N, N], 3, [[1, 2], [], [], []]).map(line)[0], [5, -1, 8], 'two innocents still cost 1');
  const play = (votes) => { const g = firstRound(example()); while (!(g.s.state.phase === 'testimony' && g.s.state.round === 2)) g.tick(); // Ana (the killer) pins Ben's trap where she knows he was
    g.ok(0, trapOf(1, 'dining', 3)); g.to('ballot'); votes.forEach((v, i) => g.ok(i, v)); g.to('scores', 'ready'); return g; };
  let g = play([accuse(1), accuse(0), NATURAL, accuse(1)]); assert.deepEqual(g.s.state.totals, [1, 3, 0, -1]); assert.deepEqual(g.s.phoneView(0).result.framed, [1]);
  g = play([accuse(1), accuse(0), NATURAL, NATURAL]); assert.deepEqual(g.s.state.totals, [2, 3, 0, 0], 'nobody else fell for it, so it is free');
});
test('a rival known to have my own trap: naming them can never pay, so the button does not promise it', () => {
  const g = example(), st = g.s.state; st.traps[1] = { ...st.traps[0] }; st.facts[0][0] = { kind: 'trap', about: 1, ...st.traps[1] }; g.to('ballot');
  assert.deepEqual(g.s.phoneView(0).ballotOptions.filter((o) => o.choice === 'accuse').map((o) => [o.seat, o.right, o.wrong, o.same]), [[1, 0, -1, true], [2, 3, -1, false], [3, 3, -1, false]]);
  assert.deepEqual(R.scoreNight([0, 1], [accuse(1), NATURAL, NATURAL, NATURAL], 1)[0].points, 5, 'the vote itself earned nothing'); assert.ok(g.s.phoneView(1).ballotOptions.every((o) => !o.same), 'Ben does not know Ana\'s trap');
});
const SHAPED = PLAYERS.map((p, i) => ({ ...p, color: '#aa3322', shape: ['circle', 'square', 'triangle', 'diamond'][i] }));
const pages = async (height) => require('./audit/paper').open(SHAPED, height);
test('screens: a sealed note left unopened offers no dead button during the replay', async () => {
  const paper = await pages(), g = sit(9).toNight(2).to('argue'); g.ok(0, { type: 'note', fact: 1, to: 2 });
  const see = () => { const p = paper.phone(g.s.phoneView(2), 2), out = [p.buttons.join('|'), p.text]; p.close(); return out; };
  assert.match(see()[0], /Open it/); g.to('ballot'); assert.match(see()[0], /Open it/); g.to('replay'); const [buttons, text] = see();
  assert.equal(g.s.phoneView(2).notes[0].opened, false); g.no(2, { type: 'openNote', from: 0 }); assert.equal(buttons, ''); assert.doesNotMatch(text, /Open it|sealed note/);
});
test('screens: the rules that surprise people are said before they matter', async () => {
  for (const height of [640, 844]) {
    const paper = await pages(height), words = (view, seat) => { const p = seat == null ? paper.table(view) : paper.phone(view, seat), t = p.text; p.close(); return t; }, g = example();
    const early = words(sit(3).to('setTrap').s.phoneView(0), 0); assert.match(early, /earliest trap wins/); assert.doesNotMatch(early, /better bet|You want to be/);
    g.s.state.traps[1] = { ...g.s.state.traps[0] }; g.s.state.facts[0][0] = { kind: 'trap', about: 1, ...g.s.state.traps[1] };
    firstRound(g); while (!(g.s.state.phase === 'testimony' && g.s.state.round === 2)) g.tick(); assert.match(words(g.s.tableView()), /A false trap on an innocent costs you 1, if someone else blames them/);
    const p = paper.phone(g.s.phoneView(3), 3); p.tap('Whose trap'); assert.match(p.text, /A lie about your own trap costs no points/); p.tap('Maya'); assert.match(p.text, /If this is false, Maya is innocent and someone else blames them, you lose 1/); p.tap('Kitchen'); p.tap('2am'); p.tap('Pin it up');
    assert.deepEqual(p.acts, [{ type: 'testify', kind: 'trap', hour: 5, room: 'kitchen', about: 2 }]); p.close(); g.ok(3, p.acts[0]); g.to('ballot');
    assert.match(words(g.s.tableView()), /same room, same hour\? Then both did it/); assert.match(words(g.s.phoneView(0), 0), /Ben Same trap as yours 0 right −1 wrong.*If it was you, blaming others earns nothing/);
    g.ok(0, accuse(1)); g.ok(1, accuse(2)); g.ok(2, accuse(0)); g.ok(3, NATURAL); g.to('scores', 'ready'); assert.deepEqual(g.s.state.totals, [2, 2, 3, -1]);
    assert.match(words(g.s.phoneView(0), 0), /Ben did it too, but a killer's own vote earns nothing/); assert.match(words(g.s.phoneView(3), 3), /Your false trap got Maya blamed: −1/); assert.match(words(g.s.tableView()), /Framed ?: ?0 − 1 = −1/);
    const t = paper.table(g.s.tableView()); assert.ok(t.root.querySelectorAll('div.p').some((e) => e.style.top === '466px' && e.style.whiteSpace === 'nowrap' && /Framed/.test(e.read)), 'the sum stays on one line, even with two framed rivals'); t.close();
  }
});
test('screens: a tie is explained the same way by the table and by the result bar', async () => {
  const paper = await pages(), g = sit(6); while (!g.s.result) g.tick(); const end = { ...g.s.state, totals: [5, 5, 5, 0], lies: [1, 2, 3, 0] }, show = (s) => { const t = paper.table(clone(game.table(s))), text = t.text; t.close(); return text; };
  assert.match(show(end), /A tie\. Fewer lies wins/); assert.match(show({ ...end, lies: [1, 1, 3, 0] }), /narrowed by who told fewer lies/);
});
test('screens: a room with five claimed hours keeps its hour labels large', async () => {
  const paper = await pages(), g = sit(5).to('testimony'); [1, 2, 3, 4].forEach((hour, i) => g.ok(i, route(hour, 'library'))); while (!(g.s.state.phase === 'testimony' && g.s.state.round === 2)) g.tick(); [5, 1, 2, 3].forEach((hour, i) => g.ok(i, route(hour, 'library'))); g.to('argue');
  const t = paper.table(g.s.tableView()), marks = t.root.querySelectorAll('.spot').filter((e) => !/9pm/.test(e.textContent)); assert.equal(marks.length, 5);
  const at = marks.map((e) => ({ x: Number(/translate\(([\d.]+)px/.exec(e.style.transform)[1]), k: Number(/scale\(([\d.]+)\)/.exec(e.style.transform)[1]), low: e.set.has('low'), w: parseFloat(e.querySelector('.tagh').style.width), grow: Number(e.style['--grow']) })); t.close();
  assert.ok(at.every((m) => m.k * m.grow * 19 > 17), 'at least 17px, where 12px was usual before'); for (const a of at) for (const b of at) if (a !== b && a.low === b.low) assert.ok(Math.abs(a.x - b.x) >= (a.w * a.k * a.grow + b.w * b.k * b.grow) / 2 - 5, 'labels at one height do not overlap');
});
test('screens: earlier fixes stay fixed: reading aloud, whom you blamed, a room twice running, nobody told, older threads fade', async () => {
  const paper = await pages(), words = (view, seat) => { const p = seat == null ? paper.table(view) : paper.phone(view, seat), t = p.text; p.close(); return t; }, g = example();
  assert.ok(R.MS.flip >= 9000, 'four statements take about 9 seconds to read out'); g.to('morning'); assert.match(words(g.s.tableView()) + words(g.s.phoneView(0), 0), /Nobody has been told who did it.*Nobody has been told who did it/);
  g.to('testimony'); assert.match(words(g.s.phoneView(0), 0), /Tell the truth.*My trap: Dining Hall, midnight/, 'your own trap is among the true things to say');
  g.ok(0, route(3, 'library')); g.ok(1, route(4, 'library')); g.ok(2, route(1, 'observatory')); g.ok(3, trapOf(0, 'dining', 3)); assert.equal(g.s.state.step, 'flip');
  assert.match(words(g.s.phoneView(3), 3), /Read yours out loud.*trap: Dining Hall, midnight/, 'the last to pin sees the words to read');
  g.to('board', 'threads'); while (g.s.state.shown < g.s.state.threads.length) g.tick(); const n = g.s.state.threads.length, t = paper.table(g.s.tableView()); assert.ok(n > 1); assert.equal(t.root.querySelectorAll('.older').length, n - 1); t.close(); g.to('argue'); const all = paper.table(g.s.tableView()); assert.equal(all.root.querySelectorAll('.older').length, 0); all.close();
  const two = g.s.tableView().board.threads.findIndex((x) => [x.a, x.b].join() === 'r1s0,r1s1'); assert.ok(two >= 0); const view = g.s.tableView(); assert.match(words({ ...view, phase: 'board', step: 'threads', board: { ...view.board, threads: view.board.threads.slice(0, two + 1) } }), /One door every hour\. Nobody can stay in a room/);
  g.to('ballot'); [accuse(2), accuse(2), NATURAL, accuse(0)].forEach((b, i) => g.ok(i, b)); g.to('scores', 'ready'); assert.match(words(g.s.phoneView(1), 1), /You blamed Maya\. It was Ana/); assert.match(words(g.s.phoneView(3), 3), /You blamed Ana\. Correct/);
});
test('screens: both draw every phase of a whole game without an error, and never show an undefined', async () => {
  const paper = await pages(), g = sit(12), rng = makeRng({ s: 12 }), seen = new Set(), check = (p, id) => { assert.doesNotMatch(p.text, /undefined|null|NaN|\{p\d\}/, id); p.close(); };
  while (true) { const v = g.s.tableView(), id = [v.night, v.phase, v.step, v.round].join(); if (!seen.has(id)) { seen.add(id); check(paper.table(v), id); SEATS.forEach((i) => check(paper.phone(g.s.phoneView(i), i), id + ' phone ' + i)); }
    if (g.s.result) break; const w = v.waiting; if (w.length) { const i = rng.pick(w); g.s.act(i, game.bot(g.s.phoneView(i), i, rng)); } else g.tick(); }
});
test('the rules people read first name the price of framing, the tie rule, two killers and the ghost', () => {
  const { howToPlay } = require('./meta.json'), all = howToPlay.join(' '); assert.ok(howToPlay.length >= 4 && howToPlay.length <= 7);
  for (const need of [/false trap/, /fewer lies/, /both did it/i, /ghost/, /If it was you, blaming others earns nothing/, /2 if you confess \(from night 2\)/]) assert.match(all, need);
});
test('VIEWS.md names every phase, field, action and event the game really uses', () => {
  const doc = require('fs').readFileSync(require('path').join(__dirname, 'VIEWS.md'), 'utf8'), words = new Set(), events = new Set(), rng = makeRng({ s: 77 });
  const keys = (v) => { if (Array.isArray(v)) v.forEach(keys); else if (v && typeof v === 'object') for (const k in v) { words.add(k); keys(v[k]); } };
  for (let seed = 1; seed < 9; seed++) { const g = sit(seed); while (!g.s.result) {
    const t = g.s.tableView(), w = t.waiting; words.add(t.phase); if (t.step) words.add(t.step); keys(t); SEATS.forEach((i) => keys(g.s.phoneView(i))); g.s.takeEvents().forEach((e) => { events.add(e.name); keys(e.data); });
    if (w.length) { const i = rng.pick(w), a = game.bot(g.s.phoneView(i), i, rng); words.add(a.type); g.s.act(i, a); } else g.tick(); } }
  const missing = [...words].filter((x) => !new RegExp('\\b' + x + '\\b').test(doc)), silent = [...events].filter((x) => !doc.includes('| `' + x + '`'));
  assert.deepEqual([missing, silent], [[], []]);
});
