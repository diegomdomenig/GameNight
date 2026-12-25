'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { Session, makeRng, clone } = require('../../lib/session');
const game = require('./game.js');
const t = game._test, { C, T } = t;
const players = ['Mum', 'Dad', 'Zoe', 'Leo'].map((name, seat) => ({ seat, name, color: '#fff', shape: 'circle', bot: false }));
const ALL = [0, 1, 2, 3];

function open(seed = 1) {
  t.forget();
  const g = { now: 1e6, pending: null, events: [] };
  g.s = new Session({ game, slug: 'ten-thousand-winters', players, seed, clock: { now: () => g.now, set: (fn, ms) => (g.pending = { fn, at: g.now + ms }), clear: (x) => { if (g.pending === x) g.pending = null; } } });
  g.tick = () => { const p = g.pending; assert.ok(p, 'a timer must be running'); g.pending = null; g.now = p.at; p.fn(); };
  g.table = () => g.s.tableView(); g.phone = (i) => g.s.phoneView(i);
  g.act = (i, a) => g.s.act(i, a);
  g.ok = (i, a) => assert.equal(g.act(i, a), null, JSON.stringify(a).slice(0, 90));
  g.no = (i, a, re = /./) => assert.match(String(g.act(i, a)), re);
  g.until = (phase, limit = 60) => { while (g.table().phase !== phase) { assert.ok(limit-- > 0, 'never reached ' + phase); assert.equal(g.table().waiting.length, 0, 'waiting in ' + g.table().phase); g.tick(); } return g; };
  return g;
}
const horse = () => t.doodle('Horse');
const carve = (g, pictures = {}) => { g.until('carve'); const chapter = g.table().chapter; for (const i of ALL) g.ok(i, { type: 'finishCarving', chapter, revision: 1, strokes: pictures[i] || horse() }); };
const beg = (g) => { g.until('plead'); while (g.table().phase === 'plead') g.ok(g.table().waiting[0], { type: 'begged' }); };
const wordOf = (g) => { const st = g.s.state; return st.chapters[st.chapter - 1].secrets[st.open.seat]; };
const wrongFor = (g, i) => g.phone(i).reading.words.find((w) => !w.crossed && !w.own && w.word !== wordOf(g)).word;
function read(g, correct, stop) { // plays one reading with this many right votes
  g.until('firstGuess'); const readers = g.table().waiting, right = wordOf(g);
  for (const i of readers) g.ok(i, { type: 'firstGuess', word: wrongFor(g, i) });
  if (g.table().open.memory === 'thinking') g.ok(g.table().waiting[0], { type: 'memory', stroke: null });
  readers.forEach((i, k) => g.ok(i, { type: 'finalVote', word: k < correct ? right : wrongFor(g, i) }));
  if (!stop) g.until('fire');
}
const vote = (g, stones, cloaks = []) => ALL.forEach((i) => g.ok(i, { type: 'choose', stone: stones[i], cloak: cloaks[i] == null ? null : cloaks[i] }));
const coveredNow = (g) => g.table().stones.filter((x) => x.status === 'covered').map((x) => x.seat);
function wholeGame(counts, seed = 3) {
  const g = open(seed), flames = []; let votes = 0;
  for (const n of counts) {
    while (!['firstGuess', 'ending'].includes(g.table().phase)) {
      const p = g.table().phase;
      if (p === 'carve') carve(g); else if (p === 'plead') beg(g);
      else if (p === 'choose') { const c = coveredNow(g); vote(g, [c[0], c[0], c[0], c[0]]); votes++; } else g.tick();
    }
    read(g, n); flames.push(g.table().flames); g.tick();
  }
  return { g, flames, votes };
}

test('content: 30 families, 120 different words, a robot doodle for each', () => {
  const all = t.FAMILIES.flat(); assert.equal(t.FAMILIES.length, 30); assert.equal(all.length, 120); assert.equal(new Set(all).size, 120);
  for (const w of all) { const d = t.doodle(w); assert.ok(d.length <= 7 && !t.carvingProblem(d), w); assert.ok(t.cleanStrokes(d), w); }
  const spec = JSON.parse(fs.readFileSync(path.join(__dirname, 'SPEC.json'), 'utf8')).data.filter((x) => x.startsWith('WORD FAMILIES')).join(' ');
  for (const f of t.FAMILIES) assert.ok(spec.includes(f.join(', ')), f.join());
});

test('1,000 deals: words, secrets and disasters follow the rules, and four games in a row share no family', () => {
  t.forget(); const rng = makeRng({ s: 99 }), last = [];
  for (let n = 0; n < 1000; n++) {
    const d = t.deal(rng), fam = (w) => t.FAMILIES.findIndex((f) => f.includes(w));
    for (const c of d) {
      assert.equal(new Set(c.words).size, 12); assert.equal(new Set(c.secrets).size, 4); assert.ok(c.secrets.every((w) => c.words.includes(w)));
      const per = {}; c.secrets.forEach((w) => { per[fam(w)] = (per[fam(w)] || 0) + 1; }); assert.ok(Math.max(...Object.values(per)) <= 2);
      const kinds = c.deck.map((x) => t.DISASTERS[x].kind).sort().join(); assert.equal(kinds, 'loss,loss,meddler,move');
    }
    const deck = d.flatMap((c) => c.deck); assert.equal(new Set(deck).size, 8); assert.equal(deck.filter((x) => t.DISASTERS[x].kind === 'loss').length, 4);
    const used = [...new Set(d.flatMap((c) => c.words).map(fam))]; assert.equal(used.length, 6);
    for (const old of last) assert.ok(!used.some((f) => old.includes(f)), 'family repeated within four games');
    last.push(used); if (last.length > 3) last.shift();
  }
});

test('the word families of an evening do not go round in a fixed cycle', () => {
  t.forget(); const rng = makeRng({ s: 7 }), sets = [], fam = (w) => t.FAMILIES.findIndex((f) => f.includes(w));
  for (let n = 0; n < 200; n++) sets.push([...new Set(t.deal(rng).flatMap((c) => c.words).map(fam))].sort((a, b) => a - b).join());
  for (const gap of [4, 5, 6]) assert.ok(sets.filter((x, i) => i >= gap && x === sets[i - gap]).length < 5, `the same six families every ${gap} games`);
});

