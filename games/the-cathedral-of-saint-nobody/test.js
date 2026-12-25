'use strict';
// node --test games/the-cathedral-of-saint-nobody/test.js      (BALANCE=2000 runs the full balance test from the spec)
const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game.js');
const { makeRng, clone } = require('../../lib/session');
const { CONFIG: C, ORNAMENTS, PATRONS, PERSONAS } = game;
const SEATS = [0, 1, 2, 3], [ANA, BEN, CLEO, DAN] = SEATS;
const PLAYERS = ['Ana', 'Ben', 'Cleo', 'Dan'].map((name, seat) => ({ seat, name, color: '#000', shape: 'circle', bot: true }));
const K = { B: 'bell', G: 'gargoyle', W: 'window', S: 'saint', O: 'organ', T: 'goat' };
const kinds = (t) => [...t].map((c) => K[c]);
const patron = (key) => PATRONS.findIndex((p) => p.key === key);

// ---------- the game with a hand-cranked timer ----------
function stage(seed = 1, deal = ['clang', 'bleat', 'prudence', 'pfeiff']) {
  const st = { events: [], timer: null, left: null };
  st.ctx = { players: PLAYERS, rng: makeRng({ s: seed }), timer: (ms, name) => { assert.ok(ms > 0); st.timer = { ms, name }; st.left = ms; }, clearTimer: () => { st.timer = null; }, timeLeft: () => st.left,
    emit: (name, data) => st.events.push({ name, data: clone(data) }) };
  st.s = game.init(st.ctx);
  if (deal) deal.forEach((k, i) => { st.s.players[i].patron = patron(k); });
  st.act = (seat, a) => { const before = JSON.stringify(st.s), r = game.action(st.s, seat, a, st.ctx); if (typeof r === 'string') assert.equal(JSON.stringify(st.s), before, 'a refusal must not change anything'); return r; };
  st.ok = (seat, a) => assert.equal(st.act(seat, a), undefined, JSON.stringify(a) + ' in ' + st.s.phase);
  st.no = (seat, a) => assert.equal(typeof st.act(seat, a), 'string', 'should be refused: ' + JSON.stringify(a));
  st.ok2 = (seat, m) => { const r = game.action(st.s, seat, m, st.ctx); if (typeof r === 'string') assert.fail(r + ' ' + JSON.stringify(m)); }; // the quick version for thousands of games
  st.tick = () => { const t = st.timer; assert.ok(t, 'no timer in ' + st.s.phase); st.timer = null; game.timeout(st.s, t.name, st.ctx); };
  st.until = (...phases) => { let n = 0; while (!phases.includes(st.s.phase)) { assert.ok(++n < 400, `never reached ${phases}, stuck in ${st.s.phase}`); st.tick(); } return st; };
  st.table = () => clone(game.table(st.s)); st.phone = (i) => clone(game.phone(st.s, i));
  st.purses = () => st.s.players.map((p) => p.purse);
  st.all = (type) => SEATS.forEach((i) => st.ok(i, { type }));
  st.begin = () => { st.all('ready'); st.all('ready'); return st.until('haggle'); };
  st.sack = (i, want) => st.ok(i, { type: 'sack', side: st.phone(i).sides.left === want ? 'left' : 'right' });
  st.sacks = (sand) => { st.until('sacks'); SEATS.forEach((i) => st.sack(i, sand.includes(i) ? 'sand' : 'mortar')); };
  st.finish = () => { SEATS.filter((i) => i !== st.s.master).forEach((i) => st.ok(i, { type: 'offerFinal' })); assert.equal(st.s.phase, 'build'); };
  // one whole round up to the inquest or the next haggle; built and offer in letters
  st.round = ({ offer, bribes = [], build, sand, drop, look, says, votes }) => {
    st.until('haggle'); if (offer) st.s.offer = kinds(offer);
    for (const [i, n, k] of bribes) st.ok(i, { type: 'setBribe', ornament: K[k], amount: n });
    st.finish(); const [a, b] = kinds(build); st.ok(st.s.master, { type: 'build', a, b });
    st.sacks(sand); st.until('rubble', 'inspect', 'inquestTeach', 'talk', 'haggle', 'noSand');
    if (st.s.phase === 'rubble') { st.ok(st.s.master, { type: 'rubble', ornament: drop ? K[drop] : st.phone(st.s.master).choices[0].kind }); st.until('inspect', 'inquestTeach', 'talk'); }
    if (st.s.phase === 'inspect') { const m = st.s.master, t = look ?? (m + 1) % 4; st.ok(m, { type: 'inspect', player: t }); st.ok(m, { type: 'declare', says: says || st.phone(m).truth }); st.until('inquestTeach', 'talk', 'haggle', 'noSand'); }
    if (votes) st.vote(votes);
  };
  st.vote = (votes) => { if (st.s.phase === 'inquestTeach') st.all('ready'); assert.equal(st.s.phase, 'talk'); st.all('ready'); votes.forEach((v, i) => st.ok(i, { type: 'vote', player: v })); st.until('haggle', 'payday'); };
  return st;
}
const standing = (s) => Object.fromEntries(ORNAMENTS.map((k) => [k, s.storeys.reduce((n, t) => n + t.ornaments.filter((o) => o.standing && o.kind === k).length, 0)]));

function autoplay(seed, personas, watch) { // a whole robot game, straight through the rules
  const st = stage(seed, null), rng = makeRng({ s: seed * 31 + 7 }); let n = 0;
  while (st.s.phase !== 'portrait') {
    assert.ok(++n < 3000, 'game did not end');
    const wait = game.table(st.s).waiting;
    if (watch) watch(st);
    if (wait.length) { const i = rng.pick(wait); st.ok2(i, personas ? game.botAs(personas[i], game.phone(st.s, i), i, rng) : game.bot(game.phone(st.s, i), i, rng)); } else st.tick();
  }
  return st;
}

