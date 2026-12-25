'use strict';
// node --test games/vanishing-ink/test.js      GAMES=10000 for a long random run (default 100; about 0.1 s a game)
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { Session, makeRng, clone } = require('../../lib/session');
const game = require('./game.js');
const R = game.rules, G = R.GOODS, SEATS = [0, 1, 2, 3], eq = assert.deepEqual;
const NAMES = ['Ana', 'Ben', 'Cleo', 'Dan'], MANY = Number(process.env.GAMES) || 100;
const c = (n) => ({ cards: [], coins: n }), t = (cards, coins = 0) => ({ cards: cards ? cards.split(' ') : [], coins });
const BLANK = { id: 'quiet', good: null };

function table(seed = 1) {
  let now = 1000, pending = null;
  const clock = { now: () => now, set: (fn, ms) => (pending = { fn, at: now + ms }), clear: (x) => { if (pending === x) pending = null; } };
  const s = new Session({ game, slug: 'vanishing-ink', players: NAMES.map((name, seat) => ({ seat, name })), seed, clock });
  const x = {
    s, get st() { return s.state; }, view: () => s.tableView(), phone: (i) => s.phoneView(i), left: () => pending.at - now,
    tick() { const p = pending; assert.ok(p, 'a timer is running'); pending = null; now = p.at; p.fn(); },
    to(phase, step) { for (let k = 0; k < 200; k++) { if (s.state.phase === phase && (!step || s.state.step === step)) return x; x.tick(); } throw new Error('never reached ' + phase); },
    ok(i, a) { assert.equal(s.act(i, a), null, JSON.stringify(a)); return x; },
    no(i, a) { const b = JSON.stringify(s.state), r = s.act(i, a); assert.equal(typeof r, 'string', 'should be refused: ' + JSON.stringify(a)); assert.equal(JSON.stringify(s.state), b); return r; },
    rev: (place) => s.state.places[place - 1].rev,
    offer: (place, by, give, get, ink = 'real') => x.ok(by, { type: 'offer', place, rev: x.rev(place), give, get, ink }),
    agree: (place, by, ink = 'real') => x.ok(by, { type: 'agree', place, rev: x.rev(place), ink }),
    sign: (place, by, give, get, ink, to, ink2) => x.offer(place, by, give, get, ink).agree(place, to, ink2),
    done: () => { SEATS.forEach((i) => x.ok(i, { type: 'setDone', on: true })); return x; },
    events: () => s.takeEvents().map(({ name, data }) => ({ name, data })),
  };
  return x;
}
// A bargain with chosen hands. rig changes the state before the bargain starts.
function bargain(hands, rig = {}) {
  const x = table(rig.seed || 3).to('deal', 'twist');
  if (rig.round) { x.st.round = rig.round; x.st.twists[rig.round - 1] = rig.twist || BLANK; }
  Object.assign(x.st, rig.state || {});
  x.st.held.coins = x.st.coins.slice(); x.st.pubVials = x.st.vials.slice(); x.st.sums.forEach((r, i) => { r.start = x.st.coins[i]; });
  x.st.next4 = hands.map((h) => G.flatMap((g) => h.split(' ').filter((y) => y === g)));
  x.to('bargain'); x.events(); return x;
}
const HANDS = ['silk silk tea amber wine', 'silk tea tea spice wine', 'silk spice spice amber wine', 'tea spice amber amber wine'];
const PATRONS = ['silk', 'wine', 'amber', 'tea'];
function worked(rig = {}) {
  const x = bargain(HANDS, { state: { patrons: PATRONS.slice() }, ...rig });
  x.sign(1, 0, t('tea'), t('silk'), 'real', 1, 'real');
  x.sign(5, 0, t('amber'), t('silk'), 'real', 2, 'vanishing');
  x.sign(3, 2, t('silk'), t('spice'), 'real', 3, 'real');
  x.sign(6, 1, c(3), t('tea'), 'real', 3, 'vanishing');
  return x;
}

