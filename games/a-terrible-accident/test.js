'use strict';
// node --test games/a-terrible-accident/test.js      GAMES=5000 prints a larger balance table
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { Session, makeRng, clone } = require('../../lib/session');
const g = require('./game.js');
const { K, NEAR, RESERVE, resolve, chain, label } = g, SEATS = [0, 1, 2, 3];
const at = (name) => 'ABCDEF'.indexOf(name[0]) + (Number(name[1]) - 1) * 6, names = (list) => list.map((x) => label(typeof x === 'number' ? x : x.w));
const go = (act, where) => ({ type: 'order', act, w: at(where) });
const BEN = 0, IVY = 1, ROSA = 2, MAX = 3, PLAYERS = ['Ben', 'Ivy', 'Rosa', 'Max'].map((name, seat) => ({ seat, name, color: '#fff', shape: 'circle' }));

// A session on a fake clock whose harbour and papers can be set by hand.
function table(seed = 1, change) {
  let now = 1e6, timer = null;
  const clock = { now: () => now, set: (fn, ms) => (timer = { fn, at: now + ms }), clear: (x) => { if (timer === x) timer = null; } };
  const s = new Session({ game: g, slug: 'a-terrible-accident', players: PLAYERS, seed, clock });
  if (change) change(s.state);
  const h = {
    s, events: [], get st() { return s.state; }, tick() { const t = timer; assert.ok(t, 'a timer is running'); timer = null; now = t.at; t.fn(); h.take(); },
    pass(ms) { now += ms; }, take() { h.events.push(...s.takeEvents()); }, no(seat, a) { const before = JSON.stringify(s.state), r = s.act(seat, a); assert.equal(typeof r, 'string', JSON.stringify(a) + ' should be refused'); assert.equal(JSON.stringify(s.state), before); return r; },
    ok(seat, a) { assert.equal(s.act(seat, a), null); h.take(); }, all(list) { list.forEach((a, i) => h.ok(i, a)); },
    until(phase) { for (let i = 0; s.state.phase !== phase; i++) { assert.ok(i < 200, 'reaches ' + phase + ', stuck in ' + s.state.phase); h.tick(); } },
    file(list) { h.until('claims'); h.tick(); list.forEach((f, i) => h.ok(i, { type: 'claims', file: f })); },
    vote(list) { h.until('hearing'); SEATS.forEach((i) => h.ok(i, { type: 'ready' })); list.forEach((v, i) => h.ok(i, { type: 'vote', for: v })); },
  };
  return h;
}
const fixture = (night = 2) => table(1, (s) => {
  s.night = night; s.tonight.night = night; s.kegs = RESERVE.slice();
  s.stashes = [at('A6'), at('F6'), at('B6'), at('C6')];
  s.policies = [[['C1', 8], ['C3', 5], ['A4', 4]], [['F5', 4], ['E5', 5]], [['B1', 7], ['F1', 4]], [['A5', 4], ['B5', 5]]].map((l) => l.map(([w, value]) => ({ w: at(w), value, isNew: false })));
});
const dusk = (h) => { SEATS.forEach((i) => h.ok(i, { type: 'ready' })); assert.equal(h.st.phase, 'dusk'); return h; };
const exampleNight = (h) => { dusk(h); h.all([go('strike', 'C2'), go('guard', 'B2'), go('deliver', 'D1'), go('deliver', 'E6')]); return h; };
const waves = (r) => r.waves.map((v) => names(v.burn));
const after = (r, o) => { for (const k in o) assert.equal(r.end[at(k)], o[k], k); };
const strike = (w) => [{ act: 'strike', w: at(w) }];

test('blast: the reserve harbour burns as the SPEC says', () => {
  const r = resolve(RESERVE, strike('C2'));
  assert.deepEqual(waves(r), [['C2'], ['C1', 'C3'], ['B1'], ['B2']]);
  after(r, { A1: 3, A2: 2, B3: 2, C4: 3, D1: 2, D2: 3, D3: 1, C2: -1 });
  assert.deepEqual(names(chain(RESERVE, at('F3'))).sort(), ['E2', 'E3', 'F2', 'F3']);
  assert.deepEqual(names(chain(RESERVE, at('E4'))).sort(), ['D4', 'E2', 'E3', 'E4']);
  assert.deepEqual(names(chain(RESERVE, at('F1'))), ['F1']);
});
test('blast: deliveries, guards and overloads', () => {
  const two = [{ act: 'deliver', w: at('D2') }, { act: 'deliver', w: at('D2') }];
  let r = resolve(RESERVE, two);
  assert.deepEqual(names(r.burnt).sort(), ['D2', 'E2', 'E3']); assert.equal(r.matches, 0); assert.deepEqual(r.origins, [{ w: at('D2'), kegs: 4 }]);
  r = resolve(RESERVE, [...two, { act: 'guard', w: at('D2') }]);
  assert.deepEqual(r.burnt, []); assert.equal(r.end[at('D2')], 3); assert.deepEqual(names(r.saved), ['D2']);
  r = resolve(RESERVE, [...strike('C3'), { act: 'guard', w: at('C3') }]);
  assert.deepEqual([r.matches, r.fizzled, r.burnt.length, r.end[at('C3')], r.saved.length], [1, 1, 0, 3, 0]);
  r = resolve(RESERVE, [...strike('C2'), ...strike('C2')]); assert.deepEqual([r.origins.length, r.matches], [1, 2]);
  r = resolve(RESERVE, [...strike('A1'), ...strike('A2')]); assert.deepEqual(waves(r)[0], ['A1', 'A2']); // neighbours exploding together do not feed each other
  assert.equal(r.waves[0].thrown.some(([a, b]) => a === at('A1') && b === at('A2')), false);
});
test('blast: 10000 random boards, any order of explosions gives the same rubble', () => {
  const rng = makeRng({ s: 42 });
  for (let n = 0; n < 10000; n++) {
    const kegs = Array.from({ length: 36 }, () => (rng.chance(0.1) ? -1 : rng.int(4))), pick = (f) => rng.pick([...Array(36).keys()].filter(f));
    const orders = SEATS.map(() => { const act = rng.pick(['deliver', 'strike', 'guard']); return { act, w: pick((w) => kegs[w] >= 0 && (act !== 'deliver' || kegs[w] < 3) && (act !== 'strike' || kegs[w] > 0)) }; });
    if (orders.some((o) => o.w == null)) continue;
    const w0 = pick((w) => kegs[w] > 0); assert.deepEqual(chain(kegs, w0), resolve(kegs, [{ act: 'strike', w: w0 }]).burnt); // the phone's preview is the real thing
    const r = resolve(kegs, orders), guarded = new Set(orders.filter((o) => o.act === 'guard').map((o) => o.w)), k = r.calm.slice(), burnt = new Set(), queue = r.origins.map((o) => o.w);
    while (queue.length) { // one at a time, in random order
      const w = queue.splice(rng.int(queue.length), 1)[0]; if (burnt.has(w)) continue; burnt.add(w); k[w] = -1;
      for (const m of NEAR[w]) if (k[m] >= 0) { k[m]++; if (guarded.has(m)) k[m] = Math.min(3, k[m]); else if (k[m] >= 4) queue.push(m); }
    }
    assert.deepEqual([...burnt].sort((a, b) => a - b), r.burnt.slice().sort((a, b) => a - b));
    assert.equal(new Set(r.burnt).size, r.burnt.length);
    r.end.forEach((v, w) => { assert.ok(v <= 3); if (guarded.has(w)) assert.ok(v >= 0); });
  }
});
test('setup: 1000 harbours and papers obey every rule', () => {
  const rng = makeRng({ s: 7 });
  for (let n = 0; n < 1000; n++) {
    const d = g.setUp(rng);
    assert.deepEqual([0, 1, 2, 3].map((v) => d.kegs.filter((k) => k === v).length), K.kegMix);
    const seen = new Set(); let good = 0;
    for (let w = 0; w < 36; w++) {
      if (d.kegs[w]) { const c = chain(d.kegs, w).length; assert.ok(c <= 6); if (c >= 3) good++; }
      if (d.kegs[w] === 3 && !seen.has(w)) { const group = [w]; seen.add(w); for (const x of group) for (const m of NEAR[x]) if (d.kegs[m] === 3 && !seen.has(m)) { seen.add(m); group.push(m); } assert.ok(group.length <= 3); }
    }
    assert.ok(good >= K.minGoodMatches && K.minGoodMatches >= 8);
    assert.equal(new Set(d.stashes).size, 4); d.stashes.forEach((w) => assert.ok(d.kegs[w] <= 2));
    const insured = {};
    d.policies.forEach((list, i) => {
      assert.deepEqual(list.map((p) => p.value).sort(), [4, 5, 7, 8]); assert.equal(new Set(list.map((p) => p.w)).size, 4); assert.ok(!list.some((p) => p.w === d.stashes[i]));
      list.forEach((p) => { insured[p.w] = (insured[p.w] || 0) + 1; }); const b = g.bestMatch(d.kegs, d.stashes[i], list); assert.ok(b >= 7 && b <= 15);
    });
    assert.ok(Object.values(insured).every((x) => x <= 2));
  }
  assert.ok(g.harbourFine(RESERVE));
});