test('whole game: 8 stones, 6 votes, worked scoring by hand, rank Kindling', () => {
  const { g, flames, votes } = wholeGame([3, 2, 1, 0, 3, 3, 2, 1]);
  assert.deepEqual(flames, [6, 6, 5, 2, 3, 4, 4, 2]); assert.equal(votes, 6); // from 5: +1, 0, -1, -3, +1, +1, 0, then -1 doubled
  const v = g.table(); assert.equal(v.phase, 'ending'); assert.equal(v.ending.rank, 'Kindling'); assert.equal(v.stonesRead, 8);
  assert.deepEqual(v.history.map((r) => r.final), [false, false, false, false, false, false, false, true]);
  assert.equal(v.history[7].sum, '1 right, counted double: 4 - 2 = 2 flames'); assert.equal(v.history[2].sum, '1 right: 6 - 1 = 5 flames');
  // no Cloaks were used, so the stones read 1st to 4th carry 1 to 4 disasters
  assert.deepEqual(v.history.map((r) => r.disasters.length), [1, 2, 3, 4, 1, 2, 3, 4]);
  g.until('gallery'); assert.equal(g.table().gallery.pages.length, 2);
  for (const i of ALL) g.ok(i, { type: 'ready' }); assert.equal(g.table().gallery.page, 2);
  g.no(2, { type: 'next' }); g.ok(-1, { type: 'next' });
  assert.equal(g.table().phase, 'awards'); assert.equal(g.s.result.headline, 'Kindling'); assert.deepEqual(g.s.result.winners, ALL);
});

test('the fire going out ends the game at once, everybody loses, unread stones still reach the gallery', () => {
  const { g, flames } = wholeGame([0, 0]);
  assert.deepEqual(flames, [2, 0]); assert.equal(g.table().phase, 'ending'); assert.equal(g.table().ending.rank, 'Cold Ash');
  assert.equal(g.table().history[1].sum, '0 right: 2 - 3, so no flames are left');
  g.until('gallery'); const p = g.table().gallery.pages; assert.equal(p.length, 1);
  assert.deepEqual(p[0].stones.map((x) => x.label), ['0 of 3 read it', '0 of 3 read it', 'Never read', 'Never read']); assert.ok(p[0].stones[3].ruin && p[0].stones[3].word);
  g.tick(); assert.equal(g.s.result.headline, 'Cold Ash'); assert.deepEqual(g.s.result.winners, []);
});

test('flame limits and the double last stone', () => {
  const m = (a, b, c) => t.flameMath(a, b, c).to;
  assert.equal(C.START_FLAMES, 5); assert.equal(C.MAX_FLAMES, 8); assert.equal(m(8, 3, false), 8); assert.equal(m(7, 3, true), 8); for (let f = 1; f <= 8; f++) assert.equal(m(f, 0, true), 0, 'nobody right on the last stone always puts the fire out'); assert.equal(m(4, 2, true), 4); assert.equal(m(2, 0, false), 0); assert.equal(m(3, 1, true), 1);
  const { g, flames } = wholeGame([3, 3, 3, 3]); assert.deepEqual(flames, [6, 7, 8, 8]); assert.equal(g.table().history[2].extra, null); assert.equal(g.table().history[3].sum, '3 right: 8 + 1, but the fire holds only 8'); assert.equal(g.table().history[3].extra, 'The fire can hold no more.');
  const last = wholeGame([3, 3, 3, 3, 3, 3, 3, 0]).g.table(); assert.equal(last.history[7].from, 8); assert.equal(last.history[7].to, 0); assert.equal(last.history[7].line, 'Nobody. Nobody at all.'); assert.equal(last.history[7].sum, 'None right on the last stone: the fire goes out'); assert.equal(last.ending.win, false);
  assert.equal(wholeGame([2, 2, 2, 2, 2, 2, 2, 2]).g.table().history[7].line, 'Two of three. The fire holds.', 'nothing was doubled');
});

test('ties go to the Keeper, and the Keeper moves one seat after each vote', () => {
  const g = open(5); let keeper = g.table().keeper; const k = keeper, o = (n) => (k + n) % 4;
  carve(g); g.until('plead'); assert.equal(g.table().plead.speaker, keeper, 'the Keeper begs first'); beg(g);
  const v = []; v[k] = o(2); v[o(1)] = o(1); v[o(2)] = o(1); v[o(3)] = o(2); // 2 to 2
  vote(g, v); assert.equal(g.table().opening.stone, o(2)); assert.equal(g.table().opening.decider, k); assert.equal(g.table().opening.tied.length, 2);
  assert.equal(g.table().keeper, (keeper + 1) % 4); read(g, 2); beg(g);
  assert.equal(g.table().keeper, (keeper + 1) % 4);
  const state = (votes, kp, open) => ({ chapter: 1, keeper: kp, stones: [ALL.map((i) => ({ status: open.includes(i) ? 'covered' : 'read' }))], choices: votes.map((x) => (x == null ? null : { stone: x, cloak: null })) });
  assert.equal(t.pickStone(state([3, 2, 1, 0], 2, ALL)).stone, 1, 'four different votes');
  assert.equal(t.pickStone(state([0, 0, 0, 1], 3, ALL)).stone, 0, 'a majority beats the Keeper');
  assert.equal(t.pickStone(state([1, null, 0, null], 1, ALL)).stone, 0, 'Keeper did not vote: next seat clockwise');
  assert.equal(t.pickStone(state([null, null, null, null], 1, [0, 3])).stone, 3, 'nobody voted: next covered stone from the Keeper');
});

test('Cloaks: refusals, return, double use, blocking, and only revealed by the strike', () => {
  const g = open(8); carve(g); beg(g);
  g.no(0, { type: 'choose', stone: 1, cloak: 0 }, /own/); g.no(0, { type: 'choose', stone: 9, cloak: null }); g.no(0, { type: 'choose', stone: 1, cloak: 7 });
  vote(g, [1, 1, 1, 1], [1, 2, 3, 2]); // 0 cloaks the opened stone, 1 and 3 both cloak stone 2, 2 cloaks stone 3
  assert.deepEqual(g.table().cloaksLeft, ALL, 'the table must not hint at Cloaks yet');
  assert.equal(g.phone(0).cloak.returned, true); assert.equal(g.phone(0).cloak.state, 'ready'); assert.equal(g.phone(3).cloak.state, 'placed');
  read(g, 2); assert.deepEqual(g.table().cloaksLeft, ALL); const before = g.phone(2).preview.now, plain = g.phone(0).preview.now;
  g.tick(); const hits = g.table().strike.hits;
  assert.deepEqual(hits.map((h) => [h.seat, h.blocked, h.cloakers.join()]), [[0, false, ''], [2, true, '1,3'], [3, true, '2']]);
  assert.deepEqual(g.table().cloaksLeft, [0]); assert.deepEqual(g.phone(2).preview.now, before); assert.deepEqual(g.phone(0).preview.now, t.applyDisaster(plain, g.table().strike.id));
  beg(g); g.no(1, { type: 'choose', stone: 0, cloak: 0 }, /already used/); g.no(0, { type: 'choose', stone: 0, cloak: 1 }, /hidden/);
  vote(g, [2, 2, 2, 2]); read(g, 2); assert.equal(g.table().history[1].disasters.filter((d) => !d.blocked).length, 1);
});

