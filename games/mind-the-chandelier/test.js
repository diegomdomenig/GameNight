'use strict';
// node --test games/mind-the-chandelier/test.js      (BALANCE=10000 runs the full balance test from the spec)
const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game.js');
const { Session, makeRng, clone } = require('../../lib/session');
const { CONFIG: C, TIME, GENTLE } = game;
const SEATS = [0, 1, 2, 3], [ANA, BRUNO, CARLA, DEV] = SEATS;
const sum = (l) => l.reduce((a, b) => a + b, 0);

// ---------- a tiny stage: a hand-cranked timer, and shuffles we can fix ----------
function stage(seed = 1) {
  const st = { events: [], timer: null, fix: null, left: 1 }, base = makeRng({ s: seed * 7919 + 1 });
  const rng = { ...base, shuffle: (l) => { if (st.fix && st.fix.length === l.length && st.fix.every((x) => l.includes(x))) { const f = st.fix; st.fix = null; return f; } return base.shuffle(l); } };
  st.ctx = { players: [], rng, timer: (ms, name) => { assert.ok(ms > 0); st.timer = { ms, name }; }, clearTimer: () => { st.timer = null; }, timeLeft: () => st.left,
    emit: (name, data) => st.events.push({ name, data: data === undefined ? null : clone(data) }) };
  st.s = game.init(st.ctx);
  const check = () => { // MONEY: after everything that happens
    const b = st.s.bank; assert.ok(st.s.coins.every((c) => Number.isInteger(c) && c >= 0), 'coins ' + st.s.coins);
    assert.equal(sum(st.s.coins), 80 + b.insurance + b.ropes - b.premiums, 'bank check');
    SEATS.forEach((i) => assert.equal(20 + sum(st.s.ledger[i].map((x) => x.amount)), st.s.coins[i], 'ledger adds up'));
    assert.deepEqual(clone(st.s), st.s, 'plain JSON'); if (!game.waiting(st.s).length && !game.over(st.s)) assert.ok(st.timer, 'stuck in ' + st.s.phase);
  };
  st.act = (seat, a) => { const before = JSON.stringify(st.s), r = game.action(st.s, seat, a, st.ctx); if (typeof r === 'string') assert.equal(JSON.stringify(st.s), before, 'a refusal changes nothing'); else assert.equal(r, undefined); check(); return r; };
  st.ok = (seat, a) => assert.equal(st.act(seat, a), undefined, JSON.stringify(a));
  st.no = (seat, a) => assert.equal(typeof st.act(seat, a), 'string', 'should be refused: ' + JSON.stringify(a));
  st.tick = () => { const t = st.timer; assert.ok(t, 'no timer in ' + st.s.phase); st.timer = null; game.timeout(st.s, t.name, st.ctx); check(); return t.ms; };
  st.until = (phase, step) => { let n = 0, ms = 0; while (st.s.phase !== phase || (step && st.s.step !== step)) { assert.ok(++n < 400, `never reached ${phase}, stuck in ${st.s.phase}`); ms += st.tick(); } return ms; };
  st.table = () => clone(game.table(st.s)); st.phone = (i) => clone(game.phone(st.s, i));
  st.piece = (id) => st.s.pieces.find((p) => p.id === id);
  st.bids = (b) => { st.until('bid'); const seller = st.piece(st.table().lot).seller; SEATS.forEach((i) => { if (i !== seller) st.ok(i, { type: 'bid', amount: b[i] || 0 }); }); };
  st.sell = (b, pick) => { st.bids(b); if (st.s.phase === 'tie') st.ok(st.piece(st.s.pieces.filter((p) => p.round === st.s.round)[st.s.turn].id).seller, { type: 'chooseBuyer', seat: pick });
    st.until(st.s.sale.unsold ? 'sold' : 'letter'); if (!st.s.sale.unsold) { st.ok(st.s.sale.buyer, { type: 'openLetter' }); st.tick(); } st.tick(); };
  st.insure = (l) => { st.until('insure'); l.forEach((x, i) => { if (x) st.ok(i, { type: 'insure', pieces: x }); }); };
  st.nominate = (l) => { st.until('nominate'); l.forEach((x, i) => st.ok(i, { type: 'nominate', piece: x })); };
  st.pull = (map) => { st.until('ropes'); Object.keys(map).forEach((i) => st.ok(Number(i), { type: 'pull', piece: map[i] })); };
  return st;
}
// The spec's scripted game: who sells what, and which are real.
function scripted() {
  const st = stage(3), lots = [[ANA, 12, 0], [BRUNO, 8, 1], [CARLA, 10, 0], [DEV, 6, 1], [BRUNO, 10, 0], [CARLA, 6, 0], [DEV, 12, 1], [ANA, 8, 1], [CARLA, 12, 0], [DEV, 8, 0], [ANA, 10, 1], [BRUNO, 6, 1]];
  lots.forEach(([seller, estimate, genuine], i) => Object.assign(st.piece('L' + (i + 1)), { seller, estimate, genuine: !!genuine }));
  return st;
}
function round1(st) {
  st.sell([0, 7, 5, 4]); st.sell([4, 0, 6, 6], DEV); st.sell([6, 5, 0, 0]); st.sell([5, 3, 4, 0]);
  assert.deepEqual(st.s.coins, [16, 19, 26, 19]);
  st.insure([['L3'], ['L1'], ['H2'], ['H3']]);
  st.until('nominate'); st.fix = ['L1', 'L3']; st.nominate(['L2', 'L2', 'L1', 'L3']);
  assert.deepEqual(st.s.pins, [{ piece: 'L2', count: 2 }, { piece: 'L1', count: 1 }, { piece: 'L3', count: 1 }]);
  assert.deepEqual(st.s.threat, ['L2', 'L1'], 'the piece with more nominations hangs on the left');
  st.until('question'); st.ok(BRUNO, { type: 'envelope', to: CARLA, amount: 2, note: 0 });
  st.pull({ [ANA]: 'L2', [CARLA]: 'L1' });
  st.until('wreckage', 'pay'); assert.deepEqual(st.table().items[0].payment, { to: 'pullers', each: 4, pullers: 1 });
  st.until('roundEnd'); return st;
}
function whole(atLastRopes = () => {}) {
  const st = round1(scripted()); assert.deepEqual(st.s.coins, [20, 29, 28, 19]);
  st.sell({ [CARLA]: 5 }); st.sell({ [BRUNO]: 3 }); st.sell({ [BRUNO]: 9 }); st.sell({ [DEV]: 6 });
  st.insure([['L3'], ['L7', 'L6'], ['L5'], ['L8', 'H3']]); st.nominate(['L7', 'L3', 'L7', 'L3']);
  assert.equal(st.s.tie, null); st.pull({ [CARLA]: 'L7', [DEV]: 'L7' }); st.until('roundEnd');
  assert.deepEqual(st.s.coins, [26, 32, 26, 20]);
  st.sell({ [ANA]: 8 }); st.sell({ [BRUNO]: 4 }); st.sell({ [BRUNO]: 7 }); st.sell({ [CARLA]: 4 });
  st.insure([['L9', 'L3'], ['L11'], ['L5'], ['H3']]); st.nominate(['L11', 'L9', 'L9', 'L11']);
  st.until('ropes'); atLastRopes(st); st.pull({ [CARLA]: 'L9', [DEV]: 'L11' }); st.until('roundEnd'); return st;
}

