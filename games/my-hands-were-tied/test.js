'use strict';
// node --test games/my-hands-were-tied/test.js      (BALANCE=20000 runs the full balance test from the spec)
const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game.js');
const meta = require('./meta.json');
const { makeRng, clone } = require('../../lib/session');
const { C, ISSUES, SLIPS } = game;
const SEATS = [0, 1, 2, 3], [Ana, Ben, Cal, Dee] = SEATS;
const PLAYERS = ['Ana', 'Ben', 'Cal', 'Dee'].map((name, seat) => ({ seat, name, color: '#000', shape: 'circle' }));
const FINAL = ['purses', 'statue'];

// ---------- a hand-cranked stage ----------
function stage(seed = 1, saved = null) {
  const st = { events: [], timer: null }, rng = makeRng({ s: seed });
  st.ctx = { players: PLAYERS, rng, timer: (ms, name) => { assert.ok(ms > 0); st.timer = { ms, name }; }, clearTimer: () => { st.timer = null; }, timeLeft: () => 0, emit: (name, data) => st.events.push(clone({ name, data: data === undefined ? null : data })) };
  if (saved) { st.s = clone(saved); st.timer = { ms: 1, name: 'x' }; } else st.s = game.init(st.ctx);
  st.act = (seat, a) => { const before = JSON.stringify(st.s), r = game.action(st.s, seat, a, st.ctx); if (typeof r === 'string') assert.equal(JSON.stringify(st.s), before, 'a refusal must not change anything'); return r; };
  st.ok = (seat, a) => { const r = st.act(seat, a); assert.ok(typeof r !== 'string', `${r} for ${JSON.stringify(a)}`); };
  st.no = (seat, a) => assert.equal(typeof st.act(seat, a), 'string', 'should be refused: ' + JSON.stringify(a));
  st.tick = () => { const t = st.timer; assert.ok(t, 'no timer in ' + st.s.phase); st.timer = null; game.timeout(st.s, t.name, st.ctx); return t.ms; };
  st.until = (phase, step) => { let k = 0; while (st.s.phase !== phase || (step !== undefined && st.s.step !== step)) { assert.ok(++k < 300, `never reached ${phase} ${step}, stuck in ${st.s.phase}`); st.tick(); } };
  st.table = () => clone(game.table(st.s)); st.phone = (i) => clone(game.phone(st.s, i));
  st.purses = () => SEATS.map((i) => st.phone(i).purse); st.hearts = () => st.table().players.map((p) => p.hearts);
  return st;
}
const sides = (t) => t.split(' ').map((x) => ({ side: 'AB'.indexOf(x[0]), value: Number(x[1]) }));
const ab = (t) => t.split(' ').map((x) => 'AB'.indexOf(x));
const spec = (o, f) => { const old = { ...C }; Object.assign(C, o); try { return f(); } finally { Object.assign(C, old); } };
// One scripted term. `inquire[i]` lists who inquires on issue i.
function term(st, o) {
  st.until('termOpen'); st.s.interests[st.s.term - 1] = o.interests.map(sides);
  st.until('manifesto');
  o.promises.forEach((p, i) => { if (p) st.ok(i, { type: 'manifesto', sides: ab(p) }); });
  st.until('hustings'); if (o.hustings) o.hustings(st);
  st.until('vote'); (o.votes || []).forEach((v, i) => { if (v != null) st.ok(i, { type: 'vote', for: v }); });
  st.until('count', 'winner'); const totals = st.table().count.totals.map((t) => t.total);
  if (o.totals) assert.deepEqual(totals, o.totals);
  assert.equal(st.s.mayor, o.mayor);
  st.until('govern'); if (o.govern) o.govern(st); st.s.slips = o.slips.slice(); st.s.leak = o.leak || (st.s.term > 1 ? { seat: SEATS.find((p) => p !== o.mayor), i: 0 } : null);
  st.ok(o.mayor, { type: 'govern', choices: o.choices });
  o.choices.forEach((c, i) => {
    assert.equal(st.s.cur.i, i);
    if (c === 'excuse') { st.until('excuse'); st.ok(o.mayor, { type: 'done' }); for (const p of SEATS) if (p !== o.mayor) st.ok(p, { type: 'verdict', say: (o.inquire[i] || []).includes(p) ? 'inquire' : 'believe' }); }
    st.until('law'); if (o.each) o.each(st, i); st.tick();
  });
  if (o.laws) assert.deepEqual(st.s.records.filter((r) => r.term === st.s.term).map((r) => r.law), ab(o.laws));
  if (o.purses) assert.deepEqual(st.purses(), o.purses);
  if (o.hearts) assert.deepEqual(st.hearts(), o.hearts);
}
// A first term with Ben as mayor, for looking at one payoff at a time
const FLAT = ['A3 B2 A1', 'B3 B1 A2', 'A1 A3 B2', 'B2 A1 B3'];
const T1 = { interests: FLAT, promises: ['B B A', 'A B B', 'A A B', 'B A B'], votes: [Ben, Cal, Ben, Ana], mayor: Ben };
const golden = [
  { ...T1, totals: [6, 9, 6, 3], slips: ['bribe', 'tape', 'blank'], choices: ['excuse', 'excuse', 'keep'], inquire: [[], [Ana, Dee]], laws: 'B A B', purses: [-1, 13, 6, 4], hearts: [3, 5, 3, 3] },
  { interests: ['A2 A3 B1', 'A1 B2 A3', 'B3 A1 A2', 'B1 B3 B2'], promises: ['A B A', null, 'A B B', 'B A A'], votes: [Dee, Ana, Ana, Cal], totals: [9, 6, 6], mayor: Ana, slips: ['blank', 'bribe', 'bribe'], leak: { seat: Dee, i: 2 }, choices: ['keep', 'excuse', 'excuse'], inquire: [[], [], [Dee]], laws: 'A A B', purses: [11, 15, 8, 8], hearts: [2, 5, 3, 3] },
  { interests: ['B3 A2 A1', 'A2 A1 B3', 'A3 B1 A2', 'B1 B2 B3'], promises: [null, 'B A A', 'B A A', 'B A B'], hustings: (st) => st.ok(Cal, { type: 'uturn', i: 2 }), votes: [Cal, Dee, Ben, Cal], totals: [8, 12, 9], mayor: Cal, slips: ['tape', 'tape', 'bribe'], leak: { seat: Ben, i: 0 }, choices: ['excuse', 'excuse', 'keep'], inquire: [[], [Ana]], laws: 'A B B', purses: [10, 20, 16, 14], hearts: [2, 5, 5, 3] },
  { interests: ['A1 B3 A2', 'B2 A3 A1', 'A3 A2 B1', 'B3 B1 B2'], promises: ['A A A', 'A A A', null, 'A A B'], votes: [Ben, Dee, Dee, Ana], totals: [5, 8, 12], mayor: Dee, slips: ['bribe', 'blank', 'bribe'], leak: { seat: Ana, i: 1 }, choices: ['excuse', 'confess', 'keep'], inquire: [[]], laws: 'B B B', purses: [13, 23, 18, 26], hearts: [2, 5, 5, 3] },
];