const seenPoints = (d) => d.flatMap((s) => Array.from(s.f, (c, i) => ((c & 1) ? [s.xy[2 * i], s.xy[2 * i + 1]].join() : null)).filter(Boolean));
test('the preview is exact, point for point, and the rewind ends at the clean original', () => {
  const g = open(12); carve(g, { 1: t.doodle('Teapot') });
  while (g.table().phase !== 'plead') { assert.equal(g.table().phase === 'strike' ? g.phone(1).preview.after : null, null); g.tick(); }
  const first = g.phone(1).preview; beg(g); vote(g, [0, 0, 0, 0]); read(g, 2); g.tick(); assert.deepEqual(g.phone(1).preview.now, first.after);
  beg(g); vote(g, [1, 1, 1, 1]); g.until('uncover'); assert.deepEqual(seenPoints(g.table().open.drawing), seenPoints(first.after)); assert.equal(g.table().open.reveal, null);
  read(g, 2, true); const seen = [], states = g.table().open.reveal.states; assert.equal(states.length, 3);
  while (g.table().phase === 'reveal') { const r = g.table().open.reveal; seen.push(r.step + r.at); g.tick(); }
  assert.deepEqual(seen, ['hush2', 'rewind1', 'rewind0', 'word0', 'vote0', 'vote0', 'vote0']);
  assert.deepEqual(states[0], t.normalise(t.doodle('Teapot'))); assert.ok(states[0].every((k) => k.kind === 'carved' && /^1+$/.test(k.f)));
});

test('Memory: exact effect, once only, and nobody votes before the carver answers', () => {
  const g = open(21); g.s.state.chapters[0].deck = ['flood', 'glacier', 'descendant', 'frost'];
  carve(g); beg(g); vote(g, [0, 0, 0, 0]); g.until('firstGuess'); const ruin = g.phone(0).carver.ruin;
  for (const i of [1, 2, 3]) g.ok(i, { type: 'firstGuess', word: wrongFor(g, i) });
  assert.deepEqual(g.table().waiting, [0]); g.no(1, { type: 'finalVote', word: wordOf(g) }, /Waiting for the carver/);
  const options = g.phone(0).carver.options, gap = options.find((o) => o.missing), whole = options.find((o) => !o.missing);
  if (whole) g.no(0, { type: 'memory', stroke: whole.stroke }, /still there/);
  g.no(0, { type: 'memory', stroke: 99 }); g.no(2, { type: 'memory', stroke: 0 }); g.no(0, { type: 'memory' });
  g.ok(0, { type: 'memory', stroke: gap.stroke }); const after = g.phone(0).carver.ruin; assert.deepEqual(seenPoints(g.table().open.drawing), seenPoints(after));
  after.forEach((k, i) => { assert.deepEqual(k.xy, ruin[i].xy); assert.equal(k.f, i === gap.stroke ? '1'.repeat(k.f.length) : ruin[i].f); });
  assert.equal(g.table().open.gold.kind, 'gold'); g.no(0, { type: 'memory', stroke: gap.stroke }, /already used/); assert.deepEqual(g.table().memoriesLeft, [1, 2, 3]);
  g.ok(1, { type: 'finalVote', word: wrongFor(g, 1) }); g.ok(1, { type: 'finalVote', word: wordOf(g) }); // a change of mind
  g.ok(2, { type: 'finalVote', word: wordOf(g) }); g.ok(3, { type: 'finalVote', word: wordOf(g) }); g.until('fire'); assert.equal(g.table().fire.correct, 3);
});

test('words: your own, crossed off, or nonsense are refused', () => {
  const g = open(4); carve(g); beg(g); vote(g, [0, 0, 0, 0]); g.until('firstGuess');
  g.no(1, { type: 'firstGuess', word: g.phone(1).secret.word }, /You know why/); g.no(1, { type: 'firstGuess', word: '__proto__' }); g.no(1, { type: 'firstGuess', word: ['Horse'] }); g.no(0, { type: 'firstGuess', word: wordOf(g) });
  const gone = wordOf(g); read(g, 3); beg(g); vote(g, [1, 1, 1, 1]); g.until('firstGuess'); g.no(2, { type: 'firstGuess', word: gone }, /crossed off/);
  assert.equal(g.table().words.filter((w) => w.crossed).length, 1);
  g.no(1, { type: 'constructor' }); g.no(1, { type: 'toString' });
});

test('carving: limits, revisions, small or missing carvings, clocks and Lost stones', () => {
  const g = open(6); g.until('carve'); const save = (i, revision, strokes, type = 'saveStrokes') => ({ type, chapter: 1, revision, strokes });
  g.no(0, save(0, 1, Array(8).fill([1, 1, 500, 500]))); g.no(0, save(0, 1, [[1, 2, 3]])); g.no(0, save(0, 1, [[1, NaN]])); g.no(0, save(0, 1, [[1, 2000]])); g.no(0, save(0, 1, 'x')); g.no(0, { ...save(0, 1, []), chapter: 2 });
  g.ok(0, save(0, 5, horse().slice(0, 3))); g.no(0, save(0, 4, [])); assert.equal(g.phone(0).carve.strokes.length, 3); assert.equal(g.phone(0).carve.revision, 5);
  g.no(1, save(1, 1, [[10, 10, 60, 10]], 'finishCarving'), /ten thousand years/); g.no(1, save(1, 1, [[500, 500]], 'finishCarving')); g.ok(1, save(1, 1, [[10, 10, 60, 10]]));
  g.ok(2, save(2, 1, horse(), 'finishCarving')); g.ok(3, save(3, 1, horse(), 'finishCarving'));
  const zig = []; for (let i = 0; i < 10; i++) zig.push(i % 2 ? 900 : 100, 100 + i); const cut = t.cleanStrokes([zig])[0]; let len = 0; for (let i = 2; i < cut.length; i += 2) len += Math.hypot(cut[i] - cut[i - 2], cut[i + 1] - cut[i - 1]); assert.ok(Math.abs(len - 2400) < 2);
  assert.equal(g.table().carve.stage, 'clock'); g.tick(); assert.equal(g.table().carve.stage, 'grace'); assert.deepEqual(g.table().waiting, [0, 1], 'nothing is taken away at zero');
  g.tick(); assert.deepEqual(g.table().waiting, [1], 'the valid carving is handed in, the other is waited for'); assert.equal(g.table().carve.stage, 'waiting');
  g.tick(); assert.equal(g.table().phase, 'grid'); assert.equal(g.table().stones[1].status, 'lost'); assert.equal(g.table().stonesTotal, 7);
  assert.equal(g.table().flames, 3); assert.deepEqual(g.table().unfinished, { seats: [1], change: -2, from: 5, to: 3, line: 'An empty stone feeds no fire.', sum: '1 unfinished stone: 5 - 2 = 3 flames' });
  g.tick(); assert.equal(g.table().phase, 'strike'); assert.equal(g.table().unfinished, null); assert.equal(g.table().flames, 3);
  beg(g); g.no(0, { type: 'choose', stone: 1, cloak: null }); vote(g, [0, 0, 0, 0]); g.until('firstGuess');
  assert.equal(g.phone(1).reading.words.find((w) => w.own).word, g.phone(1).secret.word); g.no(1, { type: 'firstGuess', word: g.phone(1).secret.word });
});