test('example night: blast, inspector and private report', () => {
  const h = exampleNight(fixture()); h.until('claims');
  const t = h.s.tableView();
  assert.deepEqual(names(t.tonight.burnt), ['C2', 'C1', 'C3', 'B1']); assert.deepEqual(names(t.tonight.saved), ['B2']);
  assert.deepEqual([t.tonight.origins.length, label(t.tonight.origins[0].w), t.tonight.origins[0].kegs, t.tonight.report.matches], [1, 'C2', 1, 1]);
  for (const [k, v] of [['B2', 3], ['D1', 3], ['E6', 3], ['A1', 3]]) assert.equal(t.harbour[at(k)].kegs, v, k);
  assert.deepEqual(h.s.phoneView(IVY).reports, [{ night: 2, w: at('B2'), label: 'B2', saw: [{ seat: BEN, w: at('C2'), label: 'C2' }] }]);
  for (const i of [BEN, ROSA, MAX]) assert.deepEqual(h.s.phoneView(i).reports, []);
  assert.deepEqual([h.st.matches[BEN], h.st.matches[IVY]], [2, 3]);
});
function exampleTo(votes) {
  const h = exampleNight(fixture()); h.file([['c2'], [], ['c1'], []]); // Ben's claims: C1 is c1, C3 is c2
  assert.equal(h.st.claims[BEN][0].value, 6); h.until('hearing'); h.ok(BEN, { type: 'gift', to: MAX, amount: 2 }); h.vote(votes); return h;
}
test('verdict A: guilty, claims torn, fines and payment by hand', () => {
  const h = exampleTo([ROSA, BEN, BEN, BEN]); h.until('payout');
  assert.deepEqual(h.st.coins, [2, 12, 19, 14]); assert.deepEqual(h.st.tonight.trial.torn.map((c) => [c.label, c.value, c.filed]), [['C1', 6, false], ['C3', 5, true]]);
  assert.equal(h.st.coins.reduce((a, b) => a + b), 47);
  h.until('dusk'); assert.match(h.no(BEN, { type: 'gift', to: MAX, amount: 3 }), /do not have/);
});
test('verdict B: innocent, accusers pay, Ben still holds C1', () => {
  const h = exampleTo([ROSA, ROSA, BEN, ROSA]); h.until('payout');
  assert.deepEqual(h.st.coins, [11, 8, 23, 10]); assert.equal(h.st.coins.reduce((a, b) => a + b), 52); assert.equal(h.st.tonight.trial.guilty, false);
  assert.deepEqual(h.st.claims[BEN].map((c) => [label(c.w), c.value, c.status]), [['C1', 6, 'held'], ['C3', 5, 'paid']]);
});
test('verdict C: a tie tries nobody and pays both', () => {
  const h = exampleTo([ROSA, ROSA, BEN, BEN]); h.until('payout');
  assert.equal(h.st.tonight.trial.accused, null); assert.deepEqual(h.st.coins, [13, 10, 17, 12]);
});
test('who is tried', () => {
  const N = 'nobody';
  assert.equal(g.whoIsTried([N, 0, 0, N]), 0); assert.equal(g.whoIsTried([1, 2, 3, N]), null); assert.equal(g.whoIsTried([1, 0, 0, 1]), null); assert.equal(g.whoIsTried([N, N, N, N]), null); assert.equal(g.whoIsTried([1, 0, 1, 1]), 1);
});
test('accident night: claims, but no hearing and no verdict', () => {
  const h = dusk(fixture()); h.all([go('deliver', 'D2'), go('deliver', 'D2'), go('guard', 'A1'), go('guard', 'A1')]);
  h.until('claims'); assert.deepEqual(h.st.tonight.report, { matches: 0, fizzled: 0 }); h.file([[], [], [], []]);
  while (h.st.phase !== 'dawn') { assert.ok(['envelopes', 'payout'].includes(h.st.phase)); h.tick(); }
  assert.ok(g.TEXT.accident.includes(h.st.history[0].headline)); assert.equal(h.st.reports[2].length, 1); assert.equal(h.st.reports[3].length, 1);
});
test('a fizzled match on a quiet night, then the morning boat', () => {
  const h = dusk(fixture()); h.all([go('strike', 'C3'), go('guard', 'C3'), go('deliver', 'B6'), go('deliver', 'C6')]); h.until('quiet');
  assert.ok(g.TEXT.fizzled.includes(h.st.tonight.headline)); assert.equal(h.st.kegs[at('C3')], 3); assert.equal(h.st.matches[BEN], 2);
  assert.deepEqual(h.s.phoneView(IVY).reports[0].saw, [{ seat: BEN, w: at('C3'), label: 'C3' }]); assert.ok(!h.events.some((e) => e.name === 'claims'));
  const kegs = h.st.kegs.slice(); h.until('dawn');
  assert.equal(h.st.kegs.reduce((a, b) => a + b), kegs.reduce((a, b) => a + b) + K.boatKegs); assert.equal(h.st.tonight.boat.length, K.boatKegs);
});
test('an accident plus a fizzled match still means a hearing, and that striker is guilty', () => {
  const h = dusk(fixture()); h.all([go('strike', 'A5'), go('guard', 'A5'), go('deliver', 'D2'), go('deliver', 'D2')]); h.file([[], [], [], []]); h.vote([IVY, BEN, BEN, 'nobody']); h.until('payout');
  assert.deepEqual([h.st.tonight.trial.guilty, h.st.coins], [true, [6, 12, 12, 10]]);
});
test('night 5: conviction destroys old held claims; otherwise 8 held once pays 6; hold floor is 1', () => {
  const old = (s) => { s.claims[BEN] = [{ id: 'c1', w: at('F1'), night: 3, original: 8, value: 6, status: 'held' }]; };
  let h = fixture(5); old(h.st); dusk(h); h.all([go('strike', 'C2'), go('guard', 'F6'), go('guard', 'F6'), go('guard', 'F6')]); h.file([[], [], [], []]); h.vote([IVY, BEN, BEN, 'nobody']); h.until('confession');
  assert.deepEqual(h.st.drawer.map((d) => d.seat), [ROSA]); assert.ok(h.st.claims[BEN].every((c) => c.status === 'torn')); assert.equal(h.st.coins[BEN], 6);
  h = fixture(5); old(h.st); dusk(h); h.all([go('strike', 'C2'), go('guard', 'F6'), go('guard', 'F6'), go('guard', 'F6')]); h.file([[], [], [], []]); h.vote([IVY, BEN, 'nobody', 'nobody']); h.until('confession');
  assert.deepEqual(h.st.drawer[0].claims.map((c) => [c.label, c.value]), [['F1', 4], ['C1', 6], ['C3', 3]]); assert.equal(h.st.coins[BEN], 23);
  h = fixture(2); h.st.claims[BEN] = [{ id: 'c1', w: at('F1'), night: 1, original: 4, value: 2, status: 'held' }]; exampleNight(h); h.file([[], [], [], []]); assert.equal(h.st.claims[BEN][0].value, 1);
});
test('refusals', () => {
  const h = dusk(fixture(1)); h.st.kegs[at('F6')] = -1;
  assert.match(h.no(0, go('guard', 'B2')), /night 2/); assert.match(h.no(0, { type: 'gift', to: 1, amount: 1 }), /night 2/);
  assert.match(h.no(0, go('deliver', 'B1')), /Full/); assert.match(h.no(0, go('strike', 'B3')), /Nothing/); assert.match(h.no(0, go('strike', 'F6')), /rubble/); assert.match(h.no(0, go('deliver', 'F6')), /rubble/);
  h.st.matches[0] = 0; assert.match(h.no(0, go('strike', 'C2')), /matches/);
  for (const a of [{ type: 'order', act: 'home' }, { type: 'order', act: '__proto__', w: 1 }, { type: 'order', act: 'strike', w: '8' }, { type: 'order', act: 'strike', w: 36 }, { type: 'constructor' }, { type: 'vote', for: 1 }, { type: 'claims', file: [] }, { type: 'undo' }, { type: 'more' }, { ...go('deliver', 'A2'), night: 4 }]) h.no(0, a);
  h.no(-1, go('deliver', 'A2')); h.no(-1, { type: 'more' });
  h.ok(0, go('deliver', 'A2')); h.ok(0, { type: 'undo' }); assert.equal(h.st.orders[0], null); h.all([go('deliver', 'A2'), go('deliver', 'A2'), go('strike', 'F1'), go('strike', 'C2')]); h.no(0, { type: 'undo' });
  const i = dusk(fixture(2)); i.ok(0, go('guard', 'B2')); i.st.coins[0] = 4; assert.match(i.no(0, { type: 'gift', to: 1, amount: 5 }), /not have/); i.ok(0, { type: 'gift', to: 1, amount: 4 }); assert.match(i.no(0, { type: 'gift', to: 1, amount: 1 }), /not have/);
  for (const a of [{ to: 1, amount: 1 }, { to: 4, amount: 1 }, { to: 2, amount: 0 }, { to: 2, amount: 6 }, { to: 2, amount: 1.5 }]) i.no(1, { type: 'gift', ...a });
  i.no(0, { type: 'order', act: 'strike' });
  i.ok(1, go('strike', 'C2')); i.ok(2, go('guard', 'A1')); i.ok(3, go('guard', 'A1')); i.until('claims'); i.no(0, { type: 'claims', file: [] }); i.tick();
  i.no(3, { type: 'claims', file: ['c1'] }); i.no(0, { type: 'claims', file: ['c1', 'c1'] }); i.no(0, { type: 'claims', file: 'c1' }); i.no(0, { type: 'claims', file: ['blank0'] });
  SEATS.forEach((s) => i.ok(s, { type: 'claims', file: [] })); i.until('hearing'); SEATS.forEach((s) => i.ok(s, { type: 'ready' }));
  i.no(2, { type: 'vote', for: 2 }); i.no(2, { type: 'vote', for: '1' }); i.no(2, { type: 'vote' }); i.ok(2, { type: 'vote', for: 1 }); i.ok(2, { type: 'undo' }); assert.deepEqual(i.s.tableView().waiting, [0, 1, 2, 3]);
});
test('hearing: +30 seconds, Vote now, and the bell', () => {
  const h = exampleNight(fixture()); h.file([[], [], [], []]); h.until('hearing'); h.pass(50000); assert.equal(h.s.timeLeft(), 10000); h.ok(-1, { type: 'more' }); assert.equal(h.s.timeLeft(), 40000);
  for (let n = 0; n < 3; n++) h.ok(-1, { type: 'more' }); h.no(-1, { type: 'more' }); h.no(0, { type: 'voteNow' }); h.ok(-1, { type: 'voteNow' }); assert.equal(h.st.phase, 'verdict');
});
test('timeouts: nobody can freeze the game', () => {
  const h = table(3); let steps = 0; const phases = new Set();
  while (!h.s.result) { assert.ok(++steps < 400); phases.add(h.st.phase); h.tick(); }
  assert.deepEqual(h.st.coins, [20, 20, 20, 20]); assert.deepEqual(h.s.result.winners, SEATS); assert.ok(phases.has('quiet'));
  const i = exampleNight(fixture()); i.until('hearing'); assert.deepEqual(i.st.claims[BEN].map((c) => c.status), ['held', 'held']); i.tick(); i.tick(); assert.deepEqual(i.st.votes, ['nobody', 'nobody', 'nobody', 'nobody']);
});
test('slow players are named only when properly slow', () => {
  const h = dusk(fixture()); h.ok(0, go('deliver', 'A2')); assert.deepEqual(h.s.tableView().waiting, SEATS); h.tick(); assert.deepEqual(h.s.tableView().waiting, [1, 2, 3]); assert.equal(h.s.phoneView(0).yourMove, false);
});
test('dawn: burnt policies are replaced, legally', () => {
  const h = exampleNight(fixture()); h.file([['c1', 'c2'], [], ['c1'], []]); h.vote(['nobody', 'nobody', 'nobody', 'nobody']); h.until('dusk');
  assert.equal(h.st.night, 3); assert.deepEqual(h.st.policies.map((p) => p.length), [3, 2, 2, 2]);
  h.st.policies.forEach((list, i) => { assert.equal(new Set(list.map((p) => p.w)).size, list.length); for (const p of list) { assert.ok(h.st.kegs[p.w] >= 0 && p.w !== h.st.stashes[i] && p.value >= 4 && p.value <= 8); } });
  assert.equal(h.st.policies[0].filter((p) => p.isNew).length, 2);
});
test('result: ties go to unpunished matches, then are shared', () => {
  const run = (orders, votes, coins) => { const h = fixture(5); if (coins) h.st.coins = coins; h.st.stashes = [at('A6'), at('F6'), at('B6'), at('C6')]; h.st.policies = [[], [], [], []]; dusk(h); h.all(orders); if (votes) { h.file([[], [], [], []]); h.vote(votes); } h.until('result'); return h.s; };
  const none = ['nobody', 'nobody', 'nobody', 'nobody'];
  // Ben strikes and walks free: 10 + 5 + stash 10 = 25. Ivy 15 + 10 = 25, Rosa and Max 10 + 10 = 20. Ben got away with more, so he wins the tie.
  let s = run([go('strike', 'F1'), go('guard', 'D4'), go('guard', 'D4'), go('guard', 'D4')], none, [10, 15, 10, 10]); assert.deepEqual(s.state.coins, [25, 25, 20, 20]); assert.deepEqual(s.result.winners, [0]); assert.equal(s.tableView().result.tieBreak, true); assert.match(s.result.headline, /got away with more/);
  s = run([go('strike', 'F1'), go('strike', 'F1'), go('guard', 'D4'), go('guard', 'D4')], none); assert.deepEqual(s.state.coins, [25, 25, 20, 20]); assert.deepEqual(s.result.winners, [0, 1]); assert.match(s.result.headline, /share/);
  s = run([go('guard', 'D4'), go('guard', 'D4'), go('guard', 'D4'), go('guard', 'D4')]); assert.deepEqual(s.result.winners, SEATS);
});
test('each match you got away with pays 5 after the Confession, once, even if the Mac skips the stamps', () => {
  // Night 5, nobody is insured. Ben, Ivy and Rosa strike; Max guards C3, so Rosa's match fizzles there. F1 and C2 burn.
  // Ivy, Rosa and Max accuse Ben: he pays 6, so 4, 12, 12, 12. Nobody holds a claim. Then Ivy and Rosa (fizzled, never punished) get 5 each: 4, 17, 17, 12.
  const play = (skip) => {
    const h = fixture(5); h.st.policies = [[], [], [], []]; dusk(h); h.all([go('strike', 'F1'), go('strike', 'C2'), go('strike', 'C3'), go('guard', 'C3')]);
    h.file([[], [], [], []]); h.vote([IVY, BEN, BEN, BEN]); h.until('confession'); assert.deepEqual(h.st.coins, [4, 12, 12, 12]);
    if (skip) h.ok(-1, { type: 'next' }); else while (h.st.phase === 'confession') { assert.deepEqual(h.st.coins, [4, 12, 12, 12]); assert.equal(h.s.tableView().getAwayPaid, undefined); h.tick(); }
    return h;
  };
  for (const skip of [false, true]) {
    const h = play(skip); assert.equal(h.st.phase, 'stashes'); assert.deepEqual(h.st.coins, [4, 17, 17, 12]);
    const paid = [{ seat: IVY, matches: 1, coins: 5 }, { seat: ROSA, matches: 1, coins: 5 }];
    assert.deepEqual(h.s.tableView().getAwayPaid, paid); assert.deepEqual(h.events.filter((e) => e.name === 'getAway').map((e) => e.data), [{ paid }]);
    assert.equal(h.s.timeLeft(), g.MS.chest + g.MS.getAway); assert.deepEqual(h.st.books.map((b) => b.getAway), [0, 5, 5, 0]);
    if (!skip) assert.deepEqual(h.events.filter((e) => e.name === 'stamp').map((e) => [e.data.stamp.kind, e.data.stamp.seat, e.data.stamp.fizzled, e.data.stamp.coins]), [['caught', BEN, false, 0], ['gotAway', IVY, false, 5], ['gotAway', ROSA, true, 5]]);
    // Stashes A6, F6, B6, C6 all stand: 10 each. The chests open from poorest to richest after the 5s: Ben 4, Max 12, Ivy 17, Rosa 17.
    h.until('result'); assert.deepEqual(h.st.coins, [14, 27, 27, 22]); assert.deepEqual(h.events.filter((e) => e.name === 'chest').map((e) => e.data.seat), [BEN, MAX, IVY, ROSA]);
  }
  assert.equal(fixture().s.tableView().rules.getAway, 5); assert.equal(fixture().s.phoneView(0).rules.getAway, 5); assert.match(g.TEXT.cards.join(' '), /get away with earns 5 coins/);
});
test('stay home only when nothing at all can be done', () => {
  const h = dusk(fixture()); h.st.kegs = h.st.kegs.map(() => -1); assert.equal(h.s.phoneView(0).stayHome, true); assert.deepEqual(g.bot(h.s.phoneView(0), 0, makeRng({ s: 1 })), { type: 'order', act: 'home' });
  SEATS.forEach((i) => h.ok(i, { type: 'order', act: 'home' })); h.until('dusk'); assert.equal(h.st.night, 3);
});