test('the spec\'s whole game, to the last coin', () => {
  const st = whole(); assert.deepEqual(st.s.coins, [35, 35, 30, 24]);
  st.until('results'); const t = st.table();
  assert.deepEqual(t.purses.map((p) => p.treasures), [10, 4, 10, 12]);
  assert.deepEqual(t.purses.map((p) => p.total), [45, 39, 40, 36]);
  assert.deepEqual(t.purses.map((p) => p.place), [1, 3, 2, 4]);
  const o = game.over(st.s); assert.deepEqual(o.winners, [ANA]); assert.match(o.detail, /45, 40, 39, 36/);
  assert.deepEqual(t.swindle, { piece: 'L9', seller: CARLA, buyer: ANA, price: 8, round: 3 });
  assert.deepEqual(t.disaster, { piece: 'L1', owner: BRUNO, amount: 12, round: 1 }, 'the earliest of three 12s');
  assert.deepEqual(t.envelopes, [{ round: 1, when: 'question', from: BRUNO, to: CARLA, amount: 2, note: 'Pull the other rope.' }]);
});

test('DEAL: estimates, forgeries, names and order over 10,000 games', () => {
  const fake = [0, 0, 0, 0]; const firsts = [0, 0, 0, 0];
  for (let g = 1; g <= 10000; g++) {
    const rng = makeRng({ s: g }), s = game.init({ rng, timer() {}, emit() {} }), lots = s.pieces.filter((p) => p.kind === 'lot');
    firsts[lots[0].seller]++;
    for (const r of [1, 2, 3]) {
      const l = lots.filter((p) => p.round === r);
      assert.deepEqual(l.map((p) => p.estimate).sort((a, b) => a - b), [6, 8, 10, 12]);
      assert.equal(l.filter((p) => !p.genuine).length, 2);
      assert.deepEqual(l.map((p) => p.seller), [0, 1, 2, 3].map((k) => (s.first + r - 1 + k) % 4));
      l.forEach((p) => { if (!p.genuine) fake[p.seller]++; });
    }
    SEATS.forEach((i) => assert.equal(new Set(lots.filter((p) => p.seller === i).map((p) => p.estimate)).size, 3));
    for (const k of ['base', 'material', 'extra', 'line', 'name']) assert.equal(new Set(lots.map((p) => p[k])).size, 12, k);
  }
  fake.forEach((n) => assert.ok(Math.abs(n / 60000 - 0.25) < 0.01)); firsts.forEach((n) => assert.ok(Math.abs(n / 10000 - 0.25) < 0.02));
});

test('PAYOUTS: every estimate, truth, policy and number of pullers', () => {
  for (const e of [4, 6, 8, 10, 12]) for (const genuine of [true, false]) for (const insured of [true, false]) for (const n of [1, 2, 3]) {
    const st = stage(5); st.until('ropes');
    const p = st.piece('L1'), other = st.piece('L2'); SEATS.forEach((i) => { st.piece('H' + i).owner = i; });
    Object.assign(p, { owner: 0, estimate: e, genuine, state: 'standing' }); Object.assign(other, { owner: n === 3 ? 0 : 1, state: 'standing' });
    st.s.policies = [insured ? ['L1'] : [], [], [], []]; st.s.threat = ['L1', 'L2']; st.s.locks = [null, null, null, null];
    const before = st.s.coins.slice(), votes = n === 3 ? { 1: 'L1', 2: 'L1', 3: 'L1' } : n === 2 ? { 2: 'L1', 3: 'L1' } : { 2: 'L1', 3: 'L2' };
    other.genuine = false; st.pull(votes); st.until('roundEnd');
    const want = [0, 0, 0, 0]; if (insured) want[0] = e; else if (genuine) Object.keys(votes).forEach((i) => { if (votes[i] === 'L1') want[i] = e / 2; });
    assert.deepEqual(st.s.coins.map((c, i) => c - before[i]), want, JSON.stringify({ e, genuine, insured, n }));
    assert.equal(p.state, 'smashed'); assert.equal(other.state, n === 1 ? 'smashed' : 'standing');
  }
});

test('ROPES: one owner of both pieces means one session, three voters and one fall', () => {
  for (const votes of [['L1', 'L1', 'H0'], ['L1', 'L1', 'L1'], ['H0', 'L1', 'H0']]) {
    const st = scripted(); st.sell({ 1: 5 }); st.piece('L1').owner = 0; [1, 2, 3].forEach(() => st.sell({}));
    st.insure([['H0'], ['H1'], ['H2'], ['H3']]); st.nominate(['L2', 'L1', 'L1', 'H0']); st.until('question');
    if (!st.s.threat.includes('H0')) { st.s.threat = ['L1', 'H0']; st.s.sessions = [{ owner: 0, pieces: ['L1', 'H0'] }]; }
    assert.equal(st.s.sessions.length, 1); st.ok(0, { type: 'rest' }); assert.equal(st.s.phase, 'ropes');
    assert.deepEqual(st.table().voters, [1, 2, 3]); assert.equal(st.phone(0).role, 'owner'); st.no(0, { type: 'pull', piece: 'L1' });
    const secret = st.phone(0).owned.find((p) => p.id === 'H0').insured; assert.equal(secret, true);
    votes.forEach((v, i) => st.ok(i + 1, { type: 'pull', piece: v })); st.until('roundEnd');
    const most = votes.filter((v) => v === 'L1').length > 1 ? 'L1' : 'H0';
    assert.deepEqual(st.table().last.fell.map((f) => f.piece), [most]);
    assert.equal(st.table().pieces.find((p) => p.id !== most && (p.id === 'L1' || p.id === 'H0')).insured, null, 'the other policy stays secret');
  }
});