test('Lost stones in chapter 2: each costs 2 flames, and the last stone actually read is still the final one', () => {
  const { g, flames } = wholeGame([2, 2, 2, 2]); assert.deepEqual(flames, [5, 5, 5, 5]);
  g.until('carve'); assert.equal(g.table().carve.warning, 'An unfinished stone costs 2 flames and spares the others nothing.'); assert.equal(g.phone(3).carve.cost, 2);
  for (const i of [0, 2]) g.ok(i, { type: 'finishCarving', chapter: 2, revision: 1, strokes: horse() }); while (g.table().phase === 'carve') g.tick();
  assert.equal(g.table().flames, 1); assert.equal(g.table().unfinished.sum, '2 unfinished stones: 5 - 4 = 1 flame');
  beg(g); vote(g, [0, 0, 0, 0]); read(g, 2); assert.equal(g.table().fire.final, false); assert.equal(g.table().flames, 1); assert.equal(g.table().fire.disasters.length, 3, 'as if the two empty stones had been read first');
  read(g, 3); assert.equal(g.table().fire.final, true); assert.equal(g.table().fire.change, 2); assert.equal(g.table().fire.disasters.length, 4);
  g.tick(); assert.equal(g.table().phase, 'ending'); assert.equal(g.table().ending.flames, 3); assert.equal(g.table().ending.rank, 'Kindling'); // 1 + 2
});

test('an empty stone spares the others nothing: its disaster strikes without a vote, and the last stone always takes all four', () => {
  for (const [carvers, votes] of [[[0, 1, 2, 3], 3], [[0, 1, 2], 2], [[1, 3], 1], [[2], 0]]) {
    const g = open(14); g.s.state.flames = 8; g.until('carve'); for (const i of carvers) g.ok(i, { type: 'finishCarving', chapter: 1, revision: 1, strokes: horse() }); while (g.table().phase === 'carve') g.tick();
    const lost = 4 - carvers.length, hits = []; assert.equal(g.table().flames, 8 - 2 * lost); let voted = 0;
    g.tick(); while (g.table().phase === 'strike') { const k = g.table().strike; hits.push([k.number, k.again, k.hits.length]); assert.equal(g.table().disasters.filter((d) => d.state === 'hidden').length, Math.min(2, 4 - k.number)); assert.equal(k.line, k.again ? 'An empty stone cannot be read: the next disaster strikes at once.' : k.lastStone ? 'One stone left. No vote. No mercy.' : null); g.tick(); }
    assert.deepEqual(hits, Array.from({ length: lost + 1 }, (_, i) => [i + 1, i < lost, carvers.length]), 'one disaster for each empty stone, then the usual first one');
    for (let k = 0; k < carvers.length; k++) { if (g.table().phase !== 'uncover') { beg(g); const c = coveredNow(g); vote(g, [c[0], c[0], c[0], c[0]]); voted++; } read(g, 2); assert.equal(g.table().fire.disasters.length, lost + 1 + k); if (k < carvers.length - 1) { g.tick(); assert.equal(g.table().strike.again, false); assert.equal(g.table().strike.lastStone, k === carvers.length - 2); g.tick(); } }
    assert.equal(voted, votes); g.tick(); assert.equal(g.table().phase, 'chapterOpen');
  }
});

test('three empty stones put the fire out at once, and a game that nobody plays still ends', () => {
  const g = open(2); g.until('carve'); g.ok(0, { type: 'finishCarving', chapter: 1, revision: 1, strokes: horse() }); while (g.table().phase === 'carve') g.tick();
  const v = g.table(); assert.equal(v.phase, 'ending'); assert.equal(v.flames, 0); assert.equal(v.unfinished.sum, '3 unfinished stones: 5 - 6, so no flames are left'); assert.match(v.ending.line, /pictures were lovely/);
  while (!g.s.result) g.tick(); assert.deepEqual(g.s.result.winners, []); assert.equal(g.s.result.headline, 'Cold Ash');
  const h = open(2); while (!h.s.result) h.tick(); assert.deepEqual(h.s.result.winners, [], 'nobody ever touched a phone'); assert.match(h.table().ending.line, /Nobody carved a thing/);
});

test('stakes: how many right answers keep the fire alive, known before the stone is uncovered', () => {
  const at = (flames, chapter) => { const { g } = wholeGame(chapter === 1 ? [] : [2, 2, 2, 2, 2, 2, 2]); if (chapter === 1) { carve(g); beg(g); vote(g, [0, 0, 0, 0]); } else g.until('strike'); g.s.state.flames = flames; return g; };
  let g = at(4, 1); assert.equal(g.table().phase, 'opening'); assert.deepEqual(g.table().stakes, { final: false, changes: [-3, -1, 0, 1], ranks: null, need: 0, line: null });
  g.s.state.flames = 3; assert.equal(g.table().stakes.need, 1); g.s.state.flames = 2; assert.equal(g.table().stakes.need, 1); g.s.state.flames = 1; assert.equal(g.table().stakes.need, 2);
  g = at(6, 2); assert.equal(g.table().strike.lastStone, true); assert.deepEqual(g.table().stakes, { final: true, changes: [-6, -2, 0, 2], ranks: ['Cold Ash', 'Hearth', 'Bonfire', 'Eternal Fire'], need: 1, line: 'If nobody reads this one, the fire goes out.' }); assert.deepEqual(g.phone(1).stakes, g.table().stakes);
  g.s.state.flames = 8; assert.deepEqual(g.table().stakes.ranks, ['Cold Ash', 'Bonfire', 'Eternal Fire', 'Eternal Fire'], 'playing safe with three answers gives up the top rank');
  g.s.state.flames = 2; assert.deepEqual([g.table().stakes.need, g.table().stakes.line], [2, 'We need at least 2 right, or the fire goes out.']);
  g.s.state.flames = 3; read(g, 1); assert.equal(g.table().stakes, null); assert.equal(g.table().flames, 1);
});

