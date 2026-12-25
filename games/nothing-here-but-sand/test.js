'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { Session, makeRng, clone } = require('../../lib/session');
const game = require('./game.js');
const I = game.internals, SEATS = [0, 1, 2, 3];
const players = ['Ana', 'Ben', 'Cleo', 'Dan'].map((name, seat) => ({ seat, name, color: '#000', shape: 'circle' }));
// clue ids: 0 north, 1 south, 2 shore, 3 inland, 4 palm, 5 no palm, 6 skull, 7 no skull, 8 campfire, 9 no campfire, 10 cannon, 11 no cannon
const ELBOW = 0, TUB = 1, GULL = 2, TOE = 3, TROUSERS = 7, GOAT = 9, BARNACLE = 11;

// A game on a fake clock, driven step by step.
function table(seed = 1, saved = null) {
  const g = { now: 1e6, pending: null, events: [] };
  const clock = { now: () => g.now, set: (fn, ms) => (g.pending = { fn, at: g.now + ms }), clear: (x) => { if (g.pending === x) g.pending = null; } };
  const s = g.s = new Session({ game, slug: 'nothing-here-but-sand', players, seed, clock, saved });
  if (saved) s.resume();
  Object.defineProperty(g, 'st', { get: () => s.state });
  Object.defineProperty(g, 'phase', { get: () => s.state.phase });
  const log = () => g.events.push(...s.takeEvents());
  g.view = () => s.tableView(); g.phone = (i) => s.phoneView(i);
  g.expire = () => { const p = g.pending; assert.ok(p, 'a timer runs in ' + g.phase); g.pending = null; g.now = p.at; p.fn(); log(); };
  g.do = (seat, a) => { const r = s.act(seat, a); assert.equal(r, null, `${JSON.stringify(a)} refused: ${r}`); log(); };
  g.no = (seat, a) => { const before = JSON.stringify(s.state), r = s.act(seat, a); assert.equal(typeof r, 'string', JSON.stringify(a) + ' should be refused'); assert.equal(JSON.stringify(s.state), before); return r; };
  g.until = (phase) => { for (let i = 0; g.phase !== phase; i++) { assert.ok(i < 600, `${phase} never came, stuck at ${g.phase}`); g.expire(); } };
  g.board = (long = false, tipsy = false) => { if (long || tipsy) g.do(-1, { type: 'options', long, tipsy }); SEATS.forEach((i) => g.do(i, { type: 'aboard' })); };
  // posts: [to, spot, clue id] or null per seat. The wanted clue is put on the card, so a script is independent of the dealer.
  g.bottles = (posts) => {
    assert.equal(g.phase, 'bottle');
    posts.forEach((p, seat) => {
      if (!p) return;
      g.do(seat, { type: 'address', to: p[0], spot: p[1] });
      const own = s.state.isle.clues[seat] === p[2], cards = s.state.write[seat].cards;
      if (!own && !cards.some((c) => c.kind === 'forged' && c.clue === p[2])) cards[1].clue = p[2];
      g.do(seat, { type: 'seal', card: own ? 'own' : cards.find((c) => c.kind === 'forged' && c.clue === p[2]).id });
    });
    if (posts.some((p) => !p)) { g.expire(); g.expire(); }
    assert.equal(g.phase, 'delivery');
  };
  g.dig = (spots) => { g.until('dig'); spots.forEach((spot, i) => { if (spot != null) g.do(i, { type: 'dig', spot }); }); if (spots.includes(null)) { g.expire(); g.expire(); } assert.equal(g.phase, 'march'); g.expire(); assert.equal(g.phase, 'dug'); };
  g.day = (posts, spots, says = {}) => {
    g.until('bottle'); g.bottles(posts); g.dig(spots);
    g.expire(); if (g.phase === 'peek') { SEATS.forEach((i) => g.do(i, { type: 'peekDone' })); assert.deepEqual(g.view().lamps, [true, true, true, true]); g.expire(); }
    while (g.phase === 'spotlight') { const p = s.state.speaker; if (!p.said) g.do(p.seat, { type: 'speak', line: says[p.seat] || 'sand' }); g.expire(); }
  };
  g.reserve = (clues = [0, 2, 4, 7], chest = I.RESERVE.chest) => { Object.assign(s.state.isle, { masks: I.RESERVE.masks.slice(), chest, clues }); };
  log();
  return g;
}
const RING = [[1, GULL, 0], [2, GULL, 2], [3, GULL, 4], [0, GULL, 7]], BACK = [[3, GULL, 0], [0, GULL, 2], [1, GULL, 4], [2, GULL, 7]];

// Plays with the robots. watch(g, before) runs after every step.
function robots(seed, { options, watch, scheme = false } = {}) {
  const g = table(seed), rng = makeRng({ s: seed * 17 + 3 });
  if (options) g.do(-1, { type: 'options', ...options });
  for (let n = 0; !g.s.result; n++) {
    assert.ok(n < 3000, 'the game ends');
    const waiting = g.view().waiting.filter((i) => g.phase !== 'peek' || !g.st.peeked[i]), before = { phase: g.phase, speaker: g.st.speaker };
    if (waiting.length && !(scheme && g.phase === 'scheme')) { const i = rng.pick(waiting); g.do(i, game.bot(g.phone(i), i, rng)); g.now += 900; } else g.expire();
    if (watch) watch(g, before);
  }
  return g;
}

const check = (masks, clues, chest) => {
  const m = clues.map((c) => I.clueMask(masks, c)), n = (...l) => I.bits(l.reduce((a, b) => a & b));
  assert.equal(new Set(clues.map((c) => c >> 1)).size, 4);
  m.forEach((x) => assert.ok(n(x) >= 6 && n(x) <= 8));
  const pairs = [], threes = [];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) pairs.push(n(m[i], m[j]));
  for (let i = 0; i < 4; i++) threes.push(n(...m.filter((_, k) => k !== i)));
  assert.ok(Math.min(...pairs) >= 3 && Math.min(...threes) >= 1);
  assert.deepEqual(I.list(m[0] & m[1] & m[2] & m[3]), [chest]);
  return { pairs: pairs.sort(), threes: threes.sort() };
};

test('islands: 10,000 are fair, and all twelve spots hide a chest', () => {
  const rng = makeRng({ s: 4 }), seen = new Set();
  for (let i = 0; i < 10000; i++) { const x = I.makeIsland(rng); check(x.masks, x.clues, x.chest); seen.add(x.chest); }
  assert.equal(seen.size, 12);
});