test('deal: 4 of each good, 5 each, never 3 alike', () => {
  const rng = makeRng({ s: 5 });
  for (let n = 0; n < 10000; n++) {
    const h = R.dealHands(rng), all = h.flat();
    if (!h.every((x) => x.length === 5 && G.every((g) => x.filter((y) => y === g).length <= 2)) || !G.every((g) => all.filter((y) => y === g).length === 4)) assert.fail(JSON.stringify(h));
  }
});
test('setup: patrons differ, twists differ, round 1 quiet, never Gold Rush or Deep Pockets in round 4', () => {
  const rng = makeRng({ s: 6 }), seen = new Set();
  for (let n = 0; n < 10000; n++) {
    const p = R.drawPatrons(rng), w = R.drawTwists(rng);
    assert.equal(new Set(p).size, 4); assert.equal(w.length, 4); assert.equal(new Set(w.map((x) => x.id)).size, 4);
    assert.equal(w[0].id, 'quiet'); assert.ok(!['gold', 'pockets'].includes(w[3].id), w[3].id);
    w.forEach((x) => { seen.add(x.id); assert.equal(G.includes(x.good), x.id === 'gold' || x.id === 'rotten'); });
  }
  assert.equal(seen.size, 9);
});
test('worked example of the SPEC, with the honest bonus at 2', () => {
  const x = worked();
  eq(x.view().players.map((p) => p.twice), [[], [], ['silk'], []]);
  x.done().to('candle');
  x.ok(0, { type: 'candlePick', place: 3, signer: 2 }).ok(1, { type: 'candlePick', place: 6, signer: 3 }).done();
  assert.equal(x.st.phase, 'show');
  x.to('reveal');
  eq(x.view().reveal.order, [1, 3, 5]); assert.equal(x.view().places[5].torn, true);
  eq(x.view().reveal.seats, [0, 1]);
  x.to('market');
  eq(x.st.cards.map((h) => h.join(' ')), ['silk silk silk wine', 'tea tea tea spice wine', 'spice spice spice amber amber wine', 'silk tea amber amber wine']);
  x.to('market', 'wait');
  eq(x.st.sums.map((r) => r.sales.total), [7, 8, 10, 6]);
  eq(x.st.coins, [16, 23, 25, 15]); // SPEC's 15, 22, 24, 14 plus 1 more bonus coin each
  eq(x.st.patronCoins, [6, 2, 4, 2]); eq(x.st.pubVials, [2, 2, 1, 1]);
  eq(x.view().market.payments, [{ from: 0, to: 2, owed: 3, paid: 3 }, { from: 3, to: 1, owed: 3, paid: 3 }]);
  eq(x.st.sums.map((r) => r.debts), [-3, 3, 3, -3]);
  x.to('bargain'); eq(x.st.pubVials.map((v, i) => v - (x.st.twists[1].id === 'leaky' ? 2 : 1)), [2, 2, 1, 1]);
});
test('final scoring, unmasking order, ties', () => {
  const s = clone(table().st); Object.assign(s, { coins: [52, 61, 58, 49], patronCoins: [18, 8, 12, 14], vials: [1, 0, 0, 3] });
  let f = R.finalOf(s);
  eq(SEATS.map((i) => f.rows.find((r) => r.seat === i).total), [71, 69, 70, 66]); eq(f.winners, [0]); assert.equal(f.tieBreak, null);
  eq(R.unmaskOrder(s.coins), [3, 0, 2, 1]); eq(R.unmaskOrder([5, 5, 3, 5]), [2, 0, 1, 3]);
  s.coins = [52, 61, 59, 49]; s.fakeInk = [5, 0, 3, 0]; f = R.finalOf(s); eq(f.winners, [2]); assert.equal(f.tieBreak, 'lies'); eq(f.rows.map((r) => r.lies), [3, 5, 0, 0]); eq(f.rows.map((r) => r.place), [1, 2, 3, 4]);
  s.fakeInk = [3, 0, 3, 0]; f = R.finalOf(s); eq(f.winners, [0, 2]); assert.equal(f.tieBreak, 'shared'); eq(f.rows.map((r) => r.place), [1, 1, 3, 4]);
  s.phase = 'end'; eq(game.over(s).winners, [0, 2]);
});
test('awards', () => {
  const s = clone(table().st), a = () => R.finalOf(s).awards;
  eq(a(), { trustworthy: { seats: [], real: 0, signed: 0 }, shameless: { seats: [], count: 0 } });
  s.realInk = [4, 6, 6, 1]; s.fakeInk = [0, 0, 2, 2]; eq(a(), { trustworthy: { seats: [1], real: 6, signed: 6 }, shameless: { seats: [2, 3], count: 2 } });
  s.realInk[0] = 6; eq(a().trustworthy.seats, [0, 1]);
});
test('set prices and twists', () => {
  const s = clone(table().st), sale = (round, id, good, cards) => { s.round = round; s.twists[round - 1] = { id, good }; s.cards[0] = cards ? cards.split(' ') : []; return R.saleOf(s, 0).total; };
  eq(['', 'tea', 'tea tea', 'tea tea tea', 'tea tea tea tea'].map((h) => sale(1, 'quiet', null, h)), [0, 1, 3, 6, 10]);
  assert.equal(sale(2, 'gold', 'tea', 'tea tea tea tea'), 20); assert.equal(sale(2, 'gold', 'silk', 'tea tea tea tea'), 10);
  assert.equal(sale(3, 'rotten', 'tea', 'tea tea silk'), 1); assert.equal(sale(4, 'judge', null, 'tea tea tea tea'), 20);
  assert.equal(sale(4, 'basket', null, G.join(' ')), 22); assert.equal(sale(2, 'basket', null, G.join(' ')), 11); assert.equal(sale(2, 'basket', null, 'silk tea spice amber'), 4);
});
test('rotten goods still please a patron', () => {
  const x = bargain(HANDS, { round: 2, twist: { id: 'rotten', good: 'silk' }, state: { patrons: PATRONS.slice() } }).to('market', 'wait');
  assert.equal(x.st.patronCoins[0], 4); assert.equal(x.st.sums[0].sales.total, 3); assert.equal(x.view().market.note, 'Nobody trusted anybody. Fair enough.');
});
test('twists change limits, candle payments, vials and the honest bonus', () => {
  let x = bargain(HANDS, { round: 2, twist: { id: 'pockets', good: null } }); x.offer(1, 0, c(10), t('tea'));
  x = bargain(HANDS); x.no(0, { type: 'offer', place: 1, rev: x.rev(1), give: c(6), get: t('tea'), ink: 'real' });
  const debts = (id, ink) => { const y = bargain(HANDS, { round: 2, twist: { id, good: null } }); y.sign(1, 0, t('tea'), t('silk'), 'real', 1, ink).done().to('candle').ok(0, { type: 'candlePick', place: 1, signer: 1 }).done().to('show', 'result'); return y.view().debts; };
  eq(debts('judge', 'vanishing'), [{ from: 1, to: 0, coins: 5 }]); eq(debts('judge', 'real'), [{ from: 0, to: 1, coins: 3 }]);
  eq(debts('insults', 'vanishing'), [{ from: 1, to: 0, coins: 3 }]); eq(debts('insults', 'real'), [{ from: 0, to: 1, coins: 1 }]);
  x = table().to('market', 'wait'); x.st.twists[1] = { id: 'leaky', good: null }; x.to('bargain'); eq(x.view().players.map((p) => p.vials), [4, 4, 4, 4]);
  assert.equal(bonus(t('silk'), t('tea'), 'real', 'real', 'honesty'), 4);
});
function bonus(a, b, i1 = 'real', i2 = 'real', id = 'quiet') {
  const x = bargain(['silk silk tea amber wine', 'silk silk tea tea spice', 'spice spice amber amber wine', 'tea spice amber wine wine'], { round: 2, twist: { id, good: null } });
  x.sign(1, 0, a, b, i1, 1, i2).done().to('candle').done().to('reveal', 'move'); const o = x.view().reveal.outcome;
  assert.equal(x.st.sums[0].bonus, o.bonus); assert.equal(x.st.sums[1].bonus, o.bonus); return o.bonus;
}
test('honest bonus', () => {
  assert.equal(bonus(c(1), c(1)), 0); assert.equal(bonus(t('silk'), t('silk')), 0); assert.equal(bonus(t('silk tea'), t('silk')), 0);
  assert.equal(bonus(t('silk'), t('tea')), 2); assert.equal(bonus(t('silk', 2), t('tea')), 2); assert.equal(bonus(t('silk'), c(3)), 0);
  assert.equal(bonus(t('silk'), t('tea'), 'real', 'vanishing'), 0); assert.equal(bonus(t('silk'), t('tea'), 'vanishing', 'vanishing'), 0);
});
const dealOf = (x, seat, place) => x.phone(seat).deals.find((d) => d.place === place);
test('an offer comes back at once when the same goods are signed away, whichever ink was used', () => {
  const run = (first, open) => {
    const x = bargain(['silk tea tea amber wine', HANDS[1], HANDS[2], HANDS[3]]).ok(1, { type: 'setDone', on: true }).offer(5, 0, t('silk'), t('amber'), open).offer(4, 0, t('tea'), t('spice')).offer(1, 0, t('silk'), t('spice'), first).ok(0, { type: 'setDone', on: true });
    const old = x.rev(5); x.events(); x.agree(1, 1); return { x, old, seen: [x.view(), x.phone(1), x.phone(2), x.phone(3), x.events()] };
  };
  const { x, old, seen } = run('real', 'real');
  for (const [a, b] of [['real', 'vanishing'], ['vanishing', 'real'], ['vanishing', 'vanishing']]) eq(run(a, b).seen, seen); // nobody can tell which ink anything was in
  assert.equal(x.st.places[4].status, 'empty'); eq(x.st.places[4].last, { kind: 'back', by: 0 }); assert.equal(x.st.places[3].status, 'offered', 'two teas, one promised: that offer stays');
  eq(dealOf(x, 0, 5).mine.returned, { give: t('silk'), get: t('amber'), why: { with: 1, what: ['silk'] } }); assert.equal(x.view().players[0].done, false); assert.equal(x.view().log.at(-1).kind, 'sign');
  assert.equal(x.no(2, { type: 'agree', place: 5, rev: old, ink: 'vanishing' }), "Ana's offer is off the table.");
  x.offer(5, 0, t('silk'), t('amber'), 'vanishing').agree(5, 2); eq(x.view().players[0].twice, ['silk']); // a double promise is still possible, by sending it again
  const y = bargain(HANDS, { state: { coins: [7, 10, 10, 10] } }); y.offer(4, 0, c(4), t('spice')).offer(5, 0, c(2), t('spice')).offer(1, 1, t('spice'), c(4)).agree(1, 0); eq(y.st.places.map((p) => p.status), ['signed', 'empty', 'empty', 'empty', 'offered', 'empty']); // the one who agrees gets theirs back too, coins count
  const z = bargain(HANDS); z.offer(1, 0, t('tea'), t('silk')).offer(5, 0, t('tea'), t('silk')).done().agree(1, 1); assert.equal(z.st.phase, 'last'); assert.equal(z.view().places[4].live, true); z.offer(5, 0, t('wine'), t('silk')).agree(5, 2); assert.equal(z.st.phase, 'candle');
});
test('an open offer in vanishing ink holds one, so an Agree never bounces for want of ink', () => {
  const x = bargain(HANDS, { state: { vials: [1, 2, 2, 2] } }), move = (place, get, ink) => ({ type: 'offer', place, rev: x.rev(place), give: t('silk'), get: t(get), ink });
  x.offer(1, 0, t('silk'), t('spice'), 'vanishing'); eq([x.phone(0).secrets.vials, x.phone(0).secrets.spare], [1, 0]); assert.equal(x.view().players[0].vials, 1);
  x.no(0, move(5, 'amber', 'vanishing')); x.ok(0, move(5, 'amber', 'real')); x.no(0, { type: 'changeInk', place: 5, rev: x.rev(5), ink: 'vanishing' });
  x.ok(0, { type: 'changeInk', place: 1, rev: x.rev(1), ink: 'vanishing' }).ok(0, move(1, 'tea', 'vanishing')); // its own offer may keep it
  x.ok(0, { type: 'takeBack', place: 1, rev: x.rev(1) }); assert.equal(x.phone(0).secrets.spare, 1); x.ok(0, { type: 'changeInk', place: 5, rev: x.rev(5), ink: 'vanishing' });
  x.offer(4, 3, t('tea'), t('wine')).no(0, { type: 'agree', place: 4, rev: x.rev(4), ink: 'vanishing' }); x.agree(5, 2); eq([x.phone(0).secrets.vials, x.phone(0).secrets.spare, x.view().players[0].vials], [0, 0, 1]);
});
test('last round: one card for one card, no coins', () => {
  const x = bargain(HANDS, { round: 4 }), say = (give, get) => x.no(0, { type: 'offer', place: 1, rev: x.rev(1), give, get, ink: 'real' }); eq(x.view().limits, { cards: 1, coins: 0 });
  for (const [a, b] of [[t('silk silk'), t('tea')], [t('silk'), t('tea tea')], [t('silk', 1), t('tea')], [t('silk'), t('tea', 1)], [c(3), t('tea')], [t('silk'), c(1)]]) assert.equal(say(a, b), 'Last round: one card for one card, no coins.');
  say(t('silk'), c(0)); x.sign(1, 0, t('silk'), t('tea'), 'real', 1, 'real'); eq(bargain(HANDS, { round: 3 }).view().limits, { cards: 2, coins: 5 });
});
test('the final words are true: patrons, unused ink and ties', () => {
  const end = (coins, patronCoins, fakeInk, vials) => { const s = clone(table().st); Object.assign(s, { phase: 'end', coins, patronCoins, fakeInk, vials, realInk: [4, 4, 4, 4] }); return game.over(s); };
  let o = end([60, 59, 40, 40], [10, 10, 4, 4], [6, 2, 3, 3], [0, 4, 3, 3]); eq([o.headline, o.winners], ['Saved by the ink never used', [1]]);
  o = end([60, 59, 40, 40], [2, 10, 4, 4], [3, 2, 6, 3], [3, 4, 0, 3]); assert.equal(o.headline, 'Saved by the ink never used'); // level without patrons, and then fewer lies
  o = end([60, 55, 40, 40], [2, 10, 4, 4], [3, 2, 6, 3], [3, 4, 0, 3]); eq([o.headline, o.winners], ['The patron made the difference', [1]]);
  o = end([60, 60, 40, 40], [9, 8, 4, 4], [5, 4, 6, 3], [1, 2, 0, 3]); eq(o.winners, [1]); assert.match(o.detail, /signed less in vanishing ink/);
  o = end([60, 60, 40, 40], [9, 9, 4, 4], [4, 4, 6, 3], [2, 2, 0, 3]); eq(o.winners, [0, 1]); assert.match(o.detail, /just as many vanishing signatures/);
});
test('ink that cannot work is refused without saying why', () => {
  const x = bargain(HANDS, { state: { vials: [0, 2, 2, 2] } }); x.sign(1, 0, t('tea'), t('silk'), 'real', 1, 'real');
  const say = [x.no(0, { type: 'offer', place: 5, rev: x.rev(5), give: t('tea'), get: t('silk'), ink: 'real' }), x.no(0, { type: 'offer', place: 5, rev: x.rev(5), give: t('tea'), get: t('silk'), ink: 'vanishing' })];
  assert.equal(say[0], say[1]);
});
test('red glow: only signed, only when more is promised than owned', () => {
  const x = bargain(HANDS); x.offer(1, 0, t('silk'), t('tea')).offer(5, 0, t('silk'), t('spice')).offer(4, 0, t('silk'), t('spice'), 'vanishing');
  eq(x.view().players[0].twice, []); x.agree(1, 1).agree(5, 2); eq(x.view().players[0].twice, []); x.events();
  x.offer(4, 0, t('silk'), t('spice'), 'vanishing').agree(4, 3); eq(x.view().players[0].twice, ['silk']); assert.ok(x.events().some((e) => e.name === 'twice' && e.data.seat === 0));
  const l = x.view().lines.filter((y) => y.seat === 0); eq(l.map((y) => y.twice), [true, true, true]); eq(l.map((y) => y.card), [0, 1, 0]);
  const y = bargain(HANDS, { state: { coins: [4, 10, 10, 10] } }); y.sign(1, 0, c(3), t('tea'), 'real', 1, 'real').sign(5, 0, c(2), t('silk'), 'vanishing', 2, 'real'); eq(y.view().players[0].twice, ['coins']);
  y.no(0, { type: 'offer', place: 4, rev: y.rev(4), give: c(5), get: t('tea'), ink: 'vanishing' });
});
test('debts: 7 coins for 3 + 3 + 3 is 3, 2, 2 clockwise; mutual debts are paid in full', () => {
  const pay = (coins, d) => R.settle(coins, d.map(([from, to, n]) => ({ from, to, coins: n }))).map((p) => [p.from, p.to, p.paid]);
  eq(pay([9, 7, 9, 9], [[1, 0, 3], [1, 2, 3], [1, 3, 3]]), [[1, 2, 3], [1, 3, 2], [1, 0, 2]]);
  eq(pay([3, 3, 0, 9], [[0, 1, 3], [1, 0, 3]]), [[0, 1, 3], [1, 0, 3]]); eq(pay([0, 3, 0, 9], [[0, 1, 3], [1, 0, 3]]), [[0, 1, 0], [1, 0, 3]]);
});
test('one fake tested by three; both names tested on one contract', () => {
  const x = bargain(HANDS); x.sign(1, 0, t('silk'), t('tea'), 'vanishing', 1, 'vanishing').done().to('candle');
  for (const i of [1, 2, 3]) x.ok(i, { type: 'candlePick', place: 1, signer: 0 }); x.ok(0, { type: 'candlePick', place: 1, signer: 1 }).done();
  x.to('show', 'result'); let v = x.view(); eq(v.places[0].sides.map((y) => y.ink), ['vanishing', null]); assert.equal(v.debts.length, 3); assert.equal(v.places[0].torn, true); assert.equal(v.show.tests[1].result, null);
  x.tick(); x.tick(); v = x.view(); eq(v.places[0].sides.map((y) => y.ink), ['vanishing', 'vanishing']); assert.equal(v.show.tests[1].tears, false); eq(v.debts.find((d) => d.from === 1), { from: 1, to: 0, coins: 3 });
  x.tick(); assert.equal(x.st.phase, 'market'); assert.equal(x.view().market.note, 'Every contract went up in smoke.'); assert.equal(x.st.fakeInk[1], 1);
  x.to('market', 'wait'); eq(x.st.pubVials, [1, 1, 2, 2]);
});
test('a torn contract also shows the untested name; an untested fake costs nothing', () => {
  const x = bargain(HANDS); x.sign(1, 0, t('silk'), t('tea'), 'vanishing', 1, 'vanishing').done().to('candle').ok(2, { type: 'candlePick', place: 1, signer: 0 }).done().to('show', 'result');
  eq(x.view().places[0].sides.map((y) => y.ink), ['vanishing', 'vanishing']); eq(x.view().debts, [{ from: 0, to: 2, coins: 3 }]);
});
test('swindle: biggest wins, ties go to the later place', () => {
  const x = bargain(HANDS); x.sign(1, 0, t('silk'), t('tea'), 'vanishing', 1, 'real').sign(3, 2, t('spice'), t('amber'), 'vanishing', 3, 'real').done().to('candle').done().to('market');
  assert.equal(x.st.swindle.place, 3); assert.equal(x.st.swindle.size, 3); assert.equal(x.st.swindle.victim, 3);
  assert.equal(x.st.cards.flat().length, 20); eq(x.st.cards[0].filter((g) => g === 'tea').length, 2);
});
test('last signatures: live places only, refusing closes, silence is a refusal', () => {
  const x = bargain(HANDS); x.offer(1, 0, t('silk'), t('tea')).offer(5, 0, t('silk'), t('spice')).offer(4, 3, t('tea'), t('amber')).done();
  assert.equal(x.st.phase, 'last'); eq(x.view().waiting, [0, 1, 2]);
  x.no(1, { type: 'offer', place: 2, rev: x.rev(2), give: t('tea'), get: t('spice'), ink: 'real' });
  x.ok(1, { type: 'refuse', place: 1, rev: x.rev(1) }); assert.equal(x.st.places[0].status, 'closed'); x.no(0, { type: 'offer', place: 1, rev: x.rev(1), give: t('silk'), get: t('tea'), ink: 'real' });
  x.ok(3, { type: 'takeBack', place: 4, rev: x.rev(4) }); assert.equal(x.view().places[3].live, true); x.offer(4, 0, t('amber'), t('tea')).agree(4, 3);
  eq(x.view().waiting, [2]); x.tick(); assert.equal(x.st.phase, 'candle'); assert.equal(x.st.places[4].status, 'closed'); eq(x.view().places[4].last, { kind: 'expire', by: 2 });
});
test('stale, crossing and wrong moves change nothing', () => {
  const x = bargain(HANDS), old = x.rev(1); x.offer(1, 0, t('silk'), t('tea'));
  assert.equal(x.no(1, { type: 'offer', place: 1, rev: old, give: t('spice'), get: t('silk'), ink: 'real' }), "Ana's offer got here first.");
  const rev = x.rev(1); x.offer(1, 0, t('silk silk'), t('tea')); assert.equal(x.no(1, { type: 'agree', place: 1, rev, ink: 'real' }), 'Ana changed the deal. Look again.');
  x.no(0, { type: 'agree', place: 1, rev: x.rev(1), ink: 'real' }); x.no(1, { type: 'takeBack', place: 1, rev: x.rev(1) }); x.no(2, { type: 'agree', place: 1, rev: x.rev(1), ink: 'real' });
  x.offer(1, 1, t('spice'), t('silk')); const r2 = x.rev(1); x.agree(1, 0); assert.equal(x.no(1, { type: 'takeBack', place: 1, rev: r2 }), 'Too late. It is signed.'); x.no(0, { type: 'agree', place: 1, rev: r2, ink: 'real' });
  x.no(0, { type: 'candlePick', place: 1, signer: 1 }); x.no(0, { type: 'next' }); x.no(0, { type: 'addMinute' }); x.no(-1, { type: 'setDone', on: true });
  for (const bad of [t('silk silk silk'), t('spice'), t('gold'), c(0), c(-1), c(1.5), { cards: 'silk', coins: 0 }, null, [], { cards: ['silk'] }, { cards: ['__proto__'], coins: 0 }]) x.no(0, { type: 'offer', place: 5, rev: x.rev(5), give: bad, get: t('spice'), ink: 'real' });
  x.done().to('candle'); x.no(0, { type: 'candlePick', place: 1, signer: 0 }); x.no(0, { type: 'candlePick', place: 1, signer: 2 }); x.no(0, { type: 'candlePick', place: 2, signer: 1 });
});
test('time runs out everywhere: the game still ends', () => {
  const x = table(); let n = 0; while (!x.s.result && n++ < 400) x.tick();
  assert.ok(x.s.result); eq(x.s.result.winners.length > 0, true); eq(x.view().swindle, null); eq(x.view().final.swindle, { none: true });
});
test('one extra minute, Mac only', () => { const x = bargain(HANDS), a = x.left(); x.ok(-1, { type: 'addMinute' }); assert.equal(x.left(), a + 60000); x.no(-1, { type: 'addMinute' }); });