test('NOMINATIONS: who hangs, and a fair candle', () => {
  const all = ['H0', 'H1', 'H2', 'H3', 'L1', 'L2', 'L3', 'L4'], rng = makeRng({ s: 99 }), d = (n) => game.drawThreat(n, all, rng);
  assert.equal(d(['L1', 'L1', 'L2', 'L2']).tie, null);
  for (let i = 0; i < 50; i++) { const x = d(['L1', 'L1', 'H3', 'L1']); assert.equal(x.tie, null); assert.deepEqual(x.threat, ['L1', 'H3']); }
  const one = { L2: 0, L4: 0 }, two = { H0: 0, L1: 0, L2: 0, L3: 0 }, left = { L1: 0, L2: 0 }; const N = 10000;
  for (let i = 0; i < N; i++) {
    const x = d(['L1', 'L2', 'L1', 'L4']); assert.equal(x.threat[0], 'L1'); assert.equal(x.tie.places, 1); one[x.threat[1]]++;
    const y = d(['H0', 'L1', 'L2', 'L3']); assert.equal(y.tie.places, 2); assert.notEqual(y.threat[0], y.threat[1]); y.threat.forEach((p) => two[p]++);
    left[d(['L1', 'L1', 'L2', 'L2']).threat[0]]++;
  }
  Object.values(one).concat(Object.values(two), Object.values(left)).forEach((n) => assert.ok(Math.abs(n / N - 0.5) < 0.02, String(n)));
  const same = d([null, 'L1', 'L1', 'L1']); assert.equal(same.threat[0], 'L1'); assert.notEqual(same.threat[1], 'L1');
  const st = scripted(); st.until('nominate'); st.no(0, { type: 'nominate', piece: 'H0' }); st.no(0, { type: 'nominate', piece: 'L5' }); st.no(0, { type: 'nominate', piece: ['H1'] });
  st.ok(0, { type: 'nominate', piece: 'H1' }); st.no(0, { type: 'nominate', piece: 'H2' }); assert.equal(st.phone(0).locked, 'H1');
});

test('INSURANCE: free and paid policies, and how long they last', () => {
  const st = scripted(); st.until('insure'); assert.equal(st.phone(0).allowed, 1);
  st.no(0, { type: 'insure', pieces: ['H0', 'L1'] }); st.no(0, { type: 'insure', pieces: [] }); st.no(0, { type: 'insure', pieces: ['H1'] }); st.no(0, { type: 'insure', pieces: 'H0' });
  st.insure([['H0'], ['H1'], ['H2'], ['H3']]); assert.deepEqual(st.s.coins, [20, 20, 20, 20]);
  assert.equal(st.phone(0).owned[0].insured, true); st.until('roundEnd'); assert.equal(st.phone(1).owned[0].insured, null, 'expired');
  st.until('insure'); assert.equal(st.phone(1).allowed, 2); const mine = st.phone(1).owned.map((p) => p.id);
  st.no(1, { type: 'insure', pieces: [mine[1], mine[1]] }); st.no(1, { type: 'insure', pieces: mine.slice(0, 3) });
  const c = st.s.coins[1]; st.ok(1, { type: 'insure', pieces: [mine[1], mine[0]] }); assert.equal(st.s.coins[1], c - 2, 'paid on signing');
  st.no(1, { type: 'envelope', to: 0, amount: c - 1, note: 0 });
  const m2 = st.phone(2).owned.map((p) => p.id); st.s.coins[3] += st.s.coins[2] - 5; st.s.ledger[3].push({ amount: st.s.coins[2] - 5 }); st.s.ledger[2].push({ amount: 5 - st.s.coins[2] }); st.s.coins[2] = 5; st.ok(2, { type: 'envelope', to: 3, amount: 4, note: 4 }); st.no(2, { type: 'insure', pieces: m2.slice(0, 2) }); st.ok(2, { type: 'insure', pieces: [m2[0]] });
  // a policy from round 1 does not pay in round 2
  const x = round1(scripted()); x.until('insure'); x.insure([['H0'], ['H1'], ['H2'], ['H3']]); x.nominate(['H1', 'L3', 'L3', 'H1']); const a = x.s.coins[0]; x.pull({ 2: 'L3', 3: 'L3' }); x.until('roundEnd');
  assert.equal(x.table().last.fell[0].insured, false); assert.equal(x.s.coins[0], a);
});

test('UNSOLD: three zeros, no letter, no coins, still a normal piece', () => {
  const st = scripted(); st.bids({}); assert.equal(st.s.phase, 'sold'); assert.equal(st.table().sale.unsold, true); st.tick();
  assert.equal(st.s.phase, 'pitch'); assert.equal(st.s.turn, 1); assert.deepEqual(st.s.coins, [20, 20, 20, 20]);
  const p = st.phone(0).owned.find((x) => x.id === 'L1'); assert.equal(p.unsold, true); assert.equal(p.truth, 'forgery'); assert.equal(p.unread, false); assert.equal(st.phone(0).sold.length, 0);
  st.until('nominate'); assert.ok(st.phone(2).targets.includes('L1'));
});

test('TIE: only the seller chooses, only among the tied; a sole highest bid needs no choice', () => {
  const st = scripted(); st.bids({ 1: 6, 2: 6, 3: 5 }); assert.equal(st.s.phase, 'tie');
  assert.deepEqual([st.table().tied, st.table().price, st.table().waiting], [[1, 2], 6, [0]]);
  st.no(1, { type: 'chooseBuyer', seat: 1 }); st.no(0, { type: 'chooseBuyer', seat: 3 }); st.no(0, { type: 'chooseBuyer', seat: '1' }); st.ok(0, { type: 'chooseBuyer', seat: 2 });
  assert.deepEqual(st.s.coins, [26, 20, 14, 20]); assert.equal(st.table().sale.tied, true);
});

test('FINAL TIES: more genuine pieces, then shared', () => {
  const st = whole(); st.until('awards', 'envelopes'); st.s.bank.insurance += 5; st.s.coins[CARLA] += 5; st.s.ledger[CARLA].push({ amount: 5 }); // Carla 45: L12 and H2, Ana 45: L4 and H0
  st.until('results'); assert.deepEqual(game.over(st.s).winners, [ANA, CARLA]); assert.deepEqual(st.table().purses.map((p) => p.place), [1, 3, 1, 4]);
  st.s.purses[CARLA].genuine = 3; assert.deepEqual(game.over(st.s).winners, [CARLA]); assert.equal(st.table().purses[ANA].place, 2);
});

