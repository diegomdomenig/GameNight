'use strict';
// Vanishing Ink: all rules. Places are 1 to 6, seats 0 to 3. A place keeps its two seats lower first; `terms`, `ink` and `shown` run parallel to them.

const SEATS = [0, 1, 2, 3];
const GOODS = ['silk', 'tea', 'spice', 'amber', 'wine'];
const NAMES = { silk: 'Silk', tea: 'Tea', spice: 'Spice', amber: 'Amber', wine: 'Wine' };
const PATRONS = {
  silk: { good: 'silk', name: 'Madame Ruffle', line: 'I shall not be seen in cotton.' },
  tea: { good: 'tea', name: 'Colonel Steep', line: 'Civilisation is a hot drink.' },
  spice: { good: 'spice', name: 'Auntie Pepper', line: 'If nobody is crying, add more.' },
  amber: { good: 'amber', name: 'Professor Resin', line: 'The gnat inside is called Gerald.' },
  wine: { good: 'wine', name: 'Father Cork', line: 'For the cellar. Strictly for the cellar.' },
};
const TWISTS = {
  quiet: ['A quiet market', () => 'Enjoy it.'],
  gold: ['Gold Rush', (g) => `Everybody wants ${g.toLowerCase()}. It sells for double.`],
  rotten: ['Rotten Crates', (g) => `${g} has gone rotten. It sells for nothing, but patrons still pay for it.`],
  basket: ['Full Basket', (g, prize) => `Sell at least one of all five goods and earn ${prize} extra coins.`],
  pockets: ['Deep Pockets', () => 'You may promise up to 10 coins in a contract.'],
  insults: ['Cheap Insults', () => 'Accuse an honest signature and you pay only 1 coin.'],
  judge: ['Angry Judge', () => 'A caught faker pays 5 coins to each accuser.'],
  leaky: ['Leaky Bottle', () => 'Everybody finds one extra vanishing ink.'],
  honesty: ['Honesty Week', () => 'Real ink on both sides, different goods: 4 coins each instead of 2.'],
};
const PAIRS = [[0, 1], [1, 2], [2, 3], [0, 3], [0, 2], [1, 3]];
const SETS = [0, 1, 3, 6, 10];
const ROUNDS = 4, START_COINS = 10, START_VIALS = 2, PATRON_COINS = 2, HONEST = 2, FAKE = 3, WRONG = 3, BASKET = 6;
const T = { patron: 40000, twist: 5000, cards: 7000, bargain1: 240000, bargain: 150000, minute: 60000, last: 25000, candle: 45000, place: 3000, flame: 1500, result: 3500, tear: 4800,
  lift: 1600, first: 1600, second: 1600, move: 3000, swindled: 4500, sell: 2500, debts: 3500, vials: 2000, wait: 20000, swindle: 12000, noSwindle: 5000, envelope: 3500, unpatron: 3000, total: 2500 };
const four = (v) => SEATS.map(() => v);
const count = (list, x) => list.filter((y) => y === x).length;
const sorted = (cards) => GOODS.flatMap((g) => cards.filter((c) => c === g));
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// ---------- set-up and dealing
function drawPatrons(rng) { return rng.shuffle(GOODS).slice(0, 4); }
function drawTwists(rng) {
  const ids = rng.shuffle(Object.keys(TWISTS).filter((t) => t !== 'quiet')).slice(0, 3);
  // Not in round 4: Gold Rush (it would double twice) and Deep Pockets (no coins change hands there)
  const early = ['gold', 'pockets'], k = early.includes(ids[0]) ? 1 : 0;
  if (early.includes(ids[2])) [ids[k], ids[2]] = [ids[2], ids[k]];
  return [{ id: 'quiet', good: null }, ...ids.map((id) => ({ id, good: id === 'gold' || id === 'rotten' ? rng.pick(GOODS) : null }))];
}
function dealHands(rng) {
  const deck = GOODS.flatMap((g) => [g, g, g, g]);
  for (;;) {
    const d = rng.shuffle(deck), hands = SEATS.map((i) => sorted(d.slice(i * 5, i * 5 + 5)));
    if (hands.every((h) => GOODS.every((g) => count(h, g) <= 2))) return hands;
  }
}
const newPlace = (i) => ({ place: i + 1, seats: PAIRS[i].slice(), status: 'empty', rev: 0, live: false, from: null, offers: 0, terms: null, ink: [null, null], shown: [false, false], torn: false, last: null, returned: null, signNo: 0, moved: false });

// ---------- the round's prices and payments
const twist = (s) => (s.round ? s.twists[s.round - 1] : { id: 'quiet', good: null });
function pays(s) {
  const id = twist(s).id;
  return { fake: id === 'judge' ? 5 : FAKE, wrong: id === 'insults' ? 1 : WRONG, honest: id === 'honesty' ? HONEST * 2 : HONEST, basket: id === 'basket' ? BASKET * (s.round === ROUNDS ? 2 : 1) : 0 };
}
function price(s, good, n) {
  const t = twist(s), f = t.good !== good ? 1 : t.id === 'gold' ? 2 : 0;
  return SETS[n] * f * (s.round === ROUNDS ? 2 : 1);
}
// What one side of a contract may give. In the last round it is one card for one card, so that nobody can hand somebody else the win.
const limits = (s) => (s.round === ROUNDS ? { cards: 1, coins: 0 } : { cards: 2, coins: twist(s).id === 'pockets' ? 10 : 5 });
function saleOf(s, seat) {
  const sets = GOODS.map((good) => ({ good, count: count(s.cards[seat], good) })).filter((x) => x.count).map((x) => ({ ...x, coins: price(s, x.good, x.count) }));
  const basket = sets.length === 5 ? pays(s).basket : 0;
  return { sets, basket, total: basket + sets.reduce((a, x) => a + x.coins, 0) };
}
// Everybody pays from what they hold now, one coin at a time clockwise if it is not enough for all.
function settle(coins, debts) {
  const out = [];
  for (const from of SEATS) {
    const mine = [1, 2, 3].map((d) => debts.find((x) => x.from === from && x.to === (from + d) % 4)).filter(Boolean).map((x) => ({ from, to: x.to, owed: x.coins, paid: 0 }));
    let left = coins[from];
    for (let go = true; go && left > 0;) { go = false; for (const m of mine) if (left > 0 && m.paid < m.owed) { m.paid++; left--; go = true; } }
    out.push(...mine);
  }
  return out;
}