test('secrecy: the same evening with one other ink and one other pick looks the same until the reveal', () => {
  const run = (ink, pick, patron) => {
    const x = bargain(HANDS, { state: { patrons: ['silk', 'wine', patron, 'tea'] } }), log = [], snap = () => log.push([x.view(), x.phone(0), x.phone(1), x.phone(3), x.events()]);
    x.offer(5, 2, t('spice'), t('silk'), ink); snap(); x.ok(2, { type: 'changeInk', place: 5, rev: x.rev(5), ink: ink === 'real' ? 'vanishing' : 'real' }).ok(2, { type: 'changeInk', place: 5, rev: x.rev(5), ink }); snap();
    x.agree(5, 0); snap(); x.offer(3, 3, t('tea'), t('spice')); snap(); x.agree(3, 2, 'real'); snap(); x.done(); snap(); x.ok(2, { type: 'candlePick', place: 5, signer: 0 }); if (pick) x.ok(2, { type: 'candlePick', pass: true }).ok(2, { type: 'candlePick', place: 3, signer: 3 }); snap();
    return { x, log };
  };
  const a = run('real', false, 'amber'), b = run('vanishing', true, 'spice'); eq(a.log, b.log);
  a.x.done(); b.x.done(); assert.notDeepEqual(a.x.view().show, b.x.view().show); // now the candles are public
});