test('ENVELOPES: limits, phases, and who hears of them', () => {
  const st = scripted(); st.no(0, { type: 'envelope', to: 1, amount: 1, note: 0 }); st.until('pitch');
  for (const bad of [{ to: 0 }, { to: 4 }, { to: '1' }, { amount: 21 }, { amount: -1 }, { amount: 1.5 }, { note: 6 }, { note: '__proto__' }]) st.no(0, { type: 'envelope', to: 1, amount: 1, note: 0, ...bad });
  const before = JSON.stringify([st.table(), st.phone(2), st.phone(3)]); st.events.length = 0;
  st.ok(0, { type: 'envelope', to: 1, amount: 5, note: 1 }); st.ok(0, { type: 'envelope', to: 1, amount: 0, note: 5 });
  assert.equal(JSON.stringify([st.table(), st.phone(2), st.phone(3)]), before, 'nobody else can tell');
  st.events.forEach((e) => { assert.equal(e.name, 'envelope'); assert.deepEqual(Object.keys(e.data), ['wait']); assert.ok(e.data.wait >= 3000 && e.data.wait <= 8000); });
  assert.deepEqual(st.s.coins, [15, 25, 20, 20]); assert.equal(st.phone(1).envelopes.received[0].note, 'Smash mine. Trust me.');
  st.ok(0, { type: 'envelope', to: 2, amount: 0, note: 0 }); st.no(0, { type: 'envelope', to: 2, amount: 0, note: 0 }); assert.equal(st.phone(0).envelopes.left, 0);
  st.until('bid'); st.no(1, { type: 'envelope', to: 2, amount: 0, note: 0 }); st.until('roundEnd'); assert.equal(st.table().last.envelopes, 3); st.until('pitch'); assert.equal(st.phone(0).envelopes.left, 3);
});

test('LAST CALL: nobody can choose the winner with a purse after the last fall', () => {
  const gift = (to, amount) => ({ type: 'envelope', to, amount, note: 4 }), last = 'Last round: no envelopes once the ropes are pulled.', gone = 'The last ropes are pulled. No more envelopes.';
  // Dev is last (24 + 12 = 36). His 24 coins would lift Carla from 30 + 10 = 40 to 64, past Ana's 35 + 10 = 45.
  const st = whole(); assert.equal(st.s.round, 3); assert.equal(st.s.phase, 'roundEnd');
  SEATS.forEach((i) => { assert.ok(!st.phone(i).can.includes('envelope')); assert.equal(st.phone(i).envelopes.open, false); assert.equal(st.phone(i).envelopes.lastCall, gone); });
  assert.equal(st.act(DEV, gift(CARLA, 24)), 'Too late. Your coins are safe.'); st.no(DEV, gift(CARLA, 0)); assert.equal(st.table().lastCall, gone);
  while (st.s.phase !== 'results') { st.no(DEV, gift(CARLA, 1)); st.tick(); }
  assert.deepEqual(st.table().purses.map((p) => p.total), [45, 39, 40, 36]); assert.deepEqual(game.over(st.s).winners, [ANA]);
  // Before the last fall a bribe still works: 3 coins from Dev make it Carla 43 and Dev 33.
  const x = whole((g) => { assert.equal(g.table().lastCall, last); assert.equal(g.phone(DEV).envelopes.lastCall, last); g.ok(DEV, gift(CARLA, 3)); });
  assert.deepEqual(x.s.coins, [35, 35, 33, 21]); x.until('results'); assert.deepEqual(x.table().purses.map((p) => p.total), [45, 39, 43, 33]);
  // Debts of rounds 1 and 2 can still be paid at the end of the round: Bruno 29 - 3, Ana 20 + 3.
  const y = round1(scripted()); assert.equal(y.table().lastCall, null); assert.equal(y.phone(BRUNO).envelopes.open, true); y.ok(BRUNO, gift(ANA, 3)); assert.deepEqual(y.s.coins, [23, 26, 28, 19]);
});

test('TIMERS: a gentle timer forces nothing until Carry on, by hand or by itself', () => {
  for (const byHand of [true, false]) {
    const st = scripted(); st.until('bid'); st.ok(1, { type: 'bid', amount: 4 }); assert.equal(st.timer.ms, GENTLE.bid);
    assert.equal(st.act(-1, { type: 'carryOn' }) == null, false); st.tick(); assert.equal(st.s.patience, 1); assert.deepEqual(st.events.at(-1), { name: 'gutter', data: { seats: [2, 3] } });
    assert.equal(st.timer.ms, TIME.late); st.no(-1, { type: 'carryOn' }); st.tick(); assert.equal(st.s.patience, 2); assert.equal(st.timer.ms, 20000); assert.equal(st.s.phase, 'bid'); assert.deepEqual(st.table().waiting, [2, 3]);
    if (byHand) st.ok(-1, { type: 'carryOn' }); else st.tick();
    assert.equal(st.s.phase, 'sold'); assert.equal(st.table().sale.buyer, 1); assert.equal(st.table().sale.price, 4);
    st.tick(); assert.equal(st.s.step, 'sealed'); assert.equal(st.phone(1).owned.find((p) => p.id === 'L1').truth, null); st.tick(); st.tick(); st.tick();
    assert.equal(st.s.phase, 'pitch'); assert.equal(st.phone(1).owned.find((p) => p.id === 'L1').truth, 'forgery', 'readable later under Pieces');
  }
  const st = stage(8); st.until('results'); // everybody asleep for the whole game
  assert.ok(st.s.pieces.filter((p) => p.kind === 'lot').every((p) => p.unsold)); assert.equal(st.s.history.length, 3); assert.equal(st.s.bank.premiums, 0);
});

test('LETTER: exactly 4 seconds, only for the buyer, the same for everybody else', () => {
  const runs = [true, false].map((genuine) => { const st = scripted(); st.piece('L1').genuine = genuine; st.bids({ 1: 7 }); st.until('letter'); const log = [];
    const snap = () => log.push(JSON.stringify([st.table(), st.phone(2), st.phone(3)])); snap(); st.no(0, { type: 'openLetter' }); st.ok(1, { type: 'openLetter' }); snap();
    assert.equal(st.phone(1).letter.truth, genuine ? 'genuine' : 'forgery'); assert.equal(st.tick(), 4000); snap(); assert.equal(st.phone(1).letter.truth, null); assert.equal(st.tick(), 2000); snap();
    return JSON.stringify([log, st.events]); });
  assert.equal(runs[0], runs[1]);
});