test('the worked game from the spec', () => {
  const st = stage(3); st.s.firstMaster = ANA; st.begin();
  const { s } = st, check = (cracks, purses) => { assert.equal(s.cracks, cracks); assert.deepEqual(st.purses(), purses); };
  st.round({ offer: 'BGOT', bribes: [[BEN, 2, 'T'], [CLEO, 2, 'O'], [DAN, 1, 'O']], build: 'BO', sand: [BEN, DAN], look: BEN, says: 'mortar' }); check(2, [9, 8, 4, 7]);
  st.round({ offer: 'GWST', bribes: [[ANA, 2, 'G'], [CLEO, 2, 'S'], [DAN, 3, 'W']], build: 'TW', sand: [ANA, BEN, DAN], look: CLEO, says: 'sand' }); check(5, [11, 13, 4, 6]);
  st.round({ offer: 'BWSO', bribes: [[ANA, 3, 'B'], [BEN, 3, 'B'], [DAN, 2, 'O']], build: 'BO', sand: [BEN], look: BEN }); check(6, [8, 12, 12, 4]);
  st.round({ offer: 'GWSO', bribes: [[ANA, 2, 'G'], [CLEO, 3, 'S']], build: 'WO', sand: [ANA, DAN], drop: 'B', look: ANA }); check(2, [10, 12, 12, 6]);
  st.vote([BEN, CLEO, BEN, ANA]); check(2, [13, 3, 15, 9]);
  assert.deepEqual(s.inquests[0].totals, [2, 3, 0, 3]); assert.equal(s.inquests[0].outcome, 'guilty');
  st.round({ offer: 'BWOT', bribes: [[BEN, 2, 'T'], [CLEO, 2, 'O'], [DAN, 2, 'O']], build: 'BO', sand: [] }); check(0, [19, 5, 15, 9]);
  st.round({ offer: 'BGST', bribes: [[ANA, 1, 'G'], [CLEO, 3, 'S']], build: 'BT', sand: [BEN, CLEO, DAN], look: DAN }); check(3, [19, 7, 17, 11]);
  st.round({ offer: 'BWST', bribes: [[ANA, 2, 'B'], [BEN, 3, 'B'], [DAN, 3, 'W']], build: 'SB', sand: [ANA, CLEO], look: DAN }); check(5, [19, 4, 24, 11]);
  st.round({ offer: 'GWOT', bribes: [[ANA, 2, 'O'], [BEN, 2, 'T'], [CLEO, 3, 'G']], build: 'WO', sand: [ANA, BEN], look: CLEO, says: 'sand' }); check(7, [19, 6, 24, 13]);
  st.vote([CLEO, CLEO, ANA, CLEO]); check(7, [22, 9, 15, 16]);
  assert.deepEqual(s.inquests[1].totals, [2, 2, 2, 1]);
  assert.deepEqual(standing(s), { bell: 4, gargoyle: 0, window: 2, saint: 1, organ: 4, goat: 2 });
  assert.deepEqual(s.storeys.map((t) => t.ornaments.filter((o) => o.standing).length), [2, 2, 1, 2, 2, 2, 2]);
  st.until('portrait');
  // Paid for and still standing. Ana: bell 7, organ 8. Ben: bell 7. Cleo: organs 1 and 5. Dan: organ 1, window 2, organs 3 and 5. The bell of round 3 (Ana and Ben) fell in round 4.
  assert.deepEqual(game.settle(s).map((r) => r.plaques), [{ count: 2, coins: 6 }, { count: 1, coins: 3 }, { count: 2, coins: 6 }, { count: 4, coins: 12 }]);
  // The spec's totals 42, 31, 31, 46 plus the plaques; Dan loses 6, because Pfeiff now needs two miracles and there was one.
  assert.deepEqual(game.settle(s).map((r) => r.total), [42 + 6, 31 + 3, 31 + 6, 46 + 12 - 6]);
  assert.deepEqual(game.settle(s).map((r) => r.whim), [true, true, false, false]);
  assert.deepEqual(game.over(s).winners, [DAN]);
  assert.deepEqual(s.players.map((p) => p.lies), [1, 1, 0, 1]);
  const rows = st.table().final.rows; assert.equal(rows[0].seat, DAN); assert.equal(rows[1].seat, ANA);
  assert.deepEqual(rows.slice(2).map((r) => [r.seat, r.place]), [[CLEO, 3], [BEN, 4]]);
});

test('payday: the sums shown step by step end at the final total', () => {
  let plaques = 0;
  for (let g = 500; g < 540; g++) {
    let last = null; const st = autoplay(g, null, (x) => { if (x.s.phase === 'payday') { last = x.table().payday; if (last.step === 'purses') assert.ok(last.rows.every((r) => r.plaques === null && r.running === r.purse)); if (last.step === 'ornaments') { const r = last.rows[last.seat]; assert.equal(r.running, r.purse + r.ornaments + r.plaques.coins); assert.equal(last.plaqueGlow.length, r.plaques.count); } } });
    assert.equal(last.step, 'totals'); for (const r of st.s.final.rows) { assert.equal(last.rows[r.seat].running, r.total); assert.equal(st.phone(r.seat).final.plaques.coins, 3 * st.phone(r.seat).me.plaques.length); plaques += r.plaques.count; }
  }
  assert.ok(plaques > 100);
});

test('the rules screen: 4 to 7 steps of 25 words at most, with the numbers the game uses', () => {
  const steps = require('./meta.json').howToPlay; assert.ok(steps.length >= 4 && steps.length <= 7); steps.forEach((x) => assert.ok(x.split(' ').length <= 25, x));
  const has = (i, ...words) => words.forEach((w) => assert.ok(steps[i].includes(w), `step ${i + 1} should say "${w}"`));
  has(0, `pays ${C.lovePay} coins`, `costs ${C.loatheCost}`, `wish pays ${C.whimPay}`); has(3, `${C.plaquePay} coins`); has(2, 'late offer'); has(4, `Sand pays you ${C.sandPay} coins`, `${C.miraclePay} coins each`, `${C.miracleRepair} cracks mended`); has(6, `At ${C.collapseAt} cracks`, 'if level, least sand'); assert.equal(C.rounds, 8);
  const st = stage(1); st.all('ready'); const panel = st.table().panels.find((p) => p.key === 'haggle').text; assert.ok(panel.includes(`${C.plaquePay} coins`)); st.all('ready'); st.until('haggle'); assert.equal(st.table().deal, st.phone(0).deal);
});

test('robot games: coins, offers, master, final inquest, names, storey below', () => {
  let collapses = 0;
  for (let g = 1; g <= 400; g++) {
    let before = null;
    const st = autoplay(g, null, (x) => { if (x.s.phase === 'payday' && !before) before = x.purses(); if (x.s.phase === 'rubble') { collapses++; assert.equal(x.s.storeys.at(-1).ornaments.filter((o) => o.standing).length, 2); } assert.notEqual(x.s.phase === 'rubbleFall' && x.s.storeys.at(-1).ornaments.filter((o) => o.standing).length, 2); });
    const { s } = st, sand = s.players.reduce((n, p) => n + p.lifetimeSand, 0), tied = s.inquests.filter((q) => q.outcome === 'tied').length;
    assert.equal(before.reduce((a, b) => a + b), 24 + 2 * sand + 8 * s.miracles - 8 * tied);
    assert.equal(s.inquests.filter((q) => q.afterRound === 8).length, s.history[7].collapse || s.inquests.at(-1)?.afterRound === 8 ? 1 : 0);
    assert.equal(s.inquests.length - (s.inquests.at(-1)?.afterRound === 8 && !s.history[7].collapse ? 1 : 0), s.collapses);
    assert.deepEqual(s.history.map((h) => h.master), Array.from({ length: 8 }, (_, i) => (s.firstMaster + i) % 4));
    assert.equal(s.storeys.length, 8 - s.collapses);
    for (const h of s.history) assert.equal(!!h.inspect, h.sand >= 1 && h.sand <= 3);
    const words = s.names.map((n) => n.match(/^The (.+) of Saint (.+?) the (.+)$/).slice(1)); [0, 1, 2].forEach((i) => assert.equal(new Set(words.map((w) => w[i])).size, 8));
  }
  assert.ok(collapses > 100);
});