test('golden game: four terms and the finale match the spec exactly', () => spec({ BRIBE: 4, FRESH: 3, APOLOGY: 2 }, () => {
  const st = stage(3); golden.forEach((g) => term(st, g));
  st.until('memoirGuess');
  [[Ana, Ben], [Ben, Cal], [Cal, 'nobody'], [Dee, Ana]].forEach(([p, who]) => st.ok(p, { type: 'guess', who }));
  assert.equal(st.table().memoirs.total, 12 - st.s.records.filter((r) => r.opened).length);
  st.until('memoirOpen', 'lies'); assert.deepEqual(st.table().memoirs.lies, [1, 1, 0, 1]); assert.equal(st.table().memoirs.guesses, null);
  st.tick(); assert.deepEqual(st.table().memoirs.guesses.map((g) => g.correct), [true, false, false, true]);
  st.until('statue');
  const v = st.table(), get = (k) => v.purses.columns.find((c) => c.key === k), row = (p) => ['laws', 'elections', 'bribes', 'inquiries', 'memoirs', 'pension', 'hearts'].map((k) => (get(k) ? get(k).values[p] : 0));
  assert.deepEqual(row(Ana), [9, 4, 4, -4, 3, 0, 2]); assert.deepEqual(row(Ben), [11, 4, 4, 4, 0, 0, 5]);
  assert.deepEqual(row(Cal), [11, 5, 0, 2, 0, 0, 5]); assert.deepEqual(row(Dee), [19, 3, 4, 0, 3, 0, 3]);
  assert.deepEqual(v.purses.totals, [18, 28, 23, 32]); assert.equal(get('pension'), undefined);
  assert.deepEqual(game.over(st.s).winners, [Dee]); assert.equal(game.over(st.s).detail, 'Dee 32, Ben 28, Cal 23, Ana 18.');
  assert.deepEqual(st.phone(Ana).final.rows.map((r) => r.coins), [9, 4, 4, -4, 3, 2]);
}));

test('the first golden term with the live numbers: Bribe 5, Apology 3', () => {
  // Ana: backed Ben 1, wrong Inquire -3 = -2. Ben: won 2, goose law 3, bribe 5, two apologies 3 + 3 = 16.
  // Cal: backed Ben 1, fountain law 3, hill law 2 = 6. Dee: laws 2 + 1 + 3, wrong Inquire -3 = 3. Hearts of Ben: 3 + 1 + 1 = 5.
  const st = stage(3); term(st, { ...golden[0], purses: [-2, 16, 6, 3], hearts: [3, 5, 3, 3] });
  assert.deepEqual(SEATS.map((p) => st.phone(p).parts.inquiries), [-3, 6, 0, -3]);
});

test('reviewer: two terms worked out by hand with the live numbers', () => {
  const st = stage(11);
  // Election: Dee 2 votes, 6 + 3 = 9, wins 2; Ana and Ben backed her, 1 each; Dee abstains.
  // Issue 1, Red Tape, law A: all three inquire and pay 3, so Dee +9 and one heart. Law pays Ana 3, Cal 1.       Ana 1, Ben -2, Cal -2, Dee 11
  // Issue 2, Bribe, law B, believed: Dee +5. Law pays Ana 1, Dee 2.                                             Ana 2, Ben -2, Cal -2, Dee 18
  // Issue 3, Blank, confessed, law A: Dee back to 3 hearts. Law pays Ana 2, Ben 1.                              Ana 4, Ben -1, Cal -2, Dee 18
  term(st, { interests: ['A3 B1 A2', 'B2 A3 A1', 'A1 A2 B3', 'B3 B2 B1'], promises: ['A A A', 'B B A', 'A A B', 'B A B'], votes: [Dee, Dee, Ana, null], totals: [6, 3, 3, 9], mayor: Dee,
    slips: ['tape', 'bribe', 'blank'], choices: ['excuse', 'excuse', 'confess'], inquire: [[Ana, Ben, Cal], [], []], laws: 'A B A', purses: [4, -1, -2, 18], hearts: [3, 3, 3, 3] });
  // Dee rests. Cal flips promise 1 to B and wins 6 + 3 = 9: Cal 2, Ana and Ben 1 each.                           Ana 5, Ben 0, Cal 0, Dee 18
  // Issue 1, Bribe, law A, caught by Ana and Dee: 2 each, no bribe, Cal down to 1 heart. Law pays Ben 3, Dee 2.  Ana 7, Ben 3, Cal 0, Dee 22
  // Issue 2, Blank, law B, believed: no coins for the lie. Law pays Ana 3, Ben 1.                                Ana 10, Ben 4, Cal 0, Dee 22
  // Issue 3, Bribe refused, promise A kept: Cal up to 2 hearts. Law pays Ana 1, Cal 3.                           Ana 11, Ben 4, Cal 3, Dee 22
  term(st, { interests: ['B2 B3 A1', 'A3 B1 B2', 'B1 A2 A3', 'A2 A1 B3'], promises: ['B B A', 'A B B', 'A A A', null], hustings: (x) => x.ok(Cal, { type: 'uturn', i: 0 }), votes: [Cal, Cal, Ben, Ana], totals: [6, 6, 9], mayor: Cal,
    slips: ['bribe', 'blank', 'bribe'], choices: ['excuse', 'excuse', 'keep'], inquire: [[Ana, Dee], [], []], laws: 'A B A', purses: [11, 4, 3, 22], hearts: [3, 3, 2, 3] });
  assert.deepEqual(st.s.players.map((p) => p.rec.believed), [0, 0, 1, 1]);
});

test('generator: sides, values, slots and slips, over 10,000 terms', () => {
  const rng = makeRng({ s: 5 }); let even = 0;
  for (let g = 0; g < 10000; g++) {
    const t = game.makeInterests(rng);
    for (let i = 0; i < 3; i++) { const a = t.filter((p) => p[i].side === 0).length; assert.ok(a >= 1 && a <= 3); if (a === 2) even++; }
    t.forEach((p) => assert.deepEqual(p.map((x) => x.value).sort(), [1, 2, 3]));
    assert.equal(new Set(t.map((p) => p.map((x) => x.side).join(''))).size, 4);
    const n = { tape: 0, bribe: 0, blank: 0 }; game.drawSlips(rng).forEach((x) => n[x]++);
    assert.equal(n.tape + n.bribe + n.blank, 3); assert.ok(n.tape <= 2 && n.bribe <= 3 && n.blank <= 1);
  }
  assert.ok(even / 30000 > 0.7 && even / 30000 < 0.9, String(even / 30000));
  let last = [];
  for (let g = 1; g <= 60; g++) {
    const ids = stage(g).s.deal.flat();
    assert.equal(new Set(ids.map((id) => ISSUES[id - 1].slot)).size, 12);
    assert.equal(ids.filter((id) => last.includes(id)).length, 0, 'a rematch shares no issue'); last = ids;
  }
  game.forget();
});