test('ACTIONS: nonsense is refused, first lock counts', () => {
  const st = scripted(); st.until('bid');
  for (const a of [{}, { type: 'x' }, { type: 'constructor' }, { type: '__proto__' }, { type: 'bid' }, { type: 'bid', amount: '3' }, { type: 'bid', amount: 21 }, { type: 'bid', amount: -1 }, { type: 'bid', amount: NaN }, { type: 'pull', piece: 'L1' }, { type: 'rest' }]) st.no(1, a);
  st.no(0, { type: 'bid', amount: 1 }); st.no(-1, { type: 'bid', amount: 1 }); st.no(7, { type: 'bid', amount: 1 });
  st.ok(1, { type: 'bid', amount: 0 }); assert.equal(st.phone(1).locked, 0); assert.equal(st.act(1, { type: 'bid', amount: 9 }), 'That is already sealed.');
  st.until('ropes'); const v = st.table().voters[0]; st.no(v, { type: 'pull', piece: 'L9' }); st.no(v, { type: 'pull', piece: 'length' });
});

test('RELOAD: saving and restoring in the middle of the fall and wreckage pays once', () => {
  const run = (reload) => { let now = 0, h = null; const clock = { now: () => now, set: (fn, ms) => (h = { fn, at: now + ms }), clear: (x) => { if (h === x) h = null; } };
    const players = SEATS.map((seat) => ({ seat, name: 'P' + seat, color: '#000', shape: 'circle' })), rng = makeRng({ s: 4 });
    let s = new Session({ game, slug: 'x', players, seed: 77, clock }), n = 0;
    while (!s.result && ++n < 3000) { const t = s.tableView(); if (reload && ['fall', 'wreckage', 'letter', 'draw', 'valuation'].includes(t.phase)) { const saved = clone(s.save()); s.dispose(); h = null; s = new Session({ game, slug: 'x', players, saved, clock }); s.resume(); assert.deepEqual(s.tableView(), t); }
      if (t.waiting.length) assert.equal(s.act(t.waiting[0], game.bot(s.phoneView(t.waiting[0]), t.waiting[0], rng)), null); else { const x = h; h = null; now = x.at; x.fn(); } }
    return s.tableView(); };
  assert.deepEqual(run(true), run(false));
});

// ---------- secrecy ----------
// Change something seat `who` may know but the others may not. Table and the other phones must not notice.
function hides(st, allowedSeats, change, label) {
  const see = (f) => JSON.stringify(f), views = () => [see(game.table(st.s)), ...SEATS.map((i) => (allowedSeats.includes(i) ? null : see(game.phone(st.s, i))))];
  if (st.now !== st.s.phase + st.steps) { st.now = st.s.phase + st.steps; st.json = JSON.stringify(st.s); st.base = [see(game.table(st.s)), ...SEATS.map((i) => see(game.phone(st.s, i)))]; }
  const real = st.s; st.s = JSON.parse(st.json); change(st.s);
  assert.notEqual(JSON.stringify(st.s), st.json, label + ': nothing was changed');
  views().forEach((v, i) => { if (v !== null) assert.equal(v, st.base[i], `${label} leaks in ${real.phase}/${real.step} to view ${i - 1}`); }); st.s = real;
}
test('SECRECY: in every step of 24 games, hidden facts change nothing for those who may not know', () => {
  const seenPhases = new Set();
  for (let g = 1; g <= 24; g++) {
    const st = stage(g), rng = makeRng({ s: g }); let n = 0;
    while (!game.over(st.s)) {
      assert.ok(++n < 1000); st.steps = n; const s = st.s, t = st.table(); seenPhases.add(s.phase);
      const open = ['purses', 'results'].includes(s.phase);
      for (const p of rng.shuffle(s.pieces)) if (!p.open.truth && p.kind === 'lot') {
        const pub = t.pieces.find((x) => x.id === p.id); assert.ok(!pub || (pub.truth === null && pub.insured === null && pub.collapse === null));
        if (s.phase !== 'awards' && !open && rng.chance(0.4)) hides(st, [p.seller, p.owner], (x) => { const q = x.pieces.find((y) => y.id === p.id); q.genuine = !q.genuine; q.collapse = 'other'; q.line = 'other'; }, 'truth of ' + p.id);
      }
      if (!open) SEATS.forEach((i) => {
        hides(st, [i], (x) => { x.coins[i] += 5; x.ledger[i].push({ round: 1, why: 'received', amount: 5, piece: null, seat: 0 }); }, 'coins');
        if (s.signed[i]) hides(st, [i], (x) => { x.policies[i] = x.policies[i].length ? [] : ['H' + i]; }, 'policy');
        if (s.locks[i] != null) hides(st, [i], (x) => { x.locks[i] = 'secret'; }, 'locked choice');
        if (s.phase === 'fall' || s.phase === 'wreckage' || s.phase === 'roundEnd') hides(st, s.phase === 'roundEnd' ? [i] : [], (x) => { x.pulledBy[i] = 'secret'; }, 'who pulled'); // your own pull, on your own phone, at roundEnd only
      });
      if (s.phase !== 'awards' && !open && s.envelopes.length) { const e = s.envelopes.at(-1); hides(st, [e.from, e.to], (x) => { Object.assign(x.envelopes.at(-1), { amount: 99, note: 'other' }); }, 'envelope'); }
      if (s.phase === 'fall') { assert.ok(!t.pieces.some((p) => p.state === 'smashed' && p.round === s.round && s.step !== 'crash' && s.falling.includes(p.id))); hides(st, SEATS, (x) => { x.policies = [[], [], [], [], 1]; }, 'policies'); }
      const w = game.waiting(s); if (!w.length) st.tick(); else { const i = rng.pick(w); st.ok(i, game.bot(st.phone(i), i, rng)); }
    }
  }
  assert.equal(seenPhases.size, 18, [...seenPhases].join());
});

test('SECRECY: the Mac hears the same events whatever is hidden, until the reveal', () => {
  // two evenings that differ only in one seat's secret choice at a time
  const evening = (secret) => { const st = scripted(); if (secret.truth) { st.piece('L1').genuine = true; st.piece('L2').genuine = false; }
    st.sell({ 1: 7, 2: secret.bid || 1 }); st.sell({}); st.sell({}); st.sell({}); st.insure([['H0'], [secret.policy || 'H1'], ['H2'], ['H3']]); st.nominate(['L2', 'L3', 'L2', 'L3']);
    st.until('ropes'); st.s.threat = ['L1', 'L2'].map((x) => (x === 'L2' ? 'H0' : x)); const v = st.table().voters; st.pull(Object.fromEntries(v.map((i, k) => [i, ['L1', 'H0'][secret.swap ? 1 - k : k]]))); st.until('fall', 'crash');
    return JSON.stringify([st.events, st.table()]); };
  const plain = evening({}); for (const s of [{ truth: true }, { bid: 5 }, { policy: 'L1' }, { swap: true }]) assert.equal(evening(s), plain, JSON.stringify(s));
});

