'use strict';
// node --test games/half-a-horse/test.js      (BALANCE=10000 runs the full balance test from the spec)
const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game.js');
const { Session, makeRng, clone } = require('../../lib/session');
const { CONFIG: C, BEASTS, TWISTS } = game;
const SEATS = [0, 1, 2, 3], [A, B, CC, D] = SEATS; // CC is seat C, Cleo (C is the settings)
const PLAYERS = ['Ana', 'Ben', 'Cleo', 'Dan'].map((name, seat) => ({ seat, name, color: '#000', shape: 'circle', bot: true }));

// ---------- a tiny stage: the game with a hand-cranked timer and coins we can fix ----------
function stage(seed = 1) {
  const st = { events: [], timer: null, coins: [] }, base = makeRng({ s: seed });
  const rng = { ...base, chance: (p) => (st.coins.length ? st.coins.shift() : base.chance(p)) };
  st.ctx = { players: PLAYERS, rng, timer: (ms, name) => { assert.ok(ms > 0); st.timer = { ms, name }; }, clearTimer: () => { st.timer = null; }, timeLeft: () => (st.timer ? st.timer.ms : null), emit: (name, data) => st.events.push({ name, data: data === undefined ? null : clone(data) }) };
  st.s = game.init(st.ctx);
  st.act = (seat, a) => { const before = JSON.stringify(st.s), r = game.action(st.s, seat, a, st.ctx); if (typeof r === 'string') assert.equal(JSON.stringify(st.s), before, 'a refusal must not change anything'); return r; };
  st.ok = (seat, a) => assert.equal(st.act(seat, a), undefined, JSON.stringify(a));
  st.no = (seat, a) => assert.equal(typeof st.act(seat, a), 'string', 'should be refused: ' + JSON.stringify(a));
  st.tick = () => { const t = st.timer; assert.ok(t, 'no timer in ' + st.s.phase); st.timer = null; game.timeout(st.s, t.name, st.ctx); return t.ms; };
  st.until = (phase) => { let ms = 0, n = 0; while (st.s.phase !== phase) { assert.ok(++n < 60, `never reached ${phase}, stuck in ${st.s.phase}`); ms += st.tick(); } return ms; };
  st.table = () => clone(game.table(st.s)); st.phone = (i) => clone(game.phone(st.s, i));
  return st;
}
const OWN = { horse: [A, B], camel: [A, CC], cow: [A, D], ostrich: [B, CC], crocodile: [B, D], moose: [CC, D] };
function fixed(seams = [7, 5, 6, 6, 4, 5], twists = {}, seed = 1) { // the ownership used in the spec's full game
  const st = stage(seed);
  st.s.beasts = BEASTS.map((b, i) => ({ owners: OWN[b].slice(), seam: seams[i], fame: 0 }));
  st.s.players.forEach((p, i) => { p.patron = BEASTS.indexOf(['crocodile', 'moose', 'horse', 'ostrich'][i]); });
  st.s.twists = [null, null, null, null, null, null, null, null].map((_, i) => twists[i + 1] || null);
  SEATS.forEach((i) => st.ok(i, { type: 'gotIt' }));
  return st;
}
function notes(st, list) { st.until('notes'); SEATS.forEach((i) => { const b = (list && list[i]) || BEASTS.find((x, k) => OWN[x].includes(i) && !st.s.mending.includes(k)); st.ok(i, { type: 'sendNote', beast: b, iTake: 2, youTake: 2 }); }); assert.equal(st.s.phase, 'orders'); }
// orders: [[beast, strut, tomato], x4]; coins: seat that takes the head when struts are equal
function scene(st, orders, coins = []) {
  notes(st);
  st.coins = coins.slice();
  SEATS.forEach((i) => st.ok(i, { type: 'lockOrder', beast: orders[i][0], strut: orders[i][1], tomato: orders[i][2] || null }));
  assert.equal(st.s.phase, 'curtain'); assert.equal(st.coins.length, 0, 'every coin was tossed');
  const ms = st.until('tally'); return { gained: st.s.last.gains.map((g) => g.gained), ms };
}
const seams = (st) => st.s.beasts.map((b) => b.seam), applause = (st) => st.s.players.map((p) => p.applause), fruit = (st) => st.s.players.map((p) => p.tomatoes), fames = (st) => st.s.beasts.map((b) => b.fame);
const LOW = true, HIGH = false; // coin: the lower or the higher seat takes the head

// ---------- the spec's full game ----------
// Two changes from the spec, because a costume that was whole rests for a scene: the last two twists change places (Union Rules lets
// the Moose go on twice running), and Ana's wasted tomato of scene 4 flies at the Ostrich, not at the resting Moose.
// Ripped costumes come back at 7, not 5; that changes seams only, and no score.
test('the full game fixture, scene by scene, to the last point', () => {
  const st = fixed([7, 5, 6, 6, 4, 5], { 2: 'royal', 3: 'fruit', 4: 'love', 5: 'damp', 6: 'star', 7: 'silent', 8: 'union' });
  const check = (orders, coins, app, sm, tom) => { scene(st, orders, coins); assert.deepEqual(applause(st), app); if (sm) assert.deepEqual(seams(st), sm); if (tom) assert.deepEqual(fruit(st), tom); };
  check([['horse', 4], ['horse', 3], ['moose', 3], ['moose', 2]], [], [6, 5, 3, 2], [5, 6, 7, 7, 5, 3]);
  check([['cow', 4], ['ostrich', 4], ['ostrich', 3, 'cow'], ['cow', 3]], [], [6, 15, 13, 2], [6, 7, 7, 5, 6, 4]);
  check([['camel', 4], ['horse', 3, 'camel'], ['moose', 2], ['moose', 2]], [LOW], [6, 15, 17, 6], [7, 8, 8, 6, 7, 3], [2, 2, 1, 2]);
  check([['horse', 3, 'ostrich'], ['horse', 3], ['camel', 4], ['cow', 2]], [HIGH], [14, 23, 17, 6], [5, 8, 8, 7, 8, 4], [1, 2, 2, 2]);
  check([['camel', 4], ['crocodile', 4], ['camel', 3], ['crocodile', 3]], [], [18, 27, 20, 9], [6, 6, 8, 8, 6, 5]);
  assert.equal(st.s.history[4].pairs.some((p) => p.billing), false, 'level totals: no Top Billing');
  check([['cow', 4, 'ostrich'], ['ostrich', 4, 'cow'], ['ostrich', 3], ['cow', 4]], [HIGH], [20, 29, 20, 9], [7, 7, 7, 7, 7, 6], [0, 1, 2, 2]);
  check([['camel', 3], ['crocodile', 4], ['moose', 3], ['moose', 3]], [HIGH], [20, 29, 25, 14], [8, 8, 8, 8, 8, 4], [1, 2, 2, 2]);
  check([['horse', 5], ['horse', 3], ['moose', 2], ['moose', 2, 'horse']], [LOW], [20, 29, 29, 20]);
  assert.deepEqual(fames(st), [13, 7, 0, 7, 7, 19]);
  assert.deepEqual(st.s.players.map((p) => p.rear), [2, 2, 4, 5]);
  st.until('call'); st.tick();
  assert.deepEqual(st.table().prizes.map((p) => [p.place, p.amount, p.gains]), [[2, 3, [3, 3, 0, 0]]], 'second prize first');
  st.tick();
  assert.deepEqual(st.table().prizes[1].gains, [0, 0, 6, 6]);
  st.until('programme');
  assert.deepEqual(applause(st), [23, 37, 40, 26]);
  const r = game.over(st.s);
  assert.deepEqual(r.winners, [CC]); assert.match(r.headline, /Cleo.*Moose/);
  assert.equal(st.table().final[0].fromScenes, 29); assert.deepEqual(st.table().final.map((f) => f.seat), [CC, B, D, A]);
});

