'use strict';
// node --test games/the-cat-decides/test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game.js');
const { makeRng, clone } = require('../../lib/session');
const { CONFIG: C, judge, stepTowards } = game;
const SEATS = [0, 1, 2, 3], PLAYERS = ['Ana', 'Ben', 'Cleo', 'Dov'].map((name, seat) => ({ seat, name, color: '#000', shape: 'circle' }));

function stage(seed = 1) { // the game with a timer turned by hand
  const st = { events: [], timer: null };
  st.ctx = { players: PLAYERS, rng: makeRng({ s: seed }), timer: (ms, name) => { assert.ok(ms > 0); st.timer = name; }, clearTimer: () => { st.timer = null; }, timeLeft: () => null, emit: (name, data) => st.events.push({ name, data }) };
  st.s = game.init(st.ctx);
  st.play = (seat, card) => game.action(st.s, seat, { type: 'play', card }, st.ctx);
  st.tick = () => { const t = st.timer; assert.ok(t, 'no timer in ' + st.s.phase); st.timer = null; game.timeout(st.s, t, st.ctx); };
  st.until = (...phases) => { const path = []; for (let n = 0; !phases.includes(st.s.phase); n++) { assert.ok(n < 20); st.tick(); path.push(st.s.phase); } return path; };
  st.round = (cards) => { st.until('pick'); cards.forEach((c, i) => assert.equal(st.play(i, c), undefined)); return st.until('pick', 'last', 'deal', 'end'); };
  st.table = () => clone(game.table(st.s)); st.phone = (i) => clone(game.phone(st.s, i));
  st.until('pick');
  return st;
}

test('the example: the sevens cancel out, and 5 calls the cat to Cleo', () => {
  const st = stage();
  assert.deepEqual(st.round([7, 7, 5, 2]), ['cancel', 'call', 'move', 'pick']);
  assert.deepEqual(st.table().steps, [0, 0, 1, 0]);
  assert.deepEqual(st.round([1, 2, 7, 3]), ['call', 'lap', 'pick']);
  assert.deepEqual(st.table().laps, [0, 0, 1, 0]);
  assert.deepEqual(st.table().steps, [0, 0, 0, 0]);
  assert.deepEqual(st.table().left[2], [1, 2, 3, 4, 6]);
});

test('equal numbers: pairs, three, all four, two pairs', () => {
  assert.deepEqual(judge([7, 6, 5, 4]), { cancelled: [], caller: 0 });
  assert.deepEqual(judge([3, 3, 3, 1]), { cancelled: [0, 1, 2], caller: 3 });
  assert.equal(judge([4, 4, 4, 4]).caller, null);
  assert.equal(judge([4, 6, 6, 4]).caller, null);
  const st = stage();
  assert.deepEqual(st.round([4, 6, 6, 4]), ['cancel', 'yawn', 'pick']);
  assert.deepEqual(st.table().steps, [0, 0, 0, 0]);
});

test('a step towards one player is a step away from the one opposite', () => {
  assert.deepEqual(stepTowards([0, 0, 1, 0], 0), [0, 0, 0, 0]);
  assert.deepEqual(stepTowards([0, 0, 1, 0], 1), [0, 1, 1, 0]);
  assert.deepEqual(stepTowards([0, 1, 1, 0], 3), [0, 0, 1, 0]);
});

test('the last card plays itself, hands are dealt afresh, the cat keeps its place, and three hands end the game', () => {
  const st = stage();
  for (let h = 1; h <= C.HANDS; h++) {
    for (let r = 1; r < C.CARDS; r++) st.round(r === 1 ? [7, 1, 2, 3] : [r - 1, r === 2 ? 7 : r - 1, r, r === 2 ? 2 : r].map((c, i) => (st.s.left[i].includes(c) ? c : st.s.left[i][0])));
    assert.equal(st.s.phase, 'last'); assert.equal(st.table().cards, null);
    st.until('move', 'lap', 'yawn'); const steps = st.table().steps, sat = st.s.lap != null;
    st.tick();
    if (h < C.HANDS) { assert.equal(st.s.phase, 'deal'); assert.deepEqual(st.table().steps, sat ? [0, 0, 0, 0] : steps); assert.deepEqual(st.table().left, SEATS.map(() => [1, 2, 3, 4, 5, 6, 7])); }
  }
  assert.equal(st.s.phase, 'end'); assert.ok(game.over(st.s)); assert.equal(st.timer, null);
});

test('winning: most laps, then the most recent lap among those level, then everybody', () => {
  const over = (laps) => { const st = stage(); st.s.laps = laps; st.s.phase = 'end'; return game.over(st.s); };
  assert.deepEqual(over([1, 1, 2]).winners, [1]);
  assert.deepEqual(over([0, 3, 3, 0, 1]).winners, [0]);
  assert.deepEqual(over([2, 0]).winners, [0]);
  assert.deepEqual(over([]).winners, SEATS);
  assert.equal(game.over(stage().s), null);
});

test('time runs out: the slow ones play one of their own cards', () => {
  const st = stage(); st.play(0, 6); st.tick();
  assert.equal(st.s.phase, 'flip'); assert.equal(st.table().cards[0], 6);
  st.table().cards.forEach((c, i) => { assert.ok(c >= 1 && c <= 7); assert.ok(!st.s.left[i].includes(c)); });
});

test('bad input is refused and changes nothing', () => {
  const st = stage(); st.play(0, 7);
  const bad = [[0, { type: 'play', card: 3 }], [-1, { type: 'play', card: 3 }], [4, { type: 'play', card: 3 }], [1, null], [1, {}], [1, { type: 'x' }],
    ...[0, 8, -1, 1.5, '3', null, undefined, [], [3], {}, '__proto__', NaN].map((card) => [1, { type: 'play', card }])];
  for (const [seat, a] of bad) { const before = JSON.stringify(st.s); assert.equal(typeof game.action(st.s, seat, a, st.ctx), 'string', JSON.stringify(a)); assert.equal(JSON.stringify(st.s), before); }
  [1, 2, 3].forEach((i) => st.play(i, i)); assert.equal(typeof st.play(1, 5), 'string', 'not during the reveal');
  st.until('pick'); assert.equal(typeof st.play(0, 7), 'string', 'a used card is gone');
});

test('no secret shows before the reveal', () => {
  // Whatever Ana put down, the table, the events and the other phones look exactly the same
  const seen = (card) => { const st = stage(); st.play(0, card); return JSON.stringify([st.table(), st.phone(1), st.phone(2), st.phone(3), st.events]); };
  for (let c = 2; c <= 7; c++) assert.equal(seen(c), seen(1));
  const st = stage(); [7, 7, 5, 2].forEach((c, i) => st.play(i, c));
  assert.deepEqual([st.table().cancelled, st.table().caller, st.phone(0).news], [[], null, null]);
  st.until('call'); assert.equal(st.phone(2).news, null);
  st.until('move'); assert.deepEqual(SEATS.map((i) => st.phone(i).news), ['cancelled', 'cancelled', 'step', 'none']);
});
