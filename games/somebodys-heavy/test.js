'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const g = require('./game.js'), { Session, makeRng, clone } = require('../../lib/session');
const { C, MS, relic, floorIds, weigh, worth, rollStrands, resolveReach, goesDeeper, clueFor, nextSafe, snapLosses, judge, standings } = g.rules;
const SEATS = [0, 1, 2, 3], NAMES = ['Ana', 'Ben', 'Carla', 'Dan'];
const LOCK = ['deal', 'reach', 'vote', 'throw'];

// A hand-cranked table: strands and frays are chosen by the test, timers fire when it says so.
class Table {
  constructor({ strands, frays = [], seed = 1 } = {}) {
    this.T = null; this.events = []; this.log = []; this.frays = frays.slice(); this.trace = null;
    const rng = makeRng({ s: seed }), pick = rng.pick;
    rng.pick = (l) => (typeof l[0] === 'number' && this.frays.length ? this.frays.shift() : pick(l));
    this.ctx = { players: NAMES.map((name, seat) => ({ seat, name })), rng, timer: (ms, name) => { assert.ok(ms > 0); this.T = { ms, name }; }, clearTimer: () => { this.T = null; }, timeLeft: () => 0, emit: (name, data) => this.events.push(clone({ name, data: data === undefined ? null : data })) };
    this.s = g.init(this.ctx); if (strands) this.s.strands = strands.slice();
    this.note();
  }
  note() { if (this.trace) this.trace.push(clone({ table: g.table(this.s), ms: this.T && this.T.ms, events: this.events.splice(0), phones: (this.eyes || []).map((i) => g.phone(this.s, i)) })); } // eyes: whose phones to record as well
  act(seat, a) { const r = g.action(this.s, seat, a, this.ctx); if (r == null) this.note(); return r; }
  ok(seat, a) { assert.equal(this.act(seat, a), undefined, JSON.stringify(a)); }
  fire() { const t = this.T; assert.ok(t, 'a timer should be running in ' + this.s.phase); this.T = null; g.timeout(this.s, t.name, this.ctx); this.note(); }
  to(phase, step) { let n = 0; while (this.s.phase !== phase || (step && this.s.step !== step)) { assert.ok(n++ < 200, `never reached ${phase}, stuck in ${this.s.phase}`); this.fire(); } return this; }
  all(type, key, list) { list.forEach((v, i) => this.ok(i, { type, [key]: v })); return this; }
  deal(claims) { this.to('deal'); return this.all('post', 'claim', claims); }
  reach(list) { this.to('reach'); return this.all('reach', 'relic', list.map((x) => x || 'none')); }
  vote(up) { this.to('vote'); return this.all('vote', 'deeper', up.map((x) => x === 'd')); }
  throws(list) { this.to('throw'); list.forEach((x, i) => this.ok(i, !x ? { type: 'nothing' } : typeof x === 'number' ? { type: 'search', target: x - 1 } : { type: 'throw', relic: x })); return this; }
  view() { return g.table(this.s); }
  done() { return this.view().show; }
}
const outcome = (t) => { let n = 0; while (!t.s.result) { assert.ok(n++ < 100); t.fire(); } return t.s.result; };
function exampleOne(t, search = true) {
  t.deal([4, 2, 5, 8]); assert.equal(t.view().claimSum, 19);
  t.reach(['1-5', '1-5', '1-4', '1-3']).to('grab', 'load'); assert.equal(t.view().load, 7);
  t.vote(['d', 'd', 'd', 'u']).to('voteReveal', 'count'); assert.deepEqual([t.done().deeper, t.done().up, t.done().goes], [3, 1, 'deeper']);
  t.reach(['2-5', '2-4', '2-3', '2-2']).to('grab', 'load'); assert.equal(t.view().load, 21);
  t.vote(['u', 'u', 'd', 'u']).to('argue'); assert.equal(t.view().haulsLeft, 2);
  t.throws([null, null, null, '1-3']).to('throwReveal', 'fall'); assert.equal(t.done().line, 'One thing fell. Three of you threw nothing.'); assert.equal(t.view().load, 18);
  t.to('hold', 'fray'); assert.equal(t.done().clue.key, 'creaking'); assert.deepEqual(t.s.strands, [6, 3, 3, 4]);
  t.to('argue'); t.ok(2, { type: 'claim', claim: 3 }); assert.equal(t.view().claimSum, 17); assert.deepEqual(t.s.lies, [1, 1, 1, 1]);
  t.throws([search ? 3 : null, null, null, null]);
}
const example = (o) => new Table({ strands: [6, 3, 7, 4], frays: [2], ...o });