// ---------- promises, locks, double promises
const idx = (p, seat) => p.seats.indexOf(seat);
const other = (p, seat) => p.seats[1 - idx(p, seat)];
const signed = (s) => s.places.filter((p) => p.status === 'signed');
const standing = (s) => signed(s).filter((p) => !p.torn);
const amount = (terms, what) => (what === 'coins' ? terms.coins : count(terms.cards, what));
const promisedOf = (s, seat, what) => standing(s).reduce((a, p) => a + (p.seats.includes(seat) ? amount(p.terms[idx(p, seat)], what) : 0), 0);
const lockers = (s, seat, what) => signed(s).filter((p) => p.seats.includes(seat) && p.ink[idx(p, seat)] === 'real' && amount(p.terms[idx(p, seat)], what));
const lockedOf = (s, seat, what) => lockers(s, seat, what).reduce((a, p) => a + amount(p.terms[idx(p, seat)], what), 0);
const heldOf = (s, seat, what) => (what === 'coins' ? s.held.coins[seat] : count(s.held.cards[seat], what));
const freeOf = (s, seat, what) => heldOf(s, seat, what) - lockedOf(s, seat, what);
const WHATS = [...GOODS, 'coins'];
// An open offer in vanishing ink holds one of them until it is answered, so an offer never runs out of ink. `not`: a place to leave out.
const spareOf = (s, seat, not) => s.vials[seat] - s.places.filter((p) => p !== not && p.status === 'offered' && p.from === seat && p.ink[idx(p, seat)] === 'vanishing').length;
// May this seat sign these terms at place p in this ink? (private to that seat)
const inkWorks = (s, seat, terms, ink, p) => (ink === 'vanishing' ? spareOf(s, seat, p) > 0 : WHATS.every((w) => amount(terms, w) <= freeOf(s, seat, w)));
const twiceOf = (s, seat) => WHATS.filter((w) => promisedOf(s, seat, w) > heldOf(s, seat, w));
const isRed = (s, p) => p.seats.some((seat, i) => twiceOf(s, seat).some((w) => amount(p.terms[i], w)));

function note(s, kind, by, to, place) { s.logN++; s.log.push({ n: s.logN, kind, by, to, place }); s.log = s.log.slice(-6); }