test('the worked example in the rules', () => {
  const st = fixed([5, 6, 5, 7, 5, 5]);
  const { gained } = scene(st, [['camel', 2], ['ostrich', 4], ['camel', 4], ['cow', 3, 'ostrich']]);
  assert.deepEqual(gained, [4, 0, 6, 0]); assert.deepEqual(seams(st), [6, 4, 6, 8, 6, 6]); assert.equal(fames(st)[1], 6); assert.deepEqual(fruit(st), [1, 2, 1, 1]);
  const alt = fixed([5, 6, 5, 7, 5, 5]);
  assert.deepEqual(scene(alt, [['camel', 2], ['ostrich', 4], ['camel', 4], ['cow', 3, 'camel']]).gained, [0, 0, 0, 2]); assert.equal(seams(alt)[1], 7);
});

// ---------- twists ----------
// Plays scene 2 under a twist, with the seams, fame and applause given at the start of that scene.
function under(twist, orders, { sm = [6, 6, 6, 6, 6, 6], tom, app, fame, coins, prep } = {}) {
  const st = fixed(sm, { 2: twist });
  scene(st, [['horse', 1], ['crocodile', 1], ['ostrich', 1], ['moose', 1]]);
  st.s.beasts.forEach((b, i) => { b.seam = sm[i]; b.fame = fame ? fame[i] : 0; });
  st.s.players.forEach((p, i) => { p.tomatoes = tom ? tom[i] : 1; p.applause = app ? app[i] : 0; });
  if (prep) prep(st);
  const out = scene(st, orders, coins); return { ...out, st };
}
const two = (a, b, c, d) => [['cow', a], ['ostrich', b], ['ostrich', c], ['cow', d]]; // Cow (A,D) and Ostrich (B,C)
test('each of the 14 twists', () => {
  assert.equal(Object.keys(TWISTS).length, 14);
  assert.deepEqual(under('royal', two(4, 3, 2, 2)).gained, [10, 6, 4, 6], 'Royal Visit doubles struts, not Top Billing');
  assert.deepEqual(under('damp', two(4, 3, 2, 2)).gained, [0, 5, 4, 0], 'Damp: 6 does not fit in 5');
  assert.deepEqual(under('love', two(3, 3, 2, 3), { coins: [LOW] }).gained, [8, 3, 2, 8]);
  assert.deepEqual(under('silent', two(4, 3, 2, 2)).gained, [6, 3, 2, 4]);
  assert.deepEqual(under('star', two(4, 3, 2, 2)).gained, [8, 3, 2, 6]);
  const critics = under('critics', two(4, 3, 2, 2)); assert.deepEqual(critics.gained, [6, 3, 2, 4]); assert.deepEqual(fames(critics.st), [0, 0, 12, 10, 0, 0]);
  const starch = under('starch', two(5, 3, 2, 5), { sm: [8, 8, 8, 8, 8, 8], coins: [LOW] }); assert.deepEqual(starch.gained, [7, 3, 2, 7], 'Extra Starch may pass 8'); assert.equal(seams(starch.st)[2], 6);
  assert.deepEqual(under('overripe', [['cow', 2, 'ostrich'], ['ostrich', 2], ['ostrich', 2], ['cow', 1]], { coins: [LOW] }).gained, [6, 0, 0, 3], 'Overripe: 6 - 3 = 3 < 4');
  assert.deepEqual(fruit(under('fruit', two(1, 2, 1, 2), { tom: [0, 1, 2, 2] }).st), [1, 2, 2, 2]);
  const pity = under('pity', [['horse', 5], ['ostrich', 2], ['ostrich', 2], ['cow', 5]], { coins: [LOW], tom: [1, 1, 1, 2] }); assert.deepEqual(pity.gained, [2, 4, 4, 2]); assert.deepEqual(fruit(pity.st), [2, 1, 1, 2]);
  assert.deepEqual(under('benefit', two(4, 3, 3, 3), { app: [2, 2, 5, 9], coins: [LOW] }).gained, [0, 7, 5, 0], 'Benefit: A and B lowest, only B holds');
  assert.deepEqual(under('pet', two(4, 3, 2, 2), { fame: [5, 5, 5, 0, 5, 5] }).gained, [6, 6, 5, 4], "Pet: +3 without Top Billing");
  const union = fixed(undefined, { 2: 'union' });
  scene(union, [['horse', 2], ['horse', 1], ['moose', 1], ['moose', 1]], [LOW]); notes(union, ['horse', 'horse', 'moose', 'moose']);
  assert.ok(union.table().beasts.every((b) => !b.mending), 'Union Rules: the menders strike, so everything can be used'); union.ok(A, { type: 'lockOrder', beast: 'horse', strut: 1, tomato: 'moose' });
  const mum = fixed(undefined, { 2: 'mumbling' });
  scene(mum, two(1, 1, 1, 2), [LOW]); mum.until('notes');
  mum.no(A, { type: 'sendNote', beast: 'horse', iTake: 1, youTake: 3 }); mum.no(A, { type: 'sendNote', beast: 'horse', iTake: 3, youTake: 1 });
  notes(mum); mum.no(A, { type: 'lockOrder', beast: 'horse', strut: 1 }); mum.ok(A, { type: 'lockOrder', beast: 'horse', strut: 2 });
});
test("Director's Pet names a beast with the least fame, and the preview keeps quiet", () => {
  for (let seed = 1; seed < 30; seed++) {
    const st = fixed(undefined, { 2: 'pet' }, seed);
    scene(st, two(3, 2, 2, 2), [LOW]);
    assert.match(st.table().next.text, /a beast to be named/);
    st.tick(); const pet = st.table().beasts.filter((b) => b.pet);
    assert.equal(pet.length, 1); assert.equal(pet[0].fame, 0); assert.match(st.table().twist.text, new RegExp(pet[0].name));
  }
});