// Whole games with robots plus nonsense. After every step `check` sees the state.
function evening(seed, check, styles) {
  const x = table(seed), rng = makeRng({ s: seed * 17 + 1 }), seen = [];
  for (let n = 0; !x.s.result; n++) {
    assert.ok(n < 5000, 'game does not end'); check(x, rng);
    const ph = x.st.phase, busy = SEATS.filter((i) => { const v = x.phone(i); return v.yourMove || (ph === 'bargain' && v.deals.some((d) => d.tile === 'answer' || d.tile === 'look')); });
    if (!styles && seen.length && rng.chance(0.2)) { const m = clone(rng.pick(seen)); if (rng.chance(0.5)) m[rng.pick(['place', 'rev', 'ink', 'signer', 'give'])] = rng.pick([1, 2, 5, -1, 'real', null, 'x', c(2), t('silk')]); if (rng.chance(0.4) && m.place >= 1 && m.place <= 6) m.rev = x.rev(m.place); x.s.act(rng.int(4), m); continue; }
    if (busy.length && rng.chance(styles ? 1 : 0.97)) { const i = rng.pick(busy), m = game.bot(x.phone(i), i, rng, styles && styles[i]); if (m) { seen.push(m); const r = x.s.act(i, m); assert.equal(r, null, JSON.stringify(m)); continue; } }
    x.tick();
  }
  check(x, rng); return x;
}
test(`invariants and honest red lines over ${MANY} random games`, () => {
  for (let seed = 1; seed <= MANY; seed++) {
    let last = 40, sums = null;
    evening(seed, (x) => {
      const s = x.st;
      for (const i of SEATS) {
        assert.ok(s.vials[i] >= 0 && s.coins[i] >= 0);
        if (s.phase !== 'patron' && s.phase !== 'deal') for (const w of [...G, 'coins']) assert.ok(R.lockedOf(s, i, w) <= R.heldOf(s, i, w));
        // every open offer can still be signed as it stands: nothing is left that could bounce
        assert.ok(s.vials[i] >= s.places.filter((p) => p.status === 'offered' && p.from === i && p.ink[p.seats.indexOf(i)] === 'vanishing').length);
        for (const p of s.places) if (p.status === 'offered' && p.from === i && p.ink[p.seats.indexOf(i)] === 'real') { const k = p.terms[p.seats.indexOf(i)]; for (const w of [...G, 'coins']) assert.ok((w === 'coins' ? k.coins : k.cards.filter((g) => g === w).length) <= R.heldOf(s, i, w) - R.lockedOf(s, i, w)); }
        for (const w of R.twiceOf(s, i)) assert.ok(s.places.some((p) => p.status === 'signed' && !p.torn && p.seats.includes(i) && p.ink[p.seats.indexOf(i)] === 'vanishing' && (w === 'coins' ? p.terms[p.seats.indexOf(i)].coins : p.terms[p.seats.indexOf(i)].cards.includes(w))));
      }
      if (['bargain', 'last', 'candle', 'show', 'reveal', 'market'].includes(s.phase)) assert.equal(s.cards.flat().length, 20);
      if (s.phase === 'market' && s.step === 'wait' && sums !== s.round) { sums = s.round; const coins = s.coins.reduce((a, b) => a + b), made = s.sums.reduce((a, r) => a + r.sales.total + r.bonus, 0); assert.equal(coins, last + made); last = coins; s.sums.forEach((r) => assert.equal(r.end, r.start + r.contracts + r.bonus + r.sales.total + r.debts)); }
    });
  }
});
test('secrecy: in any state, changing one player\'s hidden facts changes nobody else\'s view', () => {
  let looked = 0;
  for (let seed = 1; seed <= 25; seed++) evening(seed, (x, rng) => {
    const s = x.st; if (s.phase === 'end' || !rng.chance(0.4)) return;
    const i = rng.int(4), m = clone(s), early = !['swindle', 'unmask'].includes(s.phase) && !(s.phase === 'market' && (s.step === 'vials' || s.step === 'wait'));
    if (s.phase !== 'unmask' || s.order.indexOf(i) > s.at || (s.order[s.at] === i && s.step === 'envelope')) { m.patrons[i] = G.find((g) => !s.patrons.includes(g)); m.patronCoins[i] += 6; m.patronCards[i] += 3; }
    if (early) m.vials[i]++;
    m.realInk[i]++; m.fakeInk[i] += 2; if (m.next4) m.next4.reverse(); for (let r = s.round; r < 4; r++) m.twists[r] = { id: 'judge', good: null };
    if (s.phase === 'candle') { const p = s.places.find((q) => q.status === 'signed' && q.seats.some((y) => y !== i)); m.picks[i] = s.picks[i] ? null : { place: p.place, signer: p.seats.find((y) => y !== i) }; }
    m.places.forEach((p) => { const k = p.seats.indexOf(i); if (k >= 0) { if (p.ink[k] && !p.shown[k]) p.ink[k] = p.ink[k] === 'real' ? 'vanishing' : 'real'; if (p.returned && p.returned.seat === i) p.returned = null; } });
    eq(game.table(m), game.table(s)); for (const j of SEATS) if (j !== i) eq(game.phone(m, j), game.phone(s, j)); looked++;
  });
  assert.ok(looked > 1000, String(looked));
});
test('events never carry an ink before its reveal step', () => {
  for (let seed = 1; seed <= 30; seed++) evening(seed, (x) => { for (const e of x.events()) if (!['verdict', 'ink', 'move', 'unmask', 'total', 'swindle'].includes(e.name)) assert.doesNotMatch(JSON.stringify(e), /real|vanishing|patron|"ink"/); });
});
test('balance of four temperaments', () => {
  const kinds = ['honest', 'greedy', 'mixed', 'saver'], wins = {}; let sum = 0; const N = 120;
  for (let seed = 1; seed <= N; seed++) { const st = makeRng({ s: seed }).shuffle(kinds), x = evening(seed, () => {}, st), w = x.s.result.winners; w.forEach((i) => { wins[st[i]] = (wins[st[i]] || 0) + 1 / w.length; }); sum += x.view().final.rows.reduce((a, r) => a + r.total, 0) / 4; }
  console.log('wins in ' + N, wins, 'average score', (sum / N).toFixed(1));
  assert.ok(sum / N > 45 && sum / N < 110); for (const k of kinds) assert.ok(wins[k] / N > 0.06 && wins[k] / N < 0.5, k + ' ' + wins[k]);
});