// ---------- moving from phase to phase
function startDeal(s, ctx) {
  s.round++; s.phase = 'deal'; s.step = 'twist';
  if (s.round > 1) s.vials = s.vials.map((v) => v + 1 + (twist(s).id === 'leaky' ? 1 : 0));
  s.pubVials = s.vials.slice();
  s.cards = four(0).map(() => []);
  s.next4 = dealHands(ctx.rng);
  s.places = s.places.map((p, i) => ({ ...newPlace(i), rev: p.rev + 1 }));
  s.held = { cards: s.cards.map((c) => c.slice()), coins: s.coins.slice() };
  s.done = four(false); s.picks = four(null); s.ready = four(false); s.log = []; s.debts = []; s.signs = 0; s.minuteUsed = false;
  s.tests = []; s.at = 0; s.order = []; s.sums = SEATS.map((i) => ({ start: s.coins[i], contracts: 0, bonus: 0, sales: null, debts: null, end: null }));
  s.payments = []; s.vialsUsed = null; s.note = null;
  ctx.emit('deal', { round: s.round, twist: twist(s).id });
  ctx.timer(T.twist, 'deal');
}
function startBargain(s, ctx) {
  s.phase = 'bargain'; s.step = null; ctx.emit('market', { round: s.round });
  ctx.timer(s.round === 1 ? T.bargain1 : T.bargain, 'bargain');
}
function endBargain(s, ctx) {
  s.done = four(false);
  const open = s.places.some((p) => p.status === 'offered');
  for (const p of s.places) { if (p.status === 'offered') p.live = true; else if (p.status === 'empty') { p.status = 'closed'; p.rev++; } }
  if (!open) return afterSigning(s, ctx);
  s.phase = 'last'; ctx.emit('bell', { to: 'last' }); ctx.timer(T.last, 'last');
}
function endLast(s, ctx) {
  for (const p of s.places) {
    if (p.live && p.status === 'offered') { const by = other(p, p.from); clearOffer(p, 'expire', by); note(s, 'expire', by, other(p, by), p.place); ctx.emit('refuse', { place: p.place, by, to: other(p, by), auto: true }); }
    if (p.status === 'empty') { p.status = 'closed'; p.rev++; }
    p.live = false;
  }
  afterSigning(s, ctx);
}
function afterSigning(s, ctx) {
  s.places.forEach((p) => { p.returned = null; });
  if (!signed(s).length) { s.note = 'Nobody trusted anybody. Fair enough.'; ctx.emit('bell', { to: 'market' }); return startMarket(s, ctx); }
  s.phase = 'candle'; s.done = four(false);
  ctx.emit('bell', { to: 'candle' }); ctx.emit('dark', {}); ctx.timer(T.candle, 'candle');
}
function endCandle(s, ctx) {
  s.done = four(false);
  s.tests = [];
  for (const p of signed(s)) p.seats.forEach((signer) => {
    const testers = SEATS.filter((i) => s.picks[i] && s.picks[i].place === p.place && s.picks[i].signer === signer);
    if (testers.length) s.tests.push({ place: p.place, signer, testers, result: null, debts: [], tears: false });
  });
  if (!s.tests.length) { ctx.emit('trust', {}); return startReveal(s, ctx); }
  s.phase = 'show'; s.step = 'place'; s.at = 0;
  ctx.emit('candles', { tests: s.tests.map((t) => ({ place: t.place, signer: t.signer, testers: t.testers })) });
  ctx.timer(T.place, 'show');
}
function judge(s, ctx) {
  const t = s.tests[s.at], p = s.places[t.place - 1], i = idx(p, t.signer), fake = p.ink[i] === 'vanishing', coins = fake ? pays(s).fake : pays(s).wrong;
  t.result = fake ? 'fake' : 'real'; t.tears = fake && !p.torn;
  t.debts = t.testers.map((x) => (fake ? { from: t.signer, to: x, coins } : { from: x, to: t.signer, coins }));
  for (const d of t.debts) { const old = s.debts.find((x) => x.from === d.from && x.to === d.to); if (old) old.coins += d.coins; else s.debts.push({ ...d }); }
  p.shown[i] = true; if (fake) p.torn = true;
  // The other name on a torn contract is shown too, unless its own candle is still to come.
  if (p.torn && !s.tests.slice(s.at + 1).some((x) => x.place === p.place)) p.shown = [true, true];
  ctx.emit('verdict', { place: t.place, signer: t.signer, result: t.result, testers: t.testers, coins, tears: t.tears });
}
function startReveal(s, ctx) {
  const list = standing(s), red = list.filter((p) => isRed(s, p));
  if (!list.length) { s.note = 'Every contract went up in smoke.'; return startMarket(s, ctx); }
  s.order = [...list.filter((p) => !red.includes(p)), ...red].map((p) => {
    const reds = p.seats.map((seat, i) => twiceOf(s, seat).some((w) => amount(p.terms[i], w)));
    return { place: p.place, seats: reds[0] && !reds[1] ? [p.seats[1], p.seats[0]] : p.seats.slice(), red: reds[0] || reds[1] };
  });
  s.phase = 'reveal'; s.at = 0; lift(s, ctx);
}
function lift(s, ctx) { s.step = 'lift'; ctx.emit('lift', { place: s.order[s.at].place }); ctx.timer(T.lift, 'reveal'); }
// What a surviving contract does. Pure, so that tests and history can use it.
function outcomeOf(s, p) {
  const real = p.ink.map((k) => k === 'real'), [a, b] = p.terms, moves = [];
  p.seats.forEach((from, i) => { if (real[i]) moves.push({ from, to: p.seats[1 - i], cards: p.terms[i].cards.slice(), coins: p.terms[i].coins }); });
  const honest = real[0] && real[1] && a.cards.length > 0 && b.cards.length > 0 && !a.cards.some((g) => b.cards.includes(g));
  const out = { kind: honest ? 'honest' : real[0] && real[1] ? 'fair' : real[0] || real[1] ? 'swindle' : 'liars', faker: null, victim: null, bonus: honest ? pays(s).honest : 0, moves };
  if (out.kind === 'swindle') { out.faker = p.seats[real[0] ? 1 : 0]; out.victim = other(p, out.faker); }
  return out;
}
function deliver(s, p, ctx) {
  const o = outcomeOf(s, p);
  for (const m of o.moves) {
    for (const g of m.cards) { s.cards[m.from].splice(s.cards[m.from].indexOf(g), 1); s.cards[m.to].push(g); }
    s.coins[m.from] -= m.coins; s.coins[m.to] += m.coins; s.sums[m.from].contracts -= m.coins; s.sums[m.to].contracts += m.coins;
  }
  for (const i of p.seats) { s.cards[i] = sorted(s.cards[i]); s.coins[i] += o.bonus; s.sums[i].bonus += o.bonus; }
  if (o.faker != null) {
    const got = o.moves[0], size = 3 * got.cards.length + got.coins, best = s.swindle;
    if (!best || size > best.size || (size === best.size && (s.round > best.round || p.place > best.place))) s.swindle = { round: s.round, place: p.place, faker: o.faker, victim: o.victim, promised: copy(p.terms[idx(p, o.faker)]), got: copy(p.terms[idx(p, o.victim)]), size };
  }
  p.moved = true;
  ctx.emit('move', { place: p.place, kind: o.kind, moves: o.moves, bonus: o.bonus, faker: o.faker, victim: o.victim });
}
const copy = (t) => ({ cards: t.cards.slice(), coins: t.coins });
function startMarket(s, ctx) { s.phase = 'market'; s.step = 'sell'; s.at = 0; sell(s, ctx); }
function sell(s, ctx) {
  const i = s.at, sale = saleOf(s, i), n = count(s.cards[i], s.patrons[i]);
  s.sums[i].sales = sale; s.coins[i] += sale.total; s.patronCards[i] += n; s.patronCoins[i] += n * PATRON_COINS;
  ctx.emit('sale', { seat: i, ...sale }); ctx.timer(T.sell, 'market');
}
function payDebts(s, ctx) {
  s.step = 'debts'; s.payments = settle(s.coins, s.debts); s.debts = []; s.sums.forEach((x) => { x.debts = 0; });
  for (const p of s.payments) { s.coins[p.from] -= p.paid; s.coins[p.to] += p.paid; s.sums[p.from].debts -= p.paid; s.sums[p.to].debts += p.paid; }
  ctx.emit('payments', { payments: s.payments }); ctx.timer(T.debts, 'market');
}
function countVials(s, ctx) {
  s.step = 'vials'; s.sums.forEach((x, i) => { if (x.debts == null) x.debts = 0; });
  s.vialsUsed = SEATS.map((i) => s.pubVials[i] - s.vials[i]); s.pubVials = s.vials.slice();
  s.history.push({ round: s.round, twist: twistView(s),
    contracts: signed(s).map((p) => { const o = outcomeOf(s, p); return { place: p.place, torn: p.torn, kind: p.torn ? 'torn' : o.kind, bonus: p.torn ? 0 : o.bonus, faker: p.torn ? null : o.faker, victim: p.torn ? null : o.victim, sides: p.seats.map((seat, i) => ({ seat, ...copy(p.terms[i]), ink: p.ink[i] })) }; }),
    tests: s.tests.map((t) => ({ place: t.place, signer: t.signer, testers: t.testers, result: t.result })),
    sales: s.sums.map((x) => x.sales.total), coins: s.coins.slice(), vialsUsed: s.vialsUsed });
  ctx.emit('vials', { used: s.vialsUsed }); ctx.timer(T.vials, 'market');
}
function afterMarket(s, ctx) {
  if (s.round < ROUNDS) return startDeal(s, ctx);
  s.phase = 'swindle'; s.step = null; ctx.emit('swindle', swindleView(s)); ctx.timer(s.swindle ? T.swindle : T.noSwindle, 'swindle');
}
function startUnmask(s, ctx) { s.phase = 'unmask'; s.at = 0; s.order = unmaskOrder(s.coins); envelope(s, ctx); }
const unmaskOrder = (coins) => SEATS.slice().sort((a, b) => coins[a] - coins[b] || a - b);
function envelope(s, ctx) { s.step = 'envelope'; ctx.emit('envelope', { seat: s.order[s.at] }); ctx.timer(T.envelope, 'unmask'); }
const totalOf = (s, i) => s.coins[i] + s.patronCoins[i] + s.vials[i];
function finalOf(s) {
  const cmp = (a, b) => totalOf(s, b) - totalOf(s, a) || s.fakeInk[a] - s.fakeInk[b]; // level on coins: fewer signatures in vanishing ink
  const list = SEATS.slice().sort((a, b) => cmp(a, b) || a - b), top = totalOf(s, list[0]);
  const winners = list.filter((i) => cmp(i, list[0]) === 0), level = list.filter((i) => totalOf(s, i) === top);
  const share = (i) => { const n = s.realInk[i] + s.fakeInk[i]; return n ? s.realInk[i] / n : -1; };
  const t = SEATS.filter((i) => share(i) >= 0).sort((a, b) => share(b) - share(a) || s.realInk[b] - s.realInk[a]);
  const best = t.filter((i) => share(i) === share(t[0]) && s.realInk[i] === s.realInk[t[0]]), most = Math.max(...s.fakeInk);
  return {
    rows: list.map((seat) => ({ seat, place: 1 + list.filter((x) => cmp(x, seat) < 0).length, coins: s.coins[seat], patron: PATRONS[s.patrons[seat]], cards: s.patronCards[seat], patronCoins: s.patronCoins[seat], vials: s.vials[seat], total: totalOf(s, seat), lies: s.fakeInk[seat] })),
    winners, tieBreak: winners.length > 1 ? 'shared' : level.length > 1 ? 'lies' : null, orphan: GOODS.find((g) => !s.patrons.includes(g)),
    awards: { trustworthy: { seats: best, real: best.length ? s.realInk[best[0]] : 0, signed: best.length ? s.realInk[best[0]] + s.fakeInk[best[0]] : 0 }, shameless: { seats: most ? SEATS.filter((i) => s.fakeInk[i] === most) : [], count: most } },
    swindle: swindleView(s),
  };
}