// ---------- seams, tomatoes, billing ----------
test('exactly the seam holds, one over rips', () => {
  assert.deepEqual(scene(fixed(), [['horse', 4], ['horse', 3], ['camel', 1], ['cow', 1]]).gained, [6, 5, 0, 0]);
  assert.deepEqual(scene(fixed(), [['horse', 4], ['horse', 4], ['camel', 1], ['cow', 1]], [LOW]).gained, [0, 0, 0, 0]);
});
test('two tomatoes on one beast, the floor of 2, and both throwers paid', () => {
  const st = fixed([5, 5, 5, 5, 5, 5]); // 5 - 4 = 1, but never below 2
  assert.deepEqual(scene(st, [['horse', 1], ['horse', 1], ['moose', 1, 'horse'], ['moose', 1, 'horse']], [LOW, LOW]).gained, [1, 1, 1, 1], 'two struts of 1 always hold');
  assert.deepEqual(scene(fixed([5, 5, 5, 5, 5, 5]), [['horse', 2], ['horse', 1], ['moose', 1, 'horse'], ['moose', 1, 'horse']], [LOW]).gained, [0, 0, 5, 5]);
});
test('seams stay between 3 and 8, and the tomato limit is 2', () => {
  const st = fixed([4, 8, 7, 7, 3, 5]); st.s.players.forEach((p) => { p.tomatoes = 2; });
  scene(st, [['horse', 2], ['horse', 1], ['camel', 5, 'cow'], ['cow', 5]]);
  assert.deepEqual(seams(st), [3, 8, 8, 8, 4, 6]); assert.deepEqual(fruit(st), [2, 2, 2, 2], 'threw one and was alone: 2; kept two and was alone: 2');
  assert.equal(st.s.last.wardrobe[0].note, '-1'); assert.equal(st.s.last.wardrobe[1].note, 'no change');
});
test('all alone: nobody scores, no billing, everything mends', () => {
  const st = fixed(); const r = scene(st, [['horse', 1], ['crocodile', 1], ['ostrich', 1], ['moose', 1, 'horse']]);
  assert.deepEqual(r.gained, [0, 0, 0, 0]); assert.deepEqual(seams(st), [8, 6, 7, 7, 5, 6]); assert.deepEqual(fruit(st), [2, 2, 2, 1]); assert.equal(st.s.history[0].pairs.length, 0);
});
test('tomatoes at an empty costume or a lone half are wasted', () => {
  const st = fixed(); const r = scene(st, [['horse', 1, 'moose'], ['horse', 1], ['camel', 1, 'crocodile'], ['cow', 1]], [LOW]);
  assert.deepEqual(r.gained, [3, 3, 0, 0]); assert.deepEqual(st.s.history[0].throws.map((t) => t.hit), [false, false]);
});
test('moths: one seam weaker, one outsider told, nothing on the table before the curtain', () => {
  const st = fixed([6, 6, 6, 6, 6, 6]); st.s.moths = true;
  scene(st, [['horse', 1], ['horse', 1], ['camel', 1], ['cow', 1]], [LOW]); assert.equal(st.s.history.length, 1);
  st.tick(); assert.ok(st.s.moth); assert.ok(!st.s.beasts[st.s.moth.beast].owners.includes(st.s.moth.seat));
  st.s.moth = { beast: 2, seat: B }; st.s.beasts[2].seam = 6;
  assert.ok(!/moth in|"moth":/i.test(JSON.stringify(st.table())));
  assert.match(st.phone(B).moth.text, /Cow/); for (const i of [A, CC, D]) assert.equal(st.phone(i).moth, null);
  assert.deepEqual(scene(st, two(3, 1, 1, 3), [LOW, LOW]).gained, [0, 3, 3, 0]);
  const off = fixed(); scene(off, two(1, 1, 1, 1), [LOW, LOW]); off.tick(); assert.equal(off.s.moth, null);
  const sw = stage(); sw.ok(-1, { type: 'moths', on: true }); assert.equal(sw.table().moths, true); sw.ok(2, { type: 'moths', on: false }); sw.no(1, { type: 'moths', on: 1 });
});

// ---------- the end ----------
test('tied fame pays in full, thin fame pays less, no fame pays nothing', () => {
  const p = (f) => game.payouts(f).map((x) => [x.amount, x.beasts]);
  assert.deepEqual(p([14, 14, 11, 11, 6, 0]), [[6, [0, 1]], [3, [2, 3]]]); assert.deepEqual(p([9, 0, 9, 0, 0, 0]), [[6, [0, 2]]]); assert.deepEqual(p([0, 0, 0, 0, 0, 0]), []);
});
test('nobody famous: no prize, no Patron, still an ending', () => {
  const st = fixed(); for (let i = 0; i < 8; i++) scene(st, [['horse', 1], ['crocodile', 1], ['ostrich', 1], ['moose', 1]]);
  st.until('call'); st.tick(); assert.equal(st.table().step, 'none'); st.until('programme');
  assert.deepEqual(applause(st), [0, 0, 0, 0]); assert.deepEqual(game.over(st.s).winners, SEATS); assert.equal(st.table().tieBreak, 'shared'); assert.match(game.over(st.s).headline, /together/);
});
test('every tie-break step', () => {
  const r = (...rows) => { const x = game.ranking(rows.map(([a, b, c]) => ({ applause: a, rear: b, tomatoes: c }))); return [x.winners, x.place, x.tieBreak]; };
  assert.deepEqual(r([9, 0, 0], [8, 5, 2], [7, 0, 0], [7, 1, 0]), [[0], [1, 2, 4, 3], null]);
  assert.deepEqual(r([9, 2, 2], [9, 3, 0], [1, 0, 0], [1, 0, 0]), [[1], [2, 1, 3, 3], 'rear']);
  assert.deepEqual(r([9, 3, 1], [9, 3, 2], [9, 1, 2], [1, 0, 0]), [[1], [2, 1, 3, 4], 'tomatoes']);
  assert.deepEqual(r([9, 3, 2], [1, 0, 0], [9, 3, 2], [2, 0, 0]), [[0, 2], [1, 4, 1, 3], 'shared']);
});
test('Patrons are unveiled from the least applause upwards', () => {
  const st = fixed(); for (let i = 0; i < 8; i++) scene(st, i % 2 ? [['cow', 2], ['crocodile', 1], ['camel', 1], ['cow', 1]] : [['horse', 2], ['horse', 1], ['camel', 1], ['crocodile', 1]]);
  st.until('patrons'); const ap = applause(st), order = st.table().portraits.map((p) => p.seat);
  for (let i = 1; i < 4; i++) assert.ok(ap[order[i - 1]] < ap[order[i]] || (ap[order[i - 1]] === ap[order[i]] && order[i - 1] < order[i]));
  assert.ok(st.table().portraits.every((p) => p.covered && p.beast === undefined)); st.tick();
  assert.deepEqual(st.table().portraits.map((p) => p.covered), [false, true, true, true]);
});