test('who knows what: seller and owner see the truth, voters only what they sold', () => {
  const st = round1(scripted()); assert.equal(st.phone(ANA).sold[0].truth, 'forgery'); assert.equal(st.phone(DEV).pieces.find((p) => p.id === 'L3').truth, null);
  assert.equal(st.phone(CARLA).sold[0].truth, 'forgery'); assert.equal(st.phone(CARLA).sold[0].insured, null, 'the seller never learns of the policy');
  const x = scripted(); x.sell({ 1: 7 }); x.sell({ 3: 6 }); x.sell({ 0: 6 }); x.sell({ 0: 5 }); x.insure([['L3'], ['L1'], ['H2'], ['H3']]); x.nominate(['L2', 'L1', 'L1', 'L1'].map((p, i) => (i === 1 ? 'L2' : p))); x.until('ropes');
  assert.deepEqual(x.phone(ANA).ropes.map((r) => [r.piece, r.truth, r.pays]).sort(), [['L1', 'forgery', 6], ['L2', null, 4]]); assert.deepEqual(x.phone(CARLA).ropes.map((r) => r.truth), [null, null]);
  assert.match(x.phone(BRUNO).owned.find((p) => p.id === 'L1').consequence, /You want it smashed\. Beg them not to\./);
});

test('suggested questions: no repeats in a session, no excuse twice in a game, none that cannot fit', () => {
  for (let g = 1; g <= 60; g++) { const st = stage(g), excuses = []; let last = '';
    while (st.s.phase !== 'results') { if (st.s.phase === 'question' && last !== st.s.round + '-' + st.s.session) { last = st.s.round + '-' + st.s.session; const q = st.s.questions.filter(Boolean); assert.equal(new Set(q).size, 3); assert.equal(st.s.questions[st.s.sessions[st.s.session].owner], null); excuses.push(st.s.excuse); assert.ok(!/paid good money|sold it to me/.test(st.s.excuse), 'nothing was ever bought here'); } st.tick(); }
    assert.equal(new Set(excuses).size, excuses.length); }
});

// ---------- added by the final review ----------
test('TWO ROUNDS BY HAND: ties, an unsold lot, one owner of both pieces, then two pullers on one rope', () => {
  const st = scripted(), coins = (want, why) => assert.deepEqual(st.s.coins, want, why);
  st.sell({ 2: 6, 3: 5 }); coins([26, 20, 14, 20], 'Carla pays Ana 6');
  st.sell({ 0: 3, 2: 3, 3: 2 }, CARLA); coins([26, 23, 11, 20], 'a tie at 3, Bruno picks Carla');
  st.sell({}); coins([26, 23, 11, 20], 'nobody wants Carla\'s 10'); assert.equal(st.piece('L3').owner, CARLA);
  st.sell({ 0: 4, 1: 1, 2: 4 }, CARLA); coins([26, 23, 7, 24], 'a tie at 4, Dev picks Carla');
  st.insure([['H0'], ['H1'], ['L1'], ['H3']]); st.until('nominate'); st.fix = ['L1', 'H0']; st.nominate(['L1', 'L2', 'H0', 'L2']);
  assert.deepEqual(st.s.threat, ['L2', 'L1']); st.until('question'); assert.deepEqual(st.table().session, { index: 0, of: 1, owner: CARLA, pieces: ['L2', 'L1'] }); assert.equal(st.timer.ms, TIME.questionBoth);
  assert.deepEqual(st.phone(CARLA).envelopes.notes.slice(6), ['Smash the ' + st.piece('L2').short + '.', 'Smash the ' + st.piece('L1').short + '.']);
  st.ok(CARLA, { type: 'envelope', to: DEV, amount: 3, note: 7 }); assert.equal(st.phone(DEV).envelopes.received[0].note, 'Smash the ' + st.piece('L1').short + '.');
  st.pull({ [ANA]: 'L2', [BRUNO]: 'L1', [DEV]: 'L1' }); st.until('roundEnd');
  coins([26, 23, 16, 27], '7 - 3 + 12 for Carla, 24 + 3 for Dev, no rope pays'); assert.equal(st.piece('L2').state, 'standing'); assert.equal(st.piece('L1').state, 'smashed');
  st.sell({ 0: 5, 2: 2, 3: 4 }); coins([21, 28, 16, 27]); st.sell({ 1: 2, 3: 1 }); coins([21, 26, 18, 27]);
  st.sell({ 0: 7, 1: 6, 2: 7 }, ANA); coins([14, 26, 18, 34]); st.sell({ 1: 3, 2: 1, 3: 5 }); coins([19, 26, 18, 29]);
  st.insure([['L7', 'L5'], ['L6'], ['L2', 'L4'], ['H3']]); coins([17, 26, 16, 29], 'two second policies');
  st.nominate(['L8', 'L8', 'L8', 'L2']); assert.equal(st.s.tie, null); assert.deepEqual(st.s.threat, ['L8', 'L2']);
  st.until('ropes'); assert.deepEqual(st.table().voters, [ANA, BRUNO]); st.pull({ [ANA]: 'L8', [BRUNO]: 'L8' }); st.until('roundEnd');
  coins([21, 30, 16, 29], 'an 8, genuine and uninsured: 4 for each of the two pullers, nothing for Dev');
  assert.deepEqual(st.s.bank, { insurance: 12, ropes: 8, premiums: 4 }); assert.equal(st.piece('L2').open.insured, null, 'Carla\'s policy on the 8 stays secret');
});

test('NOTES: the two plain ones exist only while two pieces hang', () => {
  const st = scripted(), send = (note) => ({ type: 'envelope', to: 1, amount: 0, note });
  for (const phase of ['pitch', 'insure', 'nominate']) { st.until(phase); assert.equal(st.phone(0).envelopes.notes.length, 6); st.no(0, send(6)); }
  for (const phase of ['question', 'ropes']) { st.until(phase); const n = st.phone(0).envelopes.notes; assert.equal(n.length, 8); st.s.threat.forEach((id, i) => assert.equal(n[6 + i], `Smash the ${st.piece(id).short}.`)); st.no(0, send(8)); st.ok(0, send(6)); }
  st.until('roundEnd'); assert.equal(st.phone(0).envelopes.notes.length, 6); st.no(0, send(7));
});

test('QUESTIONS: the accused must take at least ten seconds of them', () => {
  const st = scripted(); st.until('question'); const all = st.s.sessions.length > 1 ? TIME.question : TIME.questionBoth, owner = st.table().session.owner, before = st.s.session;
  assert.equal(st.phone(owner).restWhen, all - 10000); st.left = all; assert.match(st.act(owner, { type: 'rest' }), /Not yet/); st.left = all - 9900; st.no(owner, { type: 'rest' });
  st.left = all - 10000; st.no((owner + 1) % 4, { type: 'rest' }); st.ok(owner, { type: 'rest' }); assert.ok(st.s.phase === 'ropes' || st.s.session === before + 1);
});