test('clocks: no vote or guess is invented; after long patience the game carries on without the sleeper', () => {
  const g = open(9); carve(g); g.until('plead'); const speaker = g.table().plead.speaker; g.tick(); assert.notEqual(g.table().plead && g.table().plead.speaker, speaker); while (g.table().phase === 'plead') g.tick();
  g.ok(1, { type: 'choose', stone: 2, cloak: null }); g.tick(); assert.equal(g.table().phase, 'choose'); assert.equal(g.table().late, true); assert.deepEqual(g.table().waiting, [0, 2, 3]);
  g.tick(); assert.equal(g.table().opening.stone, 2); assert.deepEqual(g.table().opening.votes, [null, 2, null, null]);
  g.until('firstGuess'); const right = wordOf(g); g.ok(0, { type: 'firstGuess', word: right }); g.tick(); assert.equal(g.table().phase, 'firstGuess'); g.tick();
  assert.deepEqual(g.table().open.first.map((x) => x.word), [null, right, null]); if (g.table().open.memory === 'thinking') { g.tick(); assert.equal(g.table().open.memory, 'kept'); assert.deepEqual(g.table().memoriesLeft, ALL); } else g.tick();
  assert.equal(g.table().phase, 'compare'); g.tick(); g.until('fire'); assert.equal(g.table().fire.correct, 1, 'the first guess stands in, a blank counts as wrong');
});

// ------------------------------------------------------------------ damage
function shapes() {
  const line = (...p) => [p], circle = (cx, cy, r) => { const o = []; for (let i = 0; i <= 40; i++) o.push(cx + r * Math.cos(i * Math.PI / 20), cy + r * Math.sin(i * Math.PI / 20)); return o; }, rng = makeRng({ s: 4 });
  const out = [line(100, 100, 900, 700), [...Array.from({ length: 6 }, (_, i) => [100 + i * 120, 200]), [100, 800, 900, 800]], [circle(500, 500, 300)], line(500, 100, 500, 900), line(100, 500, 900, 500),
    Array.from({ length: 7 }, (_, k) => { const o = []; for (let i = 0; i < 6; i++) o.push(i % 2 ? 460 : 100, 100 + k * 40 + i * 5); return o; }), [circle(300, 300, 200), circle(700, 700, 60)], [[0, 0, 0, 300], [1000, 1000, 1000, 700]]];
  while (out.length < 52) out.push(t.handDrawn(rng.pick(t.FAMILIES.flat()), rng)); return out;
}
test('every ordered chapter deck on 52 carvings leaves 40 percent of the line, on the stone', { timeout: 120000 }, () => {
  const ids = Object.keys(t.DISASTERS), kind = (i) => t.DISASTERS[i].kind; let decks = 0;
  for (const raw of shapes()) {
    const o = t.normalise(raw), need = Math.ceil(C.MIN_SURVIVING_LINE * t.countAll(o));
    const walk = (d, used) => {
      if (used.length === 4) { decks++; return; }
      for (const id of ids) {
        if (used.includes(id) || used.filter((u) => kind(u) === kind(id)).length >= (kind(id) === 'loss' ? 2 : 1)) continue;
        const n = t.applyDisaster(d, id); if (t.countAlive(n) < need) assert.fail(`${[...used, id]} left ${t.countAlive(n)} of ${t.countAll(o)}`);
        for (const s of n) for (let i = 0; i < s.f.length; i++) { const x = s.xy[2 * i], y = s.xy[2 * i + 1]; if (!Number.isFinite(x) || !Number.isFinite(y) || ((s.f[i] & 1) && (x < 79 || x > 921 || y < 79 || y > 921))) assert.fail(`${[...used, id]} put a point at ${x},${y}`); }
        walk(n, [...used, id]);
      }
    };
    walk(o, []);
  }
  assert.equal(decks, 52 * 1296);
});

test('drawing small in a corner gives no protection', () => {
  for (const w of ['Horse', 'Teapot', 'Snake', 'Castle', 'Cat']) {
    const big = t.doodle(w).map((s) => s.map((n) => Math.round(n / 4) * 4)), small = big.map((s) => s.map((n) => n / 4));
    let a = [t.normalise(big)], b = [t.normalise(small)]; for (const id of Object.keys(t.DISASTERS)) { a.push(t.applyDisaster(a[0], id)); b.push(t.applyDisaster(b[0], id)); }
    a.forEach((d, k) => d.forEach((s, i) => { assert.equal(s.f, b[k][i].f); s.xy.forEach((v, j) => assert.ok(Math.abs(v - b[k][i].xy[j]) <= 2)); }));
  }
});

test('each disaster does what its card says', () => {
  const up = t.normalise([[500, 100, 500, 900]]), n = t.countAll(up), f = (id, d = up) => t.applyDisaster(d, id);
  assert.equal(n - t.countAlive(f('flood')), Math.floor(0.3 * n)); assert.match(f('flood')[0].f, /^1+0+$/); assert.match(f('frost')[0].f, /^0+1+$/); assert.match(f('rockfall')[0].f, /^1+0+1+$/);
  assert.match(f('sandstorm')[0].f, /^0+1+0+$/, 'one stroke: the ends are trimmed'); assert.match(f('earthquake')[0].f, /^1+31+$/, 'a narrow drawing splits across');
  const flat = f('landslide'); assert.ok(flat[0].xy.every((v, i) => i % 2 === 0 || v === 500)); const w = (d) => Math.max(...d[0].xy.filter((_, i) => !(i % 2))) - Math.min(...d[0].xy.filter((_, i) => !(i % 2)));
  assert.equal(w(f('glacier', flat)), 400, 'a flat drawing loses width instead'); assert.deepEqual(f('restorer'), up, 'straight lines are safe');
  const strokes = t.normalise([[100, 100, 900, 100], [100, 100, 100, 900], [300, 300, 400, 300], [300, 500, 350, 500]]), sand = f('sandstorm', strokes).map((s) => s.f.includes('1')); assert.deepEqual(sand, [true, true, false, false]);
  assert.equal(f('descendant').filter((s) => s.kind === 'graffiti').length, 3); assert.equal(f('shepherd').filter((s) => s.kind === 'graffiti').length, 4); assert.equal(t.countAlive(f('shepherd')), n);
});