// ---------- setup ----------
test('10,000 setups are legal', () => {
  const st = stage();
  for (let i = 0; i < 10000; i++) {
    st.ctx.rng = makeRng({ s: i * 31 + 5 }); const s = game.init(st.ctx);
    for (const p of SEATS) assert.equal(s.beasts.filter((b) => b.owners.includes(p)).length, 3);
    assert.equal(new Set(s.beasts.map((b) => b.owners.join())).size, 6); assert.deepEqual(s.beasts.map((b) => b.seam).sort(), [4, 5, 5, 6, 6, 7]);
    assert.equal(new Set(s.players.map((p) => p.patron)).size, 4); s.players.forEach((p, k) => assert.ok(!s.beasts[p.patron].owners.includes(k)));
    assert.equal(s.twists.length, 8); assert.equal(s.twists[0], null); assert.notEqual(s.twists[1], 'silent'); assert.equal(new Set(s.twists.slice(1)).size, 7); assert.ok(s.twists.slice(1).every((t) => Object.hasOwn(TWISTS, t)));
  }
});

// ---------- timers and taking back ----------
test('the candle, More time, and the prompter', () => {
  const st = fixed(); assert.equal(st.s.phase, 'scene'); st.tick(); assert.equal(st.timer.ms, 45000);
  st.ok(A, { type: 'moreTime' }); st.no(A, { type: 'moreTime' }); assert.equal(st.timer.ms, 45000); st.ok(B, { type: 'moreTime' }); assert.equal(st.timer.ms, 75000);
  st.no(CC, { type: 'moreTime' }); st.tick(); assert.equal(st.s.phase, 'notes');
  st.ok(A, { type: 'sendNote', beast: 'cow', iTake: 5, youTake: 5 }); st.tick(); assert.equal(st.s.phase, 'orders', 'missing notes are written by the prompter');
  assert.deepEqual(st.s.notes[A], { beast: 2, iTake: 5, youTake: 5 });
  const promised = clone(st.s.notes); st.ok(B, { type: 'lockOrder', beast: 'horse', strut: 5 }); st.tick(); assert.equal(st.s.phase, 'curtain');
  assert.deepEqual(st.s.orders[B], { beast: 0, strut: 5, tomato: null }); for (const i of [A, CC, D]) assert.deepEqual(st.s.orders[i], { beast: promised[i].beast, strut: promised[i].iTake, tomato: null }, 'an absent player keeps their word');
  st.until('scene'); st.tick(); st.no(D, { type: 'moreTime' });
});
test('a single request for more time expires with its haggle', () => {
  const st = fixed(); st.tick(); st.ok(A, { type: 'moreTime' }); scene(st, two(1, 1, 1, 1), [LOW, LOW]); st.tick(); st.tick(); assert.equal(st.s.phase, 'haggle'); st.ok(B, { type: 'moreTime' }); assert.equal(st.timer.ms, 45000); st.ok(A, { type: 'moreTime' }); assert.equal(st.timer.ms, 75000);
});
test('done talking can be switched off, and four of them end the haggle', () => {
  const st = fixed(); st.tick(); for (const i of [A, B, CC]) st.ok(i, { type: 'doneTalking', on: true }); st.ok(A, { type: 'doneTalking', on: false }); st.ok(D, { type: 'doneTalking', on: true }); assert.equal(st.s.phase, 'haggle'); assert.equal(st.table().done, 3); st.ok(A, { type: 'doneTalking', on: true }); assert.equal(st.s.phase, 'notes');
});
test('take it back: only the last order counts, and never after the fourth lock', () => {
  const st = fixed(); notes(st);
  st.ok(A, { type: 'lockOrder', beast: 'horse', strut: 5, tomato: 'moose' }); st.no(A, { type: 'lockOrder', beast: 'cow', strut: 1 }); st.ok(A, { type: 'unlockOrder' }); st.no(A, { type: 'unlockOrder' });
  st.ok(A, { type: 'lockOrder', beast: 'cow', strut: 2 }); st.ok(B, { type: 'lockOrder', beast: 'ostrich', strut: 1 }); st.ok(CC, { type: 'lockOrder', beast: 'ostrich', strut: 2 }); st.ok(D, { type: 'lockOrder', beast: 'cow', strut: 1 });
  st.no(A, { type: 'unlockOrder' }); st.until('tally'); assert.deepEqual(st.s.last.gains.map((g) => g.gained), [2, 1, 2, 1]); assert.equal(fruit(st)[A], 1);
});
test('bad moves are refused', () => {
  const st = fixed(); st.no(A, { type: 'sendNote', beast: 'horse', iTake: 1, youTake: 1 }); st.no(A, { type: 'skip' }); st.ok(-1, { type: 'skip' }); st.no(-1, { type: 'skip' }); st.until('notes');
  for (const bad of [{ beast: 'ostrich' }, { beast: '__proto__' }, { beast: 0 }, { iTake: 0 }, { iTake: 6 }, { iTake: 2.5 }, { youTake: '3' }, { youTake: null }, { scene: 2 }]) st.no(A, { type: 'sendNote', beast: 'horse', iTake: 2, youTake: 2, ...bad });
  st.no(-1, { type: 'sendNote', beast: 'horse', iTake: 2, youTake: 2 }); notes(st); st.s.players[A].tomatoes = 0;
  for (const bad of [{ beast: 'moose' }, { strut: 0 }, { strut: [3] }, { tomato: 'horse' }, { tomato: 'cow' }, { tomato: {} }]) st.no(A, { type: 'lockOrder', beast: 'horse', strut: 2, ...bad });
  st.no(B, { type: 'lockOrder', beast: 'horse', strut: 2, tomato: 'constructor' }); st.ok(B, { type: 'lockOrder', beast: 'horse', strut: 2, tomato: 'cow' });
});

