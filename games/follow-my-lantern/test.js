'use strict';
// node --test games/follow-my-lantern/test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game.js');
const { makeRng, clone } = require('../../lib/session');
const SEATS = [0, 1, 2, 3];

const BOARD = ['candle', 'honey', 'bee', 'sock', 'moon', 'ladder', 'piano', 'river', 'café', 'button', 'ice', 'tractor'];
const OWNERS = [0, 1, 0, null, 0, 1, null, 1, null, null, null, null];

function stage(seed = 1) {
  const st = { timer: null, events: [] };
  st.ctx = { players: SEATS.map((seat) => ({ seat, name: 'P' + seat })), rng: makeRng({ s: seed }), timer: (ms, name) => { st.timer = { ms, name }; }, clearTimer: () => { st.timer = null; }, timeLeft: () => st.timer && st.timer.ms, emit: (name, data) => st.events.push({ name, data: clone(data) }) };
  st.s = game.init(st.ctx);
  st.board = () => { st.s.words = BOARD.slice(); st.s.owners = OWNERS.slice(); };
  st.board();
  st.act = (seat, a) => { const before = JSON.stringify(st.s), r = game.action(st.s, seat, a, st.ctx); if (typeof r === 'string') assert.equal(JSON.stringify(st.s), before); return r; };
  st.ok = (seat, a) => assert.equal(st.act(seat, a), undefined);
  st.no = (seat, a) => assert.equal(typeof st.act(seat, a), 'string', 'should refuse ' + JSON.stringify(a));
  st.clue = (seat, word) => st.ok(seat, { type: 'clue', word });
  st.pick = (seat, ...picks) => st.ok(seat, { type: 'pick', picks });
  st.tick = () => { const t = st.timer; assert.ok(t, 'a timer must run'); st.timer = null; game.timeout(st.s, t.name, st.ctx); };
  st.table = () => clone(game.table(st.s)); st.phone = (i) => clone(game.phone(st.s, i));
  return st;
}

test('the example: wax leads to candle, bee and honey', () => {
  const st = stage();
  assert.deepEqual(st.table().waiting, [0, 1]);
  assert.equal(st.timer.ms, 90000);
  st.clue(0, 'wax'); st.clue(1, 'climb');
  assert.equal(st.table().phase, 'guess'); assert.deepEqual(st.table().waiting, [2, 3]); assert.equal(st.timer.ms, 60000);
  st.pick(2, 0, 2, 1); st.pick(3, 3, 6, 8); // the Hedgehogs find nothing
  let t = st.table();
  assert.equal(t.phase, 'show'); assert.equal(t.turn, 0); assert.deepEqual(t.picks, [[0, 2, 1], null]);
  assert.deepEqual(t.owners.slice(0, 4), [0, 1, 0, 'dark']); assert.deepEqual(t.teams.map((x) => x.score), [0, 0]);
  st.tick(); t = st.table();
  assert.equal(t.turn, 1); assert.deepEqual(t.picks[1], [3, 6, 8]); assert.equal(t.owners[3], null); assert.equal(t.owners[4], 'dark');
  st.tick(); t = st.table();
  assert.equal(t.phase, 'score'); assert.deepEqual(t.gain, [2, 1]); assert.deepEqual(t.teams.map((x) => x.score), [2, 1]);
  assert.deepEqual(t.owners, OWNERS);
  st.tick(); t = st.table();
  assert.equal(t.round, 2); assert.deepEqual(t.waiting, [2, 3]); assert.equal(t.gain, null); // partners swap jobs
  assert.deepEqual(st.events.map((e) => e.name), ['round', 'clues', 'show', 'show', 'score', 'round']);
});

test('both teams picking the same word: each pick scores by itself', () => {
  const st = stage();
  st.clue(1, 'sweet'); st.clue(0, 'wax');
  st.pick(3, 1, 0, 3); st.pick(2, 0, 1, 3);
  st.tick(); st.tick();
  assert.deepEqual(st.table().gain, [2, 2]);
});