// ---------- moves
function clearOffer(p, kind, by) { p.status = 'empty'; p.rev++; p.from = null; p.terms = null; p.ink = [null, null]; p.last = { kind, by }; p.returned = null; }
// why: null if the sender took it back, else { with, what }: the goods just signed away to somebody else
function takeBack(s, p, why, ctx) {
  const by = p.from, to = other(p, by), i = idx(p, by), kept = { seat: by, give: p.terms[i], get: p.terms[1 - i], why }, kind = why ? 'back' : 'takeBack';
  clearOffer(p, kind, by); p.returned = kept;
  note(s, kind, by, to, p.place); ctx.emit('takeBack', { place: p.place, by, to }); undone(s, by, ctx);
}
// Whoever signs something away gets back their other open offers of it, if they do not own enough for both. This looks at
// public facts only, so it tells nobody which ink was used; and no open offer can ever become impossible to sign.
function handBack(s, p, ctx) {
  for (const seat of p.seats) for (const q of s.places) if (q.status === 'offered' && q.from === seat) {
    const mine = q.terms[idx(q, seat)], what = WHATS.filter((w) => amount(mine, w) && amount(p.terms[idx(p, seat)], w) && promisedOf(s, seat, w) + amount(mine, w) > heldOf(s, seat, w));
    if (what.length) takeBack(s, q, { with: other(p, seat), what }, ctx);
  }
}
function undone(s, seat, ctx) { if (s.phase === 'bargain' && s.done[seat]) { s.done[seat] = false; ctx.emit('done', { seat, on: false }); } }
function readTerms(s, seat, t, who) {
  if (!t || typeof t !== 'object' || Array.isArray(t) || !has(t, 'cards') || !has(t, 'coins') || !Array.isArray(t.cards)) return 'That deal is not written properly.';
  const max = limits(s);
  if (max.cards === 1 && (t.cards.length > 1 || t.coins)) return 'Last round: one card for one card, no coins.';
  if (t.cards.length > max.cards) return `${max.cards} cards at most on each side.`;
  if (!t.cards.every((c) => typeof c === 'string' && GOODS.includes(c))) return 'That deal is not written properly.';
  if (!Number.isInteger(t.coins) || t.coins < 0) return 'That deal is not written properly.';
  if (t.coins > max.coins) return `${max.coins} coins at most on each side.`;
  if (!t.cards.length && !t.coins) return 'Each side must give something.';
  if (WHATS.some((w) => amount(t, w) > heldOf(s, seat, w))) return `${who} not have that on the table.`;
  return { cards: sorted(t.cards), coins: t.coins };
}
const DEALS = ['offer', 'agree', 'refuse', 'takeBack', 'changeInk'];
function dealMove(s, seat, a, ctx) {
  if (s.phase !== 'bargain' && s.phase !== 'last') return 'Haggling is over for this round.';
  if (!Number.isInteger(a.place) || a.place < 1 || a.place > 6) return 'There is no such contract.';
  const p = s.places[a.place - 1], i = idx(p, seat);
  if (i < 0) return 'That contract is between other people.';
  if (!Number.isInteger(a.rev)) return 'Look at the deal again.';
  const them = other(p, seat), name = ctx.players[them].name;
  if (p.status === 'signed') return 'Too late. It is signed.';
  if (p.status === 'closed' || (s.phase === 'last' && !p.live)) return 'That contract is closed for this round.';
  if (a.rev !== p.rev) {
    if (a.type === 'offer' && p.status === 'offered' && p.from === them && p.last.kind === 'offer') return `${name}'s offer got here first.`;
    if (p.status === 'offered') return p.from === them ? `${name} changed the deal. Look again.` : 'That deal has changed. Look again.';
    return p.last && ['takeBack', 'back'].includes(p.last.kind) && p.last.by === them ? `${name}'s offer is off the table.` : 'That offer is gone. Look again.';
  }
  if (a.type !== 'refuse' && a.type !== 'takeBack' && a.ink !== 'real' && a.ink !== 'vanishing') return 'Pick one of the two bottles.';
  if (a.type === 'offer') {
    const give = readTerms(s, seat, a.give, 'You do'); if (typeof give === 'string') return give;
    const get = readTerms(s, them, a.get, `${name} does`); if (typeof get === 'string') return get;
    if (!inkWorks(s, seat, give, a.ink, p)) return 'That bottle will not work. Peek again.';
    const kind = p.status === 'empty' ? 'offer' : p.from === seat ? 'change' : 'counter';
    p.status = 'offered'; p.rev++; p.from = seat; p.offers++; p.last = { kind, by: seat }; p.returned = null;
    p.terms = i ? [get, give] : [give, get]; p.ink = [null, null]; p.ink[i] = a.ink;
    note(s, kind, seat, them, p.place); ctx.emit('offer', { place: p.place, by: seat, to: them, kind }); undone(s, seat, ctx);
    return undefined;
  }
  if (p.status !== 'offered') return 'There is no offer here yet.';
  if (a.type === 'takeBack' || a.type === 'changeInk') {
    if (p.from !== seat) return 'That is not your offer.';
    if (a.type === 'takeBack') { takeBack(s, p, null, ctx); return undefined; }
    if (!inkWorks(s, seat, p.terms[i], a.ink, p)) return 'That bottle will not work. Peek again.';
    p.ink[i] = a.ink; return undefined;
  }
  if (p.from === seat) return `It is ${name}'s turn to answer.`;
  if (a.type === 'refuse') {
    clearOffer(p, 'refuse', seat); note(s, 'refuse', seat, them, p.place); ctx.emit('refuse', { place: p.place, by: seat, to: them, auto: false }); undone(s, seat, ctx);
    if (s.phase === 'last') { p.status = 'closed'; p.live = false; }
    return signingOver(s, ctx);
  }
  if (!inkWorks(s, seat, p.terms[i], a.ink, p)) return 'That bottle will not work. Peek again.';
  const before = p.seats.map((x) => twiceOf(s, x));
  p.ink[i] = a.ink; p.status = 'signed'; p.rev++; p.live = false; p.signNo = ++s.signs; p.last = { kind: 'sign', by: seat };
  p.seats.forEach((x, k) => { if (p.ink[k] === 'vanishing') { s.vials[x]--; s.fakeInk[x]++; } else s.realInk[x]++; });
  handBack(s, p, ctx); note(s, 'sign', seat, them, p.place); ctx.emit('sign', { place: p.place, by: seat, to: them }); undone(s, seat, ctx);
  p.seats.forEach((x, k) => twiceOf(s, x).filter((w) => !before[k].includes(w)).forEach((what) => ctx.emit('twice', { seat: x, what })));
  return signingOver(s, ctx);
}
function signingOver(s, ctx) {
  if (s.phase === 'bargain') { if (s.places.every((p) => p.status === 'signed')) endBargain(s, ctx); }
  else if (!s.places.some((p) => p.live)) endLast(s, ctx);
}