// ---------- secrecy ----------
const publicSide = (st) => JSON.stringify([st.table(), st.events]);
test('a changed secret shows nowhere until the curtain', () => {
  const base = () => { const st = fixed(undefined, { 2: 'fruit' }, 9); st.until('notes'); return st; };
  // B's note goes to C either way, but says different things; then B's order differs completely
  const run = (note, order) => { const st = base(), log = [], look = (hide) => log.push(publicSide(st), ...SEATS.filter((i) => !hide.includes(i)).map((i) => JSON.stringify(st.phone(i))));
    st.ok(A, { type: 'sendNote', beast: 'cow', iTake: 2, youTake: 2 }); st.ok(B, { type: 'sendNote', ...note }); look([B]); st.ok(CC, { type: 'sendNote', beast: 'moose', iTake: 2, youTake: 2 }); st.ok(D, { type: 'sendNote', beast: 'moose', iTake: 1, youTake: 3 });
    look([B, CC]); st.ok(B, { type: 'lockOrder', ...order }); look([CC]); st.ok(A, { type: 'lockOrder', beast: 'horse', strut: 2 }); st.ok(CC, { type: 'lockOrder', beast: 'moose', strut: 2 }); look([]); return { st, log }; };
  const one = run({ beast: 'ostrich', iTake: 1, youTake: 5 }, { beast: 'horse', strut: 1 }), two_ = run({ beast: 'ostrich', iTake: 4, youTake: 1 }, { beast: 'crocodile', strut: 5, tomato: 'moose' });
  assert.deepEqual(one.log, two_.log);
  assert.deepEqual(one.st.table(), two_.st.table()); assert.deepEqual(one.st.events, two_.st.events); assert.deepEqual(one.st.phone(B), two_.st.phone(B), 'a locked phone is blank even to its owner');
  for (const r of [one, two_]) r.st.ok(D, { type: 'lockOrder', beast: 'cow', strut: 1 });
  for (const i of SEATS) assert.deepEqual(one.st.phone(i), two_.st.phone(i), 'phones do not spoil the curtain'); assert.deepEqual(one.st.table(), two_.st.table(), 'the curtain rises before anybody walks on');
  one.st.tick(); two_.st.tick(); assert.notDeepEqual(one.st.table(), two_.st.table());
});
test('who has sent or locked, and to whom, is not public', () => {
  const run = (first, note) => { const st = fixed(undefined, {}, 4); st.until('notes'); st.ok(first, { type: 'sendNote', beast: note, iTake: 2, youTake: 2 }); return st; };
  const x = run(A, 'horse'), y = run(D, 'moose'); assert.equal(publicSide(x), publicSide(y)); assert.deepEqual(x.phone(B), y.phone(B)); assert.deepEqual(x.phone(CC), y.phone(CC)); assert.deepEqual(x.table().waiting, SEATS);
  const lock = (i) => { const st = fixed(undefined, {}, 4); notes(st); st.ok(i, { type: 'lockOrder', beast: BEASTS.find((b) => OWN[b].includes(i)), strut: 2 }); return st; };
  assert.equal(publicSide(lock(A)), publicSide(lock(CC))); assert.equal(lock(A).table().locked, 1);
});
test('a Patron stays secret until unveiled, whatever it is', () => {
  const run = (patron) => { const st = fixed(undefined, {}, 6); st.s.players[A].patron = BEASTS.indexOf(patron); const seen = [], look = () => seen.push(publicSide(st), ...[B, CC, D].map((i) => JSON.stringify(st.phone(i))));
    for (let i = 0; i < 8; i++) { look(); scene(st, i % 2 ? [['cow', 2], ['crocodile', 1], ['camel', 1], ['cow', 1]] : [['horse', 2], ['horse', 1], ['camel', 1], ['crocodile', 1]]); look(); } st.until('patrons'); look(); return seen; };
  assert.deepEqual(run('moose'), run('ostrich'));
});
test('a whole game: no secret ever leaves its phone early, and any screen can be redrawn', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const st = stage(seed), rng = makeRng({ s: seed }); if (seed % 2) st.ok(1, { type: 'moths', on: true });
    let n = 0;
    while (!game.over(st.s)) {
      assert.ok(++n < 900); const t = st.table(), p = SEATS.map(st.phone), words = JSON.stringify({ ...t, history: 0 });
      assert.deepEqual(st.table(), t); SEATS.forEach((i) => assert.deepEqual(st.phone(i), p[i])); assert.equal(st.timer == null, false);
      assert.deepEqual(clone(st.s), st.s); st.s = clone(st.s);
      if (['intro', 'scene', 'haggle', 'notes', 'orders'].includes(t.phase)) { assert.ok(!/patron|"strut|iTake|youTake|theyTake|"tomato"|"from"|"moth"/.test(words), words); assert.ok(p.every((v) => !JSON.stringify({ ...v, history: 0 }).includes('"strut"'))); }
      if (t.phase === 'curtain') { assert.equal(t.beats.length, t.beat + 1); p.forEach((v) => assert.deepEqual(Object.keys(v), ['phase', 'yourMove', 'you', 'hat'])); }
      const seat = SEATS.filter((i) => { const m = game.bot(p[i], i, rng); return m && !(t.phase === 'notes' && p[i].sent) && !(t.phase === 'orders' && p[i].locked); })[0];
      if (seat != null) st.ok(seat, game.bot(p[seat], seat, rng)); else st.tick();
    }
    const f = st.table(); assert.equal(f.final.length, 4); f.final.forEach((x) => assert.equal(x.applause, x.fromScenes + x.fromBeasts + x.fromPatron)); assert.ok(f.honours.length <= 6);
  }
});
test('a saved game reopened mid-curtain scores once', () => {
  let pending; const clock = { now: () => 0, set: (fn) => (pending = fn), clear: () => { pending = null; } }, rng = makeRng({ s: 3 });
  let s = new Session({ game, slug: 'half-a-horse', players: PLAYERS, seed: 8, clock });
  const run = (phase) => { let n = 0; while (s.tableView().phase !== phase) { assert.ok(++n < 400); const i = rng.pick(SEATS), m = game.bot(s.phoneView(i), i, rng); if (!m || s.act(i, m)) { if (!['notes', 'orders', 'intro'].includes(s.tableView().phase)) pending(); } } };
  run('curtain'); const expected = clone(s.state.show.gains.map((g) => g.to)); pending();
  s = new Session({ game, slug: 'half-a-horse', players: PLAYERS, clock, saved: clone(s.save()) }); s.resume(); run('tally');
  assert.deepEqual(s.tableView().players.map((p) => p.applause), expected);
});