function end(moths, hogs) {
  const st = stage();
  for (let r = 1; r <= 8; r++) {
    st.board();
    const g = r % 2 ? [0, 1, 2, 3] : [2, 3, 0, 1];
    st.clue(g[0], 'wax'); st.clue(g[1], 'climb');
    st.pick(g[2], ...moths); st.pick(g[3], ...hogs);
    st.tick(); st.tick(); assert.equal(st.table().phase, 'score'); assert.equal(game.over(st.s), null);
    st.tick();
  }
  assert.equal(st.table().phase, 'over'); assert.equal(st.timer, null);
  return st;
}
test('the winning pair, and a tie that all four share', () => {
  let st = end([0, 2, 4], [1, 3, 6]);
  assert.deepEqual(st.table().winners, [0]); assert.deepEqual(game.over(st.s).winners, [0, 2]); assert.deepEqual(st.phone(3).scores, [24, 8]);
  st = end([3, 6, 8], [1, 5, 7]);
  assert.deepEqual(game.over(st.s).winners, [1, 3]);
  st = end([0, 2, 4], [1, 5, 7]);
  assert.deepEqual(st.table().winners, [0, 1]); assert.deepEqual(game.over(st.s).winners, SEATS);
});

test('timeouts: no clue, one clue, no picks', () => {
  let st = stage(); st.tick();
  assert.equal(st.table().phase, 'score'); assert.deepEqual(st.table().gain, [0, 0]); assert.deepEqual(st.table().picks, [null, null]);

  st = stage(); st.clue(1, 'climb'); st.tick();
  assert.equal(st.table().phase, 'guess'); assert.deepEqual(st.table().waiting, [3]); assert.equal(st.table().teams[0].clue, null);
  st.no(2, { type: 'pick', picks: [0, 1, 2] });
  st.pick(3, 1, 5, 0);
  assert.equal(st.table().turn, 1); st.tick(); assert.deepEqual(st.table().gain, [1, 2]);

  st = stage(); st.clue(0, 'wax'); st.clue(1, 'climb'); st.pick(2, 0, 2, 4); st.tick();
  assert.equal(st.table().turn, 0); st.tick(); assert.equal(st.table().phase, 'score'); assert.deepEqual(st.table().gain, [3, 0]);

  st = stage(); st.clue(0, 'wax'); st.clue(1, 'climb'); st.tick();
  assert.equal(st.table().phase, 'score'); assert.deepEqual(st.table().gain, [0, 0]);
});

test('clue refusals', () => {
  const st = stage();
  for (const word of [undefined, null, 5, {}, ['wax'], '', ' ', 'a', '--', "'-'", 'two words', 'wax1', 'wax!', 'x'.repeat(17), 'x'.repeat(9999),
    'candle', 'CANDLE', 'Cafe', 'CAFÉ', 'candles', 'candlelight', 'can-dle', 'hone', 'moonlight', 'bee', 'ice']) st.no(0, { type: 'clue', word });
  for (const word of ['wax', 'ox', 'beeswax', 'nice', 'can', "o'clock", 'well-being', 'crème', 'x'.repeat(16)]) assert.equal(game.checkClue(word, BOARD).word, word);
  st.clue(0, '  Wax ');
  assert.equal(st.phone(0).clue, 'wax');
  st.no(0, { type: 'clue', word: 'flame' }); // final once sent
});

test('bad input and wrong seats are refused', () => {
  const st = stage();
  for (const a of [null, 7, {}, { type: 'x' }, { type: '__proto__' }]) st.no(0, a);
  for (const seat of [-1, 2, 3, 4, '0', null]) st.no(seat, { type: 'clue', word: 'wax' });
  st.no(2, { type: 'pick', picks: [0, 1, 2] });
  st.clue(0, 'wax'); st.clue(1, 'climb');
  for (const picks of [undefined, null, 'abc', {}, [], [0, 1], [0, 1, 2, 3], [0, 0, 1], [0, 1, 12], [-1, 0, 1], [0, 1, 1.5], ['0', 1, 2], [null, 1, 2]]) st.no(2, { type: 'pick', picks });
  for (const seat of [-1, 0, 1]) st.no(seat, { type: 'pick', picks: [0, 1, 2] });
  st.no(0, { type: 'clue', word: 'flame' });
  st.pick(2, 0, 1, 2); st.no(2, { type: 'pick', picks: [3, 4, 5] });
});