test('content: 24 issues, two for each place, everything written', () => {
  assert.equal(ISSUES.length, 24); assert.equal(new Set(ISSUES.map((q) => q.key)).size, 24); assert.equal(game.POOL.length, 20);
  for (let k = 1; k <= 12; k++) assert.equal(ISSUES.filter((q) => q.slot === 'S' + k).length, 2);
  ISSUES.forEach((q) => { assert.equal(new Set([...q.sides, ...q.laws]).size, 4); assert.ok(q.text && q.phrase); });
  assert.ok(meta.howToPlay.join(' ').includes(`Bribe pays ${C.BRIBE} coins`)); assert.ok(SLIPS.bribe.text.startsWith(C.BRIBE + ' coins'));
});
test('what players read agrees with the rules', () => {
  const how = meta.howToPlay, has = (text, part) => assert.ok(text.includes(part), `"${text}" lacks "${part}"`);
  assert.ok(how.length >= 4 && how.length <= 7); how.forEach((t) => assert.ok(t.split(' ').length <= 30, t));
  has(how[3], `Votes (${C.VOTE_POINTS} points) plus hearts (${C.HEART_POINTS}) make the mayor`); has(how[3], 'Votes are then shown'); // a ballot is secret only until the count
  assert.equal(C.REWARD, 2); assert.equal(C.APOLOGY, 3);
  has(how[5], 'you earn 2 coins'); has(how[5], 'pay the mayor 3'); has(how[6], '3 coins');
  const st = stage(7); st.until('govern'); st.s.slips = ['tape', 'bribe', 'blank'];
  has(st.phone(st.s.mayor).cards[0].choices[0].text, 'gain 1 heart and 3 coins from each');
  st.until('verdict'); assert.equal(st.table().caption, 'Inquire: +2 coins if it is a lie. If it is true, you pay the mayor 3.');
  assert.equal(st.phone(0).hint, 'Inquire: +2 if it is a lie. If it is true, you pay the mayor 3. Believe: nothing to pay.');
  has(how[3], `From election ${C.FRESH_TERM}, never-mayors get ${C.FRESH} extra points`);
  // Fresh Face is announced before the third vote, and again when it is counted
  while (st.s.term < 3) st.tick();
  st.until('hustings'); assert.equal(st.table().caption, 'From now on, anyone who has never been mayor gets 5 extra points.');
  st.until('count', 'ballots'); has(st.table().caption, '5 extra points');
});
test('the pension is announced from the start, and again before and in the fourth campaign if it applies', () => {
  assert.ok(meta.howToPlay[0].includes(`Never being mayor is worth ${C.PENSION}`), meta.howToPlay[0]);
  assert.ok(stage(1).table().cards[1].text.includes(`Never mayor all game: ${C.PENSION} coins`));
  for (const terms of [[1, 1, 1, 0], [1, 1, 1, 1]]) {
    const st = stage(7); st.until('termEnd'); assert.equal(st.table().caption, null); while (st.s.term < 3) st.tick(); st.until('law'); while (st.s.cur.i < 2) { st.tick(); st.until('law'); }
    st.s.players.forEach((p, i) => { p.terms = terms[i]; }); st.until('termEnd');
    assert.equal(st.table().caption, terms[3] ? null : `One election left. Never mayor by the end? ${C.PENSION} coins.`);
    st.until('hustings');
    assert.equal(st.table().caption, terms[3] ? null : `Never been mayor by the end? That pays ${C.PENSION} coins.`);
  }
});
test('payday stays on the phone until the next law, then goes with the term', () => {
  const st = stage(7); st.until('issueReveal', 'promise'); assert.equal(st.phone(0).payday, null);
  st.until('law'); const first = SEATS.map((p) => st.phone(p).payday); assert.equal(first[0].side, st.table().current.law.side);
  st.until('issueReveal', 'promise'); assert.equal(st.s.cur.i, 1); assert.deepEqual(SEATS.map((p) => st.phone(p).payday), first);
  st.until('termEnd'); assert.equal(st.phone(2).payday.i, 2); st.tick(); assert.equal(st.phone(2).payday, undefined);
  st.until('issueReveal'); assert.equal(st.phone(2).payday, null);
});