test('the public map does not give the chest away: at least six spots could hide it, and any spot can return', () => {
  const rng = makeRng({ s: 14 }), fours = []; for (let m = 0; m < 64; m++) if (I.bits(m) === 4) fours.push([0, 1, 2, 3, 4, 5].filter((f) => (m >> f) & 1));
  const could = (masks, id) => { const t = I.truths(masks, id); return fours.some((f) => I.fair(masks, f.map((i) => t[i]), id)); };
  let typical = 0, back = 0, before = -1; const N = 1500, count = Array(12).fill(0);
  for (let k = 0; k < N; k++) {
    const x = I.makeIsland(rng), ids = I.SPOTS.map((s) => s.id), own = I.clueMask(x.masks, x.clues[0]); assert.ok(ids.filter((i) => could(x.masks, i)).length >= 6); count[x.chest]++; if (x.chest === before) back++; before = x.chest;
    // the map reader: the spot allowed by your own clue that shares four features with the most others
    const near = (i) => ids.filter((o) => o !== i && x.masks.filter((m) => ((m >> i) & 1) === ((m >> o) & 1)).length >= 4).length, l = I.list(own), top = Math.max(...l.map(near)), best = l.filter((i) => near(i) === top); if (best.includes(x.chest)) typical += 1 / best.length;
  }
  assert.ok(typical / N < 0.27, `the map reader is right ${(100 * typical / N).toFixed(1)}% of the time`); assert.ok(back > 0); assert.ok(Math.min(...count) > N / 24, count.join());
});

test('the reserve island is as worked out by hand', () => {
  const r = check(I.RESERVE.masks, I.RESERVE.clues, I.RESERVE.chest);
  assert.deepEqual(r, { pairs: [4, 4, 4, 4, 4, 5], threes: [2, 2, 3, 3] });
});

test('forgeries: 10,000 deals follow the rules and never depend on the chest', () => {
  const rng = makeRng({ s: 9 });
  for (let i = 0; i < 10000; i++) {
    const { masks, clues } = i % 50 ? table.last : (table.last = I.makeIsland(rng)), spot = rng.int(12), a = rng.int(4), b = (a + rng.range(1, 3)) % 4;
    const two = I.dealForgeries(rng, masks, spot, clues[b], clues[a]);
    assert.equal(two.length, 2); assert.notEqual(two[0], two[1]);
    const fits = (c) => I.list(I.clueMask(masks, c)).includes(spot); for (const c of two) { assert.notEqual(c >> 1, clues[b] >> 1); assert.notEqual(c, clues[a]); }
    assert.equal(two.filter(fits).length, fits(clues[a]) ? 2 : 1, 'both fit the spot; one does not when your own clue does not'); assert.notEqual(two[0] >> 1, two[1] >> 1);
  }
  const cards = (chest) => { const g = table(77); g.board(); g.reserve([0, 2, 4, 7], chest); g.until('bottle'); g.do(0, { type: 'address', to: 1, spot: 5 }); return JSON.stringify(g.phone(0).write.cards); };
  const all = I.SPOTS.map((x) => cards(x.id));
  assert.equal(new Set(all).size, 1);
});

test('secrecy: a clue that does not fit its spot proves nothing about the sender, whatever the day', () => {
  const n = { own: 0, forged: 0 };
  for (let seed = 1; seed <= 200; seed++) { const g = table(seed), rng = makeRng({ s: seed }); g.board(); g.until('bottle');
    for (const i of SEATS) { g.do(i, { type: 'address', to: (i + 1) % 4, spot: rng.int(12) }); const cards = g.phone(i).write.cards, own = cards.find((c) => c.kind === 'own'); assert.equal(cards.some((c) => c.kind === 'forged' && !c.fits), !own.fits); g.do(i, { type: 'seal', card: rng.pick(cards).id }); }
    g.st.bottles.forEach((b) => { if (!I.list(I.clueMask(g.st.isle.masks, b.clue)).includes(b.spot)) n[b.card]++; }); }
  assert.ok(n.own > 60 && n.forged > 60, JSON.stringify(n));
});

test('a clue you were sent stays on offer as second-hand news', () => {
  let sent = 0, kept = 0;
  for (let seed = 1; seed <= 60; seed++) robots(seed + 700, { watch(g, before) { if (g.phase !== 'bottle' || before.phase !== 'bottle') return; for (const i of SEATS) { const w = g.st.write[i]; if (w.sealed || !w.cards.length) continue; const own = g.st.isle.clues[i]; for (const c of new Set(g.st.bottles.filter((b) => b.to === i && b.day < g.st.day && b.clue !== own).map((b) => b.clue))) { sent++; if (w.cards.some((x) => x.kind === 'passed' && x.clue === c)) kept++; } } } });
  assert.ok(sent > 100 && kept / sent > 0.9, `${kept} of ${sent}`);
});

test('gossip is true, never points out the chest, and pity is always right and only for the lonely', () => {
  const codes = {};
  for (let seed = 1; seed <= 250; seed++) robots(seed, { watch(g, before) {
    const s = g.st;
    if (g.phase === 'delivery' && before.phase === 'bottle') {
      const lonely = SEATS.filter((i) => !s.bottles.some((b) => b.day === s.day && b.to === i));
      assert.deepEqual(s.pities.filter((p) => p.day === s.day).map((p) => p.seat), lonely);
      s.pities.forEach((p) => assert.notEqual(p.spot, s.isle.chest));
    }
    if (g.phase === 'gossip' && before.phase === 'delivery') {
      const l = s.gossips[s.gossips.length - 1], post = s.bottles.filter((b) => b.day === s.day), forged = post.filter((b) => b.forged), named = post.map((b) => b.spot), lone = s.holes.map((h) => h.spot);
      codes[l.code] = (codes[l.code] || 0) + 1; assert.equal(l.lie, false);
      const truth = { G0: () => !post.length, G1: () => forged.length > 0, G2: () => l.text === `Exactly ${forged.length} clues today are forged!`, G3: () => !forged.length, G4: () => named.includes(l.parts[1].spot), G5: () => new Set(named).size < named.length, G6: () => named.length > 2 && new Set(named).size === named.length,
        G7: () => forged.some((b) => l.text.endsWith(['the river!', 'the shore!', 'palms!', 'skulls!', 'campfires!', 'cannons!'][b.clue >> 1])), G8: () => post.some((b) => b.card === 'passed'), G9: () => forged.some((b) => b.from === l.parts[0].seat || b.from === l.parts[2].seat),
        G10: () => post.some((b) => !I.list(I.clueMask(s.isle.masks, s.isle.clues[b.from])).includes(b.spot) || s.digs.some((d) => d.seat === b.from && d.spot === b.spot && d.code === 'sand')), G11: () => lone.includes(s.isle.chest), G12: () => lone.length > 0 && !lone.includes(s.isle.chest) && !s.digs.some((d) => d.code === 'squabble' && d.spot === s.isle.chest) }[l.code];
      assert.ok(truth(), `${l.code} "${l.text}" must be true`);
      assert.ok(I.list(s.couldBe).includes(s.isle.chest)); if (l.code === 'G11' || l.code === 'G12') assert.ok(I.bits(s.couldBe) >= 3);
      if (l.code !== 'G4') assert.equal(s.gossips.filter((x) => x.code === l.code).length, 1);
    }
  } });
  for (let i = 1; i <= 12; i++) assert.ok(codes['G' + i], `G${i} was heard`);
});