// ---------- final review: two rounds worked out on paper first, then fed to the rules
const pickOf = (place, signer) => ({ type: 'candlePick', place, signer });
test('by hand: Gold Rush on tea in round 2, a red line, a torn contract and three fines', () => {
  const x = bargain(['silk silk tea spice wine', 'tea tea amber wine wine', 'silk spice spice amber amber', 'silk tea spice amber wine'],
    { round: 2, twist: { id: 'gold', good: 'tea' }, state: { patrons: ['tea', 'wine', 'silk', 'amber'], coins: [12, 9, 10, 4], vials: [2, 3, 1, 0] } });
  x.sign(1, 0, t('silk', 2), t('tea'), 'real', 1, 'real').sign(2, 1, t('tea tea'), t('amber', 3), 'vanishing', 2, 'real').sign(3, 2, t('silk'), t('silk'), 'real', 3, 'real');
  x.sign(4, 3, c(4), t('spice wine'), 'real', 0, 'vanishing').sign(5, 0, t('tea'), t('spice spice'), 'real', 2, 'vanishing');
  eq(x.view().players.map((p) => p.twice), [[], ['tea'], [], []]);
  x.done().to('candle').ok(0, pickOf(5, 2)).ok(1, pickOf(4, 3)).ok(2, pickOf(1, 1)).done().to('reveal');
  eq(x.view().reveal.order, [3, 4, 1, 2]); eq(x.st.order.map((o) => o.seats), [[2, 3], [0, 3], [0, 1], [2, 1]]);
  x.to('market', 'wait');
  eq(x.st.cards.map((h) => h.join(' ')), ['silk tea tea spice wine', 'silk tea amber amber wine wine', 'silk spice spice amber', 'silk tea spice amber wine']);
  eq(x.st.sums.map((r) => r.sales.total), [9, 9, 5, 6]); eq(x.st.sums.map((r) => r.bonus), [2, 2, 0, 0]); eq(x.st.sums.map((r) => r.contracts), [2, 5, -3, -4]); eq(x.st.sums.map((r) => r.debts), [3, 0, -6, 3]);
  eq(x.st.coins, [28, 25, 6, 9]); eq(x.st.patronCoins, [4, 4, 2, 2]); eq(x.st.pubVials, [1, 2, 0, 0]);
  eq([x.st.swindle.place, x.st.swindle.faker, x.st.swindle.size], [2, 1, 6]);
});
test('by hand: Full Basket in round 4, a card promised twice, one liar accused by all, and the final sums', () => {
  const x = bargain(['silk tea tea spice amber', 'silk silk spice wine wine', 'tea spice amber amber wine', 'silk tea spice amber wine'],
    { round: 4, twist: { id: 'basket', good: null }, state: { patrons: ['amber', 'spice', 'tea', 'silk'], coins: [3, 20, 8, 15], vials: [2, 1, 3, 1] } });
  x.sign(1, 0, t('tea'), t('wine'), 'real', 1, 'real').sign(5, 0, t('amber'), t('amber'), 'real', 2, 'real').sign(4, 0, t('amber'), t('wine'), 'vanishing', 3, 'vanishing').sign(6, 3, t('silk'), t('silk'), 'real', 1, 'vanishing');
  eq(x.view().players.map((p) => p.twice), [['amber'], [], [], []]);
  x.done().to('candle').ok(0, pickOf(6, 3)).ok(1, pickOf(4, 0)).ok(2, pickOf(4, 0)).ok(3, pickOf(4, 0)).done().to('reveal');
  eq(x.view().reveal.order, [1, 5, 6]); eq(x.view().players[0].twice, []);
  x.to('market', 'wait');
  eq(x.st.cards.map((h) => h.join(' ')), ['silk tea spice amber wine', 'silk silk silk tea spice wine', 'tea spice amber amber wine', 'tea spice amber wine']);
  eq(x.st.sums.map((r) => r.sales.total), [22, 18, 12, 8]); eq(x.st.sums.map((r) => r.bonus), [2, 2, 0, 0]); eq(x.st.sums.map((r) => r.debts), [-12, 3, 3, 6]); eq(x.st.coins, [15, 43, 23, 29]);
  eq(x.st.patronCoins, [2, 2, 2, 0]); eq(x.st.pubVials, [1, 0, 3, 0]);
  while (!x.s.result) x.tick();
  eq(SEATS.map((i) => x.view().final.rows.find((r) => r.seat === i).total), [18, 45, 28, 29]); eq(x.s.result.winners, [1]);
});
test('secrecy: refusals, results and the clock never depend on what somebody else is hiding', () => {
  // In a random state, flip everything seat i hides, then let the others try every kind of move in both worlds.
  let tried = 0;
  const probe = (st, j, a, seed) => {
    const m = clone(st), log = []; let timer = null;
    const ctx = { players: NAMES.map((name, seat) => ({ name, seat })), rng: makeRng({ s: seed }), timer: (ms, n) => { timer = [ms, n]; }, clearTimer() {}, timeLeft: () => 1000, emit: (n, d) => log.push([n, d]) };
    const r = game.action(m, j, clone(a), ctx); return { r: r === undefined ? null : r, log, timer, m };
  };
  for (let seed = 40; seed <= 46; seed++) evening(seed, (x, rng) => {
    const s = x.st; if (!['bargain', 'last', 'candle'].includes(s.phase) || !rng.chance(0.25)) return;
    const i = rng.int(4), m = clone(s); m.vials[i] = m.vials[i] ? 0 : 3; m.patrons[i] = G.find((g) => !s.patrons.includes(g));
    m.places.forEach((p) => { const k = p.seats.indexOf(i); if (k >= 0 && p.ink[k]) p.ink[k] = p.ink[k] === 'real' ? 'vanishing' : 'real'; });
    if (s.phase === 'candle') m.picks[i] = null;
    for (const j of SEATS) if (j !== i) for (const p of s.places) for (const a of [
      { type: 'offer', give: t('silk'), get: t('tea') }, { type: 'offer', give: c(2), get: t('wine wine') }, { type: 'offer', give: t('amber'), get: c(1) }, { type: 'agree' }, { type: 'refuse' }, { type: 'takeBack' }, { type: 'changeInk' }, { type: 'candlePick', signer: i }, { type: 'setDone', on: true }]) {
      const move = { place: p.place, rev: p.rev, ink: rng.chance(0.5) ? 'real' : 'vanishing', ...a }, A = probe(s, j, move, 1), B = probe(m, j, move, 1); tried++;
      assert.equal(A.r, B.r, JSON.stringify(move)); if (A.r) assert.doesNotMatch(A.r, /real|vanish|vial|lock|patron/i);
      if (A.m.phase === 'show' || A.m.phase === 'reveal') continue; // the round is being revealed now
      eq(A.log, B.log); eq(A.timer, B.timer); eq(game.table(A.m), game.table(B.m));
    }
  });
  assert.ok(tried > 2000, String(tried));
});
test('never stuck: any mix of sleeping phones still reaches the end, and a silent offer is refused', () => {
  for (let mask = 0; mask < 16; mask++) {
    const x = table(200 + mask), rng = makeRng({ s: mask + 1 }); let n = 0;
    while (!x.s.result) {
      assert.ok(n++ < 4000, 'stuck in ' + x.st.phase); const v = x.view();
      assert.ok(x.left() >= 0, 'a clock is always running');
      const awake = SEATS.filter((i) => !(mask & (1 << i)) && (x.phone(i).yourMove || x.phone(i).deals.some((d) => d.tile === 'answer')));
      const i = awake.length && rng.chance(0.9) ? rng.pick(awake) : null, a = i == null ? null : game.bot(x.phone(i), i, rng); if (a) x.ok(i, a); else x.tick();
      if (v.phase === 'candle') assert.ok(x.st.places.every((p) => p.status !== 'offered'));
    }
  }
});
test('the sums say who gave you nothing, only once the table has shown it; a shared win says so', () => {
  const x = worked().done().to('candle').done(); // place 5: Cleo fools Ana; place 6: Dan fools Ben
  while (x.st.phase !== 'market' || x.st.step !== 'wait') { SEATS.forEach((i) => assert.equal(x.phone(i).market, null)); x.tick(); }
  eq(SEATS.map((i) => x.phone(i).market.fooledBy), [[2], [3], [], []]);
  while (!x.s.result) x.tick();
  const s = clone(x.st); Object.assign(s, { coins: [60, 60, 40, 30], patronCoins: [4, 4, 0, 0], vials: [1, 1, 0, 0], fakeInk: [2, 2, 0, 9] });
  eq(SEATS.map((i) => [game.phone(s, i).result.won, game.phone(s, i).result.shared]), [[true, true], [true, true], [false, false], [false, false]]);
});
test('everybody ready at once, and the same tap twice, never skips a phase', () => {
  const x = table(9); SEATS.forEach((i) => x.ok(i, { type: 'ready' })); eq([x.st.phase, x.st.step], ['deal', 'twist']); x.no(0, { type: 'ready' });
  x.to('bargain'); SEATS.forEach((i) => x.ok(i, { type: 'setDone', on: true, phase: 'bargain' })); assert.equal(x.st.phase, 'market');
  x.no(3, { type: 'setDone', on: true, phase: 'bargain' }); x.no(3, { type: 'next' }); x.to('market', 'wait');
  SEATS.forEach((i) => x.ok(i, { type: 'next' })); eq([x.st.round, x.st.phase], [2, 'deal']); x.no(3, { type: 'next' });
});
test('empty hands and the fullest hand can be sold', () => {
  const x = bargain(HANDS, { round: 4 }); x.done().to('market', 'sell'); x.st.cards = [[], ['silk', 'silk', 'silk', 'silk', 'tea', 'tea', 'tea', 'tea', 'spice', 'spice', 'spice'], ['spice', 'amber', 'amber', 'amber', 'amber'], ['wine', 'wine', 'wine', 'wine']];
  eq(SEATS.map((i) => R.saleOf(x.st, i).total), [0, 52, 22, 20]); while (!x.s.result) x.tick();
});

