'use strict';
const { test } = require('node:test'), assert = require('node:assert').strict;
const { Session } = require('../lib/session'), trouble = require('./trouble/game.js');
const players = [0, 1, 2, 3].map((seat) => ({ seat, name: 'P' + seat, color: '#fff', shape: 'circle' }));
function fake() { const c = { t: 1000, jobs: new Set(), now: () => c.t, set: (fn, ms) => { const j = { fn, at: c.t + ms }; c.jobs.add(j); return j; }, clear: (j) => c.jobs.delete(j),
  run(ms, late = 0) { const end = c.t + ms; for (;;) { const j = [...c.jobs].sort((a, b) => a.at - b.at)[0]; if (!j || j.at > end) break; c.jobs.delete(j); c.t = Math.max(c.t, j.at) + late; j.fn(); } c.t = Math.max(c.t, end); } }; return c; }
const open = (clock, game = trouble, more) => new Session({ game, slug: 'trouble', players, seed: 3, clock, ...more });

test('a refused or crashing move changes nothing, not even the timer', () => {
  const c = fake(), s = open(c); s.act(0, { type: 'timer', ms: 10000 }); c.run(4000);
  const before = JSON.stringify(s.state);
  assert.equal(typeof s.act(0, { type: 'nonsense' }), 'string');
  assert.throws(() => s.act(0, { type: 'throw' }));
  for (const part of ['table', 'phone', 'over']) assert.throws(() => s.act(0, { type: 'bad', part }), /test:/, part);
  assert.equal(JSON.stringify(s.state), before); assert.equal(s.timeLeft(), 6000); assert.equal(c.jobs.size, 1);
  c.run(6000); assert.equal(s.state.note, 'plain');
});
test('the public id of a game does not give away its shuffle', () => { assert.ok(!open(fake(), trouble, { seed: 123456789 }).id.includes('123456789')); });
test('an empty refusal is still a refusal', () => { const s = open(fake()); assert.ok(s.act(0, { type: 'empty' })); assert.equal(s.state.score, 0); });
test('a timeout that throws is tried again after a while, and one that returns a text counts', () => {
  const c = fake(), s = open(c); s.act(0, { type: 'boom' });
  assert.throws(() => c.run(100), /timeout threw/); assert.equal(s.state.score, 0); assert.ok(s.timeLeft() >= 1000, 'does not spin'); assert.equal(c.jobs.size, 1);
  assert.throws(() => c.run(20000), /timeout threw/); c.run(20000); assert.equal(s.state.note, 'boom');
  s.act(0, { type: 'text' }); c.run(50); assert.equal(s.state.note, 'text');
});
test('a pause holds the timer for as long as it lasts', () => {
  const c = fake(), s = open(c); s.act(0, { type: 'timer', ms: 5000 }); c.run(2000); s.pause(); s.pause(); c.run(3600000);
  assert.equal(s.timeLeft(), 3000); assert.equal(s.act(0, { type: 'done' }), 'The game is paused.'); s.resume(); s.resume(); assert.equal(c.jobs.size, 1); c.run(2999); assert.equal(s.state.note, ''); c.run(1); assert.equal(s.state.note, 'plain');
});
test('when the Mac slept through a timer, the game pauses instead of moving on', () => {
  const c = fake(), s = open(c); s.act(0, { type: 'timer', ms: 5000 }); c.run(5000, 600000);
  assert.equal(s.paused, true); assert.equal(s.state.note, ''); assert.ok(s.timeLeft() >= 5000); s.resume(); c.run(5000); assert.equal(s.state.note, 'plain');
});
test('a game that fails to start leaves no timer behind, and impossible timers are refused', () => {
  const c = fake(); assert.throws(() => open(c, { ...trouble, init(ctx) { ctx.timer(100, 'x'); throw new Error('no'); } })); assert.equal(c.jobs.size, 0);
  assert.throws(() => open(c, { ...trouble, table() { throw new Error('no view'); } }), /no view/);
  const s = open(c); for (const ms of [Infinity, NaN, -1, 0]) assert.throws(() => s.setTimer(ms, 'x')); s.setTimer(1e12, 'long'); assert.ok([...c.jobs][0].at < 2 ** 32, 'longer than a computer timer can hold');
});
test('a saved game must be whole before it is reopened', () => {
  const s = open(fake()); s.act(0, { type: 'timer', ms: 5000 }); const good = JSON.parse(JSON.stringify(s.save()));
  const again = open(fake(), trouble, { players: good.players, saved: good }); assert.equal(again.timeLeft(), 5000); assert.equal(again.paused, true);
  for (const hurt of [{ state: null }, { state: {} }, { box: null }, { box: {} }, { id: null }]) assert.throws(() => open(fake(), trouble, { players: good.players, saved: { ...good, ...hurt } }), undefined, JSON.stringify(hurt));
  for (const timerInfo of [{ name: 'plain', dur: null, left: null }, { name: 'plain', dur: 'x', left: -4 }, 7]) { const c = fake(), t = open(c, trouble, { players: good.players, saved: { ...good, timerInfo } }); t.resume(); assert.ok(c.jobs.size === 1 && [...c.jobs][0].at >= 2000, 'a damaged timer still ends'); }
});