test('G4 names the chest no more often than the bottles do', () => {
  let said = 0, expected = 0, n = 0;
  for (let seed = 1; seed <= 60; seed++) robots(seed + 5000, { watch(g, before) {
    if (g.phase !== 'gossip' || before.phase !== 'delivery') return; const s = g.st, post = s.bottles.filter((b) => b.day === s.day), rng = makeRng({ s: n + 1 });
    for (let k = 0; k < 40; k++) { const l = I.gossipLines(s, rng, false).find((x) => x.code === 'G4'); n++; expected += post.filter((b) => b.spot === s.isle.chest).length / post.length; if (l.parts[1].spot === s.isle.chest) said++; }
  } });
  assert.ok(n > 5000); assert.ok(Math.abs(said - expected) / n < 0.02, `${said} against ${expected} of ${n}`);
});

test('tipsy parrot: one false line on day 1 or 2, stamped HIC! only in the Inquest', () => {
  let hics = 0;
  for (let seed = 1; seed <= 80; seed++) robots(seed, { options: { long: true, tipsy: true }, watch(g, before) {
    const s = g.st;
    if (g.phase === 'gossip' && before.phase === 'delivery') {
      const l = s.gossips[s.gossips.length - 1], f = I.gossipFacts(s), t = l.text; assert.equal(l.lie, l.day === s.tipsyDay); assert.ok(!/G11|G12/.test(l.code));
      const n = f.post.length, num = Number((t.match(/Exactly (\d)/) || [])[1]);
      const truth = { G0: true, G1: f.forged.length > 0, G2: num === f.forged.length, G3: !f.forged.length, G4: l.code === 'G4' && f.named.includes(l.parts[1].spot), G5: f.kinds < n, G6: f.kinds === n, G7: f.features.some((i) => t.endsWith(['the river!', 'the shore!', 'palms!', 'skulls!', 'campfires!', 'cannons!'][i])), G8: f.passed, G9: l.code === 'G9' && f.forgers.some((i) => i === l.parts[0].seat || i === l.parts[2].seat), G10: f.knows || (l.lie && f.tipped) }[l.code];
      assert.equal(truth, !l.lie, `${l.code} on day ${l.day}`);
      assert.ok(!JSON.stringify(g.view()).includes('hic') && !JSON.stringify(g.view()).includes('"lie"'));
    }
    if (g.phase === 'inquest-scores') hics += g.view().inquest.days.filter((d) => d.gossip.hic).length;
  } });
  assert.ok(hics > 100);
});

test('tipsy parrot: a spot the parrot itself ruled out for the writer is no lying line', () => {
  const g = table(40); g.board(false, true); g.reserve(); g.day([[1, GULL, 0], [0, GULL, 2], [1, GULL, 4], [1, GULL, 7]], [5, 6, 7, 8]); g.until('bottle');
  const s = g.st, tip = s.pities.find((p) => p.seat === 2), fit = I.list(I.clueMask(s.isle.masks, 4)).filter((x) => x !== 6 && x !== 7 && x !== TUB); tip.spot = fit[0]; // Cleo was told it is empty, and it fits her own clue
  g.bottles([[2, TUB, 0], [2, TUB, 2], [3, fit[0], 4], [2, ELBOW, 1]].map((p, i) => (i === 2 ? p : [p[0], I.list(I.clueMask(s.isle.masks, s.isle.clues[i])).find((x) => !s.digs.some((d) => d.seat === i && d.spot === x)), p[2]])));
  const f = I.gossipFacts(s); assert.equal(f.knows, false); assert.equal(f.tipped, true); for (let k = 1; k <= 30; k++) assert.ok(!I.gossipLines(s, makeRng({ s: k }), true).some((l) => l.code === 'G10'));
});

test('table words: no ban on day 1 of any island, and a missing bottle is explained long enough to read, and nobody walks on while digging', () => {
  const t = fs.readFileSync(path.join(__dirname, 'table.js'), 'utf8'); assert.ok(t.includes("v.day === 1 ? 'One captain, one spot, one clue. True or forged.' : 'Not to the captain you wrote to yesterday.'"));
  assert.ok(t.includes("['No post', 'today!']")); assert.match(t, /cast\.values\(\)\) a\.el\.getAnimations\(\)\.forEach\(\(x\) => x\.cancel\(\)\)/, 'nobody digs while still walking'); assert.ok(Number(t.match(/const first = rum \? (\d+) :/)[1]) >= 2000);
});

test('score table: two, three and four at the chest, with and without the finder', () => {
  for (const [island, v] of [6, 9, 12, 15].entries()) for (const n of [2, 3, 4]) for (const finder of [false, true]) {
    const g = table(3); g.board(true); g.st.island = island; g.reserve();
    if (finder) g.day(RING, [TUB, 6, 7, 8]); else g.day(RING, [GULL, 6, 7, 8]);
    g.day(BACK, SEATS.map((i) => (i < n ? TUB : 8))); g.until('inquest-scores');
    const share = { 2: v, 3: Math.floor(v / 2), 4: 0 }[n], want = SEATS.map((i) => (i < n ? share : 0)); if (finder && n < 4) want[0] += [2, 3, 6, 7][island];
    assert.deepEqual(g.st.gold, want, `value ${v}, ${n} captains, finder ${finder}`);
    assert.equal(g.view().inquest.chest.outcome, n === 4 ? 'monkeys' : 'raised');
  }
});