test('awards: worked by hand, ties shared, excuses for the rest', () => {
  const stone = (survived, cloakers = 0) => ({ survived, marks: [{ id: 'flood', cloakers: Array(cloakers).fill(0) }] }), none = { survived: null, marks: [] };
  const r = (seat, word, first, votes) => ({ seat, word, first, votes, correct: votes.filter((v) => v === word).length });
  const a = t.awards({ stones: [[stone(0.7), stone(0.5), stone(0.7), none]], readings: [r(0, 'A', [null, 'A', 'B', 'A'], [null, 'B', 'B', 'A']), r(1, 'C', ['C', null, 'C', 'C'], ['C', null, 'C', 'D']), r(2, 'E', ['F', 'F', null, 'F'], ['F', 'F', null, 'F'])] });
  const get = (k) => a.find((x) => x.key === k); assert.deepEqual(get('sturdiest').seats, [0, 2]); assert.deepEqual(get('clearest').seats, [1]); assert.equal(get('clearest').value, 2);
  assert.deepEqual(get('reader').seats, [0, 2, 3]); assert.equal(get('cloaked'), undefined); assert.deepEqual(get('trusted').seats, [1, 3]); assert.equal(get('excuse'), undefined);
});

// ------------------------------------------------------------------ secrecy
const others = (g, seat) => JSON.stringify([g.table(), ...ALL.filter((i) => i !== seat).map((i) => g.phone(i)), g.s.pending]);
test('secrecy: carvings, votes, Cloaks, guesses and final votes change nothing anywhere else', () => {
  const pair = () => [open(31), open(31)], both = (gs, f) => gs.forEach(f), same = (gs, seat, why) => assert.equal(others(gs[0], seat), others(gs[1], seat), why);
  const gs = pair(), picture = [horse(), t.doodle('Cat')];
  both(gs, (g) => g.until('carve')); both(gs, (g, k) => g.ok(1, { type: 'saveStrokes', chapter: 1, revision: 1, strokes: picture[k].slice(0, 1 + k) })); same(gs, 1, 'half a carving');
  both(gs, (g, k) => g.ok(1, { type: 'finishCarving', chapter: 1, revision: 2, strokes: picture[k] })); same(gs, 1, 'a carving');
  both(gs, (g) => { for (const i of [0, 2, 3]) g.ok(i, { type: 'finishCarving', chapter: 1, revision: 1, strokes: horse() }); });
  while (gs[0].table().phase !== 'plead') { same(gs, 1, 'covered stone in ' + gs[0].table().phase); both(gs, (g) => g.tick()); }
  both(gs, beg); same(gs, 1); both(gs, (g, k) => g.ok(3, { type: 'choose', stone: k, cloak: k ? 1 : null }));
  for (const seat of [3]) assert.equal(JSON.stringify([gs[0].table(), gs[0].phone(0), gs[0].phone(2)]), JSON.stringify([gs[1].table(), gs[1].phone(0), gs[1].phone(2)]), 'vote and Cloak of seat ' + seat);
  const c = [open(40), open(40)]; both(c, (g) => { carve(g); beg(g); }); both(c, (g, k) => vote(g, [0, 0, 0, 0], [null, null, null, k ? 1 : null]));
  while (c[0].table().phase !== 'firstGuess') { same(c, 3, 'a Cloak stays hidden in ' + c[0].table().phase); both(c, (g) => g.tick()); }
  both(c, (g, k) => g.ok(3, { type: 'firstGuess', word: k ? wrongFor(g, 3) : wordOf(g) })); same(c, 3, 'first guess');
  both(c, (g) => { for (const i of [1, 2]) g.ok(i, { type: 'firstGuess', word: wrongFor(g, i) }); }); const o = c.map((g) => g.table().open.first.map((x) => x.word)); assert.notDeepEqual(o[0], o[1], 'now shown');
  const d = [open(40), open(40)]; both(d, (g) => { carve(g); beg(g); vote(g, [0, 0, 0, 0]); g.until('firstGuess'); for (const i of [1, 2, 3]) g.ok(i, { type: 'firstGuess', word: wrongFor(g, i) }); if (g.table().open.memory === 'thinking') g.ok(0, { type: 'memory', stroke: null }); });
  both(d, (g, k) => g.ok(3, { type: 'finalVote', word: k ? wrongFor(g, 3) : wordOf(g) })); same(d, 3, 'final vote');
  both(d, (g) => { g.ok(2, { type: 'finalVote', word: wrongFor(g, 2) }); g.ok(1, { type: 'finalVote', word: wrongFor(g, 1) }); });
  for (;;) { const v = d[0].table(); if (v.phase === 'reveal' && v.open.reveal.votes.find((x) => x.seat === 3).shown) break; assert.equal(v.phase, 'reveal'); both(d, (g) => g.s.takeEvents()); same(d, 3, 'final vote at step ' + v.open.reveal.step); both(d, (g) => g.tick()); }
  assert.notEqual(others(d[0], 3), others(d[1], 3));
});

test('secrecy: secret words and coming disasters never leave the Mac early', () => {
  const a = open(50), b = open(50), st = b.s.state.chapters[0], swap = (list, x, y) => { [list[x], list[y]] = [list[y], list[x]]; };
  const unused = st.words.find((w) => !st.secrets.includes(w)); st.secrets[2] = unused; swap(st.deck, 2, 3);
  const same = (why) => assert.equal(others(a, 2), others(b, 2), why), each = (f) => { f(a); f(b); };
  same(); each((g) => g.until('carve')); same(); each(carve);
  while (a.table().phase !== 'plead') { same(a.table().phase); each((g) => g.tick()); }
  each(beg); same('choose'); each((g) => vote(g, [2, 2, 2, 2])); while (a.table().phase !== 'firstGuess') { same(a.table().phase); each((g) => g.tick()); }
  each((g) => { for (const i of [0, 1, 3]) g.ok(i, { type: 'firstGuess', word: g.phone(i).reading.words.find((w) => !w.own && ![unused, a.s.state.chapters[0].secrets[2]].includes(w.word)).word }); }); same('compare');
  each((g) => { if (g.table().open.memory === 'thinking') g.ok(2, { type: 'memory', stroke: null }); for (const i of [0, 1, 3]) g.ok(i, { type: 'finalVote', word: g.table().open.first.find((x) => x.seat === i).word }); });
  while (a.table().open.reveal.step !== 'word') { same('reveal ' + a.table().open.reveal.step); each((g) => g.tick()); }
  assert.notEqual(others(a, 2), others(b, 2), 'the true word is out now');
  // Nothing covered or unannounced is ever in the table's data
  const g = open(51), leak = () => { const v = g.table(), text = JSON.stringify(v), s = g.s.state;
    v.disasters.forEach((d, i) => { if (d.state === 'hidden') { assert.deepEqual(Object.keys(d), ['slot', 'state']); assert.ok(!text.includes(t.DISASTERS[s.chapters[s.chapter - 1].deck[i]].name)); } });
    v.stones.forEach((x) => { if (['blank', 'covered'].includes(x.status)) assert.ok(!x.picture && !x.word); }); if (['chapterOpen', 'carve'].includes(v.phase)) assert.equal(v.words, null); };
  carve(g); while (g.table().phase !== 'plead') { leak(); g.tick(); } leak(); beg(g); leak(); vote(g, [0, 0, 0, 0]); read(g, 2); leak(); g.until('warn'); leak(); assert.equal(g.table().disasters.filter((d) => d.state === 'hidden').length, 1);
});