function action(s, seat, a, ctx) {
  if (a.type === 'addMinute') {
    if (seat !== -1) return 'Only the Mac can add a minute.';
    if (s.phase !== 'bargain') return 'There is no haggling to extend.';
    if (s.minuteUsed) return 'The extra minute is already used.';
    s.minuteUsed = true; ctx.emit('minute', {}); ctx.timer(ctx.timeLeft() + T.minute, 'bargain'); return undefined;
  }
  if (!SEATS.includes(seat)) return 'Use your phone for that.';
  if (DEALS.includes(a.type)) return dealMove(s, seat, a, ctx);
  if (a.type === 'ready') {
    if (s.phase !== 'patron') return 'The patrons have left already.';
    if (s.ready[seat]) return 'You have already met your patron.';
    s.ready[seat] = true; ctx.emit('ready', { seat }); if (s.ready.every(Boolean)) startDeal(s, ctx); return undefined;
  }
  if (a.type === 'setDone') {
    if (s.phase !== 'bargain' && s.phase !== 'candle') return 'That part is over.';
    if (typeof a.on !== 'boolean') return 'Not now.';
    if (a.phase !== undefined && a.phase !== s.phase) return 'That part is over.'; // a tap that arrives just after the bell
    if (s.done[seat] !== a.on) { s.done[seat] = a.on; ctx.emit('done', { seat, on: a.on }); }
    if (s.done.every(Boolean)) (s.phase === 'bargain' ? endBargain : endCandle)(s, ctx);
    return undefined;
  }
  if (a.type === 'candlePick') {
    if (s.phase !== 'candle') return 'Too late to accuse in this round.';
    if (a.pass === true) { s.picks[seat] = null; return undefined; }
    if (!Number.isInteger(a.place) || a.place < 1 || a.place > 6 || !SEATS.includes(a.signer)) return 'There is no such signature.';
    const p = s.places[a.place - 1];
    if (p.status !== 'signed' || !p.seats.includes(a.signer)) return 'There is no such signature.';
    if (a.signer === seat) return 'You cannot test your own signature.';
    s.picks[seat] = { place: a.place, signer: a.signer }; return undefined;
  }
  if (a.type === 'next') {
    if (s.phase !== 'market' || s.step !== 'wait') return 'Wait for the coins to settle.';
    if (s.ready[seat]) return 'You are ready already.';
    s.ready[seat] = true; ctx.emit('next', { seat }); if (s.ready.every(Boolean)) afterMarket(s, ctx); return undefined;
  }
  return 'You cannot do that.';
}

function timeout(s, name, ctx) {
  if (s.phase === 'patron') return startDeal(s, ctx);
  if (s.phase === 'deal') {
    if (s.step === 'cards') return startBargain(s, ctx);
    s.step = 'cards'; s.cards = s.next4; s.next4 = null; s.held.cards = s.cards.map((c) => c.slice());
    ctx.emit('cards', { round: s.round }); return ctx.timer(T.cards, 'deal');
  }
  if (s.phase === 'bargain') return endBargain(s, ctx);
  if (s.phase === 'last') return endLast(s, ctx);
  if (s.phase === 'candle') return endCandle(s, ctx);
  if (s.phase === 'show') {
    if (s.step === 'flame') { s.step = 'result'; judge(s, ctx); return ctx.timer(s.tests[s.at].tears ? T.tear : T.result, 'show'); }
    if (s.step === 'result' && ++s.at >= s.tests.length) return startReveal(s, ctx);
    s.step = 'flame'; ctx.emit('flame', { place: s.tests[s.at].place, signer: s.tests[s.at].signer }); return ctx.timer(T.flame, 'show');
  }
  if (s.phase === 'reveal') {
    const o = s.order[s.at], p = s.places[o.place - 1];
    if (s.step === 'lift' || s.step === 'first') {
      const k = s.step === 'lift' ? 0 : 1, i = idx(p, o.seats[k]);
      s.step = k ? 'second' : 'first'; p.shown[i] = true;
      ctx.emit('ink', { place: p.place, seat: o.seats[k], ink: p.ink[i] }); return ctx.timer(T[s.step], 'reveal');
    }
    if (s.step === 'second') { s.step = 'move'; deliver(s, p, ctx); return ctx.timer(outcomeOf(s, p).kind === 'swindle' ? T.swindled : T.move, 'reveal'); }
    if (++s.at < s.order.length) return lift(s, ctx);
    return startMarket(s, ctx);
  }
  if (s.phase === 'market') {
    if (s.step === 'sell') { if (++s.at < 4) return sell(s, ctx); return s.debts.length ? payDebts(s, ctx) : countVials(s, ctx); }
    if (s.step === 'debts') return countVials(s, ctx);
    if (s.step === 'vials') { s.step = 'wait'; s.sums.forEach((x, i) => { x.end = s.coins[i]; }); return ctx.timer(T.wait, 'market'); }
    return afterMarket(s, ctx);
  }
  if (s.phase === 'swindle') return startUnmask(s, ctx);
  if (s.phase === 'unmask') {
    const seat = s.order[s.at];
    if (s.step === 'envelope') { s.step = 'patron'; ctx.emit('unmask', { seat, good: s.patrons[seat], patronCoins: s.patronCoins[seat] }); return ctx.timer(T.unpatron, 'unmask'); }
    if (s.step === 'patron') { s.step = 'total'; ctx.emit('total', { seat, vials: s.vials[seat], total: totalOf(s, seat) }); return ctx.timer(T.total, 'unmask'); }
    if (++s.at < 4) return envelope(s, ctx);
    s.phase = 'end'; s.step = null; ctx.emit('finish', { winners: finalOf(s).winners });
  }
  return undefined;
}