test('finder: twice alone still pays 2, and two finders are both paid', () => {
  let g = table(4); g.board(); g.reserve();
  g.day(RING, [TUB, 6, 7, 8]); g.day(BACK, [TUB, 6, 7, 8]); g.day(RING, [TUB, TUB, 7, 8]); g.until('inquest-scores');
  assert.deepEqual(g.st.gold, [8, 6, 0, 0]);
  g = table(4); g.board(); g.reserve();
  g.day(RING, [TUB, 6, 7, 8]); g.day(BACK, [6, TUB, 7, 8]); g.day(RING, [TUB, TUB, 7, 8]); g.until('inquest-scores');
  assert.deepEqual(g.st.gold, [8, 8, 0, 0]);
});

test('the worked example: Ana 10, Ben 22, Cleo 8, Dan 19: two finders, on an island worth 3 and one worth 6 to them', () => {
  const g = table(5); g.board(); g.reserve();
  g.day([[1, ELBOW, 0], [0, GULL, 2], [3, TROUSERS, 4], [2, GOAT, 1]], [ELBOW, ELBOW, TUB, BARNACLE]);
  assert.deepEqual(g.st.stamps, [{ spot: ELBOW, day: 1 }]);
  g.until('bottle'); assert.deepEqual(g.view().fedUp, [[0, 1]]); assert.equal(g.phone(0).fedUpWith, 1); assert.equal(g.phone(2).fedUpWith, null);
  g.bottles([[3, TUB, 0], [2, GULL, 2], [0, TUB, 4], [0, TUB, 7]]);
  assert.equal(g.st.pities.filter((p) => p.day === 2).length, 1); assert.deepEqual(g.view().parrotTo, [1]);
  g.until('scheme'); g.do(0, { type: 'switch', bottle: 22, on: true }); g.do(0, { type: 'switch', bottle: 11, on: true });
  assert.deepEqual(g.phone(0).map.filter((m) => m.possible).map((m) => m.spot), [TUB]); assert.equal(g.phone(0).spotsLeft, 1);
  g.dig([TUB, 6, TUB, 8]); g.until('inquest-scores');
  assert.deepEqual(g.st.gold, [6, 0, 8, 0]);
  const x = g.view().inquest; assert.deepEqual(x.lines.map((l) => [l.seat, l.said, l.truth, l.lie]).sort(), [[2, 'sand', 'chest', true], [3, 'sand', 'sand', false]]);
  assert.deepEqual(x.days[0].bottles.map((b) => b.stamp), ['genuine', 'genuine', 'genuine', 'forged']); assert.deepEqual(x.clues[3].left, [TUB]);
  // island 2, worth 9: Dan found it, then Ana, Ben and Dan raise it
  g.until('island'); g.reserve(); const forged = [[1, GULL, 3], [2, GULL, 3], [3, GULL, 4], [0, GULL, 3]];
  g.day([[1, GULL, 0], [2, GULL, 9], [3, GULL, 4], [0, GULL, 9]], [5, 6, 7, TUB]); g.day(BACK, [TUB, TUB, 7, TUB]); g.until('inquest-scores');
  assert.deepEqual(g.st.gold, [10, 4, 8, 7]);
  // island 3, worth 12: Ben found it, then Ben and Dan raise it
  g.until('island'); g.reserve();
  g.day(forged.map((f, i) => (i === 1 || i === 3 ? f : RING[i])), [5, TUB, 7, 8]); g.day(BACK.map((f, i) => (i === 3 ? [2, GULL, 9] : f)), [5, TUB, 7, TUB]); g.until('crowned');
  // own true clues by day: Ana 1+1, 1+1, 1+1 = 6; Ben 1+1, 0+1, 0+1 = 4; Cleo 1+1, 1+1, 1+1 = 6; Dan 0+1, 0+1, 0+0 = 2. Six bottles each, so Ben forged 2 and Dan 4
  assert.deepEqual(g.st.gold, [10, 22, 8, 19]); assert.deepEqual(g.st.trueClues, [6, 4, 6, 2]); assert.deepEqual(g.st.forgeries, [0, 2, 0, 4]);
  assert.deepEqual(g.view().ceremony.trueClues, [6, 4, 6, 2]); assert.deepEqual(g.view().ceremony.forgeries, [0, 2, 0, 4]);
  assert.deepEqual(g.s.result.winners, [1]); assert.match(g.s.result.headline, /Admiral Ben rules the waves/); assert.ok(!/tie/.test(g.s.result.detail));
  // had Dan had three more, they would be level. Ana and Cleo sent more true clues, but have less gold. Ben beats Dan 4 to 2
  const s = clone(g.st); s.gold = [10, 22, 8, 22]; assert.deepEqual(game.over(s).winners, [1]); assert.match(game.over(s).headline, /Ben, crowned for honesty/); assert.match(game.over(s).detail, /Most own true clues sent wins: Ben 4, Dan 2\.$/);
});

test('tipsy parrot: a finder who recommends another spot KNOWS it is wrong, so that is no lying line', () => {
  const g = table(41); g.board(false, true); g.reserve(); g.day([[1, GULL, 0], [0, GULL, 2], [1, GULL, 4], [1, GULL, 7]], [5, 6, TUB, 8]); g.until('bottle');
  const s = g.st, fits = (i) => I.list(I.clueMask(s.isle.masks, s.isle.clues[i])).find((x) => x !== TUB && !s.digs.some((d) => d.seat === i && d.spot === x) && !s.pities.some((p) => p.seat === i && p.spot === x));
  g.bottles([[2, fits(0), 0], [2, fits(1), 2], [3, fits(2), 4], [2, fits(3), 7]]); // every spot fits its writer's own clue, but Cleo found the chest at the Bathtub
  const f = I.gossipFacts(s); assert.equal(f.knows, false); assert.equal(f.tipped, true); for (let k = 1; k <= 30; k++) assert.ok(!I.gossipLines(s, makeRng({ s: k }), true).some((l) => l.code === 'G10'));
});