// ---------- the words on the screens, drawn on a pretend page
test('the screens name what was promised twice, the last round and the tie-break', async () => {
  const P = await require('./audit/paper').open(), shown = [], phone = (x, i) => { const p = P.phone(x.phone(i), i); shown.push(p); return p; }, board = (v) => { const p = P.table(v); shown.push(p); return p; };
  const x = bargain(HANDS); x.sign(1, 0, t('tea'), t('silk'), 'real', 1, 'real').offer(5, 0, t('amber'), t('silk')).offer(4, 0, t('amber'), t('tea')).agree(5, 2);
  assert.match(phone(x, 0).text, /Your offer came back/); assert.match(phone(x, 0).tap('Your offer came back').text, /You promised amber to Cleo, so this offer came back/);
  assert.match(phone(x, 3).tap('Offer is off the table').text, /Ana promised the same to somebody else, so the offer went back/);
  x.offer(4, 0, t('amber'), t('tea'), 'vanishing').agree(4, 3); assert.match(phone(x, 3).text, /amber twice!/); assert.doesNotMatch(phone(x, 1).text, /twice!/); assert.match(phone(x, 2).text, /amber twice!/);
  x.done(); assert.equal(phone(x, 1).text.match(/amber twice!/g).length, 2);
  // a tapped name already counts: the phone says so for every pick, your own partner included
  assert.match(phone(x, 1).tap("Ana's name, promised to Ben").text, /Fake: win 3\. Honest: pay 3\. Torn up if fake\. Counts when time is up\./);
  assert.match(phone(x, 1).tap("Ana's name, promised to Cleo").text, /Fake: win 3\. Honest: pay 3\. Counts when time is up\. Tap again to undo\./);
  const l = bargain(HANDS, { round: 4 }), p = phone(l, 0); assert.match(p.text, /One card for one card/); assert.match(board(l.view()).text, /One card for one card.*No coins/); p.tap('Ben'); assert.match(p.text, /one card/); assert.doesNotMatch(p.text, /coin/);
  p.tap('Silk').tap('Tea'); assert.equal(p.root.querySelectorAll('button').filter((b) => b.attr['aria-pressed'] === 'true').length, 1, 'a second card replaces the first');
  l.to('unmask'); while (l.view().unmask.index < 3) l.tick(); assert.match(board(l.view()).text, /On a tie, whoever lied less wins/); while (!l.s.result) l.tick();
  const end = (lies) => { const s = clone(l.st); Object.assign(s, { coins: [60, 60, 40, 30], patronCoins: [4, 4, 0, 0], vials: [1, 1, 0, 0], fakeInk: lies }); return board(game.table(s)).text; };
  assert.match(end([5, 2, 0, 0]), /A tie! Fewer lies win: 2 against 5\./); assert.match(end([2, 2, 0, 0]), /Level on coins and on lies: 2 each/); assert.match(end([0, 0, 1, 0]), /not one lie between them/);
  assert.match(require('./meta.json').howToPlay[0], /Each round you get five new cards, swap, then sell all you hold/);
  assert.match(require('./meta.json').howToPlay.join(' '), /come back.*one card for one card.*On a tie, whoever signed less in vanishing ink/); shown.forEach((q) => q.close());
});