test('secrecy: until the reveal nobody else receives where the lost parts were, how many lines there were, or which were added', () => {
  for (const deck of [['rockfall', 'descendant', 'flood', 'landslide'], ['sandstorm', 'shepherd', 'frost', 'earthquake']]) {
    const g = open(33); g.s.state.chapters[0].deck = deck; carve(g, { 0: t.doodle('Cat') }); beg(g); vote(g, [1, 1, 1, 1]); read(g, 2); beg(g); vote(g, [0, 0, 0, 0]); g.until('uncover');
    const st = g.s.state.stones[0][0], full = t.look(st, st.marks.length), living = new Set(seenPoints(full)); assert.ok(t.countAlive(full) < t.countAll(full), 'something is lost');
    const check = () => {
      const seen = [g.table().open.drawing, ...[1, 2, 3].map((i) => g.phone(i).reading.picture)];
      for (const d of seen) { assert.ok(d.every((s) => s.kind === 'carved' && /^1+$/.test(s.f) && s.xy.length === 2 * s.f.length)); assert.deepEqual(new Set(seenPoints(d)), living); }
      for (const i of [1, 2, 3]) assert.equal(g.phone(i).carver, null);
    };
    check(); g.until('firstGuess'); check(); for (const i of [1, 2, 3]) g.ok(i, { type: 'firstGuess', word: wrongFor(g, i) }); assert.equal(g.table().phase, 'compare'); check();
  }
});

test('secrecy: answers to a move, refusals and clocks say nothing about others', () => {
  const g = open(40); carve(g); beg(g); const [a, b] = [open(40), open(40)]; for (const x of [a, b]) { carve(x); beg(x); }
  // somebody else already put a Cloak on that stone: no refusal, no hint, the same clock
  a.ok(3, { type: 'choose', stone: 0, cloak: 1 }); b.ok(3, { type: 'choose', stone: 0, cloak: null });
  assert.equal(a.act(2, { type: 'choose', stone: 0, cloak: 1 }), b.act(2, { type: 'choose', stone: 0, cloak: 1 })); assert.deepEqual(a.s.timerView(), b.s.timerView());
  // a right guess and a wrong one get the same silent answer, first and last; only your own word is refused, and only to you
  vote(g, [0, 0, 0, 0]); g.until('firstGuess'); const names = g.table().words.map((w) => w.word), own = [1, 2, 3].map((i) => g.phone(i).secret.word);
  const tried = open(40); carve(tried); beg(tried); vote(tried, [0, 0, 0, 0]); tried.until('firstGuess');
  const reply = (type, w) => { const s = new Session({ game, slug: 'x', players, saved: clone(tried.s.save()), clock: { now: () => 0, set: () => 1, clear() {} } }); s.resume(); return s.act(1, { type, word: w }); };
  for (const w of names) assert.equal(reply('firstGuess', w), w === own[0] ? 'Not that one. You know why.' : null, 'also for the word of seat 2 or 3, and the true one');
  for (const i of [1, 2, 3]) tried.ok(i, { type: 'firstGuess', word: wrongFor(tried, i) }); if (tried.table().open.memory === 'thinking') { assert.equal(reply('finalVote', own[1]), 'Waiting for the carver.'); tried.ok(0, { type: 'memory', stroke: null }); }
  for (const w of names) assert.equal(reply('finalVote', w), w === own[0] ? 'Not that one. You know why.' : null);
});

test('a Cloak that came back is mentioned once, not again after a vote in which its owner slept', () => {
  const g = open(8); carve(g); beg(g); vote(g, [0, 0, 0, 0], [null, 0]); assert.equal(g.phone(1).cloak.returned, true); read(g, 2); beg(g);
  for (const i of [0, 2, 3]) g.ok(i, { type: 'choose', stone: 2, cloak: null }); while (g.table().phase === 'choose') g.tick(); assert.equal(g.phone(1).cloak.returned, false); assert.equal(g.phone(1).cloak.state, 'ready');
});

test('an abandoned phone gets the long patience once, then only the guide clock, until it moves again', () => {
  const g = open(9), vote3 = (n) => { for (const i of [0, 2, 3]) g.ok(i, { type: 'choose', stone: n, cloak: null }); };
  carve(g); beg(g); vote3(0); g.tick(); assert.deepEqual([g.table().phase, g.table().late], ['choose', true]); g.tick(); assert.equal(g.table().phase, 'opening');
  g.until('firstGuess'); for (const i of [2, 3]) g.ok(i, { type: 'firstGuess', word: wrongFor(g, i) }); g.tick(); assert.equal(g.table().phase, 'compare', 'no second minute for seat 1');
  if (g.table().open.memory === 'thinking') g.ok(0, { type: 'memory', stroke: null }); for (const i of [2, 3]) g.ok(i, { type: 'finalVote', word: wordOf(g) }); g.tick(); assert.equal(g.table().phase, 'reveal');
  g.until('plead'); while (g.table().phase === 'plead') { const i = g.table().waiting[0]; if (i === 1) g.ok(1, { type: 'begged' }); else g.tick(); } // seat 1 is back
  vote3(2); g.tick(); assert.deepEqual([g.table().phase, g.table().late], ['choose', true], 'patience again');
  // when everybody is silent, the game never hurries
  const h = open(9); carve(h); h.until('plead'); while (h.table().phase === 'plead') h.tick(); h.tick(); h.tick(); h.until('firstGuess'); h.tick(); assert.deepEqual([h.table().phase, h.table().late], ['firstGuess', true]);
});