test('last place: 7 behind the leader, the finder of the last chest still wins, and the screens name the bonus', () => {
  const g = table(3); g.board(); const seen = [g.view().voyage.finder]; g.st.island = 2; g.st.gold = [6, 11, 9, 4]; g.reserve(); seen.push(g.view().voyage.finder, g.phone(3).voyage.finder);
  g.day(RING, [5, 6, 7, TUB]); g.day(BACK, [TUB, 6, 7, TUB]); g.until('crowned'); assert.deepEqual(g.st.gold, [18, 11, 9, 22]); assert.deepEqual(g.s.result.winners, [3]); assert.deepEqual(seen, [2, 6, 6]);
  const steps = JSON.parse(fs.readFileSync(path.join(__dirname, 'meta.json'), 'utf8')).howToPlay; assert.ok(steps.some((x) => x.includes('2 extra gold on island 1, 3 on island 2, 6 on island 3'))); assert.deepEqual(I.FINDER_BONUS.slice(0, 3), [2, 3, 6]);
  const screen = fs.readFileSync(path.join(__dirname, 'table.js'), 'utf8'); assert.ok(screen.includes('finder: v.voyage.finder'), 'the island sign shows it');
});

test('last place: in robot games hardly anybody is out of the running before the last island', () => {
  let out = 0; const N = 250, [V, B] = [I.VALUES.standard[2], I.FINDER_BONUS[2]];
  for (let seed = 1; seed <= N; seed++) { const g = robots(seed + 3000), m = [0, 0, 0, 0]; g.st.log.slice(0, 2).forEach((l) => l.gains.forEach((x) => { m[x.seat] += x.total; })); // still in: level at the top, or first after lifting the chest with somebody as its finder
    if (SEATS.some((i) => m[i] < Math.max(...m) && !SEATS.some((j) => j !== i && m[i] + B >= m[j] && SEATS.every((k) => k === i || k === j || m[i] + V + B >= m[k])))) out++; }
  assert.ok(out / N < 0.2, `${out} of ${N}`); // about one in ten; with 2 on every island it was one in two
});