test('secrets stay secret', () => {
  // Two forests with other owners must look the same to the table and to both guessers.
  const a = stage(), b = stage(); b.s.owners = [...OWNERS].reverse();
  const same = () => { assert.deepEqual(a.table(), b.table()); [2, 3].forEach((i) => assert.deepEqual(a.phone(i), b.phone(i))); assert.deepEqual(a.events, b.events); };
  same();
  assert.deepEqual(a.phone(0).own, [0, 2, 4]); assert.deepEqual(a.phone(0).rivals, [1, 5, 7]); assert.deepEqual(a.phone(1).own, [1, 5, 7]);
  assert.equal(a.phone(2).own, null); assert.equal(a.phone(3).rivals, null);

  [a, b].forEach((st) => st.clue(0, 'wax')); same();
  assert.equal(a.table().teams[0].ready, true);
  for (const v of [a.table(), a.phone(1), a.phone(2), a.phone(3), a.events]) assert.ok(!JSON.stringify(v).includes('wax'));

  [a, b].forEach((st) => st.clue(1, 'climb')); same();
  assert.equal(a.phone(2).clue, 'wax'); assert.equal(a.table().teams[1].clue, 'climb');

  // Nobody else can tell which words were picked, only that they were.
  a.pick(2, 0, 2, 1); b.pick(2, 9, 10, 11);
  assert.deepEqual(a.table(), b.table()); assert.deepEqual(a.phone(3), b.phone(3)); assert.deepEqual(a.phone(0).picks, null); assert.deepEqual(a.phone(2).picks, [0, 2, 1]);
  assert.deepEqual(a.events, b.events);

  a.pick(3, 3, 6, 8); // the Hedgehogs' words stay dark until their turn
  assert.equal(a.table().picks[1], null); assert.equal(a.phone(1).picks, null); assert.deepEqual(a.phone(0).picks, [0, 2, 1]); assert.equal(a.phone(0).own, null);
  a.tick(); assert.deepEqual(a.phone(1).picks, [3, 6, 8]);
});

test('no word comes back within a game', () => {
  for (let seed = 1; seed < 20; seed++) {
    const st = stage(seed); st.s = game.init(st.ctx);
    const seen = [];
    for (let r = 1; r <= 8; r++) {
      seen.push(...st.s.words);
      for (const t of [0, 1, null]) assert.equal(st.s.owners.filter((o) => o === t).length, t === null ? 6 : 3);
      st.tick(); st.tick();
    }
    assert.equal(new Set(seen).size, 96);
  }
});

test('the robots give allowed clues, avoid the rivals and mostly help their partner', () => {
  const rng = makeRng({ s: 5 }), words = require('./words.js'), ties = new Map(words.map((e) => [e.w, e.t.map((x) => x.toLowerCase())]));
  let own = 0, rival = 0, bad = 0, n = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const st = stage(seed); st.s = game.init(st.ctx);
    for (const i of [0, 1]) {
      const v = st.phone(i), a = game.bot(v, i, rng);
      st.ok(i, a); if (v.rivals.some((k) => ties.get(v.words[k]).includes(a.word))) bad++;
    }
    const o = st.s.owners;
    for (const i of [2, 3]) { const a = game.bot(st.phone(i), i, rng); st.ok(i, a); n++; for (const k of a.picks) { if (o[k] === i % 2) own++; else if (o[k] !== null) rival++; } }
  }
  assert.ok(bad <= 8, `clues that also fit a rival word: ${bad}`);
  assert.ok(own / n > 1.1 && own > rival * 1.5, `own ${own / n}, rival ${rival / n}`);
});
