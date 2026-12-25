'use strict';
// node --test games/the-last-dumpling/test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game.js');
const { makeRng, clone } = require('../../lib/session');
const { judge, CONFIG: C } = game, SEATS = [0, 1, 2, 3];
const PLAYERS = ['Ana', 'Ben', 'Cleo', 'Dov'].map((name, seat) => ({ seat, name, color: '#000', shape: 'circle' }));

function stage(seed = 1) {
  const st = { events: [], timer: null };
  st.ctx = { players: PLAYERS, rng: makeRng({ s: seed }), timer: (ms, name) => { assert.ok(ms > 0); st.timer = { ms, name }; }, clearTimer: () => { st.timer = null; }, timeLeft: () => null, emit: (name, data) => st.events.push(clone({ name, data })) };
  st.s = game.init(st.ctx);
  st.act = (seat, type, number) => game.action(st.s, seat, { type, number }, st.ctx);
  st.tick = () => { const t = st.timer; st.timer = null; game.timeout(st.s, t.name, st.ctx); };
  st.table = () => clone(game.table(st.s)); st.phone = (i) => clone(game.phone(st.s, i));
  return st;
}
// a first round with Ana as cook and 9 dumplings
function nine() { const st = stage(); st.s.first = 0; st.s.truth = 9; assert.equal(st.act(0, 'claim', 8), undefined); return st; }
function playOut(st, grabs) { grabs.forEach((g, i) => assert.equal(st.act(i, 'grab', g), undefined)); assert.equal(st.s.phase, 'hands'); st.tick(); assert.equal(st.s.phase, 'lid'); st.tick(); assert.equal(st.s.phase, 'eat'); }

test('the example of the spec: enough for all', () => {
  const st = nine(); playOut(st, [3, 2, 1, 2]);
  const t = st.table(); assert.equal(t.enough, true); assert.equal(t.total, 8); assert.deepEqual(t.scores, [3, 2, 1, 2]);
});
test('the example of the spec: Dov is too greedy', () => {
  const st = nine(); playOut(st, [3, 2, 1, 4]);
  const t = st.table(); assert.equal(t.enough, false); assert.deepEqual(t.greedy, [3]); assert.deepEqual(t.scores, [3, 2, 1, 0]); assert.equal(st.phone(3).ate, 0);
});
test('exactly enough is enough; several greediest all get nothing', () => {
  assert.deepEqual(judge([3, 3, 2, 1], 9).ate, [3, 3, 2, 1]);
  assert.deepEqual(judge([4, 4, 1, 1], 9), { enough: false, greedy: [0, 1], ate: [0, 0, 1, 1] });
  assert.deepEqual(judge([3, 3, 3, 3], 9).ate, [0, 0, 0, 0]);
});
test('no secret shows before its step', () => {
  const st = stage(); st.s.first = 0; st.s.truth = 9;
  const hidden = () => { assert.equal(st.table().truth, null); [1, 2, 3].forEach((i) => assert.equal(st.phone(i).truth, null)); assert.equal(st.phone(0).truth, 9); };
  // the same public view whatever the truth is
  const same = () => { const views = () => JSON.stringify([st.table(), ...[1, 2, 3].map(st.phone)]), a = views(); st.s.truth = 12; assert.equal(views(), a); st.s.truth = 9; };
  hidden(); same(); st.act(0, 'claim', 8); hidden(); same();
  st.act(1, 'grab', 5); st.act(1, 'grab', 2); hidden();
  assert.equal(st.table().grabs, null); assert.equal(st.table().total, null); assert.equal(st.phone(0).mine, null); assert.deepEqual(st.table().in, [false, true, false, false]);
  const before = JSON.stringify([st.table(), st.phone(0), st.phone(2), st.phone(3)]); st.s.grabs[1] = 4; assert.equal(JSON.stringify([st.table(), st.phone(0), st.phone(2), st.phone(3)]), before); st.s.grabs[1] = 2;
  assert.deepEqual(st.events, [{ name: 'round', data: { round: 1, cook: st.events[0].data.cook } }, { name: 'claim', data: { cook: 0, claim: 8 } }, { name: 'grab', data: { seat: 1 } }]);
  [0, 2, 3].forEach((i) => st.act(i, 'grab', 1));
  hidden(); same(); assert.deepEqual(st.table().grabs, [1, 2, 1, 1]); assert.equal(st.table().enough, null);
  st.tick(); assert.equal(st.table().truth, 9); assert.equal(st.phone(1).truth, null, 'phones do not spoil the counting');
  st.tick(); assert.equal(st.phone(1).truth, 9);
});
test('a grab can change until all four are in', () => {
  const st = nine(); st.act(0, 'grab', 5); assert.equal(st.phone(0).canChange, true); st.act(0, 'grab', 2);
  [1, 2, 3].forEach((i) => st.act(i, 'grab', 2)); assert.deepEqual(st.table().grabs, [2, 2, 2, 2]); assert.equal(typeof st.act(0, 'grab', 3), 'string');
});
test('too slow: a number is announced, and missing hands grab 1', () => {
  const st = stage(); st.tick(); assert.equal(st.s.phase, 'grab'); assert.ok(st.s.claim >= C.MIN && st.s.claim <= C.MAX);
  st.act(2, 'grab', 3); st.tick(); assert.equal(st.s.phase, 'hands'); assert.deepEqual(st.s.grabs, [1, 1, 3, 1]);
});
test('bad input is refused and changes nothing', () => {
  const st = stage(); st.s.first = 0;
  const no = (seat, a) => { const b = JSON.stringify(st.s); assert.equal(typeof game.action(st.s, seat, a, st.ctx), 'string', JSON.stringify(a)); assert.equal(JSON.stringify(st.s), b); };
  no(1, { type: 'claim', number: 9 }); no(0, { type: 'grab', number: 2 }); no(-1, { type: 'claim', number: 9 }); no(0, null); no(0, { type: 'constructor' });
  for (const n of [C.MIN - 1, C.MAX + 1, 9.5, '9', null, [9], {}, NaN]) no(0, { type: 'claim', number: n });
  st.act(0, 'claim', 9); no(0, { type: 'claim', number: 10 });
  for (const n of [0, 6, -1, 1.5, '3', null, [3], undefined]) no(2, { type: 'grab', number: n });
});
test('12 rounds, everybody cooks three times, ties share the win', () => {
  const st = stage(7), cooks = [0, 0, 0, 0]; let n = 0;
  while (!game.over(st.s)) { if (st.s.phase === 'claim') cooks[st.table().cook]++; st.tick(); assert.ok(++n < 100); }
  assert.deepEqual(cooks, [3, 3, 3, 3]); assert.equal(st.timer, null);
  assert.deepEqual(game.over(st.s).winners, SEATS); // everybody grabbed 1 every round
  st.s.scores = [20, 25, 25, 3]; assert.deepEqual(game.over(st.s), { headline: 'Ben and Cleo share the win!', detail: '25 dumplings each.', winners: [1, 2] });
  st.s.scores = [26, 25, 25, 3]; assert.deepEqual(game.over(st.s).winners, [0]);
});