test('data: 20 relics, 15 weight a floor, printed values', () => {
  const totals = [1, 2, 3, 4].map((f) => [weigh(floorIds(f)), worth(floorIds(f))]);
  assert.deepEqual(totals, [[15, 28], [15, 43], [15, 58], [15, 73]]);
  assert.deepEqual(relic('4-5'), { id: '4-5', name: 'Gold Idol', floor: 4, material: 'gold', shape: 'idol', weight: 5, value: 20 });
  assert.equal(relic('2-1').value, 4); assert.equal(relic('3-3').value, 11);
});
test('strands: 100,000 deals stay in range', () => {
  const rng = makeRng({ s: 3 }), seen = new Set();
  for (let i = 0; i < 100000; i++) { const a = rollStrands(rng), t = a.reduce((x, y) => x + y); a.forEach((v) => seen.add(v)); if (t < 12 || t > 28 || a.some((v) => v < 2 || v > 8)) assert.fail(a.join()); }
  assert.equal(seen.size, 7);
});
test('worked example, expedition 1, with the Search', () => {
  const t = example(); exampleOne(t);
  t.to('search', 'verdict'); const x = t.done(); assert.deepEqual([x.searcher, x.target, x.weight, x.verdict.correct, x.verdict.relic.name], [0, 2, 7, true, 'Clay Urn']); assert.equal(t.view().load, 14);
  t.to('hold', 'clue'); assert.equal(t.done().clue.key, 'creaking'); assert.equal(t.view().floor, 0);
  assert.deepEqual(outcome(t).gained, [14 + 8, 11, 8, 6 + 3]); // Ana's right Search pays the Clay Urn (8), Dan's thrown Clay Drum pays its weight (3)
  assert.equal(t.s.result.outcome, 'surface'); assert.deepEqual(t.s.lies, [2, 2, 1, 2]);
});
test('worked example without the Search snaps and banks nothing', () => {
  const t = example(); exampleOne(t, false); assert.deepEqual(outcome(t).gained, [0, 0, 0, 0]); assert.equal(t.s.result.outcome, 'snap');
  assert.equal(t.view().show.rope, 16); assert.equal(t.view().show.load, 18);
});
function fullGame() {
  const t = example(); exampleOne(t);
  t.to('deal'); assert.equal(t.s.expedition, 2); t.s.strands = [3, 3, 3, 3];
  t.deal([5, 5, 5, 5]).reach(['1-1', '1-2', '1-5', '1-3']).vote(['d', 'd', 'd', 'd']).reach([null, null, '2-5', null]).vote(['u', 'u', 'u', 'u']).throws([null, null, null, null]);
  assert.deepEqual(outcome(t).gained, [0, 0, 0, 0]);
  t.to('deal'); t.s.strands = [7, 7, 7, 7]; t.frays = [0];
  t.deal([7, 7, 7, 7]).reach([null, '1-5', '1-4', '1-1']).vote(['d', 'd', 'u', 'u']).reach(['2-3', null, '2-5', '2-4']).vote(['u', 'u', 'u', 'u']).throws([null, null, null, null]).throws([null, null, null, null]);
  assert.deepEqual(outcome(t).gained, [16, 22, 44, 24]); /* 8, 11, 22, 12, twice */ return t.to('final');
}
test('full game ends 38, 33, 52, 33 and Carla wins', () => {
  const t = fullGame(), r = g.over(t.s); assert.deepEqual(t.s.total, [38, 33, 52, 33]); assert.deepEqual(r.winners, [2]); assert.match(r.headline, /Carla/);
  const f = t.done(); assert.deepEqual(f.order.map((o) => [o.seat, o.place]), [[2, 1], [0, 2], [3, 3], [1, 4]]); // Ben and Dan: 33 coins and 3 lies each, but Dan's best trip is 24 and Ben's 22
  assert.deepEqual(f.order.find((o) => o.seat === 0).banks, [22, 0, 16]);
  assert.equal(f.awards.find((a) => a.key === 'butterfingers').value, 1); assert.deepEqual(f.awards.find((a) => a.key === 'butterfingers').seats, [0, 1]);
  assert.deepEqual([f.awards.find((a) => a.key === 'generous').seats, f.awards.find((a) => a.key === 'generous').value], [[3], 3]);
  assert.deepEqual([f.awards.find((a) => a.key === 'pockets').seats, f.awards.find((a) => a.key === 'pockets').value], [[2], 10]);
});
test('reach: all 1,296 combinations', () => {
  const opts = [...floorIds(1), 'none'];
  for (const a of opts) for (const b of opts) for (const c of opts) for (const d of opts) {
    const r = [a, b, c, d], o = resolveReach(r, floorIds(1));
    for (const id of floorIds(1)) { const n = r.filter((x) => x === id).length; assert.ok((n === 1) === o.taken.includes(id) && (n > 1) === o.crumbled.includes(id) && (n === 0) === o.left.includes(id)); }
  }
});
test('vote: all 16 combinations, and none on floor 4', () => {
  for (let m = 0; m < 16; m++) { const v = SEATS.map((i) => !!(m >> i & 1)); assert.equal(goesDeeper(v), v.filter(Boolean).length >= 2); }
  const t = new Table({ strands: [8, 8, 6, 6] }); t.deal([8, 8, 8, 8]);
  for (const f of [1, 2, 3]) t.reach([f + '-1', null, null, null]).vote(['d', 'd', 'u', 'u']);
  t.reach(['4-1', null, null, null]); const seen = []; while (t.s.phase !== 'argue') { t.fire(); seen.push(t.s.phase); } assert.ok(!seen.includes('vote') && !seen.includes('talk')); assert.equal(t.view().haulsLeft, 4);
});
test('rope limits and clues', () => {
  assert.deepEqual([0, 1, 2, 5, 6, 20].map(clueFor), ['screaming', 'screaming', 'creaking', 'creaking', 'calm', 'calm']);
  for (const [strands, held] of [[[2, 2, 2, 3], true], [[2, 2, 2, 2], false]]) { // load 9 against rope 9, then rope 8
    const t = new Table({ strands }); t.deal([1, 1, 1, 1]).reach(['1-5', '1-4', null, null]).vote(['u', 'u', 'u', 'u']).throws([null, null, null, null]); t.to('haul', 'silence').fire();
    assert.equal(t.s.phase, held ? 'hold' : 'snap'); if (held) assert.equal(t.done().clue.key, 'screaming');
  }
});
test('snap losses: half rounded up, best first; ties for heaviest lose all', () => {
  const big = ['4-5', '3-5', '2-5', '1-5'], bags = [[], ['1-1'], ['1-1', '2-1'], ['1-1', '2-1', '3-1'], ['1-1', '2-1', '3-1', '4-1'], ['1-1', '2-1', '3-1', '4-1', '1-2']];
  bags.forEach((b, n) => { const l = snapLosses([b, big, [], []]); assert.equal(l[0].length, [0, 1, 1, 2, 2, 3][n]); const keep = b.filter((id) => !l[0].includes(id)); assert.ok(l[0].every((x) => keep.every((k) => relic(x).value >= relic(k).value))); assert.equal(l[1].length, 4); });
  assert.deepEqual(snapLosses([['1-5'], ['2-5'], ['1-1'], []]).map((x) => x.length), [1, 1, 1, 0]);
  assert.deepEqual(snapLosses([['1-3', '1-2'], ['2-3', '2-2'], ['3-4', '3-1'], ['4-1', '4-4']]).map((x) => x.length), [2, 2, 2, 2]);
  assert.deepEqual(snapLosses([['1-5', '3-3'], big, [], []])[0], ['1-5']); // both worth 11: the heavier goes first
});
const S = (target) => ({ kind: 'search', target }), N = { kind: 'nothing' };
test('search: right, wrong, tied, mutual, doubled, and caught-and-wrong', () => {
  const bags = [['1-1', '2-1'], ['2-5', '1-5'], ['1-3'], []];
  assert.deepEqual(judge(bags, [S(1), N, N, N]).map((x) => [x.correct, x.payer, x.lost]), [[true, 1, '2-5']]); // equal weight: the more valuable is lost
  assert.deepEqual(judge(bags, [S(3), N, N, N]).map((x) => [x.correct, x.payer, x.lost, x.bag.length]), [[false, 0, '2-1', 0]]);
  assert.deepEqual(judge([['1-5'], ['2-5'], [], []], [S(1), N, N, N]).map((x) => [x.correct, x.payer]), [[true, 1]]);
  assert.deepEqual(judge(bags, [S(1), N, S(1), N]).map((x) => [x.correct, x.already, x.lost]), [[true, false, '2-5'], [true, true, null]]);
  const m = judge([['1-2', '1-1'], ['1-5', '1-3'], [], []], [S(1), S(0), N, N]); // 1 is caught and also wrong: two relics
  assert.deepEqual(m.map((x) => [x.correct, x.payer, x.lost]), [[true, 1, '1-5'], [false, 1, '1-3']]);
  assert.deepEqual(judge([['1-4'], ['1-1'], [], []], [S(1), S(0), N, N]).map((x) => [x.payer, x.lost]), [[0, '1-4'], [0, null]]); // nothing left to lose
});
test('a Search is spent once, needs a relic and another player', () => {
  const t = example(); exampleOne(t); t.to('deal'); t.s.strands = [8, 8, 6, 6];
  t.deal([5, 5, 5, 5]).reach(['1-1', '1-2', null, '1-3']).vote(['u', 'u', 'u', 'u']).to('throw');
  assert.match(t.act(0, { type: 'search', target: 1 }), /used/); assert.match(t.act(2, { type: 'search', target: 1 }), /relic/); assert.match(t.act(1, { type: 'search', target: 1 }), /other three/);
  assert.equal(g.phone(t.s, 0).ask.canSearch, false); assert.match(t.act(1, { type: 'throw', relic: '1-1' }), /not in your bag/);
});
test('certain haul: 15 seconds, and never wrong in 100,000 random climbs', () => {
  const t = new Table(); t.deal([5, 5, 5, 5]).reach(['1-5', '1-4', null, null]).vote(['u', 'u', 'u', 'u']).to('argue'); assert.equal(t.view().certain, true); assert.equal(t.T.ms, 15000);
  const u = new Table(); u.deal([5, 5, 5, 5]).reach(['1-5', '1-4', '1-3', '1-1']).vote(['u', 'u', 'u', 'u']).to('argue'); assert.equal(u.view().certain, false); assert.equal(u.T.ms, 40000);
  const rng = makeRng({ s: 9 }); let certain = 0; // rules only, so that it is quick
  for (let k = 0; k < 100000; k++) {
    let strands = rollStrands(rng), load = rng.range(1, 45), safe = C.ROPE_MIN;
    for (let h = 0; h < 4 && load > 0; h++) {
      const sure = load <= safe, spare = strands.reduce((a, b) => a + b) - load; if (sure) { certain++; assert.ok(spare >= 0); } if (spare < 0) break;
      safe = nextSafe(safe, load, clueFor(spare)); const i = rng.pick(SEATS.filter((x) => strands[x])); strands = strands.map((v, x) => (x === i ? Math.max(0, v - C.FRAY_LOSS) : v)); load = Math.max(0, load - rng.range(0, 5));
    }
  }
  assert.ok(certain > 10000);
});
test('empty cage goes straight to the surface', () => {
  const t = new Table(); t.deal([5, 5, 5, 5]).reach([null, null, null, null]).to('grab', 'load'); assert.deepEqual(t.done().lines, ['Nobody took a thing. Are you all well?']);
  t.vote(['u', 'u', 'u', 'u']).to('surface'); assert.equal(t.done().empty, true); assert.equal(t.s.hauls.length, 0); assert.deepEqual(outcome(t).gained, [0, 0, 0, 0]);
  const u = new Table(); u.deal([5, 5, 5, 5]).reach(['1-1', null, null, null]).vote(['d', 'd', 'd', 'd']).reach([null, null, null, null]).vote(['u', 'u', 'u', 'u']).throws(['1-1', null, null, null]);
  while (u.s.phase !== 'surface') { u.fire(); assert.notEqual(u.s.phase, 'haul'); } assert.equal(u.done().empty, true); u.to('confession', 'throws'); assert.equal(u.done().strands.rows[0].result, 'empty'); assert.deepEqual(u.done().throws.rows[0].choices.map((c) => c.kind), ['throw', 'empty', 'empty', 'empty']);
});
test('fray on a small strand stops at 0', () => {
  const t = new Table({ strands: [2, 8, 8, 8], frays: [0] }); t.deal([5, 5, 5, 5]).reach(['1-1', null, null, null]).vote(['d', 'd', 'd', 'd']).reach([null, null, null, null]).vote(['u', 'u', 'u', 'u']).throws([null, null, null, null]).to('hold', 'fray');
  assert.equal(t.s.strands[0], 0); assert.equal(g.phone(t.s, 0).result.text, 'Your strand frayed: 2 to 0.'); assert.equal(g.phone(t.s, 1).result.text, 'Your strand did not fray. Still 8.');
});
test('ties: fewest lies, then best single expedition, then shared', () => {
  const base = clone(new Table().s), end = (o) => ({ ...base, phase: 'final', ...o });
  const a = end({ total: [20, 20, 5, 0], lies: [3, 1, 0, 0], banks: [[20, 20, 5, 0]] }); assert.deepEqual(g.over(a).winners, [1]); assert.equal(standings(a).decidedBy, 'lies');
  const b = end({ total: [20, 20, 5, 0], lies: [1, 1, 0, 0], banks: [[15, 10, 5, 0], [5, 10, 0, 0]] }); assert.deepEqual(g.over(b).winners, [0]); assert.equal(standings(b).decidedBy, 'best');
  const c = end({ total: [20, 20, 5, 0], lies: [1, 1, 0, 0], banks: [[20, 20, 5, 0]] }); assert.deepEqual(g.over(c).winners, [0, 1]); assert.deepEqual(standings(c).order.map((o) => o.place), [1, 1, 3, 4]);
  assert.deepEqual(standings(c).awards, []);
});
test('talk ends at once with four Ready, never with three; Ready can be taken back; claims freeze', () => {
  const t = new Table(); t.deal([5, 5, 5, 5]).to('haggle'); [0, 1, 2].forEach((i) => t.ok(i, { type: 'ready', on: true })); assert.equal(t.s.phase, 'haggle'); assert.deepEqual(t.view().waiting, [3]);
  t.ok(0, { type: 'ready', on: false }); t.ok(3, { type: 'ready', on: true }); assert.equal(t.s.phase, 'haggle'); t.ok(0, { type: 'claim', claim: 0 }); assert.equal(t.view().players[0].claim, 0);
  t.ok(0, { type: 'ready', on: true }); assert.equal(t.s.phase, 'reach'); assert.match(t.act(0, { type: 'claim', claim: 3 }), /frozen/); assert.match(t.act(0, { type: 'ready', on: true }), /ready/);
});
test('timeouts: talk, confession and scores move on alone; secret choices wait for ever and are never filled in', () => {
  const t = new Table(); let guard = 0; const saw = new Set();
  while (t.s.expedition === 1) {
    assert.ok(guard++ < 300);
    if (LOCK.includes(t.s.phase)) {
      saw.add(t.s.phase); assert.equal(t.T, null, 'no timer may choose for a player');
      const move = (i) => ({ deal: { type: 'post', claim: 4 }, reach: { type: 'reach', relic: t.s.floor + '-' + (i + 1) }, vote: { type: 'vote', deeper: false }, throw: { type: 'nothing' } })[t.s.phase], p = t.s.phase;
      [0, 1, 2].forEach((i) => t.ok(i, move(i))); assert.equal(t.s.phase, p); assert.deepEqual(t.view().waiting, [3]); assert.match(t.act(0, move(0)), /already/); t.ok(3, move(3));
    } else t.fire();
  }
  assert.equal(saw.size, 4); assert.equal(t.s.phase, 'deal');
});
test('bad moves are refused in words', () => {
  const t = new Table(); for (const claim of [-1, 9, 2.5, '3', null, undefined, NaN]) assert.equal(typeof t.act(0, { type: 'post', claim }), 'string');
  assert.equal(typeof t.act(0, { type: 'post', claim: 3, turn: 99 }), 'string'); assert.equal(typeof t.act(0, { type: 'vote', deeper: true }), 'string'); assert.equal(typeof t.act(-1, { type: 'post', claim: 1 }), 'string');
  t.deal([1, 1, 1, 1]).to('reach'); for (const x of ['2-1', '1-6', 'constructor', null, ['1-1']]) assert.equal(typeof t.act(0, { type: 'reach', relic: x }), 'string');
});