test('patron deal: 297 of 495 sets are legal; whims never repeat', () => {
  let legal = 0, all = 0;
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) for (let d = c + 1; d < 12; d++) { all++; if (game.legalPatrons([a, b, c, d])) legal++; }
  assert.deepEqual([all, legal], [495, 297]);
  const rng = makeRng({ s: 9 });
  for (let i = 0; i < 10000; i++) { const d = game.dealPatrons(rng); assert.equal(new Set(d).size, 4); assert.ok(game.legalPatrons(d)); }
  for (const k of ORNAMENTS) { assert.equal(PATRONS.filter((p) => p.loves.includes(k)).length, 4); assert.equal(PATRONS.filter((p) => p.loathes === k).length, 2); }
});

test('offers: four different every round, each ornament 5 or 6 times', () => {
  const rng = makeRng({ s: 4 });
  for (let i = 0; i < 1000; i++) { const o = game.makeOffers(rng); assert.equal(o.length, 8); o.forEach((r) => assert.equal(new Set(r).size, 4)); for (const k of ORNAMENTS) assert.ok([5, 6].includes(o.filter((r) => r.includes(k)).length)); }
});

test('cracks: 7 holds, 7 plus 3 falls once and resets to 2; inspection at 1 to 3 only', () => {
  const run = (cracks, sand, r = 3) => { const st = stage(5).begin(); for (let i = 1; i < r; i++) st.round({ build: st.s.offer.slice(0, 2).map((k) => Object.keys(K).find((c) => K[c] === k)).join(''), sand: [] }); st.s.cracks = cracks; const m = st.s.master; st.finish(); st.ok(m, { type: 'build', a: st.s.offer[0], b: st.s.offer[1] }); st.sacks(sand); return st; };
  let st = run(6, [0]); st.until('inspect'); assert.equal(st.s.cracks, 7); assert.equal(st.s.storeys.length, 3);
  st = run(7, [0, 1, 2]); st.until('collapse'); let t = st.table(); assert.equal(t.cracks, 10); assert.equal(t.storeys.at(-1).falling, true);
  st.until('rubble'); assert.equal(st.s.storeys.length, 2); assert.equal(st.s.cracks, 2); const m = st.s.master, gone = st.s.storeys[1].ornaments[0].kind;
  st.no((m + 1) % 4, { type: 'rubble', ornament: gone }); st.no(m, { type: 'rubble', ornament: 'spoon' }); st.ok(m, { type: 'rubble', ornament: gone });
  assert.equal(st.s.phase, 'rubbleFall'); assert.equal(st.table().rubble.dropped, gone); st.until('inspect'); assert.equal(Object.values(standing(st.s)).reduce((a, b) => a + b), 3);
  st = run(5, [0, 1, 2, 3]); st.until('rubble'); st.tick(); st.until('inquestTeach', 'inspect'); assert.equal(st.s.phase, 'inquestTeach', 'four sand skips the inspection, also after a collapse');
  st = run(0, [0, 1, 2, 3]); st.until('haggle', 'inspect'); assert.equal(st.s.phase, 'haggle');
  st = run(1, []); const purses = st.purses(); st.until('haggle', 'inspect'); assert.equal(st.s.phase, 'haggle'); assert.equal(st.s.cracks, 0); assert.deepEqual(st.purses(), purses.map((x) => x + 2));
});

test('inquest outcomes', () => {
  const j = (votes, totals) => { const r = game.judge(votes, totals); return [r.outcome, r.accused, r.change]; };
  assert.deepEqual(j([1, 0, 1, 1], [0, 3, 1, 2]), ['guilty', 1, [3, -9, 3, 3]]);
  assert.deepEqual(j([1, 2, 1, 0], [2, 3, 0, 3]), ['guilty', 1, [3, -9, 3, 3]], 'tied for the most sand is still guilty; 2, 1 and 1 condemns');
  assert.deepEqual(j([1, 0, 1, 0], [1, 1, 1, 1]), ['tied', null, [-2, -2, -2, -2]]);
  assert.deepEqual(j([1, 2, 3, 0], [3, 0, 0, 0]), ['tied', null, [-2, -2, -2, -2]]);
  assert.deepEqual(j([2, 2, 0, 1], [1, 3, 1, 0]), ['wrongful', 2, [-2, -2, 4, 0]]);
  assert.deepEqual(j([2, 2, 0, 2], [1, 3, 0, 0]), ['wrongful', 2, [-2, -2, 6, -2]]);
  assert.deepEqual(j([null, null, null, null], [1, 3, 0, 0]), ['tied', null, [-2, -2, -2, -2]]);
  assert.deepEqual(j([3, null, null, null], [0, 0, 0, 2]), ['guilty', 3, [3, 3, 3, -9]]);
  assert.deepEqual(j([1, 0, 0, 0], [0, 0, 0, 0]), ['wrongful', 0, [6, -2, -2, -2]], 'nobody is guilty without sand');
});

test('verdict on the table: votes, then ledger, then stamp, then coins; the ledger is cleared', () => {
  const st = stage(8).begin(); st.s.cracks = 7; const l = (s) => s.offer.slice(0, 2).map((k) => Object.keys(K).find((c) => K[c] === k)).join('');
  st.s.storeys.push({ round: 1, name: 'x', wall: 0, ornaments: [{ kind: 'bell', standing: true }, { kind: 'goat', standing: true }] });
  st.round({ build: l(st.s), sand: [2] }); st.all('ready'); st.all('ready');
  const pay = st.purses(); [2, 2, 1, 2].forEach((v, i) => { st.ok(i, { type: 'vote', player: v }); if (i < 3) { assert.equal(JSON.stringify(st.table()).includes('"votes":['), false); st.no(i, { type: 'vote', player: v }); } });
  let v = st.table().verdict; assert.equal(v.step, 'votes'); assert.deepEqual(v.votes, [2, 2, 1, 2]); assert.deepEqual([v.ledger, v.outcome, v.transfers], [null, null, null]);
  st.tick(); v = st.table().verdict; assert.equal(v.step, 'ledger'); assert.deepEqual(v.ledger.totals, [0, 0, 1, 0]); assert.equal(v.outcome, null); assert.deepEqual(st.purses(), pay);
  st.tick(); v = st.table().verdict; assert.equal(v.outcome, 'guilty'); assert.equal(v.transfers, null); assert.equal(st.phone(2).change, null);
  assert.deepEqual([st.phone(2).outcome, st.phone(2).accused], [null, null], 'no phone is ahead of the table');
  st.tick(); assert.equal(st.phone(2).change, -9); assert.deepEqual([st.phone(0).outcome, st.phone(0).accused], ['guilty', 2]); assert.deepEqual(st.purses(), pay.map((p, i) => (i === 2 ? p - 9 : p + 3)));
  st.until('haggle'); assert.equal(st.table().history[0].exposed, true); assert.equal(st.phone(2).me.sandSinceInquest, 0); assert.equal(st.s.players[2].lifetimeSand, 1);
});