// ---------- the final review: two rounds by hand, stronger secrecy, and nobody stuck ----------
test('two rounds worked out by hand', () => {
  const st = fixed([7, 5, 6, 6, 4, 5], { 2: 'royal' });
  // Camel 5 - 2 = 3 against 3 + 2, Crocodile 4 - 2 = 2 against 2 + 2: both rip, both throwers in the other beast score 2
  assert.deepEqual(scene(st, [['camel', 3, 'crocodile'], ['crocodile', 2, 'camel'], ['camel', 2], ['crocodile', 2]], [LOW]).gained, [2, 2, 0, 0]);
  assert.deepEqual([seams(st), fruit(st), fames(st), st.s.players.map((p) => p.rear)], [[8, 7, 7, 7, 7, 6], [0, 0, 1, 1], [0, 0, 0, 0, 0, 0], [0, 0, 1, 1]]);
  // Royal Visit: Cow 3 + 4 on 7 holds; Ostrich 7 - 2 = 5 against 5 + 2 rips. A 6 + 2, D 8 + 2 + 2 for the tomato
  assert.deepEqual(scene(st, [['cow', 3], ['ostrich', 5], ['ostrich', 2], ['cow', 4, 'ostrich']]).gained, [8, 0, 0, 12]);
  assert.deepEqual([applause(st), seams(st), fruit(st), fames(st), st.s.players.map((p) => p.rear)], [[10, 2, 0, 12], [8, 8, 5, 7, 8, 7], [0, 0, 1, 0], [0, 0, 7, 0, 0, 0], [1, 0, 2, 1]]);
});
test('two worlds: change every secret of one player and nobody else can tell, from views, refusals, events or the clock', () => {
  let compared = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const st = stage(seed), rng = makeRng({ s: seed * 17 }); st.ok(0, { type: 'moths', on: true }); let n = 0;
    while (!game.over(st.s)) {
      assert.ok(++n < 900); const s = st.s, me = n % 4, others = SEATS.filter((i) => i !== me);
      if (['scene', 'haggle', 'notes', 'orders'].includes(s.phase)) {
        const twin = clone(s), mine = BEASTS.map((_, b) => b).filter((b) => s.beasts[b].owners.includes(me));
        twin.players[me].patron = rng.int(6); // the rest of the table must not notice any of this
        if (s.phase === 'notes' && s.notes[me]) twin.notes[me] = { beast: rng.pick(mine), iTake: 5, youTake: 2 };
        if (s.phase === 'orders' && s.orders[me]) twin.orders[me] = { beast: rng.pick(mine), strut: rng.range(1, 5), tomato: null };
        if (s.moth && s.moth.seat === me) twin.moth = { beast: rng.pick(BEASTS.map((_, b) => b).filter((b) => !mine.includes(b))), seat: me };
        const look = (world) => { const w = clone(world), log = [], ctx = { ...st.ctx, rng: makeRng({ s: 7 }), emit: (...e) => log.push(e), timer: (...t) => log.push(t) }, out = [game.table(w), others.map((i) => game.phone(w, i))];
          for (const i of others) for (const a of [{ type: 'unlockOrder' }, { type: 'sendNote', beast: 'horse', iTake: 2, youTake: 2 }, { type: 'lockOrder', beast: 'cow', strut: 9 }, { type: 'lockOrder', beast: 'moose', strut: 2, tomato: 'horse' }, { type: 'next' }, { type: 'doneTalking', on: true }]) {
            const c = clone(world); if (c.phase === 'orders' && a.type === 'lockOrder' && c.orders.filter(Boolean).length === 3) continue; if (c.phase === 'notes' && c.notes.filter(Boolean).length === 3) continue; // the curtain, or the post, is allowed to tell
            out.push(game.action(c, i, a, ctx) || null, c.phase, game.table(c)); }
          return JSON.stringify([out, log]); };
        assert.equal(look(twin), look(s), `seed ${seed}, ${s.phase}`); compared++;
      }
      const seat = rng.shuffle(SEATS).find((i) => { const v = st.phone(i), m = game.bot(v, i, rng); return m && !(v.phase === 'notes' && v.sent) && !(v.phase === 'orders' && v.locked); });
      if (seat != null) st.ok(seat, game.bot(st.phone(seat), seat, rng)); else st.tick();
    }
  }
  assert.ok(compared > 3000, String(compared));
});
test('nobody can be stuck: any players may vanish in any phase and the show still ends', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const st = stage(seed + 500), rng = makeRng({ s: seed }); let n = 0;
    while (!game.over(st.s)) {
      assert.ok(++n < 900, st.s.phase); assert.ok(st.timer && st.timer.ms > 0, `no timer in ${st.s.phase}`);
      if (rng.chance(0.25)) { st.tick(); continue; }
      const seat = SEATS.filter((i) => i !== seed % 4).find((i) => { const v = st.phone(i), m = game.bot(v, i, rng); return m && !(v.phase === 'notes' && v.sent) && !(v.phase === 'orders' && v.locked); });
      if (seat != null) st.ok(seat, game.bot(st.phone(seat), seat, rng)); else st.tick();
    }
  }
});
test('mending: a costume that was whole, held or ripped, rests for one scene, and nobody is ever short of two', () => {
  const st = fixed([7, 5, 6, 6, 4, 5]);
  scene(st, [['horse', 1], ['horse', 2], ['moose', 4], ['moose', 4]], [LOW]); assert.ok(st.table().beasts.every((b) => !b.mending)); st.tick(); // the Horse held, the Moose ripped
  assert.deepEqual(st.table().beasts.filter((b) => b.mending).map((b) => b.beast), ['horse', 'moose']);
  SEATS.forEach((i) => assert.equal(st.phone(i).mine.filter((b) => b.mending).length, 1)); st.until('notes');
  for (const i of [A, B]) assert.match(st.act(i, { type: 'sendNote', beast: 'horse', iTake: 1, youTake: 1 }), /Horse is being mended/); notes(st);
  assert.match(st.act(D, { type: 'lockOrder', beast: 'moose', strut: 1 }), /Moose is being mended/); assert.match(st.act(A, { type: 'lockOrder', beast: 'cow', strut: 1, tomato: 'moose' }), /Moose is being mended/);
  [['cow', 1], ['ostrich', 1], ['camel', 1], ['cow', 2]].forEach(([beast, strut], i) => st.ok(i, { type: 'lockOrder', beast, strut })); st.until('tally'); st.tick();
  assert.deepEqual(st.table().beasts.filter((b) => b.mending).map((b) => b.beast), ['cow'], 'lone halves leave nothing to mend, and the Horse is back');
  for (let seed = 1; seed <= 150; seed++) { const g = stage(seed), rng = makeRng({ s: seed }); let n = 0;
    while (!game.over(g.s)) { assert.ok(++n < 900);
      if (g.s.phase === 'haggle') { const v = g.table(); SEATS.forEach((i) => { const m = g.phone(i); assert.ok(m.mine.filter((b) => !b.mending).length >= 2); assert.ok(m.beasts.filter((b) => !b.owners.includes(i) && !b.mending).length >= 2, 'and always two costumes to throw at'); });
        const before = v.history[v.history.length - 1]; assert.deepEqual(v.beasts.filter((b) => b.mending).map((b) => b.beast), before && v.twist.key !== 'union' ? before.pairs.map((p) => p.beast) : []); }
      const i = SEATS.find((k) => { const v = g.phone(k), m = game.bot(v, k, rng); return m && !(v.phase === 'notes' && v.sent) && !(v.phase === 'orders' && v.locked); }); if (i != null) g.ok(i, game.bot(g.phone(i), i, rng)); else g.tick(); } }
});
test("the Director's Pet and the moth never land on a costume at the menders", () => {
  let pets = 0;
  for (let seed = 1; seed <= 60; seed++) { const st = fixed([7, 7, 7, 7, 7, 7], { 2: 'pet' }, seed); st.s.moths = true;
    scene(st, [['horse', 5], ['horse', 5], ['moose', 5], ['moose', 5]], [LOW, LOW]); st.tick(); const v = st.table(), pet = v.beasts.find((b) => b.pet); pets++; // both ripped, so all six are on 0 fame
    assert.equal(pet.mending, false); assert.ok(!v.beasts[st.s.moth.beast].mending); }
  assert.equal(pets, 60);
});
test('a ripped costume is sewn up strong: seam 7, whatever it was, and the wardrobe sign says so', () => {
  const st = fixed([3, 7, 7, 7, 7, 8]); scene(st, [['horse', 5], ['horse', 5], ['moose', 5], ['moose', 5]], [LOW, LOW]);
  assert.deepEqual([seams(st)[0], seams(st)[5]], [7, 7]); assert.equal(st.table().wardrobe[0].note, 're-sewn: 7');
  assert.ok(require('node:fs').readFileSync(require('node:path').join(__dirname, 'table.js'), 'utf8').includes(`Held: ${C.WEAR_ON_HOLD} weaker. Ripped: sewn to ${C.SEAM_AFTER_RIP}. The rest: ${C.REST_GAIN} stronger. Always ${C.SEAM_MIN} to ${C.SEAM_MAX}.`));
});
test('tomatoes fly only at the three costumes you do not own', () => {
  const st = fixed(); notes(st); for (const t of ['cow', 'camel']) assert.match(st.act(A, { type: 'lockOrder', beast: 'horse', strut: 1, tomato: t }), /not half of/);
  for (const t of ['ostrich', 'crocodile', 'moose']) { st.ok(A, { type: 'lockOrder', beast: 'horse', strut: 1, tomato: t }); st.ok(A, { type: 'unlockOrder' }); }
});
test('No Mumbling: no seam is below 4, not even after a moth and two tomatoes', () => {
  const st = fixed([7, 7, 3, 3, 7, 7], { 2: 'mumbling' }); scene(st, [['horse', 1], ['crocodile', 1], ['camel', 1], ['moose', 1]]); st.s.beasts[2].seam = 3; st.s.beasts[3].seam = 3; st.until('haggle');
  assert.deepEqual(st.table().beasts.map((b) => b.tonight), [8, 8, 4, 4, 8, 8]); assert.match(st.table().twist.text, /No seam goes below 4/); st.s.moth = { beast: 2, seat: B };
  assert.deepEqual(scene(st, [['cow', 2], ['ostrich', 2, 'cow'], ['ostrich', 2, 'cow'], ['cow', 2]], [LOW, LOW]).gained, [2, 2, 2, 2]); assert.deepEqual([seams(st)[2], seams(st)[3]], [3, 3], 'the lasting seam keeps its own limits');
});
test('what the prompter promises can always hold, in every scene and under every twist', () => {
  let n = 0;
  for (let seed = 1; seed <= 400; seed++) { const st = stage(seed); while (!game.over(st.s)) { st.tick(); if (st.s.phase !== 'orders') continue;
    st.s.notes.forEach((o) => { n++; assert.ok(!st.s.mending.includes(o.beast)); const b = st.table().beasts[o.beast]; assert.ok(o.iTake + o.youTake <= b.tonight, `${st.s.twist}: ${o.iTake} + ${o.youTake} on ${b.tonight}`); }); } }
  assert.equal(n, 400 * 8 * 4);
});
test('the pictures and the rules say the same', () => {
  const art = require('node:fs').readFileSync(require('node:path').join(__dirname, 'art.js'), 'utf8'), how = require('./meta.json').howToPlay;
  for (const k of ['union', 'mumbling']) assert.ok(art.includes(TWISTS[k][1]), k);
  assert.ok(how.length >= 4 && how.length <= 7); const all = how.join(' '); for (const x of [/mended next scene/, /do not own/, /From scene 2, a card/, /6 each, the next 3 each/, /score 5 if your secret Patron/]) assert.match(all, x);
});
test('repeating Done talking makes no noise, and a shared second place names both', () => {
  const st = fixed(); st.tick(); st.ok(A, { type: 'doneTalking', on: true }); const n = st.events.length; st.no(A, { type: 'doneTalking', on: true }); assert.equal(st.events.length, n);
  for (let i = 0; i < 8; i++) scene(st, [['horse', 1], ['crocodile', 1], ['ostrich', 1], ['moose', 1]]); st.until('patrons');
  [30, 20, 20, 5].forEach((x, i) => { Object.assign(st.s.players[i], { applause: x, rear: 0, tomatoes: 0 }); }); st.until('programme');
  assert.match(game.over(st.s).detail, /^30 applause, with Ben and Cleo next on 20\./);
});