// ---------- views
const OPEN = ['bargain', 'last', 'candle', 'show'];
function twistView(s) { const t = twist(s), [name, text] = TWISTS[t.id]; return { id: t.id, name, text: text(t.good ? NAMES[t.good] : '', pays(s).basket), good: t.good }; }
function waiting(s) {
  if (s.phase === 'patron' || (s.phase === 'market' && s.step === 'wait')) return SEATS.filter((i) => !s.ready[i]);
  if (s.phase === 'bargain' || s.phase === 'candle') return SEATS.filter((i) => !s.done[i]);
  if (s.phase === 'last') return SEATS.filter((i) => s.places.some((p) => p.status === 'offered' && p.from !== i && p.seats.includes(i)));
  return [];
}
const swindleView = (s) => (s.swindle ? { none: false, ...s.swindle } : { none: true });
const reds = (s, seat) => (OPEN.includes(s.phase) || s.phase === 'reveal' ? twiceOf(s, seat) : []);
const redIn = (s, seat, terms) => reds(s, seat).filter((w) => amount(terms, w));
// How this player's signatures of finished rounds turned out: public memory.
function recordOf(s, i) {
  const all = s.history.flatMap((h) => h.contracts).flatMap((c) => c.sides).filter((x) => x.seat === i), real = all.filter((x) => x.ink === 'real').length;
  return { real, vanishing: all.length - real };
}
function common(s) {
  return {
    phase: s.phase, round: s.round, rounds: ROUNDS, lastRound: s.round === ROUNDS, twist: s.round ? twistView(s) : null,
    limits: limits(s), pays: pays(s), prices: Object.fromEntries(GOODS.map((g) => [g, SETS.map((_, n) => price(s, g, n))])),
    players: SEATS.map((i) => {
      const out = OPEN.includes(s.phase) ? standing(s).filter((p) => p.seats.includes(i)).map((p) => p.terms[idx(p, i)]) : [];
      return { seat: i, coins: s.coins[i], cards: s.cards[i], vials: s.pubVials[i], done: s.done[i], promised: sorted(out.flatMap((t) => t.cards)), promisedCoins: out.reduce((a, t) => a + t.coins, 0), twice: reds(s, i), record: recordOf(s, i) };
    }),
  };
}
function tags(s) { const t = {}; let n = 0; if (s.phase === 'candle' || s.phase === 'show') for (const p of signed(s)) for (const x of p.seats) t[p.place + ':' + x] = ++n; return t; }
function linesOf(s) {
  if (!OPEN.includes(s.phase)) return [];
  const out = [], used = {};
  const list = [...standing(s).sort((a, b) => a.signNo - b.signNo), ...s.places.filter((p) => p.status === 'offered')];
  for (const p of list) p.seats.forEach((seat, i) => {
    const t = p.terms[i], pencil = p.status === 'offered', red = pencil ? [] : redIn(s, seat, t), add = (what, card, coins) => out.push({ place: p.place, seat, what, card, coins, pencil, twice: red.includes(what) });
    for (const g of t.cards) { const k = seat + g, n = used[k] || 0; used[k] = n + 1; add(g, s.held.cards[seat].indexOf(g) + (n % count(s.held.cards[seat], g)), 0); }
    if (t.coins) add('coins', null, t.coins);
  });
  return out;
}
function showView(s) {
  const t = tags(s);
  return { step: s.step, index: s.at, total: s.tests.length, tests: s.tests.map((x) => ({ place: x.place, signer: x.signer, other: other(s.places[x.place - 1], x.signer), tag: t[x.place + ':' + x.signer], testers: x.testers, result: x.result, debts: x.debts, tears: x.tears })) };
}
function revealView(s) {
  const o = s.order[s.at];
  return { step: s.step, index: s.at, total: s.order.length, order: s.order.map((x) => x.place), place: o.place, seats: o.seats, red: o.red, outcome: s.step === 'move' ? outcomeOf(s, s.places[o.place - 1]) : null };
}
function unmaskView(s) {
  const rows = s.order.map((seat, k) => {
    const a = k < s.at || (k === s.at && s.step !== 'envelope'), b = k < s.at || (k === s.at && s.step === 'total');
    return { seat, coins: s.coins[seat], patron: a ? PATRONS[s.patrons[seat]] : null, cards: a ? s.patronCards[seat] : null, patronCoins: a ? s.patronCoins[seat] : null, vials: b ? s.vials[seat] : null, total: s.coins[seat] + (a ? s.patronCoins[seat] : 0) + (b ? s.vials[seat] : 0) };
  });
  return { step: s.step, index: s.at, seat: s.order[s.at], order: s.order, rows, ranking: rows.slice().sort((x, y) => y.total - x.total || x.seat - y.seat).map((r) => r.seat) };
}
const sumRow = (s, i) => ({ seat: i, ...s.sums[i] });
function table(s) {
  const top = Math.max(...s.coins), t = tags(s);
  return {
    ...common(s), waiting: waiting(s), leaders: s.coins.every((c) => c === top) ? [] : SEATS.filter((i) => s.coins[i] === top),
    places: s.places.map((p) => ({
      place: p.place, seats: p.seats, status: p.status, rev: p.rev, live: p.live, from: p.from, to: p.from == null ? null : other(p, p.from), offers: p.offers, torn: p.torn, last: p.last,
      sides: p.terms && p.seats.map((seat, i) => ({ seat, cards: p.terms[i].cards, coins: p.terms[i].coins, signed: p.status === 'signed' || p.from === seat, twice: p.status === 'signed' && !p.torn ? redIn(s, seat, p.terms[i]) : [], tag: t[p.place + ':' + seat] || null, ink: p.shown[i] ? p.ink[i] : null })),
    })),
    lines: linesOf(s), log: s.log, debts: s.debts, history: s.history,
    deal: s.phase === 'deal' ? { step: s.step } : null,
    bargain: s.phase === 'bargain' ? { minuteUsed: s.minuteUsed } : null,
    show: s.phase === 'show' ? showView(s) : null,
    reveal: s.phase === 'reveal' ? revealView(s) : null,
    market: s.phase === 'market' ? { step: s.step, seat: s.step === 'sell' ? s.at : null, note: s.note, sums: SEATS.map((i) => sumRow(s, i)), payments: s.payments, vialsUsed: s.vialsUsed, ready: SEATS.filter((i) => s.ready[i]) } : null,
    swindle: s.phase === 'swindle' ? swindleView(s) : null,
    unmask: s.phase === 'unmask' ? unmaskView(s) : null,
    final: s.phase === 'end' ? finalOf(s) : null,
  };
}
function dealView(s, seat, p) {
  const i = idx(p, seat), w = other(p, seat), sent = p.status === 'offered' && p.from === seat, sig = p.status === 'signed';
  const r = p.returned && p.returned.seat === seat ? p.returned : null;
  return {
    place: p.place, with: w, status: p.status, tile: p.status === 'empty' ? 'write' : p.status === 'offered' ? (sent ? 'waiting' : 'answer') : p.status,
    rev: p.rev, live: p.live, from: p.from, offers: p.offers, last: p.last, give: p.terms && copy(p.terms[i]), get: p.terms && copy(p.terms[1 - i]),
    giveTwice: sig && !p.torn ? redIn(s, seat, p.terms[i]) : [], getTwice: sig && !p.torn ? redIn(s, w, p.terms[1 - i]) : [],
    mine: { ink: p.ink[i], returned: r && { give: r.give, get: r.get, why: r.why } },
  };
}
function secretsOf(s, seat) {
  const mine = s.places.filter((p) => p.seats.includes(seat));
  return {
    patron: PATRONS[s.patrons[seat]], patronCards: s.patronCards[seat], patronCoins: s.patronCoins[seat], vials: s.vials[seat], spare: spareOf(s, seat),
    free: Object.fromEntries(WHATS.map((w) => [w, freeOf(s, seat, w)])),
    locked: WHATS.map((what) => ({ what, count: lockedOf(s, seat, what), with: lockers(s, seat, what).map((p) => other(p, seat)) })).filter((x) => x.count),
    inks: mine.filter((p) => p.ink[idx(p, seat)]).map((p) => ({ place: p.place, with: other(p, seat), ink: p.ink[idx(p, seat)], status: p.status })),
  };
}
function phone(s, seat) {
  const t = tags(s), f = s.phase === 'end' ? finalOf(s) : null, row = f && f.rows.find((r) => r.seat === seat);
  return {
    ...common(s), yourMove: waiting(s).includes(seat), you: seat, done: s.done[seat], ready: s.ready[seat], secrets: secretsOf(s, seat),
    deals: ['patron', 'swindle', 'unmask', 'end'].includes(s.phase) ? [] : [1, 2, 3].map((d) => dealView(s, seat, s.places.find((p) => p.seats.includes(seat) && p.seats.includes((seat + d) % 4)))),
    candle: s.phase === 'candle' ? { choices: signed(s).flatMap((p) => p.seats.map((x, i) => ({ place: p.place, signer: x, other: other(p, x), tag: t[p.place + ':' + x], ...copy(p.terms[i]), twice: redIn(s, x, p.terms[i]), vials: s.pubVials[x] }))).filter((c) => c.signer !== seat), pick: s.picks[seat] } : null,
    market: s.phase === 'market' && s.step === 'wait' ? { ...sumRow(s, seat), payments: s.payments.filter((p) => p.from === seat || p.to === seat),
      fooledBy: standing(s).filter((p) => p.seats.includes(seat) && outcomeOf(s, p).victim === seat).map((p) => other(p, seat)) } : null,
    result: row ? { place: row.place, won: f.winners.includes(seat), shared: f.winners.includes(seat) && f.winners.length > 1, coins: row.coins, patronCoins: row.patronCoins, vials: row.vials, total: row.total, vanishing: s.fakeInk[seat], thanks: s.fakeInk[seat] ? 'Thank you for your business.' : 'Thank you for your honesty.' } : null,
  };
}
function over(s) {
  if (s.phase !== 'end') return null;
  const f = finalOf(s), w = f.rows[0], n = s.fakeInk[w.seat], top = Math.max(...s.coins), bare = finalOf({ ...s, patronCoins: four(0) }).winners; // who would win without any patrons
  const parts = `${w.total} coins: ${w.coins} on the table, ${w.patronCoins} from the patron, ${w.vials} for unused ink.`;
  let headline = 'A fortune in mixed ink', detail = parts;
  if (f.winners.length > 1) { headline = 'A shared fortune'; detail = `${w.total} coins each, and just as many vanishing signatures. Divide it fairly.`; }
  else if (!n) headline = s.realInk[w.seat] ? 'Honesty pays, for once' : 'Rich without signing a thing';
  else if (s.coins[w.seat] < top) headline = bare.length === 1 && bare[0] === w.seat ? 'Saved by the ink never used' : 'The patron made the difference';
  else if (f.awards.shameless.seats.includes(w.seat)) headline = 'Crime pays rather well';
  if (f.tieBreak === 'lies') detail += ' Level on coins, but signed less in vanishing ink.';
  return { headline, detail, winners: f.winners };
}