test('VIEWS.md names every phase, step, action, event and view field', () => {
  const md = require('node:fs').readFileSync(require('node:path').join(__dirname, 'VIEWS.md'), 'utf8'), names = new Set(['manifesto', 'vote', 'govern', 'verdict', 'guess', 'draft', 'ready', 'uturn', 'phrase', 'done', 'skip']);
  const walk = (x) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') for (const k in x) { names.add(k); walk(x[k]); } };
  for (let g = 1; g <= 8; g++) { const st = robotGame(g, SEATS.map(() => game.bot), (x) => { names.add(x.s.phase); if (typeof x.s.step === 'string') names.add(x.s.step); walk(x.table()); SEATS.forEach((p) => walk(x.phone(p))); }); st.events.forEach((e) => { names.add(e.name); walk(e.data); }); }
  assert.deepEqual([...names].filter((k) => !new RegExp('\\b' + k + '\\b').test(md)), []);
  const block = JSON.parse(md.match(/"numbers":(\{"bribe[^}]*\})/)[1]); assert.deepEqual(block, stage(1).table().numbers);
});

// ---------- one payoff at a time ----------
// Ben is mayor, issue 1. Law income: promise A is law pays Ana 3, Cal 1; B is law pays Ben 3, Dee 2.
function payoff(slip, choice, inquire, hearts = 3) {
  const st = stage(9), others = ['bribe', 'bribe', 'blank', 'tape'].filter((x) => x !== slip).slice(0, 2);
  let out;
  const safe = others.map((x) => (x === 'tape' ? 'excuse' : 'keep'));
  st.until('termOpen'); const before = () => { st.s.players[Ben].hearts = hearts; };
  term(st, { ...T1, slips: [slip, ...others], choices: [choice, ...safe], inquire: [inquire, [], []], govern: before, totals: undefined, each: (x, i) => { if (i === 0) out = { purses: x.purses(), hearts: x.hearts()[Ben], pay: x.phone(Ben).payday, rec: x.s.records[0], cur: x.table().current }; } });
  return out;
}
const base = [1, 2, 1, 0]; // after the election: Ben won, Ana and Cal backed him
const plus = (...d) => base.map((x, i) => x + d[i]);
test('every payoff of KEEP, CONFESS and EXCUSE', () => {
  const B = C.BRIBE; let o;
  o = payoff('bribe', 'keep', []); assert.deepEqual(o.purses, plus(3, 0, 1, 0)); assert.equal(o.hearts, 4); assert.equal(o.rec.outcome, 'kept');
  o = payoff('blank', 'keep', []); assert.deepEqual(o.purses, plus(3, 0, 1, 0)); assert.equal(o.hearts, 4);
  o = payoff('bribe', 'confess', []); assert.deepEqual(o.purses, plus(0, 3, 0, 2)); assert.equal(o.hearts, 2);
  o = payoff('blank', 'confess', []); assert.deepEqual(o.purses, plus(0, 3, 0, 2)); assert.equal(o.hearts, 2); assert.equal(o.cur.opened, null);
  o = payoff('bribe', 'excuse', []); assert.deepEqual(o.purses, plus(0, 3 + B, 0, 2)); assert.equal(o.hearts, 3); assert.deepEqual(o.pay, { i: 0, side: 1, law: 3, bribe: B, purse: 5 + B });
  o = payoff('blank', 'excuse', []); assert.deepEqual(o.purses, plus(0, 3, 0, 2)); assert.equal(o.hearts, 3);
  o = payoff('tape', 'excuse', []); assert.deepEqual(o.purses, plus(0, 3, 0, 2)); assert.equal(o.hearts, 3); assert.equal(o.cur.slip, null);
  o = payoff('bribe', 'excuse', [Ana, Dee]); assert.deepEqual(o.purses, plus(2, 3, 0, 4)); assert.equal(o.hearts, 1); assert.equal(o.cur.lie, true); assert.equal(o.pay.bribe, 0);
  o = payoff('blank', 'excuse', [Cal]); assert.deepEqual(o.purses, plus(0, 3, 2, 2)); assert.equal(o.hearts, 1);
  // Red Tape: each inquirer pays 3. Ben gets law 3 plus 3, 6 or 9; Dee, when she inquires, law 2 - 3 = -1
  o = payoff('tape', 'excuse', [Ana]); assert.deepEqual(o.purses, plus(-3, 6, 0, 2)); assert.equal(o.hearts, 4);
  o = payoff('tape', 'excuse', [Ana, Cal]); assert.deepEqual(o.purses, plus(-3, 9, -3, 2)); assert.equal(o.hearts, 4);
  o = payoff('tape', 'excuse', [Ana, Cal, Dee]); assert.deepEqual(o.purses, plus(-3, 12, -3, -1)); assert.equal(o.hearts, 4);
  assert.ok(o.purses[Ana] < 0 && o.purses[Cal] < 0, 'a purse may go below zero');
});
test('hearts stop at 0 and at 6', () => {
  assert.equal(payoff('bribe', 'keep', [], 6).hearts, 6); assert.equal(payoff('tape', 'excuse', [Ana], 6).hearts, 6);
  assert.equal(payoff('blank', 'confess', [], 0).hearts, 0); assert.equal(payoff('bribe', 'excuse', [Ana], 1).hearts, 0);
});

test('elections: tie by terms in office, then the goose, abstaining, Fresh Face from term 3', () => {
  const seen = new Set();
  for (let g = 1; g < 40; g++) {
    const st = stage(g); st.until('count', 'ballots'); // nobody votes: four candidates with 3 points each
    assert.equal(st.table().count.line, 'Nobody voted. Democracy is resting.'); assert.equal(st.table().count.totals, null);
    st.until('count', 'tie'); assert.equal(st.table().count.tie.by, 'goose'); assert.equal(st.table().count.winner, null); assert.equal(st.table().mayor, null);
    st.tick(); seen.add(st.s.mayor); assert.deepEqual(st.purses(), SEATS.map((p) => (p === st.s.mayor ? 2 : 0)));
  }
  assert.equal(seen.size, 4, 'the goose reaches everybody');
  const st = stage(2); term(st, { ...golden[0], purses: undefined, totals: undefined, hearts: undefined });
  st.until('vote'); assert.equal(st.table().numbers.freshFace, C.FRESH); st.s.term = 3; st.s.outgoing = Ana; st.s.mayor = null; st.s.promises = SEATS.map(() => [0, 0, 0]);
  Object.assign(st.s.players[Ben], { hearts: 5, terms: 1 }); Object.assign(st.s.players[Cal], { hearts: 5 - C.FRESH < 0 ? 0 : 5 - C.FRESH, terms: 0 }); Object.assign(st.s.players[Dee], { hearts: 1, terms: 2 });
  st.until('count', 'points'); const t = st.table().count.totals; assert.deepEqual(t.map((x) => x.fresh), [0, C.FRESH, 0]); assert.deepEqual(t.map((x) => x.total), [5, 5, 1]);
  st.tick(); assert.deepEqual(st.table().count.tie, { seats: [Ben, Cal], by: 'terms', among: [Cal] }); st.tick(); assert.equal(st.s.mayor, Cal);
});

// ---------- finale ----------
function finale(st, liesBy, guesses, tweak) { // put a finished fourth term on the stage
  st.until('termOpen'); const s = st.s; s.term = 4; s.phase = 'termEnd'; s.mayor = 0; s.players.forEach((p) => { p.terms = 1; });
  liesBy.forEach((n, p) => { for (let k = 0; k < n; k++) s.records.push({ term: 1 + k % 4, i: k % 3, id: 1 + k, mayor: p, promise: 0, outcome: 'excused', phrase: null, verdicts: [], opened: false, slip: k % 2 ? 'blank' : 'bribe', shown: false, law: 1 }); });
  if (tweak) tweak(s);
  st.until('memoirGuess'); guesses.forEach((who, p) => { if (who != null) st.ok(p, { type: 'guess', who }); });
}
test('Memoirs: nobody, tied top liars, lonely top liar, no answer', () => {
  const memo = (l, g) => { const st = stage(4); finale(st, l, g); st.until('statue'); return st.s.players.map((p) => p.parts.memoirs); };
  assert.deepEqual(memo([0, 0, 0, 0], ['nobody', Ana, 'nobody', null]), [3, 0, 3, 0]);
  assert.deepEqual(memo([1, 1, 0, 0], [Ben, Ana, Ana, 'nobody']), [3, 3, 3, 0]);
  assert.deepEqual(memo([2, 1, 0, 0], [Ben, Ana, Ben, Ana]), [0, 3, 0, 3]);
  const st = stage(4); finale(st, [0, 0, 0, 0], ['nobody', 'nobody', 'nobody', 'nobody']); assert.equal(st.s.phase, 'memoirOpen'); st.tick(); assert.equal(st.s.step, 'lies', 'no slips: straight to the count');
});
test('true Red Tape, kept and confessed slips are not lies', () => {
  const st = stage(4), slip = (i, outcome, s) => ({ term: 1, i, id: 1 + i, mayor: Ana, promise: 0, outcome, phrase: null, verdicts: null, opened: false, slip: s, shown: false, law: 1 });
  finale(st, [0, 0, 0, 0], [], (s) => s.records.push(slip(0, 'excused', 'tape'), slip(1, 'kept', 'bribe'), slip(2, 'confessed', 'blank')));
  st.until('memoirOpen', 'lies'); const m = st.table().memoirs; assert.deepEqual(m.slips.map((x) => x.result), ['true', 'refused', 'nothing']); assert.deepEqual(m.lies, [0, 0, 0, 0]);
});
test('pension, tie by hearts, shared win', () => {
  const end = (tweak) => { const st = stage(4); finale(st, [0, 0, 0, 0], [], tweak); st.until('statue'); return st; };
  const P = (s, list) => list.forEach(([laws, hearts], p) => { s.players[p].parts.laws = laws; s.players[p].hearts = hearts; });
  let st = end((s) => { P(s, [[5, 3], [1, 3], [1, 3], [1, 3]]); s.players[Dee].terms = 0; });
  assert.deepEqual(st.table().purses.totals, [8, 4, 4, 8]); assert.ok(st.table().purses.columns.some((c) => c.key === 'pension'));
  assert.deepEqual(game.over(st.s).winners, [Ana, Dee]); assert.equal(st.table().final.tieBreak, 'shared');
  st = end((s) => P(s, [[4, 5], [6, 3], [5, 4], [0, 6]]));
  assert.deepEqual(game.over(st.s).winners, [Ana]); assert.equal(st.table().final.tieBreak, 'hearts'); assert.deepEqual(st.table().final.standings.map((x) => x.place), [1, 2, 3, 4]);
});

// ---------- moves ----------
test('illegal moves are refused and change nothing', () => {
  const st = stage(6); st.no(0, { type: 'manifesto', sides: [0, 0, 0] }); st.no(0, { type: 'skip' }); st.ok(-1, { type: 'skip' }); st.until('manifesto');
  for (const v of [null, [], [0, 1], [0, 1, 2], [0, 1, '1'], [0, 1, null], {}, 'AAB', [0, 0, 0, 0]]) st.no(0, { type: 'manifesto', sides: v });
  const old = st.phone(0).n; SEATS.forEach((p) => st.ok(p, { type: 'manifesto', sides: [0, 0, 0], n: old })); st.no(0, { type: 'manifesto', sides: [0, 0, 0] });
  st.until('hustings'); st.no(0, { type: 'ready', on: true, n: old }); for (const i of [-1, 3, 1.5, '0', null]) st.no(0, { type: 'uturn', i });
  st.ok(1, { type: 'ready', on: true }); st.ok(0, { type: 'uturn', i: 1 }); assert.deepEqual(st.table().ready, [false, false, false, false], 'a U-turn clears every READY');
  assert.deepEqual(st.table().posters[0], { seat: 0, sides: [0, 1, 0], names: st.table().issues.map((q, i) => q.sides[i === 1 ? 1 : 0]), uturn: 1 });
  st.no(0, { type: 'uturn', i: 1 }); st.tick(); assert.equal(st.s.phase, 'hustings'); assert.equal(st.table().uturnsOpen, false); assert.equal(st.timer.ms, 15000);
  assert.equal(st.act(1, { type: 'uturn', i: 0 }), 'Too late to flip. Stand by your promises.'); assert.equal(st.phone(1).uturn.used, false, 'a refused U-turn is not used up');
  SEATS.forEach((p) => st.ok(p, { type: 'ready', on: true })); assert.equal(st.s.phase, 'vote');
  for (const v of [0, 4, -1, null, '1', 1.5, [1], 'nobody', '__proto__']) st.no(0, { type: 'vote', for: v });
  SEATS.forEach((p) => st.ok(p, { type: 'vote', for: p === 1 ? 2 : 1 })); st.until('govern'); assert.equal(st.s.mayor, 1);
  st.s.slips = ['tape', 'bribe', 'blank'];
  st.no(1, { type: 'govern', choices: ['keep', 'keep', 'keep'] }); st.no(1, { type: 'govern', choices: ['confess', 'keep', 'keep'] }); st.no(1, { type: 'govern', choices: ['excuse', 'keep', 'constructor'] }); st.no(0, { type: 'govern', choices: ['excuse', 'keep', 'keep'] });
  assert.deepEqual(st.phone(1).cards[0].choices.map((c) => c.key), ['excuse']); st.ok(1, { type: 'govern', choices: ['excuse', 'keep', 'keep'] });
  st.until('excuse'); st.no(0, { type: 'done' }); st.no(1, { type: 'phrase', k: 3 }); st.ok(1, { type: 'phrase', k: 2 }); assert.equal(st.table().current.phrase, st.phone(1).phrases[2]); st.ok(1, { type: 'done' });
  st.no(1, { type: 'verdict', say: 'believe' }); st.no(0, { type: 'verdict', say: 'maybe' }); st.ok(0, { type: 'verdict', say: 'believe' }); st.no(0, { type: 'verdict', say: 'inquire' });
  st.until('vote'); assert.equal(st.s.term, 2); st.no(0, { type: 'vote', for: 1 }); st.ok(1, { type: 'vote', for: 0 });
  st.until('memoirGuess'); st.no(2, { type: 'guess', who: 2 }); st.no(2, { type: 'guess', who: 7 }); st.ok(2, { type: 'guess', who: 'nobody' });
  for (const a of [{ type: 'constructor' }, { type: '__proto__' }, { type: 'toString' }, {}]) st.no(0, a);
  st.until('statue'); assert.equal(st.timer, null);
});
test('timeouts: drafts first, then the fair default', () => {
  const st = stage(8); st.until('manifesto'); st.ok(0, { type: 'draft', pick: [1, null, 0] }); st.ok(0, { type: 'draft', pick: [1, 1, null] }); st.no(0, { type: 'draft', pick: [1, 2, null] });
  assert.deepEqual(st.phone(0).draft, [1, 1, null]); assert.ok(st.table().waiting.includes(0));
  st.tick(); assert.deepEqual(st.s.promises[0].slice(0, 2), [1, 1]); st.s.promises.forEach((p) => assert.ok(p.every((x) => x === 0 || x === 1)));
  st.until('vote'); st.ok(0, { type: 'draft', pick: 2 }); st.no(0, { type: 'draft', pick: 0 }); st.ok(1, { type: 'vote', for: 2 }); st.tick(); assert.deepEqual(st.table().count.ballots.map((b) => b.for), [2, 2, null, null]);
  st.until('govern'); st.s.slips = ['tape', 'bribe', 'blank']; st.no(2, { type: 'draft', pick: ['keep', null, null] }); st.ok(2, { type: 'draft', pick: [null, null, 'confess'] }); st.tick(); assert.deepEqual(st.s.decisions, ['excuse', 'keep', 'confess']);
  st.until('verdict'); st.ok(0, { type: 'draft', pick: 'inquire' }); st.tick(); assert.deepEqual(st.table().current.verdicts.map((v) => v.say), ['inquire', 'believe', 'believe']);
  assert.equal(st.table().current.phrase, null, 'in their own words');
});
test('excuse phrases: the issue\u2019s own first, and no general phrase twice before the pool runs out', () => {
  const st = stage(12), seen = []; let k = 0;
  while (st.s.phase !== 'memoirGuess') { assert.ok(++k < 400); if (st.s.phase === 'govern') { st.ok(st.s.mayor, { type: 'govern', choices: ['excuse', 'excuse', 'excuse'] }); continue; } if (st.s.phase === 'excuse') { const v = st.phone(st.s.mayor); assert.equal(v.phrases[0], ISSUES[v.current.issue.id - 1].phrase); assert.equal(new Set(v.phrases).size, 3); seen.push(...v.phrases.slice(1)); } st.tick(); }
  assert.equal(seen.length, 24); assert.equal(new Set(seen.slice(0, 20)).size, 20);
});

// ---------- secrecy ----------
const others = (p) => SEATS.filter((x) => x !== p);
let kept = null; // the unchanged views of the state being checked
function sameFor(s, change, seats, what, withTable = true) {
  if (!kept || kept.s !== s || kept.k !== JSON.stringify(s)) kept = { s, k: JSON.stringify(s), table: JSON.stringify(game.table(s)), phones: SEATS.map((p) => JSON.stringify(game.phone(s, p))) };
  const t = JSON.parse(kept.k); change(t);
  if (withTable && JSON.stringify(game.table(t)) !== kept.table) assert.fail(`table sees ${what} in ${s.phase} ${s.step}`);
  for (const p of seats) if (JSON.stringify(game.phone(t, p)) !== kept.phones[p]) assert.fail(`phone ${p} sees ${what} in ${s.phase} ${s.step}`);
  return 1;
}
const other = (list, x) => list.find((y) => y !== x);
function checkSecrets(s) {
  let n = 0; const mid = ['govern', 'issueReveal', 'excuse', 'verdict', 'verdictReveal', 'law'].includes(s.phase), end = FINAL.includes(s.phase);
  for (const p of SEATS) {
    n += sameFor(s, (t) => { t.interests.forEach((x) => x[p].forEach((w) => { w.side = 1 - w.side; w.value = 4 - w.value; })); }, others(p), 'interests');
    if (!end) n += sameFor(s, (t) => { Object.assign(t.players[p].parts, { laws: 77, bribes: 55, elections: 9, inquiries: -9, memoirs: 8 }); }, others(p), 'a purse');
    n += sameFor(s, (t) => { t.drafts[p] = Array.isArray(t.drafts[p]) || s.phase === 'manifesto' ? [1, null, 0] : 'x'; }, others(p), 'a draft');
    if (s.answers[p] != null) n += sameFor(s, (t) => { t.answers[p] = 'something else'; }, others(p), 'a sealed answer');
    if (s.payday) n += sameFor(s, (t) => { t.payday[p] = { i: 0, side: 0, law: 9, bribe: 9, purse: 9 }; }, others(p), 'payday');
    n += sameFor(s, (t) => { t.swap[p] = !t.swap[p]; }, others(p), 'button order');
  }
  n += sameFor(s, (t) => { for (let k = t.term; k < 4; k++) { t.deal[k] = [1, 2, 3]; } }, SEATS, 'future issues');
  if (s.phase === 'manifesto') for (const p of SEATS) n += sameFor(s, (t) => { t.promises[p] = [1, 1, 1]; }, others(p), 'promises');
  if (mid) {
    const m = s.mayor, now = s.cur ? s.cur.i : -1;
    for (let j = 0; j < 3; j++) {
      const open = (s.cur && s.cur.opened && now === j);
      if (!open) n += sameFor(s, (t) => { t.slips[j] = other(['tape', 'bribe', 'blank'], s.slips[j]); }, SEATS.filter((p) => p !== m && !(s.leak && s.leak.seat === p && s.leak.i === j)), 'a slip');
      if (s.decisions && (j > now || (j === now && s.phase === 'issueReveal' && s.step === 'promise'))) n += sameFor(s, (t) => { t.decisions[j] = other(['keep', 'confess', 'excuse'], s.decisions[j]); }, others(m), 'a decision');
    }
    if (s.leak) { const to = SEATS.find((p) => p !== m && p !== s.leak.seat); n += sameFor(s, (t) => { t.leak = { seat: to, i: (s.leak.i + 1) % 3 }; }, SEATS.filter((p) => p !== to && p !== s.leak.seat), 'the leak'); }
  }
  s.records.forEach((r, k) => { if (!r.shown) n += sameFor(s, (t) => { t.records[k].slip = other(['bribe', 'blank'], r.slip); }, SEATS, 'a sealed slip'); });
  if (s.phase === 'memoirOpen' && s.step !== 'guesses') n += sameFor(s, (t) => { t.guesses = [1, 2, 3, 0]; }, SEATS, 'guesses');
  return n;
}
function robotGame(seed, bots, look) {
  const st = stage(seed), rng = makeRng({ s: seed * 31 + 7 }); let k = 0;
  while (st.s.phase !== 'statue') {
    assert.ok(++k < 1500, 'game never ends'); if (look) look(st);
    const w = game.table(st.s).waiting, may = st.s.phase === 'hustings' ? SEATS : w; let moved = false;
    for (const p of rng.shuffle(may)) { const a = bots[p](st.phone(p), p, rng); if (!a) continue; const r = st.act(p, a); assert.ok(typeof r !== 'string', `${r} ${JSON.stringify(a)}`); moved = true; break; }
    if (!moved) st.tick();
  }
  return st;
}
test('secrecy: change any secret and nobody else can tell, in every phase of 20 games', () => {
  let n = 0; const phases = new Set();
  for (let g = 1; g <= 20; g++) robotGame(g, SEATS.map(() => game.bot), (st) => { phases.add(st.s.phase); n += checkSecrets(st.s); });
  assert.ok(n > 50000, String(n)); assert.equal(phases.size, 17, [...phases].join());
});
test('the secrecy check itself notices a leak', () => {
  const st = stage(5); st.until('hustings');
  assert.throws(() => sameFor(st.s, (t) => { t.interests[0][1][0].value = 9; }, [1], 'interests'), /phone 1 sees/);
  assert.throws(() => sameFor(st.s, (t) => { t.ready[0] = true; }, [], 'ready'), /table sees/);
});
test('secrecy: different sealed choices give the same events and the same screens', () => {
  const pair = (phase, seat, a, b, prepare) => {
    const st = stage(21); st.until(phase); if (prepare) prepare(st);
    const run = (move) => { const x = stage(99, st.s); x.ok(seat, move); return { events: x.events, table: x.table(), phones: others(seat).map(x.phone) }; };
    assert.deepEqual(run(a), run(b));
  };
  pair('manifesto', 0, { type: 'manifesto', sides: [0, 0, 0] }, { type: 'manifesto', sides: [1, 1, 1] });
  pair('vote', 0, { type: 'vote', for: 1 }, { type: 'vote', for: 3 });
  pair('memoirGuess', 0, { type: 'guess', who: 1 }, { type: 'guess', who: 'nobody' });
  const st = stage(21); st.until('govern'); st.s.slips = ['bribe', 'bribe', 'blank']; const m = st.s.mayor;
  const run = (choices) => { const x = stage(99, st.s); x.ok(m, { type: 'govern', choices }); return { events: x.events, table: x.table(), phones: others(m).map(x.phone), timer: x.timer }; };
  assert.deepEqual(run(['keep', 'keep', 'keep']), run(['excuse', 'confess', 'excuse']));
  // a believed bribe, a believed blank and believed Red Tape look, sound and last the same
  const believed = (slip) => { const x = stage(99, st.s); x.s.slips = [slip, 'tape', 'blank']; x.ok(m, { type: 'govern', choices: ['excuse', 'excuse', 'keep'] }); x.until('verdict'); x.until('verdictReveal', 'envelope'); const a = [x.events, x.table(), others(m).map(x.phone), x.timer.ms]; x.tick(); return JSON.stringify([a, x.events, x.table(), others(m).map(x.phone), x.timer.ms]); };
  assert.equal(believed('bribe'), believed('blank')); assert.equal(believed('bribe'), believed('tape'));
});
test('secrecy: refusals, events and the length of a step do not depend on what others are hiding', () => {
  const silly = [{ type: 'manifesto', sides: [0, 1, 0] }, { type: 'vote', for: 1 }, { type: 'vote', for: 2 }, { type: 'govern', choices: ['keep', 'keep', 'keep'] }, { type: 'draft', pick: ['keep', 'keep', 'keep'] }, { type: 'draft', pick: 'believe' }, { type: 'verdict', say: 'inquire' }, { type: 'guess', who: 1 }, { type: 'done' }, { type: 'phrase', k: 0 }, { type: 'uturn', i: 0 }];
  const hush = {
    slips: (t, i) => { t.slips = t.slips.map((x, k) => (k > i ? other(['tape', 'bribe', 'blank'], x) : x)); },
    decisions: (t, i) => { if (t.decisions) t.decisions = t.decisions.map((x, k) => (k > i ? other(['keep', 'confess', 'excuse'], x) : x)); },
    leak: (t) => { if (t.leak) t.leak = { seat: SEATS.find((p) => p !== t.mayor && p !== t.leak.seat), i: (t.leak.i + 1) % 3 }; },
    interests: (t) => { t.interests.forEach((x) => x[t.mayor].forEach((w) => { w.side = 1 - w.side; })); },
  };
  const after = (s, timer, go) => { const x = stage(99, s); x.timer = timer; const r = go(x); return JSON.stringify([r, x.events, x.timer]); };
  let n = 0;
  for (let g = 1; g <= 3; g++) robotGame(g, SEATS.map(() => game.bot), (st) => {
    const s = st.s; if (!s.slips || !['govern', 'issueReveal', 'excuse', 'verdict', 'verdictReveal', 'law'].includes(s.phase)) return;
    const i = s.cur ? s.cur.i : -1;
    for (const what in hush) {
      const t = clone(s); hush[what](t, i);
      for (const p of others(s.mayor)) for (const a of silly) { if (s.phase === 'verdict' && (a.type === 'verdict' || a.type === 'draft')) continue; assert.equal(after(t, st.timer, (x) => x.act(p, a)), after(s, st.timer, (x) => x.act(p, a)), `${what} shows in the answer to ${JSON.stringify(a)} in ${s.phase}`); n++; }
      if (s.phase !== 'govern') { assert.equal(after(t, st.timer, (x) => x.tick()), after(s, st.timer, (x) => x.tick()), `${what} shows in the next step of ${s.phase}`); n++; }
    }
  });
  assert.ok(n > 2500, String(n));
});
test('identical screens: post card and button order', () => {
  const st = stage(5); st.until('govern'); const shape = (v) => [Object.keys(v).join(), Object.keys(v.post).join(), v.post.lines.length].join('|');
  const r = others(st.s.mayor)[0], one = shape(st.phone(r)); st.until('memoirGuess');
  const s2 = stage(5); s2.until('termEnd'); s2.until('govern'); const rivals = others(s2.s.mayor); assert.equal(s2.s.term, 2);
  rivals.forEach((p) => assert.equal(shape(s2.phone(p)), one)); assert.equal(rivals.filter((p) => s2.phone(p).post.leak).length, 1); assert.equal(s2.phone(s2.s.mayor).post, null);
  // art.js breaks the first line after 'A LEAK!', so that every card is drawn with the same number of lines
  const leaked = rivals.find((p) => s2.phone(p).post.leak); assert.match(s2.phone(leaked).post.lines[0], /^A LEAK! In the .+ envelope:$/);
  let left = 0, all = 0;
  for (let g = 1; all < 2000; g++) { const x = stage(g); x.until('govern'); x.s.slips = ['tape', 'bribe', 'bribe']; x.until('verdict'); for (const p of others(x.s.mayor)) { all++; if (x.phone(p).order[0] === 'believe') left++; } }
  assert.ok(left / all > 0.45 && left / all < 0.55, String(left / all));
});

// ---------- the words on the real screens ----------
// table.js and phone.js run here on a page made of plain objects: enough to read every word and to press buttons.
const SCREENS = (() => {
  const fs = require('node:fs'), path = require('node:path');
  class Node {
    constructor(tag) { this.tag = tag; this.childNodes = []; this.attrs = {}; this.on = {}; this.dataset = {}; this.names = new Set(); this.style = { setProperty() {} }; const n = this.names; this.classList = { add: (...x) => x.forEach((c) => n.add(c)), remove: (...x) => x.forEach((c) => n.delete(c)), toggle: (c, on) => (on ? n.add(c) : n.delete(c)), contains: (c) => n.has(c) }; }
    set className(x) { this.names.clear(); String(x).split(/\s+/).forEach((c) => c && this.names.add(c)); } get className() { return [...this.names].join(' '); }
    append(...x) { x.forEach((c) => { if (c instanceof Node) { c.remove(); c.parentNode = this; } this.childNodes.push(c); }); } replaceChildren(...x) { this.childNodes = []; this.append(...x); }
    remove() { const p = this.parentNode; if (p) p.childNodes = p.childNodes.filter((c) => c !== this); this.parentNode = null; }
    get children() { return this.childNodes.filter((c) => c instanceof Node); } get firstElementChild() { return this.children[0] || null; } get lastElementChild() { return this.children.at(-1) || null; } get lastChild() { return this.childNodes.at(-1) || null; }
    all() { return this.children.flatMap((c) => [c, ...c.all()]); }
    querySelectorAll(q) { const k = q.split(/[ .]/).filter(Boolean).pop(); return this.all().filter((c) => (q.includes('.') ? c.names.has(k) : c.tag === k)); } querySelector(q) { return this.querySelectorAll(q)[0] || null; }
    words(out = []) { this.childNodes.forEach((c) => (c instanceof Node ? c.words(out) : out.push(c))); return out; } get textContent() { return this.words().join(' ').replace(/\s+/g, ' ').trim(); } set textContent(x) { this.childNodes = [x]; }
    setAttribute(k, x) { this.attrs[k] = x; } getAttribute(k) { return this.attrs[k]; } addEventListener(k, f) { this.on[k] = f; } removeEventListener() {} animate() { return { cancel() {} }; } contains() { return false; } getBoundingClientRect() { return {}; }
  }
  const document = { createElement: (t) => new Node(t), createElementNS: (_, t) => new Node(t), addEventListener() {}, removeEventListener() {}, activeElement: null }, none = () => {};
  const world = { Node, document, addEventListener: none, removeEventListener: none, requestAnimationFrame: none, ResizeObserver: class { observe() {} disconnect() {} } };
  const load = (file, given) => {
    const src = fs.readFileSync(file, 'utf8'), out = [...src.matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)].map((m) => m[1]), all = { ...world, ...given };
    return new Function(...Object.keys(all), src.replace(/^import .*$/gm, '').replace(/^export /gm, '') + `\nreturn { ${out.join(', ')} };`)(...Object.values(all));
  };
  const client = load(path.join(__dirname, '../../public/client.js'), { localStorage: { getItem: none, setItem: none }, window: {} }), { h, token } = client;
  const A = load(path.join(__dirname, 'art.js'), { h });
  const part = { table: load(path.join(__dirname, 'table.js'), { h, A }), phone: load(path.join(__dirname, 'phone.js'), { h, A }) };
  const cast = PLAYERS.map((p, i) => ({ ...p, shape: ['circle', 'square', 'triangle', 'diamond'][i] }));
  const open = (kind, view, at, press) => {
    const root = new Node('div'), sent = [], s = part[kind].mount(root, { h, token, players: cast, you: view.seat, reducedMotion: true, act: async (a) => { sent.push(a); return {}; }, toast: none, timeLeft: () => 9000, tone: none, noise: none, sound: none });
    try { s.render(clone(view), { players: cast, events: [], timer: null, at }); if (press) root.querySelector(press).on.click(); return root.textContent; } finally { s.destroy(); } // destroy stops its clocks
  };
  return { table: (st, at = 9000) => open('table', st.table(), at), phone: (st, p, press) => open('phone', st.phone(p), undefined, press) };
})();
test('screens: every phase of a whole game can be drawn, without holes in the words', () => {
  const seen = new Set();
  for (const seed of [2, 9]) robotGame(seed, SEATS.map(() => game.bot), (st) => {
    const k = `${seed}/${st.s.n}/${st.s.step}/${st.s.memo}`; if (seen.has(k)) return; seen.add(k); seen.add(st.s.phase);
    for (const [who, text] of [['table', SCREENS.table(st)], ...SEATS.map((p) => ['phone ' + p, SCREENS.phone(st, p)])]) { assert.ok(text.length > 20, `${who} is empty in ${st.s.phase}`); assert.doesNotMatch(text, /undefined|NaN|null|\[object|Infinity/, `${who} in ${st.s.phase} ${st.s.step}`); }
  });
  assert.ok(seen.has('memoirGuess') && seen.has('verdictReveal'));
});
test('screens: the Memoirs without a believed lie still tell what happened', () => {
  const rec = (slip, outcome, opened) => ({ term: 1, i: 0, id: 1, mayor: Ana, promise: 0, outcome, phrase: null, verdicts: opened ? [] : null, opened, slip, shown: opened, law: 1 });
  const end = (records, caught, step) => { const st = stage(4); finale(st, [0, 0, 0, 0], [Ben, 'nobody', null, 'nobody'], (s) => { s.records.push(...records); s.players[Ana].rec.caught = caught; }); st.until('memoirOpen', step); return SCREENS.table(st); };
  let t = end([rec('bribe', 'excused', true), rec('blank', 'excused', true), rec('bribe', 'kept', false)], 2, 'lies');
  assert.match(t, /EVERY LIE WAS CAUGHT/); assert.match(t, /2 lies told\. Not one was believed\./); assert.match(t, /1 bribe politely refused!/); assert.doesNotMatch(t, /SAINTS/);
  t = end([rec('blank', 'kept', false)], 0, 'lies'); assert.match(t, /WE ARE ALL SAINTS/); assert.match(t, /Nobody told a single lie\./); assert.doesNotMatch(t, /refused/);
  t = end([], 0, 'guesses'); assert.match(t, /WHO GUESSED NOBODY\?/); assert.match(t, /too suspicious/); assert.match(t, /no guess/); assert.doesNotMatch(t, /fooled/);
  const st = stage(4); finale(st, [0, 0, 0, 0], []); st.until('purses', 4); assert.match(SCREENS.table(st), /Knew that no lie was believed/);
});
test('screens: the winner\u2019s sign gives only true reasons', () => {
  const sign = (hearts, terms, votes) => { const st = stage(6); while (st.s.term < 3 || st.s.phase !== 'vote') st.tick(); st.s.outgoing = Ana; st.s.promises = SEATS.map(() => [0, 0, 0]); [Ben, Cal, Dee].forEach((p, i) => Object.assign(st.s.players[p], { hearts: hearts[i], terms: terms[i] })); votes.forEach((v, p) => { if (v != null) st.ok(p, { type: 'vote', for: v }); }); st.until('count', 'winner'); return SCREENS.table(st); };
  assert.match(sign([1, 6, 3], [1, 1, 1], [null, Cal, Ben, Ben]), /Ben had more votes\. Cal had more trust\./);
  assert.match(sign([3, 3, 3], [1, 0, 1], [null, Cal, Ben, Ben]), /Ben had more votes\. Cal had a fresh face\./);
  assert.match(sign([1, 5, 3], [1, 0, 1], [null, Cal, Ben, Ben]), /Ben had more votes\. Cal had more trust and a fresh face\./);
  assert.match(sign([4, 0, 5], [0, 0, 1], [null, Cal, Dee, null]), /Cal and Dee had more votes\. Ben had a fresh face\./); // Dee has more trust than Ben
});
test('screens: posters, ballot, Memoirs form and heart limits on the phone', () => {
  const st = stage(7); st.until('manifesto'); assert.match(SCREENS.phone(st, Ana), /A promise you never wanted pays if broken/);
  st.until('vote'); assert.doesNotMatch(SCREENS.phone(st, Ana), /before/, 'nobody has a record yet');
  while (st.s.term < 4) st.tick(); st.until('manifesto'); st.s.outgoing = Dee; Object.assign(st.s.players[Ben], { terms: 0 }); Object.assign(st.s.players[Ana], { terms: 2, rec: { kept: 4, confessed: 0, excused: 2, believed: 1, caught: 1, vindicated: 0 } });
  assert.match(SCREENS.phone(st, Ben), /still not mayor after this vote, you get 4 coins/); assert.doesNotMatch(SCREENS.phone(st, Ana), /still not mayor/); assert.match(SCREENS.phone(st, Ana), /if you never wanted it/);
  st.until('vote'); assert.match(SCREENS.phone(st, Dee), /Kept 4 of 6 before/); st.until('memoirGuess'); assert.match(SCREENS.phone(st, Ana), /If it is only you, hard luck/); assert.match(SCREENS.phone(st, Ana), /Nobody No lie was believed/); // also right when lies were told and caught
  // hearts before the term, first two decisions, and what the third card may say about hearts
  const third = (hearts, slips, picks) => { const x = stage(7); x.until('govern'); x.s.slips = slips; x.s.players[x.s.mayor].hearts = hearts; x.s.drafts[x.s.mayor] = [...picks, null]; return SCREENS.phone(x, x.s.mayor, '.mh-letter'); };
  assert.match(third(1, ['blank', 'blank', 'bribe'], ['confess', 'keep']), /Confess \u22121 heart, no bribe/);
  assert.match(third(1, ['blank', 'blank', 'bribe'], ['confess', 'confess']), /Confess no heart to lose, no bribe/);
  assert.match(third(2, ['blank', 'blank', 'bribe'], ['confess', 'excuse']), /Caught: your last heart/);
  assert.match(third(6, ['blank', 'blank', 'bribe'], ['confess', 'excuse']), /Keep my word \+1 heart Law/);
  assert.match(third(5, ['blank', 'blank', 'bribe'], ['keep', 'excuse']), /Keep my word \+1 heart \(6 at most\)/);
});

// ---------- balance, with the spec's plain robot ----------
function plain(o = {}) {
  return (v, seat, rng) => {
    if (v.phase === 'hustings') return v.ready ? null : { type: 'ready', on: true };
    if (v.phase === 'manifesto') return { type: 'manifesto', sides: v.interests.map((w) => (rng.chance(0.6) ? w.side : 1 - w.side)) };
    if (v.phase === 'vote') return { type: 'vote', for: v.options.map((x) => [x.worth + x.hearts / 2 + rng.int(3000) / 1000, x.seat]).sort((a, b) => b[0] - a[0])[0][1] };
    if (v.phase === 'govern') return { type: 'govern', choices: v.cards.map((c) => { if (c.slip === 'tape' || o.always === 'excuse') return 'excuse'; if (o.always) return o.always; if (c.slip === 'bribe') return rng.chance(0.6) ? 'excuse' : 'keep'; const w = v.interests[c.i]; return w.side !== c.promise && w.value === 3 ? 'confess' : 'keep'; }) };
    if (v.phase === 'excuse') return { type: 'done' };
    if (v.phase === 'verdict') { if (o.say) return { type: 'verdict', say: o.say }; const l = v.post.leak; return { type: 'verdict', say: l && l.i === v.current.i ? (l.slip === 'tape' ? 'believe' : 'inquire') : v.bag.bothTapesOut || rng.chance(0.2) ? 'inquire' : 'believe' }; }
    if (v.phase === 'memoirGuess') return { type: 'guess', who: rng.pick(others(seat)) };
    return null;
  };
}
test('balance: no stubborn plan wins too often or too rarely, and most games pass the chain around', () => {
  const full = Number(process.env.BALANCE) || 0, N = full || 3000, slack = full ? 0 : 0.03;
  const lean = (bots, seed) => { // the same rules without the slow extra checks
    const rng = makeRng({ s: seed }), ctx = { players: PLAYERS, rng, timer() {}, clearTimer() {}, timeLeft: () => 0, emit() {} }, s = game.init(ctx);
    while (s.phase !== 'statue') { const w = game.table(s).waiting; if (!w.length) { game.timeout(s, 'x', ctx); continue; } const r = game.action(s, w[0], bots[w[0]](game.phone(s, w[0]), w[0], rng), ctx); if (typeof r === 'string') assert.fail(r); }
    return s;
  };
  const run = (o) => { let w = 0, all = 0; for (let g = 0; g < N; g++) { const p = g % 4, s = lean(SEATS.map((x) => plain(x === p ? o : {})), g * 17 + 3), r = game.over(s).winners; if (r.includes(p)) w += 1 / r.length; if (s.players.every((x) => x.terms)) all++; } return { win: w / N, all: all / N }; };
  const plainRun = run({}), out = { baseline: plainRun };
  for (const [name, o] of Object.entries({ excuse: { always: 'excuse' }, keep: { always: 'keep' }, inquire: { say: 'inquire' }, believe: { say: 'believe' } })) out[name] = run(o);
  if (full) console.log(JSON.stringify(out));
  assert.ok(plainRun.all >= 0.6 - slack, `all four mayors in ${plainRun.all}`);
  for (const k of ['excuse', 'keep', 'inquire', 'believe']) assert.ok(out[k].win >= 0.15 - slack && out[k].win <= 0.33 + slack, `${k} wins ${out[k].win}`);
});