// ---------------------------------------------------------------- secrecy
const outside = (h, seat) => JSON.stringify([h.s.tableView(), SEATS.filter((i) => i !== seat).map((i) => h.s.phoneView(i)), h.events]);
test('secrecy: a different order looks the same to everybody else until the blast', () => {
  const run = (a) => { const h = dusk(fixture()); h.ok(2, go('deliver', 'A2')); h.ok(0, a); h.ok(1, go('guard', 'B2')); const seen = outside(h, 0); h.tick(); return seen + outside(h, 0); };
  const base = run(go('strike', 'C2')); for (const a of [go('deliver', 'A6'), go('guard', 'B2'), go('strike', 'F1')]) assert.equal(run(a), base);
});
test('secrecy: policies, stash, matches, held claims and envelopes', () => {
  const change = [(s) => { s.policies[0][2].value = 8; s.policies[0][2].w = at('E1'); }, (s) => { s.stashes[0] = at('F4'); }, (s) => { s.matches[0] = 1; }, (s) => { s.claims[0].push({ id: 'c1', w: at('F1'), night: 1, original: 8, value: 6, status: 'held' }); }];
  const run = (f, file) => { // looks at every step up to the moment before the first envelope opens
    const h = fixture(); if (f) f(h.st); exampleNight(h); let seen = ''; while (h.st.phase !== 'claims') { seen += outside(h, 0); h.tick(); } h.tick();
    h.ok(0, { type: 'claims', file: file(h.s.phoneView(0).slips.filter((x) => !x.blank).map((x) => x.id)) }); h.ok(1, { type: 'claims', file: [] }); h.ok(2, { type: 'claims', file: [] }); return seen + outside(h, 0);
  };
  const base = run(null, () => []); for (const f of change) assert.equal(run(f, () => []), base); assert.equal(run(null, (x) => x), base);
});
test('secrecy: holding claims and having none look alike at the reveal; votes stay sealed', () => {
  const run = (vote, hold) => { const h = fixture(); if (hold) h.st.claims[0].push({ id: 'c1', w: at('F1'), night: 1, original: 8, value: 6, status: 'held' }); exampleNight(h); h.file([[], [], [], []]); let seen = ''; while (h.st.phase !== 'hearing') { seen += outside(h, 0); h.tick(); }
    SEATS.forEach((i) => h.ok(i, { type: 'ready' })); h.ok(0, { type: 'vote', for: vote }); h.ok(1, { type: 'vote', for: 0 }); return seen + outside(h, 0); };
  const base = run('nobody', false); assert.equal(run(1, false), base); assert.equal(run(3, true), base);
});
test('secrecy: who struck is nowhere in public before the finale, and phones do not spoil the blast', () => {
  const h = exampleNight(fixture()), before = clone(h.s.phoneView(0).squares.map((q) => q.kegs));
  while (h.st.phase === 'blast') { assert.deepEqual(h.s.phoneView(0).squares.map((q) => q.kegs), before); assert.equal(h.s.phoneView(0).claims.length, 0); h.tick(); }
  h.file([['c1'], [], [], []]); h.vote(['nobody', 'nobody', 'nobody', 'nobody']); h.until('dawn');
  const pub = JSON.stringify([h.s.tableView(), h.events]); for (const word of ['"act"', '"orders"', '"policies"', '"stash"', '"saw"', '"held"', '"slips"', '"decks"', '"log"']) assert.ok(!pub.includes(word), word);
});
test('claims screen: same number of slips and same wake time with 0 or 2 claims', () => {
  const h = exampleNight(fixture()); h.until('claims'); const v = SEATS.map((i) => h.s.phoneView(i));
  assert.deepEqual(v.map((x) => x.slips.length), [4, 4, 4, 4]); assert.deepEqual(v[0].slips.filter((x) => !x.blank).map((x) => [x.label, x.file, x.hold]), [['C1', 8, 6], ['C3', 5, 3]]); assert.ok(v.every((x) => x.awake === false)); h.tick(); assert.ok(SEATS.every((i) => h.s.phoneView(i).awake));
});