// ---------- pace and balance ----------
test('pace: a game with the full candle and 15 seconds for each note and order fits in 25 minutes', () => {
  let worst = 0, longest = 0, total = 0; const games = 40;
  for (let seed = 1; seed <= games; seed++) {
    const st = stage(seed), rng = makeRng({ s: seed }); let ms = 60000; SEATS.forEach((i) => st.ok(i, { type: 'gotIt' }));
    while (!game.over(st.s)) {
      if (st.s.phase === 'notes' || st.s.phase === 'orders') { const phase = st.s.phase; ms += 15000; SEATS.forEach((i) => { if (st.s.phase === phase) st.ok(i, game.bot(st.phone(i), i, rng)); }); }
      else if (st.s.phase === 'curtain') { const c = st.until('tally'); longest = Math.max(longest, c); ms += c; } else ms += st.tick();
    }
    worst = Math.max(worst, ms); total += ms;
  }
  console.log(`  pace: average ${(total / games / 60000).toFixed(1)} min, longest ${(worst / 60000).toFixed(1)} min, longest curtain ${(longest / 1000).toFixed(1)} s`);
  assert.ok(worst <= 25 * 60000); assert.ok(longest <= 40000);
});

const slot = (b, x) => b.owners.includes(x);
const TIMETABLE = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
const fit = (n, v) => Math.min(v.strutMax, Math.max(v.strutMin, n));
const scheduled = (v, me) => { const pair = TIMETABLE[(v.scene - 1) % 3].find((p) => p.includes(me)); const b = v.mine.find((x) => pair.includes(x.partner)); return b.mending ? v.mine.find((x) => !x.mending) : b; };
const evenShare = (v, me, b) => { const lo = Math.floor(b.tonight / 2), odd = b.tonight % 2; return fit(lo + (odd && ((me < b.partner) === (v.scene % 2 === 1)) ? 1 : 0), v); };
const STRATEGIES = {
  rotator: () => ({ note: (v, me) => { const b = scheduled(v, me); return { beast: b.beast, iTake: evenShare(v, me, b), youTake: fit(b.tonight - evenShare(v, me, b), v) }; }, order: (v, me) => { const b = scheduled(v, me); return { beast: b.beast, strut: evenShare(v, me, b) }; } }),
  literal: () => { const trust = [0.5, 0.5, 0.5, 0.5]; let mine = null, seen = 0; return { trust, get mine() { return mine; },
    learn(v, me) { while (seen < v.history.length) { const r = v.history[seen++], l = r.loners.find((x) => x.seat === me), p = r.pairs.find((x) => x.head === me || x.rear === me); if (l) trust[l.partner] = Math.max(0, trust[l.partner] - 0.2); if (p) { const m = p.head === me ? p.rear : p.head; trust[m] = Math.min(1, trust[m] + 0.1); } } },
    note(v, me) { this.learn(v, me); const away = scheduled(v, me), b = v.mine.filter((x) => x !== away && !x.mending).sort((x, y) => y.tonight - x.tonight)[0]; mine = { beast: b.beast, iTake: fit(Math.floor(b.tonight / 2), v), youTake: fit(Math.ceil(b.tonight / 2), v) }; return mine; },
    order(v, me) { const best = v.mine.filter((b) => !b.mending).map((b) => { const n = v.notes.find((x) => x.beast === b.beast), st = n ? n.youTake : mine.beast === b.beast ? mine.iTake : evenShare(v, me, b); return { b, st, w: (trust[b.partner] + (n ? 0.2 : 0)) * (st + C.TOP_BILLING) }; }).sort((x, y) => y.w - x.w)[0];
      const other = v.beasts.find((x) => !slot(x, me) && !slot(x, best.b.partner)); return { beast: best.b.beast, strut: best.st, tomato: v.tomatoes === C.MAX_TOMATOES && !other.mending ? other.beast : null }; } }; },
  // The spec's Opportunist knows the timetable (it writes about its strongest UNSCHEDULED costume), so here its trust in somebody counts
  // in full where they are expected: the scheduled costume, or one they wrote about. Elsewhere it counts a third.
  opportunist: () => { const o = STRATEGIES.literal(); o.order = (v, me) => {
    const sch = scheduled(v, me), best = v.mine.filter((b) => !b.mending).map((b) => { const n = v.notes.find((x) => x.beast === b.beast), st = n ? n.youTake : b !== sch && o.mine.beast === b.beast ? o.mine.iTake : evenShare(v, me, b); return { b, st, w: ((n || b === sch ? 1 : 1 / 3) * o.trust[b.partner] + (n ? 0.2 : 0)) * (st + C.TOP_BILLING) }; }).sort((x, y) => y.w - x.w)[0];
    const other = v.beasts.find((x) => !slot(x, me) && !slot(x, best.b.partner)); return { beast: best.b.beast, strut: best.st, tomato: v.tomatoes === C.MAX_TOMATOES && !other.mending ? other.beast : null }; }; return o; },
  jilter: (rng) => { let named; return { note: (v) => { const b = rng.pick(v.mine.filter((x) => !x.mending)); named = b.beast; return { beast: named, iTake: fit(Math.floor(b.tonight / 2), v), youTake: fit(Math.ceil(b.tonight / 2), v) }; }, order: (v, me) => { const b = rng.pick(v.mine.filter((x) => !x.mending && x.beast !== named)), other = v.beasts.find((x) => !slot(x, me) && !slot(x, b.partner)); return { beast: b.beast, strut: 3, tomato: v.tomatoes && !other.mending ? other.beast : null }; } }; },
};
function league(line, games) {
  const wins = {}, points = {}, seatWins = [0, 0, 0, 0], st = stage();
  for (let g = 1; g <= games; g++) {
    const rng = makeRng({ s: g * 104729 }); st.ctx.rng = rng; st.events.length = 0; st.s = game.init(st.ctx);
    const kinds = rng.shuffle(line), brains = kinds.map((k) => STRATEGIES[k](rng)), s = st.s;
    SEATS.forEach((i) => game.action(s, i, { type: 'gotIt' }, st.ctx));
    while (s.phase !== 'programme') {
      const phase = s.phase, type = phase === 'notes' ? 'sendNote' : 'lockOrder';
      if (phase === 'notes' || phase === 'orders') { const moves = SEATS.map((i) => brains[i][phase === 'notes' ? 'note' : 'order'](game.phone(s, i), i)); SEATS.forEach((i) => { const r = game.action(s, i, { type, ...moves[i] }, st.ctx); if (r) throw new Error(r); }); }
      else st.tick();
    }
    const w = game.over(s).winners; w.forEach((i) => { wins[kinds[i]] = (wins[kinds[i]] || 0) + 1 / w.length; seatWins[i] += 1 / w.length; });
    s.players.forEach((p, i) => { points[kinds[i]] = (points[kinds[i]] || 0) + p.applause / line.filter((k) => k === kinds[i]).length / games; });
  }
  return { wins, points, seats: seatWins.map((x) => (100 * x) / games) };
}
const N = Number(process.env.BALANCE) || 1500;
test(`balance over ${N} games for each line-up`, () => {
  const a = league(['opportunist', 'opportunist', 'rotator', 'rotator'], N), b = league(['jilter', 'opportunist', 'opportunist', 'opportunist'], N), c = league(['opportunist', 'opportunist', 'opportunist', 'opportunist'], N);
  const raw = league(['literal', 'literal', 'rotator', 'rotator'], N), jilt = (100 * (b.wins.jilter || 0)) / N;
  console.log(`  2 Opportunists v 2 Rotators, average score: ${a.points.opportunist.toFixed(1)} v ${a.points.rotator.toFixed(1)}\n  (the same with an Opportunist that ignores the timetable: ${raw.points.literal.toFixed(1)} v ${raw.points.rotator.toFixed(1)}, for information)\n  1 Jilter v 3 Opportunists: Jilter wins ${jilt.toFixed(1)}%\n  4 Opportunists, wins by seat: ${c.seats.map((x) => x.toFixed(1)).join(' / ')}%`);
  assert.ok(a.points.opportunist >= a.points.rotator, 'Opportunists should not trail Rotators'); assert.ok(jilt < 25); c.seats.forEach((x) => assert.ok(x > 22 - (N < 5000 ? 3 : 0) && x < 28 + (N < 5000 ? 3 : 0)));
});
module.exports = { stage, league };