test('final inquest: once with or without a round 8 collapse, none with an empty ledger', () => {
  const upTo8 = () => { const st = stage(6).begin(); const l = () => st.s.offer.slice(0, 2).map((k) => Object.keys(K).find((c) => K[c] === k)).join(''); st.l = l; for (let r = 1; r < 8; r++) st.round({ build: l(), sand: [] }); assert.equal(st.s.round, 8); return st; };
  let st = upTo8(); st.round({ build: st.l(), sand: [] }); assert.equal(st.s.phase, 'noSand'); st.tick(); assert.equal(st.s.phase, 'payday'); st.until('portrait'); assert.equal(st.s.inquests.length, 0);
  st = upTo8(); st.round({ build: st.l(), sand: [1] }); assert.equal(st.s.phase, 'inquestTeach'); assert.match(st.table().inquest.lines[0], /building is finished/); st.vote([1, 0, 1, 1]); assert.equal(st.s.phase, 'payday'); assert.equal(st.s.inquests.length, 1);
  st = upTo8(); st.s.cracks = 7; st.round({ build: st.l(), sand: [1, 2] }); assert.equal(st.s.phase, 'inquestTeach'); assert.match(st.table().inquest.lines[0], /fell down/); assert.equal(st.table().inquest.final, true); st.vote([1, 0, 1, 1]); assert.equal(st.s.phase, 'payday'); assert.equal(st.s.inquests.length, 1); assert.equal(st.s.storeys.length, 7);
});

test('whims: one true and one false case each', () => {
  const W = (key, storeys, more = {}) => PATRONS[patron(key)].test({ storeys: storeys.split(' ').filter(Boolean).map((t) => ({ kinds: kinds(t.replace('-', '')) })), cracks: 0, collapses: 0, miracles: 0, ...more });
  const cases = { clang: ['BW WO', 'WO BW'], drafty: ['SB', 'SB TW'], superior: ['BO TW', 'TW BO'], bleat: ['TW', 'TB WO'], grimace: ['BO', 'BW OT'], grumbold: ['WO', 'WB'], hubris: ['BG WS OT', 'BG WS OB'], prudence: ['G-', 'GB BO'], barnaby: ['BW BO', 'BW WO BO'] };
  for (const [k, [yes, no]] of Object.entries(cases)) { assert.equal(W(k, yes), true, k); assert.equal(W(k, no), false, k); }
  assert.equal(W('drafty', 'BW'), false, 'no saints and no goats'); assert.equal(W('clang', 'BW O-'), true, 'a damaged top storey still counts');
  assert.deepEqual([0, 1, 2].map((collapses) => W('glass', '', { collapses })), [false, true, false], 'exactly once');
  assert.equal(W('pfeiff', '', { miracles: 2 }), true); assert.equal(W('pfeiff', '', { miracles: 1 }), false);
  assert.equal(W('wobble', '', { cracks: 5 }), true); assert.equal(W('wobble', '', { cracks: 4 }), false);
  assert.equal(W('barnaby', 'BW -W BO'), false, 'a bell lost to a collapse breaks the pair');
});

test('ties: less lifetime sand wins, then the victory is shared; titles', () => {
  const r = (total, lifetimeSand, seat) => ({ total, lifetimeSand, seat });
  assert.deepEqual(game.rank([r(30, 4, 0), r(30, 2, 1), r(9, 0, 2), r(30, 2, 3)]).map((x) => [x.seat, x.place]), [[1, 1], [3, 1], [0, 3], [2, 4]]);
  const st = stage(2); st.s.phase = 'payday'; st.s.step = 99; st.s.players.forEach((p, i) => { p.purse = [20, 5, 5, 20][i]; }); st.tick2 = () => game.timeout(st.s, 'payday', st.ctx);
  st.tick2(); const o = game.over(st.s); assert.deepEqual(o.winners, [ANA, DAN]); assert.equal(o.headline, 'The Cathedral of Saints Ana and Dan'); assert.match(o.detail, /share the victory/);
  const p = (lifetimeSand, lies, wrongVotes, bribesGot, bribesPaid) => ({ lifetimeSand, lies, wrongVotes, bribesGot, bribesPaid });
  assert.deepEqual(game.giveTitles([p(5, 3, 0, 0, 0), p(4, 2, 0, 9, 0), p(0, 0, 0, 0, 3), p(0, 0, 0, 0, 0)], makeRng({ s: 1 })), ['the Sandy', 'the Economical with the Truth', 'the Generous', 'the Suspiciously Quiet']);
});

test('haggling: limits, refusals, late changes, frozen bribes', () => {
  const st = stage(7); st.s.firstMaster = 0; st.begin(); const k = st.s.offer[0], off = ORNAMENTS.find((x) => !st.s.offer.includes(x));
  st.s.players[1].purse = 2; const twin = stage(7); twin.s.firstMaster = 0; twin.begin();
  assert.equal(st.phone(1).limit, 2); assert.equal(twin.phone(1).limit, 4); assert.deepEqual(st.table(), twin.table(), 'the table shows nothing unusual');
  for (const a of [{ ornament: k, amount: 4 }, { ornament: k, amount: 0 }, { ornament: k, amount: 1.5 }, { ornament: off, amount: 1 }, { ornament: '__proto__', amount: 1 }, { ornament: k, amount: '1' }]) st.no(1, { type: 'setBribe', ...a });
  st.no(0, { type: 'setBribe', ornament: k, amount: 1 }); st.no(0, { type: 'offerFinal' }); st.no(1, { type: 'withdrawBribe' });
  st.ok(1, { type: 'setBribe', ornament: k, amount: 2 }); st.ok(1, { type: 'offerFinal' }); st.no(1, { type: 'offerFinal' }); st.no(1, { type: 'setBribe', ornament: k, amount: 2 });
  st.ok(1, { type: 'setBribe', ornament: k, amount: 1 }); assert.equal(st.phone(1).final, false, 'editing cancels final');
  for (let i = 0; i < 4; i++) { st.left = 3000; st.ok(2, { type: 'setBribe', ornament: k, amount: 1 + (i % 2) }); assert.equal(st.left, i < 3 ? 10000 : 3000); }
  st.s.players[3].purse = -3; assert.equal(st.phone(3).limit, 0); st.no(3, { type: 'setBribe', ornament: k, amount: 1 });
  st.tick(); assert.equal(st.s.phase, 'build'); st.no(1, { type: 'withdrawBribe' });
  const x = st.s.offer[1]; st.no(1, { type: 'build', a: k, b: x }); st.no(0, { type: 'build', a: k, b: k }); st.no(0, { type: 'build', a: k, b: off }); st.no(0, { type: 'build', a: k });
  st.ok(0, { type: 'build', a: k, b: x }); assert.deepEqual(st.purses(), [9, 1, 4, -3], 'several bribes on one ornament are all paid');
});