// ---------------------------------------------------------------- whole games
const KINDS = ['random', 'greedy', 'careful', 'holder'];
function specOrder(type, v, rng) { // the SPEC's four robots
  if (v.stayHome) return { act: 'home' };
  const q = v.squares, can = (act, f) => q.filter((x) => !x.no[act] && (!f || f(x))).map((x) => ({ act, w: x.w }));
  if (type === 'random') return rng.pick([...can('deliver'), ...can('strike'), ...can('guard')]);
  const best = q.filter((x) => !x.no.strike && !x.match.stash).sort((a, b) => b.match.coins - a.match.coins)[0];
  if (best && best.match.coins >= (type === 'greedy' ? 1 : 10)) return { act: 'strike', w: best.w };
  if (type !== 'greedy' && v.stash.standing && !q[v.stash.w].no.guard && NEAR[v.stash.w].some((n) => q[n].kegs === 3)) return { act: 'guard', w: v.stash.w };
  const near = can('deliver', (x) => NEAR[x.w].some((n) => q[n].policy)), any = near.length ? near : can('deliver'); return rng.pick(any.length ? any : [...can('guard'), ...can('strike')]);
}
function specVote(v, seat, rng) {
  const r = v.reports.find((x) => x.night === v.night && x.saw.length); if (r) return r.saw[0].seat; if (rng.chance(0.25)) return 'nobody';
  return SEATS.filter((i) => i !== seat).map((i) => ({ i, x: g.suspicion(v, i) + 2 * rng.float() })).sort((a, b) => b.x - a.x)[0].i;
}
function wholeGame(kinds, seed) {
  const rng = makeRng({ s: seed * 7919 + 5 }); let timer = null;
  const ctx = { players: PLAYERS, rng, timer: (ms, n) => { timer = n; }, clearTimer() { timer = null; }, timeLeft: () => 0, emit() {} }, s = g.init(ctx);
  const act = (i, a) => assert.equal(typeof g.action(s, i, a, ctx), 'undefined');
  for (let n = 0; s.phase !== 'result'; n++) {
    assert.ok(n < 1000);
    if (s.phase === 'intro') SEATS.forEach((i) => act(i, { type: 'ready' }));
    else if (s.phase === 'dusk') SEATS.map((i) => specOrder(kinds[i], g.phone(s, i), rng)).forEach((o, i) => act(i, { type: 'order', ...o }));
    else if (s.phase === 'claims' && s.awake) SEATS.map((i) => g.phone(s, i)).forEach((v, i) => act(i, { type: 'claims', file: kinds[i] === 'holder' && v.order.act === 'strike' ? [] : v.slips.filter((c) => !c.blank).map((c) => c.id) }));
    else if (s.phase === 'verdict') SEATS.map((i) => specVote(g.phone(s, i), i, rng)).forEach((v, i) => act(i, { type: 'vote', for: v }));
    else { const t = timer; timer = null; g.timeout(s, t, ctx); }
  }
  const paid = s.claims.flat().filter((c) => c.status === 'paid').reduce((t, c) => t + c.value, 0), standing = s.stashes.filter((w) => s.kegs[w] >= 0).length;
  const free = s.log.reduce((t, l) => t + SEATS.filter((i) => l.orders[i].act === 'strike' && l.convicted !== i).length, 0);
  assert.equal(s.coins.reduce((a, b) => a + b), 40 + paid + 10 * standing + K.getAway * free, 'coins add up');
  s.books.forEach((b, i) => assert.equal(b.start + b.claims + b.gifts + b.fines + b.stash + b.getAway, s.coins[i]));
  assert.equal(s.history.length, 5); assert.ok(s.claims.flat().every((c) => c.status === 'paid' || c.status === 'torn')); assert.ok(s.matches.every((m, i) => m === 3 - s.log.filter((l) => l.orders[i].act === 'strike').length));
  return { s, standing };
}
test('balance: whole games with the SPEC robots', () => {
  const N = Number(process.env.GAMES) || 400, rng = makeRng({ s: 99 }), pct = (x) => (100 * x).toFixed(1) + '%';
  let single = 0, good = 0, standing = 0, rubble = 0, quiet = 0;
  for (let n = 1; n <= N; n++) {
    const o = wholeGame(SEATS.map(() => rng.pick(KINDS)), n); standing += o.standing; rubble += o.s.kegs.filter((k) => k < 0).length;
    o.s.log.forEach((l, i) => { if (o.s.history[i].kind === 'quiet') quiet++; if (l.blast.matches === 1 && l.blast.origins.length === 1 && !l.blast.fizzled) { single++; const b = l.blast.burnt.length; if (b >= 2 && b <= 6) good++; } });
  }
  const odd = (kind) => { let w = 0, mine = 0, rest = 0; for (let n = 1; n <= N; n++) { const kinds = SEATS.map((i) => (i === n % 4 ? kind : 'careful')), { s } = wholeGame(kinds, n), i = n % 4; if (s.result.winners.includes(i)) w += 1 / s.result.winners.length; mine += s.coins[i]; rest += (s.coins.reduce((a, b) => a + b) - s.coins[i]) / 3; } return { w: w / N, mine: mine / N, rest: rest / N }; };
  const greedy = odd('greedy'), holder = odd('holder');
  console.log([`${N} games each. SPEC targets in brackets.`, `Fires from one match that burn 2 to 6: ${pct(good / single)} [75% or more]`, `Stashes that survive: ${pct(standing / N / 4)} [40% to 60%]`, `Rubble at the end: ${(rubble / N).toFixed(1)} [12 to 22]`, `Quiet nights: ${pct(quiet / N / 5)} [25% or less]`,
    `One GREEDY among CAREFUL wins ${pct(greedy.w)} [30% or less], ${greedy.mine.toFixed(1)} coins against ${greedy.rest.toFixed(1)} [not more]`, `One HOLDER among CAREFUL wins ${pct(holder.w)} [30% or less]`].join('\n'));
  // Guard rails a little wider than the targets, because small samples wobble. GREEDY and HOLDER now miss their SPEC targets on purpose:
  // 5 coins per unpunished match make arson worth it (VIEWS.md, Decisions 3, 11 and 13). And they vote without counting matches. In 2500 games they win 38% and 40% (Decision 13); at tables that count, no plan does (audit/balance.md).
  assert.ok(good / single > 0.68); assert.ok(standing / N / 4 > 0.4 && standing / N / 4 < 0.7); assert.ok(rubble / N > 12 && rubble / N < 25); assert.ok(quiet / N / 5 < 0.27); assert.ok(greedy.w < 0.46 && greedy.mine < greedy.rest + 10); assert.ok(holder.w < 0.48);
});
test('robots play a whole game; confession matches the logged orders', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const h = table(seed), rng = makeRng({ s: seed }), told = []; let n = 0;
    while (!h.s.result) { assert.ok(++n < 3000); const w = h.s.tableView().waiting; if (!w.length) h.tick(); else { const i = rng.pick(w); h.ok(i, g.bot(h.s.phoneView(i), i, rng)); } }
    h.events.filter((e) => e.name === 'confessOrders').forEach((e) => told.push(e.data.orders.map((o) => ({ act: o.act, w: o.w }))));
    assert.deepEqual(told, h.st.log.map((l) => l.orders)); assert.equal(h.events.filter((e) => e.name === 'chestOpen').length, 4);
  }
});
test('the Mac can skip a night of the confession', () => {
  const h = exampleNight(fixture(5)); h.file([[], [], [], []]); h.vote(['nobody', 'nobody', 'nobody', 'nobody']); h.until('confession'); h.ok(-1, { type: 'next' }); assert.equal(h.st.phase, 'stashes');
  const i = table(5); while (i.st.phase !== 'confession') i.tick(); i.ok(-1, { type: 'next' }); assert.equal(i.s.tableView().confession.night, 2);
});
test('VIEWS.md names every view key, action and event', () => {
  const doc = fs.readFileSync(path.join(__dirname, 'VIEWS.md'), 'utf8'), src = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'), keys = new Set();
  const collect = (o) => { if (Array.isArray(o)) o.forEach(collect); else if (o && typeof o === 'object') for (const k in o) { keys.add(k); collect(o[k]); } };
  for (let seed = 1; seed <= 6; seed++) { const h = table(seed), rng = makeRng({ s: seed }); while (!h.s.result) { const t = h.s.tableView(); collect(t); keys.add(t.phase); if (t.step) keys.add(t.step.kind); SEATS.forEach((i) => collect(h.s.phoneView(i))); if (!t.waiting.length) h.tick(); else { const i = rng.pick(t.waiting); h.ok(i, g.bot(h.s.phoneView(i), i, rng)); } } collect(h.s.tableView()); collect(h.s.phoneView(0)); }
  for (const m of src.matchAll(/ctx\.emit\('(\w+)'/g)) keys.add(m[1]);
  for (const k of keys) assert.ok(new RegExp('["`.]' + k + '["`]').test(doc), 'VIEWS.md does not mention ' + k);
});

// ---------------------------------------------------------------- independent review: two nights by hand, and one check per secret
const papers = (s, stashes, policies) => { s.stashes = stashes.map(at); s.policies = policies.map((l) => l.map(([w, value]) => ({ w: at(w), value, isNew: false }))); };
test('review: nights 2 and 3 in a row, added up by hand', () => {
  const h = fixture(); papers(h.st, ['A6', 'B6', 'C6', 'A5'], [[['F3', 8], ['E3', 5]], [['F2', 7]], [['E3', 4], ['F1', 4]], [['D4', 4]]]); dusk(h);
  // F2 gets two kegs (2 to 4) and is struck by nobody; Ben lights F3. Both go in wave 1. E3 gets one from F3 (3 to 4) and burns in wave 2. E2 is guarded and stays at 3.
  h.all([go('strike', 'F3'), go('guard', 'E2'), go('deliver', 'F2'), go('deliver', 'F2')]); h.until('claims');
  assert.deepEqual(h.st.tonight.burnt.map((x) => [x.label, x.wave]), [['F2', 1], ['F3', 1], ['E3', 2]]); assert.deepEqual(h.st.tonight.origins.map((o) => [o.label, o.kegs]), [['F2', 4], ['F3', 1]]);
  assert.deepEqual(names(h.st.tonight.saved), ['E2']); assert.deepEqual(['F1', 'E2', 'F4', 'D3', 'E4'].map((x) => h.st.kegs[at(x)]), [3, 3, 3, 1, 2]);
  h.file([['c2'], ['c1'], [], []]); // by place: E3 is c1 and F3 is c2 for Ben. He keeps E3 quiet (5 to 3), Rosa too (4 to 2)
  h.until('hearing'); h.ok(BEN, { type: 'gift', to: IVY, amount: 5 }); h.vote([ROSA, ROSA, BEN, ROSA]); h.until('payout'); // Rosa is innocent: 2 each from Ben, Ivy and Max
  assert.deepEqual(h.st.coins, [5 - 2 + 8, 15 - 2 + 7, 10 + 6, 10 - 2]); h.until('dusk'); assert.deepEqual(h.st.policies.map((p) => p.length), [2, 1, 2, 1]); assert.deepEqual(h.st.tonight.boat, []);
  papers(h.st, ['A6', 'B6', 'C6', 'A5'], [[['D4', 6]], [['F5', 8]], [['E4', 7], ['A1', 4]], [['F4', 4]]]);
  h.all([go('strike', 'D3'), go('deliver', 'E4'), go('strike', 'C3'), go('guard', 'C3')]); h.until('claims');
  assert.deepEqual(h.st.tonight.burnt.map((x) => x.label), ['D3', 'D4', 'E4', 'F4', 'F5']); assert.deepEqual(h.st.tonight.report, { matches: 2, fizzled: 1 }); assert.deepEqual(names(h.st.tonight.saved), ['C3']);
  assert.deepEqual(h.st.reports[MAX][0].saw.map((x) => [x.seat, x.label]), [[BEN, 'D3'], [ROSA, 'C3']]);
  h.file([['c1'], ['c2'], ['c2'], ['c1']]); assert.deepEqual(h.st.claims.map((l) => l.map((c) => c.value)), [[3, 8, 4], [7, 8], [1, 7], [4]]);
  h.vote([ROSA, ROSA, BEN, ROSA]); h.until('payout'); // Rosa's match fizzled but still counts: she loses 1 and 7 and pays 6
  assert.deepEqual(h.st.tonight.trial.torn.map((c) => [c.label, c.value, c.filed]), [['E3', 1, false], ['E4', 7, true]]);
  assert.deepEqual(h.st.coins, [11 + 2 + 3, 20 + 2 + 8, 16 - 6, 8 + 2 + 4]); assert.equal(h.st.coins.reduce((a, b) => a + b), 40 + 15 + 15);
});
// Two worlds that differ only in a secret must look the same, step by step, to everybody who may not know it.
const tale = (setup, orders, allowed, play) => { const h = fixture(); if (setup) setup(h.st); dusk(h); h.all(orders); let seen = ''; const look = () => { seen += JSON.stringify([h.s.tableView(), SEATS.filter((i) => !allowed.includes(i)).map((i) => h.s.phoneView(i)), h.s.timeLeft(), h.events]) + '\n'; }; look(); play(h, look); return seen; };
const toDawn = (h, look) => { const none = { type: 'vote', for: 'nobody' }; while (h.st.phase !== 'dusk') { if (h.st.phase === 'claims' && h.st.awake) SEATS.forEach((i) => { h.ok(i, { type: 'claims', file: [] }); look(); }); else if (h.st.phase === 'verdict') SEATS.forEach((i) => h.ok(i, none)); else h.tick(); look(); } };
test('review: where a match fizzled, and whose guard it met, stays secret all night', () => {
  const run = (w) => tale(null, [go('strike', w), go('guard', w), go('deliver', 'B6'), go('deliver', 'C6')], [BEN, IVY], toDawn); assert.equal(run('C3'), run('A5')); assert.equal(run('C3'), run('F5'));
});
test('review: an idle guard and its report are never public', () => {
  const run = (w) => tale(null, [go('strike', 'F1'), go('guard', w), go('deliver', 'B6'), go('deliver', 'C6')], [IVY], toDawn); assert.equal(run('A1'), run('E2')); // E2 sees Ben, A1 sees nobody
});
test('review: which of two players struck does not show', () => {
  const run = (a, b) => tale((s) => { s.policies = [[], [], [], []]; }, [a, b, go('deliver', 'B6'), go('deliver', 'C6')], [BEN, IVY], toDawn); assert.equal(run(go('strike', 'C2'), go('guard', 'F6')), run(go('guard', 'F6'), go('strike', 'C2')));
});
test('review: a refused move never says anything about the others', () => {
  const tries = [{ type: 'undo' }, { type: 'ready' }, { type: 'gift', to: 0, amount: 6 }, { type: 'gift', to: 0, amount: 0 }, { type: 'order', act: 'home' }, go('strike', 'B3'), go('deliver', 'B1'), { type: 'claims', file: ['c1'] }, { type: 'claims', file: ['c2'] }, { type: 'vote', for: 3 }, { type: 'vote', for: 9 }, { type: 'order', act: 'peek', w: 1 }, { type: 'more' }];
  const run = (secret) => { const h = fixture(), said = [], poke = () => { for (const a of tries) { const before = clone(h.st), r = h.s.act(3, a); if (r != null) said.push([h.st.phase, a.type, r]); else { for (const k of Object.keys(h.st)) delete h.st[k]; Object.assign(h.st, before); } } h.take(); };
    if (secret) { h.st.matches[0] = 1; h.st.stashes[0] = at('F4'); h.st.claims[0].push({ id: 'c9', w: at('F1'), night: 1, original: 8, value: 6, status: 'held' }); }
    dusk(h); h.ok(0, secret ? go('strike', 'F1') : go('guard', 'A1')); poke(); h.ok(1, go('strike', 'C2')); h.ok(2, go('deliver', 'A2')); h.ok(3, go('deliver', 'A2')); h.until('claims'); poke(); h.tick(); h.ok(0, { type: 'claims', file: [] }); poke(); [1, 2, 3].forEach((i) => h.ok(i, { type: 'claims', file: [] }));
    h.until('hearing'); h.ok(-1, { type: 'voteNow' }); h.ok(0, { type: 'vote', for: secret ? 3 : 'nobody' }); poke(); return said; };
  const base = run(false); assert.ok(base.length > 20); assert.deepEqual(run(true), base);
});
test('review: sleeping phones never stop the night, whoever and however many they are', () => {
  for (let mask = 1; mask < 16; mask++) { const h = table(mask), rng = makeRng({ s: mask }); let n = 0, longest = 0;
    while (!h.s.result) { assert.ok(++n < 1500, 'mask ' + mask); const t = h.s.tableView(), i = t.waiting.find((x) => !(mask >> x & 1) && !h.s.phoneView(x).sealed); assert.ok(h.s.timeLeft() != null, 'a timer runs in ' + t.phase); longest = Math.max(longest, h.s.timeLeft()); const a = i == null ? null : g.bot(h.s.phoneView(i), i, rng); if (a) h.ok(i, a); else h.tick(); }
    assert.ok(longest <= g.MS.dusk); assert.equal(h.st.history.length, K.nights); }
});

// ---------------------------------------------------------------- the last round of fixes. Each test fails on the game as it was before
test('gifts: one player gives away at most 5 coins a night, all gifts together, and the phone says how many are left', () => {
  const h = dusk(fixture()), left = (i) => h.s.phoneView(i).giftMax, give = (to, amount) => ({ type: 'gift', to, amount }); h.st.coins = [30, 10, 3, 10];
  assert.deepEqual(SEATS.map(left), [5, 5, 3, 5]); h.ok(BEN, give(IVY, 2)); assert.equal(left(BEN), 3); assert.match(h.no(BEN, give(ROSA, 4)), /3 more/); h.ok(BEN, give(ROSA, 1)); assert.equal(left(BEN), 2);
  h.ok(IVY, give(BEN, 5)); assert.equal(left(BEN), 2); // coins received give no new allowance
  h.all([go('strike', 'F1'), go('guard', 'D4'), go('guard', 'D4'), go('guard', 'D4')]); h.file([[], [], [], []]); h.until('hearing'); assert.equal(left(BEN), 2); // dusk and hearing are one night
  h.ok(BEN, give(MAX, 2)); assert.equal(left(BEN), 0); assert.match(h.no(BEN, give(MAX, 1)), /enough generosity/); assert.equal(left(MAX), 5);
  h.vote(['nobody', 'nobody', 'nobody', 'nobody']); h.until('dusk'); assert.equal(left(BEN), 5); // a new night
});
test('fines are 2 coins, everywhere', () => {
  const h = fixture(); assert.equal(h.s.tableView().rules.fine, 2); assert.equal(h.s.phoneView(0).rules.fine, 2);
  const how = JSON.parse(fs.readFileSync(path.join(__dirname, 'meta.json'), 'utf8')).howToPlay.join(' '); assert.match(how, /pay each accuser 2\. Innocent: each accuser pays them 2\./); assert.match(how, /two nights running/);
});
test('nobody guards the same warehouse two nights running; another one, or a night later, is fine', () => {
  const h = dusk(fixture()), D4 = at('D4'), no = (i) => h.s.phoneView(i).squares[D4].no.guard, quiet = (list) => { h.all(list); h.until('dusk'); };
  quiet([go('guard', 'D4'), go('guard', 'A1'), go('guard', 'A1'), go('guard', 'A1')]);
  assert.equal(no(BEN), g.WHY.again); assert.equal(no(IVY), null); assert.match(h.no(BEN, go('guard', 'D4')), /last night/); // told to the one it concerns, and to nobody else
  quiet([go('guard', 'C3'), go('guard', 'D4'), go('guard', 'D4'), go('guard', 'D4')]); assert.equal(no(BEN), null); assert.equal(no(IVY), g.WHY.again); h.ok(BEN, go('guard', 'D4'));
});
test('nothing left but the warehouse you guarded last night: stay home', () => {
  const h = dusk(fixture()); h.all([go('guard', 'D4'), go('guard', 'A1'), go('guard', 'A1'), go('guard', 'A1')]); h.until('dusk'); h.st.kegs = h.st.kegs.map((k, w) => (w === at('D4') ? 3 : -1)); h.st.matches = [0, 0, 0, 0];
  assert.deepEqual(SEATS.map((i) => h.s.phoneView(i).stayHome), [true, false, false, false]); h.ok(BEN, { type: 'order', act: 'home' });
});
test('sleeping through the claims exposes nobody: all is kept quiet, but after an accident all is claimed', () => {
  let h = exampleNight(fixture()); h.until('claims'); h.tick(); h.ok(IVY, { type: 'claims', file: [] }); h.until('hearing');
  assert.deepEqual([BEN, ROSA].map((i) => h.st.claims[i].map((c) => [c.status, c.value])), [[['held', 6], ['held', 3]], [['held', 5]]]); assert.ok(h.st.tonight.envelopes.every((e) => !e.claims.length)); // guilty Ben and innocent Rosa look the same
  h = dusk(fixture()); h.st.policies[ROSA] = [{ w: at('D2'), value: 7, isNew: false }]; h.all([go('deliver', 'D2'), go('deliver', 'D2'), go('guard', 'A1'), go('guard', 'A1')]); h.until('claims'); assert.equal(h.s.phoneView(ROSA).noVote, true);
  assert.equal(h.s.tableView().tonight.kind, 'accident'); h.until('payout'); assert.equal(h.st.coins[ROSA], 17); assert.ok(!h.events.some((e) => e.name === 'verdict'));
});
test('robots claim everything after an accident, and never offer a gift or a guard that is refused', () => {
  const rng = makeRng({ s: 3 }), h = dusk(fixture()); h.st.policies[ROSA] = [{ w: at('D2'), value: 7, isNew: false }]; h.all([go('deliver', 'D2'), go('deliver', 'D2'), go('guard', 'A1'), go('guard', 'A1')]); h.until('claims'); h.tick();
  for (let n = 0; n < 200; n++) assert.equal(g.bot(h.s.phoneView(ROSA), ROSA, rng).file.length, 1);
  h.until('dusk'); h.ok(BEN, { type: 'gift', to: IVY, amount: 5 }); h.st.coins[BEN] = 50; h.st.stashes[ROSA] = at('A1'); h.st.kegs[at('A1')] = 2; for (let n = 0; n < 400; n++) { assert.notEqual(g.bot(h.s.phoneView(BEN), BEN, rng).type, 'gift'); const o = g.bot(h.s.phoneView(ROSA), ROSA, rng); assert.ok(o.type === 'gift' || !h.s.phoneView(ROSA).squares[o.w].no[o.act]); }
});
test('a guard who stops the deliveries and then the blast is announced once', () => {
  const h = dusk(fixture()); h.st.kegs[at('B2')] = 2; h.all([go('strike', 'C2'), go('guard', 'B2'), go('deliver', 'B2'), go('deliver', 'B2')]); h.until('claims'); // 2 + 2 kegs, capped at 3; then C2 blows up next door
  assert.deepEqual(h.events.filter((e) => ['hush', 'wave'].includes(e.name)).flatMap((e) => e.data.saved).filter((x) => x.label === 'B2').length, 1); assert.equal(h.st.tonight.saved.filter((x) => x.label === 'B2').length, 1);
});
test('screens: true sentences, and no second tap on what appears under the finger (real taps: audit/hands.js)', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8'), P = read('phone.js'), T = read('table.js');
  for (const old of ['Nobody can see that you have finished', 'YOUR STASH BURNS TOO']) assert.ok(!P.includes(old), old);
  for (const old of ['Some of you kept rather quiet', 'It is now insured somewhere new', 'The ink is only drying']) assert.ok(!T.includes(old), old);
  assert.match(P, /Date\.now\(\) < deaf/); assert.equal((P.match(/hush\(\);/g) || []).length, 5); assert.match(T, /Date\.now\(\) - pressed < 600/); // a new screen, a closed slip, an opened and a closed folder, Ready turning into Not ready; the Mac's buttons
  assert.match(P, /coins a night is the limit/); assert.match(P, /no vote tonight, so everything you claim now is paid/); assert.match(T, /If time runs out, your claims stay quiet/); assert.match(T, /If time runs out, everything is claimed/); assert.match(T, /No match was found, so there is no vote tonight/); assert.match(T, /A new post every night/);
});
test('screens: a double tap does one thing only, even if the Mac answers at once (audit/taps.mjs, the real phone.js on a pretend page)', () => {
  const r = require('node:child_process').spawnSync(process.execPath, [path.join(__dirname, 'audit/taps.mjs')], { encoding: 'utf8', timeout: 40000 }); assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /all good/);
});
test('an innocent player on trial is never called convicted, on any screen', () => {
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname, 'phone.js'), 'utf8') + fs.readFileSync(path.join(__dirname, 'table.js'), 'utf8'), /wrongly convicted/i);
});