test('VIEWS.md examples have exactly the fields of the real views', () => {
  const real = {}, keep = (k, v) => { if (v) (real[k] = real[k] || []).push(clone(v)); };
  const x = worked(); const look = () => { const v = x.view(), p = x.phone(2); keep('table', v); keep('phone', p); for (const k of ['show', 'reveal', 'market', 'swindle', 'unmask', 'final']) keep(k, v[k]); v.history.forEach((h) => keep('history', h)); keep('phonecandle', p.candle); keep('phoneresult', p.result); };
  look(); x.done(); look(); x.ok(0, { type: 'candlePick', place: 3, signer: 2 }).ok(1, { type: 'candlePick', place: 6, signer: 3 }); look(); x.done(); look(); while (!x.s.result) { x.tick(); look(); }
  const keys = (v) => Object.keys(v).filter((k) => k !== '...').sort().join();
  const fits = (doc, got, at) => {
    if (doc === null || got === null || got === undefined || typeof doc !== 'object') return;
    if (Array.isArray(doc)) { assert.ok(Array.isArray(got), at); if (got[0] && typeof got[0] === 'object') doc.filter((d) => typeof d === 'object').forEach((d) => fits(d, got[0], at + '[]')); return; }
    if ('...' in doc) return; assert.equal(keys(doc), keys(got), at); for (const k in doc) fits(doc[k], got[k], at + '.' + k);
  };
  const md = fs.readFileSync(path.join(__dirname, 'VIEWS.md'), 'utf8'); let n = 0;
  for (const [, name, body] of md.matchAll(/```json (\w+)\n([\s\S]*?)```/g)) { const doc = JSON.parse(body); assert.ok(real[name], name); real[name].forEach((r) => fits(doc, r, name)); n++; }
  assert.equal(n, 11);
});