test('illegal moves are refused in every phase and change nothing', () => {
  const moves = [{ type: 'ready' }, { type: 'setBribe', ornament: 'bell', amount: 99 }, { type: 'offerFinal' }, { type: 'build', a: 'bell', b: 'bell' }, { type: 'sack', side: 'middle' }, { type: 'rubble', ornament: null }, { type: 'inspect', player: '0' }, { type: 'declare', says: 'jam' }, { type: 'vote', player: 9 }, { type: 'toString' }];
  autoplay(12, null, (st) => { for (const m of moves) if (!(m.type === 'ready' && ['patron', 'teach', 'inquestTeach', 'talk'].includes(st.s.phase)) && !(m.type === 'offerFinal' && st.s.phase === 'haggle')) for (const i of SEATS) st.no(i, m); if (st.s.phase === 'vote') SEATS.forEach((i) => st.no(i, { type: 'vote', player: i })); if (st.s.phase === 'inspect') st.no(st.s.master, { type: 'inspect', player: st.s.master }); });
});

test('timeouts: a whole game finishes by itself with fair defaults', () => {
  const st = stage(11).begin(); st.until('build'); const m = st.s.master, [a, b, c] = st.s.offer, others = SEATS.filter((i) => i !== m);
  st.s.bribes[others[0]] = { kind: c, amount: 3 }; st.s.bribes[others[1]] = { kind: b, amount: 1 };
  st.tick(); assert.deepEqual(st.s.storeys[0].ornaments.map((o) => o.kind), [b, c]); assert.ok(a);
  st.until('sacks'); st.sack(m, 'sand'); st.until('inspect'); assert.deepEqual(st.s.history[0].sacks.filter((x) => x === 'mortar').length, 3);
  st.tick(); assert.equal(st.s.phase, 'announce'); assert.equal(st.table().inspection.says, 'nothing'); assert.equal(st.s.players[m].lies, 0); assert.deepEqual(st.phone(m).me.seen, []);
  st.until('portrait'); assert.equal(st.s.inquests.length, 1); assert.equal(st.s.inquests[0].outcome, 'tied', 'nobody voted'); assert.ok(game.over(st.s));
});

test('the table may skip shows, but never a decision', () => {
  const st = stage(13); st.no(-1, { type: 'skip' }); st.all('ready'); st.ok(-1, { type: 'skip' }); assert.equal(st.s.phase, 'round'); st.ok(-1, { type: 'skip' }); st.no(-1, { type: 'skip' }); st.no(-1, { type: 'offerFinal' });
});

test('secrecy: one changed secret is invisible to everybody else until its reveal', () => {
  const others = (st, seat) => JSON.stringify([st.table(), SEATS.filter((i) => i !== seat).map((i) => st.phone(i)), st.events]);
  for (let seed = 1; seed <= 12; seed++) for (const seat of SEATS) {
    // sacks: change one player's sack and another's back, so that the public count is the same
    const pair = [0, 1].map((flip) => { const st = stage(seed), mate = (seat + 1) % 4, third = SEATS.find((i) => i !== seat && i !== mate); st.s.firstMaster = third; st.begin(); st.finish(); st.ok(third, { type: 'build', a: st.s.offer[0], b: st.s.offer[1] }); st.until('sacks'); st.events.length = 0; st.sack(seat, flip ? 'sand' : 'mortar'); return { st, mate, third, flip }; });
    assert.equal(others(pair[0].st, seat), others(pair[1].st, seat), 'before the reveal');
    pair.forEach((p) => { p.st.sack(p.mate, p.flip ? 'mortar' : 'sand'); SEATS.filter((i) => i !== seat && i !== p.mate).forEach((i) => p.st.sack(i, 'mortar')); p.st.until('inspect'); });
    const bystander = SEATS.find((i) => i !== seat && i !== pair[0].mate);
    const seen = (p) => JSON.stringify([p.st.table(), p.st.phone(bystander), p.st.phone(p.third), p.st.events]);
    assert.equal(seen(pair[0]), seen(pair[1]), 'the count never says whose');
    // the inspection: truth on the Master Builder's phone only, whatever is announced
    pair.forEach((p) => p.st.ok(p.third, { type: 'inspect', player: seat }));
    assert.deepEqual(pair.map((p) => p.st.phone(p.third).truth), ['mortar', 'sand']);
    pair.forEach((p) => p.st.ok(p.third, { type: 'declare', says: 'mortar' }));
    pair.forEach((p) => p.st.until('haggle'));
    const last = SEATS.find((i) => i !== seat && i !== pair[0].mate && i !== pair[0].third);
    const after = (p) => JSON.stringify([p.st.table(), p.st.phone(last), p.st.events]);
    assert.equal(after(pair[0]), after(pair[1]), 'a lie leaves no trace'); assert.equal(pair[1].st.table().history[0].said.honest, null);
  }
  // patrons and purses
  const a = stage(20).begin(), b = stage(20).begin(); b.s.players[2].patron = patron('wobble'); b.s.players[2].purse = 40; assert.equal(others(a, 2), others(b, 2));
  // votes
  const v = [1, 3].map((to) => { const st = stage(21).begin(); st.s.phase = 'vote'; st.s.votes = [null, null, null, null]; st.s.voted = [false, false, false, false]; st.events.length = 0; st.ok(0, { type: 'vote', player: to }); return others(st, 0); }); assert.equal(v[0], v[1]);
});

test('no early secrets in any public view or event during whole games', () => {
  for (let g = 30; g < 60; g++) autoplay(g, null, (st) => {
    const { s } = st, t = game.table(s), text = JSON.stringify(t), step = s.phase === 'payday' ? t.payday.index : -1;
    s.players.forEach((p, i) => { if (s.phase !== 'payday') assert.ok(!text.includes(PATRONS[p.patron].name)); else if (step < 1 + 2 * i) assert.ok(!text.includes(PATRONS[p.patron].name)); });
    if (s.phase !== 'payday') assert.ok(!/"(purse|patron|mortarSide|truth|me)":/i.test(text));
    t.history.forEach((h) => { if (!h.exposed) assert.deepEqual([h.senders, h.said && h.said.honest], [null, h.said && null]); });
    if (s.phase === 'reveal') { const r = t.reveal; assert.equal(r.opened.length, Math.min(4, s.step)); if (!r.counted) assert.deepEqual([r.sand, r.headline, r.line, t.history.at(-1).sand], [null, null, null, null]); }
    SEATS.forEach((i) => { const v = game.phone(s, i), other = s.players.filter((_, j) => j !== i).map((p) => PATRONS[p.patron].name), txt = JSON.stringify(v); other.forEach((n) => assert.ok(!txt.includes(n))); if (s.phase === 'declare' && i !== s.master) assert.equal(v.truth, null); });
  });
});