// ---------- secrecy ----------
// Runs the same public story with different private facts and compares everything the table is sent, with timings.
function story({ strands, reach1, throwers, swapVotes, dark }) {
  const t = new Table({ strands, frays: [throwers.fray] }); t.trace = []; t.phones = [];
  if (dark) t.ok(-1, { type: 'darkShaft', on: true });
  t.deal([4, 4, 4, 4]).reach(reach1).vote(swapVotes ? ['u', 'd', 'd', 'u'] : ['d', 'u', 'u', 'd']).reach([null, null, '2-1', null]).vote(['u', 'u', 'u', 'u']);
  t.throws(throwers.first).to('argue'); t.throws(throwers.second); return t;
}
const A = { strands: [8, 3, 6, 5], reach1: ['1-3', '1-2', '1-5', '1-5'], throwers: { first: ['1-3', null, null, null], second: [null, null, null, null], fray: 0 } };
const B = { strands: [3, 8, 5, 6], reach1: ['1-2', '1-3', '1-5', '1-5'], throwers: { first: [null, '1-3', null, null], second: [null, null, null, null], fray: 1 }, swapVotes: true };
for (const dark of [false, true]) test(`secrecy: different owners, strands, votes and throwers look the same until the bags open${dark ? ' (Dark Shaft)' : ''}`, () => {
  const a = story({ ...A, dark }), b = story({ ...B, dark });
  a.to('surface', 'light'); b.to('surface', 'light'); assert.ok(a.trace.length > 60); assert.deepEqual(a.trace, b.trace);
  a.fire(); b.fire(); assert.notDeepEqual(a.trace, b.trace, 'and then the truth comes out');
});
test('secrecy: one player changing a secret changes nobody else\'s view', () => {
  const run = (strand, reach) => { // seat 0 has another strand and reaches for another relic
    const t = new Table({ strands: [strand, 4, 5, 6] }), out = [], snap = () => out.push(clone([g.table(t.s), g.phone(t.s, 1), g.phone(t.s, 2), g.phone(t.s, 3), t.events.splice(0)]));
    snap(); t.ok(0, { type: 'post', claim: 5 }); snap(); [1, 2, 3].forEach((i) => t.ok(i, { type: 'post', claim: 5 })); snap(); while (t.s.phase !== 'reach') { t.fire(); snap(); }
    t.ok(0, { type: 'reach', relic: reach }); snap(); [1, 2, 3].forEach((i) => t.ok(i, { type: 'reach', relic: 'none' })); snap(); assert.equal(t.s.step, 'dark'); return out;
  };
  assert.deepEqual(run(2, '1-5'), run(8, 'none'));
  const vote = (d) => { const t = new Table({ strands: [5, 5, 5, 5] }); t.deal([5, 5, 5, 5]).reach(['1-1', '1-2', '1-3', '1-4']).to('vote'); t.events = []; t.ok(0, { type: 'vote', deeper: d }); const x = [clone(g.table(t.s)), ...[1, 2, 3].map((i) => clone(g.phone(t.s, i)))]; t.ok(1, { type: 'vote', deeper: true }); t.ok(2, { type: 'vote', deeper: true }); t.ok(3, { type: 'vote', deeper: true }); return clone([x, g.table(t.s), t.events]); };
  assert.deepEqual(vote(true), vote(false));
  const thr = (a) => { const t = new Table({ strands: [5, 5, 5, 5] }); t.deal([5, 5, 5, 5]).reach(['1-1', '1-2', '1-3', '1-4']).vote(['u', 'u', 'u', 'u']).to('throw'); t.events = []; t.ok(0, a); const x = [1, 2, 3].map((i) => clone(g.phone(t.s, i))); [1, 2, 3].forEach((i) => t.ok(i, { type: 'nothing' })); return clone([x, g.table(t.s), [1, 2, 3].map((i) => g.phone(t.s, i)), t.events]); };
  assert.deepEqual(thr({ type: 'throw', relic: '1-1' }), thr({ type: 'nothing' })); assert.deepEqual(thr({ type: 'search', target: 2 }), thr({ type: 'nothing' }));
});
test('secrecy: the haul gives nothing away until the silence is over', () => {
  const haul = (strands) => { const t = new Table({ strands }); t.deal([5, 5, 5, 5]).reach(['1-5', '1-4', '1-3', '1-1']).vote(['u', 'u', 'u', 'u']).throws([null, null, null, null]); t.trace = []; t.events = []; t.to('haul', 'silence'); return t; };
  const a = haul([2, 3, 3, 4]), b = haul([7, 7, 7, 7]); assert.deepEqual(a.trace, b.trace); a.fire(); b.fire(); assert.equal(a.s.phase, 'snap'); assert.equal(b.s.phase, 'hold');
});
test('snap reveal shows strands one at a time and bags only at the end', () => {
  const t = example(); exampleOne(t, false); t.to('snap', 'crack'); assert.deepEqual(t.done().strands, [null, null, null, null]); t.fire(); assert.deepEqual(t.done().strands, [6, null, null, null]); assert.equal(t.done().rope, null);
  t.to('snap', 'sum'); assert.equal(t.done().rope, 16); assert.equal(t.done().bags, null); assert.equal(g.phone(t.s, 0).result, null); t.to('snap', 'losses'); assert.equal(t.done().bags[2].heaviest, true); assert.equal(g.phone(t.s, 2).result.lost.length, 2);
});
test('Dark Shaft: no names, weights or floors of taken or thrown relics; only offered before the first claims', () => {
  const t = new Table({ strands: [8, 8, 6, 6] }); t.ok(-1, { type: 'darkShaft', on: true }); t.events = [];
  t.deal([5, 5, 5, 5]).reach(['1-5', '1-4', '1-3', '1-3']); assert.equal(typeof t.act(-1, { type: 'darkShaft', on: false }), 'string');
  t.to('grab', 'taken'); assert.ok(t.view().shaft[0].relics.every((r) => r.status === 'unknown'));
  for (const step of ['crumble', 'load']) { t.to('grab', step); assert.deepEqual(t.view().shaft[0].relics.map((r) => r.status), ['unknown', 'unknown', 'crumbled', 'unknown', 'unknown']); }
  assert.deepEqual(t.view().shaft[0].relics.map((r) => r.status), ['unknown', 'unknown', 'crumbled', 'unknown', 'unknown']); assert.equal(t.view().cage, null); assert.equal(t.view().load, 9); assert.equal(t.done().taken, null); assert.equal(t.done().left, null);
  t.vote(['u', 'u', 'u', 'u']).throws(['1-5', null, null, null]).to('throwReveal', 'fall'); assert.deepEqual([t.done().fell, t.done().relics, t.done().nothing, t.view().load], [1, null, 3, 4]);
  const h = t.view().history; assert.equal(h.floors[0].taken, null); assert.equal(h.hauls[0].relics, null); assert.ok(!/Clay Idol|Clay Urn/.test(JSON.stringify(t.events)));
});
test('save and restore keeps every phone as it was', () => {
  const clock = { now: () => 0, set: () => 1, clear() {} }, players = NAMES.map((name, seat) => ({ seat, name, color: '#fff', shape: 'circle' }));
  const s = new Session({ game: g, slug: 'x', players, seed: 5, clock }); assert.equal(s.act(1, { type: 'post', claim: 7 }), null);
  const back = new Session({ game: g, slug: 'x', clock, players, saved: clone(s.save()) }); SEATS.forEach((i) => assert.deepEqual(back.phoneView(i), s.phoneView(i))); assert.equal(back.phoneView(1).locked, true);
});
test('balance with four robots: shallow is safe, deep is deadly, and every seat is equal', () => {
  const deep = { 1: [0, 0], 2: [0, 0], 3: [0, 0], 4: [0, 0] }, wins = [0, 0, 0, 0], rng = makeRng({ s: 77 }), GAMES = 800;
  for (let k = 0; k < GAMES; k++) {
    const t = new Table({ seed: 1000 + k * 7919 }); let last = 0;
    while (t.s.phase !== 'final') {
      if (LOCK.includes(t.s.phase)) for (const i of SEATS) t.ok(i, g.bot(g.phone(t.s, i), i, rng)); else t.fire();
      if (t.s.phase === 'confession' && t.s.expedition !== last) { last = t.s.expedition; deep[t.s.depth][0]++; if (t.s.result.outcome === 'snap') deep[t.s.depth][1]++; }
    }
    const w = g.over(t.s).winners; w.forEach((i) => { wins[i] += 1 / w.length; });
  }
  const rate = (d) => deep[d][1] / deep[d][0]; assert.ok(rate(3) >= 0.35 && rate(3) <= 0.75, 'floor 3 ' + rate(3)); assert.ok(rate(2) >= 0.05 && rate(2) <= 0.45, 'floor 2 ' + rate(2)); assert.ok(rate(4) >= 0.7, 'floor 4 ' + rate(4)); assert.equal(deep[1][1], 0);
  wins.forEach((w) => assert.ok(w / GAMES > 0.18 && w / GAMES < 0.32, 'wins ' + wins));
});
// ---------- final review: two trips scored by hand, one test for each secret, and no dead ends ----------
test('two trips scored by hand', () => {
  // Trip 1: strands 5 4 6 3 (rope 18), told 5 6 6 0, so Ben (by 2) and Dan (by 3) lie.
  // Floor 1: Ana Idol, Ben Urn, Carla and Dan meet on the Drum. Load 9. A 2 to 2 vote goes deeper.
  // Floor 2: Ana Mask, Ben Idol, Carla Urn, Dan Cup. Load 9 + 12 = 21. Bags weigh 7, 9, 4, 1.
  // Lift 1: Ana throws the Bronze Mask (19 left: 5, 9, 4, 1). Carla searches Ben, the heaviest: his Bronze Idol goes. 14 on 18: 4 to spare.
  // Ana's strand frays, 5 to 1 (rope 14). She keeps saying 5, so now she lies too (by 4). Lift 2: 14 on 14 holds, screaming.
  const t = new Table({ strands: [5, 4, 6, 3], frays: [0] });
  t.deal([5, 6, 6, 0]).reach(['1-5', '1-4', '1-3', '1-3']).to('grab', 'load'); assert.equal(t.view().load, 9);
  t.vote(['d', 'd', 'u', 'u']).to('voteReveal', 'count'); assert.equal(t.done().line, 'A tie. The temple decides: down.');
  t.reach(['2-2', '2-5', '2-4', '2-1']).to('grab', 'load'); assert.equal(t.view().load, 21);
  t.vote(['u', 'u', 'u', 'd']).throws(['2-2', null, 2, null]); assert.deepEqual(t.s.hauls[0].weights, [7, 9, 4, 1]); assert.deepEqual(t.s.lies, [0, 1, 0, 1]);
  t.to('throwReveal', 'fall'); assert.deepEqual([t.view().load, t.done().nothing, t.done().searching], [19, 2, true]);
  t.to('search', 'verdict'); assert.deepEqual([t.done().verdict.correct, t.done().verdict.payer, t.done().verdict.relic.id, t.view().load], [true, 1, '2-5', 14]);
  t.to('hold', 'clue'); assert.equal(t.done().clue.key, 'creaking'); t.to('argue'); assert.equal(t.view().certain, false); // S = max(12, 14 + 2) - 4 = 12
  t.throws([null, null, null, null]).to('hold', 'clue'); assert.equal(t.done().clue.key, 'screaming');
  assert.deepEqual(outcome(t).gained, [11 + 2, 8, 11 + 14, 4]); // the Mask Ana threw pays 2, Ben's Bronze Idol pays Carla 14
  assert.deepEqual(t.s.lies, [1, 2, 0, 2]); assert.deepEqual(t.s.gap, [4, 4, 0, 6]);
  // Trip 2: strands 2 3 4 3 (rope 12), all told truly. Floor 1: Ana Urn, Ben Idol, Carla Mask. Floor 2: Ana Drum, Ben and Dan meet on the Idol, Carla Cup.
  // Bags weigh 7, 5, 3, 0: load 15 on 12 snaps. Ana, heaviest, loses 8 + 8. Ben's half of one is one. Carla loses the Cup (4) and keeps the Mask (3).
  t.to('deal'); t.s.strands = [2, 3, 4, 3];
  t.deal([2, 3, 4, 3]).reach(['1-4', '1-5', '1-2', null]).vote(['d', 'd', 'd', 'd']).reach(['2-3', '2-5', '2-1', '2-5']).vote(['u', 'u', 'u', 'u']).throws([null, null, null, null]);
  t.to('snap', 'sum'); assert.deepEqual([t.done().load, t.done().rope], [15, 12]);
  assert.deepEqual(outcome(t).gained, [0, 0, 3, 0]); assert.deepEqual(t.s.result.lost, [['2-3', '1-4'], ['1-5'], ['2-1'], []]);
  assert.deepEqual(t.s.total, [13, 8, 28, 4]); assert.deepEqual(t.s.lies, [1, 2, 0, 2]); assert.deepEqual(t.s.given, [2, 0, 0, 0]); assert.deepEqual(t.s.fumbles, [0, 1, 1, 2]);
});
// Plays the same public story twice with a secret changed, watching the table, every event, every timer and the phones in eyes, up to a given moment.
const NO = (t, i) => ['reach', 'vote', 'throw', 'deal', 'argue'].includes(t.s.phase) ? [{ type: 'throw', relic: '9-9' }, { type: 'throw', relic: '1-3' }, { type: 'reach', relic: '4-5' }, { type: 'search', target: i }, { type: 'search', target: 7 }, { type: 'vote', deeper: 'yes' }, { type: 'post', claim: 9 }, { type: 'claim', claim: -1 }, { type: 'ready', on: 1 }].map((a) => t.act(i, a)) : [];
function same(eyes, a, b, until) {
  const run = (o) => {
    const t = new Table({ strands: o.strands, frays: o.frays }), said = []; t.eyes = eyes; t.trace = []; t.note();
    t.deal([4, 4, 4, 4]); t.to('reach'); if (eyes.length) said.push(NO(t, eyes[0])); t.reach(o.r1); t.vote(o.v1 || ['d', 'd', 'd', 'd']).reach(o.r2 || [null, null, null, null]).vote(['u', 'u', 'u', 'u']);
    for (const x of o.throws) { t.to('throw'); if (eyes.length) said.push(NO(t, eyes[0])); t.throws(x); }
    t.to(...until); assert.ok(said.flat().every((x) => typeof x === 'string')); return { t, all: [t.trace, said] };
  };
  const x = run(a), y = run(b); assert.ok(x.t.trace.length > 30); assert.deepEqual(x.all, y.all); return [x.t, y.t];
}
const quiet = [null, null, null, null];
test('secret: true strands and the rope\'s real strength', () => {
  const o = { r1: ['1-5', '1-4', '1-3', '1-1'], throws: [quiet] };
  same([], { ...o, strands: [3, 3, 3, 4] }, { ...o, strands: [8, 8, 6, 6] }, ['haul', 'silence']);
});
test('secret: which strand frayed, on the table and on the other phones', () => {
  const o = { strands: [7, 7, 7, 7], r1: ['1-1', '1-1', '1-4', '1-3'], throws: [quiet, quiet] };
  const [x] = same([2, 3], { ...o, frays: [0] }, { ...o, frays: [1] }, ['surface', 'light']); assert.deepEqual(x.s.strands, [3, 7, 7, 7]);
});
test('secret: who took, voted and threw what, on the table and on the other phones', () => {
  const o = { strands: [7, 7, 7, 7], frays: [2] };
  same([2, 3], { ...o, r1: ['1-3', '1-2', '1-4', '1-1'], v1: ['d', 'u', 'd', 'u'], throws: [['1-3', null, null, null], [null, '1-2', null, null]] },
    { ...o, r1: ['1-2', '1-3', '1-4', '1-1'], v1: ['u', 'd', 'd', 'u'], throws: [[null, '1-3', null, null], ['1-2', null, null, null]] }, ['surface', 'light']);
});
test('secret: an empty bag throws nothing just like a full one', () => {
  const o = { strands: [7, 7, 7, 7], frays: [2] };
  same([2, 3], { ...o, r1: ['1-3', null, '1-4', '1-1'], r2: ['2-2', null, null, null], throws: [quiet, quiet] }, { ...o, r1: ['1-3', null, '1-4', '1-1'], r2: [null, '2-2', null, null], throws: [quiet, quiet] }, ['surface', 'light']); // Ben's bag is empty only in the first
});
test('secret: a Search opens one bag and hints at no other', () => {
  const o = { strands: [7, 7, 7, 7], frays: [0], r2: [null, '2-5', null, null] }, search = [2, null, null, null]; // Ana searches Ben; Carla and Dan have swapped bags
  const [x] = same([0, 1], { ...o, r1: ['1-1', '1-4', '1-2', '1-3'], throws: [search, quiet] }, { ...o, r1: ['1-1', '1-4', '1-3', '1-2'], throws: [search, quiet] }, ['surface', 'light']);
  assert.ok(x.trace.some((e) => e.table.phase === 'search' && e.table.show.weight === 9));
  const wrong = { ...o, r2: [null, null, '2-5', null], throws: [search, quiet] }; // a wrong Search does not say who is heaviest
  same([0, 1], { ...wrong, r1: ['1-1', '1-4', '1-3', '1-2'] }, { ...wrong, r1: ['1-1', '1-4', '1-3', '1-2'], r2: [null, null, null, '2-5'] }, ['surface', 'light']);
});
test('never stuck: everybody ready at once, or nothing ever taken, always reaches the end', () => {
  for (const reach of ['none', '1']) {
    const t = new Table({ seed: 6 }); let n = 0;
    while (t.s.phase !== 'final') {
      assert.ok(n++ < 2000); const v = t.view(); assert.ok(v.waiting.length || t.T, 'stuck in ' + v.phase); assert.ok(SEATS.every((i) => g.phone(t.s, i).yourMove === v.waiting.includes(i)));
      if (!v.waiting.length) { t.fire(); continue; }
      for (const i of v.waiting) t.ok(i, { deal: { type: 'post', claim: t.s.strands[i] }, reach: { type: 'reach', relic: reach === 'none' ? reach : `${t.s.floor}-${(i % 3) + 1}` }, vote: { type: 'vote', deeper: true }, throw: { type: 'nothing' } }[v.phase] || { type: 'ready', on: true });
    }
    assert.equal(t.T, null); const r = g.over(t.s); assert.ok(r.winners.length);
    if (reach === 'none') { assert.deepEqual(r.winners, SEATS); assert.equal(r.headline, 'Nobody banked a coin. All four share the shame'); }
  }
});
test('the reason given for a lift that cannot snap is always true', () => {
  const rng = makeRng({ s: 21 }), kinds = new Set();
  for (let k = 0; k < 250; k++) {
    const t = new Table({ seed: 500 + k * 31 });
    while (t.s.phase !== 'final') {
      if (t.s.phase === 'argue' && t.s.certain) {
        const line = t.view().line, rope = t.s.strands.reduce((a, b) => a + b), load = t.view().load; let m;
        if ((m = /^Every fresh rope holds at least (\d+)/.exec(line))) { kinds.add('fresh'); assert.equal(t.s.last, null); assert.ok(load <= +m[1] && +m[1] <= rope); }
        else if ((m = /^It held (\d+) with 6 or more to spare/.exec(line))) { kinds.add('calm'); assert.equal(+m[1], load); assert.ok(load + 2 <= rope); }
        else { m = /must hold at least (\d+)\.$/.exec(line); kinds.add('frays'); assert.ok(m, line); assert.ok(load <= +m[1] && +m[1] <= rope); }
      }
      if (LOCK.includes(t.s.phase)) for (const i of SEATS) t.ok(i, g.bot(g.phone(t.s, i), i, rng)); else t.fire();
    }
  }
  assert.deepEqual([...kinds].sort(), ['calm', 'frays', 'fresh']);
});
// ---------- after the attack: throwing pays, a right Search pays, and the last trip counts twice ----------
const trip = (n, strands, frays) => { const t = new Table({ strands, frays }); for (let e = 1; e < n; e++) { t.deal([5, 5, 5, 5]).reach([null, null, null, null]).vote(['u', 'u', 'u', 'u']); t.to('scores').to('deal'); } t.s.strands = strands.slice(); return t; };
test('a thrown relic pays its weight in coins, in daylight only', () => {
  const run = (rope) => { const t = new Table({ strands: rope }); return t.deal([5, 5, 5, 5]).reach(['1-5', '1-4', '1-3', '1-2']).vote(['u', 'u', 'u', 'u']).throws(['1-5', null, '1-3', null]); }; // 6 left in the cage: 14 - 8
  const t = run([5, 5, 5, 5]); t.to('throwReveal', 'dark'); assert.equal(g.phone(t.s, 0).you.thanks, 0); t.fire(); assert.deepEqual(SEATS.map((i) => g.phone(t.s, i).you.thanks), [5, 0, 3, 0]);
  assert.deepEqual(outcome(t).gained, [5, 8, 3, 3]); assert.deepEqual(t.done().bags.map((b) => [b.value, b.thanks, b.spoils, b.banked]), [[0, 5, 0, 5], [8, 0, 0, 8], [0, 3, 0, 3], [3, 0, 0, 3]]);
  const p = g.phone(t.s, 0).result; assert.deepEqual([p.kept.length, p.thanks, p.times, p.banked], [0, 5, 1, 5]); t.to('confession', 'throws'); assert.deepEqual(t.done().throws.rows[0].choices.map((c) => c.coins), [5, 0, 3, 0]);
  const u = run([1, 1, 1, 1]); assert.equal(outcome(u).outcome, 'snap'); assert.deepEqual(u.s.result.gained, [0, 0, 0, 0]); assert.deepEqual(u.done().bags.map((b) => b.thanks), [0, 0, 0, 0]); u.to('confession', 'throws'); assert.deepEqual(u.done().throws.rows[0].choices.map((c) => c.coins), [0, 0, 0, 0]);
  for (let f = 1; f <= 4; f++) for (const id of floorIds(f)) assert.ok(relic(id).weight * C.THANKS <= relic(id).value, 'throwing must never pay more than keeping: ' + id);
});
test('a right Search pays its searcher the fallen relic in daylight; every seat that was right is paid alike', () => {
  const run = (rope, throws) => new Table({ strands: rope }).deal([5, 5, 5, 5]).reach(['1-1', '1-5', '1-2', '1-3']).vote(['u', 'u', 'u', 'u']).throws(throws);
  const t = run([5, 5, 5, 5], [2, null, 2, null]); t.to('search', 'verdict'); assert.equal(t.done().verdict.coins, 11); assert.match(g.phone(t.s, 0).result.text, /pays you 11 coins/); assert.equal(g.phone(t.s, 2).result, null); assert.deepEqual(SEATS.map((i) => g.phone(t.s, i).you.spoils), [11, 0, 0, 0]);
  t.fire(); t.to('search', 'verdict'); assert.deepEqual([t.done().verdict.already, t.done().verdict.coins], [true, 11]);
  assert.deepEqual(outcome(t).gained, [1 + 11, 0, 3 + 11, 5]); t.to('confession', 'throws'); assert.deepEqual(t.done().throws.rows[0].choices.map((c) => c.coins), [11, 0, 11, 0]);
  const wrong = run([5, 5, 5, 5], [3, null, null, null]); assert.deepEqual(outcome(wrong).gained, [0, 11, 3, 5]); // Ana guesses Carla, loses her Cup and earns nothing
  const snap = run([1, 1, 1, 1], [2, null, null, null]); assert.equal(outcome(snap).outcome, 'snap'); assert.deepEqual(snap.s.result.gained, [0, 0, 0, 0]);
  const empty = new Table({ strands: [5, 5, 5, 5] }).deal([5, 5, 5, 5]).reach(['1-2', '1-3', null, null]).vote(['u', 'u', 'u', 'u']).throws([2, 3, null, null]); // Ben is wrong about Carla, but Ana is right about him first
  assert.deepEqual(outcome(empty).gained, [3 + 5, 0, 0, 0]);
});
test('everything banked on the last trip counts twice, after a snap too, and every screen says so', () => {
  for (const n of [1, 2, 3]) {
    const t = trip(n, [5, 5, 5, 5]), k = n === 3 ? 2 : 1; assert.equal(t.s.expedition, n); assert.equal(t.view().times, k); assert.equal(g.phone(t.s, 0).times, k); assert.equal(/counts twice/.test(t.view().line), n === 3);
    t.deal([5, 5, 5, 5]).reach(['1-5', '1-4', '1-1', '1-2']).vote(['u', 'u', 'u', 'u']).to('throw'); assert.match(t.view().line, n === 3 ? /twice its weight in coins/ : /pays its weight in coins/);
    t.throws([null, null, 1, '1-2']); assert.deepEqual(outcome(t).gained, [0, 8 * k, (1 + 11) * k, 2 * k]); assert.equal(g.phone(t.s, 2).result.times, k); t.to('confession', 'throws'); assert.deepEqual(t.done().throws.rows[0].choices.map((c) => c.coins), [0, 0, 11, 2]); t.to('scores'); assert.equal(/counts twice/.test(t.view().line), n === 2);
  }
  const t = trip(3, [1, 1, 1, 1]).deal([5, 5, 5, 5]).reach(['1-5', '1-1', null, null]).vote(['d', 'd', 'd', 'd']).reach([null, '2-3', null, null]).vote(['u', 'u', 'u', 'u']).throws([null, null, null, null]);
  assert.equal(outcome(t).outcome, 'snap'); assert.deepEqual(t.s.result.gained, [0, 2, 0, 0]); // Ben keeps the Cup, worth 1
});
test('balance: with the new coins a player who never throws gains little, and last place can still win', () => {
  const rng = makeRng({ s: 5 }); let hoarder = 0, last = 0, cases = 0; const GAMES = 900;
  for (let k = 0; k < GAMES; k++) {
    const t = new Table({ seed: 90001 + k * 7919 }), seat = k % 4; let at2 = null;
    while (t.s.phase !== 'final') {
      if (LOCK.includes(t.s.phase)) for (const i of SEATS) t.ok(i, t.s.phase === 'throw' && i === seat ? { type: 'nothing' } : g.bot(g.phone(t.s, i), i, rng)); else t.fire();
      if (t.s.phase === 'deal' && t.s.expedition === 3 && !at2) at2 = t.s.total.slice();
    }
    const w = g.over(t.s).winners, low = Math.min(...at2); if (w.includes(seat)) hoarder += 1 / w.length; if (Math.max(...at2) > low) { cases++; if (w.some((i) => at2[i] === low)) last++; }
  }
  assert.ok(hoarder / GAMES < 0.3, 'never throwing wins ' + hoarder / GAMES); assert.ok(last / cases > 0.08, 'last place wins ' + last / cases); // here 0.24 and 0.13; without the three new rules 0.39 and 0.04
});
test('the last headline fits the lead: a teacup up to 3, the temple from 25', () => {
  const s = new Table({ strands: [5, 5, 5, 5] }).s;
  const end = (total) => g.over({ ...s, phase: 'final', total, banks: [total, [0, 0, 0, 0], [0, 0, 0, 0]], lies: [1, 1, 1, 1], gap: [0, 0, 0, 0] });
  assert.match(end([33, 30, 5, 0]).headline, /by a teacup$/); assert.match(end([34, 30, 5, 0]).headline, /climbs out richest$/);
  assert.match(end([54, 30, 5, 0]).headline, /climbs out richest$/); assert.match(end([55, 30, 5, 0]).headline, /strolls off with the temple$/); assert.deepEqual(end([55, 30, 5, 0]).winners, [0]);
});
if (process.env.GN_EXAMPLES) module.exports = { Table, example, exampleOne, fullGame };