test('A ROBOT ON TRIAL: its session is over as soon as a person could have ended it', () => {
  const people = SEATS.map((seat) => ({ seat, bot: false })), dur = (bots) => { const st = scripted(); st.until('nominate'); st.nominate(SEATS.map((i) => st.phone(i).targets[0])); st.until('draw', 'placed'); const owner = st.piece(st.s.threat[0]).owner;
    st.ctx.players = people.map((p) => ({ ...p, bot: bots(p.seat, owner) })); st.until('question'); return [st.timer.ms, st.phone(owner).restWhen]; };
  assert.deepEqual(dur((i, owner) => i === owner), [10000, 0]); const [ms, when] = dur((i, owner) => i !== owner); assert.ok(ms >= 30000); assert.equal(when, ms - 10000);
});

test('NEXT: the second half of a double click does not skip the next scene', () => {
  const st = scripted(), next = { type: 'next' }; st.left = TIME.intro - 2000; st.ok(-1, next); assert.equal(st.s.phase, 'deal');
  st.left = TIME.deal; assert.equal(st.act(-1, next), 'One click is enough.'); st.left = TIME.deal - 900; st.no(-1, next); assert.equal(st.s.phase, 'deal'); st.left = TIME.deal - 1000; st.ok(-1, next); assert.equal(st.s.phase, 'pitch');
  st.left = 1; st.until('awards'); st.left = st.timer.ms; st.no(-1, next); st.left = st.timer.ms - 1000; st.ok(-1, next); assert.equal(st.s.step, 'disaster');
  st.left = st.timer.ms - 1000; st.ok(-1, next); assert.equal(st.s.step, 'envelopes'); st.left = st.timer.ms; st.no(-1, next);
});

test('ENVELOPES: at most 5 coins a round, so no loser can hand over a purse', () => {
  const gift = (to, amount) => ({ type: 'envelope', to, amount, note: 4 }), room = (st, i) => st.phone(i).envelopes.room;
  const st = scripted(); st.until('pitch'); assert.equal(room(st, 0), 5); assert.equal(st.act(0, gift(1, 6)), 'Your envelopes can hold only 5 more this round.'); st.ok(0, gift(1, 3)); assert.equal(room(st, 0), 2); assert.equal(room(st, 1), 5);
  st.no(0, gift(2, 3)); st.ok(0, gift(2, 2)); assert.equal(st.act(0, gift(3, 1)), 'You have sent 5 coins this round. Empty envelopes only.'); st.ok(0, gift(3, 0)); assert.deepEqual(st.s.coins, [15, 23, 22, 20]);
  st.until('roundEnd'); assert.equal(room(st, 0), 0, 'paying a debt belongs to the same round'); st.until('pitch'); assert.equal(room(st, 0), 5);
  // Just before the last ropes: Dev's whole purse would have made Carla the winner, 5 coins do not make it a present of 24.
  whole((g) => { g.no(DEV, gift(CARLA, 24)); g.ok(DEV, gift(CARLA, 5)); g.no(DEV, gift(CARLA, 1)); });
});

test('WORDS: rules, table and phone say what game.js does', () => {
  const fs = require('fs'), read = (n) => fs.readFileSync(__dirname + '/' + n, 'utf8'), how = JSON.parse(read('meta.json')).howToPlay, phone = read('phone.js'), table = read('table.js');
  assert.ok(how.length <= 7); assert.match(how.at(-1), new RegExp(`at most ${C.ENVELOPE_COINS} coins a round`)); assert.match(how.at(-1), /until the last ropes are pulled/);
  assert.match(how[3], new RegExp(`from round 2, a second costs ${C.SECOND_POLICY_COST} coins`)); assert.deepEqual(C.POLICIES, [0, 1, 2, 2]); assert.match(how[5], /Two who split bring down both; three smash only the most pulled/);
  assert.match(phone, /V\.envelopes\.left && V\.envelopes\.room && V\.coins\) \? 'Look calm\.'/, 'no bribe is promised to somebody who cannot send a coin');
  assert.match(phone, /V\.envelopes\.room/); assert.match(phone, /V\.session \? V\.session\.index/, 'the second accused must see that it is their turn, not an open sheet'); assert.match(phone, /V\.single \? 'it falls, is '/, 'with three voters a pull may not fall'); assert.match(phone, /Scroll down to see everybody/);
  assert.match(table, /v\.lastCall && \['nominate', 'question', 'ropes'\]/, 'the last call comes before the bribing starts'); assert.match(table, /too, but later\.` : `\$\{p\.name\}, round/, 'a second disaster of the same size is named');
});

test('HEADLINES: what they say about the winner is true', () => {
  for (let g = 1; g <= 150; g++) {
    const st = stage(g), rng = makeRng({ s: g + 500 }); while (!game.over(st.s)) { const w = game.waiting(st.s); if (!w.length) st.tick(); else { const i = rng.pick(w); st.ok(i, game.bot(st.phone(i), i, rng)); } }
    const { headline, winners: [w] } = game.over(st.s), paid = SEATS.map((i) => sum(st.s.ledger[i].filter((x) => x.why === 'insurance').map((x) => x.amount))), t = st.s.purses.map((r) => r.treasures);
    if (headline === 'A most profitable disaster') { assert.equal(paid[w], Math.max(...paid)); assert.equal(st.s.awards.disaster.owner, w); }
    if (headline === 'Saved by the insurers') assert.ok(paid[w] >= 18); if (/finest/.test(headline)) assert.equal(t[w], Math.max(...t));
  }
});