test('sack sides are even and independent', () => {
  const left = [0, 0, 0, 0]; let same = 0, n = 0;
  for (let g = 100; g < 230; g++) autoplay(g, null, (st) => { if (st.s.phase === 'sacks' && st.s.sacks.every((x) => x == null)) { n++; st.s.mortarSide.forEach((x, i) => { if (x === 'left') left[i]++; }); if (st.s.mortarSide[0] === st.s.mortarSide[1]) same++; } });
  assert.ok(n >= 1000); [...left, same].forEach((x) => assert.ok(x / n > 0.45 && x / n < 0.55, x / n));
});

test('balance of the three kinds of robot', () => {
  const games = Number(process.env.BALANCE) || 60, full = games >= 1000, mixes = [];
  for (let a = 0; a < 3; a++) for (let b = a; b < 3; b++) for (let c = b; c < 3; c++) for (let d = c; d < 3; d++) mixes.push([a, b, c, d]);
  assert.equal(mixes.length, 15); let seed = 5000; const rng = makeRng({ s: 77 }), sums = { games: 0, collapses: 0 }, wins = {}, seats = {}, all = { games: 0, miracles: 0, tied: 0, guilty: 0, wrongful: 0 }, pw = {}, pn = {};
  for (const mix of mixes) {
    const three = new Set(mix).size === 3; let col = 0; const w = {}, n = {};
    for (let g = 0; g < games; g++) {
      const who = rng.shuffle(mix).map((i) => PERSONAS[i]), st = autoplay(seed++, who), win = st.s.final.winners;
      col += st.s.collapses; all.games++; all.miracles += st.s.miracles; st.s.inquests.forEach((q) => { all[q.outcome]++; });
      who.forEach((p, i) => { n[p] = (n[p] || 0) + 1; const k = PATRONS[st.s.players[i].patron].key; pn[k] = (pn[k] || 0) + 1; if (win.includes(i)) { w[p] = (w[p] || 0) + 1 / win.length; pw[k] = (pw[k] || 0) + 1 / win.length; } });
    }
    if (process.env.BALANCE) console.log(mix.map((i) => PERSONAS[i][0]).join(''), 'collapses', (col / games).toFixed(2), Object.keys(n).map((p) => `${p} ${(100 * (w[p] || 0) / n[p]).toFixed(1)}%`).join(', '));
    if (three) { sums.games += games; sums.collapses += col; for (const p of PERSONAS) { wins[p] = (wins[p] || 0) + (w[p] || 0); seats[p] = (seats[p] || 0) + n[p]; } }
  }
  const avg = sums.collapses / sums.games, share = PERSONAS.map((p) => wins[p] / seats[p]);
  if (process.env.BALANCE) { console.log('all three types: collapses', avg.toFixed(2), PERSONAS.map((p, i) => `${p} ${(100 * share[i]).toFixed(1)}%`).join(', ')); console.log('per game', Object.entries(all).map(([k, x]) => `${k} ${(x / all.games).toFixed(2)}`).join(', ')); console.log('patron wins', Object.keys(pn).map((k) => `${k} ${(100 * pw[k] / pn[k]).toFixed(0)}%`).join(', ')); }
  assert.ok(avg >= 1 && avg <= 2, `collapses ${avg}`); share.forEach((x, i) => assert.ok(x <= (full ? 0.35 : 0.42), `${PERSONAS[i]} wins ${x}`));
});

// ---------- final review ----------
test('two rounds worked by hand from the spec: purses, cracks, plaques and the running worth of each patron', () => {
  const st = stage(3); st.s.firstMaster = CLEO; st.begin(); const { s } = st; // Clang (bell, gargoyle; not saint), Bleat (bell, goat; not organ), Prudence (saint, organ; not goat), Pfeiff (window, organ; not gargoyle)
  // Round 1, Cleo builds organ and goat: Ana pays 2 and Dan 1 on the organ, Ben 3 on the goat. Cleo 6 + 6 = 12. Sand from Cleo and Dan: 12 + 2, 5 + 2.
  st.round({ offer: 'BGOT', bribes: [[ANA, 2, 'O'], [BEN, 3, 'T'], [DAN, 1, 'O']], build: 'OT', sand: [CLEO, DAN], look: DAN, says: 'mortar' });
  assert.deepEqual(st.purses(), [4, 3, 14, 7]); assert.equal(s.cracks, 2);
  // Round 2, Dan builds bell and saint statue: Ben pays 3 on the bell, Cleo 4 on the statue, Ana 2 on the goat for nothing. Dan 7 + 7 = 14. All mortar: 2 each, cracks back to 0.
  st.round({ offer: 'BWST', bribes: [[ANA, 2, 'T'], [BEN, 3, 'B'], [CLEO, 4, 'S']], build: 'BS', sand: [] });
  assert.deepEqual(st.purses(), [6, 2, 12, 16]); assert.equal(s.cracks, 0); assert.equal(s.master, ANA);
  const rows = game.settle(s); // standing: organ, goat, bell, saint statue
  assert.deepEqual(rows.map((r) => r.ornaments), [4 - 2, 4 + 4 - 2, 4 + 4 - 2, 4]);
  assert.deepEqual(rows.map((r) => r.plaques.coins), [3, 6, 3, 3]); // Ana organ; Ben goat and bell; Cleo statue; Dan organ
  assert.deepEqual(rows.map((r) => r.whim), [false, false, false, false]);
  assert.deepEqual(rows.map((r) => r.total), [6 + 2 + 3, 2 + 6 + 6, 12 + 6 + 3, 16 + 4 + 3]);
});