// ---------- the robot. It sees only its own phone. `style` is for tests; otherwise its patron sets its temper.
const TEMPER = { silk: 'mixed', tea: 'greedy', spice: 'honest', amber: 'saver', wine: 'mixed' };
function worth(v, cards, mine) {
  return GOODS.reduce((a, g) => { const n = count(cards, g); return a + v.prices[g][Math.min(n, 4)] + (mine && g === v.secrets.patron.good ? n * PATRON_COINS : 0); }, 0)
    + (GOODS.every((g) => cards.includes(g)) ? v.pays.basket : 0);
}
const minus = (cards, gone) => { const out = cards.slice(); for (const g of gone) { const i = out.indexOf(g); if (i >= 0) out.splice(i, 1); } return out; };
const canReal = (v, t) => WHATS.every((w) => amount(t, w) <= v.secrets.free[w]);
// How honest somebody has looked so far. In the last round everybody with a full shelf of bottles is suspect.
const faith = (v, p) => (p.vials ? (2.8 + p.record.real) / (4 + p.record.real + p.record.vanishing) * (v.lastRound && p.vials > 2 ? 0.7 : 1) : 1);
const swapBonus = (v, a, b) => (a.cards.length && b.cards.length && !a.cards.some((g) => b.cards.includes(g)) ? v.pays.honest : 0);
// What this seat expects to gain from a deal, if it signs with this ink.
function gainFrom(v, d, give, get, ink) {
  let hand = v.players[v.you].cards;
  for (const x of v.deals) if (x !== d && x.status === 'signed') hand = (x.mine.ink === 'real' ? minus(hand, x.give.cards) : hand).concat(x.get.cards);
  const now = worth(v, hand, true), trust = faith(v, v.players[d.with]) * (d.getTwice.length ? 0.7 : 1);
  if (ink === 'real') { const left = minus(hand, give.cards); return trust * (worth(v, left.concat(get.cards), true) + get.coins + swapBonus(v, give, get)) + (1 - trust) * worth(v, left, true) - give.coins - now; }
  const mine = v.players[v.you], doubled = WHATS.some((w) => amount(give, w) && amount(give, w) + (w === 'coins' ? mine.promisedCoins : count(mine.promised, w)) > (w === 'coins' ? mine.coins : count(mine.cards, w)));
  const risk = doubled ? 0.4 : 0.2;
  return (1 - risk) * trust * (worth(v, hand.concat(get.cards), true) + get.coins - now) - risk * v.pays.fake - 1.5;
}
function chooseInk(v, d, give, get, rng, style) {
  const real = canReal(v, give), fake = v.secrets.spare > 0;
  if (!real && !fake) return null;
  if (!real) return style === 'honest' ? null : 'vanishing';
  if (!fake || style === 'honest') return 'real';
  if (style === 'greedy') return 'vanishing';
  if (style === 'saver') return v.lastRound || v.secrets.vials > 4 ? 'vanishing' : 'real';
  return rng.chance(0.35) ? 'vanishing' : 'real';
}
function sidesFrom(cards, most) {
  const u = GOODS.filter((g) => cards.includes(g)), out = u.map((g) => [g]); if (most < 2) return out;
  u.forEach((g, i) => u.slice(i).forEach((h) => { if (g !== h || count(cards, g) > 1) out.push([g, h]); }));
  return out;
}
function propose(v, d, rng, style) {
  const me = v.players[v.you], them = v.players[d.with], theirs = worth(v, them.cards, false);
  let best = null;
  for (const mine of sidesFrom(me.cards, v.limits.cards)) for (const yours of sidesFrom(them.cards, v.limits.cards)) {
    const give = { cards: mine, coins: 0 }, get = { cards: yours, coins: 0 };
    const joy = worth(v, minus(them.cards, yours).concat(mine), false) - theirs + swapBonus(v, give, get);
    if (joy < 1) give.coins = 1 - joy; else if (joy > 4) get.coins = Math.min(joy - 3, them.coins, v.limits.coins);
    if (give.coins > Math.min(me.coins, v.limits.coins)) continue;
    const ink = canReal(v, give) ? 'real' : v.secrets.spare > 0 && style !== 'honest' ? 'vanishing' : null;
    if (!ink) continue;
    const gain = gainFrom(v, d, give, get, ink);
    if (gain < 0.5) continue;
    const score = gain + rng.float() * 3;
    if (!best || score > best.score) best = { give, get, score };
  }
  if (!best) return null;
  return { type: 'offer', place: d.place, rev: d.rev, give: best.give, get: best.get, ink: chooseInk(v, d, best.give, best.get, rng, style) };
}
function bot(v, seat, rng, style = TEMPER[v.secrets.patron.good]) {
  if (v.phase === 'patron') return { type: 'ready' };
  if (v.phase === 'market') return { type: 'next' };
  if (v.phase === 'candle') {
    if (!v.candle.pick) {
      const open = v.candle.choices.filter((c) => c.vials > 0), hot = open.filter((c) => c.twice.length);
      const from = hot.length && rng.chance(0.5) ? hot : open.length && rng.chance(0.15) ? open : null;
      if (from) { const c = from.map((x) => [x, faith(v, v.players[x.signer]) + rng.float() * 0.5]).sort((a, b) => a[1] - b[1])[0][0]; return { type: 'candlePick', place: c.place, signer: c.signer }; }
    }
    return { type: 'setDone', on: true };
  }
  if (v.phase !== 'bargain' && v.phase !== 'last') return null;
  for (const d of v.deals.filter((x) => x.tile === 'answer')) {
    const at = { type: 'agree', place: d.place, rev: d.rev }, ink = chooseInk(v, d, d.give, d.get, rng, style);
    if (ink && gainFrom(v, d, d.give, d.get, ink) > 0.2) return { ...at, ink };
    const again = v.phase === 'bargain' && d.offers < 4 && propose(v, d, rng, style);
    return again || { ...at, type: 'refuse' };
  }
  if (v.phase === 'last') return null;
  for (const d of rng.shuffle(v.deals.filter((x) => x.tile === 'write' && x.offers < 3))) { const m = propose(v, d, rng, style); if (m) return m; }
  return { type: 'setDone', on: true };
}

module.exports = {
  init(ctx) {
    const patrons = drawPatrons(ctx.rng), twists = drawTwists(ctx.rng), none = () => four(0);
    ctx.timer(T.patron, 'patron');
    return {
      phase: 'patron', step: null, round: 0, patrons, twists, coins: four(START_COINS), vials: four(START_VIALS), pubVials: four(START_VIALS),
      patronCards: none(), patronCoins: none(), realInk: none(), fakeInk: none(), cards: SEATS.map(() => []), next4: null, held: { cards: SEATS.map(() => []), coins: four(START_COINS) },
      places: PAIRS.map((_, i) => newPlace(i)), done: four(false), ready: four(false), picks: four(null), log: [], logN: 0, signs: 0, debts: [], minuteUsed: false,
      tests: [], at: 0, order: [], sums: SEATS.map(() => ({ start: START_COINS, contracts: 0, bonus: 0, sales: null, debts: null, end: null })), payments: [], vialsUsed: null, note: null, swindle: null, history: [],
    };
  },
  action, timeout, table, phone, over, bot,
  rules: { GOODS, SETS, T, drawPatrons, drawTwists, dealHands, settle, saleOf, unmaskOrder, finalOf, twiceOf, lockedOf, heldOf },
};