test('rejoin: a saved and reopened game shows every screen exactly as it was', () => {
  const g = open(60), check = () => { const saved = clone(g.s.save()), s = new Session({ game, slug: 'x', players, saved, clock: { now: () => 0, set: () => 1, clear() {} } }); assert.deepEqual([s.tableView(), ...ALL.map((i) => s.phoneView(i))], [g.table(), ...ALL.map(g.phone)]); };
  g.until('carve'); g.ok(0, { type: 'saveStrokes', chapter: 1, revision: 3, strokes: horse().slice(0, 3) }); check(); carve0(); function carve0() { for (const i of ALL) g.ok(i, { type: 'finishCarving', chapter: 1, revision: 9, strokes: horse() }); }
  check(); beg(g); g.ok(1, { type: 'choose', stone: 3, cloak: 0 }); check(); assert.deepEqual(g.phone(1).choose.mine, { stone: 3, cloak: 0 }); vote(g, [0, 0, 0, 0]); read(g, 1, true); check(); g.until('fire'); check();
});

test('what may not be said or carved is told in the rules, on the table and on the phones, and the Sandstorm owns up to the dots', () => {
  const file = (n) => fs.readFileSync(path.join(__dirname, n), 'utf8'), steps = JSON.parse(file('meta.json')).howToPlay; assert.ok(steps.length <= 7);
  assert.ok(steps.some((x) => /Never say your own word aloud, not even to rule it out/.test(x))); assert.ok(steps.some((x) => /no letters, no numbers, no agreed signals/.test(x)));
  assert.ok(steps.some((x) => x.includes('starts with ' + C.START_FLAMES + ' flames and holds ' + C.MAX_FLAMES))); assert.ok(steps.some((x) => x.includes('unfinished stone costs ' + C.UNFINISHED_COST + ' flames and spares the others nothing')));
  // table: while the words appear, while the carver thinks and while everybody argues. Phones: in the same three moments
  assert.equal(file('table.js').split('not even to rule it out').length - 1, 3); assert.equal(file('phone.js').split('not even to rule it out').length - 1, 3);
  assert.match(file('table.js'), /no letters, no numbers, no agreed signals/); assert.match(file('phone.js'), /No letters, numbers or signals/i);
  assert.match(t.DISASTERS.sandstorm.text, /every dot/); assert.match(t.DISASTERS.sandstorm.short, /Dots/); assert.ok(file('art.js').includes(t.DISASTERS.sandstorm.text));
  const o = [], n = t.normalise([[500, 100, 500, 900], [100, 500, 900, 500], [200, 200, 800, 200], [300, 300], [700, 300], [500, 350]]); t.applyDisaster(n, 'sandstorm').forEach((s) => o.push(s.f.includes('1'))); assert.deepEqual(o.slice(3), [false, false, false], 'every dot goes');
});

test('table: two disasters in a row are two moments, and the count of stones follows an unfinished one', () => {
  const src = fs.readFileSync(path.join(__dirname, 'table.js'), 'utf8'), keyOf = new Function('return ' + src.match(/const keyOf = ([^;]+);/)[1])();
  const g = open(14); g.until('carve'); for (const i of [0, 1, 2]) g.ok(i, { type: 'finishCarving', chapter: 1, revision: 1, strokes: horse() }); while (g.table().phase !== 'strike') g.tick();
  const one = keyOf(g.table()); g.tick(); assert.equal(g.table().phase, 'strike'); assert.notEqual(keyOf(g.table()), one, 'the second strike must be played, not skipped'); assert.equal(g.table().stonesTotal, 7);
  assert.match(src, /key: 'tlabel'[^\n]*sig: `[^`]*stonesTotal/, 'the label is redrawn when the total changes');
});

test('table: the sign over the last stone says Out for every result that puts the fire out', () => {
  const src = fs.readFileSync(path.join(__dirname, 'table.js'), 'utf8'), fate = new Function('return ' + src.match(/const fate = (.+?); \/\//)[1])();
  const says = (from) => [0, 1, 2, 3].map((n) => fate(t.flameMath(from, n, true).change, from, t.C.MAX_FLAMES));
  assert.deepEqual(says(2), ['Out', 'Out', '0', '+2']); assert.deepEqual(says(3), ['Out', '-2', '0', '+2']); assert.deepEqual(says(7), ['Out', '-2', '0', '+1']); assert.deepEqual(says(8), ['Out', '-2', '0', '0']);
});

test('the share of the drawing that is left is told only with the result', () => {
  const g = open(33); carve(g); beg(g); vote(g, [0, 0, 0, 0]);
  while (g.table().phase !== 'fire') { const p = g.table().phase; assert.ok(!JSON.stringify([g.table(), ...ALL.map(g.phone)]).includes('"survived"'), p); if (p === 'firstGuess') read(g, 2, true); else g.tick(); }
  assert.ok(g.table().fire.survived > 0);
});

test('VIEWS.md is in step with game.js', () => {
  const text = fs.readFileSync(path.join(__dirname, 'VIEWS.md'), 'utf8'), rng = makeRng({ s: 1 }), keys = { table: new Set(), phone: new Set() }, phases = new Set(), names = new Set();
  const g = open(77); let n = 0;
  while (!g.s.result && n++ < 3000) {
    const v = g.table(); phases.add(v.phase); Object.keys(v).forEach((k) => keys.table.add(k)); Object.keys(g.phone(0)).forEach((k) => keys.phone.add(k)); g.s.takeEvents().forEach((e) => names.add(e.name));
    if (v.waiting.length) { const i = rng.pick(v.waiting); g.ok(i, game.bot(g.phone(i), i, rng)); } else g.tick();
  }
  for (const p of phases) assert.ok(text.includes('### `' + p + '`'), 'VIEWS.md lacks phase ' + p);
  for (const k of [...keys.table, ...keys.phone]) assert.ok(text.includes('`' + k + '`'), 'VIEWS.md lacks field ' + k);
  for (const e of names) assert.ok(text.includes('| `' + e + '`'), 'VIEWS.md lacks event ' + e);
  const blocks = [...text.matchAll(/```json (table|phone)\n([\s\S]*?)```/g)]; assert.ok(blocks.length > 20);
  for (const [, who, body] of blocks) for (const k of Object.keys(JSON.parse(body))) assert.ok(keys[who].has(k), `VIEWS.md shows ${who} field ${k}, which does not exist`);
});