test('secrecy: refusals and clocks do not depend on anybody else\'s secrets', () => {
  const tries = [{ type: 'ready', phase: 'nowhere' }, { type: 'setBribe', ornament: 'spoon', amount: 1 }, { type: 'setBribe', ornament: 'goat', amount: 9 }, { type: 'build', a: 'goat', b: 'goat' }, { type: 'sack', side: 'sand' }, { type: 'rubble', ornament: 'spoon' }, { type: 'inspect', player: 9 }, { type: 'declare', says: 'truth' }, { type: 'vote', player: 9 }, { type: 'skipp' }];
  let compared = 0, swapped = 0;
  for (let g = 700; g < 712; g++) autoplay(g, null, (st) => {
    const { s } = st; if (s.phase === 'portrait') return;
    const run = (state, seats) => { const log = [], ctx = { ...st.ctx, rng: makeRng({ s: 1 }), timer: (ms, name) => log.push([ms, name]), clearTimer: () => log.push('clear'), emit: (name, data) => log.push([name, clone(data)]) }; for (const i of seats) for (const a of tries) log.push(game.action(state, i, { ...a }, ctx)); return log; };
    for (const x of SEATS) { // somebody's patron and purse: the others hear the same words
      const c = clone(s); c.players[x].patron = (c.players[x].patron + 5) % 12; c.players[x].purse += 11; if (s.phase === 'sacks' && c.sacks[x]) c.sacks[x] = c.sacks[x] === 'sand' ? 'mortar' : 'sand'; if (s.phase === 'vote' && s.voted[x]) c.votes[x] = SEATS.find((i) => i !== x && i !== s.votes[x]);
      const rest = SEATS.filter((i) => i !== x); assert.deepEqual(run(c, rest), run(clone(s), rest), s.phase); compared++;
    }
    if (s.phase === 'reveal') { // two players swap sacks: same beats, same events, same order
      const h = s.history.at(-1), x = h.sacks.indexOf('sand'), y = h.sacks.indexOf('mortar'); if (x < 0 || y < 0) return;
      const play = (state) => { const log = []; const ctx = { ...st.ctx, rng: makeRng({ s: 1 }), timer: (ms, name) => log.push([ms, name]), emit: (name, data) => log.push([name, clone(data)]) }; game.timeout(state, 'reveal', ctx); return log; };
      const c = clone(s), q = c.history.at(-1).sacks; [q[x], q[y]] = [q[y], q[x]]; assert.deepEqual(play(c), play(clone(s))); swapped++;
    }
  });
  assert.ok(compared > 2000 && swapped > 100, `${compared} ${swapped}`);
});

test('never stuck: after every single step of a game, letting all clocks run out still reaches the end', () => {
  for (const g of [801, 802, 803]) { let n = 0; autoplay(g, null, (st) => {
    if (n++ % 9) return; // from every ninth moment, nobody touches a phone again
    const s = clone(st.s); let t = st.timer, k = 0; assert.ok(t, 'no clock in ' + s.phase);
    const ctx = { ...st.ctx, rng: makeRng({ s: n }), timer: (ms, name) => { assert.ok(ms > 0); t = { name }; }, clearTimer: () => { t = null; }, emit() {} };
    while (s.phase !== 'portrait') { assert.ok(t && ++k < 400, 'stuck in ' + s.phase); const now = t; t = null; game.timeout(s, now.name, ctx); }
    assert.ok(game.over(s).winners.length >= 1); assert.equal(s.history.length, 8);
  }); }
});

test('the phone keeps a cast vote to itself', () => { // it lies open on the table until all four have voted
  const code = require('fs').readFileSync(require('path').join(__dirname, 'phone.js'), 'utf8'), cast = code.slice(code.indexOf("['v:cast'"), code.indexOf("return ['v', "));
  assert.ok(cast.length > 50 && !cast.includes('name(')); const st = stage(21).begin(); st.s.phase = 'vote'; st.s.votes = [null, null, null, null]; st.s.voted = [false, false, false, false];
  st.ok(0, { type: 'vote', player: 2 }); const v = st.phone(0); assert.equal(v.voted, true); assert.deepEqual(v.targets, [1, 2, 3]); assert.equal('vote' in v || 'votes' in v, false);
});

// ---------- after the attackers ----------
test('the last one to be done cannot slip in an offer that nobody can answer', () => {
  const st = stage(1); st.s.firstMaster = 3; st.begin(); const [a, b, c] = st.s.offer, bid = (i, ornament, amount) => st.ok(i, { type: 'setBribe', ornament, amount }), done = (i) => st.ok(i, { type: 'offerFinal' });
  bid(0, a, 2); bid(1, b, 2); done(0); done(1); st.left = 40000; bid(2, c, 3); // the breaker's trick
  assert.deepEqual([st.s.phase, st.table().waiting, st.table().haggle.woken, st.left], ['haggle', [0, 1, 2], [0, 1], 40000]); assert.deepEqual(SEATS.map((i) => st.phone(i).woken), [true, true, false, false]); assert.equal(st.table().haggle.resetsLeft, 2); assert.equal(st.events.at(-1).name, 'moreTime');
  done(2); assert.equal(st.s.phase, 'haggle', 'the others can still answer'); bid(0, a, 4); assert.deepEqual(st.table().haggle.woken, [1]); done(0); assert.deepEqual(st.table().waiting, [1]);
  st.left = 2000; st.ok(1, { type: 'withdrawBribe' }); assert.deepEqual([st.left, st.table().waiting, st.s.resets], [10000, [0, 1, 2], 2], 'late and last at once costs one reset; taking an offer back counts too');
  done(0); done(2); bid(1, b, 1); assert.equal(st.table().haggle.resetsLeft, 0); done(0); done(2); bid(1, b, 2); assert.deepEqual(st.table().waiting, [1], 'three times at most'); done(1); assert.equal(st.s.phase, 'build');
  const two = stage(1); two.s.firstMaster = 3; two.begin(); two.ok(0, { type: 'offerFinal' }); two.ok(1, { type: 'setBribe', ornament: a, amount: 1 }); assert.deepEqual(two.table().waiting, [1, 2], 'while somebody else is still haggling nobody is woken');
});

test('odd wishes: with whole rounds to come, STILL agrees with trying everything', () => {
  const rng = makeRng({ s: 5 }), pairs = ORNAMENTS.flatMap((x, i) => ORNAMENTS.slice(i + 1).map((y) => [x, y])), seen = { yes: 0, no: 0 };
  const after = (b) => pairs.flatMap((two) => [0, 1, 2, 3, 4].flatMap((n) => { const x = { storeys: [...b.storeys, { kinds: two }], collapses: b.collapses, miracles: b.miracles + (n ? 0 : 1), cracks: n ? b.cracks + n : Math.max(0, b.cracks - 2) }; if (x.cracks < 8) return [x];
    const below = b.storeys.at(-1).kinds; return below.map((_, j) => ({ ...x, cracks: 2, collapses: b.collapses + 1, storeys: [...b.storeys.slice(0, -1), { kinds: below.filter((_k, q) => q !== j) }] })); }));
  const can = (p, b, r) => (r ? after(b).some((x) => can(p, x, r - 1)) : p.test(b)), some = () => ({ cracks: rng.int(8), collapses: rng.int(3), miracles: rng.int(3), storeys: Array.from({ length: rng.range(2, 6) }, () => ({ kinds: rng.pick(rng.pick([pairs, [['bell', 'goat'], ['bell', 'gargoyle']], [['goat', 'organ']]])) })) });
  for (const p of PATRONS) for (let i = 0; i < 250; i++) for (const r of i < 5 ? [1, 2] : [1]) { const b = some(), want = can(p, b, r); assert.equal(game.STILL[p.key] ? game.STILL[p.key](b, r) : true, want, p.key + ' ' + r + ' ' + JSON.stringify(b)); seen[want ? 'yes' : 'no']++; }
  assert.ok(seen.yes > 500 && seen.no > 200, JSON.stringify(seen));
});