test('small phones: nothing beside the clue cards takes their room, and the notes on a card fit one line', () => {
  const css = fs.readFileSync(path.join(__dirname, 'phone.css'), 'utf8'), js = fs.readFileSync(path.join(__dirname, 'phone.js'), 'utf8'); assert.match(css, /max-height:700px\)\{[^@]*\.mine \.says[^@]*display:none/);
  const g = table(6); g.board(); g.until('bottle'); assert.ok(g.phone(0).write.tieNote.length <= 34); const warn = js.match(/small\.warn', `([^`]*)`/)[1]; assert.ok(warn.length <= 34 && !warn.includes('$'), warn);
});

test('a tie in gold and in true clues shares the crown, and forgeries never matter', () => {
  const s = clone(table(1).st); Object.assign(s, { phase: 'crowned', gold: [9, 3, 9, 9], trueClues: [2, 5, 2, 1], forgeries: [0, 0, 1, 5] });
  assert.deepEqual(game.over(s).winners, [0, 2]); assert.match(game.over(s).detail, /wins: Ana 2, Cleo 2, Dan 1\. Still level!/);
  Object.assign(s, { trueClues: [2, 5, 2, 2] }); assert.deepEqual(game.over(s).winners, [0, 2, 3]); assert.match(game.over(s).detail, /Ana 2, Cleo 2, Dan 2\. Still level!/);
  Object.assign(s, { gold: [0, 0, 0, 0], trueClues: [0, 1, 0, 0] }); assert.deepEqual(game.over(s).winners, [1]);
  Object.assign(s, { gold: [9, 3, 8, 7], trueClues: [0, 5, 5, 5] }); assert.deepEqual(game.over(s).winners, [0]); assert.ok(!/true clue/.test(game.over(s).detail));
});

test('yesterday\'s captain is refused, and allowed after a day or on a new island', () => {
  const g = table(6); g.board(); g.reserve(); g.day(RING, [5, 6, 7, 8]); g.until('bottle');
  assert.match(g.no(0, { type: 'address', to: 1, spot: GULL }), /You wrote to Ben yesterday/); assert.deepEqual(g.phone(0).write.captains, [2, 3]); assert.deepEqual(g.view().blocked, [1, 2, 3, 0]);
  g.day(BACK, [5, 6, 7, 8]); g.day(RING, [5, 6, 7, 8]); g.until('island'); g.day(RING, [5, 6, 7, 8]);
  // a day without a bottle clears the limit
  const h = table(6); h.board(); h.reserve(); h.day(RING, [5, 6, 7, 8]); h.day([null, ...BACK.slice(1)], [5, 6, 7, 8]); h.until('bottle'); assert.deepEqual(h.phone(0).write.captains, [1, 2, 3]); assert.deepEqual(h.view().blocked[0], null);
});

test('fed up: the pair squabbles at the chest, but a third captain saves the dig', () => {
  let g = table(7); g.board(); g.reserve(); g.day(RING, [5, 5, 7, 8]); g.until('bottle'); g.bottles(BACK); g.dig([TUB, TUB, 7, 8]);
  const o = g.view().outcomes.find((x) => x.spot === TUB); assert.equal(o.outcome, 'squabble'); assert.equal(g.st.ended, null);
  assert.ok(!g.view().holes.some((h) => h.spot === TUB)); g.until('peek'); assert.equal(g.phone(0).peek.code, 'squabble');
  g.until('bottle'); assert.deepEqual(g.view().fedUp, []); g.bottles(RING); g.dig([TUB, TUB, 7, 8]); g.until('inquest-scores'); assert.deepEqual(g.st.gold, [6, 6, 0, 0], 'no finder bonus for a squabble');
  g = table(7); g.board(); g.reserve(); g.day(RING, [5, 5, 7, 8]); g.until('bottle'); g.bottles(BACK); g.dig([TUB, TUB, TUB, 8]); g.until('inquest-scores'); assert.deepEqual(g.st.gold, [3, 3, 3, 0]);
});

test('empty holes: two pairs are both fed up, three captains are not', () => {
  let g = table(8); g.board(); g.reserve(); g.day(RING, [GULL, 5, GULL, 5]); g.until('bottle'); assert.deepEqual(g.view().fedUp, [[0, 2], [1, 3]]); assert.deepEqual(g.view().stamps.map((x) => x.spot).sort(), [GULL, 5]);
  g.no(0, { type: 'address', to: 3, spot: 5 }); g.bottles(BACK.map((b) => [b[0], TOE, b[2]])); g.until('dig'); g.no(0, { type: 'dig', spot: GULL });
  g = table(8); g.board(); g.reserve(); g.day(RING, [GULL, GULL, GULL, 5]); g.until('bottle'); assert.deepEqual(g.view().fedUp, []);
  g.bottles(BACK.map((b) => [b[0], TOE, b[2]]));
});

test('day 3 goes straight to the Inquest, raised or not', () => {
  for (const last of [[TUB, 6, 7, 8], [TUB, TUB, 7, 8]]) {
    const g = table(9); g.board(); g.reserve(); g.day(RING, [5, 6, 7, 8]); g.day(BACK, [5, 6, 7, 8]); g.until('bottle'); g.bottles(RING); g.dig(last); g.expire();
    assert.equal(g.phase, 'inquest-chest'); const c = g.view().inquest.chest; assert.equal(c.outcome, last[1] === TUB ? 'raised' : 'tide'); assert.equal(c.sympathy, last[1] === TUB ? null : 0);
    g.until('inquest-scores'); assert.equal(g.view().inquest.unspoken.length, last[1] === TUB ? 2 : 4);
  }
});

test('everybody asleep: the game still ends, with G0, four pities and nobody digging', () => {
  const g = table(10); g.until('gossip'); assert.equal(g.view().gossips[0].code, 'G0'); assert.deepEqual(g.view().parrotTo, SEATS); assert.deepEqual(g.view().rum, SEATS);
  g.until('dug'); assert.deepEqual(g.view().walks.map((w) => w.spot), [null, null, null, null]); g.expire(); assert.equal(g.phase, 'sunset', 'no peek when nobody dug alone');
  g.until('crowned'); assert.deepEqual(g.st.gold, [0, 0, 0, 0]); assert.equal(g.s.result.winners.length, 4); assert.ok(g.st.awards.every((a) => a.key === 'parrot'));
});

test('silence in the spotlight, and its order', () => {
  const g = table(11); g.board(); g.reserve(); g.until('bottle'); g.bottles(RING); g.dig([TUB, 6, 7, 8]); g.until('spotlight');
  assert.equal(g.view().speaker.seat, 2, 'island 1, day 1 starts at seat (1 + 1) mod 4'); assert.deepEqual(g.view().upNext, [3, 0, 1]); assert.equal(g.view().canSkip, false); g.no(-1, { type: 'next' }); g.no(0, { type: 'speak', line: 'sand' });
  g.expire(); assert.equal(g.view().speaker.said, 'silent'); g.do(-1, { type: 'next' }); assert.equal(g.view().speaker.seat, 3);
});

test('robots plus one silent phone: a full game finishes', () => {
  const g = table(12), rng = makeRng({ s: 1 });
  for (let n = 0; !g.s.result; n++) { assert.ok(n < 3000); const w = g.view().waiting.filter((i) => i !== 3 && (g.phase !== 'peek' || !g.st.peeked[i])); if (w.length) g.do(w[0], game.bot(g.phone(w[0]), w[0], rng)); else g.expire(); }
  assert.equal(g.st.gold[3], 0);
});

// ---------- secrecy ----------
const twin = (g) => table(0, clone(g.s.save()));
const publicOf = (g, not) => JSON.stringify([g.view(), g.events, SEATS.filter((i) => !not.includes(i)).map((i) => g.phone(i)), g.s.timerView() && g.s.timerView().dur]);

test('secrecy: a different true clue or chest changes nothing for anybody else', () => {
  const g = table(20); g.board(); const h = twin(g); g.events = []; h.st.isle.clues[1] = (h.st.isle.clues[1] + 2) % 12; h.st.isle.chest = (h.st.isle.chest + 1) % 12;
  for (const phase of ['island', 'bottle']) { g.until(phase); h.until(phase); assert.equal(publicOf(g, [1]), publicOf(h, [1])); }
  assert.notEqual(JSON.stringify(g.phone(1).clue), JSON.stringify(h.phone(1).clue));
});

test('secrecy: a different spot and card in a bottle show only on the sender\'s phone, then the receiver\'s', () => {
  const g = table(21); g.board(); g.reserve(); g.until('bottle'); const h = twin(g); g.events = []; h.events = [];
  g.do(0, { type: 'address', to: 1, spot: 3 }); h.do(0, { type: 'address', to: 1, spot: 8 }); assert.equal(publicOf(g, [0]), publicOf(h, [0]));
  g.do(0, { type: 'seal', card: 'own' }); h.do(0, { type: 'seal', card: 'forged1' }); assert.equal(publicOf(g, [0]), publicOf(h, [0]));
  h.s.box.s = g.s.box.s; // dealing used up different random numbers; the parrot's tip is random but must not depend on the bottle
  for (const x of [g, h]) { x.expire(); x.expire(); } assert.equal(g.phase, 'delivery'); assert.equal(publicOf(g, [0]), publicOf(h, [0]));
  g.until('gossip'); h.until('gossip'); assert.notEqual(JSON.stringify(g.phone(1).bottlesIn), JSON.stringify(h.phone(1).bottlesIn));
  assert.deepEqual(Object.keys(h.phone(1).bottlesIn[0]).sort(), ['clue', 'day', 'from', 'id', 'on', 'spot'], 'the receiver is told nothing about its origin');
  for (const x of [g, h]) x.until('scheme'); for (const i of [2, 3]) { const a = g.phone(i), b = h.phone(i); assert.equal(JSON.stringify(a), JSON.stringify(b)); }
});

test('secrecy: who is choosing whom does not show before delivery', () => {
  const g = table(22); g.board(); g.until('bottle'); const h = twin(g); g.events = []; h.events = [];
  g.do(0, { type: 'address', to: 1, spot: 3 }); g.do(0, { type: 'seal', card: 'own' }); h.do(0, { type: 'address', to: 3, spot: 3 }); h.do(0, { type: 'seal', card: 'own' }); assert.equal(publicOf(g, [0]), publicOf(h, [0]));
});

test('secrecy: a dig choice is hidden until the march, and notebook marks always', () => {
  const g = table(23); g.board(); g.until('bottle'); g.bottles(RING); g.until('dig'); const h = twin(g); g.events = []; h.events = [];
  g.do(2, { type: 'dig', spot: 4 }); h.do(2, { type: 'dig', spot: 9 }); h.do(2, { type: 'cross', spot: 6, on: true }); h.do(2, { type: 'switch', bottle: 11, on: true });
  assert.equal(publicOf(g, [2]), publicOf(h, [2])); assert.ok(h.phone(2).map[6].crossed && h.phone(2).bottlesIn[0].on);
});

test('secrecy: a lone chest and a lone sand hole look identical to everybody else until the Inquest', () => {
  const g = table(24); g.board(); g.reserve(); g.until('bottle'); g.bottles(RING); g.until('dig'); const h = twin(g); g.events = []; h.events = []; h.st.isle.chest = 8; // Ana digs at the tub: chest in g, sand in h
  for (const x of [g, h]) [TUB, 5, 6, GULL].forEach((spot, i) => x.do(i, { type: 'dig', spot }));
  let steps = 0;
  while (g.phase !== 'sunset') {
    assert.equal(publicOf(g, [0]), publicOf(h, [0]), g.phase); if (['march', 'dug'].includes(g.phase)) assert.equal(JSON.stringify(g.phone(0)), JSON.stringify(h.phone(0)));
    const sp = g.st.speaker; if (g.phase === 'spotlight' && !sp.said) for (const x of [g, h]) x.do(sp.seat, { type: 'speak', line: 'sand' }); else for (const x of [g, h]) x.expire();
    steps++;
  }
  assert.ok(steps > 8); assert.equal(publicOf(g, [0]), publicOf(h, [0])); assert.equal(g.phone(0).results[0].code, 'chest'); assert.equal(h.phone(0).results[0].code, 'sand');
});

test('secrecy: nobody can see who has finished peeking, and the lamps light together', () => {
  const g = table(25); g.board(); g.until('bottle'); g.bottles(RING); g.dig([5, 6, 7, 8]); g.until('peek'); const h = twin(g); g.events = []; h.events = [];
  h.do(1, { type: 'peekDone' }); assert.equal(publicOf(g, [1]), publicOf(h, [1])); assert.deepEqual(h.view().lamps, [false, false, false, false]); assert.ok(h.phone(1).peek.done);
  for (const i of [0, 2, 3]) h.do(i, { type: 'peekDone' }); assert.deepEqual(h.view().lamps, [true, true, true, true]); assert.deepEqual(h.view().waiting, []);
  g.expire(); assert.deepEqual(g.view().lamps, [true, true, true, true]);
});

test('secrecy: the parrot\'s tip, a forgery\'s truth and a passed-on origin stay with their owner until the Inquest', () => {
  const g = table(26); g.board(); g.reserve(); g.until('bottle'); g.bottles([[1, GULL, 0], [2, GULL, 3], [1, GULL, 4], [1, GULL, 7]]); const h = twin(g); g.events = []; h.events = [];
  const tip = h.st.pities.find((p) => p.seat === 0); tip.spot = [4, 5, 6].find((x) => x !== tip.spot); h.st.bottles.forEach((b) => { b.forged = !b.forged; b.passedFrom = 3; b.card = 'passed'; }); // Ana's tip, and every bottle's origin
  for (const phase of ['delivery', 'gossip', 'scheme', 'dig']) { for (const x of [g, h]) { x.until(phase); if (phase === 'gossip') { x.st.gossips = [{ day: 1, code: 'G4', parts: ['x'], text: 'x', lie: false }]; x.s.box.s = 1; } } // what the parrot shouts may of course depend on today's forgeries
    const see = (x) => JSON.stringify([x.view(), [1, 2, 3].map((i) => ({ ...x.phone(i), bottlesOut: null }))]); assert.equal(see(g), see(h), phase); if (phase !== 'delivery') assert.notEqual(JSON.stringify(g.phone(0).pities), JSON.stringify(h.phone(0).pities)); }
});

test('secrecy: in 100 robot games no view or event carries a field that names a secret', () => {
  for (let seed = 300; seed < 400; seed++) robots(seed, { options: { long: false, tipsy: seed % 2 === 0 }, watch(g) {
    if (/^(harbour|inquest|ceremony|crowned)/.test(g.phase)) return;
    const t = g.view(); assert.equal(t.inquest, null); assert.equal(t.ceremony, null);
    const now = g.events.slice(g.events.map((e) => e.name).lastIndexOf('island')), raw = JSON.stringify([t, now]); assert.equal(now[0].name, 'island'); for (const k of ['clue', 'code":"sand', 'code":"chest', 'chest"', 'forged"', 'card', 'pities', 'isle', 'tipsyDay', 'peeked', 'lieAt', 'stats']) { assert.ok(!raw.includes(`"${k}`), `${k} in the table view during ${g.phase}`); }
    for (const i of SEATS) {
      const v = g.phone(i); assert.ok(v.bottlesIn.every((b) => !('card' in b) && !('forged' in b))); assert.ok(!JSON.stringify(v).includes('"forged":'));
      assert.deepEqual(v.bottlesIn.map((b) => b.id), g.st.bottles.filter((b) => b.to === i && (b.day < g.st.day || !['island', 'bottle', 'delivery'].includes(g.phase))).map((b) => b.id));
      assert.ok(v.bottlesOut.every((b) => b.id % 10 === i)); assert.equal(v.clue.id, g.st.isle.clues[i]);
      if (['march', 'dug'].includes(g.phase)) assert.ok(!v.results.some((r) => r.day === v.day), 'no result before the peek');
    }
  } });
});

// ---------- the rest of the contract ----------
test('a reload returns to the same screen in every phase', () => {
  const seen = new Set();
  robots(31, { watch(g) { seen.add(g.phase); const h = twin(g); assert.equal(JSON.stringify(h.view()), JSON.stringify(g.view())); SEATS.forEach((i) => assert.equal(JSON.stringify(h.phone(i)), JSON.stringify(g.phone(i)))); } });
  assert.ok(seen.size >= 17);
});

test('moves are checked', () => {
  const g = table(32); g.no(-1, { type: 'aboard' }); g.no(0, { type: 'options', long: 1, tipsy: false }); g.no(0, { type: 'next' }); g.board(); g.no(0, { type: 'options', long: true, tipsy: true }); g.until('bottle');
  g.no(0, { type: 'seal', card: 'own' }); for (const bad of [{ to: 0, spot: 1 }, { to: 4, spot: 1 }, { to: '1', spot: 1 }, { to: 1, spot: 12 }, { to: 1, spot: 1.5 }, { to: 1 }]) g.no(0, { type: 'address', ...bad });
  g.do(0, { type: 'address', to: 1, spot: 1 }); g.no(0, { type: 'address', to: 2, spot: 2 }); for (const card of ['forged3', '__proto__', null, 0, ['own']]) g.no(0, { type: 'seal', card }); g.do(0, { type: 'seal', card: 'own' }); g.no(0, { type: 'seal', card: 'own' });
  g.no(1, { type: 'switch', bottle: 10, on: true }); g.no(0, { type: 'cross', spot: 1 }); g.no(0, { type: 'dig', spot: 1 });
});

test('a second quick press on Next cannot swallow the talk or a new island', () => {
  const g = table(36); g.board(); assert.equal(g.phase, 'island'); g.no(-1, { type: 'next' }); g.now += 1600; g.do(-1, { type: 'next' }); g.bottles(RING); g.until('gossip'); g.do(-1, { type: 'next' }); assert.equal(g.phase, 'scheme'); g.no(-1, { type: 'next' }); assert.equal(g.phase, 'scheme'); g.now += 1600; g.do(-1, { type: 'next' }); assert.equal(g.phase, 'dig');
  g.until('inquest-scores'); g.no(-1, { type: 'next' }); g.now += 1600; g.do(-1, { type: 'next' }); assert.equal(g.phase, 'island');
});

test('ready can be undone until all four are ready', () => {
  const g = table(33); g.board(); g.until('scheme'); g.do(0, { type: 'ready', on: true }); g.do(0, { type: 'ready', on: false }); for (const i of [1, 2, 3]) g.do(i, { type: 'ready', on: true }); assert.equal(g.phase, 'scheme'); g.do(0, { type: 'ready', on: true }); assert.equal(g.phase, 'dig');
});

test('clue cards: own first, then the forgery, then the earliest bottle; a passed-on forgery stays FORGED', () => {
  const g = table(34); g.board(); g.reserve(); g.day([[1, 5, 0], [0, 5, 9], [3, 5, 4], [0, 5, 9]], [5, 6, 7, 8]); g.until('bottle');
  g.do(0, { type: 'address', to: 2, spot: 3 }); const cards = g.phone(0).write.cards, same = cards.filter((c) => c.clue.id === 9); assert.equal(same.length, 1); assert.deepEqual(same[0].from, [1, 3]); assert.equal(cards[0].kind, 'own');
  assert.equal(new Set(cards.map((c) => c.clue.id)).size, cards.length);
  if (same[0].kind === 'passed') { assert.equal(same[0].id, 'passed11'); g.do(0, { type: 'seal', card: 'passed11' }); g.expire(); g.expire(); const b = g.st.bottles.find((x) => x.id === 20); assert.equal(b.forged, true); assert.equal(b.passedFrom, 1); assert.equal(g.st.forgeries[0], 0); assert.equal(g.st.trueClues[0], 1, 'passing on is not your own true clue'); } else assert.equal(same[0].kind, 'forged');
});

test('awards: one each, in order, and lying time is real game time', () => {
  const g = table(35); g.board(); g.reserve(); g.until('bottle'); g.bottles(RING); g.dig([TUB, 5, 6, 8]); g.until('peek'); SEATS.forEach((i) => g.do(i, { type: 'peekDone' })); g.expire();
  let from = 0; while (g.phase === 'spotlight') { const p = g.st.speaker; if (p.said) g.expire(); else { g.now += 2000; g.do(p.seat, { type: 'speak', line: 'sand' }); if (p.seat === 0) from = g.now; } }
  g.until('bottle'); g.now += 7000; g.bottles(BACK); g.dig([TUB, TUB, 6, 8]); g.expire(); assert.equal(g.phase, 'inquest-chest'); assert.ok(Math.abs(g.st.stats[0].liar - (g.now - from)) < 20, `${g.st.stats[0].liar} against ${g.now - from}`);
  g.until('crowned'); const a = g.view().ceremony.awards; assert.equal(a.length, 4); assert.equal(a[0].key, 'liar'); const real = a.map((x) => x.key).filter((k) => k !== 'parrot'); assert.equal(new Set(real).size, real.length);
});

test('VIEWS.md names every field, phase, action and event', () => {
  const doc = fs.readFileSync(path.join(__dirname, 'VIEWS.md'), 'utf8'), keys = new Set(), events = new Set(), phases = new Set();
  const walk = (x) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') for (const k in x) { keys.add(k); walk(x[k]); } };
  for (const seed of [41, 42, 43]) { const g = robots(seed, { options: { long: true, tipsy: true }, watch(h) { phases.add(h.phase); walk(h.view()); SEATS.forEach((i) => walk(h.phone(i))); } }); g.events.forEach((e) => { events.add(e.name); walk(e.data); }); }
  const t = table(44); t.expire(); t.until('dig'); t.events.forEach((e) => events.add(e.name));
  const lacks = (list, form) => [...list].filter((k) => !form(k).some((f) => doc.includes(f)));
  assert.deepEqual(lacks(keys, (k) => [`\`${k}\``, `${k},`, `${k}}`, `${k}:`, `"${k}"`]), []); assert.deepEqual(lacks(phases, (k) => [`| \`${k}\` |`]), []); assert.deepEqual(lacks(events, (k) => [`| \`${k}\` |`]), []);
  assert.equal(phases.size, 19); for (const a of ['aboard', 'options', 'address', 'seal', 'ready', 'dig', 'peekDone', 'speak', 'switch', 'cross', 'next']) assert.ok(doc.includes(`{type:'${a}'`), a);
});

test('balance: chests rise, mostly after day 1, and the monkeys stay rare', () => {
  const n = { islands: 0, raised: 0, later: 0, monkeys: 0 };
  for (let seed = 1; seed <= 250; seed++) robots(seed + 900).st.log.forEach((l) => { n.islands++; if (l.outcome === 'raised') { n.raised++; if (l.day > 1) n.later++; } if (l.outcome === 'monkeys') n.monkeys++; });
  assert.ok(n.raised / n.islands >= 0.55, JSON.stringify(n)); assert.ok(n.later / n.raised >= 0.6, JSON.stringify(n)); assert.ok(n.monkeys / n.islands <= 0.12, JSON.stringify(n));
});