test('SECRECY: a refusal says the same whatever is hidden from the one who asks', () => {
  const st = round1(scripted()); st.sell({ 2: 5 }); st.sell({ 1: 3 }); st.sell({ 1: 9 }); st.sell({ 3: 6 }); let asked = 0;
  const probes = (seat) => [...st.s.pieces.map((p) => p.id), 'L99'].flatMap((id) => [{ type: 'nominate', piece: id }, { type: 'insure', pieces: [id] }, { type: 'pull', piece: id }]).concat([{ type: 'openLetter' }, { type: 'chooseBuyer', seat: (seat + 1) % 4 }, { type: 'bid', amount: 21 }, { type: 'bid', amount: 1 }, { type: 'rest' }]);
  const say = (state, seat) => probes(seat).map((a) => { const c = clone(state), r = game.action(c, seat, a, { ...st.ctx, emit() {}, timer() {}, rng: makeRng({ s: 1 }) }); asked++; return typeof r === 'string' ? r : 'accepted'; });
  for (const phase of ['insure', 'nominate', 'question', 'ropes', 'roundEnd', 'pitch', 'bid']) {
    st.until(phase); if (phase === 'bid') { const v = st.table().bidders; st.ok(v[0], { type: 'bid', amount: 2 }); }
    SEATS.forEach((me) => { const other = clone(st.s);
      other.pieces.forEach((p) => { if (!p.open.truth && p.seller !== me && p.owner !== me) { p.genuine = !p.genuine; p.collapse = 'other'; p.line = 'other'; } });
      SEATS.forEach((i) => { if (i === me) return; other.coins[i] += 7; other.policies[i] = []; if (typeof other.locks[i] === 'number') other.locks[i] += 1; });
      other.excuse = 'other';
      assert.deepEqual(say(other, me), say(st.s, me), `${phase}, seat ${me}`); });
  }
  assert.ok(asked > 1000);
});

test('SECRECY: scripts, sales lines and lots to come stay on the phone they belong to', () => {
  for (let g = 1; g <= 6; g++) { const st = stage(g), rng = makeRng({ s: g + 40 }); let n = 0;
    while (!game.over(st.s)) { const t = JSON.stringify([st.table(), st.events]), v = SEATS.map((i) => JSON.stringify(st.phone(i))); n++; st.events.length = 0;
      for (const p of st.s.pieces) { if (p.round > st.s.round) [t, ...v].forEach((x) => assert.ok(!x.includes(p.name), 'a lot of a later round'));
        if (p.line) { assert.ok(!t.includes(p.line)); v.forEach((x, i) => assert.ok(i === p.seller || !x.includes(p.line), 'sales line')); } }
      if (st.s.phase === 'question') { const owner = st.table().session.owner; assert.ok(!t.includes(st.s.excuse)); v.forEach((x, i) => { assert.equal(x.includes(JSON.stringify(st.s.excuse)), i === owner, 'excuse'); SEATS.forEach((j) => { if (j !== i && st.s.questions[j]) assert.ok(!x.includes(JSON.stringify(st.s.questions[j])), 'suggested question'); }); }); }
      const w = game.waiting(st.s); if (!w.length) st.tick(); else { const i = rng.pick(w); st.ok(i, game.bot(st.phone(i), i, rng)); } }
    assert.ok(n > 60); }
});

test('NEVER STUCK: nobody ready, one phone gone, everybody ready early, empty purses', () => {
  for (const gone of [[], [0], [1, 3], SEATS]) for (let g = 1; g <= 4; g++) { const st = stage(g), rng = makeRng({ s: g }); let n = 0;
    while (!game.over(st.s)) { assert.ok(++n < 900, 'stuck in ' + st.s.phase); const t = st.table(), i = t.waiting.find((x) => !gone.includes(x));
      if (i != null) { const r = st.act(i, game.bot(st.phone(i), i, rng)); assert.equal(r, undefined); continue; }
      const early = SEATS.find((x) => !gone.includes(x) && st.phone(x).can.some((a) => ['ready', 'donePitch', 'rest'].includes(a)));
      if (early != null) st.ok(early, { type: st.phone(early).can.find((a) => ['ready', 'donePitch', 'rest'].includes(a)) }); else st.tick(); } }
  const p = scripted(); p.sell({ 1: 20 }); assert.equal(p.s.coins[BRUNO], 0); p.sell({}); p.until('bid'); assert.ok(p.table().waiting.includes(BRUNO), 'an empty purse still gets the bid screen');
  p.no(BRUNO, { type: 'bid', amount: 1 }); p.ok(BRUNO, { type: 'bid', amount: 0 }); p.until('results');
});

// ---------- balance ----------
test('BALANCE: four temperaments, rotated seats, and somebody who never bids', () => {
  const N = Number(process.env.BALANCE) || 1500, full = N >= 5000, slack = full ? 0 : 0.03;
  const evening = (seed, styles) => { const rng = makeRng({ s: seed * 7919 + 5 }); let t = null, s; const seen = [];
    const ctx = { rng, timer: (m, n) => { t = n; }, clearTimer() {}, timeLeft: () => 1, emit: (n) => { if (n === 'ropes') s.threat.forEach((id) => { const p = s.pieces.find((q) => q.id === id); seen.push({ p, insured: s.policies[p.owner].includes(id) }); }); } };
    s = game.init(ctx); while (!game.over(s)) { const w = game.waiting(s); if (!w.length) { game.timeout(s, t, ctx); continue; } const i = rng.pick(w), y = styles[i];
      game.action(s, i, y === 'zero' && s.phase === 'bid' ? { type: 'bid', amount: 0 } : game.bot(game.phone(s, i), i, rng, y === 'zero' ? 'cautious' : y), ctx); }
    return { s, seen, win: game.over(s).winners }; };
  const orders = []; for (const a of SEATS) for (const b of SEATS) for (const c of SEATS) if (a !== b && b !== c && a !== c) orders.push([a, b, c, 6 - a - b - c]); // every seating, so no style always follows the same neighbour
  const run = (base) => { const share = {}; let threat = [], sold = 0; for (let k = 0; k < N; k++) { const y = orders[k % 24].map((i) => base[i]), o = evening(k + 1, y); o.win.forEach((i) => { share[y[i]] = (share[y[i]] || 0) + 1 / o.win.length / N; }); threat = threat.concat(o.seen); sold += o.s.pieces.filter((p) => p.price).length; }
    return { share, sold: sold / N / 12, part: (f) => threat.filter(f).length / threat.length }; };
  const within = (x, lo, hi, what) => assert.ok(x >= lo - slack && x <= hi + slack, `${what}: ${(100 * x).toFixed(1)}%`);
  const a = run(['cautious', 'schemer', 'hoarder', 'random']); ['cautious', 'schemer', 'hoarder'].forEach((y) => within(a.share[y], 0.18, 0.35, y));
  within(a.part((x) => !x.p.genuine && x.insured), 0.15, 0.35, 'insured forgeries'); within(a.part((x) => x.p.genuine && !x.insured), 0.15, 0.35, 'genuine and uninsured'); within(a.part((x) => x.p.kind === 'heirloom'), 0, 0.4, 'heirlooms'); within(a.sold, 0.85, 1, 'lots sold');
  const z = run(['zero', 'cautious', 'schemer', 'hoarder']); within(z.share.zero, 0, 0.3, 'never bidding');
  if (full) console.log(JSON.stringify([a.share, a.sold, z.share]));
});