test('odd wishes: the peek is right in every moment of round 8, compared with playing on in every possible way', () => {
  const quiet = (st) => ({ ...st.ctx, rng: makeRng({ s: 1 }), timer() {}, clearTimer() {}, emit() {}, timeLeft: () => 30000 }), tally = {};
  const ends = (s, ctx, out) => { // all ways on from here; the vote does not matter to a wish
    const go = (x, f) => { const c = clone(x); f(c); return ends(c, ctx, out); }, free = SEATS.filter((i) => s.sacks[i] == null);
    if (s.phase === 'round' || s.phase === 'storey' || s.phase === 'reveal' || s.phase === 'collapse') return go(s, (c) => game.timeout(c, c.phase, ctx));
    if (s.phase === 'haggle' || s.phase === 'build') return s.offer.forEach((a, i) => s.offer.slice(i + 1).forEach((b) => go(s, (c) => { c.phase = 'build'; game.action(c, c.master, { type: 'build', a, b }, ctx); })));
    if (s.phase === 'sacks') { for (let n = 0; n <= free.length; n++) go(s, (c) => free.forEach((i, k) => game.action(c, i, { type: 'sack', side: (c.mortarSide[i] === 'left') === (k >= n) ? 'left' : 'right' }, ctx))); return; }
    if (s.phase === 'rubble') return s.storeys.at(-1).ornaments.filter((o) => o.standing).forEach((o) => go(s, (c) => game.action(c, c.master, { type: 'rubble', ornament: o.kind }, ctx)));
    out.push(s);
  };
  for (let g = 900; g < 925; g++) { let last = ''; autoplay(g, null, (st) => {
    const s = st.s, key = s.phase + s.step + s.sacks.map((x) => +!!x); if (s.round < 8 || s.phase === 'portrait' || key === last) return; last = key; const h = s.history.at(-1);
    for (const i of SEATS) {
      const worlds = []; // whatever this player cannot know is open: the sacks of the others, as far as they have not been opened
      if (s.phase === 'sacks') { const c = clone(s); c.sacks = c.sacks.map((x, j) => (j === i ? x : null)); worlds.push(c); }
      else if (s.phase === 'reveal' && h.sand == null) { const order = (l) => [...l].sort().slice(0, s.step).join(); for (let m = 0; m < 16; m++) { const l = SEATS.map((j) => (m >> j & 1 ? 'sand' : 'mortar')); if (l[i] !== h.sacks[i] || order(l) !== order(h.sacks)) continue; const c = clone(s); c.history.at(-1).sacks = l; c.sacks = l; worlds.push(c); } }
      else worlds.push(s);
      const out = []; worlds.forEach((c) => ends(c, quiet(st), out)); const p = PATRONS[s.players[i].patron], hit = out.filter((x) => game.settle(x)[i].whim).length, v = st.phone(i).me;
      const want = !hit ? 'lost' : !v.whimNow ? 'open' : hit === out.length ? 'sure' : 'now'; assert.equal(v.wish, want, p.key + ' in ' + s.phase + ' ' + s.step + ', game ' + g); tally[want] = (tally[want] || 0) + 1;
    }
  }); }
  for (const k of ['sure', 'now', 'open', 'lost']) assert.ok(tally[k] > 40, JSON.stringify(tally));
});

test('odd wishes: what the peek calls lost never comes true, what it calls sure always pays; payday lights the ornaments it is about', () => {
  let lost = 0, lit = 0;
  for (let g = 1000; g < 1120; g++) {
    const said = [{}, {}, {}, {}], st = autoplay(g, null, (x) => { SEATS.forEach((i) => { said[i][x.phone(i).me.wish] = 1; });
      if (x.s.phase !== 'payday') return; const d = x.table().payday; if (d.step !== 'whim') return assert.deepEqual(d.wishGlow, []);
      const key = PATRONS[x.s.players[d.seat].patron].key, paid = d.rows[d.seat].whim.paid; d.wishGlow.forEach((o) => { lit++; const t = x.s.storeys.find((q) => q.round === o.round).ornaments[o.side]; assert.ok(t.standing && t.kind === o.kind); });
      if (['clang', 'superior', 'prudence', 'bleat', 'grimace', 'barnaby'].includes(key)) assert.equal(d.wishGlow.length > 0, paid, key); if (key === 'hubris') assert.equal(d.wishGlow.length === 6, paid); if (['glass', 'pfeiff', 'wobble'].includes(key)) assert.equal(d.wishGlow.length, 0); });
    for (const r of st.s.final.rows) { const w = said[r.seat]; assert.equal(!!w.sure, r.whim); assert.equal(!!w.lost, !r.whim); lost += !!w.lost; }
  }
  assert.ok(lost > 100 && lit > 200); const st = stage(1, ['glass', 'wobble', 'drafty', 'pfeiff']); assert.deepEqual(SEATS.map((i) => st.phone(i).me.wish), ['open', 'open', 'open', 'open'], 'nothing is promised at the start');
});

test('the rubble choice tells the Master Builder what each ornament is worth, own plaque included', () => {
  const st = stage(3); st.s.firstMaster = ANA; st.begin(); st.round({ offer: 'BGST', bribes: [[BEN, 2, 'S'], [CLEO, 1, 'S']], build: 'GS', sand: [] }); // Ben (Bleat) neither loves nor hates the two
  st.s.cracks = 7; st.s.offer = kinds('BWOT'); st.finish(); st.ok(BEN, { type: 'build', a: 'window', b: 'organ' }); st.sacks([DAN]); st.until('rubble');
  assert.deepEqual(st.phone(BEN).choices.map((o) => [o.kind, o.worth, o.keeps, o.donors]), [['gargoyle', 0, 0, []], ['saint', 0, 3, [BEN, CLEO]]]); assert.equal(st.phone(CLEO).choices, null);
});

test('the screens use the words and numbers of the rules', () => {
  const read = (n) => require('fs').readFileSync(require('path').join(__dirname, n), 'utf8'), phone = read('phone.js'), table = read('table.js');
  for (const x of ['WISH[m.wish]', 'view.woken', 'o.keeps', 'm.plaquesNow', 'f.plaques.coins', 'view.nameOn', 'o.donors', 'r.miracleRepair']) assert.ok(phone.includes(x), x);
  for (const x of ['haggle.woken', 'v.deal', 'D.wishGlow', 'miracleRepair', 'Name plaques', 'v.rules.miraclePay']) assert.ok(table.includes(x), x);
  assert.ok(!/no use|no more than once|fell more than once/.test(phone + table));
  const plain = read('phone.css').split('\n').filter((l) => /\.csn-word small\.plain\{/.test(l) && !l.includes('.is-two .csn-word small')); assert.ok(plain.length >= 2 && plain.every((l) => l.includes('white-space:nowrap')), '"worth 0" must not break across the name beside it');
});
