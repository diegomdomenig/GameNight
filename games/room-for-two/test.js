'use strict';
// node --test games/room-for-two/test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game.js');
const { makeRng, clone } = require('../../lib/session');
const { key, QUESTIONS, ROUNDS, MAX_LEN } = game, SEATS = [0, 1, 2, 3];

function stage(seed = 1) {
  const st = { timer: null, events: [] };
  st.ctx = { players: SEATS.map((seat) => ({ seat, name: 'P' + seat })), rng: makeRng({ s: seed }), timer: (ms, name) => { assert.ok(ms > 0); st.timer = { ms, name }; }, clearTimer: () => { st.timer = null; }, timeLeft: () => st.timer && st.timer.ms, emit: (name, data) => st.events.push({ name, data: clone(data) }) };
  st.s = game.init(st.ctx);
  st.act = (seat, a) => { const before = JSON.stringify(st.s), r = game.action(st.s, seat, a, st.ctx); if (typeof r === 'string') assert.equal(JSON.stringify(st.s), before); return r; };
  st.ok = (seat, a) => assert.equal(st.act(seat, a), undefined);
  st.no = (seat, a) => assert.equal(typeof st.act(seat, a), 'string', 'should refuse ' + JSON.stringify(a));
  st.tick = () => { const t = st.timer; assert.ok(t); st.timer = null; game.timeout(st.s, t.name, st.ctx); };
  st.until = (phase) => { for (let n = 0; st.s.phase !== phase; n++) { assert.ok(n < 40, 'never reached ' + phase); st.tick(); } };
  st.write = (list) => { list.forEach((text, i) => { if (text !== null) st.ok(i, { type: 'answer', text }); }); if (list.includes(null)) st.tick(); assert.equal(st.s.phase, 'reveal'); };
  st.table = () => clone(game.table(st.s)); st.phone = (i) => clone(game.phone(st.s, i));
  return st;
}
const round = (list) => { const st = stage(); st.write(list); st.until('score'); return st; };

test('the example: Ana and Ben board; with Cleo it is too heavy', () => {
  let st = round(['cat', 'a cat', 'phone', 'knife']);
  assert.deepEqual(st.s.scores, [1, 1, 0, 0]);
  assert.deepEqual(SEATS.map((i) => st.phone(i).fate), ['pair', 'pair', 'alone', 'alone']);
  assert.deepEqual(st.phone(0).with, [1]);
  st = round(['cat', 'a cat', 'Cats!', 'knife']);
  assert.deepEqual(st.s.scores, [0, 0, 0, 0]);
  assert.deepEqual(st.table().outcome.crowd, [0, 1, 2]);
});

test('two pairs both board, four the same or all different score nothing', () => {
  assert.deepEqual(round(['cat', 'dog', 'dog', 'cat']).s.scores, [1, 1, 1, 1]);
  assert.deepEqual(round(['cat', 'cat', 'cat', 'cat']).s.scores, [0, 0, 0, 0]);
  assert.deepEqual(round(['cat', 'dog', 'cow', 'pig']).s.scores, [0, 0, 0, 0]);
});

test('comparing ignores capitals, marks, spaces, accents, articles and plural s', () => {
  for (const [a, b] of [['The Café', 'cafe'], ['T-shirt', 't shirt'], ['Ice cream', 'icecream'], ['an egg', 'EGGS'], ["dog's", 'dogs'], ['boxes', 'box'], ['babies', 'a baby'], ['potatoes', 'potato'], ['ties', 'tie'], ['shoes', 'shoe'], ['moustaches', 'moustache'], ['glasses', 'glass'], ['TVs', 'tv']]) assert.equal(key(a), key(b), a + ' = ' + b);
  for (const [a, b] of [['glass', 'glas'], ['cat', 'cart'], ['sofa', 'couch'], ['theatre', 'atre'], ['ant', 't'], ['a', 'the']]) assert.notEqual(key(a), key(b), a + ' / ' + b);
});

test('a timeout: missing answers score nothing and do not match each other', () => {
  let st = stage(); st.write(['cat', null, null, 'cat']); st.until('score');
  assert.deepEqual(st.s.scores, [1, 0, 0, 1]);
  assert.deepEqual(st.table().outcome.blank, [1, 2]);
  st = stage(); st.write([null, null, null, null]); st.until('board');
  assert.ok(!st.events.some((e) => e.name === 'propose')); st.until('score');
  assert.deepEqual(st.s.scores, [0, 0, 0, 0]);
});

test('same thing: three of four must agree', () => {
  const to = (list = ['sofa', 'couch', 'bed', 'lamp']) => { const st = stage(); st.write(list); st.until('same'); return st; };
  let st = to();
  st.ok(2, { type: 'same', a: 1, b: 0 });
  assert.deepEqual(st.table().waiting, [0, 1, 3]);
  st.ok(0, { type: 'vote', yes: true }); assert.equal(st.table().vote.votes, null);
  st.ok(1, { type: 'vote', yes: false }); st.ok(3, { type: 'vote', yes: true });
  assert.equal(st.table().vote.result, true);
  st.until('score'); assert.deepEqual(st.s.scores, [1, 1, 0, 0]);

  st = to(); st.ok(2, { type: 'same', a: 0, b: 1 }); st.ok(0, { type: 'vote', yes: true }); st.tick(); // two never vote
  assert.equal(st.table().vote.result, false); st.tick(); assert.equal(st.s.phase, 'same');
  st.no(3, { type: 'same', a: 0, b: 1 }); // once is enough
  st.until('score'); assert.deepEqual(st.s.scores, [0, 0, 0, 0]);

  st = to(['sofa', 'sofa', 'couch', 'lamp']); st.ok(3, { type: 'same', a: 0, b: 2 }); [0, 1, 2].forEach((i) => st.ok(i, { type: 'vote', yes: true }));
  st.until('score'); assert.deepEqual(st.s.scores, [0, 0, 0, 0]); assert.deepEqual(st.table().outcome.crowd, [0, 1, 2]);
});

test('bad input is refused and changes nothing', () => {
  const st = stage();
  for (const text of [null, 5, '', '   ', '!!!', {}, ['cat'], 'x'.repeat(MAX_LEN + 1), 'x'.repeat(9999)]) st.no(0, { type: 'answer', text });
  st.no(-1, { type: 'answer', text: 'cat' }); st.no(0, { type: 'vote', yes: true }); st.no(0, { type: 'same', a: 0, b: 1 }); st.no(0, { type: '__proto__' });
  st.ok(0, { type: 'answer', text: ' a   cat ' }); assert.equal(st.phone(0).mine, 'a cat'); st.no(0, { type: 'answer', text: 'dog' });
  ['b', 'c', 'd'].forEach((text, i) => st.ok(i + 1, { type: 'answer', text }));
  st.until('same');
  for (const [a, b] of [[0, 0], [0, 4], [-1, 1], ['0', 1], [null, null], ['__proto__', 1]]) st.no(0, { type: 'same', a, b });
  st.ok(0, { type: 'same', a: 0, b: 1 }); st.no(0, { type: 'vote', yes: false }); st.no(1, { type: 'vote', yes: 'yes' }); st.no(1, { type: 'vote' });
});

test('no secret shows before the reveal', () => {
  const words = ['zebrafish', 'quagmire', 'xylophone', 'wombat'], st = stage();
  const leaks = (seat) => { const all = JSON.stringify([st.table(), st.events, SEATS.filter((i) => i !== seat).map((i) => st.phone(i))]); return all.includes(words[seat]); };
  words.forEach((text, i) => { st.ok(i, { type: 'answer', text }); SEATS.forEach((j) => assert.equal(leaks(j), false)); });
  for (let n = 0; n <= 4; n++) { // suitcases open one at a time
    const t = st.table(), open = t.answers.filter((a) => a !== null);
    assert.equal(open.length, n); assert.equal(t.groups, null); assert.equal(t.outcome, null);
    SEATS.forEach((i) => { if (t.answers[i] === null) assert.equal(leaks(i), false); });
    st.tick();
  }
  assert.equal(st.s.phase, 'same');
});

test('twelve different questions, ties share the win', () => {
  const play = (list) => { const st = stage(7), seen = new Set(); while (st.s.phase !== 'end') { seen.add(st.table().question); assert.equal(game.over(st.s), null); st.write(list); st.until('score'); st.tick(); } assert.equal(seen.size, ROUNDS); return game.over(st.s); };
  const two = play(['cat', 'cat', 'dog', 'cow']); assert.deepEqual(two.winners, [0, 1]); assert.match(two.headline, /room for you both/);
  assert.deepEqual(play(['a1', 'b1', 'c1', 'd1']).winners, SEATS);
  const st = stage(); st.s.phase = 'end'; st.s.scores = [3, 5, 2, 4]; assert.deepEqual(game.over(st.s).winners, [1]);
});

test('the deck: at least 150 questions, each with 5 to 7 different short answers', () => {
  assert.ok(QUESTIONS.length >= 150); assert.equal(new Set(QUESTIONS.map((q) => key(q.q))).size, QUESTIONS.length);
  for (const { q, answers } of QUESTIONS) {
    assert.ok(q.length <= 75, q); assert.ok(answers.length >= 5 && answers.length <= 7, q);
    assert.equal(new Set(answers.map((a) => key(a.text))).size, answers.length, q);
    answers.forEach((a) => assert.ok(a.text.length <= MAX_LEN && a.weight > 0, a.text));
  }
});
